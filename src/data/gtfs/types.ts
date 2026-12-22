/**
 * Compact, app-ready representation of the Caltrain GTFS static feed.
 * Produced by scripts/build-gtfs.ts and bundled as assets/gtfs/caltrain.json.
 *
 * Times are seconds since the start of the *service day* (GTFS semantics), so a
 * train leaving at 12:40 AM after a late-night run is 24*3600 + 40*60 = 88800.
 */

/** Calendar date in GTFS form: "YYYYMMDD". */
export type ServiceDate = string;

export type ServiceType = 'Local' | 'Limited' | 'Express' | 'Other';

export interface Station {
  /** Stable station key (GTFS parent_station, or the stop_id if it has none). */
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** Platform-level stop_ids that belong to this station (used to match realtime updates). */
  platformIds: string[];
}

export interface Route {
  id: string;
  shortName: string;
  longName: string;
  /** Hex without '#', e.g. "E31837". */
  color: string;
  serviceType: ServiceType;
}

export interface Service {
  id: string;
  /** Monday..Sunday, 1 = runs. Matches GTFS calendar.txt column order. */
  days: [number, number, number, number, number, number, number];
  start: ServiceDate;
  end: ServiceDate;
  /** calendar_dates.txt exception_type 1 */
  added: ServiceDate[];
  /** calendar_dates.txt exception_type 2 */
  removed: ServiceDate[];
}

/** [stationId, arrivalSec, departureSec, platformStopId] */
export type TripStop = [string, number, number, string];

export interface Trip {
  id: string;
  routeId: string;
  serviceId: string;
  /** Public train number, e.g. "137". */
  trainNumber: string;
  headsign: string;
  /** 0 or 1 per GTFS direction_id. */
  directionId: number;
  stops: TripStop[];
}

export interface GtfsBundle {
  /** Feed version or generation stamp. */
  version: string;
  generatedAt: string;
  /** True for the placeholder dataset committed to the repo. */
  isSample: boolean;
  /** North-to-south order, as best as the feed allows. */
  stations: Station[];
  routes: Route[];
  services: Service[];
  trips: Trip[];
}
