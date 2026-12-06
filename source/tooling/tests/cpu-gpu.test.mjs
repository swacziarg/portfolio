import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestTime, matches, scorePlan } from '../../public/exhibits/cpu-gpu/model.mjs';

test('the sample query requires West and a total strictly over $100', () => {
  assert.equal(matches('West', 128), true);
  assert.equal(matches('West', 100), false);
  assert.equal(matches('East', 240), false);
});
test('plans that fit always return the same answers; the dashboard changes thresholds', () => {
  for (const mission of ['single','dashboard']) for (const input of ['west','all']) for (const device of ['gpu','cpu']) for (const reuse of [false,true]) {
    const plan = scorePlan(mission, { input, device, reuse });
    if (!plan.valid) continue;
    assert.deepEqual(plan.counts, mission === 'single' ? [120000] : [120000,110000,100000,90000,80000,70000,60000,50000,40000,30000]);
  }
});
test('streaming all rows needs four batches, and keeping all GPU rows is invalid', () => {
  const streamed = scorePlan('dashboard', { input:'all', device:'gpu', reuse:false });
  assert.equal(streamed.batches, 4);
  assert.equal(streamed.valid, true);
  const invalid = scorePlan('dashboard', { input:'all', device:'gpu', reuse:true });
  assert.equal(invalid.valid,false);
  assert.equal(invalid.total,undefined);
});
test('the optimal plan changes from CPU scan to prepared GPU reuse', () => {
  const cpu = scorePlan('single', { input:'all', device:'cpu' });
  const reusable = scorePlan('dashboard', { input:'west', device:'gpu', reuse:true });
  assert.equal(cpu.total, bestTime('single'));
  assert.equal(reusable.total, bestTime('dashboard'));
  assert.equal(cpu.total, 8);
  assert.equal(reusable.total, 18);
  assert.ok(scorePlan('dashboard', { input:'west', device:'cpu', reuse:true }).total > reusable.total);
  assert.ok(scorePlan('dashboard', { input:'west', device:'gpu', reuse:false }).total > reusable.total);
});
