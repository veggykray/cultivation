// Three-tier landmark hierarchy over the verified spots.
// Coordinates, names, dates and categories stay on the geo records.

export const SEAT_IDS = [
  'b-halifax-minster',
  'p-shibden-hall',
  'p-castle-hill-victoria-tower-almondbury',
  'p-stoodley-pike-monument',
  'p-wainhouse-tower',
  'p-hardcastle-crags',
  'b-huddersfield-town-hall',
  'b-huddersfield-st-peter',
  'b-dewsbury-minster',
  'p-emley-moor-transmitting-station',
  'b-bradford-cathedral',
];

export const SEAT_PERKS = {
  'b-halifax-minster': {
    id: 'minster-lamps',
    name: 'The Minster Lamps',
    text: 'While you hold Halifax Minster, ordaining a Priest is easier and the hall gains +1 Faith each day.',
    dailyFaith: 1,
    priestEase: true,
  },
  'p-shibden-hall': {
    id: 'shibden-archive',
    name: 'The Shibden Archive',
    text: 'While you hold Shibden Hall, followers settle more readily and research yields +1 Mystery.',
    careAllegiance: 1,
    researchMystery: 1,
  },
  'p-castle-hill-victoria-tower-almondbury': {
    id: 'castle-watch',
    name: 'The Hill Watch',
    text: 'While you hold Castle Hill and Victoria Tower, nearby spots are harder for rivals to take.',
    turfDefence: 0.08,
  },
  'p-stoodley-pike-monument': {
    id: 'pike-watch',
    name: 'The Pike Watch',
    text: 'While you hold Stoodley Pike Monument, nearby spots are harder for rivals to take.',
    turfDefence: 0.08,
  },
  'p-wainhouse-tower': {
    id: 'wainhouse-reach',
    name: 'The Tower Reach',
    text: 'While you hold Wainhouse Tower, recruitment odds improve a little.',
    pitchBonus: 1,
  },
  'p-hardcastle-crags': {
    id: 'crags-quiet',
    name: 'The Crags Quiet',
    text: 'While you hold Hardcastle Crags, Mystery rises and weary followers recover more steadily.',
    researchMystery: 1,
    careAllegiance: 1,
  },
  'b-huddersfield-town-hall': {
    id: 'hudds-steps',
    name: 'The Town Hall Steps',
    text: 'While you hold Huddersfield Town Hall, window-notice recruitment is more likely.',
    recruitment: 2,
  },
  'b-huddersfield-st-peter': {
    id: 'stpeters-rite',
    name: 'St Peter\'s Rite',
    text: 'While you hold St Peter\'s, Huddersfield, rites settle Doubt more readily.',
    dailyFaith: 1,
  },
  'b-dewsbury-minster': {
    id: 'dewsbury-bells',
    name: 'The Minster Bells',
    text: 'While you hold Dewsbury Minster, ordaining a Priest is easier and the hall gains +1 Faith each day.',
    dailyFaith: 1,
    priestEase: true,
  },
  'p-emley-moor-transmitting-station': {
    id: 'emley-mast',
    name: 'The Moor Mast',
    text: 'While you hold Emley Moor Transmitting Station, nearby spots are harder for rivals to take.',
    turfDefence: 0.08,
  },
  'b-bradford-cathedral': {
    id: 'bradford-bells',
    name: 'The Cathedral Bells',
    text: 'While you hold Bradford Cathedral, ordaining a Priest is easier and the hall gains +1 Faith each day.',
    dailyFaith: 1,
    priestEase: true,
  },
};

const STRONGHOLD_CATS = new Set(['town_hall', 'masonic', 'manor', 'castle']);

export function landmarkTier(anchor) {
  if (!anchor) return 'parish';
  if (SEAT_IDS.includes(anchor.id)) return 'seat';
  if (STRONGHOLD_CATS.has(anchor.category) || STRONGHOLD_CATS.has(anchor.kind)) return 'stronghold';
  return 'parish';
}

export function landmarkLabel(tier) {
  return { parish: 'Parish Spot', stronghold: 'Stronghold', seat: 'Seat of Power' }[tier] || 'Parish Spot';
}

export function strongholdBonus(anchor) {
  const cat = anchor?.category || anchor?.kind;
  if (cat === 'masonic') return { id: 'lodge-mystery', name: 'Lodge Quiet', text: 'Masonic halls raise Mystery and Occult work while held.', researchMystery: 1 };
  if (cat === 'mill') return { id: 'mill-resources', name: 'Mill Stores', text: 'Historic mills add +£25 Cash when you gather.', gatherResources: 1 };
  if (cat === 'manor') return { id: 'manor-care', name: 'Manor Care', text: 'Historic manors help follower loyalty and care.', careAllegiance: 1 };
  if (cat === 'town_hall') return { id: 'hall-influence', name: 'Town Hall Influence', text: 'Town halls help recruitment and standing.', recruitment: 1 };
  if (cat === 'castle') return { id: 'castle-defence', name: 'Castle Watch', text: 'Castles and towers strengthen defence of nearby spots.', turfDefence: 0.05 };
  return { id: 'stronghold', name: 'Held Stronghold', text: 'This stronghold grants a modest hall bonus while held.' };
}

export function landmarkPerk(anchor) {
  const tier = landmarkTier(anchor);
  if (tier === 'seat') return SEAT_PERKS[anchor.id] || { id: 'seat', name: 'Seat of Power', text: 'A crown landmark of the valley.' };
  if (tier === 'stronghold') return strongholdBonus(anchor);
  return { id: 'parish', name: 'Parish Spot', text: 'Everyday recruitment, steady Faith and Cash, and a fair claim.' };
}

export function claimDcBonus(anchor, cfg) {
  const tier = landmarkTier(anchor);
  if (tier === 'seat') return cfg?.seatDc ?? 4;
  if (tier === 'stronghold') return cfg?.strongholdDc ?? 2;
  return cfg?.parishDc ?? 0;
}

export function heldLandmarkEffects(heldAnchors = []) {
  const fx = { dailyFaith: 0, researchMystery: 0, gatherResources: 0, careAllegiance: 0, recruitment: 0, pitchBonus: 0, turfDefence: 0, priestEase: false };
  const seen = new Set();
  for (const a of heldAnchors) {
    const perk = landmarkPerk(a);
    if (!perk || seen.has(perk.id)) continue;
    seen.add(perk.id);
    for (const k of ['dailyFaith', 'researchMystery', 'gatherResources', 'careAllegiance', 'recruitment', 'pitchBonus', 'turfDefence']) {
      if (perk[k]) fx[k] += perk[k];
    }
    if (perk.priestEase) fx.priestEase = true;
  }
  fx.dailyFaith = Math.min(2, fx.dailyFaith);
  fx.researchMystery = Math.min(2, fx.researchMystery);
  fx.gatherResources = Math.min(2, fx.gatherResources);
  fx.pitchBonus = Math.min(1, fx.pitchBonus);
  fx.turfDefence = Math.min(0.1, fx.turfDefence);
  fx.recruitment = Math.min(3, fx.recruitment);
  return fx;
}

export function classifyAll(anchors) {
  return (anchors || []).map(a => ({ id: a.id, name: a.name, town: a.town, category: a.category, tier: landmarkTier(a), perk: landmarkPerk(a) }));
}
