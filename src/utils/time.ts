import type { ServiceDate } from '../data/gtfs/types';

/** Caltrain runs on Pacific time no matter where the phone thinks it is. */
export const AGENCY_TZ = 'America/Los_Angeles';
export const DAY = 24 * 60 * 60;

function parts(date: ServiceDate): [number, number, number] {
  return [Number(date.slice(0, 4)), Number(date.slice(4, 6)), Number(date.slice(6, 8))];
}

export function toServiceDate(y: number, m: number, d: number): ServiceDate {
  return `${y}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`;
}

/** Shift a calendar date by n days (pure calendar math, no time zones involved). */
export function addDays(date: ServiceDate, n: number): ServiceDate {
  const [y, m, d] = parts(date);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return toServiceDate(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** 0 = Monday … 6 = Sunday (GTFS calendar column order). */
export function weekdayIndex(date: ServiceDate): number {
  const [y, m, d] = parts(date);
  const js = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
  return (js + 6) % 7;
}

const tzFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: AGENCY_TZ,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

function pacificParts(epochMs: number) {
  const out: Record<string, number> = {};
  for (const p of tzFormatter.formatToParts(new Date(epochMs))) {
    if (p.type !== 'literal') out[p.type] = Number(p.value);
  }
  return out as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

/** Pacific calendar date and seconds since local midnight for a given instant. */
export function pacificNow(epochMs: number = Date.now()): { date: ServiceDate; seconds: number } {
  const p = pacificParts(epochMs);
  return {
    date: toServiceDate(p.year, p.month, p.day),
    seconds: (p.hour % 24) * 3600 + p.minute * 60 + p.second,
  };
}

/** Offset of Pacific time from UTC at an instant, in seconds (e.g. -28800 for PST). */
function pacificOffsetSec(epochMs: number): number {
  const p = pacificParts(epochMs);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
  return Math.round((asUtc - epochMs) / 1000);
}

/**
 * Unix time (seconds) that GTFS time 0 refers to for a service date.
 * Per the spec this is "noon minus 12h", which keeps DST-change days correct.
 */
export function serviceDayStartEpoch(date: ServiceDate): number {
  const [y, m, d] = parts(date);
  const noonUtcGuess = Date.UTC(y, m - 1, d, 12) / 1000;
  const offset = pacificOffsetSec(noonUtcGuess * 1000);
  return noonUtcGuess - offset - 12 * 3600;
}

/** "2:34 PM". Accepts GTFS seconds beyond 24h. */
export function formatClock(sec: number): string {
  const s = ((Math.floor(sec) % DAY) + DAY) % DAY;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "28 min", "1 hr 5 min". */
export function formatDuration(sec: number): string {
  const total = Math.max(0, Math.round(sec / 60));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

/** "Today", "Tomorrow", or "Wed, Dec 24". */
export function formatDayLabel(date: ServiceDate, today: ServiceDate): string {
  if (date === today) return 'Today';
  if (date === addDays(today, 1)) return 'Tomorrow';
  const [y, m, d] = parts(date);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
