/**
 * Writes a SYNTHETIC sample schedule to assets/gtfs/caltrain.json so the app runs
 * before you've downloaded the real feed. Train times here are made up.
 * Replace with real data: `SF511_API_KEY=… npm run gtfs`.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { GtfsBundle, Station, Trip } from '../src/data/gtfs/types';

const STATIONS: Array<[string, number, number]> = [
  ['San Francisco', 37.7764, -122.3943],
  ['22nd Street', 37.7575, -122.3925],
  ['Bayshore', 37.7097, -122.4014],
  ['South San Francisco', 37.6559, -122.405],
  ['San Bruno', 37.63, -122.4113],
  ['Millbrae', 37.5999, -122.3867],
  ['Burlingame', 37.5799, -122.3449],
  ['San Mateo', 37.568, -122.3237],
  ['Hayward Park', 37.5526, -122.3091],
  ['Hillsdale', 37.5378, -122.2975],
  ['Belmont', 37.5203, -122.2759],
  ['San Carlos', 37.5075, -122.2602],
  ['Redwood City', 37.4854, -122.232],
  ['Menlo Park', 37.4545, -122.1823],
  ['Palo Alto', 37.4434, -122.165],
  ['California Ave', 37.429, -122.1424],
  ['San Antonio', 37.4072, -122.1071],
  ['Mountain View', 37.3943, -122.0764],
  ['Sunnyvale', 37.3784, -122.0308],
  ['Lawrence', 37.3705, -121.9973],
  ['Santa Clara', 37.3532, -121.9364],
  ['San Jose Diridon', 37.3297, -121.9026],
  ['Tamien', 37.3112, -121.8833],
];

const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const stations: Station[] = STATIONS.map(([name, lat, lon]) => ({
  id: slug(name),
  name,
  lat,
  lon,
  platformIds: [`${slug(name)}-nb`, `${slug(name)}-sb`],
}));

const LIMITED_SKIPS = new Set(['22nd Street', 'Bayshore', 'Hayward Park', 'Belmont', 'California Ave', 'Lawrence']);
const EXPRESS_STOPS = new Set([
  'San Francisco', 'Millbrae', 'Hillsdale', 'Redwood City', 'Palo Alto', 'Mountain View', 'Sunnyvale', 'San Jose Diridon',
]);

let trainNo = 100;
const trips: Trip[] = [];

function addTrip(routeId: string, serviceId: string, startSec: number, southbound: boolean, keep: (n: string) => boolean) {
  const order = southbound ? stations : [...stations].reverse();
  const stops = order.filter((s) => keep(s.name));
  let t = startSec;
  const tripStops = stops.map((s, i) => {
    if (i > 0) {
      // ~2.5 min per station passed, plus 45 s dwell at each stop.
      const passed = Math.abs(order.indexOf(s) - order.indexOf(stops[i - 1]));
      t += passed * 150 + 45;
    }
    return [s.id, t, t + (i === 0 || i === stops.length - 1 ? 0 : 30), `${s.id}-${southbound ? 'sb' : 'nb'}`] as Trip['stops'][number];
  });
  trainNo += 1;
  const number = String(trainNo * 2 + (southbound ? 0 : 1));
  trips.push({
    id: `sample-${number}`,
    routeId,
    serviceId,
    trainNumber: number,
    headsign: stops[stops.length - 1].name,
    directionId: southbound ? 0 : 1,
    stops: tripStops,
  });
}

const H = 3600;
for (const southbound of [true, false]) {
  // Weekday: locals every hour, limiteds on the half hour, express at peak.
  for (let h = 5; h <= 23; h++) addTrip('local-weekday', 'weekday', h * H + (southbound ? 0 : 600), southbound, () => true);
  for (let h = 6; h <= 20; h++)
    addTrip('limited', 'weekday', h * H + 1800, southbound, (n) => !LIMITED_SKIPS.has(n));
  for (const h of [7, 8, 17, 18]) addTrip('express', 'weekday', h * H + 900, southbound, (n) => EXPRESS_STOPS.has(n));
  // Weekend: hourly locals, plus one after-midnight train.
  for (let h = 7; h <= 23; h++) addTrip('local-weekend', 'weekend', h * H + 300, southbound, () => true);
  addTrip('local-weekend', 'weekend', 24 * H + 600, southbound, () => true);
}

const year = new Date().getFullYear();
const bundle: GtfsBundle = {
  version: 'sample',
  generatedAt: new Date().toISOString(),
  isSample: true,
  stations,
  routes: [
    { id: 'local-weekday', shortName: 'Local', longName: 'Local Weekday', color: 'E31837', serviceType: 'Local' },
    { id: 'local-weekend', shortName: 'Local', longName: 'Local Weekend', color: 'E31837', serviceType: 'Local' },
    { id: 'limited', shortName: 'Limited', longName: 'Limited', color: '1E7FA8', serviceType: 'Limited' },
    { id: 'express', shortName: 'Express', longName: 'Express', color: 'E8A33D', serviceType: 'Express' },
  ],
  services: [
    { id: 'weekday', days: [1, 1, 1, 1, 1, 0, 0], start: `${year - 1}0101`, end: `${year + 2}1231`, added: [], removed: [] },
    { id: 'weekend', days: [0, 0, 0, 0, 0, 1, 1], start: `${year - 1}0101`, end: `${year + 2}1231`, added: [], removed: [] },
  ],
  trips,
};

const out = resolve(__dirname, '../assets/gtfs/caltrain.json');
writeFileSync(out, JSON.stringify(bundle));
console.log(`Wrote sample schedule (${trips.length} trips) to ${out}`);
