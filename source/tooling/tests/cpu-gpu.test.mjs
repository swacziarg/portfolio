import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRace, scenarios, sample, lanes } from '../../public/exhibits/cpu-gpu/model.mjs';

test('CPU and GPU independently check every order without exceeding available lanes or memory', () => {
  for (const key of Object.keys(scenarios)) for (const expanded of [false, true]) {
    const race = buildRace(key, expanded);
    for (const id of ['cpu','gpu']) {
      const track = race[id];
      for (const stage of track.stages) {
        if (stage.kind === 'check') assert.ok(stage.count <= lanes[id]);
        if (id === 'gpu') assert.ok(stage.count <= race.room);
        assert.ok(stage.end > stage.start);
      }
      assert.equal(track.stages.filter(s => s.kind === 'check').reduce((n,x)=>n+x.count,0), race.orders);
      assert.equal(sample(track, 0).done, 0);
      assert.equal(sample(track, track.end).done, race.orders);
      assert.equal(sample(track, track.end).kind, 'done');
      assert.equal(sample(track, track.end + 60).working, 0);
    }
  }
});
test('a small query rewards starting sooner; the bigger query rewards checking in parallel', () => {
  const one = buildRace('one'), many = buildRace('many');
  assert.equal(sample(one.cpu, 0).kind, 'check');
  assert.equal(sample(one.gpu, 0).kind, 'copy');
  assert.ok(one.cpu.end < one.gpu.end);
  assert.ok(many.gpu.end < many.cpu.end);
  assert.ok(many.gpu.stages.some(s => s.kind === 'check' && s.count === 12));
});
test('more GPU memory changes batch count and winner without changing CPU or job size', () => {
  const small = buildRace('memory'), large = buildRace('memory', true);
  assert.deepEqual(small.cpu, large.cpu);
  assert.equal(small.orders, large.orders);
  assert.ok(small.cpu.end < small.gpu.end && large.gpu.end < large.cpu.end);
  for (const [race, trips] of [[small,4],[large,2]]) {
    assert.equal(race.gpu.stages.filter(s => s.kind === 'copy').length, trips);
    assert.equal(sample(race.gpu, 1).loaded, 0);
    assert.equal(sample(race.gpu, race.gpu.stages[0].end).loaded, race.room);
  }
});

test('both sides get the same receipt amounts; exactly $100 is not a match', () => {
  assert.deepEqual(buildRace('one').prices, [128]);
  assert.equal(buildRace('many').prices.filter(amount => amount > 100).length, 5);
  const tight = buildRace('memory');
  assert.equal(tight.prices.length, 24);
  assert.deepEqual(tight.prices, buildRace('memory', true).prices);
});
