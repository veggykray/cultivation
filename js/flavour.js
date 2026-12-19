// Names, quirks, pasts, quotes, perks and local oddities.
// 1970s Calderdale / Huddersfield. British English. In-world.
// Every name is a person: first name, surname, and an optional nickname or title.

export const SIGNATURES = {
  'Trevor "Wet-Pocket" Clough': {
    quirk: 'Caught licking the gravy off a bus-stop bench. Twice.',
    quote: 'It was still warm. That is the only defence I am offering.',
    past: '{name} keeps his change in a pocket that has never been dry. The bench at the stop knows him by taste.',
  },
  'Wilf Boggis': {
    quirk: 'Keeps a warm pork pie in his trouser pocket \'for emergencies\'.',
    quote: 'It is not for you. It is for if I am taken poorly, or peckish, which is the same.',
    past: '{name} has worn the same trousers since the Coronation, and the pie is not the original pie. He will not say what happened to the original.',
  },
  'Gerry "Boil" Sutcliffe': {
    quirk: 'Banned from the baths for taking jars of pool water home.',
    quote: 'The jars are labelled. Mostly. The cloudy one is Thursday.',
    past: '{name} stopped being welcome at the public baths in 1971. The bathroom at home has never had a tap that runs clear since.',
  },
  'Mavis Grime': {
    quirk: 'Sells unmarked tins of meat out of her pram behind the chippy.',
    quote: 'Do not shake it. If it knocks back, you have paid for the wrong tin.',
    past: '{name} parks the pram where the bins are and does a trade in tins with no labels. One of them dented itself last March.',
  },
  'Doreen "Pickles" Ramsden': {
    quirk: 'Her cellar smells of vinegar and old teeth. Nobody asks what\'s in the big jar.',
    quote: 'It is onions. They were onions. Some of them still are.',
    past: '{name} took over her mother\'s cellar and her mother\'s jars and, eventually, her mother\'s teeth. The rent is paid in pickles. The landlord does not visit.',
  },
  'Cecil Naylor': {
    quirk: 'Stands at the bottom of your garden in his vest until you close the curtains.',
    quote: 'I am not looking in. I am waiting for the curtains to admit what they saw.',
    past: '{name} has been asked, by three separate streets, to do his waiting somewhere else. He nods, and is in the next garden before the latch is down.',
  },
  'Vernon "Sump" Kershaw': {
    quirk: 'Drinks the drip-tray at the club and claims it gives him visions.',
    quote: 'It showed me the committee. They were all sat in the tray, waving.',
    past: '{name} was barred from pulling pints and invited, quietly, to keep emptying the tray. What he sees in it goes in the minute-book in pencil.',
  },
  'Enid Tallow': {
    quirk: 'Collects hair from the barbershop bin to stuff her cushions.',
    quote: 'They settle overnight. By morning the cushion knows your name.',
    past: '{name} does the floors at two barbers and takes the sweepings home in a bread bag. The settee has started to thin on top.',
  },
  'Father Len Scabbs': {
    quirk: 'Defrocked in 1964 for what the tribunal would only call \'the cellar business\'.',
    quote: 'They took the collar. They did not take the key, and they did not go down.',
    past: '{name} still dresses like Sunday and still will not discuss the cellar. The diocese wrote one sentence and then burnt the rest of the page.',
  },
  'Moira "Nine-Teeth" Hirst': {
    quirk: 'Only comes out after midnight in a wet sack. The dogs won\'t bark at her.',
    quote: 'The other teeth are in a tin. I like to travel light.',
    past: '{name} was a dinner lady until the night shift at the reservoir. She came back with fewer teeth and a sack she will not hang up.',
  },
  'Archie "The Dredger" Lumb': {
    quirk: 'Pulls things out of the canal with a meat hook and insists they\'re still breathing.',
    quote: 'If it twitches it is a parish matter. If it doesn\'t, it is still a parish matter.',
    past: '{name} worked the locks and kept the hook. What he lays on the towpath is logged as "found, damp, ongoing".',
  },
  'Old Silas Greaves': {
    quirk: 'Died in 1953, still turns up at the back of the hall smelling of wet earth and TCP.',
    quote: 'I signed the book. The date is none of your business and none of the century\'s.',
    past: '{name} has a death certificate, a plot, and a chair he prefers at the back. The TCP is so you know he has made an effort.',
  },
  'Aunty Ruthie Marrow': {
    quirk: 'Has lived in the boarded-up terrace on Mill Lane for forty years without electricity or a front door.',
    quote: 'You come round the coal-hole. The front is for the census, and the census knows better.',
    past: '{name} has not paid a light bill since the terrace was condemned. Something in there still cooks. The street eats when she whistles.',
  },
  'Doctor Bernard Pox': {
    quirk: 'Stopped practising medicine in 1961. Never stopped keeping the jars.',
    quote: 'It is not a surgery. It is a pantry with opinions and a lock.',
    past: '{name} was struck off for the contents of a cupboard. He kept the cupboard. Patients still knock, and some of them are the same patients.',
  },
  'Enoch "Meat-Hook" Bottomley': {
    quirk: 'Keeps a meat hook in the umbrella stand and calls it the other key.',
    quote: 'The street is not yours. It is on the hook, which is the same thing with worse weather.',
    past: '{name} walks the mill yard after the hooter and takes the ginnel that did not answer. The hook goes back in the stand. The ginnel does not.',
  },
  'Lillian "Last-Orders" Tetley': {
    quirk: 'Brings biscuits to committee meetings and leaves with the minute-book.',
    quote: 'Have a biscuit. The second one is how I learn your name, and the third is how I keep it.',
    past: '{name} has never raised her voice in Huddersfield. She has not needed to. The treasurer usually walks her to the bus, and sometimes gets on it.',
  },
  'Agnes "Choir-Robe" Fell': {
    quirk: 'Sings the responses from inside a locked pew the chapel does not have.',
    quote: 'I am in the book. The book is in the jar. The jar is under the floor you are pretending not to stand on.',
    past: '{name} answers from under the boards at Hebden. The robe is wet at the hem. The hymn number is one the organist will not play.',
  },
};

// First names and titles sit in male, female, or neutral pools so a plate
// never draws a name of the other sort. Pat and Leslie stay in `any`.
export const NAME_POOLS = {
  common: {
    m: [
      'Trevor "Wet-Pocket" Clough', 'Wilf Boggis', 'Gerry "Boil" Sutcliffe', 'Ken "Drip" Ackroyd',
      'Arthur "Lard" Batty', 'Stan "TCP" Fielden', 'Colin "Phlegm" Dewhirst',
      'Harold "Sump-Oil" Brook', 'Derek "Night-Soil" Wadsworth', 'Les "Gristle" Bottomley',
      'Brian "Wet-Coin" Greenwood', 'Frank "Grave-Dirt" Earnshaw',
      'Clive "Pocket-Ham" Sugden', 'Roy "Unmarked" Dyson', 'Terry "Bench" Uttley', 'Alan "Scraps" Mitchell',
      'Gordon "Slurry" Gaukroger', 'Bob "Grease" Kaye', 'Maurice "Flake" Waddington',
    ],
    f: [
      'Mavis Grime', 'Brenda "Gravy" Haigh',
      'Ida Sykes', 'Nora "Bin-Bag" Clegg', 'Beryl "Offal" Jagger',
      'Rita "Warm-Pie" Teale', 'Gladys "Scab" Pickles', 'Pauline "Vest" Firth',
      'Hilda "Slop" Ingham', 'Ena "Marrowbone" Lister', 'Shirley "Nail" Barraclough', 'Dot "Tripe" Horsfall',
      'June "Vinegar" Crabtree', 'Thelma "Cold-Meat" Beaumont',
      'Pearl "Sawdust" Ibbotson', 'Linda "Night-Bus" Priestley', 'Sonia Vile',
    ],
    any: [],
  },
  uncommon: {
    m: [
      'Cecil Naylor', 'Vernon "Sump" Kershaw', 'Walter "Whist" Oddy',
      'Percy "Parcel" Rushworth', 'Dennis "Lock-Up" Fitton', 'Harold "Hymn" Jowett', 'Nigel "Net" Varley',
      'Gordon "Gravy-Boat" Maude', 'Malcolm "Complaint" Stansfield', 'Colin "Coal-House" Ollerenshaw',
      'Arnold "Vest" Shackleton', 'Steve "Tops" Rawnsley',
      'Kenneth "Stub" Crowther', 'Stanley "Oil-Rag" Denton', 'Raymond "Cellar" Pogson',
      'Clive "Midden" Moorhouse',
    ],
    f: [
      'Doreen "Pickles" Ramsden', 'Enid Tallow', 'Ivy "Drip" Netherwood',
      'Flo "Formica" Gledhill', 'Connie "Hat-Peg" Haley',
      'Joan "Cold-Chip" Binns', 'Lillian "Last-Orders" Tetley', 'Ruby "Rent-Book" Quarmby',
      'Vera "Curtain" Peel', 'Theresa "Scum" Helliwell', 'Sandra "Knuckle" Illingworth',
      'Nora "Night" Armitage', 'Beryl "Brass" Hinchcliffe', 'Edna "Dripping" Askew',
      'Ada "Scraps" Feather',
    ],
    any: ['Pat "Parish" Yeadon'],
  },
  rare: {
    m: [
      'Father Len Scabbs', 'Doctor Bernard Pox', 'Roy "Side-Door" Oldroyd', 'Deacon Alan "Damp-Course" Thornber',
      'Sid "Sexton" Barratt', 'Bill "Bell-Rope" Sunderland', 'Uncle Arthur "Unction" Briggs', 'Canon Dennis "No-Blink" Hargreaves',
      'Norman "Vestry" Clay', 'George "Cold-Aisle" Pickersgill', 'Kenneth "Shed" Shaw',
      'Tom "Bin-Night" Mellor', 'Harold "Organ" Bentley', 'Frank "Thursday" Nutton',
      'Walter "Candle" Rothery', 'Colin "Cassock" Dewsnap',
    ],
    f: [
      'Ethel "Wick" Marsden', 'Sister Pauline "Paraffin" Whitaker',
      'Constance "Chapel" Akroyd', 'Mother Joyce "Midweek" Eastwood',
      'Ada "Font" Murgatroyd', 'Rita "Offertory" Spence', 'Maureen "Locked-Pew" Dacre',
      'Edith "Psalm" Crossley', 'Doris "Plate" Morley',
      'Agnes "Side-Door" Popplewell', 'Jean "Verger" Mallinson',
    ],
    any: ['Leslie "No-Lesson" Bramley'],
  },
  epic: {
    m: [
      'Archie "The Dredger" Lumb', 'Enoch "Meat-Hook" Bottomley', 'Ian "Night-Shift" Holdsworth', 'Derek "Spare-Key" Lockwood',
      'Alan "One-Ring" Booth', 'Deacon Peter "Dry-Stone" Brearley', 'Norman "North-Light" Judson', 'Eric "Wet-Wool" Hainsworth',
      'Harry "Closing-Time" Platt', 'Samuel "Culvert" Rowe', 'Uncle Arthur "Offertory" Butterfield',
      'Albert "Odd-Shovel" Farrar', 'Geoffrey "Bell" Snowden', 'Canon Robert "Culvert" Ashworth', 'Jack "Wrong-Field" Ambler',
    ],
    f: [
      'Moira "Nine-Teeth" Hirst', 'Ida "Navigation" Beecroft',
      'Sister Ruth "Shut-Gate" Kenyon', 'Margaret "Threshold" Garside',
      'Mother Joyce "Voltage" Hepworth', 'Irene "Hymn-Board" Carter', 'Edna "Third-Verse" Capstick',
      'Sister Mabel "Static" Hoyle', 'Phyllis "Fair-Copy" Dobson',
    ],
    any: [],
  },
  legendary: {
    m: [
      'Old Silas Greaves', 'Alfred "Nine-Finger" Hey', 'Walter "Moor-Edge" Grimshaw',
      'Eric "Borrowed" Casson', 'Frank "Viaduct" Pawson', 'Lionel "Ash-Tin" Gott', 'Harold "Back-Row" Stott', 'Uncle Arnold "Soot" Butterfield',
      'Brother Colin "Peat" Liversedge', 'Peter "Flood-Pew" Kitson', 'Raymond "Blackout" Ellison',
      'John "Dripping" Heywood',
    ],
    f: [
      'Aunty Ruthie Marrow', 'Aunty Nell Moxon', 'Hilda "Reservoir" Townend',
      'Sister Dora "Last-Bus" Micklethwaite',
      'Clara "Handbell" Roebuck', 'Mother Ellen "Lay-By" Hinchliffe', 'Janet "Overflow" Sheard',
      'Nellie "Wet-Earth" Thackray',
    ],
    any: [],
  },
  mythic: {
    m: [
      'Thomas "Tenth-Rope" Brazier', 'Brother William "Twice-Over" Lodge',
      'George "Culvert-Bed" Law', 'John "After-Bell" Royston', 'Deacon Michael "Lintel" Habergham',
      'Uncle Horace "Unbuilt" Sharp', 'Stanley "Glove-Bin" Mortimer', 'Albert "Dark-Vestry" Pepper',
      'Stephen "Moor-Kept" Blackshaw',
    ],
    f: [
      'Agnes "Choir-Robe" Fell', 'Edith "Reservoir" Crosland', 'Mary "Locked-Sluice" Gelder', 'Hilda "Unnumbered" Speight',
      'Aunty Flo "All-Keys" Potter', 'Ada "Second-Plate" Clapham', 'Mother Kathleen "No-Road" Ogden',
      'Evelyn "Fair-Hand" Stockdale', 'Sister Joyce "Missing-Street" Calvert', 'Maureen "Plate-Walk" Dunn',
      'Rita "Empty-Pew" Lazenby',
    ],
    any: [],
  },
};

const flattenPools = pools => [...(pools?.m || []), ...(pools?.f || []), ...(pools?.any || [])];
export const NAMES = Object.fromEntries(Object.entries(NAME_POOLS).map(([tier, pools]) => [tier, flattenPools(pools)]));

export const TITLE_GENDER = {
  Aunty: 'f', Auntie: 'f', Sister: 'f', Mother: 'f',
  Father: 'm', Uncle: 'm', Brother: 'm', Deacon: 'm', Canon: 'm',
  Old: 'any', Doctor: 'any', Reverend: 'any',
};

const NAME_GENDER = {};
const FIRST_NAME_GENDER = {};
for (const pools of Object.values(NAME_POOLS)) {
  for (const g of ['m', 'f', 'any']) {
    for (const name of pools[g] || []) {
      NAME_GENDER[name] = g;
      const cleaned = name.replace(/"[^"]*"/g, ' ').replace(/\s+/g, ' ').trim();
      const parts = cleaned.split(' ').filter(Boolean);
      const first = TITLE_GENDER[parts[0]] ? parts[1] : parts[0];
      if (!first) continue;
      if (FIRST_NAME_GENDER[first] && FIRST_NAME_GENDER[first] !== g) FIRST_NAME_GENDER[first] = 'any';
      else FIRST_NAME_GENDER[first] = g;
    }
  }
}

export function namesForGender(tier, gender) {
  const pools = NAME_POOLS[tier] || NAME_POOLS.common;
  if (gender === 'm') return [...pools.m, ...(pools.any || [])];
  if (gender === 'f') return [...pools.f, ...(pools.any || [])];
  return flattenPools(pools);
}

export function genderOfName(full) {
  const raw = String(full || '').trim();
  if (!raw) return 'any';
  if (NAME_GENDER[raw]) return NAME_GENDER[raw];
  const cleaned = raw.replace(/"[^"]*"/g, ' ').replace(/\s+/g, ' ').trim();
  const parts = cleaned.split(' ').filter(Boolean);
  if (!parts.length) return 'any';
  const title = TITLE_GENDER[parts[0]];
  if (title === 'm' || title === 'f') return title;
  const first = title ? parts[1] : parts[0];
  return FIRST_NAME_GENDER[first] || 'any';
}

export function nameFitsPortrait(name, portraitGender) {
  if (portraitGender !== 'm' && portraitGender !== 'f') return true;
  const g = genderOfName(name);
  return g === 'any' || g === portraitGender;
}

export const QUIRKS = {
  common: [
    'keeps a pork pie in a trouser pocket until it is no longer, strictly, a pie',
    'banned from the baths. The jars at home still smell of chlorine and a third thing',
    'sells dented tins with no labels out of a pram and will not say which one knocked',
    'the cellar smells of vinegar. The big jar has a tooth in it. They say it is an onion',
    'drinks what the drip-tray will give them and calls the headache a vision',
    'stuffs cushions with hair from the barber\'s bin. The cushions thin overnight',
    'stands at the bottom of gardens in a vest and waits for the curtains to lose',
    'pays in coins that leave a brown print and a smell of gravy',
    'the bin lorry slows down for them. They wave with the hand that is holding meat',
    'has a pocket that is always wet and always slightly warm',
    'keeps a boiled egg in the same pocket as the cellar key. Neither has improved',
    'smells of TCP first and gravy second, which is the polite order',
    'banned from the chippy for asking how long the batter had been on the floor',
    'collects dentures from the hospice bin "for the sizes"',
    'the pie in the pocket has a name. They will not say it in company',
    'licks the bench and then says it was the spoon. The spoon is still in the pocket',
    'knows which butcher sells the grey trays after the shutter is down',
    'will eat the skin off a cold custard if the room looks away. The room does not',
    'caught once with a jar of bus-stop gravy and said it was for the cat. There is no cat',
    'keeps a flannel in a tobacco tin. The flannel is older than the tin, and damper',
  ],
  uncommon: [
    'has a cellar jar labelled "do not open on a Sunday". It has been Sunday in there for years',
    'drinks the club\'s drip-tray and writes down what it shows them, in pencil, badly',
    'the cushions on their settee are heavier than cushions ought to be',
    'stands in other people\'s gardens in a vest until somebody fetches a priest or a hose',
    'sells meat tins behind the chippy. One tin has no dent and nobody buys that one',
    'banned from the swimming baths and from two bathrooms that are not theirs',
    'keeps hair in bread bags and says it is for the birds. The birds will not take it',
    'their pork-pie pocket has started to stain the chair they favour',
    'knows which hymn makes the lights flicker and hums it with a mouthful',
    'leaves a saucer out. Whatever drinks it does not lap',
    'counts the coats and is sometimes one short and sometimes one still warm',
    'reads the deaths column first and ticks the ones who have not gone yet',
    'the key in their pocket fits a lock that was bricked up in 1962',
    'smells of brass polish, vinegar, and a butcher\'s floor',
    'nods at empty bus stops. Something on the bench nods back, slowly',
    'will not cross the cattle grid. Something under it knows their shoe size',
  ],
  rare: [
    'defrocked, and still will not say what the tribunal burnt',
    'keeps jars where the hymn books should be. The jars are labelled with dates, not names',
    'never blinks during the blessing. The blessing has started to blink first',
    'can tell who knelt in a pew by the warmth, and whether they were alive when they knelt',
    'the biscuit tin in the vestry is not for biscuits. It breathes if you hold it',
    'lights candles in the order of who owes them, and one candle is for the diocese',
    'dusts the font. The water was used in the night. They will not say for what',
    'speaks of the vicar as if he were still downstairs',
    'takes a meat hook to the canal "on pastoral business"',
    'their cellar key is warm. They did not have it in a pocket',
    'smiles only when the collection plate sticks to the cloth',
    'keeps a list of doors that open a finger after dark, and a list of what uses them',
    'the offertory coin is always the same coin, and it is always damp',
    'will not read a lesson that has been read before. The book remembers the mouth',
  ],
  epic: [
    'comes out after midnight in a wet sack. Dogs sit down and pretend to be furniture',
    'pulls things from the canal with a hook and logs them as "still deciding"',
    'nine teeth on show, the rest in a tobacco tin that rattles during the hymn',
    'the meat hook by the door is not decorative. It is still scheduled',
    'counts the choir and gets one more than are standing, and the extra one is wet',
    'stands so still in a doorway that people hang coats on them. The coats do not stay dry',
    'knows which cellar step listens, and which one answers',
    'prays in the voice of whoever is about to be sick',
    'a lamp that burns black in the photograph and yellow over the jars',
    'writes sermons on the back of final demands and on the back of death certificates',
    'leaves wet footprints that end at the chair they are already sat in',
    'keeps a key labelled with a street that was filled in, and the key still turns',
  ],
  legendary: [
    'died years ago and still takes the back chair, smelling of wet earth and TCP',
    'lives in a boarded terrace with no front door and no bill, and still cooks',
    'nine fingers, and will not say which hand is short or what the tenth one is doing',
    'rings a handbell that makes dogs sit and makes the wireless confess',
    'does not appear in the group photograph, only in the gap where the pie was',
    'signs the register with a mark the page had before the book was bound',
    'the candles lean toward them and then think better of it',
    'knows which grave is pretending, and brings it a pie anyway',
    'leaves peat in closed books and teeth in open ones',
    'has a death certificate in their pocket, next to a pork pie, both current',
    'the moor answers when they clear their throat. It answers with a name',
    'their shadow clocks off early and goes home by the towpath',
  ],
  mythic: [
    'listed among the followers twice and in the cemetery once, and attends all three',
    'the lights go out in the order of people who have noticed the jars',
    'wears a face that fits last year\'s photograph better than the one in the room',
    'the milk turns if they say grace. The grace is mostly a cough and a date',
    'stands in two doorways of the same room. One of them is dripping',
    'their hymn has a verse nobody printed. Everybody remembers the smell of it',
    'water in a glass leans toward them like a polite animal that has been fed',
    'arrived before the hall was rented and has the receipt, and the receipt is damp',
    'counts to twelve when there are eleven of you. The twelfth is under the floor',
    'has a key to the sluice. The sluice has a key to them, and uses it',
    'stopped practising. Never stopped labelling. Some labels are newer than the patients',
    'their shadow goes home by the other road and lets itself in',
  ],
};

export const PASTS = {
  common: [
    '{name} was caught twice at the bus stop with gravy on their chin and none on a spoon. The corporation has a note.',
    '{name} keeps a pork pie in the trouser pocket for emergencies. The emergencies have been frequent and the pie has been replaced, allegedly.',
    '{name} was barred from the public baths for leaving with jars. The bathroom at home has never smelled like a bathroom since.',
    '{name} does a quiet trade in unmarked tins behind the chippy. One tin dented itself. They sold it at a premium.',
    '{name} took over a cellar of pickles and a cellar of teeth and does not keep them in separate jars anymore.',
    '{name} drinks the drip-tray at the club and writes the visions on beer mats. The committee files the mats.',
    '{name} sweeps the barber\'s floor into a bread bag and the settee at home has started to go bald in sympathy.',
    '{name} stands in gardens in a vest until the curtains give up. Three streets have asked. They nod from the fourth.',
  ],
  uncommon: [
    '{name} played in a brass band under the canal. Some weeks the canal played back, and it was holding something.',
    '{name} catalogued a library basement and found a drawer of maps with the streets moved, and one street labelled "still warm".',
    '{name} was night porter at a hotel that closed in 1968. They still turn the sign, and something still takes a key.',
    '{name} sold insurance door to door and learned which houses already knew the premium because something in them had claimed.',
    '{name} mended wirelesses. Customers brought sets back that whispered the deaths column in a wet voice.',
    '{name} taught an evening class in "practical calm" and was asked to stop bringing the jar "for demonstration".',
    '{name} keeps the minutes, including the minutes of who was sick in the coal scuttle and who said it was the rite.',
    '{name} worked the cloakroom at the baths and still has three tickets for coats that walked off, dripping, alone.',
  ],
  rare: [
    '{name} was defrocked in the sixties for a cellar the tribunal would only describe, and then only once.',
    '{name} stopped being a doctor and did not stop labelling jars. A few of the labels are in a patient\'s handwriting.',
    '{name} stood in for a verger who went to Scarborough in 1961. The parish still sets their place. The plate comes back eaten.',
    '{name} keeps the vestry tin. It is not biscuits. If you shake it, it knocks back.',
    '{name} tuned organs across the valley and will not tune the one that already knows the next funeral, including theirs.',
    '{name} took minutes for a lodge above a chippy. The chips were the honest part. The minutes mentioned a hook.',
    '{name} inherited a damp course, a set of keys, and a duty to go down before anyone else. They are always early. Something is earlier.',
    '{name} reads the meter in chapels. One meter reads hymn numbers. Another reads who is still in the cellar.',
  ],
  epic: [
    '{name} only comes up after midnight, in a sack that never quite dries. The dogs sit and look at their paws.',
    '{name} works the canal with a meat hook and a notebook. The notebook\'s last column is "still breathing: yes / arguing".',
    '{name} was a dinner lady until the reservoir night shift. They came back with fewer teeth and a tin for the rest.',
    '{name} was hired to lock the gates and found the gates locking them, politely, from the inside.',
    '{name} copied the minute-book and the book corrected a name that is not among the followers yet, then corrected the date of death.',
    '{name} answered a phone box that had been ringing since the night shift. The voice was wet and knew the pie in their pocket.',
    '{name} buried a council time capsule and dug it up the same afternoon because it had started to smell like TCP and ask for a chair.',
    '{name} ran the lantern on a night walk. The number that came back was the same. The dryness was not.',
  ],
  legendary: [
    '{name} died in the fifties and still takes the back chair, smelling of wet earth and TCP, and still complains about the pie.',
    '{name} has lived in a boarded terrace on Mill Lane without a front door or a light bill. The street eats when they whistle.',
    '{name} has nine fingers and a bell. The tenth finger is a story they will not finish, and the dogs sit down when they start it.',
    '{name} walked out of the reservoir mist with keys and a dry coat. Nobody has asked for the keys. The keys have asked for three people by name.',
    '{name} was the last to see the old road before the water. The road leaves notes in condensation, mostly shopping lists and one date of death.',
    '{name} signed on as sexton for a yard that is mostly weather. The weather has started leaving hair, and teeth, and the occasional pie.',
    '{name} keeps a bell that belongs in a tower. The tower agrees, and then says the bell has been feeding.',
    '{name} came to forget a name and found it on the rota, in their handwriting, dated before the coach, next to a tick in the deaths column.',
  ],
  mythic: [
    '{name} is written in the minute-book twice and in the cemetery once, and all three copies attend.',
    '{name} was what the moor kept. They came back with a key, a sack, and a face that fits an older photograph.',
    '{name} collects the collection. The plate comes home heavier, with a hymn and sometimes a tooth.',
    '{name} stood in for a ringer who was ill. The tower refused the original. The original was relieved, and then was not.',
    '{name} is why the sluice has a lock on both sides. They are polite about it. The water keeps their hours.',
    '{name} arrived in a 1971 photograph of an empty pew and has been catching the photograph up ever since, smelling of earth.',
    '{name} stopped the practice of medicine and kept the pantry. Some jars are dated after the patients\' funerals. The patients still knock.',
    '{name} holds the receipt for the hall. The hall holds a receipt for them, and both pieces of paper are damp at the same corner.',
  ],
};

export const QUOTES = {
  common: [
    'It was still warm. That is the only defence I am offering.',
    'The pie is for emergencies. This is an emergency. It has been an emergency since Tuesday.',
    'Do not shake the tin. If it knocks back you have bought the wrong one.',
    'I am not in your garden. I am waiting for the curtains to tell the truth.',
    'The drip-tray showed me the committee. They waved. I waved back with the wet hand.',
    'The cushion knew your name by morning. I did not tell it.',
    'Banned from the baths is not the same as banned from jars.',
    'If anyone asks, I was at the club. If the club asks, I was behind the chippy.',
    'These coins are damp. That is between me, the Queen, and the bench.',
    'I have nine teeth on me and the rest in a tin. I like to travel light, even at dinner.',
    'Don\'t mind the smell. TCP first, then whatever the pocket has decided.',
    'It is not a cult if there is a pie. It is a parish. The pie is the parish.',
  ],
  uncommon: [
    'The night bus does not take my sort. I sit on it anyway. The pie pays the fare.',
    'I brought a candle and a jar. The jar is not for you.',
    'There is a hymn for this. We do not sing the last verse. The last verse knows your address.',
    'I counted the coats. One of them is still warm and its owner is in the deaths column.',
    'Keep your voice down. The walls are on the committee, and they are damp.',
    'I have a key. It is not for here. The lock it fits was bricked up, and it still turns.',
    'The wireless said fog. It meant the cellar.',
    'Don\'t shake the tin. The tin is a person who has not been introduced.',
    'I have seen the minutes. They mention the hook, and they mention you.',
    'Close the curtains. I can wait. The vest is warm enough.',
  ],
  rare: [
    'They took the collar. They did not take the key, and they did not go down.',
    'It is not a surgery. It is a pantry with a lock and a few old patients.',
    'We do not open the bottom of the tin. The bottom opens us.',
    'I lit them in order. You are third. The diocese is fourth and does not know.',
    'If the plate comes back heavier, do not count it. Smile, and wash your hands.',
    'There is a pew that remembers knees. Some of those knees are underground.',
    'I am not clergy. Clergy would have knocked, and then they would have wished they had not.',
    'The font was used in the night. I dusted it. You are welcome.',
    'Don\'t look at the jars after nine. They look back with a professional interest.',
    'We are a respectable concern. The respect is in the cellar, in vinegar.',
  ],
  epic: [
    'The other teeth are in a tin. I come up lighter after midnight.',
    'If it twitches, it is a parish matter. If it does not, bring the hook back anyway.',
    'The dogs will not bark. That is not kindness. That is recognition.',
    'I locked the gate. The gate has opinions, and a damp one.',
    'Hold the lamp lower. You do not want to see what the jar has labelled you.',
    'Count the choir again and then stop. The extra one is dripping on the tenor.',
    'I do not do miracles. I do hooks, keys, and the occasional still-breathing.',
    'The sermon is on the back of the bill. The bill is overdue. So is the body.',
    'If I stand very still I am furniture. Furniture hears who is sick in the scuttle.',
    'There is a verse they left out of the hymn for legal reasons and for the smell.',
  ],
  legendary: [
    'I signed the book. The date is none of your business and none of this century.',
    'You come round the coal-hole. The front door is for the census, and the census knows better.',
    'Do not offer me a tenth finger. I have seen where it goes, and it is still busy.',
    'I was here before the coach. The coach has started to agree, and to smell of TCP.',
    'Walk on the left of me. The right of me is occupied, and it has a hook.',
    'The moor does not take minutes. It takes attendance, and it took me in 1953.',
    'I have buried weather. It did not stay down. It came back vinegar-flavoured.',
    'Say the name once. The second time it answers in your voice, from the back row.',
    'We are on the old road. The old road is under the water. The water has my chair.',
    'The pie is current. The death certificate is current. Please do not confuse them.',
  ],
  mythic: [
    'You counted eleven. I counted the one under the floor, and it counted you.',
    'The sluice and I have an arrangement. You are not in it. The jars are.',
    'I am the hymn you hum and then deny, and I smell of wet earth on purpose.',
    'Bring the plate back. It has started a second collection, mostly teeth.',
    'The pew was empty in the photograph. I am the explanation. You are the caption, in pencil.',
    'Do not light a candle for me. Light one because of me, and then leave the cellar.',
    'I have the receipt for the hall. The hall has the receipt for you. Both are damp.',
    'When the lights go out, go out in order. I have already taken a number and a tooth.',
    'The moor kept a lad. The lad kept a key. The key is the part that still speaks.',
    'You may leave. Leaving is how the followers get your name, and your pie.',
  ],
};


const perk = (id, name, text, fx, kind = 'perk') => ({ id, name, text, fx, kind });

export const LIABILITIES = [
  perk('hymns-bus', 'Hymns on the bus', 'Sings hymns on the last bus with gravy on the chin: +1 Chaos when played.', { chaos: 1 }, 'liability'),
  perk('lost-keys', 'Loses the keys', 'Loses the cellar key in a warm pork pie before every rite: −1 hand variance.', { variance: -1 }, 'liability'),
  perk('wet-shoes', 'Wet shoes', 'Will not stop apologising for shoes that have been in the canal: −1 Menace in the hand.', { menace: -1 }, 'liability'),
  perk('wrong-verse', 'Wrong verse', 'Joins the hymn one verse late, and on the verse with the tooth: −1 Devotion when played.', { devotion: -1 }, 'liability'),
  perk('tells-barman', 'Tells the barman', 'Explains the rite to the barman, including the jars: +1 Chaos when played.', { chaos: 1 }, 'liability'),
  perk('short-change', 'Short change', 'Short-changes the plate and pays the rest in drip-tray: −1 Charm in the hand.', { charm: -1 }, 'liability'),
  perk('coughs-omen', 'Coughs the omen', 'Coughs during the only quiet bit, and something in the jar coughs back: −1 Occult when played.', { occult: -1 }, 'liability'),
  perk('early-bus', 'Watches the clock', 'Keeps checking the pocket pie is still an emergency: −1 hand variance.', { variance: -1 }, 'liability'),
  perk('biscuits', 'Minds the tin', 'Minds the unmarked tin more than the rite: −1 Devotion in the hand.', { devotion: -1 }, 'liability'),
  perk('own-name', 'Says their own name', 'Introduces themselves to the dark, and the dark already has the pie: +1 Chaos when played.', { chaos: 1 }, 'liability'),
];

export const PERK_POOLS = {
  common: [
    perk('wet-coins', 'Wet coins', 'Pays in wet, gravy-printed coins and still gets served. +1 Charm in the hand.', { charm: 1 }),
    perk('bin-lorry', 'Bin-lorry sense', 'Knows when the lorry is slowing down for them, and what it has smelt. +1 Menace.', { menace: 1 }),
    perk('second-coat', 'Second coat', 'Has another coat. The lining is damp and not empty. +1 Devotion.', { devotion: 1 }),
    perk('raffle-stare', 'Raffle stare', 'Never blinks while the tickets are drawn. The tickets start to. +1 Occult.', { occult: 1 }),
    perk('bus-times', 'Cancelled buses', 'Knows which absences are in the deaths column early. +1 Occult.', { occult: 1 }),
    perk('extra-bag', 'The bread bag', 'Brought a bag of sweepings. It is heavier on the way out. +1 Charm.', { charm: 1 }),
    perk('torch-liar', 'Honest torch', 'The torch only works over the jars, and only when it matters. +1 Menace.', { menace: 1 }),
    perk('mild', 'The quiet half', 'Disarms a room by ordering the mild and not mentioning the pie. +1 Charm.', { charm: 1 }),
    perk('peg-sorry', 'Sorry, peg', 'Apologises so wetly that doors feel rude staying shut. +1 Devotion.', { devotion: 1 }),
    perk('test-card', 'Test card', 'Hums the test card until the panic sits down and the dog pretends to be a chair. +1 Devotion.', { devotion: 1 }),
    perk('egg-names', 'Labelled tins', 'Labels tins that did not ask, including one that knocks. +1 Occult.', { occult: 1 }),
    perk('one-welly', 'One welly', 'Stands their ground in one welly and a vest. The ground gives. +1 Menace.', { menace: 1 }),
  ],
  uncommon: [
    perk('night-bus', 'Night-bus fare', 'The late service stops. The pie pays. +2 Charm in the hand.', { charm: 2 }),
    perk('spare-key', 'Warm key', 'Carries a key that is warm and should not be. Rooms reconsider. +2 Occult.', { occult: 2 }),
    perk('brass-ear', 'Brass ear', 'Hears the wrong note, and the wet voice under it, before it is played. +2 Occult.', { occult: 2 }),
    perk('saucer', 'Saucer', 'Leaves an offering out. Whatever drinks it does not lap. +2 Devotion.', { devotion: 2 }),
    perk('coat-count', 'Coat count', 'Knows when a sleeve is still warm and its owner is in the deaths column. +2 Menace.', { menace: 2 }),
    perk('unsent', 'Unsent letters', 'Keeps the letters people meant to burn, and the ones the cellar wrote back. +2 Occult.', { occult: 2 }),
    perk('lock-up', 'Lock-up regular', 'Has a story for the constable and a damper one for us. +2 Charm.', { charm: 2 }),
    perk('iron-will', 'Pressed panic', 'Presses a crease into a panic until it lies flat and smells of vinegar. +2 Devotion.', { devotion: 2 }),
    perk('cattle-grid', 'Under the grid', 'Asks the thing under the grid, and is let across. +2 Devotion.', { devotion: 2 }),
    perk('shipping', 'Shipping forecast', 'Treats the weather as a person of rank who has been in the canal. +2 Menace.', { menace: 2 }),
    perk('string', 'Measured string', 'Keeps lengths of string that match people, including the ones underground. +2 Occult.', { occult: 2 }),
    perk('lamp-edge', 'Edge of the lamp', 'Always stands where the light gives up and the smell starts. +2 Menace.', { menace: 2 }),
  ],
  rare: [
    perk('vicar-gap', 'Collar taken', 'Fills a pulpit the diocese will not go back down to. +3 Charm in the hand.', { charm: 3 }),
    perk('tin-memory', 'The tin remembers', 'The tin remembers what the minutes burnt. +3 Occult.', { occult: 3 }),
    perk('warm-pew', 'Warm pew', 'Can tell who knelt here, and whether they were alive when they did. +2 Occult, +1 Devotion.', { occult: 2, devotion: 1 }),
    perk('bell-names', 'Names of bells', 'Knows which bell is gossiping and which one is feeding. +3 Occult.', { occult: 3 }),
    perk('same-coin', 'The same coin', 'The plate returns their coin, damp, ashamed. +3 Devotion.', { devotion: 3 }),
    perk('font-dust', 'Dusts the font', 'Notices what used the water in the night, and does not flinch. +2 Occult, +1 Menace.', { occult: 2, menace: 1 }),
    perk('aisle-early', 'Early in the aisle', 'Gets there before the thing that gets there first. +3 Menace.', { menace: 3 }),
    perk('lesson-new', 'Unread lesson', 'Will only speak words the book has not had in its mouth. +3 Charm.', { charm: 3 }),
    perk('damp-minutes', 'Minutes of damp', 'Takes dictation from the cellar wall, in pencil. +3 Devotion.', { devotion: 3 }),
    perk('organ-no', 'Won\'t tune that one', 'Refuses the instrument that already knows the funeral. +2 Menace, +1 Occult.', { menace: 2, occult: 1 }),
    perk('side-door', 'Side door', 'Knows the door the respectable people brick up and still use. +3 Charm.', { charm: 3 }),
    perk('third-hymn', 'Third hymn', 'Picks the hymn that makes the lights, and the jars, honest. +3 Occult.', { occult: 3 }),
  ],
  epic: [
    perk('role-bite', 'The {role} bites', 'The {role} in them knows the wrong hymn, and which verse smells. +3 Occult, and any role rite scores +2.', { occult: 3, synergy: 2 }),
    perk('gate-opinion', 'Gate opinion', 'A {role} who locks the gate and is locked in, damply, in return. +3 Menace, and any role rite scores +2.', { menace: 3, synergy: 2 }),
    perk('fair-hand', 'Fair hand', 'The {role} writes. The book writes a date of death back. +3 Devotion, and any role rite scores +2.', { devotion: 3, synergy: 2 }),
    perk('phone-box', 'Still on the line', 'A {role} who answered the box and did not hang up. The voice was wet. +3 Charm, and any role rite scores +2.', { charm: 3, synergy: 2 }),
    perk('black-lamp', 'Black in the photo', 'The {role} shows truer in a bad photograph, over the jars. +2 Occult, +2 Menace, and any role rite scores +2.', { occult: 2, menace: 2, synergy: 2 }),
    perk('extra-choir', 'One extra in the choir', 'The {role} counts a dripping voice the others will not name. +4 Occult, and any role rite scores +2.', { occult: 4, synergy: 2 }),
    perk('final-demand', 'Final demand', 'The {role} preaches on the back of the bill and the back of the certificate. +3 Charm, and any role rite scores +2.', { charm: 3, synergy: 2 }),
    perk('wet-prints', 'Already sat down', 'The {role} leaves canal prints that end at their own chair. +3 Devotion, and any role rite scores +2.', { devotion: 3, synergy: 2 }),
  ],
  legendary: {
    major: [
      perk('reservoir-tithe', 'Reservoir tithe', 'While they are among the followers the shed finds +2 Resources in unmarked tins, and every card in the hand counts +1 Occult.', { resources: 2, aura: { occult: 1 } }),
      perk('nine-rings', 'Nine fingers', 'The bells do as they are told. The tenth finger is busy. +4 power, and every card counts +1 Menace.', { power: 4, aura: { menace: 1 } }),
      perk('old-road', 'The old road', 'They still walk the road under the water, smelling of TCP. Research yields +2 Mystery, and every card counts +1 Occult.', { mystery: 2, aura: { occult: 1 } }),
      perk('ash-ledger', 'Ledger of ash', 'What is burned is still filed, including the pie. +3 power, and gathering yields +2 Resources.', { power: 3, resources: 2 }),
      perk('attendance', 'Moor attendance', 'The moor takes the register, including the dead who still sit down. Rituals gain +2 Faith, and every card counts +1 Devotion.', { faith: 2, aura: { devotion: 1 } }),
      perk('standing-water', 'Standing water', 'Puddles hold still for them and show a face. +4 power, and every card counts +1 Charm.', { power: 4, aura: { charm: 1 } }),
    ],
    minor: [
      perk('dry-coat', 'Dry coat', 'Walks out of the reservoir dry. The pockets are not. +2 Devotion.', { devotion: 2 }),
      perk('peat-books', 'Peat in the books', 'Closed books acquire a moor, and sometimes a tooth. +2 Occult.', { occult: 2 }),
      perk('no-sunday-shadow', 'No Sunday shadow', 'The shadow clocks off early and takes the towpath. +2 Menace.', { menace: 2 }),
      perk('already-here', 'Already here', 'Was in the back row before the key turned, smelling of TCP. +2 Charm.', { charm: 2 }),
      perk('marked-page', 'The mark in the page', 'Signs with a mark the paper had before the book was bound. +2 Occult.', { occult: 2 }),
      perk('left-hand-path', 'Keep to my left', 'The other side of them is occupied, and it has the hook. +2 Menace.', { menace: 2 }),
    ],
  },
  mythic: {
    major: [
      perk('second-collection', 'Second collection', 'The plate starts a collection of its own, mostly teeth. +5 power, gathering yields +2 Resources, every card counts +1 Occult.', { power: 5, resources: 2, aura: { occult: 1 } }),
      perk('sluice-kin', 'Sluice kin', 'The water answers to one name, and it keeps their hours. Research yields +2 Mystery, rituals gain +2 Faith, every card counts +1 Menace.', { mystery: 2, faith: 2, aura: { menace: 1 } }),
      perk('empty-pew', 'The empty pew', 'They are the damp explanation for a photograph of nobody. +6 power, and every card counts +1 Devotion.', { power: 6, aura: { devotion: 1 } }),
      perk('twelfth', 'The twelfth', 'Counts the one under the floor as well as the room. +4 power, every card counts +1 Occult and +1 Menace.', { power: 4, aura: { occult: 1, menace: 1 } }),
      perk('receipt', 'Receipt for the hall', 'Holds the damp paper that says the building agrees. +3 power, +2 Resources when gathering, every card counts +1 Charm.', { power: 3, resources: 2, aura: { charm: 1 } }),
      perk('unprinted-verse', 'Unprinted verse', 'Hums the verse that was left out for the smell. Research yields +3 Mystery, every card counts +2 Occult.', { mystery: 3, aura: { occult: 2 } }),
    ],
    minor: [
      perk('lights-in-order', 'Lights in order', 'The dark takes a number, and a tooth, and waits. +3 Menace.', { menace: 3 }),
      perk('leaning-water', 'Leaning water', 'A glass of water takes their side like something that has been fed. +3 Occult.', { occult: 3 }),
      perk('two-doorways', 'Both doorways', 'Stands in the door you came through and the one that is dripping. +3 Charm.', { charm: 3 }),
      perk('other-road', 'The other road home', 'Their shadow clocks off, takes the towpath, and lets itself in. +3 Devotion.', { devotion: 3 }),
      perk('caught-up', 'Catching the photograph', 'Arrives after their own picture, still smelling of earth. +2 power.', { power: 2 }),
      perk('milk-grace', 'Grace as a cough', 'Says grace and the milk turns. The dairy sends no bill. +3 Occult.', { occult: 3 }),
    ],
  },
};

export const HAPPENING_LINES = [
  { id: 'milk', text: 'Every milk bottle on the steps near {place} has been turned upside down and filled with pond water.' },
  { id: 'phone', text: 'The phone box by {place} has been ringing since 3 a.m. and smells of wet wool.' },
  { id: 'eyes', text: 'Forty-seven identical eyes have been chalked under the bridge at {place}.' },
  { id: 'brass', text: 'A brass band was heard rehearsing inside the locked culvert at {place}, though no one owns a tuba.' },
  { id: 'pies', text: 'A row of unsold pies has been left, neatly, along the wall at {place}, each with a bite taken from the same side.' },
  { id: 'clocks', text: 'Every clock in the shop windows near {place} has stopped at seventeen minutes past four, including the ones that were digital.' },
  { id: 'gloves', text: 'Fourteen left-hand gloves have been pegged to the railings at {place}, all of them warm.' },
  { id: 'hymn', text: 'Someone has chalked a hymn number on every other flagstone near {place}. The hymn is not in the book.' },
  { id: 'bus', text: 'A bus has been stopping at {place} all morning. The route number is a hymn, and the driver does not take fares, only names.' },
  { id: 'fog', text: 'A fog the width of a terrace has sat on {place} since dawn. It moves aside for dogs and nobody else.' },
  { id: 'coins', text: 'Wet coins have been stacked on the post-office sill at {place}, in piles of thirteen, and the door will not open inward.' },
  { id: 'wireless', text: 'The wirelesses in the houses off {place} have all tuned themselves to a test card that is humming a name.' },
  { id: 'sheep', text: 'Sheep were seen filing, in silence, twice around the phone box at {place}. The farmer is denying ownership of the quiet ones.' },
  { id: 'sermon', text: 'A sermon has been pasted, page by page, along the ginnel at {place}. It is addressed to the reader by their bus stop.' },
  { id: 'lamp', text: 'The streetlamp at {place} has been burning black since midnight. Moths are avoiding promotion.' },
  { id: 'tea', text: 'Seven mugs of tea have been set out on the wall at {place}. Six have been drunk. The seventh is still steaming and has a spoon.' },
  { id: 'keys', text: 'A bunch of keys hangs from the letterbox at {place}, labelled with a street the map mislaid in 1966.' },
  { id: 'rain', text: 'It is raining only on the north pavement of {place}. The south pavement is bone dry and slightly ashamed.' },
];

// Four halls that were already here. Real people, real pavements, no abstract "the Voice".
export const RIVAL_CULTS = [
  {
    id: 'ai-wardens',
    name: 'The Night-Shift Wardens',
    leaderName: 'Enoch "Meat-Hook" Bottomley',
    leaderTier: 'epic',
    leaderRole: 'Enforcer',
    hq: 'halifax-calderdale',
    town: 'Halifax',
    color: '#c4493a',
    sigil: 1,
    personality: 'menace',
    doctrine: 'secrecy',
    weights: { devotion: 0.12, charm: 0.08, menace: 0.62, occult: 0.18 },
    hostility: 62,
    notoriety: 7,
    resources: 9,
    faith: 8,
    mystery: 6,
    recruitment: 5,
    chaos: 9,
    bio: 'Halifax mill-yard. They take a ginnel the way other halls take a biscuit, and they do not knock. The knock is for people who still think a door is a decision.',
    notices: [
      'A notice in pencil on the bin shed: the Night-Shift Wardens have counted your windows, and are not impressed.',
      'Someone has left a meat hook on the end wall. It is clean. That is the worrying part.',
      'The night bus has been told your stop belongs to the Wardens between midnight and the first bird.',
    ],
  },
  {
    id: 'ai-cellar',
    name: 'The Cellar Pew',
    leaderName: 'Agnes "Choir-Robe" Fell',
    leaderTier: 'mythic',
    leaderRole: 'Oracle',
    hq: 'hebden-bridge-calderdale',
    town: 'Hebden Bridge',
    color: '#7a4e8a',
    sigil: 4,
    personality: 'occult',
    doctrine: 'knowledge',
    weights: { devotion: 0.34, charm: 0.08, menace: 0.12, occult: 0.46 },
    hostility: 40,
    notoriety: 9,
    resources: 6,
    faith: 14,
    mystery: 16,
    recruitment: 4,
    chaos: 5,
    bio: 'Hebden, under the floor. They keep the minute-book in a jar and the lamps where a hymn expects a cellar. Devotion, in their hands, is a damp thing.',
    notices: [
      'A hymn number has been chalked on your coal-house. It is not in the book. The coal is colder.',
      'The Cellar Pew left a choir robe on a chair you do not own. The hem is wet and the neck is warm.',
      'Every hymn board in the dale has been turned to the same number. The pews deny it, which is how you know.',
    ],
  },
  {
    id: 'ai-soft',
    name: 'The Soft Knock',
    leaderName: 'Lillian "Last-Orders" Tetley',
    leaderTier: 'uncommon',
    leaderRole: 'Envoy',
    hq: 'huddersfield-kirklees',
    town: 'Huddersfield',
    color: '#d3a254',
    sigil: 6,
    personality: 'charm',
    doctrine: 'unity',
    weights: { devotion: 0.16, charm: 0.58, menace: 0.08, occult: 0.18 },
    hostility: 28,
    notoriety: 5,
    resources: 12,
    faith: 9,
    mystery: 7,
    recruitment: 13,
    chaos: 3,
    bio: 'Huddersfield, and the committee that arrives with biscuits. They leave with your treasurer, your spare bed, and a receipt. The biscuits were so the neighbours would watch.',
    notices: [
      'A card in a nice hand is in the newsagent\'s window, offering your waverers a warmer room and a better biscuit.',
      'The Soft Knock wiped their feet on your step. They also wiped a name off the milk-book.',
      'Lillian sent a tin of sweets for the passage. Two sweets are missing, and so is a coat.',
    ],
  },
  {
    id: 'ai-sluice',
    name: 'The Sluice Committee',
    leaderName: 'Archie "The Dredger" Lumb',
    leaderTier: 'epic',
    leaderRole: 'Artisan',
    hq: 'elland-calderdale',
    town: 'Elland',
    color: '#2f7d72',
    sigil: 3,
    personality: 'scavenge',
    doctrine: 'craft',
    weights: { devotion: 0.18, charm: 0.18, menace: 0.32, occult: 0.32 },
    hostility: 44,
    notoriety: 6,
    resources: 16,
    faith: 7,
    mystery: 9,
    recruitment: 6,
    chaos: 4,
    bio: 'Elland, the cut, and a hook that has opinions. If a street goes odd they are already on the towpath. Whatever was interesting is in the sack, and the sack is damp.',
    notices: [
      'A wet glove is on your mat, fingers pointing at the canal. The Sluice Committee do not write when a glove will do.',
      'They were first to the odd street and left you the dull half: a pie with the wrong bite, and your Resources lighter.',
      'Something from the cut is on the yard wall, still dripping, labelled found, ongoing, yours if you are quick.',
    ],
  },
];

export const EVENTS = [
  { title: 'A letter with no stamp', body: 'An envelope with no stamp is on the mat, sealed in green wax and addressed in your leader\'s handwriting.', choices: [{ label: 'Open it in the back room', fx: { mystery: 3, chaos: 2 }, result: 'Inside is a map of the tops with one field inked black, and a bus ticket from a route that stopped in 1969.' }, { label: 'Put it on the fire', fx: { doubt: -2, mystery: -1 }, result: 'The smoke smells of wet wool. Everyone feels safer, and slightly robbed.' }] },
  { title: 'The sexton\'s nephew', body: 'A young man with his uncle\'s eyebrows offers a crate of parish ledgers from a cellar that floods on purpose.', choices: [{ label: 'Pay him and take the crate', fx: { resources: -2, mystery: 4 }, result: 'The pages are foxed. One entry is in a hand you use when you are tired.' }, { label: 'Send him off with a biscuit', fx: { doubt: 1 }, result: 'He shrugs, which is worse. The biscuit comes back on the step, uneaten.' }] },
  { title: 'A row about one line', body: 'Two of the followers are having a polite war over a single line in the minute-book. The line was not there yesterday.', choices: [{ label: 'Side with the elder', fx: { faith: 2, doubt: 2 }, result: 'Order holds. The younger one goes quiet in a way that will cost you later, politely.' }, { label: 'Let them have it out', fx: { mystery: 2, chaos: 3, doubt: -1 }, result: 'Voices are raised. Something new is understood. The biscuits suffer.' }] },
  { title: 'A woman with rubbings', body: 'A woman with a rucksack of brass rubbings asks, very mildly, where the old stones have got to.', choices: [{ label: 'Bring her in for tea', fx: { resources: -1, mystery: 1 }, recruit: 'uncommon', result: 'She stays the night, then the week, then she is on the rota.' }, { label: 'Point her at the moor', fx: { chaos: -1 }, result: 'She leaves a rubbing on the gate. It is of a door you have not got.' }] },
  { title: 'A tin of sovereigns', body: 'An old member\'s will leaves the hall a biscuit tin. Under the bourbons: sovereigns, and a note that says "for the roof, not the other thing".', choices: [{ label: 'Put it towards the roof', fx: { resources: 5 }, result: 'A builder is spoken to. He does not ask what the other thing was.' }, { label: 'Give it away with no name on it', fx: { faith: 3, doubt: -2 }, result: 'Word goes round of a kindness with no signature. The hall feels watched, kindly.' }] },
  { title: 'A quiet resignation', body: 'A long-serving soul says the work has started asking for weeknights as well.', choices: [{ label: 'Ask them to stay through winter', fx: { faith: -1, doubt: -1 }, result: 'They stay. They do not take their coat off.' }, { label: 'Let them go with the good biscuits', fx: { doubt: 2, chaos: -2 }, result: 'The back room is quieter. Someone has done the washing up without being asked, which is suspicious and welcome.' }] },
  { title: 'Rain in the archive', body: 'Rain has come through the archive roof and turned a month of notes into a single grey page.', choices: [{ label: 'Mend the roof before the kettle', fx: { resources: -3, chaos: -1 }, result: 'Slates, lead, and a dry shelf. The grey page, once dry, is blank on purpose.' }, { label: 'Copy what you can remember', fx: { mystery: -2, faith: 1 }, result: 'What you remember is not quite what you wrote. The elders call this a method.' }] },
  { title: 'A light on Midgley', body: 'Three of the followers saw a slow green light crossing Midgley Moor at midnight. It stopped when they stopped.', choices: [{ label: 'Sit up and watch', fx: { faith: 2, mystery: 2, chaos: 1 }, result: 'Nothing comes down. Nobody sleeps, and nobody pretends they might have.' }, { label: 'Call it marsh gas', fx: { doubt: 3, chaos: -2 }, result: 'Very sensible. The light, if asked, would say the same about you.' }] },
  { title: 'The bin lorry, again', body: 'The bin lorry has been past four times. It is not bin day. The driver salutes the hall.', choices: [{ label: 'Salute back', fx: { chaos: 2, faith: 1 }, result: 'The lorry does not return. A perfectly clean bin is left, which you did not put out.' }, { label: 'Keep the curtains shut', fx: { doubt: 1, mystery: 1 }, result: 'It idles for nine minutes and leaves. The nine minutes go in the book.' }] },
  { title: 'Wrong change', body: 'The treasurer\'s tin is full of wet coins from a town you have not recruited in.', choices: [{ label: 'Spend them quickly', fx: { resources: 3, chaos: 2 }, result: 'The shop takes them. The shopkeeper does not touch them with his fingers.' }, { label: 'Bag them and wait', fx: { mystery: 2, doubt: -1 }, result: 'By morning they are dry, and they are not the same reign.' }] },
  { title: 'A practice that is not yours', body: 'Brass music is coming from the cellar. You do not own a tuba. You do own a cellar.', choices: [{ label: 'Go down with the good lamp', fx: { mystery: 3, faith: 1, chaos: 1 }, result: 'The cellar is empty, warm, and smells of valve oil. A chair has been turned to face the stairs.' }, { label: 'Turn the wireless up', fx: { doubt: 2, chaos: -1 }, result: 'The wireless plays along, which nobody ordered it to do.' }] },
  { title: 'The spare seat', body: 'Someone has set an extra chair at the meeting and poured it a tea. The tea is going cold in a polite way.', choices: [{ label: 'Leave the chair', fx: { faith: 2, mystery: 1 }, result: 'At the end of the night the tea has been drunk and the biscuit left, which is the wrong way round.' }, { label: 'Put the chair back', fx: { doubt: -1, chaos: 1 }, result: 'The chair will not quite fit where it came from. You leave it in the passage like a guest.' }] },
];
