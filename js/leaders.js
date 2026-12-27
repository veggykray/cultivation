// Named Cult Leaders. The founding picker shows eight valley faces;
// the rest stay on the catalogue so older halls keep their original leader.
// Portraits live in assets/leaders/. Four of them arrive as 1970s police mugshots.

export const LEADER_PORTRAIT_PROVIDER = 'leaders';

// Eight founding portraits covering every play style.
export const FOUNDING_LEADER_IDS = [
  'arthur-sutcliffe', 'brenda-crabtree', 'colin-ackroyd', 'doreen-pickles',
  'gareth-helliwell', 'valerie-greenwood', 'jean-earnshaw', 'mavis-haigh',
];

export const LEADER_STYLES = [
  { id: 'moorland-occultist', name: 'Moorland occultist', play: 'Hears odd spots sooner. Landmark seances and Occult pitches gain +2. Mythics still have to be earned, but Rank 2 is enough.' },
  { id: 'chapel-preacher', name: 'Chapel preacher', play: 'Window notices cost less, and new followers start more settled.' },
  { id: 'market-hustler', name: 'Market hustler', play: 'Gathering trips bring an extra £15, if the boot will take it.' },
  { id: 'mugshot-heavy', name: 'Mugshot heavy', play: 'Recruits by Menace. Starts with Notoriety. The nick already have the plate.' },
  { id: 'town-clerk', name: 'Town-hall clerk', play: 'Keeps the books tidy. Window notices cost £10 less, and promotions are cheaper.' },
  { id: 'parish-treasurer', name: 'Parish treasurer', play: 'Starts with £20 more in the tin. Weekly upkeep is a little lighter.' },
  { id: 'back-road-walker', name: 'Back-road walker', play: '+3 Travel Hours every day, and walking lifts a wider patch of fog.' },
  { id: 'quiet-word', name: 'Quiet word', play: '+1 extra Approach every day. Bobby and Councillor Heat climbs 35% slower.' },
];

export const CULT_LEADERS = [
  {
    id: 'arthur-sutcliffe',
    name: 'Arthur "The Wireless" Sutcliffe',
    shortName: 'Arthur Sutcliffe',
    epithet: 'The Wireless',
    gender: 'm',
    rarity: 'rare',
    lean: 'occult',
    mugshot: null,
    portraitPath: 'assets/leaders/arthur-sutcliffe.jpg',
    bio: 'Ex-radio repairman from Sowerby Bridge. He still hears shipping forecasts after the set is unplugged, and the static answers when nobody else will.',
    flavour: 'Keeps a Bakelite wireless on the hall shelf. It is not always switched off.',
    style: 'moorland-occultist',
    styleName: 'Moorland occultist',
    play: 'Hears odd spots sooner. Mythics still have to be earned, but Rank 2 is enough.',
  },
  {
    id: 'brenda-crabtree',
    name: 'Brenda "Kettle-Bell" Crabtree',
    shortName: 'Brenda Crabtree',
    epithet: 'Kettle-Bell',
    gender: 'f',
    rarity: 'uncommon',
    lean: 'devotion',
    mugshot: null,
    portraitPath: 'assets/leaders/brenda-crabtree.jpg',
    bio: 'Former canteen supervisor at the dye-works. Fierce warmth, a full urn, and a devotion that makes leaving feel like walking out on your own tea.',
    flavour: 'The kettle is already on. Refusal is treated as a failure of manners.',
    style: 'chapel-preacher',
    styleName: 'Chapel preacher',
    play: 'Window notices cost less, and new followers start more settled.',
  },
  {
    id: 'colin-ackroyd',
    name: 'Colin "Two-Coats" Ackroyd',
    shortName: 'Colin Ackroyd',
    epithet: 'Two-Coats',
    gender: 'm',
    rarity: 'uncommon',
    lean: 'charm',
    mugshot: null,
    portraitPath: 'assets/leaders/colin-ackroyd.jpg',
    bio: 'Market-stall hustler from Halifax borough market. Smooth patter, two coats against the weather, and pockets that always find another folded note.',
    flavour: 'He can sell a damp scarf as a relic if the rain is heavy enough.',
    style: 'market-hustler',
    styleName: 'Market hustler',
    play: 'Gathering trips bring an extra £15, if the boot will take it.',
  },
  {
    id: 'doreen-pickles',
    name: 'Doreen "The Almond" Pickles',
    shortName: 'Doreen Pickles',
    epithet: 'The Almond',
    gender: 'f',
    rarity: 'rare',
    lean: 'occult',
    mugshot: null,
    portraitPath: 'assets/leaders/doreen-pickles.jpg',
    bio: 'Tea-leaf reader from a back kitchen in Hebden Bridge. Quiet occult certainty: she has already seen the cup, and she does not raise her voice about it.',
    flavour: 'The leaves settle in a shape she will not name until you have sat down.',
    style: 'moorland-occultist',
    styleName: 'Moorland occultist',
    play: 'Reads odd spots in the leaves. Mythics come at Rank 2, never on the first morning.',
  },
  {
    id: 'gareth-helliwell',
    name: 'Gareth "Tarmac" Helliwell',
    shortName: 'Gareth Helliwell',
    epithet: 'Tarmac',
    gender: 'm',
    rarity: 'epic',
    lean: 'menace',
    mugshot: 'W.Y.C. 417-74',
    portraitPath: 'assets/leaders/gareth-helliwell.jpg',
    bio: 'Ex-quarry foreman. Pure intimidation, a voice like wet stone, and a custody plate that still reads W.Y.C. 417-74 if anyone is foolish enough to ask.',
    flavour: 'West Yorkshire Constabulary kept the photograph. The quarry kept the rest.',
    style: 'mugshot-heavy',
    styleName: 'Mugshot heavy',
    play: 'Recruits by Menace. Starts with Notoriety. The nick already have the plate.',
  },
  {
    id: 'valerie-greenwood',
    name: 'Valerie "Small-Print" Greenwood',
    shortName: 'Valerie Greenwood',
    epithet: 'Small-Print',
    gender: 'f',
    rarity: 'uncommon',
    lean: 'charm',
    mugshot: null,
    portraitPath: 'assets/leaders/valerie-greenwood.jpg',
    bio: 'Former clerk at the town hall. Sharp books, sharper persuasion, and a clipboard that makes a yes feel like the only tidy answer.',
    flavour: 'She has already written your name in the margin. The ink is still wet.',
    style: 'town-clerk',
    styleName: 'Town-hall clerk',
    play: 'Keeps the books tidy. Window notices cost £10 less, and promotions are cheaper.',
  },
  {
    id: 'malcolm-bairstow',
    name: 'Malcolm "The Moth" Bairstow',
    shortName: 'Malcolm Bairstow',
    epithet: 'The Moth',
    gender: 'm',
    rarity: 'rare',
    lean: 'occult',
    mugshot: null,
    portraitPath: 'assets/leaders/malcolm-bairstow.jpg',
    bio: 'Nocturnal print-shop hand from Brighouse. Eerie fascination, ink under the nails, and a habit of appearing beside the lamp when the street has gone quiet.',
    flavour: 'The last edition was never collected. He still smells of warm type.',
    style: 'moorland-occultist',
    styleName: 'Moorland occultist',
    play: 'Finds the streets that went odd overnight. Mythics wait until Rank 2.',
  },
  {
    id: 'jean-earnshaw',
    name: 'Jean "Biscuit-Tin" Earnshaw',
    shortName: 'Jean Earnshaw',
    epithet: 'Biscuit-Tin',
    gender: 'f',
    rarity: 'uncommon',
    lean: 'charm',
    mugshot: null,
    portraitPath: 'assets/leaders/jean-earnshaw.jpg',
    bio: 'Parish treasurer from Elland. Thrifty, deeply persuasive, and able to make a collection plate feel like an invitation rather than a demand.',
    flavour: 'The tin is labelled for the organ fund. The organ has not been tuned since 1968.',
    style: 'parish-treasurer',
    styleName: 'Parish treasurer',
    play: 'Starts with £20 more in the tin. Weekly upkeep is a little lighter.',
  },
  {
    id: 'trevor-priestley',
    name: 'Trevor "Cold-Bath" Priestley',
    shortName: 'Trevor Priestley',
    epithet: 'Cold-Bath',
    gender: 'm',
    rarity: 'epic',
    lean: 'devotion',
    mugshot: 'HALIFAX 209-75',
    portraitPath: 'assets/leaders/trevor-priestley.jpg',
    bio: 'Disgraced polytechnic lecturer. Volatile zeal, a lecture nobody finished, and a Halifax custody number — HALIFAX 209-75 — that the college still pretends not to know.',
    flavour: 'He washed in cold water after the hearing. The zeal did not go with the soap.',
    style: 'mugshot-heavy',
    styleName: 'Mugshot heavy',
    play: 'Zeal on a custody plate. Menace pitches land harder, and Notoriety starts warm.',
  },
  {
    id: 'mavis-haigh',
    name: 'Mavis "The Ledger" Haigh',
    shortName: 'Mavis Haigh',
    epithet: 'The Ledger',
    gender: 'f',
    rarity: 'epic',
    lean: 'menace',
    mugshot: 'HUDD. 088-73',
    portraitPath: 'assets/leaders/mavis-haigh.jpg',
    bio: 'Formidable boarding-house landlady in Huddersfield. Iron authority, a rent book with opinions, and a mugshot numbered HUDD. 088-73 that the lodgers do not mention at breakfast.',
    flavour: 'The ledger is closed. That does not mean the account is settled.',
    style: 'mugshot-heavy',
    styleName: 'Mugshot heavy',
    play: 'Leans on the street by Menace. The nick already know the house. Notoriety starts up.',
  },
  {
    id: 'norman-clegg',
    name: 'Norman "Night-Shift" Clegg',
    shortName: 'Norman Clegg',
    epithet: 'Night-Shift',
    gender: 'm',
    rarity: 'rare',
    lean: 'menace',
    mugshot: 'DEWS. 614-74',
    portraitPath: 'assets/leaders/norman-clegg.jpg',
    bio: 'Silent mill night-watchman from Dewsbury. Brooding dread, a torch that never quite finds the far wall, and a custody slip marked DEWS. 614-74.',
    flavour: 'He does not raise his voice. The mill does that for him after midnight.',
    style: 'mugshot-heavy',
    styleName: 'Mugshot heavy',
    play: 'Night-watch menace. Recruits by leaning, and starts known to the Dewsbury nick.',
  },
  {
    id: 'sylvia-broadbent',
    name: 'Sylvia "The Signal" Broadbent',
    shortName: 'Sylvia Broadbent',
    epithet: 'The Signal',
    gender: 'f',
    rarity: 'rare',
    lean: 'occult',
    mugshot: null,
    portraitPath: 'assets/leaders/sylvia-broadbent.jpg',
    bio: 'Telephone-exchange operator from Huddersfield. She listens to everything, including the calls that should have been cut off, and she remembers the pauses.',
    flavour: 'The switchboard is quiet. She is not.',
    style: 'moorland-occultist',
    styleName: 'Moorland occultist',
    play: 'Hears odd spots on the line. Mythics open at Rank 2, not on founding day.',
  },
];

export const LEADER_IDS = CULT_LEADERS.map(l => l.id);

export const FOUNDING_LEADERS = FOUNDING_LEADER_IDS.map(id => CULT_LEADERS.find(l => l.id === id)).filter(Boolean);

export function leaderById(id) {
  return CULT_LEADERS.find(l => l.id === id) || null;
}

export function foundingLeaderName(leader) {
  return String(leader?.shortName || leader?.name || '').trim();
}

export function normalizeLeaderStyle(style) {
  const id = String(style || '').trim();
  return LEADER_STYLES.some(s => s.id === id) ? id : null;
}

export function leaderStyleMeta(style) {
  return LEADER_STYLES.find(s => s.id === style) || null;
}

export function resolveLeaderStyle(src) {
  if (!src) return null;
  return normalizeLeaderStyle(src.leaderStyle)
    || normalizeLeaderStyle(src.leader?.style)
    || normalizeLeaderStyle(src.style)
    || leaderById(src.leaderId || src.leader?.id || src.id)?.style
    || null;
}

export function leaderByName(name) {
  const want = String(name || '').trim().toLowerCase();
  if (!want) return null;
  return CULT_LEADERS.find(l => l.name.toLowerCase() === want || l.shortName.toLowerCase() === want) || null;
}

export function leaderPortraitMember(leader) {
  if (!leader) return null;
  return {
    name: leader.name,
    rarity: leader.rarity || 'rare',
    portrait: leader.id,
    portraitPath: leader.portraitPath,
    portraitProvider: LEADER_PORTRAIT_PROVIDER,
    gender: leader.gender,
  };
}

export function leaderCaption(leader) {
  if (!leader) return '';
  return leader.mugshot ? `${leader.epithet} · ${leader.mugshot}` : leader.epithet;
}

export function leaderStyle(leaderOrCult) {
  return resolveLeaderStyle(leaderOrCult);
}

export function leaderPlay(leaderOrCult) {
  const named = leaderById(leaderOrCult?.leader?.id || leaderOrCult?.id || leaderOrCult?.leaderId)
    || (leaderOrCult?.bio ? leaderOrCult : null);
  const style = resolveLeaderStyle(leaderOrCult) || named?.style || null;
  if (!style && !named) return { style: null, styleName: '', play: '', startNotoriety: 0, recruitCostDelta: 0, allegianceBonus: 0, gatherBonus: 0, startCash: 0, upkeepEase: 0, menacePitch: 0, mythicRank: 3, oddSense: false, promoteEase: 0, seanceBonus: 0, occultPitch: 0, travelHoursBonus: 0, wideFog: false, approachBonus: 0, heatSlow: 0 };
  const meta = leaderStyleMeta(style);
  const mug = style === 'mugshot-heavy';
  const chapel = style === 'chapel-preacher';
  const occult = style === 'moorland-occultist';
  const walker = style === 'back-road-walker';
  const quiet = style === 'quiet-word';
  return {
    style,
    styleName: meta?.name || named?.styleName || '',
    play: (named && named.style === style && named.play && !occult) ? named.play : (meta?.play || named?.play || ''),
    startNotoriety: mug ? 18 : 0,
    recruitCostDelta: chapel ? -15 : style === 'town-clerk' ? -10 : 0,
    allegianceBonus: chapel ? 2 : 0,
    gatherBonus: style === 'market-hustler' ? 15 : 0,
    startCash: style === 'parish-treasurer' ? 20 : 0,
    upkeepEase: style === 'parish-treasurer' ? 10 : 0,
    menacePitch: mug ? 2 : 0,
    mythicRank: occult ? 2 : 3,
    oddSense: occult,
    promoteEase: style === 'town-clerk' ? 10 : 0,
    seanceBonus: occult ? 2 : 0,
    occultPitch: occult ? 2 : 0,
    travelHoursBonus: walker ? 3 : 0,
    wideFog: walker,
    approachBonus: quiet ? 1 : 0,
    heatSlow: quiet ? 0.35 : 0,
  };
}

export function defaultLeaderStats(cult) {
  const a = cult?.attrs || {};
  const clampStat = n => Math.max(2, Math.min(10, Math.round(Number(n) || 4)));
  return {
    devotion: clampStat((a.faith || 8) / 2),
    charm: clampStat((a.recruitment || 6)),
    menace: clampStat(4),
    occult: clampStat((a.mystery || 8) / 2),
  };
}

export function leaderAsSpeaker(cult) {
  const leader = cult?.leader || {};
  const named = leaderById(leader.id) || leaderByName(leader.name);
  const stats = leader.stats || defaultLeaderStats(cult);
  return {
    id: 'leader',
    name: leader.name || named?.name || 'The leader',
    role: 'Cult Leader',
    rarity: leader.rarity || named?.rarity || 'rare',
    gender: leader.gender || named?.gender || 'any',
    stats: {
      devotion: Number(stats.devotion) || 4,
      charm: Number(stats.charm) || 4,
      menace: Number(stats.menace) || 4,
      occult: Number(stats.occult) || 4,
    },
    perks: [],
    portrait: leader.portrait || named?.id || null,
    portraitPath: leader.portraitPath || named?.portraitPath || null,
    portraitProvider: leader.portraitProvider || (named ? LEADER_PORTRAIT_PROVIDER : leader.portraitProvider),
    status: 'active',
    slot: 'active',
    lock: null,
    isLeader: true,
  };
}
