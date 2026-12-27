// Pub Tombola map events at working men's clubs and pubs. A folded raffle
// ticket on the sheet, then a stained club drum.
import { rng, worldDay } from './engine.js';
import { formatCash, addCash } from './vehicles.js';
import { ALTAR_BURN_GEAR_ID, ALTAR_BURN_GEAR_NAME, weaponById } from './weapons.js';

export const TOMBOLA_WINDOW_MS = 6 * 3600e3;
export const TOMBOLA_TICKET_MIN = 8;
export const TOMBOLA_TICKET_MAX = 12;

export const PUB_VENUES = [
  { id: 'pub-halifax-wmc', name: 'Halifax Working Men\'s Club', town: 'Halifax', zoneId: 'halifax', E: 409336, N: 425186 },
  { id: 'pub-heptonstall-club', name: 'Heptonstall Club', town: 'Heptonstall', zoneId: 'hebden', E: 398977, N: 428404 },
  { id: 'pub-tod-queen', name: 'The Queen Hotel, Todmorden', town: 'Todmorden', zoneId: 'todmorden', E: 393720, N: 424180 },
  { id: 'pub-sowerby-colliers', name: 'The Colliers Arms, Sowerby Bridge', town: 'Sowerby Bridge', zoneId: 'sowerby', E: 405980, N: 423540 },
  { id: 'pub-brighouse-commercial', name: 'The Commercial, Brighouse', town: 'Brighouse', zoneId: 'brighouse', E: 414620, N: 423010 },
  { id: 'pub-hudds-sportsman', name: 'The Sportsman, Huddersfield', town: 'Huddersfield', zoneId: 'huddersfield', E: 414480, N: 416720 },
  { id: 'pub-holm-elephant', name: 'The Elephant & Castle, Holmfirth', town: 'Holmfirth', zoneId: 'holmfirth', E: 414310, N: 408260 },
  { id: 'pub-kirkburton-royal', name: 'The Royal, Kirkburton', town: 'Kirkburton', zoneId: 'kirkburton', E: 419740, N: 412560 },
  { id: 'pub-dewsbury-wmc', name: 'Dewsbury Working Men\'s Club', town: 'Dewsbury', zoneId: 'dewsbury', E: 424620, N: 421610 },
  { id: 'pub-bradford-shoulderstick', name: 'The Shoulder of Mutton, Bradford', town: 'Bradford', zoneId: 'bradford', E: 416540, N: 433080 },
];

export const TOMBOLA_PRIZES = [
  { id: 'jackpot', kind: 'cash', name: 'The Club Jackpot', cash: 40, line: 'The drum gave up the jackpot envelope. Forty pounds, and a smell of beer mats.' },
  { id: 'cash-small', kind: 'cash', name: 'A Thick Envelope', cash: 18, line: 'Eighteen pounds in a wage envelope. Nobody clapped.' },
  { id: 'lucifer', kind: 'gear', name: ALTAR_BURN_GEAR_NAME, gearId: ALTAR_BURN_GEAR_ID, line: 'A Last Lucifer Match, still in the hotel matchbook. The steward said it was a joke. It was not.' },
  { id: 'dowsing', kind: 'gear', name: 'Dowsing Rods', gearId: 'dowsing-rods', line: 'A pair of dowsing rods, taped at the fork. The tombola called them curtain weights.' },
  { id: 'devotion', kind: 'boost', name: 'A Round on the House', stat: 'devotion', amount: 1, line: 'The steward stood a round. Devotion in the hall ticks up.' },
  { id: 'allegiance', kind: 'boost', name: 'Loyal Club Card', stat: 'allegiance', amount: 1, line: 'A damp club card. One follower stands a little closer.' },
  { id: 'peas', kind: 'booby', name: 'Tin of Marrowfat Peas', line: 'A tin of marrowfat peas. The label is from 1971. Nobody wants them.' },
  { id: 'eggs', kind: 'booby', name: 'Jar of Pickled Eggs', line: 'A jar of pickled eggs. The vinegar has gone cloudy. You take it anyway.' },
  { id: 'towel', kind: 'booby', name: 'Damp Tea Towel', line: 'A damp tea towel with a faded goose on it. The drum is empty of dignity.' },
];

export const venueById = id => PUB_VENUES.find(v => v.id === id) || null;
export const prizeById = id => TOMBOLA_PRIZES.find(p => p.id === id) || null;

export function tombolaWindow(now) {
  return Math.floor(now / TOMBOLA_WINDOW_MS);
}

export function ticketPrice(venueId, window) {
  const r = rng(`tombola-price:${venueId}:${window}`);
  return r.int(TOMBOLA_TICKET_MIN, TOMBOLA_TICKET_MAX);
}

export function activeTombolaEvents(now, { openZones = null } = {}) {
  const window = tombolaWindow(now);
  const pool = PUB_VENUES.filter(v => !openZones || openZones.includes(v.zoneId));
  if (!pool.length) return [];
  return pool.map(v => ({ ...v, window, price: ticketPrice(v.id, window), kind: 'tombola' }));
}

export function cloakroomTicketNumber(venueId, window, ticketNo) {
  const r = rng(`tombola-stub:${venueId}:${window}:${ticketNo}`);
  return r.int(101, 989);
}

export function tombolaMechanicalSummary(prize) {
  if (!prize) return '';
  if (prize.kind === 'cash') return `+${formatCash(prize.cash)} added to the tin`;
  if (prize.kind === 'gear' && prize.gearId === ALTAR_BURN_GEAR_ID) {
    return 'Single-use Siege the Altar match — burns an enemy move';
  }
  if (prize.kind === 'gear') {
    const gear = weaponById(prize.gearId);
    const boost = gear?.occult ? 'Occult' : (gear?.effect || 'the hall');
    return `Added to your gear (Yard) — boosts ${boost}`;
  }
  if (prize.kind === 'boost' && prize.stat === 'devotion') return `Leader Devotion +${prize.amount || 1}`;
  if (prize.kind === 'boost' && prize.stat === 'allegiance') return `Follower +${prize.amount || 1} Allegiance`;
  if (prize.kind === 'booby') return 'Worth nothing — the steward looks pleased';
  return prize.line || prize.name || '';
}

export function drawTombolaPrize(venueId, window, ticketNo, ownedWeapons = []) {
  const r = rng(`tombola-draw:${venueId}:${window}:${ticketNo}`);
  const roll = r();
  let prize;
  if (roll < 0.08) prize = prizeById('lucifer');
  else if (roll < 0.16) prize = prizeById('jackpot');
  else if (roll < 0.30) prize = prizeById('cash-small');
  else if (roll < 0.40) prize = prizeById('dowsing');
  else if (roll < 0.58) prize = prizeById(r() > 0.5 ? 'devotion' : 'allegiance');
  else prize = prizeById(r.pick(['peas', 'eggs', 'towel']));
  if (prize.kind === 'gear' && ownedWeapons.includes(prize.gearId)) {
    prize = prizeById('cash-small');
  }
  return prize;
}

export function resolveTombolaDraw(cult, venue, { now, ticketNo = 1, members = [] } = {}) {
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!venue) return { ok: false, code: 'venue', msg: 'That club is not running a drum just now.' };
  const window = venue.window ?? tombolaWindow(now);
  const price = venue.price ?? ticketPrice(venue.id, window);
  const cash = Math.round(cult.attrs?.resources || 0);
  if (cash < price) return { ok: false, code: 'tin', msg: `A ticket is ${formatCash(price)}. The tin is short.` };
  const prize = drawTombolaPrize(venue.id, window, ticketNo, cult.weapons || []);
  const ticketNumber = cloakroomTicketNumber(venue.id, window, ticketNo);
  const summary = tombolaMechanicalSummary(prize);
  const next = {
    ...cult,
    attrs: { ...(cult.attrs || {}), resources: addCash(cash, -price) },
    weapons: Array.isArray(cult.weapons) ? cult.weapons.slice() : [],
    tombolaDay: worldDay(now),
    tombolaDraws: (cult.tombolaDraws || 0) + 1,
  };
  const result = { ok: true, price, prize, venue, window, cash: next.attrs.resources, memberPatch: null, ticketNo, ticketNumber, summary, booby: prize.kind === 'booby' };
  if (prize.kind === 'cash') {
    next.attrs.resources = addCash(next.attrs.resources, prize.cash);
    result.cash = next.attrs.resources;
  } else if (prize.kind === 'gear' && prize.gearId && weaponById(prize.gearId) && !next.weapons.includes(prize.gearId)) {
    next.weapons = [...next.weapons, prize.gearId];
  } else if (prize.kind === 'boost' && prize.stat === 'devotion') {
    next.leader = {
      ...(cult.leader || {}),
      stats: {
        ...(cult.leader?.stats || {}),
        devotion: Math.min(40, (cult.leader?.stats?.devotion || 0) + (prize.amount || 1)),
      },
    };
  } else if (prize.kind === 'boost' && prize.stat === 'allegiance') {
    const living = (members || []).filter(m => m && m.status !== 'deceased');
    const target = living[0];
    if (target) result.memberPatch = { id: target.id, allegiance: Math.min(10, (target.allegiance ?? 7) + (prize.amount || 1)) };
  }
  result.cult = next;
  result.msg = `${prize.name}. ${summary}. ${prize.line}`;
  return result;
}
