import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRace, sizes, sample, lanes } from '../../public/exhibits/cpu-gpu/model.mjs';

test('both paths filter every row, respecting GPU memory and parallel batch limits', () => {
  for (const id of Object.keys(sizes)) for (const expanded of [true,false]) for (const resident of [true,false]) {
    const plan = buildRace(id, { expanded, resident });
    for (const device of ['cpu','gpu']) {
      const { stages, end } = plan[device];
      assert.equal(stages.filter(s => s.kind === 'check').reduce((total, s) => total + s.count, 0), plan.orders);
      assert.ok(stages.every(s => s.count <= (device === 'gpu' ? plan.room : lanes.cpu)));
      assert.equal(sample(plan[device], end).done, plan.orders);
    }
  }
});
test('a resident GPU copy skips transfer without changing the result', () => {
  const cold = buildRace('many'), warm = buildRace('many', { resident: true });
  assert.equal(cold.matches, 5);
  assert.equal(cold.matches, warm.matches);
  assert.deepEqual(cold.cpu, warm.cpu);
  assert.equal(sample(cold.gpu, 0).kind, 'copy');
  assert.equal(sample(warm.gpu, 0).kind, 'check');
  assert.ok(warm.gpu.end < cold.gpu.end);
});
test('a working set that does not fit needs batches; extra memory changes their count', () => {
  const small = buildRace('memory', { resident: true }), large = buildRace('memory', { expanded: true });
  assert.equal(small.onGpu, false);
  assert.equal(small.gpu.stages.filter(s => s.kind === 'copy').length, 4);
  assert.equal(large.gpu.stages.filter(s => s.kind === 'copy').length, 2);
  assert.equal(small.matches, large.matches);
  assert.ok(small.cpu.end < small.gpu.end && large.gpu.end < large.cpu.end);
});
test('in this model transfer dominates a one-row check, while the CPU needs more waves for 12', () => {
  const tiny = buildRace('one'), medium = buildRace('many');
  assert.ok(tiny.cpu.end < tiny.gpu.end);
  assert.ok(tiny.cpu.end < buildRace('one', { resident: true }).gpu.end);
  assert.ok(medium.gpu.end < medium.cpu.end);
});
