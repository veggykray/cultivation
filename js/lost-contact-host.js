// Opens Steve's Lost Contact game full-screen after a held Ouija sitting.
// The game itself stays in games/lost-contact/. This host only passes the spirit
// and settles catch / escape back into Cultivation.

import { spiritCutoutPath, spiritFaceCrop } from './spirits.js';
import { chaseCaughtCopy, chaseEscapedCopy } from './spirit-chase.js';
import { holdMusic, releaseMusic, isMusicMuted } from './music.js';
import { isSfxMuted } from './prefs.js';

let live = null;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function lostContactUrl(spirit) {
  const quarry = spirit || {};
  const q = new URLSearchParams({
    from: 'cultivation',
    id: quarry.id || 'nell',
    name: quarry.name || 'Nell',
    tier: quarry.rarity || 'epic',
    cutout: '../../' + spiritCutoutPath(quarry),
    photo: '../../' + (quarry.photo || 'assets/spirits/nell.jpg'),
    face: spiritFaceCrop(quarry).join(','),
    mute: isMusicMuted() ? '1' : '0',
    sfx: isSfxMuted() ? '1' : '0',
  });
  return `games/lost-contact/index.html?${q.toString()}`;
}

function showEnd(caught) {
  const G = live;
  if (!G) return;
  const box = document.getElementById('chaseEnd');
  if (!box) return;
  const spirit = G.spirit;
  const rarity = spirit?.rarity || 'epic';
  box.hidden = false;
  box.innerHTML = `<div class="chase-end-slip">
    <figure class="polaroid chase-caught tier-${esc(rarity)}" data-living>
      <img src="${esc(spirit?.photo || '')}" alt="${esc(spirit?.name || 'Spirit')}">
      <figcaption class="plab">${caught ? 'Caught' : 'Gone'} · ${esc(spirit?.name || 'Spirit')}</figcaption>
    </figure>
    <h2>${caught ? 'Caught' : 'The tunnels empty'}</h2>
    <p>${esc(caught ? chaseCaughtCopy(spirit) : chaseEscapedCopy(spirit))}</p>
    <p class="tiny">${esc((spirit?.rarity || '').toUpperCase())} · ${esc(spirit?.perk?.name || '')}</p>
    <button type="button" class="primary" id="chaseEndGo">${caught ? 'Take them in' : 'Back to the sitting'}</button>
  </div>`;
  document.getElementById('chaseEndGo')?.addEventListener('click', () => finishChase(caught));
}

async function finishChase(caught) {
  const done = live?.onDone;
  const spirit = live?.spirit;
  stopSpiritChase({ restoreMusic: true });
  await done?.({ caught, spirit, left: 0 });
}

function postDebug(action) {
  const frame = document.getElementById('lostContactFrame');
  const send = () => frame?.contentWindow?.postMessage({ type: 'lost-contact-debug', action }, '*');
  send();
  let n = 0;
  const tick = () => {
    if (!live || document.getElementById('chaseEnd') && !document.getElementById('chaseEnd').hidden) return;
    if (n++ > 40) return;
    send();
    setTimeout(tick, 120);
  };
  setTimeout(tick, 120);
}

export function startSpiritChase({ spirit, onDone } = {}) {
  stopSpiritChase({ restoreMusic: false });
  holdMusic();
  const quarry = spirit || { id: 'nell', name: 'Nell', rarity: 'epic', photo: 'assets/spirits/nell.jpg', ouijaName: 'NELL' };
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="spirit-chase" id="spiritChase" role="dialog" aria-modal="true" aria-label="Spirit Chase">
    <iframe id="lostContactFrame" title="Lost Contact" allow="autoplay; fullscreen" src="${esc(lostContactUrl(quarry))}"></iframe>
    <img class="chase-plate-src" alt="" src="${esc(quarry.photo || '')}" hidden>
    <p id="chaseObjective" hidden>Catch ${esc(quarry.name || 'the spirit')} before the connection gives out.</p>
    <div class="chase-end" id="chaseEnd" hidden></div>
  </div>`;
  document.body.appendChild(wrap.firstElementChild);
  live = { spirit: quarry, onDone, off: null };
  const onMsg = e => {
    if (e.data?.type !== 'lost-contact-result') return;
    const caught = e.data.outcome === 'won';
    showEnd(caught);
  };
  window.addEventListener('message', onMsg);
  live.off = () => window.removeEventListener('message', onMsg);
  if (typeof window !== 'undefined') {
    window.__spiritChaseDebug = {
      catch: () => postDebug('catch'),
      escape: () => postDebug('escape'),
      state: () => ({ spirit: quarry.id, rarity: quarry.rarity, src: lostContactUrl(quarry) }),
    };
  }
  return live;
}

export function stopSpiritChase({ restoreMusic = true } = {}) {
  if (live?.off) live.off();
  document.getElementById('spiritChase')?.remove();
  live = null;
  if (typeof window !== 'undefined') window.__spiritChaseDebug = null;
  if (restoreMusic) releaseMusic();
}

export function spiritChaseDebug() {
  return (typeof window !== 'undefined' && window.__spiritChaseDebug) || null;
}

export function spiritChaseLive() {
  return !!live;
}
