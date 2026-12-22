import type { GtfsBundle, Station } from './gtfs/types';

/** Strip feed noise from station names: "Palo Alto Caltrain" → "Palo Alto". */
export function cleanStationName(name: string): string {
  return name
    .replace(/\s+(Caltrain|Station)$/i, '')
    .replace(/\s+(Northbound|Southbound|NB|SB)$/i, '')
    .replace(/\s+(Caltrain|Station)$/i, '')
    .trim();
}

export function findStationByName(bundle: GtfsBundle, query: string): Station | undefined {
  const q = query.trim().toLowerCase();
  return (
    bundle.stations.find((s) => s.name.toLowerCase() === q) ??
    bundle.stations.find((s) => s.name.toLowerCase().startsWith(q))
  );
}

/** First-launch defaults until the user picks (and later, until calendar sync suggests). */
export function defaultStations(bundle: GtfsBundle): { from: Station; to: Station } {
  const from = findStationByName(bundle, 'Palo Alto') ?? bundle.stations[0];
  const to =
    findStationByName(bundle, 'San Francisco') ?? bundle.stations[bundle.stations.length - 1];
  return { from, to };
}
