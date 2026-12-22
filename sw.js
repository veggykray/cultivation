// Tiny app shell. Relative URLs so the same worker serves
// https://veggykray.github.io/cultivation/ and a local /.
const CACHE = 'cultivation-phone-51';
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
  './js/sfx.js',
  './js/dispatch.js',
  './js/vehicles.js',
  './js/travel.js',
  './js/leaders.js',
  './js/weapons.js',
  './js/properties.js',
  './js/pace.js',
  './js/crew.js',
  './js/output.js',
  './js/turf.js',
  './js/hidden.js',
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
