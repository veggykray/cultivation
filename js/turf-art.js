// Creepy 1970s Polaroids of real West Yorkshire landmarks.
// Lookup order: spotIds -> longest spotKeywords match on the spot name ->
// townKeywords on town/area -> zones[zoneIdForAnchor(spot)].
import { zoneIdForAnchor } from './towns.js';

export const TURF_POLAROID_DIR = 'assets/turf/';

export const TURF_PHOTOS = {
  "hebden-packhorse-bridge.jpg": {
    "landmark": "Old Packhorse Bridge, Hebden Bridge",
    "caption": "The old bridge. Nobody crossed while we were there."
  },
  "heptonstall-old-church.jpg": {
    "landmark": "Ruined Church of St Thomas à Becket, Heptonstall",
    "caption": "The old church, Heptonstall. The roof came off in 1847. Something stayed."
  },
  "mytholmroyd-viaduct.jpg": {
    "landmark": "Railway viaduct, Mytholmroyd",
    "caption": "Mytholmroyd viaduct. No train came."
  },
  "gibson-mill-hardcastle-crags.jpg": {
    "landmark": "Gibson Mill, Hardcastle Crags",
    "caption": "Gibson Mill. The pond kept the reflection after dark."
  },
  "todmorden-town-hall.jpg": {
    "landmark": "Todmorden Town Hall",
    "caption": "Todmorden Town Hall. The lamps were lit. The doors were not."
  },
  "stoodley-pike.jpg": {
    "landmark": "Stoodley Pike Monument",
    "caption": "Stoodley Pike. It can be seen from everywhere. It sees back."
  },
  "halifax-piece-hall.jpg": {
    "landmark": "The Piece Hall, Halifax",
    "caption": "The Piece Hall, empty. The cloth was sold long ago."
  },
  "wainhouse-tower.jpg": {
    "landmark": "Wainhouse Tower, Halifax",
    "caption": "Wainhouse Tower. Built out of spite. Still standing out of spite."
  },
  "shibden-hall.jpg": {
    "landmark": "Shibden Hall, Halifax",
    "caption": "Shibden Hall. The windows were dark on every floor."
  },
  "sowerby-bridge-canal-basin.jpg": {
    "landmark": "Rochdale Canal basin and warehouses, Sowerby Bridge",
    "caption": "Sowerby Bridge basin. The warehouses were locked from the inside."
  },
  "ripponden-old-bridge.jpg": {
    "landmark": "Old Bridge, Ripponden",
    "caption": "Ripponden Old Bridge. Wet through, and quiet."
  },
  "luddenden-footbridge.jpg": {
    "landmark": "Footbridge over Luddenden Brook, Luddenden",
    "caption": "Luddenden footbridge. The brook was louder than the village."
  },
  "brighouse-town-hall.jpg": {
    "landmark": "Brighouse Town Hall",
    "caption": "Brighouse Town Hall. The clock had stopped at ten to."
  },
  "huddersfield-town-hall.jpg": {
    "landmark": "Huddersfield Town Hall",
    "caption": "Huddersfield Town Hall. Nobody on the steps."
  },
  "castle-hill-victoria-tower.jpg": {
    "landmark": "Victoria Tower, Castle Hill, Almondbury",
    "caption": "Castle Hill. The tower was shut. The hill was not."
  },
  "holmfirth-holy-trinity.jpg": {
    "landmark": "Holy Trinity Church, Holmfirth",
    "caption": "Holmfirth, Towngate. The church clock kept its own time."
  },
  "kirkburton-all-hallows.jpg": {
    "landmark": "All Hallows Church and churchyard, Kirkburton",
    "caption": "Kirkburton churchyard. The fog came down early."
  },
  "denby-dale-viaduct.jpg": {
    "landmark": "Denby Dale Viaduct",
    "caption": "Denby Dale viaduct. Seventeen arches, all of them dark."
  },
  "dewsbury-minster.jpg": {
    "landmark": "Dewsbury Minster",
    "caption": "Dewsbury Minster. The bells did not ring."
  },
  "oakwell-hall.jpg": {
    "landmark": "Oakwell Hall, Birstall",
    "caption": "Oakwell Hall. The lawn was wet and nobody had walked on it."
  },
  "bradford-cathedral.jpg": {
    "landmark": "Bradford Cathedral",
    "caption": "Bradford Cathedral. The last papers are kept somewhere near."
  },
  "bradford-wool-exchange.jpg": {
    "landmark": "The Wool Exchange, Bradford",
    "caption": "The Wool Exchange. Trading finished years ago."
  },
  "halifax-lumb-mill.jpg": {
    "landmark": "Lumb Mill, Wainstalls",
    "caption": "Lumb Mill up at Wainstalls. The chimney still watches the valley."
  },
  "halifax-illingworth-st-mary.jpg": {
    "landmark": "St Mary the Virgin, Illingworth",
    "caption": "St Mary at Illingworth. The moor wind never leaves the yard."
  },
  "halifax-wheatley-christ-church.jpg": {
    "landmark": "Christ Church, Wheatley",
    "caption": "Christ Church, Wheatley. Tall steeple over wet terrace roofs."
  },
  "halifax-old-lane-mill.jpg": {
    "landmark": "Old Lane Mill (Rawson's Mill), Halifax",
    "caption": "Old Lane Mill down by the beck. Too many windows still intact."
  },
  "halifax-all-souls-haley-hill.jpg": {
    "landmark": "All Souls' Church, Haley Hill",
    "caption": "All Souls' at Haley Hill. Akroyd's spire, locked since the seventies."
  },
  "halifax-dean-clough-mills.jpg": {
    "landmark": "Dean Clough Mills, Halifax",
    "caption": "Dean Clough. Half a mile of carpet sheds and cold stone."
  },
  "halifax-king-cross-st-paul.jpg": {
    "landmark": "St Paul's Church, King Cross",
    "caption": "St Paul's at King Cross. Where the roads up from the valley meet."
  },
  "halifax-lister-lane-cemetery.jpg": {
    "landmark": "Lister Lane Cemetery, Halifax",
    "caption": "Lister Lane Cemetery. The grass has had the headstones for years."
  },
  "halifax-square-chapel.jpg": {
    "landmark": "Square Chapel Steeple, Halifax",
    "caption": "The old Square Chapel steeple, standing alone in the mist."
  },
  "halifax-town-hall.jpg": {
    "landmark": "Halifax Town Hall",
    "caption": "Halifax Town Hall. The clock tower knows who was out late."
  },
  "halifax-minster.jpg": {
    "landmark": "Halifax Minster",
    "caption": "Halifax Minster. Nine hundred years of wet sandstone by the beck."
  },
  "halifax-borough-market.jpg": {
    "landmark": "Halifax Borough Market",
    "caption": "Halifax Borough Market. Ironwork, glass, and empty stalls after five."
  },
  "halifax-stoney-royd-cemetery.jpg": {
    "landmark": "Stoney Royd Cemetery, Halifax",
    "caption": "Stoney Royd. Rows of blackened angels down the hillside."
  },
  "halifax-copley-st-stephen.jpg": {
    "landmark": "St Stephen's Church, Copley",
    "caption": "St Stephen's, Copley. Built for the mill hands down by the Calder."
  },
  "halifax-skircoat-all-saints.jpg": {
    "landmark": "All Saints' Church, Skircoat Green",
    "caption": "All Saints', Skircoat Green. Quiet enough to hear the damp."
  },
  "halifax-southowram-st-anne.jpg": {
    "landmark": "St Anne in the Grove, Southowram",
    "caption": "St Anne in the Grove, Southowram. Set back behind wet walls."
  },
  "halifax-northowram-st-matthew.jpg": {
    "landmark": "St Matthew's Church, Northowram",
    "caption": "St Matthew's up at Northowram. Grey stone under a greyer sky."
  },
  "halifax-coley-st-john.jpg": {
    "landmark": "St John's Church, Coley",
    "caption": "St John's, Coley. Five hundred years on the ridge."
  },
  "halifax-lightcliffe-old-st-matthew-tower.jpg": {
    "landmark": "Tower of Old St Matthew's, Lightcliffe",
    "caption": "The old Lightcliffe tower. The nave went; the tower stayed."
  },
  "halifax-sun-wood.jpg": {
    "landmark": "Sun Wood, Shelf",
    "caption": "Sun Wood above Shelf. No sun reaches the path."
  },
  "halifax-ogden-water.jpg": {
    "landmark": "Ogden Water Woods",
    "caption": "Ogden Water. Still black water under the pines."
  },
  "halifax-long-wood.jpg": {
    "landmark": "Long Wood, Skircoat",
    "caption": "Long Wood. Wet bark and a path nobody admits to using."
  },
  "halifax-scarr-wood.jpg": {
    "landmark": "Scarr Wood, Halifax",
    "caption": "Scarr Wood. Steep trees above the valley floor."
  },
  "halifax-cromwell-wood.jpg": {
    "landmark": "Cromwell Wood, Southowram",
    "caption": "Cromwell Wood. Bracken, birch, and an old boundary wall."
  },
  "halifax-holdsworth-house.jpg": {
    "landmark": "Holdsworth House, Halifax",
    "caption": "Holdsworth House. Jacobean gables and shut curtains."
  },
  "halifax-coley-hall.jpg": {
    "landmark": "Coley Hall, near Halifax",
    "caption": "Coley Hall. The archway still opens onto cold cobbles."
  },
  "halifax-scout-hall.jpg": {
    "landmark": "Scout Hall, Shibden",
    "caption": "Scout Hall up in Shibden. Half a ruin even before the roof went."
  },
  "halifax-spring-hall.jpg": {
    "landmark": "Spring Hall, Halifax",
    "caption": "Spring Hall. High Victorian stone behind the railings."
  },
  "halifax-bankfield-museum.jpg": {
    "landmark": "Bankfield Museum, Halifax",
    "caption": "Bankfield, Akroyd Park. Glass cases nobody has dusted since 1974."
  },
  "halifax-smith-house.jpg": {
    "landmark": "Smith House, Lightcliffe",
    "caption": "Smith House, Lightcliffe. Old stone tucked behind the trees."
  }
};

export const TURF_ZONES = {
  "halifax": {
    "file": "halifax-piece-hall.jpg",
    "landmark": "The Piece Hall, Halifax",
    "caption": "The Piece Hall, empty. The cloth was sold long ago."
  },
  "huddersfield": {
    "file": "huddersfield-town-hall.jpg",
    "landmark": "Huddersfield Town Hall",
    "caption": "Huddersfield Town Hall. Nobody on the steps."
  },
  "hebden": {
    "file": "hebden-packhorse-bridge.jpg",
    "landmark": "Old Packhorse Bridge, Hebden Bridge",
    "caption": "The old bridge. Nobody crossed while we were there."
  },
  "todmorden": {
    "file": "todmorden-town-hall.jpg",
    "landmark": "Todmorden Town Hall",
    "caption": "Todmorden Town Hall. The lamps were lit. The doors were not."
  },
  "brighouse": {
    "file": "brighouse-town-hall.jpg",
    "landmark": "Brighouse Town Hall",
    "caption": "Brighouse Town Hall. The clock had stopped at ten to."
  },
  "sowerby": {
    "file": "sowerby-bridge-canal-basin.jpg",
    "landmark": "Rochdale Canal basin and warehouses, Sowerby Bridge",
    "caption": "Sowerby Bridge basin. The warehouses were locked from the inside."
  },
  "holmfirth": {
    "file": "holmfirth-holy-trinity.jpg",
    "landmark": "Holy Trinity Church, Holmfirth",
    "caption": "Holmfirth, Towngate. The church clock kept its own time."
  },
  "kirkburton": {
    "file": "kirkburton-all-hallows.jpg",
    "landmark": "All Hallows Church and churchyard, Kirkburton",
    "caption": "Kirkburton churchyard. The fog came down early."
  },
  "dewsbury": {
    "file": "dewsbury-minster.jpg",
    "landmark": "Dewsbury Minster",
    "caption": "Dewsbury Minster. The bells did not ring."
  },
  "bradford": {
    "file": "bradford-cathedral.jpg",
    "landmark": "Bradford Cathedral",
    "caption": "Bradford Cathedral. The last papers are kept somewhere near."
  }
};

export const TURF_SPOT_IDS = {
  "b-heptonstall-old-church": "heptonstall-old-church.jpg",
  "b-heptonstall-st-thomas": "heptonstall-old-church.jpg",
  "b-gibson-mill": "gibson-mill-hardcastle-crags.jpg",
  "p-hardcastle-crags": "gibson-mill-hardcastle-crags.jpg",
  "b-todmorden-town-hall": "todmorden-town-hall.jpg",
  "p-stoodley-pike-monument": "stoodley-pike.jpg",
  "b-piece-hall": "halifax-piece-hall.jpg",
  "p-wainhouse-tower": "wainhouse-tower.jpg",
  "p-shibden-hall": "shibden-hall.jpg",
  "b-ripponden-st-bartholomew": "ripponden-old-bridge.jpg",
  "b-luddenden-st-mary": "luddenden-footbridge.jpg",
  "b-brighouse-town-hall": "brighouse-town-hall.jpg",
  "b-brighouse-civic-hall": "brighouse-town-hall.jpg",
  "b-huddersfield-town-hall": "huddersfield-town-hall.jpg",
  "p-castle-hill-victoria-tower-almondbury": "castle-hill-victoria-tower.jpg",
  "b-holmfirth-holy-trinity": "holmfirth-holy-trinity.jpg",
  "b-kirkburton-all-hallows": "kirkburton-all-hallows.jpg",
  "p-denby-dale-viaduct": "denby-dale-viaduct.jpg",
  "b-dewsbury-minster": "dewsbury-minster.jpg",
  "p-oakwell-hall": "oakwell-hall.jpg",
  "b-bradford-cathedral": "bradford-cathedral.jpg",
  "b-bradford-wool-exchange": "bradford-wool-exchange.jpg",
  "b-lumb-mill-wainstalls": "halifax-lumb-mill.jpg",
  "b-illingworth-st-mary": "halifax-illingworth-st-mary.jpg",
  "b-wheatley-christ-church": "halifax-wheatley-christ-church.jpg",
  "b-old-lane-mill": "halifax-old-lane-mill.jpg",
  "b-all-souls-halifax": "halifax-all-souls-haley-hill.jpg",
  "b-dean-clough-mills": "halifax-dean-clough-mills.jpg",
  "b-king-cross-st-paul": "halifax-king-cross-st-paul.jpg",
  "b-lister-lane-cemetery": "halifax-lister-lane-cemetery.jpg",
  "b-square-chapel-steeple": "halifax-square-chapel.jpg",
  "b-halifax-town-hall": "halifax-town-hall.jpg",
  "b-halifax-minster": "halifax-minster.jpg",
  "b-halifax-borough-market": "halifax-borough-market.jpg",
  "b-stoney-royd-cemetery": "halifax-stoney-royd-cemetery.jpg",
  "b-copley-st-stephen": "halifax-copley-st-stephen.jpg",
  "b-skircoat-all-saints": "halifax-skircoat-all-saints.jpg",
  "b-southowram-st-anne": "halifax-southowram-st-anne.jpg",
  "b-northowram-st-matthew": "halifax-northowram-st-matthew.jpg",
  "b-coley-st-john": "halifax-coley-st-john.jpg",
  "b-lightcliffe-old-st-matthew-tower": "halifax-lightcliffe-old-st-matthew-tower.jpg",
  "p-sun-wood": "halifax-sun-wood.jpg",
  "p-ogden-water-woods": "halifax-ogden-water.jpg",
  "p-long-wood-halifax": "halifax-long-wood.jpg",
  "p-scarr-wood": "halifax-scarr-wood.jpg",
  "p-cromwell-wood": "halifax-cromwell-wood.jpg",
  "p-holdsworth-house": "halifax-holdsworth-house.jpg",
  "p-coley-hall": "halifax-coley-hall.jpg",
  "p-scout-hall-shibden": "halifax-scout-hall.jpg",
  "p-spring-hall-halifax": "halifax-spring-hall.jpg",
  "h-bankfield-halifax": "halifax-bankfield-museum.jpg",
  "h-smith-house-lightcliffe": "halifax-smith-house.jpg"
};

export const TURF_SPOT_KEYWORDS = {
  "packhorse": "hebden-packhorse-bridge.jpg",
  "hebden bridge town hall": "hebden-packhorse-bridge.jpg",
  "bridge mill": "hebden-packhorse-bridge.jpg",
  "à becket": "heptonstall-old-church.jpg",
  "a becket": "heptonstall-old-church.jpg",
  "old church": "heptonstall-old-church.jpg",
  "heptonstall": "heptonstall-old-church.jpg",
  "gibson mill": "gibson-mill-hardcastle-crags.jpg",
  "hardcastle": "gibson-mill-hardcastle-crags.jpg",
  "mytholmroyd": "mytholmroyd-viaduct.jpg",
  "todmorden town hall": "todmorden-town-hall.jpg",
  "stoodley": "stoodley-pike.jpg",
  "piece hall": "halifax-piece-hall.jpg",
  "wainhouse": "wainhouse-tower.jpg",
  "shibden": "shibden-hall.jpg",
  "canal": "sowerby-bridge-canal-basin.jpg",
  "wharf": "sowerby-bridge-canal-basin.jpg",
  "basin": "sowerby-bridge-canal-basin.jpg",
  "ripponden": "ripponden-old-bridge.jpg",
  "luddenden": "luddenden-footbridge.jpg",
  "brighouse town hall": "brighouse-town-hall.jpg",
  "huddersfield town hall": "huddersfield-town-hall.jpg",
  "castle hill": "castle-hill-victoria-tower.jpg",
  "victoria tower": "castle-hill-victoria-tower.jpg",
  "holy trinity church, holmfirth": "holmfirth-holy-trinity.jpg",
  "kirkburton": "kirkburton-all-hallows.jpg",
  "all hallows church, kirkburton": "kirkburton-all-hallows.jpg",
  "denby dale viaduct": "denby-dale-viaduct.jpg",
  "dewsbury minster": "dewsbury-minster.jpg",
  "oakwell": "oakwell-hall.jpg",
  "bradford cathedral": "bradford-cathedral.jpg",
  "wool exchange": "bradford-wool-exchange.jpg",
  "brighouse civic hall": "brighouse-town-hall.jpg",
  "ripponden old bridge": "ripponden-old-bridge.jpg",
  "lumb mill": "halifax-lumb-mill.jpg",
  "wainstalls": "halifax-lumb-mill.jpg",
  "illingworth": "halifax-illingworth-st-mary.jpg",
  "wheatley": "halifax-wheatley-christ-church.jpg",
  "old lane mill": "halifax-old-lane-mill.jpg",
  "rawson's mill": "halifax-old-lane-mill.jpg",
  "all souls": "halifax-all-souls-haley-hill.jpg",
  "haley hill": "halifax-all-souls-haley-hill.jpg",
  "dean clough": "halifax-dean-clough-mills.jpg",
  "king cross": "halifax-king-cross-st-paul.jpg",
  "lister lane": "halifax-lister-lane-cemetery.jpg",
  "square chapel": "halifax-square-chapel.jpg",
  "halifax town hall": "halifax-town-hall.jpg",
  "halifax minster": "halifax-minster.jpg",
  "borough market": "halifax-borough-market.jpg",
  "halifax market": "halifax-borough-market.jpg",
  "stoney royd": "halifax-stoney-royd-cemetery.jpg",
  "copley": "halifax-copley-st-stephen.jpg",
  "skircoat": "halifax-skircoat-all-saints.jpg",
  "southowram": "halifax-southowram-st-anne.jpg",
  "st anne in the grove": "halifax-southowram-st-anne.jpg",
  "northowram": "halifax-northowram-st-matthew.jpg",
  "st john's church, coley": "halifax-coley-st-john.jpg",
  "coley church": "halifax-coley-st-john.jpg",
  "lightcliffe": "halifax-lightcliffe-old-st-matthew-tower.jpg",
  "old st matthew": "halifax-lightcliffe-old-st-matthew-tower.jpg",
  "sun wood": "halifax-sun-wood.jpg",
  "ogden water": "halifax-ogden-water.jpg",
  "long wood": "halifax-long-wood.jpg",
  "scarr wood": "halifax-scarr-wood.jpg",
  "cromwell wood": "halifax-cromwell-wood.jpg",
  "holdsworth house": "halifax-holdsworth-house.jpg",
  "coley hall": "halifax-coley-hall.jpg",
  "scout hall": "halifax-scout-hall.jpg",
  "spring hall": "halifax-spring-hall.jpg",
  "bankfield": "halifax-bankfield-museum.jpg",
  "smith house": "halifax-smith-house.jpg"
};

export const TURF_TOWN_KEYWORDS = {
  "Hebden Bridge": "hebden-packhorse-bridge.jpg",
  "Heptonstall": "heptonstall-old-church.jpg",
  "Mytholmroyd": "mytholmroyd-viaduct.jpg",
  "Todmorden": "todmorden-town-hall.jpg",
  "Cornholme": "stoodley-pike.jpg",
  "Ripponden": "ripponden-old-bridge.jpg",
  "Rishworth": "ripponden-old-bridge.jpg",
  "Luddenden": "luddenden-footbridge.jpg",
  "Luddenden Dean": "luddenden-footbridge.jpg",
  "Midgley": "luddenden-footbridge.jpg",
  "Sowerby Bridge": "sowerby-bridge-canal-basin.jpg",
  "Shibden, Halifax": "shibden-hall.jpg",
  "Almondbury": "castle-hill-victoria-tower.jpg",
  "Denby Dale": "denby-dale-viaduct.jpg",
  "Birstall": "oakwell-hall.jpg",
  "Holmfirth": "holmfirth-holy-trinity.jpg",
  "Kirkburton": "kirkburton-all-hallows.jpg"
};

function photoFromFile(file) {
  if (!file || !TURF_PHOTOS[file]) return null;
  const meta = TURF_PHOTOS[file];
  return { src: TURF_POLAROID_DIR + file, file, landmark: meta.landmark, caption: meta.caption };
}

function longestKeywordHit(text, table) {
  const hay = String(text || '').toLowerCase();
  if (!hay) return null;
  let best = null;
  let bestLen = 0;
  for (const [keyword, file] of Object.entries(table || {})) {
    const key = String(keyword || '').toLowerCase();
    if (!key || key.length <= bestLen) continue;
    if (hay.includes(key)) {
      best = file;
      bestLen = key.length;
    }
  }
  return best;
}

export function turfPhotoForZone(zoneId) {
  const row = TURF_ZONES[zoneId];
  if (!row) return null;
  return photoFromFile(row.file) || {
    src: TURF_POLAROID_DIR + row.file,
    file: row.file,
    landmark: row.landmark,
    caption: row.caption,
  };
}

export function turfPhotoForSpot(spot) {
  if (!spot) return null;
  if (typeof spot === 'string') {
    return photoFromFile(TURF_SPOT_IDS[spot]) || turfPhotoForZone(spot);
  }
  const idHit = TURF_SPOT_IDS[spot.id];
  if (idHit) return photoFromFile(idHit);
  const nameHit = longestKeywordHit(spot.name, TURF_SPOT_KEYWORDS);
  if (nameHit) return photoFromFile(nameHit);
  const townHit = longestKeywordHit(spot.town || spot.area || spot.near, TURF_TOWN_KEYWORDS);
  if (townHit) return photoFromFile(townHit);
  return turfPhotoForZone(zoneIdForAnchor(spot));
}

export function turfPhotoFiles() {
  return Object.keys(TURF_PHOTOS);
}
