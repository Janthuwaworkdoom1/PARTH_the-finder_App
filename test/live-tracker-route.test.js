const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sampleRoute, totalDistance, waypoints, distance } = require('./live-tracker-route');

test('journey starts in Colombo and parks at Galle without looping', () => {
  const start = sampleRoute(0);
  assert.equal(start.latitude, waypoints[0][0]);
  assert.equal(start.longitude, waypoints[0][1]);
  assert.equal(start.arrived, false);
  for (const travelled of [totalDistance, totalDistance + 100000]) {
    const end = sampleRoute(travelled);
    assert.ok(Math.abs(end.latitude - waypoints.at(-1)[0]) < 1e-10);
    assert.ok(Math.abs(end.longitude - waypoints.at(-1)[1]) < 1e-10);
    assert.equal(end.arrived, true);
  }
});

test('successive updates follow distance along the route without waypoint jumps', () => {
  const stride = 60 / 3.6 * 20;
  let previous = sampleRoute(0);
  for (let travelled = stride; travelled < totalDistance + stride; travelled += stride) {
    const point = sampleRoute(travelled);
    assert.ok(Number.isFinite(point.latitude) && Number.isFinite(point.longitude));
    assert.ok(point.heading >= 0 && point.heading < 360);
    assert.ok(distance([previous.latitude, previous.longitude], [point.latitude, point.longitude]) <= stride * 1.001);
    previous = point;
  }
});
