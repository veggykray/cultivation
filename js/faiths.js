// Thirty playable faiths. Real-world names are inspiration labels only.
// Paths, sigils, lore and mechanical effects are fictional game content.

export const FAITH_GROUPS = [
  { id: 'familiar', name: 'Familiar inspirations' },
  { id: 'esoteric', name: 'Historical and esoteric inspirations' },
  { id: 'mythos', name: 'Literary and fictional mythos' },
  { id: 'yorkshire', name: 'Wholly original Yorkshire faiths' },
];

const cap = (fx = {}) => ({
  dailyFaithBonus: Math.max(-1, Math.min(2, fx.dailyFaithBonus || 0)),
  researchMysteryBonus: Math.max(-1, Math.min(2, fx.researchMysteryBonus || 0)),
  trainingCareerXpBonus: Math.max(0, Math.min(2, fx.trainingCareerXpBonus || 0)),
  recruitmentPitchBonus: Math.max(0, Math.min(1, fx.recruitmentPitchBonus || 0)),
  resourceGatherBonus: Math.max(-1, Math.min(2, fx.resourceGatherBonus || 0)),
  careAllegianceBonus: Math.max(0, Math.min(1, fx.careAllegianceBonus || 0)),
  turfDefenceBonus: Math.max(0, Math.min(0.1, fx.turfDefenceBonus || 0)),
  chaosDelta: Math.max(-1, Math.min(2, fx.chaosDelta || 0)),
  roomCostDelta: Math.max(0, Math.min(2, fx.roomCostDelta || 0)),
  researchCostDelta: Math.max(0, Math.min(2, fx.researchCostDelta || 0)),
});

function faith(row) {
  return {
    ...row,
    fictional: true,
    primary: cap(row.primary),
    secondary: cap(row.secondary),
    tradeoff: cap(row.tradeoff),
    doctrines: (row.doctrines || []).slice(0, 3),
  };
}

export const FAITHS = [
  faith({ id: 'black-flame', group: 'familiar', name: 'The Order of the Black Flame', inspiration: 'Satanism-inspired', inspirationNote: 'A fictional path of autonomy and resolve. It is not a description of any real group.', lore: 'A lamp turned inward. Each follower is asked to stand on their own feet.', colour: '#8e2a3a', sigil: 'inverted-lantern', departments: ['watch', 'priesthood'], ceremony: 'The Unshared Lamp', primary: { trainingCareerXpBonus: 2 }, secondary: { turfDefenceBonus: 0.06 }, tradeoff: { dailyFaithBonus: -1 }, doctrines: [{ id: 'bf-will', name: 'The Unbent Wick', text: 'Training grants +1 extra career XP.' }, { id: 'bf-watch', name: 'The Night Watch', text: 'Held spots are a little harder to take.' }] }),
  faith({ id: 'clear-assembly', group: 'familiar', name: 'The Clear Assembly', inspiration: 'Scientology-inspired', inspirationNote: 'An unofficial fictional study path. It is not affiliated with any real organisation.', lore: 'Lessons in numbered rooms, and a hope that clarity can be taught.', colour: '#6b8fb3', sigil: 'concentric', departments: ['archive', 'outreach'], ceremony: 'The Quiet Audit', primary: { trainingCareerXpBonus: 2 }, secondary: { recruitmentPitchBonus: 1 }, tradeoff: { roomCostDelta: 1 }, doctrines: [{ id: 'ca-study', name: 'The Numbered Lesson', text: 'Career study is a little faster.' }, { id: 'ca-office', name: 'The Front Desk', text: 'A window notice is slightly more likely to be answered.' }] }),
  faith({ id: 'violet-lantern', group: 'familiar', name: 'The Violet Lantern', inspiration: 'Theosophy-inspired', inspirationNote: 'A fictional study path inspired by comparative esoteric reading.', lore: 'A lantern that throws more than one colour on the same wall.', colour: '#b178d6', sigil: 'prism', departments: ['archive', 'priesthood'], ceremony: 'The Shared Shelf', primary: { researchMysteryBonus: 2 }, secondary: { dailyFaithBonus: 1 }, tradeoff: { resourceGatherBonus: -1 }, doctrines: [{ id: 'vl-lore', name: 'The Comparative Note', text: 'Research yields +1 Mystery.' }, { id: 'vl-slow', name: 'The Long Shelf', text: 'Gathering yields a little less while the archive is busy.' }] }),
  faith({ id: 'drowned-star', group: 'mythos', name: 'The Drowned Star', inspiration: 'Cthulhu Mythos (literary cosmic horror, not a real religion)', inspirationNote: 'Original eldritch fiction. No copied characters, stories or art.', lore: 'A star seen under the canal, and a parish that pretends not to notice.', colour: '#3d6b6a', sigil: 'drowned-star', departments: ['archive', 'survey'], ceremony: 'The Wet Chart', primary: { researchMysteryBonus: 2 }, secondary: { chaosDelta: 1 }, tradeoff: { dailyFaithBonus: -1 }, doctrines: [{ id: 'ds-spot', name: 'The Odd Sounding', text: 'Happenings are a little easier to read.' }, { id: 'ds-risk', name: 'The Unquiet Page', text: 'Chaos may rise when the archive is opened.' }] }),
  faith({ id: 'third-chair', group: 'familiar', name: 'The Third Chair', inspiration: 'Spiritualism-inspired', inspirationNote: 'A fictional listening path. It is not a claim about real mediums.', lore: 'An empty chair is kept laid, in case the room is not as empty as it looks.', colour: '#c9b48a', sigil: 'empty-chair', departments: ['care', 'archive'], ceremony: 'The Laid Place', primary: { careAllegianceBonus: 1 }, secondary: { researchMysteryBonus: 1 }, tradeoff: { resourceGatherBonus: -1 }, doctrines: [{ id: 'tc-seat', name: 'The Kept Seat', text: 'Care work settles one extra wavering follower.' }, { id: 'tc-chron', name: 'The Quiet Minute', text: 'Chronicle mysteries come a little easier.' }] }),
  faith({ id: 'hedge-lantern', group: 'familiar', name: 'The Hedge Lantern', inspiration: 'Modern pagan / Wicca-inspired', inspirationNote: 'A fictional seasonal path. Living traditions are treated with respect.', lore: 'A lamp left on a gatepost when the year turns.', colour: '#7d9a5e', sigil: 'hedge', departments: ['survey', 'care'], ceremony: 'The Gatepost Lamp', primary: { careAllegianceBonus: 1 }, secondary: { resourceGatherBonus: 1 }, tradeoff: { chaosDelta: 1 }, doctrines: [{ id: 'hl-season', name: 'The Turning Hedge', text: 'Seasonal gathering is a little kinder.' }, { id: 'hl-care', name: 'The Warm Cloth', text: 'Recovery work settles allegiance.' }] }),
  faith({ id: 'brass-mirror', group: 'esoteric', name: 'The Brass Mirror', inspiration: 'Hermeticism-inspired', inspirationNote: 'A fictional workshop path inspired by historical alchemical imagery.', lore: 'A dull mirror that shows the shed more clearly than the face.', colour: '#d3a254', sigil: 'mirror', departments: ['treasury', 'archive'], ceremony: 'The Polished Disc', primary: { researchMysteryBonus: 1 }, secondary: { resourceGatherBonus: 1 }, tradeoff: { roomCostDelta: 1 }, doctrines: [{ id: 'bm-work', name: 'The Bench Note', text: 'Workshop research is a little richer.' }, { id: 'bm-cost', name: 'The Consumed Salt', text: 'Supplies are used faster.' }] }),
  faith({ id: 'seventh-window', group: 'esoteric', name: 'The Seventh Window', inspiration: 'Gnosticism-inspired', inspirationNote: 'A fictional path of clues and hidden reading.', lore: 'Six windows show the street. The seventh shows the street that is not there.', colour: '#8aa0b8', sigil: 'window', departments: ['archive', 'listening'], ceremony: 'The Unlisted Pane', primary: { researchMysteryBonus: 2 }, secondary: { trainingCareerXpBonus: 1 }, tradeoff: { resourceGatherBonus: -1 }, doctrines: [{ id: 'sw-clue', name: 'The Extra Pane', text: 'Mystery from research +1.' }, { id: 'sw-yield', name: 'The Thin Purse', text: 'Ordinary gathering yields a little less.' }] }),
  faith({ id: 'rose-key', group: 'esoteric', name: 'The Rose & The Key', inspiration: 'Rosicrucian-inspired', inspirationNote: 'A fictional scholarly fellowship. Not a reproduction of any order.', lore: 'A rose pressed in a minute-book, and a key that fits no door in the hall.', colour: '#c45c6a', sigil: 'rose-key', departments: ['archive', 'care'], ceremony: 'The Pressed Rose', primary: { researchMysteryBonus: 1 }, secondary: { careAllegianceBonus: 1 }, tradeoff: { resourceGatherBonus: -1 }, doctrines: [{ id: 'rk-care', name: 'The Quiet Infirmary', text: 'Care and research sit together.' }, { id: 'rk-watch', name: 'The Unsharpened Blade', text: 'Watch specialisation comes more slowly.' }] }),
  faith({ id: 'compass-will', group: 'esoteric', name: 'The Compass of Will', inspiration: 'Thelema-inspired', inspirationNote: 'A fictional path of focused personal training.', lore: 'Each follower is given a compass and told not to lend it.', colour: '#d9735a', sigil: 'compass', departments: ['watch', 'priesthood'], ceremony: 'The Drawn Circle', primary: { trainingCareerXpBonus: 2 }, secondary: { recruitmentPitchBonus: 0 }, tradeoff: { dailyFaithBonus: -1 }, doctrines: [{ id: 'cw-train', name: 'The Private Lesson', text: 'Training grants extra career XP.' }, { id: 'cw-group', name: 'The Unshared Cup', text: 'Group rites settle a little less Doubt.' }] }),
  faith({ id: 'ascending-lamp', group: 'esoteric', name: 'The Ascending Lamp', inspiration: 'Neoplatonism-inspired', inspirationNote: 'A fictional contemplative path of layered study.', lore: 'A lamp carried up a stair that has one more step than the builder admitted.', colour: '#e2c27a', sigil: 'lamp-stair', departments: ['priesthood', 'archive'], ceremony: 'The Higher Wick', primary: { dailyFaithBonus: 1 }, secondary: { researchMysteryBonus: 1 }, tradeoff: { resourceGatherBonus: -1 }, doctrines: [{ id: 'al-study', name: 'The Upper Room', text: 'Clergy study yields a little Mystery.' }, { id: 'al-purse', name: 'The Uncounted Coin', text: 'Immediate economic perks are fewer.' }] }),
  faith({ id: 'hidden-stair', group: 'esoteric', name: 'The Hidden Stair', inspiration: 'Martinism-inspired', inspirationNote: 'A fictional path of inner development and stewardship.', lore: 'A stair behind the coats, used by people who would rather not be seen arriving.', colour: '#6a5438', sigil: 'stair', departments: ['priesthood', 'treasury'], ceremony: 'The Inner Door', primary: { trainingCareerXpBonus: 1 }, secondary: { careAllegianceBonus: 1 }, tradeoff: { recruitmentPitchBonus: 0 }, doctrines: [{ id: 'hs-inner', name: 'The Quiet Step', text: 'Inner training is a little faster.' }, { id: 'hs-out', name: 'The Closed Curtain', text: 'Outward recruitment is less eager.' }], tradeoff: { resourceGatherBonus: -1 } }),
  faith({ id: 'silent-lyre', group: 'esoteric', name: 'The Silent Lyre', inspiration: 'Orphic traditions-inspired', inspirationNote: 'A fictional song-and-memory path inspired by ancient imagery.', lore: 'A lyre with no strings, kept because the hall remembers the tune.', colour: '#b3a2d8', sigil: 'lyre', departments: ['care', 'archive'], ceremony: 'The Unplayed Chord', primary: { careAllegianceBonus: 1 }, secondary: { dailyFaithBonus: 1 }, tradeoff: { resourceGatherBonus: -1 }, doctrines: [{ id: 'sl-memory', name: 'The Remembered Line', text: 'Morale and chronicle work sit together.' }, { id: 'sl-turf', name: 'The Unheld Field', text: 'Direct turf perks are fewer.' }] }),
  faith({ id: 'room-beneath', group: 'esoteric', name: 'The Room Beneath the Hill', inspiration: 'Mithraic mysteries-inspired', inspirationNote: 'A purely invented initiatory fellowship. Not a reconstruction of any cult.', lore: 'A room under a hill that the map does not mark, used for fictional watches.', colour: '#8a6230', sigil: 'hill-room', departments: ['watch', 'priesthood'], ceremony: 'The Low Table', primary: { turfDefenceBonus: 0.08 }, secondary: { trainingCareerXpBonus: 1 }, tradeoff: { recruitmentPitchBonus: 0 }, doctrines: [{ id: 'rb-watch', name: 'The Hill Watch', text: 'Defence of held spots is a little stronger.' }, { id: 'rb-out', name: 'The Narrow Door', text: 'Outward recruitment is limited.' }], tradeoff: { resourceGatherBonus: -1 } }),
  faith({ id: 'numbered-choir', group: 'esoteric', name: 'The Numbered Choir', inspiration: 'Pythagorean esotericism-inspired', inspirationNote: 'A fictional planning path with probability flavour. No real doctrine is claimed.', lore: 'A choir that counts rests as carefully as notes.', colour: '#5aa39a', sigil: 'numbers', departments: ['archive', 'treasury'], ceremony: 'The Counted Rest', primary: { researchMysteryBonus: 1 }, secondary: { trainingCareerXpBonus: 1 }, tradeoff: { roomCostDelta: 1 }, doctrines: [{ id: 'nc-plan', name: 'The Planned Page', text: 'Research and training sit together.' }, { id: 'nc-upkeep', name: 'The Modest Due', text: 'Upkeep of rooms is a little higher.' }] }),
  faith({ id: 'correspondence', group: 'esoteric', name: 'The Correspondence Room', inspiration: 'Swedenborgian mysticism-inspired', inspirationNote: 'A fictional dream-and-lore path.', lore: 'Letters arrive with no stamp, describing rooms the hall has not built.', colour: '#9aa7c7', sigil: 'letter', departments: ['archive', 'care'], ceremony: 'The Unstamped Reply', primary: { researchMysteryBonus: 1 }, secondary: { careAllegianceBonus: 1 }, tradeoff: { recruitmentPitchBonus: 0 }, doctrines: [{ id: 'cr-dream', name: 'The Dream Note', text: 'Mystery and care sit together.' }, { id: 'cr-field', name: 'The Slow Street', text: 'Field recruitment is slower.' }], tradeoff: { resourceGatherBonus: -1 } }),
  faith({ id: 'ash-circle', group: 'esoteric', name: 'The Ash Circle', inspiration: 'Druidry-inspired', inspirationNote: 'A fictional landscape path. Living traditions are treated with respect.', lore: 'A ring of ash trees that were never planted in a straight line.', colour: '#6d8a4e', sigil: 'ash', departments: ['survey', 'care'], ceremony: 'The Ash Ring', primary: { careAllegianceBonus: 1 }, secondary: { researchMysteryBonus: 1 }, tradeoff: { resourceGatherBonus: -1 }, doctrines: [{ id: 'ac-land', name: 'The Long Walk', text: 'Survey and recovery sit together.' }, { id: 'ac-slow', name: 'The Unhurried Lesson', text: 'Training is a little slower.' }] }),
  faith({ id: 'misprinted-book', group: 'esoteric', name: 'The Misprinted Book', inspiration: 'Discordianism-inspired', inspirationNote: 'A fictional eccentric path. Playful, not a claim about real adherents.', lore: 'A parish book with the page numbers printed twice, and both are wrong.', colour: '#e0a14a', sigil: 'misprint', departments: ['listening', 'survey'], ceremony: 'The Wrong Page', primary: { researchMysteryBonus: 1 }, secondary: { chaosDelta: 1 }, tradeoff: { dailyFaithBonus: -1 }, doctrines: [{ id: 'mb-odd', name: 'The Extra Footnote', text: 'Odd events offer a little more Mystery.' }, { id: 'mb-chaos', name: 'The Loose Binding', text: 'Chaos is slightly harder to keep down.' }] }),
  faith({ id: 'unwritten-sign', group: 'esoteric', name: 'The Unwritten Sign', inspiration: 'Chaos magic-inspired', inspirationNote: 'A fictional flexible doctrine path. Switching stays costly and capped.', lore: 'A sign that is rewritten whenever the hall changes its mind.', colour: '#d0d0d0', sigil: 'blank-sign', departments: ['archive', 'outreach'], ceremony: 'The Blank Board', primary: { trainingCareerXpBonus: 1 }, secondary: { researchMysteryBonus: 1 }, tradeoff: { roomCostDelta: 1 }, doctrines: [{ id: 'us-flex', name: 'The Wet Ink', text: 'Doctrine experiments stay within the usual caps.' }, { id: 'us-cost', name: 'The Fresh Page', text: 'Changing course costs a little more.' }] }),
  faith({ id: 'ninth-loom', group: 'yorkshire', name: 'The Church of the Ninth Loom', inspiration: 'Wholly original Yorkshire faith', inspirationNote: 'An invented local faith. The mills never stopped turning in another world.', lore: 'Eight looms stand in the shed. The ninth is heard, and never seen.', colour: '#b8862e', sigil: 'loom', departments: ['treasury', 'archive'], ceremony: 'The Ninth Shuttle', primary: { resourceGatherBonus: 2 }, secondary: { trainingCareerXpBonus: 1 }, tradeoff: { researchMysteryBonus: -1 }, doctrines: [{ id: 'nl-craft', name: 'The Working Shuttle', text: 'Gathering yields +£25 Cash.' }, { id: 'nl-clue', name: 'The Unheard Warp', text: 'Discovery clues are fewer.' }] }),
  faith({ id: 'drowned-bell', group: 'yorkshire', name: 'The Order of the Drowned Bell', inspiration: 'Wholly original Yorkshire faith', inspirationNote: 'An invented local faith. A church bell rings beneath a reservoir that has no bell.', lore: 'On still nights the water keeps time for a tower that is not there.', colour: '#3f6f86', sigil: 'bell', departments: ['survey', 'archive'], ceremony: 'The Underwater Hour', primary: { researchMysteryBonus: 2 }, secondary: { careAllegianceBonus: 1 }, tradeoff: { researchCostDelta: 1 }, doctrines: [{ id: 'db-lore', name: 'The Weathered Note', text: 'Survey research yields unique lore and Mystery.' }, { id: 'db-cost', name: 'The Wet Rope', text: 'Research asks a little more of the stores.' }] }),
  faith({ id: 'unnumbered-road', group: 'yorkshire', name: 'The Brethren of the Unnumbered Road', inspiration: 'Wholly original Yorkshire faith', inspirationNote: 'An invented local faith. A road appears only when the parish map has been folded the wrong way.', lore: 'The map is folded, and a lane is suddenly there that no milepost admits.', colour: '#8a6a3a', sigil: 'folded-road', departments: ['survey', 'outreach'], ceremony: 'The Wrong Fold', primary: { recruitmentPitchBonus: 1 }, secondary: { researchMysteryBonus: 1 }, tradeoff: { dailyFaithBonus: -1 }, doctrines: [{ id: 'ur-map', name: 'The Extra Lane', text: 'Exploration and unusual strangers come a little easier.' }, { id: 'ur-home', name: 'The Thin Gate', text: 'Home defence is weaker.' }] }),
  faith({ id: 'last-light-elland', group: 'yorkshire', name: 'The Last Light of Elland', inspiration: 'Wholly original Yorkshire faith', inspirationNote: 'An invented local faith. The last lamp in a vanished street is kept burning.', lore: 'A lamp on a street the council forgot, still lit because someone remembers.', colour: '#f2bb5c', sigil: 'last-lamp', departments: ['care', 'watch'], ceremony: 'The Kept Flame', primary: { careAllegianceBonus: 1 }, secondary: { turfDefenceBonus: 0.06 }, tradeoff: { recruitmentPitchBonus: 0 }, doctrines: [{ id: 'll-care', name: 'The Night Watch Lamp', text: 'Care and defence sit together.' }, { id: 'll-grow', name: 'The Short Street', text: 'Expansion is a little slower.' }], tradeoff: { resourceGatherBonus: -1 } }),
  faith({ id: 'empty-mug', group: 'yorkshire', name: 'The Congregation of the Empty Mug', inspiration: 'Wholly original Yorkshire faith', inspirationNote: 'An invented local faith. Everyone insists the empty chair is occupied.', lore: 'A mug is set out for someone who never arrives, and is never quite empty in the morning.', colour: '#c9b48a', sigil: 'mug', departments: ['outreach', 'care'], ceremony: 'The Poured Absence', primary: { careAllegianceBonus: 1 }, secondary: { recruitmentPitchBonus: 1 }, tradeoff: { researchMysteryBonus: -1 }, doctrines: [{ id: 'em-seat', name: 'The Occupied Chair', text: 'Social rites help loyalty and recruitment.' }, { id: 'em-mystery', name: 'The Unasked Question', text: 'Mystery bonuses are smaller.' }] }),
  faith({ id: 'second-shadow', group: 'yorkshire', name: 'The Cult of the Second Shadow', inspiration: 'Wholly original Yorkshire faith', inspirationNote: 'An invented local faith. The Polaroid sometimes has a second person where there should be one.', lore: 'A plate develops, and a shoulder is there that nobody stood for.', colour: '#5a4a6a', sigil: 'second-shadow', departments: ['listening', 'archive'], ceremony: 'The Extra Shoulder', primary: { researchMysteryBonus: 1 }, secondary: { chaosDelta: 1 }, tradeoff: { roomCostDelta: 1 }, doctrines: [{ id: 'ss-clue', name: 'The Second Face', text: 'Listening work finds fictional clues.' }, { id: 'ss-upkeep', name: 'The Restless Plate', text: 'Upkeep and instability run a little higher.' }] }),
  faith({ id: 'crooked-clock', group: 'yorkshire', name: 'The Order of the Crooked Clock', inspiration: 'Wholly original Yorkshire faith', inspirationNote: 'An invented local faith. The valley has misplaced eleven minutes. Real cooldowns are never changed.', lore: 'Every clock in the hall is eleven minutes out, and nobody will admit who moved them.', colour: '#a67c52', sigil: 'clock', departments: ['survey', 'treasury'], ceremony: 'The Missing Eleven', primary: { trainingCareerXpBonus: 1 }, secondary: { resourceGatherBonus: 1 }, tradeoff: { roomCostDelta: 1 }, doctrines: [{ id: 'cc-routine', name: 'The Borrowed Minute', text: 'Routine work feels quicker in the fiction only.' }, { id: 'cc-cost', name: 'The Dear Hour', text: 'Cash costs run a little higher.' }] }),
  faith({ id: 'stone-dreams', group: 'yorkshire', name: 'The Worshippers of the Stone That Dreams', inspiration: 'Wholly original Yorkshire faith', inspirationNote: 'An invented local faith. The sandstone remembers buildings that were never built.', lore: 'A block of millstone that dreams of a terrace nobody commissioned.', colour: '#9a8b72', sigil: 'dream-stone', departments: ['survey', 'treasury'], ceremony: 'The Unbuilt Street', primary: { researchMysteryBonus: 1 }, secondary: { resourceGatherBonus: 1 }, tradeoff: { dailyFaithBonus: -1 }, doctrines: [{ id: 'sd-hall', name: 'The Dreamed Room', text: 'Hall upgrades sit a little easier.' }, { id: 'sd-rite', name: 'The Sleeping Rite', text: 'Rituals are a little less settling.' }] }),
  faith({ id: 'tin-moon', group: 'yorkshire', name: 'The Sisters and Brothers of the Tin Moon', inspiration: 'Wholly original Yorkshire faith', inspirationNote: 'An invented local faith. The moon is supposedly a coin someone failed to put back.', lore: 'A pale coin in the sky, and a collection plate that never quite balances.', colour: '#d8d0b0', sigil: 'moon-coin', departments: ['treasury', 'outreach'], ceremony: 'The Unreturned Coin', primary: { resourceGatherBonus: 2 }, secondary: { trainingCareerXpBonus: 1 }, tradeoff: { dailyFaithBonus: -1 }, doctrines: [{ id: 'tm-tin', name: 'The Bright Purse', text: 'Treasury work yields a little more.' }, { id: 'tm-watch', name: 'The Soft Watch', text: 'Watch bonuses are weaker.' }] }),
  faith({ id: 'unfinished-sentence', group: 'yorkshire', name: 'The Chapel of the Unfinished Sentence', inspiration: 'Wholly original Yorkshire faith', inspirationNote: 'An invented local faith. Every text ends at the word "and".', lore: 'The minute-book stops mid-line, as if the rest were still being decided.', colour: '#c4b49a', sigil: 'ellipsis', departments: ['archive', 'listening'], ceremony: 'The Open Line', primary: { researchMysteryBonus: 2 }, secondary: { trainingCareerXpBonus: 1 }, tradeoff: { resourceGatherBonus: -1 }, doctrines: [{ id: 'usent-lore', name: 'The Unclosed Page', text: 'Archive work yields Mystery and alternate notes.' }, { id: 'usent-income', name: 'The Unpaid Line', text: 'Direct income is a little lower.' }] }),
  faith({ id: 'last-bus', group: 'yorkshire', name: 'The Fraternity of the Last Bus', inspiration: 'Wholly original Yorkshire faith', inspirationNote: 'An invented local faith. A bus marked OUT OF SERVICE passes at impossible times.', lore: 'A bus with no passengers, keeping a timetable the depot never printed.', colour: '#6b8fb3', sigil: 'last-bus', departments: ['survey', 'treasury'], ceremony: 'The Unscheduled Stop', primary: { resourceGatherBonus: 1 }, secondary: { careAllegianceBonus: 1 }, tradeoff: { dailyFaithBonus: -1 }, doctrines: [{ id: 'lb-route', name: 'The Impossible Route', text: 'Fictional mission connections share a little resource.' }, { id: 'lb-watch', name: 'The Empty Upper Deck', text: 'Specialist contest bonuses are fewer.' }] }),
];

const SIGNATURES = {
  'black-flame': { name: 'The Unshared Lamp', text: 'Once a day, train the will: +1 career XP to one follower, and held spots stand a little firmer.', kind: 'train' },
  'clear-assembly': { name: 'The Quiet Audit', text: 'Once a day, audit the front desk: +1 approach tomorrow is not needed — one extra word today.', kind: 'approach' },
  'violet-lantern': { name: 'The Shared Shelf', text: 'Once a day, open the comparative note: +1 Mystery.', kind: 'mystery' },
  'drowned-star': { name: 'The Wet Chart', text: 'Once a day, sound the canal: a hint toward an odd spot.', kind: 'hint' },
  'third-chair': { name: 'The Laid Place', text: 'Once a day, keep the empty chair: +1 allegiance to a wavering follower.', kind: 'care' },
  'hedge-lantern': { name: 'The Gatepost Lamp', text: 'Once a day, leave the lamp: gathering yields a little more Cash.', kind: 'cash' },
  'brass-mirror': { name: 'The Polished Disc', text: 'Once a day, work the bench: +£25 Cash.', kind: 'cash' },
  'seventh-window': { name: 'The Unlisted Pane', text: 'Once a day, look through the seventh window: +1 Mystery.', kind: 'mystery' },
  'rose-key': { name: 'The Pressed Rose', text: 'Once a day, sit the infirmary: +1 allegiance.', kind: 'care' },
  'compass-will': { name: 'The Drawn Circle', text: 'Once a day, the private lesson: +2 career XP to one follower.', kind: 'train' },
  'ascending-lamp': { name: 'The Higher Wick', text: 'Once a day, climb the extra stair: +1 Faith.', kind: 'faith' },
  'hidden-stair': { name: 'The Inner Door', text: 'Once a day, take the quiet step: +1 Faith and a settled follower.', kind: 'rite' },
  'silent-lyre': { name: 'The Unplayed Chord', text: 'Once a day, remember the tune: +1 allegiance.', kind: 'care' },
  'room-beneath': { name: 'The Low Table', text: 'Once a day, keep the hill watch: Notoriety slips by 2.', kind: 'cool' },
  'numbered-choir': { name: 'The Counted Rest', text: 'Once a day, count the rest: +1 Mystery.', kind: 'mystery' },
  'correspondence': { name: 'The Unstamped Reply', text: 'Once a day, read the unstamped letter: a parish hint.', kind: 'hint' },
  'ash-circle': { name: 'The Ash Ring', text: 'Once a day, walk the ring: +1 allegiance.', kind: 'care' },
  'misprinted-book': { name: 'The Wrong Page', text: 'Once a day, read the extra footnote: a hint, and Chaos may tick.', kind: 'hint' },
  'unwritten-sign': { name: 'The Blank Board', text: 'Once a day, rewrite the sign: +1 approach today.', kind: 'approach' },
  'ninth-loom': { name: 'The Ninth Shuttle', text: 'Once a day, the unheard loom pays £40 Cash.', kind: 'cash-rich' },
  'drowned-bell': { name: 'The Underwater Hour', text: 'Once a day, keep the hour: +1 Mystery and a survey hint.', kind: 'hint' },
  'unnumbered-road': { name: 'The Wrong Fold', text: 'Once a day, fold the map: +1 approach today.', kind: 'approach' },
  'last-light-elland': { name: 'The Kept Flame', text: 'Once a day, tend the lamp: +1 allegiance and Notoriety slips by 1.', kind: 'care-cool' },
  'empty-mug': { name: 'The Poured Absence', text: 'Once a day, set the mug: +1 approach and a settled follower.', kind: 'welcome' },
  'second-shadow': { name: 'The Extra Shoulder', text: 'Once a day, develop the plate: a listening hint.', kind: 'hint' },
  'crooked-clock': { name: 'The Missing Eleven', text: 'Once a day, borrow the minute: +£20 Cash.', kind: 'cash' },
  'stone-dreams': { name: 'The Unbuilt Street', text: 'Once a day, read the millstone: +1 Mystery.', kind: 'mystery' },
  'tin-moon': { name: 'The Unreturned Coin', text: 'Once a day, the collection balances: +£35 Cash.', kind: 'cash' },
  'unfinished-sentence': { name: 'The Open Line', text: 'Once a day, leave the page open: +1 Mystery.', kind: 'mystery' },
  'last-bus': { name: 'The Unscheduled Stop', text: 'Once a day, wait for the bus that is not due: +£20 Cash and a settled follower.', kind: 'route' },
};

export function faithSignature(faithId) {
  const f = faithById(faithId);
  if (!f) return null;
  const sig = SIGNATURES[f.id];
  if (!sig) return { id: f.id, name: f.ceremony, text: 'Once a day, keep the hall\'s own rite.', kind: 'faith' };
  return { id: f.id, ...sig };
}

export const faithById = id => FAITHS.find(f => f.id === id) || null;

export function faithEffects(faithId, { priestPresent = true } = {}) {
  const f = faithById(faithId);
  if (!f || !priestPresent) return cap({});
  const out = cap({});
  for (const src of [f.primary, f.secondary, f.tradeoff]) {
    for (const k of Object.keys(out)) out[k] += src[k] || 0;
  }
  return cap(out);
}

export function validateFaithCatalogue() {
  const ids = new Set();
  const names = new Set();
  const errors = [];
  if (FAITHS.length !== 30) errors.push('expected 30 faiths, got ' + FAITHS.length);
  for (const f of FAITHS) {
    if (!f.id || ids.has(f.id)) errors.push('bad id ' + f.id);
    ids.add(f.id);
    if (!f.name || names.has(f.name)) errors.push('bad name ' + f.name);
    names.add(f.name);
    if (!f.lore || !f.inspiration || !f.sigil || !f.colour) errors.push(f.id + ' incomplete');
    if (!f.primary || !f.secondary || !f.tradeoff) errors.push(f.id + ' missing effects');
    if (!faithSignature(f.id)?.name) errors.push(f.id + ' missing signature');
    if ((f.doctrines || []).length > 3) errors.push(f.id + ' too many doctrines');
    const fx = faithEffects(f.id);
    if (fx.recruitmentPitchBonus > 1) errors.push(f.id + ' pitch over cap');
    if (fx.dailyFaithBonus > 2 || fx.researchMysteryBonus > 2 || fx.resourceGatherBonus > 2) errors.push(f.id + ' daily over cap');
  }
  const yorkshire = FAITHS.filter(f => f.group === 'yorkshire');
  if (yorkshire.length !== 11) errors.push('expected 11 Yorkshire faiths');
  return { ok: !errors.length, errors, count: FAITHS.length };
}

export function faithSigilSVG(faith, size = 36) {
  const c = faith?.colour || '#d3a254';
  const kind = faith?.sigil || 'lamp';
  const inner = {
    'inverted-lantern': `<path d="M18 8 L28 8 L26 16 L20 16 Z M23 16 L23 28 M18 28 L28 28" fill="none" stroke="${c}" stroke-width="2"/>`,
    concentric: `<circle cx="23" cy="20" r="12" fill="none" stroke="${c}" stroke-width="2"/><circle cx="23" cy="20" r="7" fill="none" stroke="${c}" stroke-width="2"/><circle cx="23" cy="20" r="2.5" fill="${c}"/>`,
    prism: `<path d="M23 6 L34 28 L12 28 Z" fill="none" stroke="${c}" stroke-width="2"/><path d="M23 14 L23 28" stroke="${c}" stroke-width="1.5"/>`,
    'drowned-star': `<path d="M23 6 L26 16 L36 16 L28 22 L31 32 L23 26 L15 32 L18 22 L10 16 L20 16 Z" fill="none" stroke="${c}" stroke-width="1.8"/>`,
    'empty-chair': `<path d="M14 28 L14 16 L32 16 L32 28 M14 16 L18 10 L28 10 L32 16" fill="none" stroke="${c}" stroke-width="2"/>`,
    hedge: `<path d="M10 28 Q23 6 36 28" fill="none" stroke="${c}" stroke-width="2"/><circle cx="23" cy="18" r="3" fill="${c}"/>`,
    mirror: `<ellipse cx="23" cy="18" rx="10" ry="13" fill="none" stroke="${c}" stroke-width="2"/>`,
    window: `<rect x="12" y="8" width="22" height="24" fill="none" stroke="${c}" stroke-width="2"/><path d="M23 8 V32 M12 20 H34" stroke="${c}" stroke-width="1.5"/>`,
    'rose-key': `<circle cx="18" cy="16" r="6" fill="none" stroke="${c}" stroke-width="2"/><path d="M23 20 L34 30 M30 26 L34 22" stroke="${c}" stroke-width="2"/>`,
    compass: `<circle cx="23" cy="20" r="12" fill="none" stroke="${c}" stroke-width="2"/><path d="M23 10 L26 20 L23 30 L20 20 Z" fill="${c}"/>`,
    'lamp-stair': `<path d="M12 30 H20 V24 H26 V18 H32 V12" fill="none" stroke="${c}" stroke-width="2"/><circle cx="32" cy="10" r="3" fill="${c}"/>`,
    stair: `<path d="M12 30 H18 V24 H24 V18 H30 V12 H36" fill="none" stroke="${c}" stroke-width="2"/>`,
    lyre: `<path d="M14 10 Q23 4 32 10 V26 Q23 34 14 26 Z" fill="none" stroke="${c}" stroke-width="2"/>`,
    'hill-room': `<path d="M8 28 L23 10 L38 28 Z" fill="none" stroke="${c}" stroke-width="2"/><rect x="18" y="20" width="10" height="8" fill="none" stroke="${c}" stroke-width="1.6"/>`,
    numbers: `<text x="23" y="25" text-anchor="middle" font-size="16" fill="${c}" font-family="IM Fell English, serif">IX</text>`,
    letter: `<rect x="11" y="12" width="24" height="16" fill="none" stroke="${c}" stroke-width="2"/><path d="M11 12 L23 22 L35 12" fill="none" stroke="${c}" stroke-width="1.6"/>`,
    ash: `<circle cx="23" cy="20" r="11" fill="none" stroke="${c}" stroke-width="2"/><path d="M23 10 V30 M14 20 H32" stroke="${c}" stroke-width="1.4"/>`,
    misprint: `<rect x="12" y="8" width="22" height="26" fill="none" stroke="${c}" stroke-width="2"/><path d="M16 16 H30 M16 22 H26" stroke="${c}" stroke-width="1.6"/>`,
    'blank-sign': `<rect x="12" y="10" width="22" height="20" fill="none" stroke="${c}" stroke-width="2"/>`,
    loom: `<path d="M12 10 H34 M12 30 H34 M16 10 V30 M23 10 V30 M30 10 V30" stroke="${c}" stroke-width="1.8"/>`,
    bell: `<path d="M14 24 Q14 12 23 10 Q32 12 32 24 H14 Z" fill="none" stroke="${c}" stroke-width="2"/><path d="M20 26 H26" stroke="${c}" stroke-width="2"/>`,
    'folded-road': `<path d="M10 28 L20 10 L26 22 L36 12" fill="none" stroke="${c}" stroke-width="2"/>`,
    'last-lamp': `<path d="M23 8 V14 M18 14 H28 L26 26 H20 Z" fill="none" stroke="${c}" stroke-width="2"/>`,
    mug: `<path d="M14 12 H30 V26 Q30 30 23 30 Q16 30 16 26 Z M30 16 H34 V22 H30" fill="none" stroke="${c}" stroke-width="2"/>`,
    'second-shadow': `<circle cx="18" cy="16" r="6" fill="none" stroke="${c}" stroke-width="2"/><circle cx="26" cy="18" r="6" fill="none" stroke="${c}" stroke-width="1.4" opacity=".7"/>`,
    clock: `<circle cx="23" cy="20" r="12" fill="none" stroke="${c}" stroke-width="2"/><path d="M23 20 L23 12 M23 20 L30 22" stroke="${c}" stroke-width="2"/>`,
    'dream-stone': `<path d="M12 26 L16 12 H30 L34 26 Z" fill="none" stroke="${c}" stroke-width="2"/>`,
    'moon-coin': `<circle cx="23" cy="20" r="11" fill="none" stroke="${c}" stroke-width="2"/><path d="M23 12 A8 8 0 0 0 23 28" fill="${c}" opacity=".5"/>`,
    ellipsis: `<text x="23" y="26" text-anchor="middle" font-size="20" fill="${c}">…</text>`,
    'last-bus': `<rect x="10" y="12" width="26" height="16" rx="3" fill="none" stroke="${c}" stroke-width="2"/><circle cx="16" cy="30" r="2.4" fill="${c}"/><circle cx="30" cy="30" r="2.4" fill="${c}"/>`,
  }[kind] || `<circle cx="23" cy="20" r="10" fill="none" stroke="${c}" stroke-width="2"/>`;
  return `<svg viewBox="0 0 46 40" width="${size}" height="${size}" aria-hidden="true">${inner}</svg>`;
}

export function unalignedLabel() {
  return 'Unaligned — no ordained priest yet';
}
