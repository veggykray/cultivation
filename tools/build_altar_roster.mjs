// Builds js/altar-roster.js from the 264 Polaroid plates and the featured Siege cards.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const plates = JSON.parse(fs.readFileSync(path.join(root, 'data/portraits.json'), 'utf8'));

const FEATURED = [
  { id: 'bell-ringer', name: 'The Bell-Ringer', person: 'Harold Sutcliffe', stats: { devotion: 8, charm: 3, menace: 4, occult: 5 }, move: { id: 'tolling-bell', name: 'Tolling Bell', text: '+2 Devotion to this card and all orthogonally adjacent allies.' }, portrait: 'rare-037', rarity: 'rare' },
  { id: 'sermonizer', name: 'Sermonizer', person: 'Ivor Garside', stats: { devotion: 7, charm: 4, menace: 3, occult: 6 }, move: { id: 'hush-the-pew', name: 'Hush the Pew', text: 'Silence one adjacent enemy card. Its stats drop to 0 for pressure.' }, portrait: 'epic-038', rarity: 'epic' },
  { id: 'bouncer', name: 'Bouncer', person: 'Mick Helliwell', stats: { devotion: 3, charm: 4, menace: 8, occult: 3 }, move: { id: 'rough-shove', name: 'Rough Shove', text: 'Push one adjacent enemy card 1 square away into an empty square.' }, portrait: 'uncommon-034', rarity: 'uncommon' },
  { id: 'medium', name: 'The Medium', person: 'Enid Broadbent', stats: { devotion: 4, charm: 5, menace: 2, occult: 8 }, move: { id: 'seance', name: 'Séance', text: "Copy the highest single stat of an adjacent card onto this card's Occult." }, portrait: 'rare-036', rarity: 'rare' },
  { id: 'parish-clerk', name: 'Parish Clerk', person: 'Clifford Armitage', stats: { devotion: 6, charm: 5, menace: 3, occult: 4 }, move: { id: 'red-tape', name: 'Red Tape', text: 'Lock this square. Enemy special moves cannot target or move this card.' }, portrait: 'uncommon-024', rarity: 'uncommon' },
  { id: 'pub-landlord', name: 'Pub Landlord', person: 'Brenda Womersley', stats: { devotion: 4, charm: 7, menace: 6, occult: 3 }, move: { id: 'last-orders', name: 'Last Orders', text: 'All enemy cards in the same row lose 2 from every stat.' }, portrait: 'epic-001', rarity: 'epic' },
  { id: 'gravedigger', name: 'The Gravedigger', person: 'Albert Dyson', stats: { devotion: 5, charm: 2, menace: 7, occult: 6 }, move: { id: 'drag-under', name: 'Drag Under', text: 'Swap positions with any adjacent enemy card.' }, portrait: 'rare-009', rarity: 'rare' },
  { id: 'witchfinder', name: 'Witchfinder', person: 'Stanley Crabtree', stats: { devotion: 6, charm: 3, menace: 7, occult: 5 }, move: { id: 'mark-of-sin', name: 'Mark of Sin', text: "Pick an enemy card on a centre square. It loses 3 from that square's stat." }, portrait: 'rare-038', rarity: 'rare' },
  { id: 'choir-mistress', name: 'Choir Mistress', person: 'Mavis Earnshaw', stats: { devotion: 7, charm: 6, menace: 2, occult: 4 }, move: { id: 'hymn-swell', name: 'Hymn Swell', text: "If placed on an outer edge, double this card's pressure into any centre square." }, portrait: 'rare-046', rarity: 'rare' },
  { id: 'pit-boss', name: 'Pit Boss', person: 'Ronnie Ackroyd', stats: { devotion: 3, charm: 4, menace: 8, occult: 4 }, move: { id: 'closed-shop', name: 'Closed Shop', text: '+3 Menace if this card is placed directly on a centre square.' }, portrait: 'rare-001', rarity: 'rare' },
  { id: 'back-room-fixer', name: 'Back-Room Fixer', person: 'Terry Bairstow', stats: { devotion: 3, charm: 6, menace: 6, occult: 5 }, move: { id: 'backhander', name: 'Backhander', text: "Steal 2 from an adjacent enemy's highest stat and add 2 to this card's matching stat." }, portrait: 'rare-002', rarity: 'rare' },
  { id: 'tea-leaf-reader', name: 'Tea-Leaf Reader', person: 'Doris Pickles', stats: { devotion: 4, charm: 5, menace: 2, occult: 8 }, move: { id: 'second-sight', name: 'Second Sight', text: "Reveal 2 cards from the rival's hand and gain +1 Occult." }, portrait: 'legendary-031', rarity: 'legendary' },
  { id: 'tinker', name: 'Tinker', person: 'Keith Priestley', stats: { devotion: 4, charm: 5, menace: 5, occult: 4 }, move: { id: 'patch-up', name: 'Patch Up', text: 'Remove silence and debuffs from an adjacent ally and give it +2 to all stats.' }, portrait: 'rare-047', rarity: 'rare' },
  { id: 'midwife', name: 'The Midwife', person: 'Jean Greenwood', stats: { devotion: 6, charm: 6, menace: 3, occult: 4 }, move: { id: 'blood-bond', name: 'Blood Bond', text: 'Gain +2 to all stats for each orthogonally adjacent ally.' }, portrait: 'uncommon-051', rarity: 'uncommon' },
  { id: 'loom-weaver', name: 'Loom Weaver', person: 'Sylvia Haigh', stats: { devotion: 5, charm: 4, menace: 4, occult: 6 }, move: { id: 'tangled-thread', name: 'Tangled Thread', text: 'Swap any two cards in the same column.' }, portrait: 'epic-036', rarity: 'epic' },
  { id: 'night-watchman', name: 'Night Watchman', person: 'Norman Clegg', stats: { devotion: 6, charm: 3, menace: 6, occult: 4 }, move: { id: 'lantern-beam', name: 'Lantern Beam', text: 'All cards in this column: allies +1 Devotion and +1 Menace, enemies −1.' }, portrait: 'uncommon-009', rarity: 'uncommon' },
  { id: 'butcher', name: 'The Butcher', person: 'Geoff Battye', stats: { devotion: 2, charm: 3, menace: 9, occult: 4 }, move: { id: 'cleaver', name: 'Cleaver', text: 'Strip special-move buffs from adjacent enemies and inflict −2 Menace on them.' }, portrait: 'epic-015', rarity: 'epic' },
  { id: 'silver-tongued-rep', name: 'Silver-Tongued Rep', person: 'Pauline Sykes', stats: { devotion: 3, charm: 8, menace: 3, occult: 5 }, move: { id: 'sweet-talk', name: 'Sweet Talk', text: 'Gain +3 Charm, plus +1 extra point to the Charm centre square if placed on or next to it.' }, portrait: 'uncommon-033', rarity: 'uncommon' },
  { id: 'moorland-hermit', name: 'Moorland Hermit', person: 'Walter Illingworth', stats: { devotion: 5, charm: 2, menace: 4, occult: 7 }, move: { id: 'cold-mist', name: 'Cold Mist', text: 'If placed in a corner square, gain +4 to all four stats.' }, portrait: 'rare-049', rarity: 'rare' },
  { id: 'cult-elder', name: 'Cult Elder', person: 'Edna Hirst', stats: { devotion: 6, charm: 5, menace: 5, occult: 7 }, move: { id: 'final-rite', name: 'Final Rite', text: 'Gain +1 to all stats for every centre square you currently control.' }, portrait: 'legendary-032', rarity: 'legendary' },
];

const NEW_MOVES = {
  uncommon: [
    ['pew-nod', 'Pew Nod', '+1 Devotion to this card.'],
    ['small-change', 'Small Change', '+1 Charm to this card.'],
    ['clenched-fist', 'Clenched Fist', '+1 Menace to this card.'],
    ['candle-stub', 'Candle Stub', '+1 Occult to this card.'],
    ['shared-hymn', 'Shared Hymn', '+1 Devotion to each orthogonally adjacent ally.'],
    ['quiet-word', 'Quiet Word', '+1 Charm to each orthogonally adjacent ally.'],
    ['doorstep', 'Doorstep', 'If placed on an outer edge, +2 to this card\'s highest stat.'],
    ['thin-ward', 'Thin Ward', 'Lock this square. Enemy special moves cannot target or move this card.'],
    ['nudge-sap', 'Nudge Sap', 'Pick an adjacent enemy. It loses 1 from its highest stat.'],
    ['corner-crumb', 'Corner Crumb', 'If placed in a corner, +2 Occult.'],
    ['neighbour-lift', 'Neighbour Lift', 'If an ally is adjacent, +1 to all stats.'],
    ['altar-glance', 'Altar Glance', 'If this card feeds a centre square, +1 Occult.'],
    ['stout-boots', 'Stout Boots', '+2 Menace to this card.'],
  ],
  rare: [
    ['parish-levy', 'Parish Levy', '+2 Devotion if this card feeds the Devotion centre.'],
    ['charm-school', 'Charm School', '+2 Charm if this card sits on or beside the Charm centre.'],
    ['pit-prop', 'Pit Prop', '+2 Menace if this card is placed on a centre square.'],
    ['glass-eye', 'Glass Eye', '+2 Occult if this card sits on or beside the Occult centre.'],
    ['hard-word', 'Hard Word', 'Pick an adjacent enemy. It loses 2 from its highest stat.'],
    ['row-mutter', 'Row Mutter', 'Enemy cards in this row lose 1 from every stat.'],
    ['col-mutter', 'Column Mutter', 'Enemy cards in this column lose 1 from every stat.'],
    ['side-step', 'Side Step', 'Swap places with an adjacent ally.'],
    ['lesser-mark', 'Lesser Mark', 'Pick an enemy on a centre square. It loses 2 from that square\'s stat.'],
    ['edge-lift', 'Edge Lift', 'If placed on an outer edge, +3 to this card\'s highest stat.'],
    ['hymn-book', 'Hymn Book', '+2 Devotion and +1 Charm to this card.'],
    ['locked-pew', 'Locked Pew', 'Lock this square and gain +1 Devotion.'],
    ['alley-pull', 'Alley Pull', 'Swap places with an adjacent enemy card.'],
    ['pew-end', 'Pew End', '+3 Devotion to this card.'],
    ['snug-corner', 'Snug Corner', 'If placed in a corner, +2 to all stats.'],
  ],
  epic: [
    ['column-hush', 'Column Hush', 'Silence every enemy card in this column.'],
    ['across-the-pew', 'Across the Pew', 'Swap any two cards in this row.'],
    ['long-shove', 'Long Shove', 'Push one adjacent enemy up to 2 squares away into an empty square.'],
    ['close-ranks', 'Close Ranks', 'All orthogonally adjacent enemies lose 2 from every stat.'],
    ['strip-rite', 'Strip Rite', 'Strip special-move buffs from adjacent enemies.'],
    ['altar-swell', 'Altar Swell', 'If placed on a centre square, this card\'s pressure into centres is doubled.'],
    ['four-winds', 'Four Winds', 'If placed on a centre square, +2 to all stats.'],
    ['deep-pocket', 'Deep Pocket', 'Steal 3 from an adjacent enemy\'s highest stat and add it to this card.'],
    ['centre-sap', 'Centre Sap', 'Every enemy on a centre square loses 2 from that square\'s stat.'],
    ['ally-rally', 'Ally Rally', 'Orthogonally adjacent allies gain +2 to all stats.'],
    ['corner-claim', 'Corner Claim', 'If placed in a corner, +3 to all stats.'],
    ['double-feed', 'Double Feed', '+2 to this card\'s matching stat for each centre square it feeds.'],
    ['row-rout', 'Row Rout', 'Enemy cards in this row lose 2 from every stat.'],
    ['silence-mark', 'Silence Mark', 'Silence one adjacent enemy card.'],
    ['heavy-swap', 'Heavy Swap', 'Swap places with any enemy card on the board.'],
    ['vestry-seal', 'Vestry Seal', 'Lock this square. Adjacent allies gain +1 to all stats.'],
  ],
  legendary: [
    ['grand-theft', 'Grand Theft', 'Steal 4 from an adjacent enemy\'s highest stat and add it to this card.'],
    ['true-copy', 'True Copy', 'Copy an adjacent card\'s stats onto this card wherever they are higher.'],
    ['mass-hush', 'Mass Hush', 'Silence every orthogonally adjacent enemy card.'],
    ['elder-aura', 'Elder Aura', 'All allied cards on the board gain +2 to all stats.'],
    ['board-swap', 'Board Swap', 'Swap any two cards on the board.'],
    ['altar-seize', 'Altar Seize', 'Silence every enemy card sitting on a centre square.'],
    ['rite-of-four', 'Rite of Four', '+2 to all stats for every centre square you currently control.'],
    ['open-hand', 'Open Hand', 'Reveal 3 cards from the rival\'s hand and gain +2 Occult.'],
    ['soul-swap', 'Soul Swap', 'Swap places with any enemy card on the board.'],
  ],
  mythic: [
    ['myth-surge', 'Myth Surge', '+4 to all stats on this card.'],
    ['dominate-row', 'Dominate Row', 'Allies in this row gain +2 to all stats. Enemies in this row lose 2 from every stat.'],
    ['dominate-col', 'Dominate Column', 'Allies in this column gain +2 to all stats. Enemies in this column lose 2 from every stat.'],
    ['copy-altar', 'Copy Altar', 'If placed on a centre square, that square\'s stat on this card becomes 9.'],
    ['open-book', 'Open Book', 'Reveal the rival\'s whole hand and gain +2 Occult.'],
    ['final-pressure', 'Final Pressure', '+3 to all stats, plus +1 more for every centre square you currently control.'],
    ['pressure-flip', 'Pressure Flip', 'Steal 2 from each adjacent enemy\'s highest stat.'],
  ],
};

const FIRST_M = ['Harold', 'Wilf', 'Arthur', 'Colin', 'Derek', 'Norman', 'Stanley', 'Walter', 'Eric', 'Frank', 'Albert', 'George', 'Kenneth', 'Raymond', 'Clive', 'Gordon', 'Maurice', 'Percy', 'Dennis', 'Malcolm'];
const FIRST_F = ['Brenda', 'Mavis', 'Enid', 'Doris', 'Jean', 'Sylvia', 'Pauline', 'Edna', 'Hilda', 'Rita', 'Gladys', 'Nora', 'Vera', 'Joan', 'Edith', 'Maureen', 'Irene', 'Phyllis', 'Connie', 'Ada'];
const SURNAMES = ['Sutcliffe', 'Garside', 'Helliwell', 'Broadbent', 'Armitage', 'Womersley', 'Dyson', 'Crabtree', 'Earnshaw', 'Ackroyd', 'Bairstow', 'Pickles', 'Priestley', 'Greenwood', 'Haigh', 'Clegg', 'Battye', 'Sykes', 'Illingworth', 'Hirst', 'Firth', 'Oddy', 'Jowett', 'Binns', 'Mallinson', 'Rothery', 'Hepworth', 'Kenyon', 'Lumb', 'Pogson'];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function titleFromVibe(vibe, fallback) {
  const words = String(vibe || fallback).replace(/[^a-zA-Z0-9' -]/g, ' ').split(/\s+/).filter(Boolean);
  const skip = new Set(['a', 'an', 'the', 'with', 'and', 'in', 'of', 'on', 'at', 'to', 'from', 'caught', 'looking']);
  const picked = words.filter(w => !skip.has(w.toLowerCase())).slice(0, 3);
  const title = (picked.length ? picked : words.slice(0, 3)).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
  return title || fallback;
}

function statsFor(rarity, seed) {
  const ranges = {
    common: [2, 6], uncommon: [3, 7], rare: [3, 8], epic: [4, 8], legendary: [5, 9], mythic: [5, 9],
  };
  const [lo, hi] = ranges[rarity] || [2, 6];
  const keys = ['devotion', 'charm', 'menace', 'occult'];
  const stats = {};
  keys.forEach((k, i) => {
    const n = lo + (hash(seed + k + i) % (hi - lo + 1));
    stats[k] = n;
  });
  const peak = keys[hash(seed + 'peak') % 4];
  stats[peak] = Math.min(9, Math.max(stats[peak], hi));
  return stats;
}

function personFor(plate, used) {
  const pool = plate.gender === 'f' ? FIRST_F : plate.gender === 'm' ? FIRST_M : [...FIRST_M, ...FIRST_F];
  for (let i = 0; i < 80; i++) {
    const first = pool[hash(plate.id + 'f' + i) % pool.length];
    const last = SURNAMES[hash(plate.id + 's' + i) % SURNAMES.length];
    const name = `${first} ${last}`;
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  const fallback = `Local ${plate.id}`;
  used.add(fallback);
  return fallback;
}

const usedPortraits = new Set(FEATURED.map(c => c.portrait));
const usedPeople = new Set(FEATURED.map(c => c.person));
const byTier = { uncommon: [], rare: [], epic: [], legendary: [], mythic: [] };
for (const plate of plates) {
  if (usedPortraits.has(plate.id)) continue;
  if (byTier[plate.tier]) byTier[plate.tier].push(plate);
}

const assigned = [];
for (const [tier, moves] of Object.entries(NEW_MOVES)) {
  const pool = byTier[tier];
  if (pool.length < moves.length) throw new Error(`Not enough ${tier} plates for ${moves.length} moves`);
  moves.forEach((move, i) => {
    const plate = pool[i];
    usedPortraits.add(plate.id);
    assigned.push({ plate, move: { id: move[0], name: move[1], text: move[2] }, rarity: tier });
  });
}

const cards = FEATURED.map(card => ({
  ...card,
  portraitPath: `assets/portraits/${card.rarity}/${card.portrait}.webp`,
}));

for (const row of assigned) {
  const plate = row.plate;
  cards.push({
    id: plate.id,
    name: titleFromVibe(plate.vibe, plate.id),
    person: personFor(plate, usedPeople),
    stats: statsFor(row.rarity, plate.id),
    move: row.move,
    portrait: plate.id,
    rarity: row.rarity,
    portraitPath: plate.path,
  });
}

for (const plate of plates) {
  if (usedPortraits.has(plate.id)) continue;
  cards.push({
    id: plate.id,
    name: titleFromVibe(plate.vibe, plate.id),
    person: personFor(plate, usedPeople),
    stats: statsFor(plate.tier, plate.id),
    move: null,
    portrait: plate.id,
    rarity: plate.tier,
    portraitPath: plate.path,
  });
}

const specials = cards.filter(c => c.move);
const counts = {};
for (const c of specials) counts[c.rarity] = (counts[c.rarity] || 0) + 1;
if (cards.length !== plates.length) throw new Error(`roster ${cards.length} != plates ${plates.length}`);
if (specials.length !== 80) throw new Error(`specials ${specials.length}`);
if (counts.common) throw new Error('common specials');

const body = `// Siege the Altar roster — 264 Polaroid plates, 80 rarity-tiered special moves.
// Generated by tools/build_altar_roster.mjs. Common cards carry no special move.
export const CARD_POOL = ${JSON.stringify(cards, null, 2)};
`;
fs.writeFileSync(path.join(root, 'js/altar-roster.js'), body);
console.log('wrote', cards.length, 'cards,', specials.length, 'specials', counts);
