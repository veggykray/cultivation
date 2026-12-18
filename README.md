# Cultivation

A dark folk-horror, location-based cult game set in a shadow 1970s Calderdale and Huddersfield. Players found a fictional secret order, discover anomalies at approved public outdoor spots, collect illustrated follower cards, take one daily cult action, and challenge rival cults for members.

**Status:** a vertical slice (rules `rules-0.1-PROVISIONAL`). The battle resolver is a stand-in until the final card rules exist.

## Layout
| Path | What it is |
|---|---|
| `index.html` | App shell and styles |
| `js/config.js` | **All balance numbers** (tiers, cooldown, dice, hand size, transfer thresholds, lifespans) |
| `js/engine.js` | Pure, deterministic rules: RNG, rarity, dice, member generation, daily actions, `DemoResolver` (swap for final card rules), transfer selection, WGS84→BNG |
| `js/game.js` | Rules that touch shared state: claims (leased, idempotent), daily actions, ageing, challenges, atomic-as-possible transfers + ledger |
| `js/memdb.js` | In-memory store with the same API, used by tests and the offline demo |
| `js/map.js` | Canvas map drawn from open data (no tile server) |
| `js/art.js` | Procedural portraits, sigils, tier marks |
| `js/admin.js` | Owner tools: site review, coverage audit, landmark import, test rivals |
| `data/geo.json` | Built region data (boundaries, settlements, road points, anchors, NHLE smoke records) |
| `tools/build.py`, `tools/region_config.json` | Reproducible geodata build |
| `tests/run.mjs` | 17 automated tests (`node tests/run.mjs`) |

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

Everything in the game is fiction. Real places are only map references; no real church, lodge, institution or person is part of the story.

## Known limits
- The claude.ai frame blocks GPS, so claims use a labelled development position until the app is hosted standalone.
- There is no separate game server: rules run client-side against the shared store, so it suits trusted testers only.
- Coverage: 92 settlements and 624 candidate road-point anchors. 18 audit names are unplaced (see Admin). Churches and Masonic venues are not imported yet; use the admin importer.
