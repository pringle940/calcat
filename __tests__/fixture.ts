import type { GtfsBundle } from '../src/data/gtfs/types';

const H = 3600;
const st = (id: string, lat: number) => ({ id, name: id.toUpperCase(), lat, lon: -122, platformIds: [`${id}-1`, `${id}-2`] });

/** Four stations, a weekday and weekend service, one holiday, and an after-midnight trip. */
export const fixture: GtfsBundle = {
  version: 'test',
  generatedAt: '2026-01-01T00:00:00Z',
  isSample: true,
  stations: [st('sf', 37.77), st('mb', 37.6), st('pa', 37.44), st('sj', 37.33)],
  routes: [
    { id: 'L', shortName: 'L', longName: 'Local Weekday', color: 'E31837', serviceType: 'Local' },
    { id: 'X', shortName: 'X', longName: 'Express', color: 'E8A33D', serviceType: 'Express' },
  ],
  services: [
    // 2026-12-25 (Fri) removed from weekday, added to weekend.
    { id: 'wk', days: [1, 1, 1, 1, 1, 0, 0], start: '20260101', end: '20271231', added: [], removed: ['20261225'] },
    { id: 'we', days: [0, 0, 0, 0, 0, 1, 1], start: '20260101', end: '20271231', added: ['20261225'], removed: [] },
  ],
  trips: [
    {
      id: 'sb-local-8', routeId: 'L', serviceId: 'wk', trainNumber: '101', headsign: 'SJ', directionId: 0,
      stops: [['sf', 8 * H, 8 * H, 'sf-2'], ['mb', 8 * H + 900, 8 * H + 930, 'mb-2'], ['pa', 8 * H + 2400, 8 * H + 2430, 'pa-2'], ['sj', 8 * H + 3600, 8 * H + 3600, 'sj-2']],
    },
    {
      id: 'sb-express-9', routeId: 'X', serviceId: 'wk', trainNumber: '201', headsign: 'SJ', directionId: 0,
      stops: [['sf', 9 * H, 9 * H, 'sf-2'], ['pa', 9 * H + 1800, 9 * H + 1830, 'pa-2'], ['sj', 9 * H + 2700, 9 * H + 2700, 'sj-2']],
    },
    {
      id: 'nb-local-8', routeId: 'L', serviceId: 'wk', trainNumber: '102', headsign: 'SF', directionId: 1,
      stops: [['sj', 8 * H, 8 * H, 'sj-1'], ['pa', 8 * H + 1200, 8 * H + 1230, 'pa-1'], ['mb', 8 * H + 2700, 8 * H + 2730, 'mb-1'], ['sf', 8 * H + 3600, 8 * H + 3600, 'sf-1']],
    },
    {
      // Leaves SF 11:50 PM, reaches PA 12:30 AM next calendar day.
      id: 'sb-late', routeId: 'L', serviceId: 'wk', trainNumber: '199', headsign: 'SJ', directionId: 0,
      stops: [['sf', 23 * H + 3000, 23 * H + 3000, 'sf-2'], ['mb', 24 * H + 600, 24 * H + 630, 'mb-2'], ['pa', 24 * H + 1800, 24 * H + 1800, 'pa-2']],
    },
  ],
};
