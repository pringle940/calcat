import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  formatClock,
  formatDayLabel,
  formatDuration,
  pacificNow,
  serviceDayStartEpoch,
  weekdayIndex,
} from '../src/utils/time';

test('formatClock handles midnight, noon and >24h GTFS times', () => {
  assert.equal(formatClock(0), '12:00 AM');
  assert.equal(formatClock(12 * 3600), '12:00 PM');
  assert.equal(formatClock(14 * 3600 + 34 * 60), '2:34 PM');
  assert.equal(formatClock(25 * 3600 + 5 * 60), '1:05 AM');
});

test('formatDuration', () => {
  assert.equal(formatDuration(28 * 60), '28 min');
  assert.equal(formatDuration(65 * 60), '1 hr 5 min');
  assert.equal(formatDuration(120 * 60), '2 hr');
});

test('addDays crosses months and years', () => {
  assert.equal(addDays('20261231', 1), '20270101');
  assert.equal(addDays('20260301', -1), '20260228');
});

test('weekdayIndex is Monday-based', () => {
  assert.equal(weekdayIndex('20261221'), 0); // Monday
  assert.equal(weekdayIndex('20261227'), 6); // Sunday
});

test('pacificNow uses Pacific time regardless of host TZ', () => {
  // 2026-12-22 07:30 UTC = 2026-12-21 23:30 PST
  const p = pacificNow(Date.UTC(2026, 11, 22, 7, 30));
  assert.equal(p.date, '20261221');
  assert.equal(p.seconds, 23 * 3600 + 30 * 60);
});

test('service day start is local midnight, including DST days', () => {
  assert.equal(serviceDayStartEpoch('20261221'), Date.UTC(2026, 11, 21, 8) / 1000); // PST
  assert.equal(serviceDayStartEpoch('20260701'), Date.UTC(2026, 6, 1, 7) / 1000); // PDT
  // Spring-forward day: GTFS "noon minus 12h" lands at 11 PM the night before.
  assert.equal(serviceDayStartEpoch('20260308'), Date.UTC(2026, 2, 8, 7) / 1000);
});

test('formatDayLabel', () => {
  assert.equal(formatDayLabel('20261221', '20261221'), 'Today');
  assert.equal(formatDayLabel('20261222', '20261221'), 'Tomorrow');
  assert.equal(formatDayLabel('20261224', '20261221'), 'Thu, Dec 24');
});
