import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBundle, classifyService, parseCsv, parseGtfsTime } from '../scripts/gtfs-parse';

test('parseCsv handles quotes, BOM and CRLF', () => {
  const rows = parseCsv('\uFEFFa,b\r\n"x, y","say ""hi"""\r\n1,2\r\n');
  assert.deepEqual(rows, [
    { a: 'x, y', b: 'say "hi"' },
    { a: '1', b: '2' },
  ]);
});

test('parseGtfsTime allows hours past 24', () => {
  assert.equal(parseGtfsTime('25:10:00'), 90600);
});

test('classifyService', () => {
  assert.equal(classifyService('Local Weekday'), 'Local');
  assert.equal(classifyService('Limited'), 'Limited');
  assert.equal(classifyService('Express'), 'Express');
  assert.equal(classifyService('Baby Bullet'), 'Express');
});

test('buildBundle groups platforms into stations and orders north → south', () => {
  const files = {
    'stops.txt': [
      'stop_id,stop_name,stop_lat,stop_lon,location_type,parent_station',
      'place_PA,Palo Alto Caltrain Station,37.44,-122.16,1,',
      '70171,Palo Alto Caltrain Station Northbound,37.44,-122.16,0,place_PA',
      '70172,Palo Alto Caltrain Station Southbound,37.44,-122.16,0,place_PA',
      '70011,San Francisco Caltrain,37.77,-122.39,0,',
      '70012,San Francisco Caltrain,37.77,-122.39,0,',
      '99999,Unused Stop,37.0,-122.0,0,',
    ].join('\n'),
    'routes.txt': 'route_id,route_short_name,route_long_name,route_type,route_color\nL1,Local,Local Weekday,2,\nBUS,Bus,Bus Bridge,3,',
    'calendar.txt':
      'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nwk,1,1,1,1,1,0,0,20260101,20261231',
    'calendar_dates.txt': 'service_id,date,exception_type\nwk,20261225,2',
    'trips.txt': 'route_id,service_id,trip_id,trip_headsign,trip_short_name,direction_id\nL1,wk,t1,San Jose Diridon,101,0\nBUS,wk,b1,X,,0',
    'stop_times.txt': [
      'trip_id,arrival_time,departure_time,stop_id,stop_sequence',
      't1,08:00:00,08:00:00,70012,1',
      't1,08:40:00,08:41:00,70172,2',
      'b1,08:00:00,08:00:00,70011,1',
      'b1,09:00:00,09:00:00,70171,2',
    ].join('\n'),
  };
  const b = buildBundle(files, 'v1');
  assert.deepEqual(b.stations.map((s) => [s.id, s.name]), [
    ['70011', 'San Francisco'],
    ['place_PA', 'Palo Alto'],
  ]);
  assert.deepEqual(b.stations[0].platformIds, ['70011', '70012']);
  assert.equal(b.routes.length, 1, 'bus routes are dropped');
  assert.equal(b.trips.length, 1);
  assert.deepEqual(b.trips[0].stops, [
    ['70011', 28800, 28800, '70012'],
    ['place_PA', 31200, 31260, '70172'],
  ]);
  assert.equal(b.trips[0].trainNumber, '101');
  assert.equal(b.trips[0].headsign, 'San Jose Diridon');
  assert.deepEqual(b.services[0].removed, ['20261225']);
});
