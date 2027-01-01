#!/usr/bin/env node
// Pack a tester-ready itch.io HTML5 zip.
// index.html sits at the zip root. Paths stay relative. tests/, tools/, .git and docs stay out.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'dist-itch');
const zipPath = path.join(outDir, 'cultivation-itch.zip');
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'cultivation-itch-'));

const SKIP_TOP = new Set(['.git', '.github', 'tests', 'tools', 'docs', 'dist-itch', 'node_modules']);
const SKIP_NAMES = new Set(['README.md', '.gitignore', '.DS_Store']);
const ITCH_MAX_FILES = 1000;
const ITCH_MAX_EXTRACTED = 500 * 1024 * 1024;
const ITCH_MAX_FILE = 200 * 1024 * 1024;
const ITCH_MAX_PATH = 240;

function copyTree(from, to, { skipAnimated = false } = {}) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP_NAMES.has(entry.name)) continue;
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) {
      if (from === root && SKIP_TOP.has(entry.name)) continue;
      if (skipAnimated && entry.name === 'animated' && path.basename(from) === 'assets') continue;
      copyTree(src, dest, { skipAnimated });
      continue;
    }
    if (!entry.isFile()) continue;
    fs.copyFileSync(src, dest);
  }
}

function walkFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, acc);
    else if (entry.isFile()) acc.push(full);
  }
  return acc;
}

function stagePack(skipAnimated) {
  fs.rmSync(stage, { recursive: true, force: true });
  fs.mkdirSync(stage, { recursive: true });
  copyTree(root, stage, { skipAnimated });
  if (!fs.existsSync(path.join(stage, 'index.html'))) {
    throw new Error('itch pack is missing index.html at the zip root');
  }
  return walkFiles(stage);
}

let skipAnimated = false;
let files = stagePack(false);
if (files.length > ITCH_MAX_FILES) {
  skipAnimated = true;
  files = stagePack(true);
}

const extracted = files.reduce((n, file) => n + fs.statSync(file).size, 0);
const longest = files.reduce((best, file) => {
  const rel = path.relative(stage, file).split(path.sep).join('/');
  return rel.length > best.length ? rel : best;
}, '');
const oversized = files.find(file => fs.statSync(file).size > ITCH_MAX_FILE);

if (files.length > ITCH_MAX_FILES) {
  throw new Error(`itch pack still has ${files.length} files; HTML5 limit is ${ITCH_MAX_FILES}`);
}
if (extracted > ITCH_MAX_EXTRACTED) {
  throw new Error(`itch pack extracts to ${extracted} bytes; HTML5 limit is ${ITCH_MAX_EXTRACTED}`);
}
if (oversized) {
  throw new Error(`itch pack file exceeds 200 MB: ${path.relative(stage, oversized)}`);
}
if (longest.length > ITCH_MAX_PATH) {
  throw new Error(`itch pack path exceeds 240 characters: ${longest}`);
}

fs.mkdirSync(outDir, { recursive: true });
if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
const zip = spawnSync('zip', ['-r', '-X', '-q', zipPath, '.'], { cwd: stage, stdio: 'inherit' });
if (zip.status !== 0) throw new Error('zip failed');

const zipBytes = fs.statSync(zipPath).size;
console.log(JSON.stringify({
  zip: zipPath,
  zipBytes,
  zipMB: Number((zipBytes / (1024 * 1024)).toFixed(2)),
  files: files.length,
  extractedBytes: extracted,
  extractedMB: Number((extracted / (1024 * 1024)).toFixed(2)),
  skippedAnimated: skipAnimated,
  indexAtRoot: true,
}, null, 2));

fs.rmSync(stage, { recursive: true, force: true });
