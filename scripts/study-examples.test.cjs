// From the repository root: node --test scripts/study-examples.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const frame = require('../apps/fabframe/engineering.js');
const pump = require('../apps/pumpops/curve-core.js');

test('600 × 400 mm stand: rail lengths exclude both 25 mm legs', () => {
  const { parts, rows } = frame.geometry(600, 400, 700, 25, 'open');
  assert.equal(parts.length, 12);
  assert.deepEqual(rows, [['Leg', 700, 4], ['Width rail', 550, 4], ['Depth rail', 350, 4]]);
  assert.equal(rows.reduce((sum, [, length, count]) => sum + length * count, 0), 6400);
});

test('pump example: comparable service and consistent energy difference', () => {
  const { eligible, result } = pump.assess(pump.demo());
  assert.equal(eligible, true);
  assert.ok(Number.isFinite(result.kwh));
  assert.ok(Math.abs(result.energyA - result.energyB - result.kwh) < 1e-6);
});

test('reject a nonphysical fluid density', () => {
  assert.throws(() => pump.assess({ ...pump.demo(), density: -1 }));
});
