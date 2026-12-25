// Nine town garages. Each keeps two specialist motors off the yard book
// until the party actually stands on that forecourt.
import { zoneById } from './towns.js';

export const GARAGE_SCHEMA = 1;

export const TOWN_GARAGES = [
  {
    id: 'garage-halifax',
    zoneId: 'halifax',
    name: "Crossley's Forecourt",
    town: 'Halifax',
    E: 408214,
    N: 424968,
    blurb: 'A wet concrete apron behind the old Crossley works. Two motors sit under a torn tarpaulin, and nobody asks for a receipt.',
    vehicleIds: ['triumph-bonneville', 'ford-capri-mk1'],
  },
  {
    id: 'garage-huddersfield',
    zoneId: 'huddersfield',
    name: 'Colne Side Motors',
    town: 'Huddersfield',
    E: 413612,
    N: 416892,
    blurb: 'A lock-up on the Colne bank, with a paraffin stove and a ledger that still uses pounds, shillings, and a question mark.',
    vehicleIds: ['mini-clubman-estate', 'jaguar-xj6-s1'],
  },
  {
    id: 'garage-hebden',
    zoneId: 'hebden',
    name: 'Calder Bridge Lock-Up',
    town: 'Hebden Bridge',
    E: 399368,
    N: 427286,
    blurb: 'A stone lock-up by the packhorse bridge. The doors stick, the roof drips, and two vans wait as if the last delivery never came back.',
    vehicleIds: ['citroen-2cv-van', 'vw-type2-camper'],
  },
  {
    id: 'garage-todmorden',
    zoneId: 'todmorden',
    name: 'Canal Basin Breakers',
    town: 'Todmorden',
    E: 393628,
    N: 424392,
    blurb: 'Breakers’ yard on the canal basin. The crane is seized, the kettle is on, and two working motors have been kept back from the torch.',
    vehicleIds: ['morris-minor-van', 'bedford-tk-lorry'],
  },
  {
    id: 'garage-brighouse',
    zoneId: 'brighouse',
    name: 'Rastrick Hill Autos',
    town: 'Rastrick',
    E: 413968,
    N: 421718,
    blurb: 'A hillside workshop above the Calder. The ramp is homemade, the tea is stewed, and two saloons are priced as if the hill were optional.',
    vehicleIds: ['hillman-imp', 'vauxhall-victor-fe'],
  },
  {
    id: 'garage-sowerby',
    zoneId: 'sowerby',
    name: 'Wharf Arches Garage',
    town: 'Sowerby Bridge',
    E: 405176,
    N: 423176,
    blurb: 'A workshop under the canal arches. Drips keep time, a kettle lives on the bench, and two motors wait where the towpath turns inland.',
    vehicleIds: ['commer-pb-icecream', 'austin-fx4-taxi'],
  },
  {
    id: 'garage-holmfirth',
    zoneId: 'holmfirth',
    name: 'Holme Valley Commercials',
    town: 'Holmfirth',
    E: 414286,
    N: 408328,
    blurb: 'A commercial yard by the Holme. Mud on the gate, a dog that does not get up, and two motors that know the lanes better than the A roads.',
    vehicleIds: ['massey-ferguson-135', 'range-rover-classic'],
  },
  {
    id: 'garage-kirkburton',
    zoneId: 'kirkburton',
    name: 'Denby Dale Shed & Spares',
    town: 'Denby Dale',
    E: 422548,
    N: 408418,
    blurb: 'A corrugated shed of spares and unfinished jobs. Two working motors stand at the back, priced as if the pie contest never ended.',
    vehicleIds: ['austin-j4-van', 'karrier-bantam-tipper'],
  },
  {
    id: 'garage-dewsbury',
    zoneId: 'dewsbury',
    name: 'Mirfield Slipway Motors',
    town: 'Mirfield',
    E: 420168,
    N: 419748,
    blurb: 'A slipway yard on the Calder at Mirfield. The rails are green, the office is a caravan, and two motors wait above the waterline.',
    vehicleIds: ['triumph-stag', 'leyland-national-bus'],
  },
];

const GARAGE_BY_ID = new Map(TOWN_GARAGES.map(g => [g.id, g]));
const GARAGE_BY_VEHICLE = new Map();
for (const g of TOWN_GARAGES) for (const id of g.vehicleIds) GARAGE_BY_VEHICLE.set(id, g);

export const garageById = id => GARAGE_BY_ID.get(id) || null;
export const garageForVehicle = vehicleId => GARAGE_BY_VEHICLE.get(vehicleId) || null;
export const garageForZone = zoneId => TOWN_GARAGES.find(g => g.zoneId === zoneId) || null;

export function discoveredGarageIds(cult) {
  const raw = Array.isArray(cult?.discoveredGarages) ? cult.discoveredGarages : [];
  const ids = [];
  for (const id of raw) {
    if (garageById(id) && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

export function garageDiscovered(cult, garageId) {
  return discoveredGarageIds(cult).includes(garageId);
}

export function vehicleGarageLocked(cult, vehicle) {
  const garageId = vehicle?.garageId || garageForVehicle(vehicle?.id)?.id;
  if (!garageId) return false;
  return !garageDiscovered(cult, garageId);
}

export function garageNote(cult) {
  const n = discoveredGarageIds(cult).length;
  return `${n} of ${TOWN_GARAGES.length} town garages found. Visiting a garage in another town reveals more motors.`;
}

export function garageSummary(cult) {
  const found = discoveredGarageIds(cult);
  return {
    count: found.length,
    total: TOWN_GARAGES.length,
    ids: found,
    line: garageNote(cult),
  };
}

export function migrateCultGarages(cult) {
  if (!cult) return { cult, changed: false };
  const discovered = discoveredGarageIds(cult);
  const owned = Array.isArray(cult.vehicles) ? cult.vehicles : [];
  for (const id of owned) {
    const garage = garageForVehicle(id);
    if (garage && !discovered.includes(garage.id)) discovered.push(garage.id);
  }
  const same = Array.isArray(cult.discoveredGarages)
    && cult.discoveredGarages.length === discovered.length
    && cult.discoveredGarages.every((id, i) => id === discovered[i])
    && cult.garageSchema === GARAGE_SCHEMA;
  if (same) return { cult, changed: false };
  return {
    cult: { ...cult, discoveredGarages: discovered, garageSchema: GARAGE_SCHEMA },
    changed: true,
  };
}

export function discoverGarage(cult, garageId) {
  const garage = garageById(garageId);
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!garage) return { ok: false, code: 'unknown', msg: 'That garage is not on the parish sheet.' };
  if (garageDiscovered(cult, garage.id)) {
    return { ok: true, already: true, cult, garage, discoveredGarages: discoveredGarageIds(cult) };
  }
  const discoveredGarages = [...discoveredGarageIds(cult), garage.id];
  return {
    ok: true,
    already: false,
    garage,
    discoveredGarages,
    cult: { ...cult, discoveredGarages, garageSchema: GARAGE_SCHEMA },
  };
}

export function garageZoneName(garage) {
  return zoneById(garage?.zoneId)?.name || garage?.town || '';
}
