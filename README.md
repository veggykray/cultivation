# Cultivation

A darkly funny folk-horror game set in grimy 1970s Calderdale and Huddersfield. You keep a shifty little hall, walk real pavements, collect 1970s Polaroid oddballs, take one daily job, and row with other halls over who gets to keep them.

**Status:** a vertical slice (rules `rules-0.2-PROVISIONAL`). The battle resolver is still a parish draft: stats, knacks, a bit of weather, and role pairings.

## Layout
| Path | What it is |
|---|---|
| `index.html` | App shell and styles |
| `js/config.js` | **All balance numbers** (tiers, stat budgets and caps, cooldown, dice, hand size, lifespans) |
| `js/engine.js` | Pure, deterministic rules: RNG, rarity, dice, member generation, daily jobs, `DemoResolver` (swap for final card rules), transfers, WGS84→BNG |
| `js/portraits.js` | Polaroid provider. Local manifest by default; a documented remote hook for an on-demand library |
| `js/game.js` | Rules that touch shared state: claims, daily jobs, ageing, challenges, transfers and the ledger |
| `js/memdb.js` | In-memory store with the same API, used by tests and the offline copy |
| `js/map.js` | Canvas map drawn from open data (no tile server) |
| `js/art.js` | Sigils, tier marks, and a drawn plate used when a photograph will not load |
| `js/admin.js` | Owner tools: site review, coverage audit, landmark import, test halls |
| `data/portraits.json` | 240-plate manifest (`id`, `tier`, `path`, `vibe`, `setting`, `props`) |
| `assets/portraits/<tier>/` | The plates: 60 common, 50 uncommon, 45 rare, 35 epic, 30 legendary, 20 mythic |
| `data/geo.json` | Built region data (boundaries, settlements, road points, anchors, NHLE records) |
| `tools/build.py`, `tools/region_config.json` | Reproducible geodata build |
| `tests/run.mjs` | Automated tests (`node tests/run.mjs`) |

## Portraits
Cards, the reveal, the hall and the battle row all ask `js/portraits.js` for a record and render `<img loading="lazy">`. New faces are taken from the matching rarity pool, skipping plates already on that hall while any remain.

To grow past the shipped 240, point the same picker at a bigger manifest or a remote library. Nothing in the UI has to change:

```js
import { configurePortraits } from './js/portraits.js';
configurePortraits({
  provider: 'remote',
  remote: {
    libraryUrl: 'https://example.test/api/portraits',   // GET ?tier=&exclude=
    generateUrl: 'https://example.test/api/portraits/generate', // POST { tier, seed, exclude }
    headers: { authorization: 'Bearer …' },
  },
});
```

A remote miss falls back to the local manifest, then to a path-less plate so a missing file or an offline test does not throw.

## Stats
Four stats: **Devotion**, **Charm**, **Menace**, **Occult**. Old saves that still say loyalty / charisma / strength / cunning are read as those four. Each rarity rolls a total inside a band and respects a per-stat cap (legendary and mythic go past 10). Common faces have one small knack and about a 40% chance of a liability. Higher rarities get stronger knacks; legendary and mythic get two.

## Running
- **Hosted:** the live build can use a shared `db` and `user` when those are provided.
- **Locally:** `python3 -m http.server` in this folder, then open `http://localhost:8000`. Without a shared store the app keeps its own kettle on this device.
- **Tests:** `node tests/run.mjs` (Node 22+).
- **Rebuild map data:** `pip install pyproj shapely`, then `python3 tools/build.py`. It expects ONS `lad.json` (github.com/martinjc/UK-GeoJSON) and the npm package `uk-address-lookup@0.1.0`; fix the paths at the top of the script.

## Data and licences
- ONS Local Authority Districts (Dec 2013, generalised), OGL v3. Contains National Statistics data © Crown copyright and database right 2013.
- OS Open Names (Apr 2026) road features via `uk-address-lookup`, OGL v3. Contains OS data © Crown copyright and database right 2026.
- Historic England NHLE entries 1273056, 1133928, 1277385, 1420396, OGL. © Historic England 2026.
- Imported OpenStreetMap data (via the admin importer) is © OpenStreetMap contributors, ODbL.
- Do not import West Yorkshire HER data without written WYAAS permission.

## Known limits
- Inside a frame that blocks GPS, claims use a labelled development pin until the app is hosted on its own.
- There is no separate game server: rules run on the device against the shared store, so it suits people you trust.
- Coverage: 92 settlements and 624 candidate road-point anchors. 18 audit names are unplaced (see Admin). Churches and Masonic venues are not imported yet; use the admin importer.
