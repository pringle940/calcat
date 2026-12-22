import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findTrains } from '../src/data/gtfs/schedule';
import { indexUpdates, liveInfo } from '../src/data/realtime/merge';
import type { RealtimeSnapshot } from '../src/data/realtime/types';
import { serviceDayStartEpoch } from '../src/utils/time';
import { fixture } from './fixture';

const TUE = '20261222';
const local = findTrains(fixture, 'mb', 'sj', TUE)[0]; // sb-local-8, MB → SJ
const express = findTrains(fixture, 'sf', 'pa', TUE)[1]; // sb-express-9, SF → PA

const snap = (tripUpdates: RealtimeSnapshot['tripUpdates']): RealtimeSnapshot => ({
  fetchedAt: 0,
  tripUpdates,
  vehicles: [],
});

test('no update → scheduled', () => {
  assert.equal(liveInfo(local, indexUpdates(snap([]))).status, 'scheduled');
});

test('delay at an earlier stop carries forward', () => {
  const u = indexUpdates(snap([{ tripId: 'sb-local-8', stops: [{ stopId: 'sf-2', departureDelay: 300 }] }]));
  const info = liveInfo(local, u);
  assert.equal(info.status, 'delayed');
  assert.equal(info.departDelay, 300);
  assert.equal(info.arriveDelay, 300);
});

test('later update overrides earlier delay', () => {
  const u = indexUpdates(
    snap([
      {
        tripId: 'sb-local-8',
        stops: [
          { stopId: 'sf-2', departureDelay: 300 },
          { stopId: 'pa-2', arrivalDelay: 120 },
        ],
      },
    ]),
  );
  const info = liveInfo(local, u);
  assert.equal(info.departDelay, 300);
  assert.equal(info.arriveDelay, 120);
});

test('absolute times convert to delay', () => {
  const start = serviceDayStartEpoch(TUE);
  const scheduledDep = 9 * 3600; // express leaves SF at 9:00
  const u = indexUpdates(
    snap([{ tripId: 'sb-express-9', stops: [{ stopId: 'sf-2', departureTime: start + scheduledDep + 30 }] }]),
  );
  const info = liveInfo(express, u);
  assert.equal(info.departDelay, 30);
  assert.equal(info.status, 'on-time');
});

test('canceled trips', () => {
  const u = indexUpdates(snap([{ tripId: 'sb-local-8', canceled: true, stops: [] }]));
  assert.equal(liveInfo(local, u).status, 'canceled');
});

test('skipped origin is flagged', () => {
  const u = indexUpdates(snap([{ tripId: 'sb-local-8', stops: [{ stopId: 'mb-2', skipped: true }] }]));
  assert.equal(liveInfo(local, u).skipped, true);
});
