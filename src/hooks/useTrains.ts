import { useMemo } from 'react';
import { loadStatic } from '../data/gtfs/loadStatic';
import { findTrains, type Journey } from '../data/gtfs/schedule';
import type { ServiceDate } from '../data/gtfs/types';

/** Scheduled trains between two stations on a date, departing at or after `after` seconds. */
export function useTrains(fromId: string, toId: string, date: ServiceDate, after: number): Journey[] {
  return useMemo(() => findTrains(loadStatic(), fromId, toId, date, { after }), [fromId, toId, date, after]);
}
