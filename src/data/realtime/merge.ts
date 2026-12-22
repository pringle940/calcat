import { serviceDayStartEpoch } from '../../utils/time';
import type { Journey } from '../gtfs/schedule';
import type { Trip } from '../gtfs/types';
import type { RealtimeSnapshot, RtStopUpdate, RtTripUpdate } from './types';

export type LiveStatus = 'scheduled' | 'on-time' | 'delayed' | 'canceled';

export interface LiveInfo {
  status: LiveStatus;
  /** Seconds late at the origin (negative = early). Undefined when no live data. */
  departDelay?: number;
  arriveDelay?: number;
  /** Skipped stop at origin or destination. */
  skipped?: boolean;
}

/** Anything under this counts as on time, like Caltrain's own boards. */
export const ON_TIME_THRESHOLD = 60;

export function indexUpdates(snapshot: RealtimeSnapshot | null | undefined): Map<string, RtTripUpdate> {
  return new Map((snapshot?.tripUpdates ?? []).map((u) => [u.tripId, u]));
}

// Matched by stop_id (platform or station). stop_sequence values are feed-specific
// and not kept in the bundle, so updates without a stop_id are ignored.
function stopUpdateMatches(u: RtStopUpdate, trip: Trip, index: number): boolean {
  if (!u.stopId) return false;
  return u.stopId === trip.stops[index][3] || u.stopId === trip.stops[index][0];
}

function delayFrom(u: RtStopUpdate, kind: 'arrival' | 'departure', scheduledEpoch: number): number | undefined {
  const delay = kind === 'arrival' ? u.arrivalDelay ?? u.departureDelay : u.departureDelay ?? u.arrivalDelay;
  if (delay != null) return delay;
  const time = kind === 'arrival' ? u.arrivalTime ?? u.departureTime : u.departureTime ?? u.arrivalTime;
  return time != null ? time - scheduledEpoch : undefined;
}

/**
 * Delay at a stop index. GTFS-RT says a delay carries forward to later stops
 * until another update says otherwise, so we walk the trip up to `index`.
 */
export function delayAtStop(
  update: RtTripUpdate,
  trip: Trip,
  index: number,
  kind: 'arrival' | 'departure',
  serviceStart: number,
): { delay?: number; skipped: boolean } {
  let delay = update.delay;
  let skipped = false;
  for (let i = 0; i <= index; i++) {
    const su = update.stops.find((s) => stopUpdateMatches(s, trip, i));
    if (!su) continue;
    const [, arr, dep] = trip.stops[i];
    const k = i === index ? kind : 'departure';
    const d = delayFrom(su, k, serviceStart + (k === 'arrival' ? arr : dep));
    if (d != null) delay = d;
    if (i === index) skipped = !!su.skipped;
  }
  return { delay, skipped };
}

function statusFor(delay: number | undefined): LiveStatus {
  if (delay == null) return 'scheduled';
  return delay >= ON_TIME_THRESHOLD ? 'delayed' : 'on-time';
}

/** Live status for a journey, given realtime updates indexed by trip id. */
export function liveInfo(journey: Journey, updates: Map<string, RtTripUpdate>): LiveInfo {
  const u = updates.get(journey.trip.id);
  if (!u) return { status: 'scheduled' };
  if (u.canceled) return { status: 'canceled' };
  const start = serviceDayStartEpoch(journey.serviceDate);
  const dep = delayAtStop(u, journey.trip, journey.fromIndex, 'departure', start);
  const arr = delayAtStop(u, journey.trip, journey.toIndex, 'arrival', start);
  return {
    status: statusFor(dep.delay),
    departDelay: dep.delay,
    arriveDelay: arr.delay ?? dep.delay,
    skipped: dep.skipped || arr.skipped,
  };
}
