// Bobby and Parish Councillor Heat. Climbs when the hall pushes Menace or
// Occult loudly, cools slowly, and brings an inspection when it hits the line.
import { rng } from './engine.js';
import { formatCash } from './vehicles.js';
import { heatGainScale } from './boons.js';

export const HEAT_MAX = 100;
export const HEAT_THRESHOLD = 40;
export const HEAT_COOL_PER_DAY = 4;
export const HEAT_BRIBE_COST = 5;
export const HEAT_LAY_LOW_DROP = 16;
export const HEAT_LAY_LOW_APPROACHES = 2;

export const HEAT_INSPECTORS = [
  {
    id: 'bobby-sergeant',
    name: 'Sergeant Wilf Horbury',
    role: 'Uniformed Sergeant',
    photo: 'assets/heat/bobby-sergeant.jpg',
    clip: 'assets/heat/bobby-sergeant.mp4',
    line: 'He has the book out already. The moustache does not move. He wants names, or a quieter street.',
  },
  {
    id: 'bobby-plainclothes',
    name: 'DC Eric Stoppard',
    role: 'Plainclothes CID',
    photo: 'assets/heat/bobby-plainclothes.jpg',
    clip: 'assets/heat/bobby-plainclothes.mp4',
    line: 'No helmet. A stained mac, a notebook, and a look that says the mill gossip reached the station before you did.',
  },
  {
    id: 'councillor-chairman',
    name: 'Councillor Arnold Pilling',
    role: 'Parish Council Chairman',
    photo: 'assets/heat/councillor-chairman.jpg',
    clip: 'assets/heat/councillor-chairman.mp4',
    line: 'The chain of office is on. He has brought the complaints folder, and he has not taken his coat off.',
  },
  {
    id: 'councillor-inspector',
    name: 'Mrs Doreen Kaye',
    role: 'Planning Inspector',
    photo: 'assets/heat/councillor-inspector.jpg',
    clip: 'assets/heat/councillor-inspector.mp4',
    line: 'Clipboard, filing cabinet, and a bulb that should have been changed in 1968. She is here about the unauthorised gathering.',
  },
];

export const inspectorById = id => HEAT_INSPECTORS.find(x => x.id === id) || HEAT_INSPECTORS[0];

export function heatDefaults() {
  return {
    bobbyHeat: 0,
    heatSchema: 1,
    heatInspectDay: null,
    heatInspectId: null,
    heatPending: false,
  };
}

export function clampHeat(n) {
  return Math.max(0, Math.min(HEAT_MAX, Math.round(Number(n) || 0)));
}

export function heatOf(cult) {
  return clampHeat(cult?.bobbyHeat);
}

export function heatBand(heat) {
  const n = clampHeat(heat);
  if (n >= 80) return { id: 'raid', name: 'At the Door' };
  if (n >= HEAT_THRESHOLD) return { id: 'hot', name: 'Inspection Due' };
  if (n >= 20) return { id: 'warm', name: 'Being Talked About' };
  return { id: 'cool', name: 'Quiet Street' };
}

export function migrateCultHeat(cult) {
  if (!cult) return { cult, changed: false };
  const next = { ...heatDefaults(), ...cult };
  next.bobbyHeat = clampHeat(cult.bobbyHeat);
  next.heatSchema = 1;
  next.heatPending = !!cult.heatPending;
  const changed = cult.heatSchema !== 1
    || cult.bobbyHeat !== next.bobbyHeat
    || cult.heatPending !== next.heatPending
    || !('bobbyHeat' in cult);
  return { cult: { ...cult, ...next }, changed };
}

export function heatGainFor(kind, extra = {}) {
  if (kind === 'menace') return 8;
  if (kind === 'occult') return 10;
  if (kind === 'ritual') return 12;
  if (kind === 'seance-fail') return 18;
  if (kind === 'weapon') return Math.max(0, Number(extra.heat) || 0) * 4;
  if (kind === 'approach') {
    if (extra.approach === 'menace') return 8;
    if (extra.approach === 'occult') return 10;
    return 0;
  }
  return Math.max(0, Number(extra.amount) || 0);
}

export function applyHeatGain(cult, amount) {
  const scaled = Math.max(0, Number(amount) || 0) * heatGainScale(cult);
  const heat = clampHeat(heatOf(cult) + scaled);
  const pending = heat >= HEAT_THRESHOLD;
  return { bobbyHeat: heat, heatPending: pending || !!cult?.heatPending };
}

export function coolHeatDays(cult, days) {
  const n = Math.max(0, days | 0);
  let heat = heatOf(cult);
  for (let i = 0; i < n; i++) heat = clampHeat(heat - HEAT_COOL_PER_DAY);
  return { bobbyHeat: heat, heatPending: heat >= HEAT_THRESHOLD ? !!cult?.heatPending || heat >= HEAT_THRESHOLD : false };
}

export function pickInspector(cult, day) {
  const r = rng(`heat-inspect:${cult?.uid || 'cult'}:${day}:${heatOf(cult)}`);
  return HEAT_INSPECTORS[Math.floor(r() * HEAT_INSPECTORS.length) % HEAT_INSPECTORS.length];
}

export function inspectionDue(cult, day) {
  if (!cult) return false;
  if (cult.heatInspectDay === day) return false;
  return heatOf(cult) >= HEAT_THRESHOLD || !!cult.heatPending;
}

function checkRoll(seed, stat, dc) {
  const r = rng(seed);
  const a = r.int(1, 6);
  const b = r.int(1, 6);
  const total = a + b + Math.max(0, Number(stat) || 0);
  return { dice: [a, b], stat: Math.max(0, Number(stat) || 0), total, dc, ok: total >= dc };
}

export function resolveInspection(cult, choice, { day, charm = 0, menace = 0, cash = 0, approachesLeft = 0 } = {}) {
  const inspector = inspectorById(cult?.heatInspectId) || pickInspector(cult, day);
  const heat = heatOf(cult);
  if (choice === 'bribe') {
    if (cash < HEAT_BRIBE_COST) return { ok: false, code: 'tin', msg: `The tin cannot stand ${formatCash(HEAT_BRIBE_COST)}.` };
    return {
      ok: true,
      choice,
      inspector,
      cashSpent: HEAT_BRIBE_COST,
      heatDrop: 18,
      bobbyHeat: clampHeat(heat - 18),
      heatPending: false,
      heatInspectDay: day,
      msg: `${formatCash(HEAT_BRIBE_COST)} went across the table. ${inspector.name} wrote "community donation" and left.`,
    };
  }
  if (choice === 'charm') {
    const roll = checkRoll(`heat-charm:${cult?.uid || 'cult'}:${day}:${inspector.id}`, charm, 9);
    if (roll.ok) {
      return {
        ok: true, choice, inspector, roll, heatDrop: 14,
        bobbyHeat: clampHeat(heat - 14), heatPending: false, heatInspectDay: day,
        msg: `${inspector.name} almost smiled. Charm held. Heat drops.`,
      };
    }
    return {
      ok: true, choice, inspector, roll, heatDrop: 0, heatGain: 6,
      bobbyHeat: clampHeat(heat + 6), heatPending: true, heatInspectDay: day,
      msg: `${inspector.name} was not charmed. The note in the book is longer now.`,
    };
  }
  if (choice === 'menace') {
    const roll = checkRoll(`heat-menace:${cult?.uid || 'cult'}:${day}:${inspector.id}`, menace, 11);
    if (roll.ok) {
      return {
        ok: true, choice, inspector, roll, heatDrop: 10,
        bobbyHeat: clampHeat(heat - 10), heatPending: false, heatInspectDay: day,
        msg: `${inspector.name} decided the street was not worth the paperwork. Risky, and it held.`,
      };
    }
    return {
      ok: true, choice, inspector, roll, heatDrop: 0, heatGain: 12,
      bobbyHeat: clampHeat(heat + 12), heatPending: true, heatInspectDay: day,
      msg: `Brassing it out went badly. ${inspector.name} has a better description of you now.`,
    };
  }
  if (choice === 'laylow') {
    if (approachesLeft < HEAT_LAY_LOW_APPROACHES) {
      return { ok: false, code: 'words', msg: 'Laying low wants two approaches still in hand.' };
    }
    return {
      ok: true, choice, inspector,
      approachesSpent: HEAT_LAY_LOW_APPROACHES,
      heatDrop: HEAT_LAY_LOW_DROP,
      bobbyHeat: clampHeat(heat - HEAT_LAY_LOW_DROP),
      heatPending: false,
      heatInspectDay: day,
      msg: `Heads down. Two approaches gone, and ${inspector.name} found an empty step.`,
    };
  }
  return { ok: false, code: 'choice', msg: 'Pick a way through the inspection.' };
}

export function heatMeterHTML(cult, esc = s => String(s ?? '')) {
  const heat = heatOf(cult);
  const band = heatBand(heat);
  const pct = Math.round((heat / HEAT_MAX) * 100);
  return `<div class="heat-meter${heat >= HEAT_THRESHOLD ? ' is-hot' : ''}" aria-label="Bobby and Parish Councillor Heat ${heat}">
    <span class="heat-meter-kicker">Heat</span>
    <span class="heat-meter-track"><i style="width:${pct}%"></i></span>
    <b>${heat}</b>
    <span class="tiny">${esc(band.name)}</span>
  </div>`;
}
