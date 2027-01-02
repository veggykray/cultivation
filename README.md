# Cultivation

A deadpan 1970s West Yorkshire folk-horror game, played on a hand-drawn map of Calderdale, Huddersfield and Bradford. You keep a hall, notice when a street has gone odd, take in shifty locals on 1970s Polaroid plates, run one errand a day, and contest other halls for the ones worth keeping.

**Status:** Solo start, named leaders, and conversational recruitment (rules `rules-0.7-solo-start`). The contest scorer is a stand-in until the proper card rules are copied up. Daughter halls come in Part 2.

## Layout
| Path | What it is |
|---|---|
| `index.html` | App shell and styles |
| `js/theme.js` | Daylight paper, and UV Dark: the same stained slips under a forensic blacklight |
| `js/config.js` | **All balance numbers** (tiers, stat budgets and caps, cooldown, dice, hand size, happenings) |
| `js/engine.js` | Pure, deterministic rules: RNG, rarity, dice, member generation, perks, daily errands, happenings, pavement recruitment odds, `DemoResolver`, transfers, WGS84→BNG |
| `js/flavour.js` | Names, quirks, pasts, quotes, perks, liabilities, and the odd things that happen to streets |
| `js/portraits.js` | Pluggable portrait provider. Local manifest by default; remote library + on-demand generation is a config hook |
| `js/game.js` | Rules that touch shared state: pavement encounters, daily errands, ageing, contests, transfers |
| `js/memdb.js` | In-memory store with the same API, used by tests and the offline demo |
| `js/map.js` | Canvas parish survey drawn from open data (no tile server) |
| `js/cartography.js` | Close-zoom ink symbols, ambient landmarks, and survey classification |
| `js/art.js` | Occult cult emblems, hall badges, and tier marks |
| `js/admin.js` | Keeper's book: site review, coverage, landmark import, test rivals |
| `js/parish.js` | Follower Parish Tricks and the old 3×3 rules kept for saves and the book |
| `js/parish-ui.js` | Compatibility names that open Nomination Whist |
| `js/whist.js` | Yorkshire Nomination Whist: unique Polaroids, suits, trump careers, bidding, and tricks |
| `js/whist-ui.js` | Nomination Whist table kept for older tests and the drawer |
| `js/altar.js` | Siege the Altar: 4×4 stat-pressure engine, 20 special-move Polaroids, and the rival AI |
| `js/altar-ui.js` | Siege the Altar table on the dirty green pub pool cloth |
| `js/altar-dice.js` | Three.js bevelled pub dice on the green baize, with the winner choosing who goes first |
| `js/vendor/three.module.min.js` | Vendored Three.js r170, loaded locally with no CDN |
| `js/music.js` | Looping hall music, whist-table track, mute toggle, volume, and crossfade |
| `js/sfx.js` | Rubber-stamp thud for a successful recruitment, gated by the Settings sound-effects switch |
| `js/prefs.js` | Sound-effects mute, moving Polaroids, and whether this host can open the shared valley |
| `assets/icons/` | App icons, plus the five woodcut stat marks: devotion, charm, menace, occult, and cash |
| `js/dispatch.js` | Map notice helpers: happening dispatches, cycling, and jump-to-place |
| `js/vehicles.js` | Hard Cash formatting, save migration, 60% resale, the sixteen home-yard motors, and eighteen garage motors |
| `js/garages.js` | Nine discoverable town garages, save migration, and the motors each forecourt keeps |
| `js/weapons.js` | The six boot weapons, Menace and Occult bonuses, 60% resale, and police-heat risk |
| `js/properties.js` | Eight buyable West Yorkshire bases, follower caps, HQ perks, and 60% resale |
| `js/travel.js` | Map walking, travel badges, and pace by the best ride in The Yard |
| `js/leaders.js` | The twelve named Cult Leaders, portraits, and mugshot custody refs |
| `assets/vehicles/` | Polaroid plates of the yard motors |
| `assets/weapons/` | Polaroid plates of the six yard weapons |
| `assets/properties/` | Polaroid plates of the eight cult bases |
| `assets/leaders/` | Twelve 480×640 leader portraits: eight Polaroids and four police mugshots |
| `assets/audio/` | `main-theme.mp3` for the hall and whist setup; `parish-minigame.mp3` (“The Back-Game”) once a Nomination Whist round is on the table; `dice-roll.mp3` for the Siege the Altar opening dice |
| `js/halls.js` | Living-follower count, hall identity, and the 12 → 20 → 35 → 50 capacity ladder |
| `js/orders.js` | Departments, career ranks, promotions, and office appointments |
| `js/faiths.js` | Thirty playable faiths, with fictional paths and bounded effects |
| `js/landmarks.js` | Parish Spot, Stronghold, and Seat of Power tiers for all 200 real spots |
| `js/campaign.js` | Campaign chapters, Lister Mill expulsion, and The Black Loom as the Bradford boss cult |
| `js/opening.js` | Opening scene for a new campaign: seven taped plates, typed captions, skip and replay |
| `js/hints-data.js` | Hint copy for first visits and stuck nudges |
| `js/hints.js` | Hint overlay, seen list, Settings toggle, and rate-limited nudges |
| `js/heat.js` | Bobby and Parish Councillor Heat, inspections, and the four 1970s Polaroid clips |
| `js/tombola.js` | Pub Tombola map events, cloakroom tickets, ticket prices, and prize slips |
| `assets/animated/` | Silent looping Polaroid clips, including hall spirits at `assets/animated/<id>.mp4` |
| `js/hidden.js` | Ten real pre-1940 hidden spots, kept off the sheet until Parish Survey reaches Master of the Map |
| `js/fog.js` | Fog of war: a small clear home patch, walking and scouting to lift the mist, and save migration |
| `data/hidden-spots.json` | Verified hidden churches, halls, moorland landmarks and reservoirs |
| `js/towns.js` | Ten town zones, including Holmfirth, Kirkburton & Denby Dale, Mirfield & Dewsbury, and Bradford as the boss town |
| `js/turf-art.js` | Creepy 1970s Polaroids of real West Yorkshire landmarks, resolved by spot, town, then zone |
| `data/turf-polaroids.json` | Landmark Polaroid manifest: files, captions, spot IDs, keywords, and the ten town zones |
| `assets/turf/` | 214 960×540 Polaroid plates of real Calderdale, Kirklees, and Bradford landmarks |
| `data/portraits.json` | 264-plate manifest (`id`, `tier`, `path`, `gender`, `vibe`, `setting`, `props`) |
| `assets/portraits/` | The plates, `assets/portraits/<tier>/<tier>-NNN.webp` |
| `assets/backdrops/` | Yorkshire scene plates used as screen backdrops and banners |
| `assets/textures/` | Filthy newsprint, kraft desk, and card stock; UV Dark swaps in blacklight plates where the old stains fluoresce |
| `data/geo.json` | Built region data (boundaries, settlements, verified building and POI anchors, waterways, roads, railways, NHLE records) |
| `data/real-buildings.json` | 150 verified pre-1940 churches, mills, town halls, graveyards and Masonic halls |
| `data/real-pois.json` | 50 verified historic woods, castles and towers, and manors |
| `tools/build.py`, `tools/region_config.json` | Reproducible geodata build |
| `tests/run.mjs` | Automated tests (`node tests/run.mjs`) |

## Portraits
The hall draws plates from `data/portraits.json` (67 common, 56 uncommon, 50 rare, 38 epic, 32 legendary, 21 mythic). Each plate carries a gender tag (`m`, `f`, or `any` when the face is genuinely hidden), and the generated name and title follow that tag. A new face is not reused while a spare plate of that tier and gender remains: living and fallen followers, rival halls, open encounters, and recently seen prospects all count as taken. Only a genuinely exhausted pool falls back, and then to the least recently used plate. Old saves that still carry a numeric `portrait` seed are mapped onto a plate of the right tier, so nothing arrives faceless.

To grow past the drawer, set `CONFIG.portraitProvider` using `PORTRAIT_PROVIDER_HOOK` in `js/portraits.js`:

```js
portraitProvider: {
  id: 'remote',
  remote: {
    libraryUrl: 'https://your.host/v1/portraits',   // GET ?tier=&exclude= → { portraits: [{ id, tier, url }] }
    generateUrl: 'https://your.host/v1/portraits/generate', // POST { tier, seed, exclude } → { id, tier, url }
    headers: {}, // supply at runtime; do not commit secrets
  },
}
```

A failed call falls back to the local plates. The cards, the reveal, and the contest strip only ever ask for an image path.

## Stats
Devotion, Charm, Menace, Occult. Each tier rolls a total inside a budget and respects a per-stat cap: Common 10–14 (max 5), Uncommon 14–18 (max 6), Rare 18–22 (max 8), Epic 23–27 (max 10), Legendary 28–33 (max 12), Mythic 34–40 (max 15). Rare and above lean hard into one or two stats. Records saved with `loyalty` / `charisma` / `strength` / `cunning` still read.

## Happenings
Every six hours a few map anchors misbehave. The pick is a pure function of the anchor ids and the clock. Going to look while a happening is up can raise the rarity floor (Rare, Epic, Legendary, or rarely Mythic) or leave a strange bonus in Cash.

## Halls, followers, faiths and towns
A new cult starts zoomed in on its home patch. Only a handful of nearby places are clear; the rest of the sheet sits under fog until the party walks or scouts. A new cult starts with no owned base, meeting on the pavement or in a borrowed back room, and may hold 6 living followers. The Yard has a **Bases** shelf with eight West Yorkshire properties, from a £65 damp allotment shed (cap 10) up to a £14,500 decaying West Riding Manor (cap 85). Buying a base spends Hard Cash, makes it the headquarters, and raises capacity to the best owned property. Any owned base can be sold back for 60%. Selling never turns followers out: if the hall is then over its cap, nobody new comes in until there is room. The back room adds 2 active spaces per level, and Reserve quarters adds 2 reserve spaces per level. Existing saves keep every follower they already have, and keep their old hall ceiling as a floor.

Followers keep their occupation, stats, rarity, plate and backstory. They can be assigned to a department, earn career XP, and be promoted. Each staffed department pays a daily output on the shared calendar day: Treasury brings Cash, Watch lowers raid risk, Outreach adds approaches, Care restores allegiance, Archive and Survey leave odd-spot hints, Listening hears the valley, and Ministry keeps its rites and the path to a Priest. Ordaining the first Priest opens the First Convocation, where the hall may adopt one of thirty fictional faiths or remain Independent. Each faith has a signature action, kept once a shared day. New halls start as **Unaligned — no ordained priest yet**.

The 200 real spots are Parish Spots, Strongholds, or Seats of Power. Ten further real pre-1940 places stay off the map, the nearby list, town counts and rival claims until a follower in Parish Survey reaches Master of the Map. Once marked, they appear like other spots, with stranger company and a heavier haul, still under the earned-Mythic and vehicle-access rules. Seats of Power use a double-ringed crowned mark on the map. At founding you choose a starting town: Halifax, Huddersfield, Hebden Bridge & Heptonstall, Todmorden, Brighouse & Rastrick, Sowerby Bridge & Elland, Holmfirth & the Holme Valley, Kirkburton & Denby Dale, or Mirfield & Dewsbury. Other towns stay sealed until milestones open them. Bradford is the last chapter and the campaign boss town, marked with a brass-red BOSS stamp on the sheet. A town is held when you control most of its spots and its Seat of Power. Held mill towns bring Cash; held moorland towns bring Occult. Rivals push harder as you grow and can take a town back. Existing saves keep their home town, and any town where they already hold a spot.

The Menu opens on launch: Vs AI, Multiplayer, and Campaign. Campaign opens on a stained Notice of Expulsion from The Black Loom at Lister's Mill, then ten chapters east from the Calder Valley to Bradford. A campaign hall starts with one cellar spirit and one loyal follower. Returning halls get a one-tap Continue. Settings holds Daylight / UV Dark, the wireless, sound effects, moving Polaroids, and the save book. **Test Room** on the Menu and Settings pages opens a practice table for Siege the Altar. `?fresh=1` still wipes the save and starts founding at once.

A development fixture, **Prepare a test Priest**, is on the Settings and Admin screens so the First Convocation can be tried at once.

## Parish Board tricks
Practice matches stay safe: no followers, contests, or the tin are touched. Parish Tricks sit on individual followers, each with a dry local reason. Common followers never carry a trick. Uncommon plates have about a 35% chance, Rare 65%, Epic 85%, and Legendary or Mythic always carry one. The trick itself is drawn from the follower's seed, so existing saves migrate cleanly. A trick is used once a match, and only while that follower is in the hand or on the board. Cards that carry a trick show a blood-splat mark; hover or tap it to read the move and, on your turn, arm it.

## Founding and a solo start
A new cult begins with a chosen leader and nobody else. At founding you pick one of twelve named leaders. Each leader has a play style: mugshot heavies recruit by Menace and start with Notoriety, chapel preachers recruit cheaply and keep allegiance high, moorland occultists find odd spots and reach Mythics at Rank 2 rather than Rank 3, and the rest keep their own books, markets, or night watches. You then roll Devotion, Charm, Menace, Occult and Starting Cash one at a time. You get exactly one reroll, usable on any single rolled stat, including cash. Starting cash is a 1970s kitty between £30 and £180. You then choose a West Yorkshire cult symbol and separate background and foreground colours, including black and white. The Hall badge can be edited later. Existing saves that only stored a single colour still show a high-contrast badge. Existing saves keep every follower they already have.

## Pavement recruitment
Going to look at a ready unclaimed spot opens a short conversation. The prospect speaks first. A small physical tell sits under what they said: hands, eyes, what they are carrying, how they stand. You answer with a line tied to Devotion, Charm, Menace or Occult, or you slip them Hard Cash when the tin can stand it (£15–£40, depending on the prospect). The chance of them joining is worked out under the hood from the speaker's stats, any cash offered, and how well the line matches the gap that tell is pointing at. The dialogue choices never show a percentage. A near miss leaves them wavering for one more beat. Failure or walking away puts the spot on a five-hour cooldown. When they join, a RECRUITED stamp slams onto their Polaroid, with a rubber-stamp thud unless sound effects are switched off. The leader can recruit alone; a follower may speak instead once someone has joined. Any living follower can be renamed from their card, and the new name is kept in the save.

## Running
- **Hosted:** the live build is a claude.ai artifact using its shared `db` and `user` capabilities.
- **Locally:** `python3 -m http.server` in this folder, then open `http://localhost:8000`. Without claude.ai the app falls back to a labelled single-device demo.
- **Fresh game:** open the page with `?fresh=1`. Saved Cultivation state is wiped, the query is stripped from the address, and the founding screen starts again.
- **Tests:** `node tests/run.mjs` (Node 22+).
- **itch.io:** `node tools/build-itch.mjs` writes `dist-itch/cultivation-itch.zip` with `index.html` at the zip root. Paths stay relative. The service worker registers only on `veggykray.github.io` and never inside an iframe, so the itch embed and local copies still boot. Saves stay in `localStorage`. The zip leaves out `tests/`, `tools/`, `.git`, and docs. itch.io HTML5 pages allow 1,000 files, 500 MB extracted, and 200 MB per file. The 307 moving Polaroid clips are packed into a few `assets/animated-pack/pack-N.bin` files plus `index.json`, so the upload stays under the file cap; the game reads each clip with a Range request and falls back to the still while a clip loads. GitHub Pages keeps the plain `assets/animated/*.mp4` files. The script prints zip size and file count.
- **Rebuild data:** `pip install pyproj shapely`, then `python3 tools/build.py`. It expects ONS `lad.json` (github.com/martinjc/UK-GeoJSON) and the npm package `uk-address-lookup@0.1.0`; fix the paths at the top of the script. To refresh the verified map spots, run `python3 tools/place_real_buildings.py`. To rebuild the south and east cartography from OSM map tiles, run `python3 tools/expand_south_east.py /path/to/osm-tiles`. To rebuild the Bradford sheet, run `python3 tools/expand_bradford.py /path/to/osm-tiles /path/to/lad.json`.

## Data and licences
- ONS Local Authority Districts (Dec 2013, generalised), OGL v3. Contains National Statistics data © Crown copyright and database right 2013.
- OS Open Names (Apr 2026) road features via `uk-address-lookup`, OGL v3. Contains OS data © Crown copyright and database right 2026.
- Historic England NHLE entries 1273056, 1133928, 1277385, 1420396, OGL. © Historic England 2026.
- Verified pre-1940 landmark names, dates and notes compiled from Historic England listings.
- OpenStreetMap waterways and roads used as a light background on the parish sheet, © OpenStreetMap contributors, ODbL.
- Imported OpenStreetMap data (via the admin importer) is © OpenStreetMap contributors, ODbL.
- Do not import West Yorkshire HER data without written WYAAS permission.
- Plates in `assets/portraits/` are original generated images made for this game, in a 1970s Polaroid style, and are keyed by `data/portraits.json`.

## On a phone
Open the page over https (or add it to the home screen). The whole game is played on the West Yorkshire map. The party starts on foot at the hall, then walks or rides to a tapped spot along a dashed ink line. The crosshair finds the party again. Asset URLs are relative, so the same build works at `/` and at `https://veggykray.github.io/cultivation/`.

## Siege the Altar
On the Hall and Rivals tabs, **Play Siege the Altar** opens a practice 4×4 Polaroid match on the pub pool cloth. Each side holds all 10 shuffled cultist special-move cards from turn 1 and plays eight turns. The centre 2×2 is the altar: Devotion, Charm, Menace, and Occult. Matching 4×1 oak score trays beside the board show who holds each centre square. A card feeds its own centre, every orthogonally touching centre, and a corner feeds that quadrant. After 16 cards, whoever holds more centre squares wins; total pressure breaks a tie. Practice matches take nothing.

## The Parish Board
On the Rivals tab, **Play Parish Board** opens a practice 3×3 Polaroid match against any AI hall. Your real followers fill the hand (stand-ins pad a short roster). Starting followers lean on different edges: Devotion, Charm, Menace, Occult, or a diagonal pair. Top is Devotion, right Charm, bottom Menace, left Occult. One square is a Weird Spot with +2 to one edge. Two or more flips from a single laying start a Conversion Chain. Practice matches take nothing and ignore contest cooldowns. On a wide screen the table sits as your hand, the board, and the rival hand; on a phone the rival sits above the board and your Polaroids sit below. Hover a hand card to select it, then hover an empty square to place.

## Other halls
Four rival cults share the valley. They hold spots, recruit, race you to landmarks, and now and then challenge a spot or a wavering follower. Each rival starts with one spot and claims new ground slowly, and early on they stay close to the number of spots you hold. Time away is caught up in a short digest and then capped: they cannot wipe out your followers while you are away. Contest a coloured ring to take the spot, nick Cash, or recruit one of their followers. The Yard holds sixteen dodgy 1970s rides from the home yard, priced from a £14 Raleigh Twenty up to a £2,400 Bedford VAL Coach, plus eighteen more motors that stay hidden until the party reaches one of nine town garages, a Gear shelf with six boot weapons from a £6 weighted snooker cue up to a £135 farmer's shotgun, and a Bases shelf with eight properties from a £65 allotment shed up to a £14,500 West Riding Manor. Seats limit who can go on a gathering trip or a raid. Boot space limits the Cash a gathering trip brings home. A faster motor helps you slip away when the nick or a rival turn up. Any owned motor, weapon, or base can be sold back for 60% of its price. A moorland yurt adds Occult +1, a disused Methodist chapel adds Devotion +2, a Pennine farmhouse cools daily Notoriety, and the manor adds Devotion +2 and Occult +2. Owned gear raises the hall's effective Menace, the billhook also raises Occult, and flashing heavier pieces draws police heat. Devotion, Charm, Menace and Occult all count, and so do perks and liabilities. Tap a rival-held spot to see that hall's Polaroid card, then tap the card for the scout notes.

## Known limits
- The party walks the parish map. There is no real-world GPS gate.
- There is no separate game server: rules run on each player's device against the shared store, so it suits people you trust.
- Coverage: 225 settlements and 200 verified historic anchors (150 pre-1940 buildings plus 50 woods, castles and manors), including the Holme Valley, Denby Dale, the Heavy Woollen towns south and east of Huddersfield, and Bradford east of the Calder. Ten further real pre-1940 places stay hidden until Parish Survey reaches Master of the Map. 18 audit names are unplaced (see the keeper's book). Spawn points are real churches, mills, town halls, graveyards, Masonic halls, woods, castles and towers, and historic manors, not procedural road points.
