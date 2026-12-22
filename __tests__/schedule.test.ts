import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeServiceIds, findTrains } from '../src/data/gtfs/schedule';
import { fixture } from './fixture';

const TUE = '20261222';
const SAT = '20261226';
const XMAS = '20261225';

test('weekday vs weekend services', () => {
  assert.deepEqual([...activeServiceIds(fixture, TUE)], ['wk']);
  assert.deepEqual([...activeServiceIds(fixture, SAT)], ['we']);
});

test('calendar_dates exceptions: holiday runs weekend service', () => {
  assert.deepEqual([...activeServiceIds(fixture, XMAS)], ['we']);
});

test('only trains going the right direction, sorted by departure', () => {
  const sb = findTrains(fixture, 'sf', 'pa', TUE);
  assert.deepEqual(sb.map((j) => j.trip.id), ['sb-local-8', 'sb-express-9', 'sb-late']);
  const nb = findTrains(fixture, 'pa', 'sf', TUE);
  assert.deepEqual(nb.map((j) => j.trip.id), ['nb-local-8']);
});

test('stop count and duration', () => {
  const [local, express] = findTrains(fixture, 'sf', 'pa', TUE);
  assert.equal(local.stopCount, 2);
  assert.equal(local.duration, 2400);
  assert.equal(express.stopCount, 1);
  assert.equal(express.duration, 1800);
});

test('skips trains that do not stop at both stations', () => {
  assert.deepEqual(findTrains(fixture, 'sf', 'mb', TUE).map((j) => j.trip.id), ['sb-local-8', 'sb-late']);
});

test('after filter', () => {
  assert.deepEqual(findTrains(fixture, 'sf', 'pa', TUE, { after: 8.5 * 3600 }).map((j) => j.trip.id), [
    'sb-express-9',
    'sb-late',
  ]);
});

test('after-midnight train from the previous service day shows up early next morning', () => {
  // Monday's late train reaches MB at 12:10 AM on Tuesday.
  const early = findTrains(fixture, 'mb', 'pa', TUE, { after: 0 });
  const late = early.find((j) => j.trip.id === 'sb-late');
  assert.ok(late, 'late trip should be listed');
  assert.equal(late.serviceDate, '20261221');
  assert.equal(late.depart, 630);
});

test('no trains on a day with no matching service', () => {
  assert.equal(findTrains(fixture, 'sf', 'pa', SAT).filter((j) => j.serviceDate === SAT).length, 0);
});

test('same origin and destination returns nothing', () => {
  assert.deepEqual(findTrains(fixture, 'sf', 'sf', TUE), []);
});
