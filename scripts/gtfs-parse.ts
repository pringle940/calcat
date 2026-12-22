/**
 * Turns raw GTFS text files into the compact GtfsBundle the app ships with.
 * Pure (no I/O) so it can be unit-tested.
 */
import type {
  GtfsBundle,
  Route,
  Service,
  ServiceType,
  Station,
  Trip,
  TripStop,
} from '../src/data/gtfs/types';
import { cleanStationName } from '../src/data/stations';

export type GtfsFiles = Record<string, string | undefined>;
type Row = Record<string, string>;

/** RFC 4180-ish CSV: quoted fields, escaped quotes, CRLF, BOM. */
export function parseCsv(text: string): Row[] {
  const src = text.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let field = '';
  let record: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') {
      record.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      record.push(field);
      field = '';
      if (record.length > 1 || record[0] !== '') records.push(record);
      record = [];
    } else field += c;
  }
  if (field !== '' || record.length) {
    record.push(field);
    records.push(record);
  }

  const [header, ...rows] = records;
  if (!header) return [];
  const keys = header.map((h) => h.trim());
  return rows.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

/** "25:10:00" → 90600. */
export function parseGtfsTime(t: string): number {
  const [h, m, s] = t.split(':').map(Number);
  return h * 3600 + m * 60 + (s || 0);
}

export function classifyService(...names: string[]): ServiceType {
  const n = names.join(' ').toLowerCase();
  if (n.includes('express') || n.includes('baby bullet') || n.includes('bullet')) return 'Express';
  if (n.includes('limited')) return 'Limited';
  if (n.includes('local')) return 'Local';
  return 'Other';
}

function required(files: GtfsFiles, name: string): Row[] {
  const text = files[name];
  if (text == null) throw new Error(`GTFS feed is missing ${name}`);
  return parseCsv(text);
}

export function buildBundle(files: GtfsFiles, version = 'unknown'): GtfsBundle {
  // ---- stops → stations
  const stopRows = required(files, 'stops.txt');
  const parents = new Map(stopRows.filter((r) => r.location_type === '1').map((r) => [r.stop_id, r]));
  const stationOf = new Map<string, string>(); // platform stop_id → station id
  const stationMap = new Map<string, Station>();
  const nameKeyToId = new Map<string, string>();

  for (const r of stopRows) {
    if (r.location_type && r.location_type !== '0') continue; // only boarding platforms
    let id: string;
    let name: string;
    let lat: number;
    let lon: number;
    const parent = r.parent_station ? parents.get(r.parent_station) : undefined;
    if (parent) {
      id = parent.stop_id;
      name = cleanStationName(parent.stop_name);
      lat = Number(parent.stop_lat);
      lon = Number(parent.stop_lon);
    } else {
      name = cleanStationName(r.stop_name);
      id = nameKeyToId.get(name) ?? r.stop_id;
      nameKeyToId.set(name, id);
      lat = Number(r.stop_lat);
      lon = Number(r.stop_lon);
    }
    let st = stationMap.get(id);
    if (!st) {
      st = { id, name, lat, lon, platformIds: [] };
      stationMap.set(id, st);
    }
    st.platformIds.push(r.stop_id);
    stationOf.set(r.stop_id, id);
  }

  // ---- routes (rail only, when the feed has any)
  const routeRows = required(files, 'routes.txt');
  const rail = routeRows.filter((r) => r.route_type === '2');
  const routes: Route[] = (rail.length ? rail : routeRows).map((r) => ({
    id: r.route_id,
    shortName: r.route_short_name ?? '',
    longName: r.route_long_name ?? '',
    color: (r.route_color || 'E31837').toUpperCase(),
    serviceType: classifyService(r.route_short_name ?? '', r.route_long_name ?? '', r.route_id),
  }));
  const routeIds = new Set(routes.map((r) => r.id));

  // ---- services
  const services = new Map<string, Service>();
  const blank = (id: string): Service => ({
    id,
    days: [0, 0, 0, 0, 0, 0, 0],
    start: '99999999',
    end: '00000000',
    added: [],
    removed: [],
  });
  for (const r of files['calendar.txt'] ? parseCsv(files['calendar.txt']!) : []) {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(
      (d) => (r[d] === '1' ? 1 : 0),
    ) as Service['days'];
    services.set(r.service_id, { ...blank(r.service_id), days, start: r.start_date, end: r.end_date });
  }
  for (const r of files['calendar_dates.txt'] ? parseCsv(files['calendar_dates.txt']!) : []) {
    const s = services.get(r.service_id) ?? blank(r.service_id);
    services.set(r.service_id, s);
    (r.exception_type === '1' ? s.added : s.removed).push(r.date);
  }

  // ---- trips + stop_times
  const tripRows = required(files, 'trips.txt').filter((r) => routeIds.has(r.route_id));
  const stopsByTrip = new Map<string, Array<{ seq: number; stop: TripStop }>>();
  for (const r of required(files, 'stop_times.txt')) {
    const station = stationOf.get(r.stop_id);
    if (!station || !r.arrival_time) continue;
    const list = stopsByTrip.get(r.trip_id) ?? [];
    list.push({
      seq: Number(r.stop_sequence),
      stop: [station, parseGtfsTime(r.arrival_time), parseGtfsTime(r.departure_time || r.arrival_time), r.stop_id],
    });
    stopsByTrip.set(r.trip_id, list);
  }

  const trips: Trip[] = [];
  for (const r of tripRows) {
    const list = stopsByTrip.get(r.trip_id);
    if (!list || list.length < 2) continue;
    list.sort((a, b) => a.seq - b.seq);
    trips.push({
      id: r.trip_id,
      routeId: r.route_id,
      serviceId: r.service_id,
      trainNumber: r.trip_short_name || (r.trip_id.match(/\d+/)?.[0] ?? r.trip_id),
      headsign: cleanStationName(r.trip_headsign ?? ''),
      directionId: Number(r.direction_id || 0),
      stops: list.map((x) => x.stop),
    });
  }

  // Only keep stations that trains actually stop at; order north → south.
  const served = new Set(trips.flatMap((t) => t.stops.map((s) => s[0])));
  const stations = [...stationMap.values()]
    .filter((s) => served.has(s.id))
    .sort((a, b) => b.lat - a.lat);

  const usedServices = new Set(trips.map((t) => t.serviceId));
  return {
    version,
    generatedAt: new Date().toISOString(),
    isSample: false,
    stations,
    routes,
    services: [...services.values()].filter((s) => usedServices.has(s.id)),
    trips,
  };
}
