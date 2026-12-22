/**
 * JSON shape served by the CalCAT realtime proxy (server/).
 * A trimmed view of GTFS-Realtime TripUpdates + VehiclePositions.
 */
export interface RtStopUpdate {
  /** Platform stop_id from the feed. */
  stopId?: string;
  stopSequence?: number;
  arrivalDelay?: number;
  arrivalTime?: number;
  departureDelay?: number;
  departureTime?: number;
  skipped?: boolean;
}

export interface RtTripUpdate {
  tripId: string;
  canceled?: boolean;
  /** Trip-level delay, if the feed gives one. */
  delay?: number;
  stops: RtStopUpdate[];
}

export interface RtVehicle {
  tripId?: string;
  lat: number;
  lon: number;
  bearing?: number;
  stopId?: string;
  timestamp?: number;
}

export interface RealtimeSnapshot {
  /** Unix seconds when the proxy fetched from 511. */
  fetchedAt: number;
  tripUpdates: RtTripUpdate[];
  vehicles: RtVehicle[];
}
