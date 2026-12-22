import { addDays, DAY, weekdayIndex } from '../../utils/time';
import type { GtfsBundle, Route, ServiceDate, Station, Trip } from './types';

/** IDs of services that run on a calendar date, applying calendar_dates exceptions. */
export function activeServiceIds(bundle: GtfsBundle, date: ServiceDate): Set<string> {
  const wd = weekdayIndex(date);
  const active = new Set<string>();
  for (const s of bundle.services) {
    if (s.removed.includes(date)) continue;
    const inRange = date >= s.start && date <= s.end && s.days[wd] === 1;
    if (inRange || s.added.includes(date)) active.add(s.id);
  }
  return active;
}

/** One train you could take from A to B. */
export interface Journey {
  trip: Trip;
  route: Route | undefined;
  /** Service day the trip belongs to (may be the previous day for after-midnight trains). */
  serviceDate: ServiceDate;
  /** Seconds since midnight of the *queried* date. */
  depart: number;
  arrive: number;
  duration: number;
  /** Number of stops ridden, counting the destination (like "Ride 27 stops"). */
  stopCount: number;
  fromIndex: number;
  toIndex: number;
}

export interface FindTrainsOptions {
  /** Only trains departing at or after this many seconds past midnight. Default 0. */
  after?: number;
  /** Cap on results. Default: unlimited. */
  limit?: number;
}

function journeyFor(trip: Trip, fromId: string, toId: string) {
  const fromIndex = trip.stops.findIndex((s) => s[0] === fromId);
  if (fromIndex < 0) return null;
  // Search for destination after origin, which also enforces direction.
  let toIndex = -1;
  for (let i = fromIndex + 1; i < trip.stops.length; i++) {
    if (trip.stops[i][0] === toId) {
      toIndex = i;
      break;
    }
  }
  if (toIndex < 0) return null;
  return { fromIndex, toIndex };
}

/**
 * Trains from one station to another on a date, sorted by departure.
 * Includes late trips from the previous service day that depart after midnight.
 */
export function findTrains(
  bundle: GtfsBundle,
  fromId: string,
  toId: string,
  date: ServiceDate,
  { after = 0, limit }: FindTrainsOptions = {},
): Journey[] {
  if (fromId === toId) return [];
  const routes = new Map(bundle.routes.map((r) => [r.id, r]));
  const out: Journey[] = [];

  const days: Array<{ serviceDate: ServiceDate; shift: number }> = [
    { serviceDate: addDays(date, -1), shift: -DAY },
    { serviceDate: date, shift: 0 },
  ];

  for (const { serviceDate, shift } of days) {
    const services = activeServiceIds(bundle, serviceDate);
    for (const trip of bundle.trips) {
      if (!services.has(trip.serviceId)) continue;
      const j = journeyFor(trip, fromId, toId);
      if (!j) continue;
      const depart = trip.stops[j.fromIndex][2] + shift;
      const arrive = trip.stops[j.toIndex][1] + shift;
      if (depart < after || depart < 0) continue;
      out.push({
        trip,
        route: routes.get(trip.routeId),
        serviceDate,
        depart,
        arrive,
        duration: arrive - depart,
        stopCount: j.toIndex - j.fromIndex,
        fromIndex: j.fromIndex,
        toIndex: j.toIndex,
      });
    }
  }

  out.sort((a, b) => a.depart - b.depart || a.duration - b.duration);
  return limit ? out.slice(0, limit) : out;
}

/** Build a Journey for a specific trip (used by the trip detail screen). */
export function journeyForTrip(
  bundle: GtfsBundle,
  trip: Trip,
  fromId: string,
  toId: string,
  serviceDate: ServiceDate,
): Journey | null {
  const j = journeyFor(trip, fromId, toId);
  if (!j) return null;
  const depart = trip.stops[j.fromIndex][2];
  const arrive = trip.stops[j.toIndex][1];
  return {
    trip,
    route: bundle.routes.find((r) => r.id === trip.routeId),
    serviceDate,
    depart,
    arrive,
    duration: arrive - depart,
    stopCount: j.toIndex - j.fromIndex,
    fromIndex: j.fromIndex,
    toIndex: j.toIndex,
  };
}

export function stationById(bundle: GtfsBundle, id: string): Station | undefined {
  return bundle.stations.find((s) => s.id === id);
}

export function tripById(bundle: GtfsBundle, id: string): Trip | undefined {
  return bundle.trips.find((t) => t.id === id);
}

/** Map of platform stop_id → station id, for matching realtime feeds. */
export function platformIndex(bundle: GtfsBundle): Map<string, string> {
  const m = new Map<string, string>();
  for (const s of bundle.stations) for (const p of s.platformIds) m.set(p, s.id);
  return m;
}
