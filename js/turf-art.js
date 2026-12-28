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
  },
  "heptonstall-slack-baptist-chapel.jpg": {
    "landmark": "Mount Zion Baptist Chapel, Heptonstall Slack",
    "caption": "Mount Zion Baptist Chapel, Heptonstall Slack. Nobody about, and the flash caught nothing moving."
  },
  "heptonstall-baptist-cemetery.jpg": {
    "landmark": "Heptonstall Slack Baptist Cemetery",
    "caption": "Heptonstall Slack Baptist Cemetery. Nobody about, and the flash caught nothing moving."
  },
  "mytholm-st-james.jpg": {
    "landmark": "St James's Church, Mytholm",
    "caption": "St James's Church, Mytholm. Nobody about, and the flash caught nothing moving."
  },
  "heptonstall-st-thomas.jpg": {
    "landmark": "St Thomas's Church, Heptonstall",
    "caption": "St Thomas's Church, Heptonstall. Nobody about, and the flash caught nothing moving."
  },
  "heptonstall-methodist-chapel.jpg": {
    "landmark": "Heptonstall Methodist Chapel",
    "caption": "Heptonstall Methodist Chapel. Nobody about, and the flash caught nothing moving."
  },
  "nutclough-mill.jpg": {
    "landmark": "Nutclough Mill, Hebden Bridge",
    "caption": "Nutclough Mill, Hebden Bridge. Nobody about, and the flash caught nothing moving."
  },
  "pecket-well-mill.jpg": {
    "landmark": "Pecket Well Mill",
    "caption": "Pecket Well Mill. Nobody about, and the flash caught nothing moving."
  },
  "old-town-mill.jpg": {
    "landmark": "Old Town Mill, Old Town",
    "caption": "Old Town Mill, Old Town. Nobody about, and the flash caught nothing moving."
  },
  "hebden-bridge-town-hall.jpg": {
    "landmark": "Hebden Bridge Town Hall",
    "caption": "Hebden Bridge Town Hall. Nobody about, and the flash caught nothing moving."
  },
  "bridge-mill-hebden-bridge.jpg": {
    "landmark": "Bridge Mill, Hebden Bridge",
    "caption": "Bridge Mill, Hebden Bridge. Nobody about, and the flash caught nothing moving."
  },
  "cragg-vale-st-john.jpg": {
    "landmark": "St John's Church, Cragg Vale",
    "caption": "St John's Church, Cragg Vale. Nobody about, and the flash caught nothing moving."
  },
  "mytholmroyd-st-michael.jpg": {
    "landmark": "St Michael's Church, Mytholmroyd",
    "caption": "St Michael's Church, Mytholmroyd. Nobody about, and the flash caught nothing moving."
  },
  "hardcastle-crags.jpg": {
    "landmark": "Hardcastle Crags",
    "caption": "Hardcastle Crags. Nobody about, and the flash caught nothing moving."
  },
  "colden-clough.jpg": {
    "landmark": "Colden Clough",
    "caption": "Colden Clough. Nobody about, and the flash caught nothing moving."
  },
  "greenwood-lee.jpg": {
    "landmark": "Greenwood Lee",
    "caption": "Greenwood Lee. Nobody about, and the flash caught nothing moving."
  },
  "widdop-reservoir.jpg": {
    "landmark": "Widdop Reservoir",
    "caption": "Widdop Reservoir. Nobody about, and the flash caught nothing moving."
  },
  "cornholme-st-michael.jpg": {
    "landmark": "St Michael and All Angels, Cornholme",
    "caption": "St Michael and All Angels, Cornholme. Nobody about, and the flash caught nothing moving."
  },
  "todmorden-christ-church.jpg": {
    "landmark": "Christ Church, Todmorden",
    "caption": "Christ Church, Todmorden. Nobody about, and the flash caught nothing moving."
  },
  "todmorden-unitarian-church.jpg": {
    "landmark": "Todmorden Unitarian Church",
    "caption": "Todmorden Unitarian Church. Nobody about, and the flash caught nothing moving."
  },
  "todmorden-st-mary.jpg": {
    "landmark": "St Mary's Church, Todmorden",
    "caption": "St Mary's Church, Todmorden. Nobody about, and the flash caught nothing moving."
  },
  "todmorden-masonic-hall.jpg": {
    "landmark": "Todmorden Masonic Hall",
    "caption": "Todmorden Masonic Hall. Nobody about, and the flash caught nothing moving."
  },
  "cross-stone-st-paul.jpg": {
    "landmark": "St Paul's Church, Cross Stone",
    "caption": "St Paul's Church, Cross Stone. Nobody about, and the flash caught nothing moving."
  },
  "dobroyd-castle.jpg": {
    "landmark": "Dobroyd Castle",
    "caption": "Dobroyd Castle. Nobody about, and the flash caught nothing moving."
  },
  "stansfield-hall-todmorden.jpg": {
    "landmark": "Stansfield Hall",
    "caption": "Stansfield Hall. Nobody about, and the flash caught nothing moving."
  },
  "bridestones-todmorden.jpg": {
    "landmark": "The Bridestones, Todmorden",
    "caption": "The Bridestones, Todmorden. Nobody about, and the flash caught nothing moving."
  },
  "luddenden-st-mary.jpg": {
    "landmark": "St Mary the Blessed Virgin, Luddenden",
    "caption": "St Mary the Blessed Virgin, Luddenden. Nobody about, and the flash caught nothing moving."
  },
  "oats-royd-mill.jpg": {
    "landmark": "Oats Royd Mill, Luddenden",
    "caption": "Oats Royd Mill, Luddenden. Nobody about, and the flash caught nothing moving."
  },
  "rishworth-new-mill.jpg": {
    "landmark": "Rishworth New Mill",
    "caption": "Rishworth New Mill. Nobody about, and the flash caught nothing moving."
  },
  "mill-bank-old-water-mill.jpg": {
    "landmark": "The Old Water Mill, Mill Bank",
    "caption": "The Old Water Mill, Mill Bank. Nobody about, and the flash caught nothing moving."
  },
  "ripponden-st-bartholomew.jpg": {
    "landmark": "St Bartholomew's Church, Ripponden",
    "caption": "St Bartholomew's Church, Ripponden. Nobody about, and the flash caught nothing moving."
  },
  "sowerby-st-peter.jpg": {
    "landmark": "St Peter's Church, Sowerby",
    "caption": "St Peter's Church, Sowerby. Nobody about, and the flash caught nothing moving."
  },
  "sowerby-bridge-cemetery.jpg": {
    "landmark": "Sowerby Bridge Cemetery",
    "caption": "Sowerby Bridge Cemetery. Nobody about, and the flash caught nothing moving."
  },
  "barkisland-christ-church.jpg": {
    "landmark": "Christ Church, Barkisland",
    "caption": "Christ Church, Barkisland. Nobody about, and the flash caught nothing moving."
  },
  "st-george-hullen-edge.jpg": {
    "landmark": "St George's Church, Sowerby Bridge",
    "caption": "St George's Church, Sowerby Bridge. Nobody about, and the flash caught nothing moving."
  },
  "sowerby-bridge-old-town-hall.jpg": {
    "landmark": "Old Town Hall, Town Hall Street, Sowerby Bridge",
    "caption": "Old Town Hall, Town Hall Street, Sowerby Bridge. Nobody about, and the flash caught nothing moving."
  },
  "greenups-mill.jpg": {
    "landmark": "Greenups Mill, Sowerby Bridge",
    "caption": "Greenups Mill, Sowerby Bridge. Nobody about, and the flash caught nothing moving."
  },
  "sowerby-bridge-christ-church.jpg": {
    "landmark": "Christ Church, Sowerby Bridge",
    "caption": "Christ Church, Sowerby Bridge. Nobody about, and the flash caught nothing moving."
  },
  "elland-st-mary.jpg": {
    "landmark": "St Mary the Virgin, Elland",
    "caption": "St Mary the Virgin, Elland. Nobody about, and the flash caught nothing moving."
  },
  "elland-old-town-hall.jpg": {
    "landmark": "Elland Old Town Hall",
    "caption": "Elland Old Town Hall. Nobody about, and the flash caught nothing moving."
  },
  "exchange-mill-elland.jpg": {
    "landmark": "Exchange Mill, Elland",
    "caption": "Exchange Mill, Elland. Nobody about, and the flash caught nothing moving."
  },
  "greetland-st-thomas.jpg": {
    "landmark": "St Thomas's Church, Greetland",
    "caption": "St Thomas's Church, Greetland. Nobody about, and the flash caught nothing moving."
  },
  "west-vale-st-john.jpg": {
    "landmark": "St John the Evangelist, West Vale",
    "caption": "St John the Evangelist, West Vale. Nobody about, and the flash caught nothing moving."
  },
  "north-dean-mill.jpg": {
    "landmark": "North Dean Mill, West Vale",
    "caption": "North Dean Mill, West Vale. Nobody about, and the flash caught nothing moving."
  },
  "stainland-st-andrew.jpg": {
    "landmark": "St Andrew's Church, Stainland",
    "caption": "St Andrew's Church, Stainland. Nobody about, and the flash caught nothing moving."
  },
  "north-dean-wood.jpg": {
    "landmark": "North Dean Wood",
    "caption": "North Dean Wood. Nobody about, and the flash caught nothing moving."
  },
  "elland-park-wood.jpg": {
    "landmark": "Elland Park Wood",
    "caption": "Elland Park Wood. Nobody about, and the flash caught nothing moving."
  },
  "jerusalem-farm-woods.jpg": {
    "landmark": "Jerusalem Farm Woods",
    "caption": "Jerusalem Farm Woods. Nobody about, and the flash caught nothing moving."
  },
  "castle-carr.jpg": {
    "landmark": "Castle Carr",
    "caption": "Castle Carr. Nobody about, and the flash caught nothing moving."
  },
  "castle-hill-motte-sowerby.jpg": {
    "landmark": "Castle Hill Motte, Sowerby",
    "caption": "Castle Hill Motte, Sowerby. Nobody about, and the flash caught nothing moving."
  },
  "clay-house.jpg": {
    "landmark": "Clay House",
    "caption": "Clay House. Nobody about, and the flash caught nothing moving."
  },
  "barkisland-hall.jpg": {
    "landmark": "Barkisland Hall",
    "caption": "Barkisland Hall. Nobody about, and the flash caught nothing moving."
  },
  "the-howroyde.jpg": {
    "landmark": "The Howroyde",
    "caption": "The Howroyde. Nobody about, and the flash caught nothing moving."
  },
  "kershaw-house.jpg": {
    "landmark": "Kershaw House",
    "caption": "Kershaw House. Nobody about, and the flash caught nothing moving."
  },
  "ringstone-edge-reservoir.jpg": {
    "landmark": "Ringstone Edge Reservoir, Barkisland",
    "caption": "Ringstone Edge Reservoir, Barkisland. Nobody about, and the flash caught nothing moving."
  },
  "brighouse-st-martin.jpg": {
    "landmark": "St Martin's Church, Brighouse",
    "caption": "St Martin's Church, Brighouse. Nobody about, and the flash caught nothing moving."
  },
  "brighouse-masonic-hall.jpg": {
    "landmark": "Brighouse Masonic Hall (Assembly Rooms)",
    "caption": "Brighouse Masonic Hall (Assembly Rooms). Nobody about, and the flash caught nothing moving."
  },
  "brighouse-civic-hall.jpg": {
    "landmark": "Brighouse Civic Hall (old Town Hall)",
    "caption": "Brighouse Civic Hall (old Town Hall). Nobody about, and the flash caught nothing moving."
  },
  "perseverance-mill-brighouse.jpg": {
    "landmark": "Perseverance Mill, Brighouse",
    "caption": "Perseverance Mill, Brighouse. Nobody about, and the flash caught nothing moving."
  },
  "brighouse-cemetery.jpg": {
    "landmark": "Brighouse Cemetery",
    "caption": "Brighouse Cemetery. Nobody about, and the flash caught nothing moving."
  },
  "rastrick-st-matthew.jpg": {
    "landmark": "St Matthew's Church, Rastrick",
    "caption": "St Matthew's Church, Rastrick. Nobody about, and the flash caught nothing moving."
  },
  "rastrick-library.jpg": {
    "landmark": "Rastrick Library",
    "caption": "Rastrick Library. Nobody about, and the flash caught nothing moving."
  },
  "bradley-wood.jpg": {
    "landmark": "Bradley Wood",
    "caption": "Bradley Wood. Nobody about, and the flash caught nothing moving."
  },
  "kirklees-hall.jpg": {
    "landmark": "Kirklees Hall",
    "caption": "Kirklees Hall. Nobody about, and the flash caught nothing moving."
  },
  "huddersfield-freemasons-hall.jpg": {
    "landmark": "Huddersfield Freemasons' Hall",
    "caption": "Huddersfield Freemasons' Hall. Nobody about, and the flash caught nothing moving."
  },
  "huddersfield-library.jpg": {
    "landmark": "Huddersfield Library and Art Gallery",
    "caption": "Huddersfield Library and Art Gallery. Nobody about, and the flash caught nothing moving."
  },
  "huddersfield-st-peter.jpg": {
    "landmark": "St Peter's Parish Church, Huddersfield",
    "caption": "St Peter's Parish Church, Huddersfield. Nobody about, and the flash caught nothing moving."
  },
  "huddersfield-holy-trinity.jpg": {
    "landmark": "Holy Trinity Church, Huddersfield",
    "caption": "Holy Trinity Church, Huddersfield. Nobody about, and the flash caught nothing moving."
  },
  "huddersfield-st-patrick.jpg": {
    "landmark": "St Patrick's Church, Huddersfield",
    "caption": "St Patrick's Church, Huddersfield. Nobody about, and the flash caught nothing moving."
  },
  "huddersfield-st-thomas.jpg": {
    "landmark": "St Thomas's Church, Huddersfield",
    "caption": "St Thomas's Church, Huddersfield. Nobody about, and the flash caught nothing moving."
  },
  "edgerton-cemetery.jpg": {
    "landmark": "Edgerton Cemetery, Huddersfield",
    "caption": "Edgerton Cemetery, Huddersfield. Nobody about, and the flash caught nothing moving."
  },
  "birkby-st-john.jpg": {
    "landmark": "St John's Church, Birkby",
    "caption": "St John's Church, Birkby. Nobody about, and the flash caught nothing moving."
  },
  "priestroyd-mills.jpg": {
    "landmark": "Priestroyd Mills, Huddersfield",
    "caption": "Priestroyd Mills, Huddersfield. Nobody about, and the flash caught nothing moving."
  },
  "folly-hall-mill.jpg": {
    "landmark": "Folly Hall Mill, Huddersfield",
    "caption": "Folly Hall Mill, Huddersfield. Nobody about, and the flash caught nothing moving."
  },
  "larchfield-mills.jpg": {
    "landmark": "Larchfield Mills, Huddersfield",
    "caption": "Larchfield Mills, Huddersfield. Nobody about, and the flash caught nothing moving."
  },
  "lockwood-mechanics-institute.jpg": {
    "landmark": "Lockwood Mechanics' Institute",
    "caption": "Lockwood Mechanics' Institute. Nobody about, and the flash caught nothing moving."
  },
  "lockwood-methodist-church.jpg": {
    "landmark": "Lockwood Methodist Church",
    "caption": "Lockwood Methodist Church. Nobody about, and the flash caught nothing moving."
  },
  "newsome-mills.jpg": {
    "landmark": "Newsome Mills, Huddersfield",
    "caption": "Newsome Mills, Huddersfield. Nobody about, and the flash caught nothing moving."
  },
  "lindley-st-stephen.jpg": {
    "landmark": "St Stephen's Church, Lindley",
    "caption": "St Stephen's Church, Lindley. Nobody about, and the flash caught nothing moving."
  },
  "salendine-nook-baptist-chapel.jpg": {
    "landmark": "Salendine Nook Baptist Chapel",
    "caption": "Salendine Nook Baptist Chapel. Nobody about, and the flash caught nothing moving."
  },
  "longwood-st-mark.jpg": {
    "landmark": "St Mark's Church, Longwood",
    "caption": "St Mark's Church, Longwood. Nobody about, and the flash caught nothing moving."
  },
  "milnsbridge-st-luke.jpg": {
    "landmark": "Former Church of St Luke, Milnsbridge",
    "caption": "Former Church of St Luke, Milnsbridge. Nobody about, and the flash caught nothing moving."
  },
  "golcar-st-john.jpg": {
    "landmark": "St John's Church, Golcar",
    "caption": "St John's Church, Golcar. Nobody about, and the flash caught nothing moving."
  },
  "lowestwood-titanic-mill.jpg": {
    "landmark": "Lowestwood (Titanic) Mill, Linthwaite",
    "caption": "Lowestwood (Titanic) Mill, Linthwaite. Nobody about, and the flash caught nothing moving."
  },
  "linthwaite-christ-church.jpg": {
    "landmark": "Christ Church, Linthwaite",
    "caption": "Christ Church, Linthwaite. Nobody about, and the flash caught nothing moving."
  },
  "westwood-mills.jpg": {
    "landmark": "Westwood Mills, Linthwaite",
    "caption": "Westwood Mills, Linthwaite. Nobody about, and the flash caught nothing moving."
  },
  "honley-st-mary.jpg": {
    "landmark": "St Mary the Virgin, Honley",
    "caption": "St Mary the Virgin, Honley. Nobody about, and the flash caught nothing moving."
  },
  "almondbury-all-hallows.jpg": {
    "landmark": "All Hallows, Almondbury",
    "caption": "All Hallows, Almondbury. Nobody about, and the flash caught nothing moving."
  },
  "kirkheaton-st-john.jpg": {
    "landmark": "St John the Baptist, Kirkheaton",
    "caption": "St John the Baptist, Kirkheaton. Nobody about, and the flash caught nothing moving."
  },
  "bradley-st-thomas.jpg": {
    "landmark": "Former St Thomas's Church, Bradley",
    "caption": "Former St Thomas's Church, Bradley. Nobody about, and the flash caught nothing moving."
  },
  "armitage-bridge-st-paul.jpg": {
    "landmark": "St Paul's Church, Armitage Bridge",
    "caption": "St Paul's Church, Armitage Bridge. Nobody about, and the flash caught nothing moving."
  },
  "farnley-tyas-st-lucius.jpg": {
    "landmark": "St Lucius's Church, Farnley Tyas",
    "caption": "St Lucius's Church, Farnley Tyas. Nobody about, and the flash caught nothing moving."
  },
  "holmfirth-civic-hall.jpg": {
    "landmark": "Holmfirth Civic Hall",
    "caption": "Holmfirth Civic Hall. Nobody about, and the flash caught nothing moving."
  },
  "holmfirth-methodist-burial.jpg": {
    "landmark": "Holmfirth Methodist Burial Ground",
    "caption": "Holmfirth Methodist Burial Ground. Nobody about, and the flash caught nothing moving."
  },
  "bottoms-mill-holmfirth.jpg": {
    "landmark": "Bottoms Mill, Holmfirth",
    "caption": "Bottoms Mill, Holmfirth. Nobody about, and the flash caught nothing moving."
  },
  "victoria-mills-holmfirth.jpg": {
    "landmark": "Victoria Mills, Holmfirth",
    "caption": "Victoria Mills, Holmfirth. Nobody about, and the flash caught nothing moving."
  },
  "prickleden-mill.jpg": {
    "landmark": "Prickleden Mill",
    "caption": "Prickleden Mill. Nobody about, and the flash caught nothing moving."
  },
  "holmbridge-mill.jpg": {
    "landmark": "Holmbridge Mill",
    "caption": "Holmbridge Mill. Nobody about, and the flash caught nothing moving."
  },
  "hinchliffe-mill.jpg": {
    "landmark": "Hinchliffe Mill",
    "caption": "Hinchliffe Mill. Nobody about, and the flash caught nothing moving."
  },
  "meltham-st-bartholomew.jpg": {
    "landmark": "St Bartholomew's Church, Meltham",
    "caption": "St Bartholomew's Church, Meltham. Nobody about, and the flash caught nothing moving."
  },
  "holmbridge-st-david.jpg": {
    "landmark": "St David's Church, Holmbridge",
    "caption": "St David's Church, Holmbridge. Nobody about, and the flash caught nothing moving."
  },
  "hepworth-holy-trinity.jpg": {
    "landmark": "Holy Trinity Church, Hepworth",
    "caption": "Holy Trinity Church, Hepworth. Nobody about, and the flash caught nothing moving."
  },
  "thongsbridge-st-andrew.jpg": {
    "landmark": "St Andrew's Church, Thongsbridge",
    "caption": "St Andrew's Church, Thongsbridge. Nobody about, and the flash caught nothing moving."
  },
  "netherthong-all-saints.jpg": {
    "landmark": "All Saints' Church, Netherthong",
    "caption": "All Saints' Church, Netherthong. Nobody about, and the flash caught nothing moving."
  },
  "upperthong-st-john.jpg": {
    "landmark": "St John's Church, Upperthong",
    "caption": "St John's Church, Upperthong. Nobody about, and the flash caught nothing moving."
  },
  "wilshaw-st-mary.jpg": {
    "landmark": "St Mary's Church, Wilshaw",
    "caption": "St Mary's Church, Wilshaw. Nobody about, and the flash caught nothing moving."
  },
  "brockholes-methodist.jpg": {
    "landmark": "Brockholes Methodist Church",
    "caption": "Brockholes Methodist Church. Nobody about, and the flash caught nothing moving."
  },
  "wooldale-methodist.jpg": {
    "landmark": "Wooldale Methodist Church",
    "caption": "Wooldale Methodist Church. Nobody about, and the flash caught nothing moving."
  },
  "kirkburton-masonic-hall.jpg": {
    "landmark": "Kirkburton Masonic Hall",
    "caption": "Kirkburton Masonic Hall. Nobody about, and the flash caught nothing moving."
  },
  "brookfield-mills-kirkburton.jpg": {
    "landmark": "Brookfield Mills, Kirkburton",
    "caption": "Brookfield Mills, Kirkburton. Nobody about, and the flash caught nothing moving."
  },
  "shepley-st-paul.jpg": {
    "landmark": "St Paul's Church, Shepley",
    "caption": "St Paul's Church, Shepley. Nobody about, and the flash caught nothing moving."
  },
  "shelley-methodist.jpg": {
    "landmark": "Shelley Methodist Church",
    "caption": "Shelley Methodist Church. Nobody about, and the flash caught nothing moving."
  },
  "denby-dale-methodist.jpg": {
    "landmark": "Denby Dale Methodist Church",
    "caption": "Denby Dale Methodist Church. Nobody about, and the flash caught nothing moving."
  },
  "emley-st-michael.jpg": {
    "landmark": "St Michael's Church, Emley",
    "caption": "St Michael's Church, Emley. Nobody about, and the flash caught nothing moving."
  },
  "skelmanthorpe-methodist.jpg": {
    "landmark": "Skelmanthorpe Methodist Church",
    "caption": "Skelmanthorpe Methodist Church. Nobody about, and the flash caught nothing moving."
  },
  "skelmanthorpe-cemetery.jpg": {
    "landmark": "Skelmanthorpe Cemetery",
    "caption": "Skelmanthorpe Cemetery. Nobody about, and the flash caught nothing moving."
  },
  "barncliffe-mills-shepley.jpg": {
    "landmark": "Barncliffe Mills, Shepley",
    "caption": "Barncliffe Mills, Shepley. Nobody about, and the flash caught nothing moving."
  },
  "mirfield-st-mary.jpg": {
    "landmark": "St Mary the Virgin, Mirfield",
    "caption": "St Mary the Virgin, Mirfield. Nobody about, and the flash caught nothing moving."
  },
  "mirfield-st-paul.jpg": {
    "landmark": "St Paul's Church, Mirfield",
    "caption": "St Paul's Church, Mirfield. Nobody about, and the flash caught nothing moving."
  },
  "holme-bank-mills-mirfield.jpg": {
    "landmark": "Holme Bank Mills, Mirfield",
    "caption": "Holme Bank Mills, Mirfield. Nobody about, and the flash caught nothing moving."
  },
  "dewsbury-town-hall.jpg": {
    "landmark": "Dewsbury Town Hall",
    "caption": "Dewsbury Town Hall. Nobody about, and the flash caught nothing moving."
  },
  "dewsbury-cemetery.jpg": {
    "landmark": "Dewsbury Cemetery",
    "caption": "Dewsbury Cemetery. Nobody about, and the flash caught nothing moving."
  },
  "thornhill-st-michael.jpg": {
    "landmark": "St Michael and All Angels, Thornhill",
    "caption": "St Michael and All Angels, Thornhill. Nobody about, and the flash caught nothing moving."
  },
  "ravensthorpe-st-john.jpg": {
    "landmark": "St John the Evangelist, Ravensthorpe",
    "caption": "St John the Evangelist, Ravensthorpe. Nobody about, and the flash caught nothing moving."
  },
  "calderwharf-mills-ravensthorpe.jpg": {
    "landmark": "Calderwharf Mills, Ravensthorpe",
    "caption": "Calderwharf Mills, Ravensthorpe. Nobody about, and the flash caught nothing moving."
  },
  "batley-all-saints.jpg": {
    "landmark": "All Saints' Church, Batley",
    "caption": "All Saints' Church, Batley. Nobody about, and the flash caught nothing moving."
  },
  "batley-town-hall.jpg": {
    "landmark": "Batley Town Hall",
    "caption": "Batley Town Hall. Nobody about, and the flash caught nothing moving."
  },
  "batley-cemetery.jpg": {
    "landmark": "Batley Cemetery",
    "caption": "Batley Cemetery. Nobody about, and the flash caught nothing moving."
  },
  "holy-trinity-batley-carr.jpg": {
    "landmark": "Holy Trinity Church, Batley Carr",
    "caption": "Holy Trinity Church, Batley Carr. Nobody about, and the flash caught nothing moving."
  },
  "heckmondwike-urc.jpg": {
    "landmark": "Heckmondwike United Reformed Church",
    "caption": "Heckmondwike United Reformed Church. Nobody about, and the flash caught nothing moving."
  },
  "heckmondwike-cemetery.jpg": {
    "landmark": "Heckmondwike Cemetery",
    "caption": "Heckmondwike Cemetery. Nobody about, and the flash caught nothing moving."
  },
  "brookroyd-mills-heckmondwike.jpg": {
    "landmark": "Brookroyd Mills, Heckmondwike",
    "caption": "Brookroyd Mills, Heckmondwike. Nobody about, and the flash caught nothing moving."
  },
  "bradford-city-hall.jpg": {
    "landmark": "Bradford City Hall",
    "caption": "Bradford City Hall. Nobody about, and the flash caught nothing moving."
  },
  "listers-mill-manningham.jpg": {
    "landmark": "Lister's Mill (Manningham Mills)",
    "caption": "Lister's Mill (Manningham Mills). Nobody about, and the flash caught nothing moving."
  },
  "salts-mill-saltaire.jpg": {
    "landmark": "Salts Mill, Saltaire",
    "caption": "Salts Mill, Saltaire. Nobody about, and the flash caught nothing moving."
  },
  "undercliffe-cemetery.jpg": {
    "landmark": "Undercliffe Cemetery",
    "caption": "Undercliffe Cemetery. Nobody about, and the flash caught nothing moving."
  },
  "st-georges-hall-bradford.jpg": {
    "landmark": "St George's Hall, Bradford",
    "caption": "St George's Hall, Bradford. Nobody about, and the flash caught nothing moving."
  },
  "little-germany-bradford.jpg": {
    "landmark": "Little Germany, Bradford",
    "caption": "Little Germany, Bradford. Nobody about, and the flash caught nothing moving."
  },
  "bradford-masonic-hall.jpg": {
    "landmark": "Bradford Masonic Hall",
    "caption": "Bradford Masonic Hall. Nobody about, and the flash caught nothing moving."
  },
  "beaumont-park.jpg": {
    "landmark": "Beaumont Park (Dungeon Wood)",
    "caption": "Beaumont Park (Dungeon Wood). Nobody about, and the flash caught nothing moving."
  },
  "grimescar-woods.jpg": {
    "landmark": "Grimescar Woods",
    "caption": "Grimescar Woods. Nobody about, and the flash caught nothing moving."
  },
  "hill-house-castle-huddersfield.jpg": {
    "landmark": "Hill House Castle",
    "caption": "Hill House Castle. Nobody about, and the flash caught nothing moving."
  },
  "woodsome-hall.jpg": {
    "landmark": "Woodsome Hall",
    "caption": "Woodsome Hall. Nobody about, and the flash caught nothing moving."
  },
  "fixby-hall.jpg": {
    "landmark": "Fixby Hall",
    "caption": "Fixby Hall. Nobody about, and the flash caught nothing moving."
  },
  "ravensknowle-hall.jpg": {
    "landmark": "Ravensknowle Hall",
    "caption": "Ravensknowle Hall. Nobody about, and the flash caught nothing moving."
  },
  "emley-moor-transmitting-station.jpg": {
    "landmark": "Emley Moor Transmitting Station",
    "caption": "Emley Moor Transmitting Station. Nobody about, and the flash caught nothing moving."
  },
  "dumb-steeple-cooper-bridge.jpg": {
    "landmark": "The Dumb Steeple",
    "caption": "The Dumb Steeple. Nobody about, and the flash caught nothing moving."
  },
  "hagg-wood-holmfirth.jpg": {
    "landmark": "Hagg Wood, Holmfirth",
    "caption": "Hagg Wood, Holmfirth. Nobody about, and the flash caught nothing moving."
  },
  "honley-wood.jpg": {
    "landmark": "Honley Wood",
    "caption": "Honley Wood. Nobody about, and the flash caught nothing moving."
  },
  "holme-styes-wood.jpg": {
    "landmark": "Holme Styes Wood",
    "caption": "Holme Styes Wood. Nobody about, and the flash caught nothing moving."
  },
  "shepley-mill-wood.jpg": {
    "landmark": "Shepley Mill Wood",
    "caption": "Shepley Mill Wood. Nobody about, and the flash caught nothing moving."
  },
  "deffer-wood.jpg": {
    "landmark": "Deffer Wood",
    "caption": "Deffer Wood. Nobody about, and the flash caught nothing moving."
  },
  "crow-nest-woods-dewsbury.jpg": {
    "landmark": "Crow Nest Park Woods, Dewsbury",
    "caption": "Crow Nest Park Woods, Dewsbury. Nobody about, and the flash caught nothing moving."
  },
  "sparrow-wood.jpg": {
    "landmark": "Sparrow Wood",
    "caption": "Sparrow Wood. Nobody about, and the flash caught nothing moving."
  },
  "community-of-the-resurrection.jpg": {
    "landmark": "Community of the Resurrection, Mirfield",
    "caption": "Community of the Resurrection, Mirfield. Nobody about, and the flash caught nothing moving."
  },
  "bagshaw-museum.jpg": {
    "landmark": "Bagshaw Museum, Batley",
    "caption": "Bagshaw Museum, Batley. Nobody about, and the flash caught nothing moving."
  },
  "old-thornhill-hall.jpg": {
    "landmark": "Old Thornhill Hall",
    "caption": "Old Thornhill Hall. Nobody about, and the flash caught nothing moving."
  },
  "bolling-hall.jpg": {
    "landmark": "Bolling Hall",
    "caption": "Bolling Hall. Nobody about, and the flash caught nothing moving."
  },
  "longley-old-hall.jpg": {
    "landmark": "Longley Old Hall, Newsome",
    "caption": "Longley Old Hall, Newsome. Nobody about, and the flash caught nothing moving."
  },
  "bilberry-reservoir.jpg": {
    "landmark": "Bilberry Reservoir, Holme",
    "caption": "Bilberry Reservoir, Holme. Nobody about, and the flash caught nothing moving."
  },
  "clayton-west-all-saints.jpg": {
    "landmark": "All Saints' Church, Clayton West",
    "caption": "All Saints' Church, Clayton West. Nobody about, and the flash caught nothing moving."
  },
  "red-house-gomersal.jpg": {
    "landmark": "Red House, Gomersal",
    "caption": "Red House, Gomersal. Nobody about, and the flash caught nothing moving."
  },
  "birstall-st-peter.jpg": {
    "landmark": "St Peter's Church, Birstall",
    "caption": "St Peter's Church, Birstall. Nobody about, and the flash caught nothing moving."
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
  "b-heptonstall-st-thomas": "heptonstall-st-thomas.jpg",
  "b-gibson-mill": "gibson-mill-hardcastle-crags.jpg",
  "p-hardcastle-crags": "hardcastle-crags.jpg",
  "b-todmorden-town-hall": "todmorden-town-hall.jpg",
  "p-stoodley-pike-monument": "stoodley-pike.jpg",
  "b-piece-hall": "halifax-piece-hall.jpg",
  "p-wainhouse-tower": "wainhouse-tower.jpg",
  "p-shibden-hall": "shibden-hall.jpg",
  "b-ripponden-st-bartholomew": "ripponden-st-bartholomew.jpg",
  "b-luddenden-st-mary": "luddenden-st-mary.jpg",
  "b-brighouse-town-hall": "brighouse-town-hall.jpg",
  "b-brighouse-civic-hall": "brighouse-civic-hall.jpg",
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
  "h-smith-house-lightcliffe": "halifax-smith-house.jpg",
  "b-heptonstall-slack-baptist-chapel": "heptonstall-slack-baptist-chapel.jpg",
  "b-heptonstall-baptist-cemetery": "heptonstall-baptist-cemetery.jpg",
  "b-mytholm-st-james": "mytholm-st-james.jpg",
  "b-heptonstall-methodist-chapel": "heptonstall-methodist-chapel.jpg",
  "b-nutclough-mill": "nutclough-mill.jpg",
  "b-pecket-well-mill": "pecket-well-mill.jpg",
  "b-old-town-mill": "old-town-mill.jpg",
  "b-hebden-bridge-town-hall": "hebden-bridge-town-hall.jpg",
  "b-bridge-mill-hebden-bridge": "bridge-mill-hebden-bridge.jpg",
  "b-cragg-vale-st-john": "cragg-vale-st-john.jpg",
  "b-mytholmroyd-st-michael": "mytholmroyd-st-michael.jpg",
  "p-colden-clough": "colden-clough.jpg",
  "p-greenwood-lee": "greenwood-lee.jpg",
  "h-widdop-reservoir": "widdop-reservoir.jpg",
  "b-cornholme-st-michael": "cornholme-st-michael.jpg",
  "b-todmorden-christ-church": "todmorden-christ-church.jpg",
  "b-todmorden-unitarian-church": "todmorden-unitarian-church.jpg",
  "b-todmorden-st-mary": "todmorden-st-mary.jpg",
  "b-todmorden-masonic-hall": "todmorden-masonic-hall.jpg",
  "b-cross-stone-st-paul": "cross-stone-st-paul.jpg",
  "p-dobroyd-castle": "dobroyd-castle.jpg",
  "p-stansfield-hall-todmorden": "stansfield-hall-todmorden.jpg",
  "h-bridestones-todmorden": "bridestones-todmorden.jpg",
  "b-oats-royd-mill": "oats-royd-mill.jpg",
  "b-rishworth-new-mill": "rishworth-new-mill.jpg",
  "b-mill-bank-old-water-mill": "mill-bank-old-water-mill.jpg",
  "b-sowerby-st-peter": "sowerby-st-peter.jpg",
  "b-sowerby-bridge-cemetery": "sowerby-bridge-cemetery.jpg",
  "b-barkisland-christ-church": "barkisland-christ-church.jpg",
  "b-st-george-hullen-edge": "st-george-hullen-edge.jpg",
  "b-sowerby-bridge-old-town-hall": "sowerby-bridge-old-town-hall.jpg",
  "b-greenups-mill": "greenups-mill.jpg",
  "b-sowerby-bridge-christ-church": "sowerby-bridge-christ-church.jpg",
  "b-elland-st-mary": "elland-st-mary.jpg",
  "b-elland-old-town-hall": "elland-old-town-hall.jpg",
  "b-exchange-mill-elland": "exchange-mill-elland.jpg",
  "b-greetland-st-thomas": "greetland-st-thomas.jpg",
  "b-west-vale-st-john": "west-vale-st-john.jpg",
  "b-north-dean-mill": "north-dean-mill.jpg",
  "b-stainland-st-andrew": "stainland-st-andrew.jpg",
  "p-north-dean-wood": "north-dean-wood.jpg",
  "p-elland-park-wood": "elland-park-wood.jpg",
  "p-jerusalem-farm-woods": "jerusalem-farm-woods.jpg",
  "p-castle-carr": "castle-carr.jpg",
  "p-castle-hill-motte-sowerby": "castle-hill-motte-sowerby.jpg",
  "p-clay-house": "clay-house.jpg",
  "p-barkisland-hall": "barkisland-hall.jpg",
  "p-the-howroyde": "the-howroyde.jpg",
  "p-kershaw-house": "kershaw-house.jpg",
  "h-ringstone-edge-reservoir": "ringstone-edge-reservoir.jpg",
  "b-brighouse-st-martin": "brighouse-st-martin.jpg",
  "b-brighouse-masonic-hall": "brighouse-masonic-hall.jpg",
  "b-perseverance-mill-brighouse": "perseverance-mill-brighouse.jpg",
  "b-brighouse-cemetery": "brighouse-cemetery.jpg",
  "b-rastrick-st-matthew": "rastrick-st-matthew.jpg",
  "b-rastrick-library": "rastrick-library.jpg",
  "p-bradley-wood": "bradley-wood.jpg",
  "p-kirklees-hall": "kirklees-hall.jpg",
  "b-huddersfield-freemasons-hall": "huddersfield-freemasons-hall.jpg",
  "b-huddersfield-library": "huddersfield-library.jpg",
  "b-huddersfield-st-peter": "huddersfield-st-peter.jpg",
  "b-huddersfield-holy-trinity": "huddersfield-holy-trinity.jpg",
  "b-huddersfield-st-patrick": "huddersfield-st-patrick.jpg",
  "b-huddersfield-st-thomas": "huddersfield-st-thomas.jpg",
  "b-edgerton-cemetery": "edgerton-cemetery.jpg",
  "b-birkby-st-john": "birkby-st-john.jpg",
  "b-priestroyd-mills": "priestroyd-mills.jpg",
  "b-folly-hall-mill": "folly-hall-mill.jpg",
  "b-larchfield-mills": "larchfield-mills.jpg",
  "b-lockwood-mechanics-institute": "lockwood-mechanics-institute.jpg",
  "b-lockwood-methodist-church": "lockwood-methodist-church.jpg",
  "b-newsome-mills": "newsome-mills.jpg",
  "b-lindley-st-stephen": "lindley-st-stephen.jpg",
  "b-salendine-nook-baptist-chapel": "salendine-nook-baptist-chapel.jpg",
  "b-longwood-st-mark": "longwood-st-mark.jpg",
  "b-milnsbridge-st-luke": "milnsbridge-st-luke.jpg",
  "b-golcar-st-john": "golcar-st-john.jpg",
  "b-lowestwood-titanic-mill": "lowestwood-titanic-mill.jpg",
  "b-linthwaite-christ-church": "linthwaite-christ-church.jpg",
  "b-westwood-mills": "westwood-mills.jpg",
  "b-honley-st-mary": "honley-st-mary.jpg",
  "b-almondbury-all-hallows": "almondbury-all-hallows.jpg",
  "b-kirkheaton-st-john": "kirkheaton-st-john.jpg",
  "b-bradley-st-thomas": "bradley-st-thomas.jpg",
  "b-armitage-bridge-st-paul": "armitage-bridge-st-paul.jpg",
  "b-farnley-tyas-st-lucius": "farnley-tyas-st-lucius.jpg",
  "b-holmfirth-civic-hall": "holmfirth-civic-hall.jpg",
  "b-holmfirth-methodist-burial": "holmfirth-methodist-burial.jpg",
  "b-bottoms-mill-holmfirth": "bottoms-mill-holmfirth.jpg",
  "b-victoria-mills-holmfirth": "victoria-mills-holmfirth.jpg",
  "b-prickleden-mill": "prickleden-mill.jpg",
  "b-holmbridge-mill": "holmbridge-mill.jpg",
  "b-hinchliffe-mill": "hinchliffe-mill.jpg",
  "b-meltham-st-bartholomew": "meltham-st-bartholomew.jpg",
  "b-holmbridge-st-david": "holmbridge-st-david.jpg",
  "b-hepworth-holy-trinity": "hepworth-holy-trinity.jpg",
  "b-thongsbridge-st-andrew": "thongsbridge-st-andrew.jpg",
  "b-netherthong-all-saints": "netherthong-all-saints.jpg",
  "b-upperthong-st-john": "upperthong-st-john.jpg",
  "b-wilshaw-st-mary": "wilshaw-st-mary.jpg",
  "b-brockholes-methodist": "brockholes-methodist.jpg",
  "b-wooldale-methodist": "wooldale-methodist.jpg",
  "b-kirkburton-masonic-hall": "kirkburton-masonic-hall.jpg",
  "b-brookfield-mills-kirkburton": "brookfield-mills-kirkburton.jpg",
  "b-shepley-st-paul": "shepley-st-paul.jpg",
  "b-shelley-methodist": "shelley-methodist.jpg",
  "b-denby-dale-methodist": "denby-dale-methodist.jpg",
  "b-emley-st-michael": "emley-st-michael.jpg",
  "b-skelmanthorpe-methodist": "skelmanthorpe-methodist.jpg",
  "b-skelmanthorpe-cemetery": "skelmanthorpe-cemetery.jpg",
  "b-barncliffe-mills-shepley": "barncliffe-mills-shepley.jpg",
  "b-mirfield-st-mary": "mirfield-st-mary.jpg",
  "b-mirfield-st-paul": "mirfield-st-paul.jpg",
  "b-holme-bank-mills-mirfield": "holme-bank-mills-mirfield.jpg",
  "b-dewsbury-town-hall": "dewsbury-town-hall.jpg",
  "b-dewsbury-cemetery": "dewsbury-cemetery.jpg",
  "b-thornhill-st-michael": "thornhill-st-michael.jpg",
  "b-ravensthorpe-st-john": "ravensthorpe-st-john.jpg",
  "b-calderwharf-mills-ravensthorpe": "calderwharf-mills-ravensthorpe.jpg",
  "b-batley-all-saints": "batley-all-saints.jpg",
  "b-batley-town-hall": "batley-town-hall.jpg",
  "b-batley-cemetery": "batley-cemetery.jpg",
  "b-holy-trinity-batley-carr": "holy-trinity-batley-carr.jpg",
  "b-heckmondwike-urc": "heckmondwike-urc.jpg",
  "b-heckmondwike-cemetery": "heckmondwike-cemetery.jpg",
  "b-brookroyd-mills-heckmondwike": "brookroyd-mills-heckmondwike.jpg",
  "b-bradford-city-hall": "bradford-city-hall.jpg",
  "b-listers-mill-manningham": "listers-mill-manningham.jpg",
  "b-salts-mill-saltaire": "salts-mill-saltaire.jpg",
  "b-undercliffe-cemetery": "undercliffe-cemetery.jpg",
  "b-st-georges-hall-bradford": "st-georges-hall-bradford.jpg",
  "b-little-germany-bradford": "little-germany-bradford.jpg",
  "b-bradford-masonic-hall": "bradford-masonic-hall.jpg",
  "p-beaumont-park": "beaumont-park.jpg",
  "p-grimescar-woods": "grimescar-woods.jpg",
  "p-hill-house-castle-huddersfield": "hill-house-castle-huddersfield.jpg",
  "p-woodsome-hall": "woodsome-hall.jpg",
  "p-fixby-hall": "fixby-hall.jpg",
  "p-ravensknowle-hall": "ravensknowle-hall.jpg",
  "p-emley-moor-transmitting-station": "emley-moor-transmitting-station.jpg",
  "p-dumb-steeple-cooper-bridge": "dumb-steeple-cooper-bridge.jpg",
  "p-hagg-wood-holmfirth": "hagg-wood-holmfirth.jpg",
  "p-honley-wood": "honley-wood.jpg",
  "p-holme-styes-wood": "holme-styes-wood.jpg",
  "p-shepley-mill-wood": "shepley-mill-wood.jpg",
  "p-deffer-wood": "deffer-wood.jpg",
  "p-crow-nest-woods-dewsbury": "crow-nest-woods-dewsbury.jpg",
  "p-sparrow-wood": "sparrow-wood.jpg",
  "p-community-of-the-resurrection": "community-of-the-resurrection.jpg",
  "p-bagshaw-museum": "bagshaw-museum.jpg",
  "p-old-thornhill-hall": "old-thornhill-hall.jpg",
  "p-bolling-hall": "bolling-hall.jpg",
  "h-longley-old-hall": "longley-old-hall.jpg",
  "h-bilberry-reservoir": "bilberry-reservoir.jpg",
  "h-clayton-west-all-saints": "clayton-west-all-saints.jpg",
  "h-red-house-gomersal": "red-house-gomersal.jpg",
  "h-birstall-st-peter": "birstall-st-peter.jpg"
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
