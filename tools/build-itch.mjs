#!/usr/bin/env node
// Pack a tester-ready itch.io HTML5 zip.
// index.html sits at the zip root. Paths stay relative. tests/, tools/, .git and docs stay out.
// Moving Polaroid clips are concatenated into a handful of pack files so the
// HTML5 upload stays under itch.io's 1,000-file cap.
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
const ITCH_TARGET_FILES = 820;
const ITCH_MAX_EXTRACTED = 500 * 1024 * 1024;
const ITCH_MAX_FILE = 200 * 1024 * 1024;
const ITCH_MAX_PATH = 240;
const PACK_TARGET = 10 * 1024 * 1024;
const PACK_MAX = 12 * 1024 * 1024;
const PACK_MIN = 8 * 1024 * 1024;
const PACK_COUNT_MIN = 6;
const PACK_COUNT_MAX = 10;

function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP_NAMES.has(entry.name)) continue;
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) {
      if (from === root && SKIP_TOP.has(entry.name)) continue;
      if (entry.name === 'animated' && path.basename(from) === 'assets') continue;
      if (entry.name === 'animated-pack' && path.basename(from) === 'assets') continue;
      copyTree(src, dest);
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

function idsFromDir(dir, exts) {
  if (!fs.existsSync(dir)) return new Set();
  return new Set(
    fs.readdirSync(dir)
      .filter(name => exts.some(ext => name.endsWith(ext)))
      .map(name => name.replace(/\.(webp|jpg|jpeg|png)$/i, '')),
  );
}

function clipKind(name, leaders, spirits) {
  const id = name.replace(/\.mp4$/i, '');
  if (leaders.has(id)) return 'leaders';
  if (spirits.has(id)) return 'spirits';
  const tier = /^(common|uncommon|rare|epic|legendary|mythic)-\d+$/.exec(id)?.[1];
  return tier || 'other';
}

const KIND_ORDER = ['leaders', 'spirits', 'common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'other'];

function orderedClips(animatedDir) {
  const leaders = idsFromDir(path.join(root, 'assets', 'leaders'), ['.jpg', '.webp']);
  const spirits = idsFromDir(path.join(root, 'assets', 'spirits'), ['.jpg', '.webp']);
  return fs.readdirSync(animatedDir)
    .filter(name => name.endsWith('.mp4'))
    .map(name => {
      const full = path.join(animatedDir, name);
      return { name, full, size: fs.statSync(full).size, kind: clipKind(name, leaders, spirits) };
    })
    .sort((a, b) => {
      const kind = KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind);
      return kind || a.name.localeCompare(b.name);
    });
}

function packAnimatedClips(stageDir) {
  const animatedDir = path.join(root, 'assets', 'animated');
  if (!fs.existsSync(animatedDir)) return { packs: 0, clips: 0 };
  const clips = orderedClips(animatedDir);
  const total = clips.reduce((n, clip) => n + clip.size, 0);
  let packCount = Math.round(total / PACK_TARGET) || 1;
  packCount = Math.min(PACK_COUNT_MAX, Math.max(PACK_COUNT_MIN, packCount));
  while (packCount > PACK_COUNT_MIN && total / packCount < PACK_MIN) packCount--;
  while (packCount < PACK_COUNT_MAX && total / packCount > PACK_MAX) packCount++;
  const target = Math.ceil(total / packCount);
  const groups = [];
  let current = [];
  let currentSize = 0;
  for (const clip of clips) {
    if (current.length && groups.length < packCount - 1 && currentSize + clip.size > target) {
      groups.push(current);
      current = [];
      currentSize = 0;
    }
    current.push(clip);
    currentSize += clip.size;
  }
  if (current.length) groups.push(current);
  if (groups.length < PACK_COUNT_MIN && clips.length >= PACK_COUNT_MIN) {
    throw new Error(`animated packs collapsed to ${groups.length}; need ${PACK_COUNT_MIN}-${PACK_COUNT_MAX}`);
  }
  if (groups.length > PACK_COUNT_MAX) {
    throw new Error(`animated packs grew to ${groups.length}; need ${PACK_COUNT_MIN}-${PACK_COUNT_MAX}`);
  }

  const packDir = path.join(stageDir, 'assets', 'animated-pack');
  fs.mkdirSync(packDir, { recursive: true });
  const index = {};
  groups.forEach((group, i) => {
    const packName = `pack-${i}.bin`;
    const packPath = path.join(packDir, packName);
    const fd = fs.openSync(packPath, 'w');
    let offset = 0;
    try {
      for (const clip of group) {
        const buf = fs.readFileSync(clip.full);
        fs.writeSync(fd, buf);
        index[`assets/animated/${clip.name}`] = {
          pack: packName,
          offset,
          length: buf.length,
          type: 'video/mp4',
        };
        offset += buf.length;
      }
    } finally {
      fs.closeSync(fd);
    }
  });
  fs.writeFileSync(path.join(packDir, 'index.json'), JSON.stringify(index));
  return { packs: groups.length, clips: clips.length };
}

function stagePack() {
  fs.rmSync(stage, { recursive: true, force: true });
  fs.mkdirSync(stage, { recursive: true });
  copyTree(root, stage);
  const packed = packAnimatedClips(stage);
  if (!fs.existsSync(path.join(stage, 'index.html'))) {
    throw new Error('itch pack is missing index.html at the zip root');
  }
  return { files: walkFiles(stage), packed };
}

const { files, packed } = stagePack();

const extracted = files.reduce((n, file) => n + fs.statSync(file).size, 0);
const longest = files.reduce((best, file) => {
  const rel = path.relative(stage, file).split(path.sep).join('/');
  return rel.length > best.length ? rel : best;
}, '');
const oversized = files.find(file => fs.statSync(file).size > ITCH_MAX_FILE);

if (files.length > ITCH_MAX_FILES) {
  throw new Error(`itch pack still has ${files.length} files; HTML5 limit is ${ITCH_MAX_FILES}`);
}
if (files.length >= ITCH_TARGET_FILES) {
  throw new Error(`itch pack has ${files.length} files; target is under ${ITCH_TARGET_FILES}`);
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
  animatedPacks: packed.packs,
  animatedClips: packed.clips,
  indexAtRoot: true,
}, null, 2));

fs.rmSync(stage, { recursive: true, force: true });
