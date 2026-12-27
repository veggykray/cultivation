// Hard Cash in 1970s pounds, the sixteen home-yard motors, and the eighteen
// garage motors that stay off the book until a town garage is found.
import { CONFIG } from './config.js';
import { garageById, garageForVehicle, migrateCultGarages, vehicleGarageLocked } from './garages.js';

export const CASH_UNIT = CONFIG.cash?.unit || 25;
export const CASH_CAP = CONFIG.cash?.cap || 999999;
export const CASH_SCHEMA = CONFIG.cash?.schema || 1;
export const RESALE_RATE = 0.6;

export function formatCash(n) {
  const v = Math.round(Number(n) || 0);
  const sign = v < 0 ? '-' : '';
  return `${sign}£${Math.abs(v).toLocaleString('en-GB')}`;
}

export function clampCash(n) {
  return Math.max(0, Math.min(CASH_CAP, Math.round(Number(n) || 0)));
}

export function addCash(cur, delta) {
  return clampCash((cur || 0) + (delta || 0));
}

export function poundsFromOldUnits(n) {
  return Math.round((Number(n) || 0) * CASH_UNIT);
}

export function looksLikeOldTin(n) {
  const v = Number(n) || 0;
  return v >= 0 && v <= 100;
}

export function resaleValue(price) {
  return Math.round((Number(price) || 0) * RESALE_RATE);
}

export const BASE_VEHICLES = [
  {
    id: 'raleigh-twenty',
    name: '1972 Raleigh Twenty Pushbike',
    badge: '1972 Raleigh Twenty',
    price: 14,
    seats: 1,
    speed: 1.45,
    photo: 'assets/vehicles/raleigh-twenty.jpg',
    blurb: 'A rusty green shopping bike with a wire basket and a bell that only works downhill. The quickest way off your heels.',
    effect: '1 rider. Travel is brisker than boot leather.',
    fx: {},
  },
  {
    id: 'dawes-tandem',
    name: '1968 Dawes Double-Blue Tandem',
    badge: '1968 Dawes Tandem',
    price: 28,
    seats: 2,
    speed: 1.7,
    photo: 'assets/vehicles/dawes-tandem.jpg',
    blurb: 'Duck-egg blue, two saddles, and a rear rider who has already been told to pedal. It brings your first recruit along.',
    effect: '2 riders. The first follower can come with you.',
    fx: {},
  },
  {
    id: 'puch-maxi',
    name: '1971 Puch Maxi Moped',
    badge: '1971 Puch Maxi',
    price: 45,
    seats: 1,
    speed: 2.05,
    photo: 'assets/vehicles/puch-maxi.jpg',
    blurb: 'The MOT is a rumour and the tax disc is last year’s. It still gets a recruiter to the pavement before the rain does.',
    effect: 'Pavement pitches count +1.',
    fx: { pitch: 1 },
  },
  {
    id: 'bsa-sidecar',
    name: '1969 BSA Bantam & Watsonian Sidecar',
    badge: '1969 BSA Bantam & Sidecar',
    price: 75,
    seats: 2,
    speed: 2.4,
    photo: 'assets/vehicles/bsa-sidecar.jpg',
    blurb: 'A battered 175cc British bike with a maroon fibreglass sidecar. The passenger arrives slightly later than the noise.',
    effect: '2 riders. Faster across the valley than the tandem.',
    fx: {},
  },
  {
    id: 'reliant-robin',
    name: '1974 Reliant Robin 750',
    badge: '1974 Reliant Robin',
    price: 95,
    seats: 3,
    speed: 2.75,
    photo: 'assets/vehicles/reliant-robin.jpg',
    blurb: 'Three wheels, a smell of damp vinyl, and a previous owner who would not leave a forwarding address. The boot still takes a tin of notes.',
    effect: 'Gathering cash brings in an extra £15.',
    fx: { cashGather: 15 },
  },
  {
    id: 'bond-bug',
    name: '1971 Bond Bug 700ES',
    badge: '1971 Bond Bug 700ES',
    price: 115,
    seats: 2,
    speed: 3.05,
    photo: 'assets/vehicles/bond-bug.jpg',
    blurb: 'A bright tangerine wedge on three wheels. The canopy lifts like a lunchbox, and the whole street looks up.',
    effect: '2 riders. The valley notices the colour before the engine.',
    fx: {},
  },
  {
    id: 'milk-float',
    name: '1972 Morrison-Electricar Milk Float',
    badge: '1972 Milk Float',
    price: 135,
    seats: 2,
    speed: 3.25,
    photo: 'assets/vehicles/milk-float.jpg',
    blurb: 'It hums, it drips, and it knows every doorstep in the terrace. The last dairy round left the crate money in the cab.',
    effect: 'Gathering cash brings in an extra £25.',
    fx: { cashGather: 25 },
  },
  {
    id: 'austin-allegro',
    name: '1973 Austin Allegro 1300 Estate',
    badge: '1973 Austin Allegro',
    price: 185,
    seats: 4,
    speed: 3.6,
    photo: 'assets/vehicles/austin-allegro.jpg',
    blurb: 'The square wheel rumour is unkind, but the sills are honest about the weather. It will still carry three people to a contest.',
    effect: 'Contest and raid attacks count +2.',
    fx: { attack: 2 },
  },
  {
    id: 'morris-marina',
    name: '1971 Morris Marina 1.8 Coupe',
    badge: '1971 Morris Marina',
    price: 220,
    seats: 4,
    speed: 3.9,
    photo: 'assets/vehicles/morris-marina.jpg',
    blurb: 'The coupe looks faster than it is. The seats are damp, the heater is a rumour, and the doors still shut if you lift them.',
    effect: 'Held spots defend with +2.',
    fx: { defence: 2 },
  },
  {
    id: 'bedford-cf-tannoy',
    name: '1974 Bedford CF 250 Tannoy Van',
    badge: '1974 Bedford CF Tannoy',
    price: 340,
    seats: 3,
    speed: 4.25,
    photo: 'assets/vehicles/bedford-cf-tannoy.jpg',
    blurb: 'The loudhailer works on Tuesdays. The rest of the week it plays a hymn nobody asked for, which is still a kind of pitch.',
    effect: 'Pavement pitches count +2.',
    fx: { pitch: 2 },
  },
  {
    id: 'ford-transit-mk1',
    name: '1973 Ford Transit Mk1 LWB Van',
    badge: '1973 Ford Transit',
    price: 460,
    seats: 8,
    speed: 4.6,
    photo: 'assets/vehicles/ford-transit-mk1.jpg',
    blurb: 'Long wheelbase, short patience, and a floor that holds water. It will fetch jumble, leaflets, and whatever the last firm left behind.',
    effect: 'Gathering cash brings in an extra £40.',
    fx: { cashGather: 40 },
  },
  {
    id: 'land-rover-s3',
    name: '1972 Land Rover Series III 109',
    badge: '1972 Land Rover SIII',
    price: 590,
    seats: 6,
    speed: 5.0,
    photo: 'assets/vehicles/land-rover-s3.jpg',
    blurb: 'It will go up the odd lane after the happening, provided the canvas stays on and nobody asks about the previous farm.',
    effect: 'Odd landmarks and happenings pay an extra £50.',
    fx: { happeningCash: 50 },
  },
  {
    id: 'ford-cortina-mk3',
    name: '1973 Ford Cortina Mk3 2000 GXL',
    badge: '1973 Ford Cortina',
    price: 680,
    seats: 4,
    speed: 5.45,
    photo: 'assets/vehicles/ford-cortina-mk3.jpg',
    blurb: 'The vinyl roof is lifting and the GXL badge is doing more work than the engine. It still arrives looking as if it meant to.',
    effect: 'Contest and raid attacks count +4.',
    fx: { attack: 4 },
  },
  {
    id: 'rover-p6-v8',
    name: '1973 Rover P6 3500 V8 Saloon',
    badge: '1973 Rover P6',
    price: 1150,
    seats: 4,
    speed: 5.95,
    photo: 'assets/vehicles/rover-p6-v8.jpg',
    blurb: 'A proper motor, if you ignore the sills and the man who sold it in a lay-by. People think twice before leaning on a hall that keeps one.',
    effect: 'Held spots defend with +4, and poaching is harder.',
    fx: { defence: 4, poachResist: 8 },
  },
  {
    id: 'daimler-hearse',
    name: '1971 Daimler DS420 Hearse',
    badge: '1971 Daimler Hearse',
    price: 1650,
    seats: 4,
    speed: 6.4,
    photo: 'assets/vehicles/daimler-hearse.jpg',
    blurb: 'Long, black, and never quite empty of other people’s flowers. Followers stay put when the neighbours have seen it at the gate.',
    effect: 'Poaching is harder, and Notoriety rises more slowly.',
    fx: { poachResist: 12, notorietyResist: 1 },
  },
  {
    id: 'bedford-val-coach',
    name: '1972 Bedford VAL 14 Twin-Steer Coach',
    badge: '1972 Bedford VAL Coach',
    price: 2400,
    seats: 14,
    speed: 7.2,
    photo: 'assets/vehicles/bedford-val-coach.jpg',
    blurb: 'Twin steer, fifty seats, and a destination blind that still says Mystery Tour. It can fetch a congregation and the collection afterwards.',
    effect: 'Pavement pitches count +2, and gathering cash brings in an extra £50.',
    fx: { pitch: 2, cashGather: 50 },
  },
];

export const GARAGE_VEHICLES = [
  {
    id: 'hillman-imp',
    name: '1971 Hillman Imp Super',
    badge: '1971 Hillman Imp',
    price: 125,
    seats: 4,
    speed: 3.15,
    photo: 'assets/vehicles/hillman-imp.jpg',
    garageId: 'garage-brighouse',
    blurb: 'A yellow Imp Super with rain on the roof and a rear engine that complains on Rastrick hill. The Super badge is doing more work than the heater.',
    effect: 'Pavement pitches count +1.',
    fx: { pitch: 1 },
  },
  {
    id: 'mini-clubman-estate',
    name: '1972 Mini Clubman Estate',
    badge: '1972 Mini Clubman',
    price: 155,
    seats: 4,
    speed: 3.4,
    photo: 'assets/vehicles/mini-clubman-estate.jpg',
    garageId: 'garage-huddersfield',
    blurb: 'Mustard paint, timber-effect flanks, and a load bay that still smells of wet dog and jumble. It will fetch a tin of notes if nobody looks in the spare wheel well.',
    effect: 'Gathering cash brings in an extra £20.',
    fx: { cashGather: 20 },
  },
  {
    id: 'triumph-bonneville',
    name: '1971 Triumph Bonneville T120',
    badge: '1971 Triumph Bonneville',
    price: 165,
    seats: 2,
    speed: 3.7,
    photo: 'assets/vehicles/triumph-bonneville.jpg',
    garageId: 'garage-halifax',
    blurb: 'A silver T120 on wet cobbles, with a tank badge that still catches the mill light. The pillion arrives later than the noise, and the neighbours notice both.',
    effect: 'Contest and raid attacks count +2.',
    fx: { attack: 2 },
  },
  {
    id: 'morris-minor-van',
    name: '1969 Morris Minor 1000 Post Van',
    badge: '1969 Morris Minor Van',
    price: 210,
    seats: 2,
    speed: 3.65,
    photo: 'assets/vehicles/morris-minor-van.jpg',
    garageId: 'garage-todmorden',
    blurb: 'A maroon Post Office van with the crown painted out and the side door still sticking. The last round left a bag of coppers under the passenger seat.',
    effect: 'Gathering cash brings in an extra £30.',
    fx: { cashGather: 30 },
  },
  {
    id: 'citroen-2cv-van',
    name: '1974 Citroën 2CV Fourgonnette Van',
    badge: '1974 Citroën 2CV Van',
    price: 260,
    seats: 2,
    speed: 3.8,
    photo: 'assets/vehicles/citroen-2cv-van.jpg',
    garageId: 'garage-hebden',
    blurb: 'A corrugated 2CV van with a dent in every panel and washing still on the terrace line behind it. It will carry leaflets, a trestle, and whoever is not proud.',
    effect: 'Pavement pitches count +2.',
    fx: { pitch: 2 },
  },
  {
    id: 'austin-j4-van',
    name: "1968 Austin J4 Baker's Van",
    badge: '1968 Austin J4',
    price: 285,
    seats: 3,
    speed: 3.95,
    photo: 'assets/vehicles/austin-j4-van.jpg',
    garageId: 'garage-kirkburton',
    blurb: 'A cream baker’s van with a brown belt and flour in the door shuts. The last round never collected, and the trays still slide if you take the corners gently.',
    effect: 'Gathering cash brings in an extra £35.',
    fx: { cashGather: 35 },
  },
  {
    id: 'commer-pb-icecream',
    name: '1970 Commer PB Ice Cream Van',
    badge: '1970 Commer Ice Cream',
    price: 310,
    seats: 3,
    speed: 4.05,
    photo: 'assets/vehicles/commer-pb-icecream.jpg',
    garageId: 'garage-sowerby',
    blurb: 'A cream and duck-egg Commer with a cone on the roof and a chime that works when it feels like it. Children arrive first. Their parents follow with the collection.',
    effect: 'Pavement pitches count +2, and gathering cash brings in an extra £20.',
    fx: { pitch: 2, cashGather: 20 },
  },
  {
    id: 'vw-type2-camper',
    name: '1971 VW Type 2 Dormobile Camper',
    badge: '1971 VW Camper',
    price: 390,
    seats: 5,
    speed: 4.3,
    photo: 'assets/vehicles/vw-type2-camper.jpg',
    garageId: 'garage-hebden',
    blurb: 'A Dormobile with the roof up and a dry-stone wall behind it. Five can sit, two can sleep, and the last happening left a flask and a tin under the bench.',
    effect: 'Odd landmarks and happenings pay an extra £40.',
    fx: { happeningCash: 40 },
  },
  {
    id: 'massey-ferguson-135',
    name: '1969 Massey Ferguson 135 Tractor',
    badge: '1969 Massey Ferguson',
    price: 420,
    seats: 2,
    speed: 3.5,
    photo: 'assets/vehicles/massey-ferguson-135.jpg',
    garageId: 'garage-holmfirth',
    blurb: 'A red 135 with a cab that never quite shuts and mud packed into every tread. It is slow on the road and stubborn on a gate, which is what a held spot wants.',
    effect: 'Held spots defend with +3, and odd landmarks pay an extra £35.',
    fx: { defence: 3, happeningCash: 35 },
  },
  {
    id: 'vauxhall-victor-fe',
    name: '1973 Vauxhall Victor FE 2300',
    badge: '1973 Vauxhall Victor',
    price: 520,
    seats: 5,
    speed: 4.85,
    photo: 'assets/vehicles/vauxhall-victor-fe.jpg',
    garageId: 'garage-brighouse',
    blurb: 'A brown FE Victor with a vinyl roof and a grille like a letterbox. Five can sit if nobody minds the middle. People think twice before leaning on a hall that keeps one.',
    effect: 'Held spots defend with +3.',
    fx: { defence: 3 },
  },
  {
    id: 'austin-fx4-taxi',
    name: '1972 Austin FX4 Black Cab',
    badge: '1972 Austin FX4',
    price: 640,
    seats: 5,
    speed: 5.15,
    photo: 'assets/vehicles/austin-fx4-taxi.jpg',
    garageId: 'garage-sowerby',
    blurb: 'A black FX4 with the hire lamp still on the roof. The partition is scratched, the jump seats work, and followers stay put when the neighbours have seen it waiting.',
    effect: 'Poaching is harder, and pavement pitches count +1.',
    fx: { poachResist: 8, pitch: 1 },
  },
  {
    id: 'ford-capri-mk1',
    name: '1973 Ford Capri Mk1 3000 GT',
    badge: '1973 Ford Capri',
    price: 780,
    seats: 4,
    speed: 5.7,
    photo: 'assets/vehicles/ford-capri-mk1.jpg',
    garageId: 'garage-halifax',
    blurb: 'A bronze Capri 3000 GT with the long bonnet and a vinyl roof that has started to lift. It arrives looking as if it meant to, and the street looks up.',
    effect: 'Contest and raid attacks count +4, and pavement pitches count +1.',
    fx: { attack: 4, pitch: 1 },
  },
  {
    id: 'karrier-bantam-tipper',
    name: '1970 Karrier Bantam Mill Tipper',
    badge: '1970 Karrier Bantam',
    price: 820,
    seats: 4,
    speed: 4.7,
    photo: 'assets/vehicles/karrier-bantam-tipper.jpg',
    garageId: 'garage-kirkburton',
    blurb: 'A green mill tipper with a wooden body and coal dust in the seams. It will fetch rubble, leaflets, and anyone who thought the yard gate was optional.',
    effect: 'Contest and raid attacks count +3, and held spots defend with +3.',
    fx: { attack: 3, defence: 3 },
  },
  {
    id: 'triumph-stag',
    name: '1973 Triumph Stag Mk2',
    badge: '1973 Triumph Stag',
    price: 890,
    seats: 4,
    speed: 5.85,
    photo: 'assets/vehicles/triumph-stag.jpg',
    garageId: 'garage-dewsbury',
    blurb: 'A green Stag with the hardtop on and the V8 ticking as it cools. The street notices the shape before the exhaust, which is still a kind of pitch.',
    effect: 'Pavement pitches count +3.',
    fx: { pitch: 3 },
  },
  {
    id: 'bedford-tk-lorry',
    name: '1970 Bedford TK Coal Lorry',
    badge: '1970 Bedford TK',
    price: 940,
    seats: 3,
    speed: 4.9,
    photo: 'assets/vehicles/bedford-tk-lorry.jpg',
    garageId: 'garage-todmorden',
    blurb: 'A blue TK with a load of bagged coal and a cab that smells of damp sacking. It will fetch jumble, a congregation, and whatever the last merchant left unpaid.',
    effect: 'Contest and raid attacks count +3, and gathering cash brings in an extra £45.',
    fx: { attack: 3, cashGather: 45 },
  },
  {
    id: 'range-rover-classic',
    name: '1973 Range Rover 2-Door Suffix B',
    badge: '1973 Range Rover',
    price: 1260,
    seats: 5,
    speed: 6.1,
    photo: 'assets/vehicles/range-rover-classic.jpg',
    garageId: 'garage-holmfirth',
    blurb: 'A blue two-door Suffix B with mud to the sills and a lane behind it that never saw tarmac. It will go up after the happening, provided nobody asks about the previous estate.',
    effect: 'Odd landmarks and happenings pay an extra £70, and held spots defend with +3.',
    fx: { happeningCash: 70, defence: 3 },
  },
  {
    id: 'jaguar-xj6-s1',
    name: '1972 Jaguar XJ6 4.2 Series 1',
    badge: '1972 Jaguar XJ6',
    price: 1380,
    seats: 4,
    speed: 6.2,
    photo: 'assets/vehicles/jaguar-xj6-s1.jpg',
    garageId: 'garage-huddersfield',
    blurb: 'A dark green Series 1 XJ6 with chrome that still works and sills that do not. People think twice before leaning on a hall that keeps one by the Colne.',
    effect: 'Held spots defend with +4, and poaching is harder.',
    fx: { defence: 4, poachResist: 10 },
  },
  {
    id: 'leyland-national-bus',
    name: '1974 Leyland National Single-Decker',
    badge: '1974 Leyland National',
    price: 1950,
    seats: 12,
    speed: 6.7,
    photo: 'assets/vehicles/leyland-national-bus.jpg',
    garageId: 'garage-dewsbury',
    blurb: 'A green and cream National with the destination blind blank and rain on the cobbles. It can fetch a congregation, and the neighbours hear it before they see it.',
    effect: 'Pavement pitches count +2, and held spots defend with +4.',
    fx: { pitch: 2, defence: 4 },
  },
];

export const VEHICLES = [...BASE_VEHICLES, ...GARAGE_VEHICLES];

export const vehicleById = id => VEHICLES.find(v => v.id === id) || null;

export function visibleVehicles(cult) {
  return VEHICLES.filter(v => !vehicleGarageLocked(cult, v));
}

export function ownedVehicleIds(cult) {
  return Array.isArray(cult?.vehicles) ? cult.vehicles.filter(id => vehicleById(id)) : [];
}

export function ownsVehicle(cult, id) {
  return ownedVehicleIds(cult).includes(id);
}

const EMPTY_BONUS = { pitch: 0, cashGather: 0, attack: 0, defence: 0, happeningCash: 0, poachResist: 0, notorietyResist: 0 };

export function vehicleBonuses(cult) {
  const out = { ...EMPTY_BONUS };
  for (const id of ownedVehicleIds(cult)) {
    const fx = vehicleById(id)?.fx || {};
    for (const k of Object.keys(EMPTY_BONUS)) out[k] += fx[k] || 0;
  }
  return out;
}

export function fleetSummary(cult) {
  const owned = ownedVehicleIds(cult);
  const bonuses = vehicleBonuses(cult);
  const bits = [];
  if (bonuses.pitch) bits.push(`pitch +${bonuses.pitch}`);
  if (bonuses.cashGather) bits.push(`gather ${formatCash(bonuses.cashGather)}`);
  if (bonuses.attack) bits.push(`attack +${bonuses.attack}`);
  if (bonuses.defence) bits.push(`defence +${bonuses.defence}`);
  if (bonuses.happeningCash) bits.push(`odd spots ${formatCash(bonuses.happeningCash)}`);
  if (bonuses.poachResist) bits.push(`poach resist +${bonuses.poachResist}`);
  if (bonuses.notorietyResist) bits.push('Notoriety rises more slowly');
  return {
    count: owned.length,
    total: visibleVehicles(cult).length,
    bonuses,
    line: bits.length ? bits.join(' · ') : 'No yard bonuses yet.',
  };
}

export function buyVehicle(cult, vehicleId) {
  const vehicle = vehicleById(vehicleId);
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!vehicle) return { ok: false, code: 'unknown', msg: 'That motor is not in the yard book.' };
  if (vehicleGarageLocked(cult, vehicle)) {
    const garage = garageById(vehicle.garageId) || garageForVehicle(vehicle.id);
    const where = garage ? `${garage.name} in ${garage.town}` : 'a town garage';
    return { ok: false, code: 'garage', msg: `${vehicle.name} is still at ${where}. Visit that garage before it can come into the yard.` };
  }
  if (ownsVehicle(cult, vehicle.id)) return { ok: false, code: 'owned', msg: `${vehicle.name} is already in the yard.` };
  const cash = cult.attrs?.resources || 0;
  if (cash < vehicle.price) return { ok: false, code: 'tin', msg: `${vehicle.name} wants ${formatCash(vehicle.price)}. You have ${formatCash(cash)}.` };
  const next = {
    ...cult,
    vehicles: [...ownedVehicleIds(cult), vehicle.id],
    attrs: { ...cult.attrs, resources: clampCash(cash - vehicle.price) },
    cashSchema: CASH_SCHEMA,
  };
  return { ok: true, cult: next, vehicle, spent: vehicle.price };
}

export function sellVehicle(cult, vehicleId) {
  const vehicle = vehicleById(vehicleId);
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!vehicle) return { ok: false, code: 'unknown', msg: 'That motor is not in the yard book.' };
  if (!ownsVehicle(cult, vehicle.id)) return { ok: false, code: 'missing', msg: `${vehicle.name} is not in the yard.` };
  const refund = resaleValue(vehicle.price);
  const cash = cult.attrs?.resources || 0;
  const next = {
    ...cult,
    vehicles: ownedVehicleIds(cult).filter(id => id !== vehicle.id),
    attrs: { ...cult.attrs, resources: clampCash(cash + refund) },
    cashSchema: CASH_SCHEMA,
  };
  return { ok: true, cult: next, vehicle, refund };
}

export function migrateCultCash(cult) {
  if (!cult) return { cult, changed: false };
  const vehicles = ownedVehicleIds(cult);
  let next = cult;
  let changed = false;
  if ((cult.cashSchema || 0) >= CASH_SCHEMA) {
    const sameVehicles = Array.isArray(cult.vehicles) && cult.vehicles.length === vehicles.length;
    if (!(sameVehicles && cult.cashSchema === CASH_SCHEMA)) {
      next = { ...cult, vehicles, cashSchema: CASH_SCHEMA };
      changed = true;
    }
  } else {
    const raw = cult.attrs?.resources || 0;
    const pounds = looksLikeOldTin(raw) ? poundsFromOldUnits(raw) : clampCash(raw);
    next = {
      ...cult,
      attrs: { ...(cult.attrs || {}), resources: pounds },
      vehicles,
      cashSchema: CASH_SCHEMA,
    };
    changed = true;
  }
  const garages = migrateCultGarages(next);
  if (garages.changed) return { cult: garages.cult, changed: true };
  return { cult: next, changed };
}
