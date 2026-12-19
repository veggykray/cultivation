# Cultivation

A deadpan 1970s West Yorkshire folk-horror game, played on the pavements of Calderdale and Huddersfield. You keep a hall, notice when a street has gone odd, take in shifty locals on 1970s Polaroid plates, run one errand a day, and contest other halls for the ones worth keeping.

**Status:** a vertical slice (rules `rules-0.2-polaroids`). The contest scorer is a stand-in until the proper card rules are copied up.

## Layout
| Path | What it is |
|---|---|
| `index.html` | App shell and styles |
| `js/config.js` | **All balance numbers** (tiers, stat budgets and caps, cooldown, dice, hand size, happenings) |
| `js/engine.js` | Pure, deterministic rules: RNG, rarity, dice, member generation, perks, daily errands, happenings, `DemoResolver`, transfers, WGS84→BNG |
| `js/flavour.js` | Names, quirks, pasts, quotes, perks, liabilities, and the odd things that happen to streets |
| `js/portraits.js` | Pluggable portrait provider. Local manifest by default; remote library + on-demand generation is a config hook |
| `js/game.js` | Rules that touch shared state: claims, daily errands, ageing, contests, transfers |
| `js/memdb.js` | In-memory store with the same API, used by tests and the offline demo |
| `js/map.js` | Canvas map drawn from open data (no tile server) |
| `js/art.js` | Sigils and tier marks |
| `js/admin.js` | Keeper's book: site review, coverage, landmark import, test rivals |
| `data/portraits.json` | 240-plate manifest (`id`, `tier`, `path`, `gender`, `vibe`, `setting`, `props`) |
| `assets/portraits/` | The plates, `assets/portraits/<tier>/<tier>-NNN.webp` |
| `data/geo.json` | Built region data (boundaries, settlements, road points, anchors, NHLE records) |
| `tools/build.py`, `tools/region_config.json` | Reproducible geodata build |
| `tests/run.mjs` | Automated tests (`node tests/run.mjs`) |

## Portraits
The hall draws plates from `data/portraits.json` (60 common, 50 uncommon, 45 rare, 35 epic, 30 legendary, 20 mythic). Each plate carries a gender tag (`m`, `f`, or `any` when the face is genuinely hidden), and the generated name and title follow that tag. A cult does not reuse a plate of that tier while a spare one exists. Old saves that still carry a numeric `portrait` seed are mapped onto a plate of the right tier, so nothing arrives faceless.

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
Every six hours a few map anchors misbehave. The pick is a pure function of the anchor ids and the clock. Going to look while a happening is up can raise the rarity floor (Rare, Epic, Legendary, or rarely Mythic) or leave a strange bonus in the tin.

## Running
- **Hosted:** the live build is a claude.ai artifact using its shared `db` and `user` capabilities.
- **Locally:** `python3 -m http.server` in this folder, then open `http://localhost:8000`. Without claude.ai the app falls back to a labelled single-device demo.
- **Tests:** `node tests/run.mjs` (Node 22+).
- **Rebuild data:** `pip install pyproj shapely`, then `python3 tools/build.py`. It expects ONS `lad.json` (github.com/martinjc/UK-GeoJSON) and the npm package `uk-address-lookup@0.1.0`; fix the paths at the top of the script.

## Data and licences
- ONS Local Authority Districts (Dec 2013, generalised), OGL v3. Contains National Statistics data © Crown copyright and database right 2013.
- OS Open Names (Apr 2026) road features via `uk-address-lookup`, OGL v3. Contains OS data © Crown copyright and database right 2026.
- Historic England NHLE entries 1273056, 1133928, 1277385, 1420396, OGL. © Historic England 2026.
- Imported OpenStreetMap data (via the admin importer) is © OpenStreetMap contributors, ODbL.
- Do not import West Yorkshire HER data without written WYAAS permission.
- Plates in `assets/portraits/` are original generated images made for this game, in a 1970s Polaroid style, and are keyed by `data/portraits.json`.

## On a phone
Open the page over https (or add it to the home screen). The crosshair on the map chooses **Tap to stroll** or the phone's GPS. Stroll plays from the sofa, or from outside Calderdale: tap a pavement and the hall walks it. GPS asks once, shows whether it was allowed, and only counts when you are actually stood there. Asset URLs are relative, so the same build works at `/` and at `https://veggykray.github.io/cultivation/`.

## Other halls
Four rival cults share the valley. They hold pavements, recruit, race you to anything odd, and now and then try a border or a waverer. Time away is caught up in a short digest and then capped: they cannot empty the followers while the phone is in a pocket. Contest a coloured ring to take the pavement, nick the tin, or talk one of them over. Devotion, Charm, Menace and Occult all count, and so do perks and liabilities.

## Known limits
- A page that is not https cannot read the phone's GPS. Tap to stroll still plays the whole valley.
- There is no separate game server: rules run on each player's device against the shared store, so it suits people you trust.
- Coverage: 92 settlements and 624 candidate road-point anchors. 18 audit names are unplaced (see the keeper's book). Churches and Masonic venues are not imported yet; use the importer there.
