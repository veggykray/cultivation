// Tiny app shell. Relative URLs so the same worker serves
// https://veggykray.github.io/cultivation/ and a local /.
const CACHE = 'cultivation-phone-67';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './data/portraits.json',
  './data/geo.json',
  './data/hidden-spots.json',
  './js/app.js',
  './js/config.js',
  './js/engine.js',
  './js/flavour.js',
  './js/game.js',
  './js/map.js',
  './js/cartography.js',
  './js/migrate.js',
  './js/art.js',
  './js/portraits.js',
  './js/animated.js',
  './js/memdb.js',
  './js/admin.js',
  './js/rivals.js',
  './js/parish.js',
  './js/parish-ui.js',
  './js/halls.js',
  './js/towns.js',
  './js/landmarks.js',
  './js/orders.js',
  './js/faiths.js',
  './js/save.js',
  './js/music.js',
  './js/theme.js',
  './js/sfx.js',
  './js/prefs.js',
  './js/dispatch.js',
  './js/vehicles.js',
  './js/travel.js',
  './js/leaders.js',
  './js/weapons.js',
  './js/spirits.js',
  './js/properties.js',
  './js/pace.js',
  './js/crew.js',
  './js/output.js',
  './js/jobs.js',
  './js/turf.js',
  './js/hidden.js',
  './js/fog.js',
  './assets/properties/allotment-shed.jpg',
  './assets/properties/lockup-garage.jpg',
  './assets/properties/static-caravan.jpg',
  './assets/properties/moorland-yurt.jpg',
  './assets/properties/back-to-back-terrace.jpg',
  './assets/properties/methodist-chapel.jpg',
  './assets/properties/pennine-farmhouse.jpg',
  './assets/properties/west-riding-manor.jpg',
  './assets/weapons/snooker-cue.jpg',
  './assets/weapons/mill-crowbar.jpg',
  './assets/weapons/sheffield-knife.jpg',
  './assets/weapons/yorkshire-billhook.jpg',
  './assets/weapons/webley-air-pistol.jpg',
  './assets/weapons/farm-shotgun.jpg',
  './assets/weapons/hymn-books.jpg',
  './assets/weapons/loudhailer.jpg',
  './assets/weapons/collection-plate.jpg',
  './assets/weapons/gestetner.jpg',
  './assets/weapons/dowsing-rods.jpg',
  './assets/weapons/pendulum-candles.jpg',
  './assets/weapons/grimoire.jpg',
  './assets/weapons/os-sheets.jpg',
  './assets/weapons/brass-compass.jpg',
  './assets/weapons/binoculars.jpg',
  './assets/weapons/theodolite.jpg',
  './assets/weapons/donkey-jacket.jpg',
  './assets/weapons/dog-collar.jpg',
  './assets/weapons/sunday-overcoat.jpg',
  './assets/weapons/hessian-sack.jpg',
  './assets/weapons/canvas-holdall.jpg',
  './assets/weapons/roof-rack.jpg',
  './assets/weapons/hobnail-boots.jpg',
  './assets/weapons/flask-thermos.jpg',
  './assets/weapons/waxed-jacket.jpg',
  './assets/weapons/first-aid-tin.jpg',
  './assets/weapons/tea-urn.jpg',
  './assets/weapons/blankets.jpg',
  './assets/weapons/ouija-board.jpg',
  './assets/spirits/mally-dunne.jpg',
  './assets/spirits/calder-watcher.jpg',
  './assets/spirits/surveyor-hirst.jpg',
  './assets/spirits/mrs-kettle.jpg',
  './assets/spirits/saddleworth-bound.jpg',
  './assets/spirits/wessenden-overflow.jpg',
  './assets/spirits/pell-vestry.jpg',
  './assets/vehicles/raleigh-twenty.jpg',
  './assets/vehicles/dawes-tandem.jpg',
  './assets/vehicles/puch-maxi.jpg',
  './assets/vehicles/bsa-sidecar.jpg',
  './assets/vehicles/reliant-robin.jpg',
  './assets/vehicles/bond-bug.jpg',
  './assets/vehicles/milk-float.jpg',
  './assets/vehicles/austin-allegro.jpg',
  './assets/vehicles/morris-marina.jpg',
  './assets/vehicles/bedford-cf-tannoy.jpg',
  './assets/vehicles/ford-transit-mk1.jpg',
  './assets/vehicles/land-rover-s3.jpg',
  './assets/vehicles/ford-cortina-mk3.jpg',
  './assets/vehicles/rover-p6-v8.jpg',
  './assets/vehicles/daimler-hearse.jpg',
  './assets/vehicles/bedford-val-coach.jpg',
  './assets/leaders/arthur-sutcliffe.jpg',
  './assets/leaders/brenda-crabtree.jpg',
  './assets/leaders/colin-ackroyd.jpg',
  './assets/leaders/doreen-pickles.jpg',
  './assets/leaders/gareth-helliwell.jpg',
  './assets/leaders/valerie-greenwood.jpg',
  './assets/leaders/malcolm-bairstow.jpg',
  './assets/leaders/jean-earnshaw.jpg',
  './assets/leaders/trevor-priestley.jpg',
  './assets/leaders/mavis-haigh.jpg',
  './assets/leaders/norman-clegg.jpg',
  './assets/leaders/sylvia-broadbent.jpg',
  './assets/backdrops/yorkshire-alley.jpg',
  './assets/backdrops/yorkshire-graveyard.jpg',
  './assets/backdrops/yorkshire-woods.jpg',
  './assets/backdrops/yorkshire-canal.jpg',
  './assets/backdrops/yorkshire-hall.jpg',
  './assets/backdrops/yorkshire-moor.jpg',
  './assets/backdrops/yorkshire-church.jpg',
  './assets/backdrops/yorkshire-mill.jpg',
  './assets/backdrops/yorkshire-town-hall.jpg',
  './assets/backdrops/yorkshire-masonic.jpg',
  './assets/backdrops/yorkshire-castle.jpg',
  './assets/backdrops/yorkshire-manor.jpg',
  './assets/textures/newsprint-filthy-1.jpg',
  './assets/textures/newsprint-filthy-2.jpg',
  './assets/textures/desk-filthy-kraft.jpg',
  './assets/textures/card-manila.jpg',
  './assets/textures/card-oxblood.jpg',
  './assets/textures/newsprint-uv-1.jpg',
  './assets/textures/newsprint-uv-2.jpg',
  './assets/textures/desk-uv.jpg',
  './assets/textures/card-manila-uv.jpg',
  './assets/textures/card-oxblood-uv.jpg',
  './assets/textures/uv-spatter-1.png',
  './assets/textures/uv-spatter-2.png',
  './assets/textures/uv-spatter-3.png',
  './assets/textures/masking-tape.png',
  './assets/ui/coin-heads.png',
  './assets/ui/coin-tails.png',
  './assets/ui/parish-board.jpg',
  './assets/ui/blood-splat.png',
  './assets/icons/devotion.png',
  './assets/icons/charm.png',
  './assets/icons/menace.png',
  './assets/icons/occult.png',
  './assets/icons/cash.png',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.destination === 'audio' || url.pathname.endsWith('.mp3')) return;
  if (req.destination === 'video' || url.pathname.endsWith('.mp4')) return;
  const image = req.destination === 'image' || url.pathname.endsWith('.webp') || url.pathname.endsWith('.png') || url.pathname.endsWith('.jpg') || url.pathname.endsWith('.jpeg');
  if (image) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    }));
    return;
  }
  event.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(cache => cache.put(req, copy));
    }
    return res;
  }).catch(() => caches.match(req).then(hit => hit || caches.match('./index.html'))));
});
