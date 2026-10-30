const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function animationHarness() {
  let nextId = 0;
  const frames = new Map();
  const exports = {};
  const source = fs.readFileSync(require.resolve('../src/utils/animateCoordinate.ts'), 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(output, {
    exports,
    requestAnimationFrame(callback) { frames.set(++nextId, callback); return nextId; },
    cancelAnimationFrame(id) { frames.delete(id); },
  });
  return {
    animate: exports.animateCoordinate,
    tick(time) { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(time)); },
    frames,
  };
}

test('marker receives intermediate coordinates and arrives exactly at the new GPS fix', () => {
  const h = animationHarness();
  const from = { latitude: 6.9271, longitude: 79.8612 };
  const to = { latitude: 6.91, longitude: 79.85 };
  const points = [];
  h.animate(from, to, 1000, point => points.push(point));
  h.tick(0); h.tick(500); h.tick(1000);
  assert.equal(points.length, 3);
  assert.ok(Math.abs(points[1].latitude - (from.latitude + to.latitude) / 2) < 1e-10);
  assert.equal(points.at(-1).latitude, to.latitude);
  assert.equal(points.at(-1).longitude, to.longitude);
  assert.equal(h.frames.size, 0);
});

test('a new GPS fix continues from the visible position and cancels old frames', () => {
  const h = animationHarness();
  let visible = { latitude: 6.92, longitude: 79.86 };
  const stop = h.animate(visible, { latitude: 6.90, longitude: 79.85 }, 1000, point => { visible = point; });
  h.tick(0); h.tick(400);
  const midway = { ...visible };
  stop();
  assert.equal(h.frames.size, 0);
  h.animate(visible, { latitude: 6.88, longitude: 79.84 }, 1000, point => { visible = point; });
  h.tick(500);
  assert.equal(visible.latitude, midway.latitude);
  h.tick(1500);
  assert.equal(visible.latitude, 6.88);
  assert.equal(h.frames.size, 0);
});
