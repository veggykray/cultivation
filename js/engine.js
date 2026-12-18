// Pure game rules. No DOM, no database: everything here is deterministic from its inputs,
// so it can be unit-tested in Node and every player's device computes the same answer.
import { CONFIG, ROLES, ROLE_LEAN, SYNERGIES, ROOMS } from './config.js';

// ---------- seeded randomness ----------
export function hash(str) {
  let h1 = 0xdeadbeef ^ 0, h2 = 0x41c6ce57 ^ 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
export function rng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : hash(String(seed)) >>> 0;
  const f = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.normal = () => { let u = 0, v = 0; while (!u) u = f(); while (!v) v = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return f;
}
export function roll(expr, r) {
  const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(expr);
  const n = +m[1], sides = +m[2], mod = +(m[3] || 0);
  const dice = Array.from({ length: n }, () => r.int(1, sides));
  return { expr, dice, total: dice.reduce((a, b) => a + b, 0) + mod };
}
export function sampleWithoutReplacement(arr, k, r) {
  const a = arr.slice(); const out = [];
  for (let i = 0; i < k && a.length; i++) out.push(a.splice(Math.floor(r() * a.length), 1)[0]);
  return out;
}

// ---------- time ----------
export const DAY = 86400000, WEEK = 7 * DAY;
export const worldDay = now => Math.floor((now - CONFIG.worldEpoch) / DAY);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---------- anomaly cycles & rarity ----------
// Launch variety: most sites start fresh; a few have "lain unclaimed" for longer, so rare sites are rare.
export function initialReadySince(anchorId) {
  const u = (hash('stagger:' + anchorId) % 10000) / 10000;
  const row = CONFIG.launchStagger.find(r => u < r[0]) || CONFIG.launchStagger.at(-1);
  const weeks = row[1] + (hash('stagger2:' + anchorId) % 1000) / 1000 * (row[2] - row[1]);
  return CONFIG.launchAt - Math.round(weeks * WEEK);
}
export function anomalyState(anchorId, doc, now) {
  const cycle = doc?.cycle ?? 0;
  const readySince = doc?.readySince ?? initialReadySince(anchorId);
  if (now < readySince) return { cycle, readySince, ready: false, cooldownLeft: readySince - now, tier: CONFIG.tiers[0], tierIndex: 0 };
  const weeks = (now - readySince) / WEEK;
  let ti = 0; CONFIG.tiers.forEach((t, i) => { if (weeks >= t.weeks) ti = i; });
  const next = CONFIG.tiers[ti + 1];
  return { cycle, readySince, ready: true, weeks, tier: CONFIG.tiers[ti], tierIndex: ti, nextTier: next, nextIn: next ? readySince + next.weeks * WEEK - now : null };
}
export const tierById = id => CONFIG.tiers.find(t => t.id === id) || CONFIG.tiers[0];

// ---------- geography ----------
export const dist = (a, b) => Math.hypot(a.E - b.E, a.N - b.N);
export function checkClaimPosition(pos, anchor, now) {
  if (!pos) return { ok: false, code: 'no_position', msg: 'No position yet. Allow location, or drop a development pin on the map.' };
  if (now - pos.at > 2 * 60 * 1000) return { ok: false, code: 'stale', msg: 'That fix is more than two minutes old. Take another and try again.' };
  if (pos.accuracy > CONFIG.maxAccuracyM) return { ok: false, code: 'inaccurate', msg: `The fix only knows you to ${Math.round(pos.accuracy)} m. Step into open sky and retry.` };
  const d = dist(pos, anchor);
  const r = anchor.radius || CONFIG.claimRadiusM;
  if (d > r) return { ok: false, code: 'range', msg: `You are ${Math.round(d)} m off. Come within ${r} m, on the pavement, somewhere public.`, d };
  return { ok: true, d };
}
// WGS84 lat/lon -> British National Grid (Helmert + Transverse Mercator), ~5 m accuracy
export function wgs84ToBng(lat, lon) {
  const rad = Math.PI / 180;
  let a = 6378137, b = 6356752.314245, e2 = 1 - (b * b) / (a * a);
  let φ = lat * rad, λ = lon * rad;
  let ν = a / Math.sqrt(1 - e2 * Math.sin(φ) ** 2);
  let x = ν * Math.cos(φ) * Math.cos(λ), y = ν * Math.cos(φ) * Math.sin(λ), z = (1 - e2) * ν * Math.sin(φ);
  const tx = -446.448, ty = 125.157, tz = -542.06, s = 20.4894e-6, rx = -0.1502 / 3600 * rad, ry = -0.247 / 3600 * rad, rz = -0.8421 / 3600 * rad;
  const x2 = tx + (1 + s) * x - rz * y + ry * z, y2 = ty + rz * x + (1 + s) * y - rx * z, z2 = tz - ry * x + rx * y + (1 + s) * z;
  a = 6377563.396; b = 6356256.909; e2 = 1 - (b * b) / (a * a);
  const p = Math.sqrt(x2 * x2 + y2 * y2); φ = Math.atan2(z2, p * (1 - e2)); let φp;
  do { φp = φ; ν = a / Math.sqrt(1 - e2 * Math.sin(φ) ** 2); φ = Math.atan2(z2 + e2 * ν * Math.sin(φ), p); } while (Math.abs(φ - φp) > 1e-12);
  λ = Math.atan2(y2, x2);
  const F0 = 0.9996012717, φ0 = 49 * rad, λ0 = -2 * rad, N0 = -100000, E0 = 400000, n = (a - b) / (a + b);
  ν = a * F0 / Math.sqrt(1 - e2 * Math.sin(φ) ** 2); const ρ = a * F0 * (1 - e2) / Math.pow(1 - e2 * Math.sin(φ) ** 2, 1.5), η2 = ν / ρ - 1;
  const Ma = (1 + n + 5 / 4 * n * n + 5 / 4 * n ** 3) * (φ - φ0), Mb = (3 * n + 3 * n * n + 21 / 8 * n ** 3) * Math.sin(φ - φ0) * Math.cos(φ + φ0);
  const Mc = (15 / 8 * n * n + 15 / 8 * n ** 3) * Math.sin(2 * (φ - φ0)) * Math.cos(2 * (φ + φ0)), Md = 35 / 24 * n ** 3 * Math.sin(3 * (φ - φ0)) * Math.cos(3 * (φ + φ0));
  const M = b * F0 * (Ma - Mb + Mc - Md), c = Math.cos(φ), t = Math.tan(φ);
  const I = M + N0, II = ν / 2 * Math.sin(φ) * c, III = ν / 24 * Math.sin(φ) * c ** 3 * (5 - t * t + 9 * η2), IIIA = ν / 720 * Math.sin(φ) * c ** 5 * (61 - 58 * t * t + t ** 4);
  const IV = ν * c, V = ν / 6 * c ** 3 * (ν / ρ - t * t), VI = ν / 120 * c ** 5 * (5 - 18 * t * t + t ** 4 + 14 * η2 - 58 * t * t * η2);
  const Δλ = λ - λ0;
  return { N: I + II * Δλ ** 2 + III * Δλ ** 4 + IIIA * Δλ ** 6, E: E0 + IV * Δλ + V * Δλ ** 3 + VI * Δλ ** 5 };
}
export function pointInRings(E, N, rings) {
  let inside = false;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > N) !== (yj > N) && E < (xj - xi) * (N - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// ---------- characters ----------
// Names, quirks and knacks get stranger as the plate does.
// common/uncommon: pub-corner nicknames. rare/epic: parish figures. legendary/mythic: the tops.
const LOCAL_NICKS = ['Damp', 'Slippery', 'No-Change', 'Wet', 'Backwards', 'Thursday', 'Spare', 'After-Hours', 'Second-Best', 'Nearly', 'Borrowed', 'Left-Hand', 'Unpaid', 'Half-Measure', 'Wrong-Change', 'Early-Doors', 'Last-Orders', 'Soft-Lad', 'Hard-Water', 'Bus-Stop', 'Tea-Stained', 'One-Sock', 'Both-Pockets', 'Low-Tide'];
const LOCAL_FIRST = ['Trevor', 'Malcolm', 'Ken', 'Neville', 'Beryl', 'Mavis', 'Colin', 'Sandra', 'Keith', 'Denise', 'Barry', 'Linda', 'Geoff', 'Pauline', 'Derek', 'Sheila', 'Raymond', 'Joyce', 'Alan', 'Pat', 'Maureen', 'Brian', 'Shirley', 'Clive', 'Hazel', 'Norman', 'Edna', 'Harold', 'Gladys', 'Ivor', 'Doreen', 'Leslie', 'Eileen', 'Gordon', 'Vera', 'Roy', 'Kathleen', 'Stanley', 'Irene', 'Frank'];
const LOCAL_LAST = ['Clough', 'Ackroyd', 'Barraclough', 'Crabtree', 'Dyson', 'Earnshaw', 'Fielden', 'Greenwood', 'Haigh', 'Holroyd', 'Ingham', 'Kershaw', 'Lumb', 'Naylor', 'Oldroyd', 'Pickles', 'Ramsden', 'Thornber', 'Uttley', 'Whiteley', 'Wadsworth', 'Hirst', 'Brook', 'Shackleton', 'Sugden', 'Firth', 'Hanson', 'Lister', 'Hargreaves', 'Bottomley', 'Stansfield', 'Beaumont', 'Murgatroyd', 'Akhtar', 'Hussain', 'Begum', 'Kowalski', 'Brennan'];
const LOCAL_FROM = ['the Bin Shed', 'the Bus Depot', 'the Kettle Queue', 'the Lock-Up', 'the Chip Queue', 'the Allotment Gate', 'the Mill Canteen', 'the Night Bus', 'the Lost Property', 'the Chapel Porch', 'the Coal Bunker', 'the Telephone Box', 'the Launderette', 'the Bowling Hut', 'the Substation', 'the Snooker Hall', 'the Pie Window', 'the Reservoir Path', 'the Cloakroom', 'the Odd-Job Board'];
const LOCAL_THE = ['Meter-Reader', 'Kettle-Watcher', 'Change-Counter', 'Coat-Check', 'Ticket Inspector', 'Night Porter', 'Second Key', 'Fuse-Box', 'Raffle Steward', 'Last Pint', 'Odd-Job', 'Hymn-Hummer', 'Window-Tapper', 'Gravy-Boat', 'Bin-Roster', 'Wrong Bus', 'Parish Whisper', 'Cloakroom Ghost'];
const COMPOUNDS = ['Two-Coat', 'Three-Biscuit', 'One-Glove', 'Half-Pint', 'Double-Locked', 'No-Show', 'Wrong-Way', 'Second-Best', 'Both-Shoes', 'Single-Sock', 'Extra-Chair', 'Four-O\'Clock'];

const RARE_NAMES = ['Vicar-Adjacent Roy', 'Old Mother Tallow', 'The Biscuit-Tin Archivist', 'Deacon Damp-Course', 'Sister Paraffin', 'Father Half-Measure', 'The Side-Chapel Treasurer', 'Auntie Candle-End', 'The Font Polisher', 'Brother Loose-Change', 'The Vestry Moth', 'Madam Pew-Rent', 'The Offertory Auditor', 'Uncle Grave-Shift', 'The Hymn-Number Boy', 'Sister Second-Collection', 'The Organ-Loft Lodger', 'Parish-Clock Dennis', 'The Collection-Plate Widow', 'Verger Without Portfolio', 'The Choir-Robes Woman', 'Old Man Lych', 'The Pulpit Stand-In', 'Auntie Low-Sunday', 'The Bell-Rope Niece', 'Brother Soft-Wax', 'The Crypt Keyholder', 'Mother Last-Rites-ish', 'The Alms-Box Auditor', 'Sister Unconfirmed', 'The Sexton\'s Lodger', 'Deacon of the Boiler', 'The Candle Invoice', 'Uncle After-Evensong', 'The Parish Magazine', 'Roy from the Wrong Pew'];
const EPIC_NAMES = ['The Biscuit-Tin Archivist', 'Deacon Damp-Course', 'Sister Paraffin', 'Canon of the Back Stairs', 'The Reliquary Aunt', 'Bishop of the Bus Stop', 'Our Janet of the Cellar', 'The Thurible Accountant', 'Mother No-Window', 'The Vestment Moth', 'Archdeacon of Damp', 'The Confessional Typist', 'Saint of the Coal Hole', 'The Mitre That Isn\'t', 'Sister of the Wrong Saint', 'The Censer on Hire', 'Father Out-of-Parish', 'The Crypt Inventory', 'Auntie Extreme Unction', 'The Procession That Waited', 'Brother Pall', 'The Font That Remembers', 'Lady Chapel, Unofficial', 'The Incense Ledger', 'Deacon of Abandoned Pews', 'The Waxworks Verger', 'Mother Low-Candle', 'The Offertory That Came Back', 'Sister Night-Office', 'The Bell That Rings Itself', 'Uncle Thurible', 'The Parish Boundary', 'Canon Soft-Step', 'The Vestry That Locks From Inside', 'Her of the Side Altar', 'The Collection That Wouldn\'t Count'];
const LEGENDARY_NAMES = ['The Nine-Fingered Bellman', 'Brother Dripping', 'The Moor-Edge Sexton', 'Auntie of the Last Lamp', 'The Reservoir Warden', 'Grandmother Mileage', 'The Hare That Pays Rent', 'Old Tom of the Standing Water', 'The Bell That Learned a Name', 'Sister of the Unmarked Mile', 'The Fog Bank Treasurer', 'Uncle Stone-Stile', 'The Choir Under the Reservoir', 'Mother of Empty Pews', 'The Lantern That Walks Back', 'Brother Peat', 'The Sexton Who Clocks Off Late', 'Our Lad of the Cattle Grid', 'The Mossed Verger', 'Auntie Black-Ice', 'The Knocker-Up of Graves', 'The Milepost With Opinions', 'Father of the Wrong Weather', 'The Bell-Rope That Shortened', 'Dame of the Drowned Field', 'The Watcher on the Packhorse Track', 'Brother of the Ninth Chimney', 'The Sexton\'s Better Half'];
const MYTHIC_NAMES = ['Auntie Nothing', 'Our Lady of the Reservoir', 'The Moor-Edge Sexton', 'Brother Dripping', 'The Nine-Fingered Bellman', 'That Which Keeps the Gate', 'The Congregation Under the Water', 'Our Mam of the Unmapped Mile', 'The Bell Without a Tower', 'Grandfather Fog', 'The Saint of Standing Stones', 'She Who Counts the Chimneys', 'The Drowned Choir-Master', 'Uncle Nobody-Home', 'The Hare Archbishop', 'Our Lady of the Last Bus', 'The Sexton of Unbuilt Graves', 'Brother of the Red Leak', 'The Reservoir\'s Churchwarden', 'Auntie Before the Parish', 'The Name on the Empty Pew', 'The Weather That Joined'];

const NATURE = {
  local: ['shifty', 'damp', 'overfamiliar', 'tight with money', 'cheerful in a worrying way', 'litigious', 'devout about bins', 'allergic to eye contact', 'generous with other people\'s biscuits', 'punctual', 'soggy', 'conspiratorial', 'polite until the raffle', 'permanently early', 'unable to whisper'],
  parish: ['watchful', 'unctuous', 'patient as damp', 'secretive', 'soft-voiced', 'ceremonial', 'prone to omens', 'meticulous', 'funereal', 'kind to birds and not to minutes', 'candle-economical', 'over-rehearsed'],
  folk: ['unblinking', 'weather-led', 'older than the story', 'polite', 'absent between sentences', 'fond', 'tidal', 'wrong-smiling', 'bell-struck', 'reservoir-still', 'locally mythical', 'on first-name terms with fog'],
};
const QUIRKS = {
  local: [
    'banned from three post offices for paying in wet coins',
    'insists the council bin lorry is following him',
    'never blinks during the raffle',
    'sings hymns on the bus and apologises to the driver afterwards',
    'loses his keys before every rite and finds them in the teapot',
    'keeps a second coat on the radiator in case the first one tells',
    'counts the change twice and still comes up short',
    'will not sit with his back to a serving hatch',
    'writes complaints to the bus company in pencil, so they can be taken back',
    'knows every shortcut that makes the journey longer',
    'brings a flask to a funeral and offers it round',
    'calls every vicar "our lad" regardless of age',
    'keeps raffle tickets from draws that have not happened yet',
    'nods at CCTV cameras as if they were chapel elders',
    'pays for a pie with a postal order',
    'whispers the shipping forecast over the bingo',
    'has a library card for a town that will not have him',
    'leaves damp footprints that point the wrong way',
    'introduces himself with someone else\'s name, then corrects it too late',
    'keeps a notebook of car number plates he has decided are omens',
    'refuses a seat if the upholstery is "looking at him"',
    'arrives with a carrier bag and will not say what is in it',
    'laughs only at the wrong part of a story',
    'has strong views on other people\'s curtains',
    'asks the kettle\'s permission before pouring',
    'claims the town hall clock owes him twenty minutes',
    'saves rubber bands in case of a shortage of rubber bands',
    'will haggle with a collection plate',
  ],
  parish: [
    'irons the hymn numbers before the service',
    'keeps a biscuit tin of other people\'s confessions, labelled by year',
    'lights candles from the wrong end of the sermon',
    'knows which pews are load-bearing',
    'addresses the boiler as if it were on the rota',
    'files damp in its own drawer',
    'will not consecrate a room that has not been hoovered',
    'counts the congregation by the coats, not the people',
    'speaks Latin only to the electricity meter',
    'keeps a spare sermon in case this one goes missing',
    'polishes the collection plate until it shows tomorrow',
    'refuses to bury a rumour until it has had a service',
    'takes minutes of silences',
    'knows the Christian name of every leak in the roof',
    'bows to the fuse box on the way out',
    'keeps mothballs in the reliquary "for the small saints"',
    'corrects the creed under his breath and in biro',
    'has a key that fits no door in the building and uses it anyway',
    'arranges chairs for people who have not been invited',
    'sniffs the wine and sends it back',
    'writes the notices in a hand that looks older than the noticeboard',
    'will only take the back stairs, which the building does not officially have',
  ],
  folk: [
    'the rain on their coat is never the rain that is falling',
    'bells in the next valley ring when they clear their throat',
    'casts a shadow that clocks off earlier than they do',
    'knows the names of stones that have not been introduced',
    'leaves footprints that fill with water on a dry path',
    'the reservoir drops an inch when they are disappointed',
    'birds stop talking until they have passed the stile',
    'their hymn has a verse the book left out on purpose',
    'counts to nine and then does not',
    'fog comes in to hear them and leaves when asked',
    'the moor recognises their boots and makes an exception',
    'candles lean toward them like parishioners',
    'they remember funerals that are still on the calendar',
    'sheep will not look at them, which the sheep consider polite',
    'their lantern burns peat-coloured even with a new wick',
    'they knock on gates that were taken down in 1968, and something answers',
    'water in a glass turns to face them',
    'they speak kindly to things that are not considered things',
  ],
};
const PASTS = {
  local: [
    'They did nights at the mill until the mill did without them.',
    'They ran the lost-property cage at the bus station and kept the interesting losses.',
    'They read meters and, when the numbers were rude, read them again more quietly.',
    'They worked the pie window and knew the order before the customer did, which unsettled both parties.',
    'They drove the last bus over the tops and sometimes waited for passengers who were not at the stop yet.',
    'They kept the books for a bowling club that had more feuds than members.',
    'They sold second-hand coats and could tell you who had been sad in them.',
    'They were a school caretaker who locked up after the building had already left.',
    'They did the pools round and delivered news that was not on the coupon.',
    'They stacked chairs at the working men\'s club and heard the chairs stack themselves back.',
    'They mended tellies and left a bit of the previous owner in the picture, by accident.',
    'They clerked at the town hall and filed people under the wrong street on purpose, to be kind.',
  ],
  parish: [
    'They had a title the diocese did not recognise and a key it could not get back.',
    'They typed the parish magazine and added a sentence each month that nobody had approved.',
    'They polished brass until the brass started making suggestions.',
    'They sat with the dying and took excellent notes.',
    'They audited the alms and found a coin from a reign that has not happened.',
    'They led the choir from a pitch only the boiler could hear.',
    'They catalogued the vestry and discovered a drawer of spare Sundays.',
    'They stood in for a vicar who was only late, and then the vicar stayed late.',
    'They kept the cemetery plan and pencilled in visitors.',
    'They laundered vestments and hung them where the wind could confess.',
  ],
  folk: [
    'They were already on the moor when the parish boundary was drawn, and the boundary went round them.',
    'They rang a bell for a church that had been taken down to build the reservoir.',
    'They kept a light in a window that maps insist is a field.',
    'They walked the coffin road so often the road started walking them back.',
    'They were the last person a drowned village still had on its electoral roll.',
    'They minded a stile that does not appear until you are tired.',
    'They counted chimneys for the council and one of the chimneys counted back.',
    'They were sent for when the fog misbehaved.',
  ],
};
const TURNS = {
  local: [
    'The hall took them in after the third post office made it official.',
    'They came to a jumble sale and left on the rota.',
    'A notice in the newsagent window used their name, which they had not given.',
    'Someone saved them a chair and they have been sitting in it since.',
    'The bin lorry stopped outside on a day it had no business in the street, and they took the hint.',
    'They put a wet coin in the offertory as a joke and the coin dried into a different denomination.',
    'A raffle they did not enter declared them the winner of a job.',
    'They missed the last bus and the walk home was shorter through our door.',
  ],
  parish: [
    'A margin in the minute book addressed them by a title they then grew into.',
    'The boiler knocked in Morse and they, unfortunately, answered.',
    'They opened the biscuit tin and the tin had been keeping minutes.',
    'Candle smoke wrote their name on the ceiling, politely.',
    'They stayed after evensong to lock up and the lock deferred to them.',
    'A funeral they were only attending asked them to speak, and the speech was already written.',
    'The diocese sent a letter of mild concern, which they filed under invitations.',
  ],
  folk: [
    'The reservoir gave back a bell, and the bell gave them the job.',
    'They blinked and a winter had agreed with them.',
    'Fog came to the back door and waited, hat in hand, so they let it join.',
    'Nine crows and a tenth that was not a crow held a meeting about them.',
    'A stile asked them to mind it, and the request was older than the wood.',
    'They were introduced to the hall by someone who was not in the room.',
    'The moor sent them down with a message and they have not delivered it yet, which is the point.',
  ],
};
const QUOTES = {
  local: [
    'I\'ve paid. The coins were wet, that\'s different.',
    'Don\'t look at the bin lorry. It\'s looking at you.',
    'I\'ll have a tea if the kettle\'s in a good mood.',
    'Some of us are on the rota. Some of us are the rota.',
    'I weren\'t staring. The raffle were.',
    'Keep the receipt. The town hall has moods.',
    'If anyone asks, I was at the pie window.',
    'Wrong change is still change. Write it down.',
    'I don\'t do eye contact. I do attendance.',
    'The bus knows. Don\'t make me say it on the bus.',
    'Lock the shed. Not because of thieves. Because of Thursday.',
    'I brought a coat for the coat I\'m wearing.',
  ],
  parish: [
    'The minutes are accurate. The meeting hasn\'t happened yet.',
    'Mind the third pew. It collects.',
    'We don\'t worship the boiler. We keep it informed.',
    'A confession is just filing, done with the lights low.',
    'If the candle gutters, that\'s a vote.',
    'I have buried tidier secrets than this.',
    'The diocese can write. The vestry answers.',
    'Count the coats. The people are a courtesy.',
    'Paraffin is a kind of honesty.',
    'Don\'t cross the font in wet shoes. It takes it personally.',
  ],
  folk: [
    'The water keeps the choir in tune. Don\'t drain it.',
    'I had nine fingers before the bell had opinions.',
    'Knock twice if you\'re alive. Once is showing off.',
    'Fog is just the parish doing the rounds.',
    'Some graves are rented. Ours are on the payroll.',
    'The moor doesn\'t forget. It just waits for the bus.',
    'Call me nothing. It answers faster.',
    'A reservoir is a church that learned to swim.',
    'Don\'t count me. I was already in the number.',
    'When the stile moves, you were late, not lost.',
  ],
};

const perk = (name, text, fx, scale = 'minor') => ({ name, text, fx, scale });
const COMMON_PERKS = [
  perk('Bus Hymnal', 'Sings hymns on the bus: +1 Chaos when played.', { chaos: 1 }),
  perk('Raffle Stare', 'Never blinks during the raffle: +1 power.', { power: 1 }),
  perk('Wet Coins', 'Pays in wet coins and somehow the sum is right: +1 power.', { power: 1 }),
  perk('Bin Roster', 'Knows the bin day better than the council: +1 power.', { power: 1 }),
  perk('Spare Kettle', 'Can get a brew out of a cold tap: +1 power.', { power: 1 }),
  perk('Early Doors', 'Arrives before the caretaker and lets themselves in: +1 power.', { power: 1 }),
  perk('Coat of Coats', 'Is wearing the right number of coats for the omen: +1 power.', { power: 1 }),
  perk('Queue Sense', 'Knows who is about to leave the queue: +1 power.', { power: 1 }),
  perk('Soft Laugh', 'Laughs in the wrong place and the room agrees: +1 power.', { power: 1 }),
  perk('Carrier Bag', 'The bag contains exactly the thing: +1 power.', { power: 1 }),
  perk('Bus Times', 'Quotes a timetable that is more accurate than the bus: +1 power.', { power: 1 }),
  perk('Pie Window', 'Was owed a favour by the pie window: +1 power.', { power: 1 }),
];
const COMMON_LIABILITIES = [
  perk('Lost Keys', 'Loses his keys before every rite: -1 hand variance.', { variance: -1 }, 'liability'),
  perk('Bin Lorry', 'Insists the council bin lorry is following him: +1 Chaos when played.', { chaos: 1 }, 'liability'),
  perk('Wrong Coat', 'Turns up in the wrong coat: -1 power.', { power: -1 }, 'liability'),
  perk('No Change', 'Has no change, ever, including metaphorically: -1 hand variance.', { variance: -1 }, 'liability'),
  perk('Damp Seat', 'Leaves a damp seat and an atmosphere: -1 power.', { power: -1 }, 'liability'),
  perk('Chip-Queue Hymn', 'Starts a hymn in the chip queue: +1 Chaos when played.', { chaos: 1 }, 'liability'),
  perk('Apologises to Doors', 'Loses a beat apologising to the door: -1 power.', { power: -1 }, 'liability'),
  perk('Route Numbers', 'Gives directions only as bus routes: -1 hand variance.', { variance: -1 }, 'liability'),
];
const UNCOMMON_PERKS = [
  perk('Back-Room Credit', 'The newsagent will take a message, and a threat: +2 power.', { power: 2 }, 'solid'),
  perk('Allotment Omen', 'Reads the brassicas like a parish notice: +2 power.', { power: 2 }, 'solid'),
  perk('Night-Bus Gospel', 'The last bus stops where they are standing: +1 variance.', { variance: 1, power: 1 }, 'solid'),
  perk('Second Key', 'Has the key to the key cupboard: +2 power.', { power: 2 }, 'solid'),
  perk('Jumble Eye', 'Prices a secret before it is told: +2 power.', { power: 2 }, 'solid'),
  perk('Working Men\'s Calm', 'Can quiet a room by clearing their throat: +2 power.', { power: 2 }, 'solid'),
  perk('Meter Reading', 'Knows which numbers are lying: +2 power.', { power: 2 }, 'solid'),
  perk('Lost Property', 'Returns with what you did not know you\'d dropped: +2 power.', { power: 2 }, 'solid'),
  perk('Radiator Coat', 'The spare coat attends even if they cannot: +1 variance.', { variance: 1, power: 1 }, 'solid'),
  perk('Club Secretary', 'The minutes will say what needs saying: +2 power.', { power: 2 }, 'solid'),
];
const RARE_PERKS = [
  perk('Vestry Credit', 'The building lets them owe it: +3 power.', { power: 3 }, 'solid'),
  perk('Margin Note', 'Their handwriting is already in the book: +3 power.', { power: 3 }, 'solid'),
  perk('Boiler Psalms', 'The heating comes on when they are right: +3 power.', { power: 3 }, 'solid'),
  perk('Pew Rent', 'Someone is paying to sit near them: +2 power, and it tells.', { power: 2, variance: 1 }, 'solid'),
  perk('Damp Course', 'Rising damp stops at their shoes: +3 power.', { power: 3 }, 'solid'),
  perk('Candle Audit', 'Knows which flame is decorative: +3 power.', { power: 3 }, 'solid'),
  perk('Side Altar', 'Keeps a devotion the main aisle does not ask about: +1 power per 3 Devotion.', { scale: { stat: 'devotion', every: 3, power: 1 }, power: 1 }, 'solid'),
  perk('Soft Wax', 'Seals a promise so it cannot be opened neatly: +3 power.', { power: 3 }, 'solid'),
  perk('Choir Robes', 'The robe remembers the last voice: +3 power.', { power: 3 }, 'solid'),
  perk('Parish Boundary', 'Knows where the parish actually ends: +3 power.', { power: 3 }, 'solid'),
];
const EPIC_PERKS = [
  perk('Back-Stairs Canon', 'The unofficial way round is doctrine: +4 power.', { power: 4, synergy: 2 }, 'strong'),
  perk('Thurible Account', 'Incense, itemised: +4 power, and the roles agree.', { power: 4, synergy: 2 }, 'strong'),
  perk('Confessional Typing', 'Types what you meant to confess: +4 power.', { power: 4 }, 'strong'),
  perk('Paraffin Halo', 'The lamp prefers them: +1 power per 3 Occult.', { scale: { stat: 'occult', every: 3, power: 1 }, power: 2 }, 'strong'),
  perk('Load-Bearing Pew', 'The room rests on their attention: +4 power.', { power: 4, synergy: 2 }, 'strong'),
  perk('Mitre of Sorts', 'People kneel and then pretend they dropped something: +4 power.', { power: 4 }, 'strong'),
  perk('Cellar Office', 'Does their best work where the sherry is kept: +4 power if Occult is 8 or more.', { ifStat: { stat: 'occult', at: 8, power: 4 }, power: 2 }, 'strong'),
  perk('Procession', 'Others fall into step: +4 power, and a triggered pairing hits harder.', { power: 4, synergy: 3 }, 'strong'),
  perk('Extreme Unction', 'Closes a matter that was still talking: +4 power.', { power: 4 }, 'strong'),
  perk('Wax and Minutes', 'The record and the seal are the same object: +4 power.', { power: 4, synergy: 2 }, 'strong'),
];
const LEGENDARY_MAJOR = [
  perk('Nine-Fingered Count', 'Counts the hand and the hand comes up short for the other side: +6 power.', { power: 6, aura: 3 }, 'major'),
  perk('Bell That Knows', 'A bell answers their play: +6 power.', { power: 6, synergy: 3 }, 'major'),
  perk('Reservoir Choir', 'The drowned seats vote with them: +5 to the hand.', { aura: 5, power: 3 }, 'major'),
  perk('Moor Lease', 'The tops have let them the night: +6 power.', { power: 6 }, 'major'),
  perk('Peat Gospel', 'Every point of Occult past the old scale still counts: +2 power per 3 Occult.', { scale: { stat: 'occult', every: 3, power: 2 }, power: 2 }, 'major'),
  perk('Stile Covenant', 'Paths open because they ask: +6 power.', { power: 6, aura: 2 }, 'major'),
  perk('Knocker-Up', 'Wakes what should have stayed down, on our side: +6 power.', { power: 6 }, 'major'),
  perk('Black-Ice Collection', 'The road pays in: +6 power if Menace is 8 or more.', { ifStat: { stat: 'menace', at: 8, power: 6 }, power: 3 }, 'major'),
];
const LEGENDARY_MINOR = [
  perk('Lamp Oil', 'Their light does not gutter: +2 power.', { power: 2, variance: 1 }, 'trait'),
  perk('Fog Manners', 'The weather minds itself: -1 Chaos when played.', { chaos: -1, power: 1 }, 'trait'),
  perk('Boot Exception', 'The moor lets them pass: +1 variance.', { variance: 1, power: 1 }, 'trait'),
  perk('Soft Bell', 'A small bell in the pocket: +2 power.', { power: 2 }, 'trait'),
  perk('Milepost', 'They are exactly where the story needs: +2 power.', { power: 2 }, 'trait'),
  perk('Sheep Politeness', 'Nothing on four legs contradicts them: +2 power.', { power: 2 }, 'trait'),
  perk('Spare Verse', 'Knows the verse that was cut: +2 power.', { power: 2, synergy: 1 }, 'trait'),
  perk('Dry Path', 'Arrives unmuddied, which is worse: +1 variance.', { variance: 1 }, 'trait'),
];
const MYTHIC_MAJOR = [
  perk('Our Lady\'s Depth', 'The reservoir stands up and is counted: +8 power.', { power: 8, aura: 4 }, 'major'),
  perk('Auntie Nothing', 'Being uncounted is a weapon: +6 to the whole hand.', { aura: 6, power: 4 }, 'major'),
  perk('Red Leak', 'The plate remembers a colour the room does not: +8 power.', { power: 8 }, 'major'),
  perk('Unbuilt Grave', 'They bury the result before it is announced: +8 power.', { power: 8, synergy: 3 }, 'major'),
  perk('Churchwarden of Water', 'Occult past 10 still tithes: +2 power per 2 Occult.', { scale: { stat: 'occult', every: 2, power: 2 }, power: 2 }, 'major'),
  perk('Last Bus Relic', 'The route ends where they say: +8 power.', { power: 8, aura: 3 }, 'major'),
  perk('Hare Archbishop', 'Something old has given them the parish: +8 power.', { power: 8, synergy: 4 }, 'major'),
  perk('Before the Parish', 'Rules arrive already agreeing with them: +7 power and the hand swells.', { power: 7, aura: 5 }, 'major'),
];
const MYTHIC_MINOR = [
  perk('Eerie Lantern', 'The lamp looks back: +3 power.', { power: 3, variance: 1 }, 'trait'),
  perk('Wax Crown', 'Drip by drip, the room kneels: +3 power.', { power: 3 }, 'trait'),
  perk('Bells in the Pocket', 'Small bells, wrong weather: +2 variance.', { variance: 2, power: 1 }, 'trait'),
  perk('Veil Politeness', 'They hold a door that is not there: +3 power.', { power: 3 }, 'trait'),
  perk('Menace of the Mile', 'If Menace is 10 or more, the path clears: +4 power.', { ifStat: { stat: 'menace', at: 10, power: 4 }, power: 1 }, 'trait'),
  perk('Charm of the Drowned', 'If Charm is 10 or more, the choir joins: +4 power.', { ifStat: { stat: 'charm', at: 10, power: 4 }, power: 1 }, 'trait'),
  perk('Devotion of Stone', 'If Devotion is 10 or more, the stile holds: +4 power.', { ifStat: { stat: 'devotion', at: 10, power: 4 }, power: 1 }, 'trait'),
  perk('Still Water', 'Nothing ripples unless they allow it: +3 power.', { power: 3, chaos: -1 }, 'trait'),
];

const NAME_BAND = { common: 'local', uncommon: 'local', rare: 'parish', epic: 'parish', legendary: 'folk', mythic: 'folk' };
const RARITY_ORDER = CONFIG.tiers.map(t => t.id);
export const rarityIndex = id => RARITY_ORDER.indexOf(id);
export const STAT_KEYS = ['devotion', 'charm', 'menace', 'occult'];
const LEGACY_STATS = { loyalty: 'devotion', charisma: 'charm', strength: 'menace', cunning: 'occult' };
export function canonicalStat(stat) { return LEGACY_STATS[stat] || stat; }

export function statBand(rarity) {
  const b = CONFIG.statBudget[rarity] || CONFIG.statBudget.common;
  if (Array.isArray(b)) return { min: b[0], max: b[1] };
  if (typeof b === 'number') return { min: b, max: b };
  return { min: b.min, max: b.max };
}
export function statCapFor(rarity) {
  return CONFIG.statCap?.[rarity] ?? 10;
}

const numStat = v => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
export function memberStats(m) {
  const s = m?.stats || {};
  return {
    devotion: numStat(s.devotion) ?? numStat(s.loyalty) ?? 0,
    charm: numStat(s.charm) ?? numStat(s.charisma) ?? 0,
    menace: numStat(s.menace) ?? numStat(s.strength) ?? 0,
    occult: numStat(s.occult) ?? numStat(s.cunning) ?? 0,
  };
}
export function traitsOf(m) {
  return [...(m?.perks || []), ...(m?.liabilities || [])];
}
export const power = m => {
  const s = memberStats(m);
  return s.devotion + s.charm + s.menace + s.occult;
};

function isShiftyLocal(name) {
  if (/["“”]/.test(name) || / from the /.test(name) || / the /.test(name) || /-/.test(name)) return true;
  return LOCAL_NICKS.some(n => name === n || name.startsWith(n + ' '));
}
export function nameInBand(name, rarity) {
  if (rarity === 'rare') return RARE_NAMES.includes(name);
  if (rarity === 'epic') return EPIC_NAMES.includes(name);
  if (rarity === 'legendary') return LEGENDARY_NAMES.includes(name);
  if (rarity === 'mythic') return MYTHIC_NAMES.includes(name);
  return isShiftyLocal(name);
}

function localName(r, rarity) {
  const styles = rarity === 'uncommon' ? [1, 2, 2, 3, 3, 0] : [0, 0, 1, 2, 3, 4];
  const style = styles[r.int(0, styles.length - 1)];
  const first = r.pick(LOCAL_FIRST), last = r.pick(LOCAL_LAST), nick = r.pick(LOCAL_NICKS);
  if (style === 0) return `"${nick}" ${first} ${last}`;
  if (style === 1) return `${r.pick(COMPOUNDS)} ${first}`;
  if (style === 2) return `${first} from ${r.pick(LOCAL_FROM)}`;
  if (style === 3) return `${first} the ${r.pick(LOCAL_THE)}`;
  return `${nick} ${first}`;
}
function nameFor(r, rarity) {
  if (rarity === 'rare') return r.pick(RARE_NAMES);
  if (rarity === 'epic') return r.pick(EPIC_NAMES);
  if (rarity === 'legendary') return r.pick(LEGENDARY_NAMES);
  if (rarity === 'mythic') return r.pick(MYTHIC_NAMES);
  return localName(r, rarity);
}

function rollStats(r, rarity, role) {
  const { min, max } = statBand(rarity);
  const cap = statCapFor(rarity);
  const total = r.int(min, max);
  const lean = ROLE_LEAN[role] || [1, 1, 1, 1];
  const order = [0, 1, 2, 3].sort((a, b) => (lean[b] - lean[a]) || (a - b));
  const spikeBase = { common: 0.4, uncommon: 0.46, rare: 0.58, epic: 0.64, legendary: 0.7, mythic: 0.74 }[rarity] || 0.4;
  const high = ['rare', 'epic', 'legendary', 'mythic'].includes(rarity);
  let primary = Math.round(total * clamp(spikeBase + (r() - 0.5) * 0.08, 0.32, 0.84));
  primary = clamp(primary, 1, cap);
  let remain = total - primary;
  let secondary = Math.round(remain * (high ? 0.62 : 0.45));
  secondary = clamp(secondary, 0, Math.min(cap, remain));
  remain -= secondary;
  let weak = Math.round(remain * (high ? 0.12 : 0.34));
  weak = clamp(weak, 0, Math.min(cap, remain));
  let tertiary = clamp(remain - weak, 0, cap);
  let spill = remain - tertiary - weak;
  const st = [0, 0, 0, 0];
  st[order[0]] = primary;
  st[order[1]] = secondary;
  st[order[2]] = tertiary;
  st[order[3]] = weak;
  const pour = [order[1], order[2], order[0], order[3]];
  while (spill > 0) {
    const i = pour.find(ix => st[ix] < cap);
    if (i == null) break;
    st[i]++; spill--;
  }
  let short = total - st.reduce((a, b) => a + b, 0);
  const fill = [order[0], order[1], order[2], order[3]];
  while (short > 0) {
    const i = fill.find(ix => st[ix] < cap);
    if (i == null) break;
    st[i]++; short--;
  }
  return st;
}

function pickTrait(r, pool, forte) {
  const keyed = pool.filter(p => p.fx?.scale?.stat === forte || p.fx?.ifStat?.stat === forte);
  if (keyed.length && r() < 0.72) return r.pick(keyed);
  return r.pick(pool);
}
function assignTraits(r, rarity, forte) {
  if (rarity === 'common') {
    const perks = [r.pick(COMMON_PERKS)];
    const liabilities = r() < 0.4 ? [r.pick(COMMON_LIABILITIES)] : [];
    return { perks, liabilities };
  }
  if (rarity === 'uncommon') return { perks: [pickTrait(r, UNCOMMON_PERKS, forte)], liabilities: [] };
  if (rarity === 'rare') return { perks: [pickTrait(r, RARE_PERKS, forte)], liabilities: [] };
  if (rarity === 'epic') return { perks: [pickTrait(r, EPIC_PERKS, forte)], liabilities: [] };
  if (rarity === 'legendary') {
    const major = pickTrait(r, LEGENDARY_MAJOR, forte);
    let minor = pickTrait(r, LEGENDARY_MINOR, forte);
    if (minor.name === major.name) minor = LEGENDARY_MINOR.find(p => p.name !== major.name) || minor;
    return { perks: [major, minor], liabilities: [] };
  }
  const major = pickTrait(r, MYTHIC_MAJOR, forte);
  let minor = pickTrait(r, MYTHIC_MINOR, forte);
  if (minor.name === major.name) minor = MYTHIC_MINOR.find(p => p.name !== major.name) || minor;
  return { perks: [major, minor], liabilities: [] };
}

export function genMember(seed, opts = {}) {
  const r = rng('member:' + seed);
  const rarity = opts.rarity || 'common';
  const role = opts.role || r.pick(ROLES);
  const st = rollStats(r, rarity, role);
  const L = CONFIG.lifespan;
  const lifespan = clamp(Math.round(Math.exp(Math.log(L.median) + r.normal() * L.spread)), L.min, L.max);
  const band = NAME_BAND[rarity] || 'local';
  const pers = sampleWithoutReplacement(NATURE[band], 2, r);
  const stats = { devotion: st[0], charm: st[1], menace: st[2], occult: st[3] };
  const sorted = STAT_KEYS.map(k => [k, stats[k]]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const { perks, liabilities } = assignTraits(r, rarity, sorted[0][0]);
  const past = r.pick(PASTS[band]), turn = r.pick(TURNS[band]);
  const ageYears = r.int(19, 84);
  return {
    id: opts.id || 'm-' + hash(seed).toString(36),
    seed: String(seed),
    name: nameFor(r, rarity),
    role, rarity,
    stats,
    statTotal: st.reduce((a, b) => a + b, 0),
    ageYears,
    lifespan,
    bornDay: opts.day ?? 0,
    personality: pers,
    quirk: r.pick(QUIRKS[band]),
    quote: r.pick(QUOTES[band]),
    backstory: `${past} ${turn}`,
    forte: sorted[0][0],
    weakness: sorted[3][0],
    perks,
    liabilities,
    ability: [...perks, ...liabilities].map(t => t.text).join(' '),
    portrait: r.int(0, 2 ** 30),
    origin: opts.origin || null,
    loreSource: 'template',
  };
}
export function lifeState(m, day) {
  const age = day - (m.bornDay ?? 0);
  const left = m.lifespan - age;
  if (left <= 0) return { left: 0, label: 'Gone for good', dead: true };
  const f = left / m.lifespan;
  return { left, dead: false, label: f > 0.5 ? 'Sound' : f > 0.2 ? 'Weathered' : f > 0.05 ? 'On the turn' : 'Nearly done' };
}
export function rollRarityForRecruit(r, bonus = 0) {
  const x = r() * 100 - bonus;
  return x < 1 ? 'epic' : x < 6 ? 'rare' : x < 28 ? 'uncommon' : 'common';
}

export function traitMods(m) {
  const stats = memberStats(m);
  const out = { power: 0, variance: 0, chaos: 0, aura: 0, synergy: 0 };
  for (const t of traitsOf(m)) {
    const fx = t?.fx || {};
    if (fx.power) out.power += fx.power;
    if (fx.variance) out.variance += fx.variance;
    if (fx.chaos) out.chaos += fx.chaos;
    if (fx.aura) out.aura += fx.aura;
    if (fx.synergy) out.synergy += fx.synergy;
    if (fx.scale) {
      const every = fx.scale.every || 3;
      out.power += Math.floor((stats[fx.scale.stat] || 0) / every) * (fx.scale.power || 1);
    }
    if (fx.ifStat && (stats[fx.ifStat.stat] || 0) >= fx.ifStat.at) out.power += fx.ifStat.power || 0;
  }
  return out;
}

// ---------- onboarding ----------
export function rollLeader(uid, attempt, archetype) {
  const r = rng(`leader:${uid}:${attempt}`);
  const R = CONFIG.rolls;
  const res = { faith: roll(R.faith, r), resources: roll(R.resources, r), mystery: roll(R.mystery, r), followers: roll(R.followers, r), recruitment: roll(R.recruitment, r) };
  const b = archetype?.bonus || {};
  for (const k in b) res[k].total += b[k];
  res.followers.total += CONFIG.yorkshireBonus;
  return res;
}

// ---------- cult rank & capacity ----------
export function rankOf(xp) { let r = 0; CONFIG.rankXp.forEach((t, i) => { if (xp >= t) r = i; }); return r; }
export function capacity(cult) {
  const rooms = cult.rooms || {};
  return {
    active: CONFIG.rosterBase + 2 * (rooms.meeting || 0),
    reserve: CONFIG.reserveBase + 2 * (rooms.quarters || 0),
    protectedSlots: CONFIG.protectedStarters + (rooms.reliquary || 0),
    doctrineSlots: CONFIG.doctrineSlotsAtRank[rankOf(cult.xp || 0)],
  };
}

// ---------- daily actions ----------
// Returns { attrs, xp, resourcesSpent, effects[], text, recruit?, train? } — the caller persists.
export function dailyAction(kind, cult, day, opts = {}) {
  const r = rng(`day:${cult.uid}:${day}:${kind}`);
  const a = { ...cult.attrs };
  const has = d => (cult.doctrines || []).includes(d);
  const rooms = cult.rooms || {};
  const chaosUp = n => Math.max(0, n - (has('secrecy') ? 1 : 0));
  const out = { kind, effects: [], xp: 5 };
  const add = (k, v) => { a[k] = clamp((a[k] || 0) + v, 0, 100); if (v) out.effects.push([k, v]); };
  const roomName = id => ROOMS.find(x => x.id === id)?.name || id;
  if (kind === 'ritual') {
    add('faith', r.int(1, 4) + (has('unity') ? 1 : 0)); add('mystery', r.int(0, 2));
    add('doubt', -(r.int(1, 6) + (has('unity') ? 1 : 0))); add('chaos', chaosUp(r.int(0, 3)));
    out.allegianceBoost = 1; out.text = 'The back room went quiet, which round here is a kind of hymn. Doubt sat down. A few of the awkward ones remembered which hall they were in.';
  } else if (kind === 'recruit') {
    if ((a.resources || 0) < CONFIG.recruit.cost) return { error: 'Not enough Resources (needs 2). The tin is light.' };
    add('resources', -CONFIG.recruit.cost);
    const chance = Math.min(CONFIG.recruit.cap, CONFIG.recruit.base + CONFIG.recruit.perPoint * (a.recruitment || 0));
    const hit = r() < chance; add('chaos', chaosUp(r.int(0, 2)));
    if (hit) { out.recruit = { rarity: rollRarityForRecruit(r), seed: `recruit:${cult.uid}:${day}` }; out.text = 'Someone answered the card in the newsagent window. Could be faith. Could be the weather.'; }
    else { add('doubt', r.int(1, 3)); out.text = `Nobody came (the card had a ${Math.round(chance * 100)}% chance, and the street had opinions). Doubt has pulled up a chair.`; }
  } else if (kind === 'research') {
    add('mystery', r.int(1, 4) + (has('knowledge') ? 1 : 0) + (rooms.archive || 0)); add('doubt', r.int(0, 2)); add('chaos', chaosUp(r.int(0, 1)));
    out.xp = 8; out.text = 'An hour in the biscuit-tin archive. A margin note, in a hand you nearly recognise, points at a street that has moved a little.';
  } else if (kind === 'train') {
    const m = opts.member; if (!m) return { error: 'Choose someone to put through it.' };
    if (m.lock) return { error: 'That one is already spoken for tonight.' };
    const stat = canonicalStat(opts.stat || m.weakness || m.forte);
    if (!STAT_KEYS.includes(stat)) return { error: 'The hall does not train that.' };
    const cur = memberStats(m);
    if (cur[stat] >= statCapFor(m.rarity)) return { error: 'That stat is already as high as their sort allows.' };
    if ((a.resources || 0) < 1) return { error: 'Training costs 1 Resource, and the tin is empty.' };
    add('resources', -1);
    const next = { ...cur, [stat]: cur[stat] + 1 };
    out.train = { id: m.id, stat, stats: next, xpGain: 10 + 5 * (rooms.training || 0) };
    out.text = `${m.name} worked at ${stat} until the lamp started to complain.`;
  } else if (kind === 'gather') {
    add('resources', r.int(1, 6) + (has('craft') ? 1 : 0) + (rooms.workshop || 0)); add('chaos', chaosUp(r.int(0, 1)));
    out.text = 'Jumble sale, a widow with a shed of loom parts, and a man who paid in coppers. The tin is heavier. Slightly.';
  } else if (kind === 'upgrade') {
    const id = opts.room; const lvl = rooms[id] || 0;
    if (lvl >= CONFIG.roomMaxLevel) return { error: 'That room has gone as far as it will.' };
    const cost = CONFIG.roomCost(lvl);
    if ((a.resources || 0) < cost) return { error: `Needs ${cost} Resources. The tin disagrees.` };
    add('resources', -cost); out.upgrade = id; out.xp = 10; out.text = `${roomName(id)} is a step further on: level ${lvl + 1}. Mind the dust.`;
  } else if (kind === 'event') {
    const ev = eventFor(cult, day); const ch = ev.choices[opts.choice ?? 0];
    for (const [k, v] of Object.entries(ch.fx)) add(k, v);
    if (ch.recruit) out.recruit = { rarity: ch.recruit, seed: `event:${cult.uid}:${day}` };
    out.xp = 7; out.text = `${ev.title}: ${ch.result}`;
  } else return { error: 'Unknown action' };
  out.attrs = a;
  return out;
}

export const EVENTS = [
  { title: 'A letter with no stamp', body: 'An envelope on the mat, sealed in green wax. No postmark. The dog will not go near it, and you have not got a dog.', choices: [{ label: 'Open it before the kettle boils', fx: { mystery: 3, chaos: 2 }, result: 'A map of the tops, one field inked black, and your name in the margin in pencil.' }, { label: 'Burn it unread', fx: { doubt: -2, mystery: -1 }, result: 'The smoke smells of peat and a closed post office. Safer. Poorer.' }] },
  { title: 'The nephew and the crate', body: 'A sexton\'s nephew, or a man who has decided that is close enough, offers a crate of parish ledgers from a cellar that sweats.', choices: [{ label: 'Pay him and take the crate', fx: { resources: -2, mystery: 4 }, result: 'Water-stained pages, and one entry in a hand you use when you are tired.' }, { label: 'Send him off with a biscuit', fx: { doubt: 1 }, result: 'He shrugs, which costs you a week of wondering and one biscuit.' }] },
  { title: 'A row about one line', body: 'Two of yours are having a polite murder over a single line of the founding notes. The kettle has taken sides.', choices: [{ label: 'Side with the one who got here first', fx: { faith: 2, doubt: 2 }, result: 'The room holds. The younger one goes quiet in a way you will hear later.' }, { label: 'Let them have it out', fx: { mystery: 2, chaos: 3, doubt: -1 }, result: 'Voices up, tea down, and something actually understood.' }] },
  { title: 'Rubbings in a rucksack', body: 'A woman with a rucksack of stone rubbings asks, very reasonably, about the old stones. She already knows the answer she wants.', choices: [{ label: 'Put the kettle back on', fx: { resources: -1, mystery: 1 }, recruit: 'uncommon', result: 'She stays the night, then the week, then the rota.' }, { label: 'Point her at the next village', fx: { chaos: -1 }, result: 'She leaves a rubbing on the gate. It is of your gate.' }] },
  { title: 'A tin of sovereigns', body: 'A will, written on the back of a pools coupon, leaves the hall a tin of sovereigns and no instructions.', choices: [{ label: 'Bank it for the roof', fx: { resources: 5 }, result: 'The builder says spring. The builder always says spring.' }, { label: 'Give it away with no name on it', fx: { faith: 3, doubt: -2 }, result: 'Word gets round of a kindness with no signature, which is the expensive kind.' }] },
  { title: 'A quiet resignation', body: 'One of the long-servers says the work has asked for their Tuesdays and is now eyeing the Thursdays.', choices: [{ label: 'Ask them to stay for the washing-up', fx: { faith: -1, doubt: -1 }, result: 'They stay. The Tuesdays remain disputed.' }, { label: 'Let them go with the good biscuit tin', fx: { doubt: 2, chaos: -2 }, result: 'The hall is quieter. The quiet is almost polite.' }] },
  { title: 'Rain in the archive', body: 'The biscuit-tin archive has developed a weather system. A month of notes is now a month of papier-mâché.', choices: [{ label: 'Get a man in about the slates', fx: { resources: -3, chaos: -1 }, result: 'Slates, lead, and an archive that is merely damp, which is a promotion.' }, { label: 'Start the notes again', fx: { mystery: -2, faith: 1 }, result: 'Patience, says the eldest, is a rite. So is a bucket.' }] },
  { title: 'A green light on the tops', body: 'Three of yours saw a slow green light cross Midgley Moor at midnight. One of them is usually reliable.', choices: [{ label: 'Go up and stand in it', fx: { faith: 2, mystery: 2, chaos: 1 }, result: 'Nothing arrives. Nobody sleeps. The thermos is never the same.' }, { label: 'Call it marsh gas and mean it', fx: { doubt: 3, chaos: -2 }, result: 'Sensible. The reliable one looks at you like you have let the side down.' }] },
];
export const eventFor = (cult, day) => EVENTS[hash(`event:${cult.uid}:${day}`) % EVENTS.length];

// ---------- battle (PROVISIONAL DEMO RESOLVER) ----------
// BattleEngine contract: swap this object for the final card rules later.
export const DemoResolver = {
  id: 'demo-sum-v1', provisional: true,
  validateHand(hand, ownerId, day) {
    if (hand.length !== CONFIG.handSize) return `Choose exactly ${CONFIG.handSize} faces.`;
    if (new Set(hand.map(m => m.id)).size !== hand.length) return 'No duplicates. One face, one seat.';
    for (const m of hand) {
      if (m.owner !== ownerId) return `${m.name} is no longer yours.`;
      if (lifeState(m, day).dead) return `${m.name} has gone for good.`;
      if (m.lock) return `${m.name} is already spoken for tonight.`;
    }
    return null;
  },
  score(hand, r) {
    const roles = new Set(hand.map(m => m.role));
    const syn = SYNERGIES.filter(s => s.roles.every(x => roles.has(x)));
    const synRoles = new Set(syn.flatMap(s => s.roles));
    const mods = hand.map(m => traitMods(m));
    const rows = hand.map((m, i) => {
      const bonus = mods[i].power + (synRoles.has(m.role) ? mods[i].synergy : 0);
      const v = r.int(-CONFIG.demoVariance, CONFIG.demoVariance) + mods[i].variance;
      return { id: m.id, name: m.name, base: power(m) + bonus, v, chaos: mods[i].chaos };
    });
    const aura = mods.reduce((n, x) => n + x.aura, 0);
    const total = rows.reduce((a, x) => a + x.base + x.v, 0) + syn.reduce((a, s) => a + s.bonus, 0) + aura;
    return { rows, syn: syn.map(s => s.name + ' +' + s.bonus), total, aura, chaos: rows.reduce((a, x) => a + (x.chaos || 0), 0) };
  },
  resolve(handA, handB, seed) {
    const r = rng('battle:' + seed);
    const A = this.score(handA, r), B = this.score(handB, r);
    const margin = Math.abs(A.total - B.total) / Math.max(A.total, B.total, 1);
    const winner = A.total === B.total ? null : A.total > B.total ? 'A' : 'B';
    return { A, B, margin: Math.round(margin * 1000) / 1000, winner, tier: marginTier(winner ? margin : 0, !winner) };
  },
};
export function marginTier(margin, draw) {
  if (draw) return 'draw';
  return margin < CONFIG.margin.narrow ? 'narrow' : margin < CONFIG.margin.solid ? 'solid' : 'decisive';
}
// Which of the loser's members change allegiance. Deterministic from seed.
export function chooseTransfers({ tier, stake, loserMembers, loserId, winnerFree, day, seed }) {
  const want = Math.min(CONFIG.transfersByTier[tier] || 0, stake, CONFIG.maxStake);
  const living = loserMembers.filter(m => m.owner === loserId && !lifeState(m, day).dead);
  const pool = living.filter(m => !m.protected && (!m.lock || m.lock === seed)).sort((a, b) => a.id < b.id ? -1 : 1);
  const floorRoom = Math.max(0, living.length - CONFIG.rosterFloor);
  const n = Math.max(0, Math.min(want, pool.length, floorRoom));
  const picked = sampleWithoutReplacement(pool, n, rng('transfer:' + seed)).map(m => m.id);
  const reasons = [];
  if (n < want) {
    if (floorRoom < want) reasons.push(`the defeated cult keeps a protected floor of ${CONFIG.rosterFloor} members`);
    if (pool.length < want) reasons.push('only ' + pool.length + ' members were eligible');
  }
  return { want, picked, pending: picked.length > winnerFree ? picked.slice(winnerFree) : [], reasons };
}
