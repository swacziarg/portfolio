import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makePlan, stateAt, machine } from '../../public/exhibits/cpu-gpu/model.mjs';
import { datasets, relationships, schema } from '../../public/exhibits/cpu-gpu/store.mjs';

test('the linked store schema points child foreign keys to parent IDs', () => {
  for (const edge of relationships) {
    assert.ok(schema[edge.from] && schema[edge.to]);
    assert.match(edge.target,/\.id$/);
  }
  assert.equal(relationships.find(edge=>edge.id==='product-item').key,'order_items.product_id');
});
test('observation, CPU and GPU all check the same inputs and produce the same answer', () => {
  for(const [name,data] of Object.entries(datasets)) for(const device of ['observe','cpu','gpu']) {
    const plan=makePlan(data,device);
    const end=stateAt(plan,plan.end);
    assert.deepEqual(end.done,data.units);
    assert.equal(end.count,name==='small'?2:12);
    for(const stage of plan.frames){
      if(stage.kind==='copy')assert.ok(stage.units.length<=machine.gpuSlots);
      if(stage.kind==='filter')assert.ok(stage.units.length<=(device==='gpu'?machine.gpuWorkers:machine.cpuWorkers));
    }
  }
});
test('copies occupy slots without removing source data and reuse skips only the input copy', () => {
  const data=datasets.small;
  const cold=makePlan(data,'gpu'),warm=makePlan(data,'gpu',true);
  const half=stateAt(cold,cold.frames[0].end/2);
  assert.equal(half.uploaded,3);
  assert.equal(data.units.length,6);
  assert.ok(!warm.frames.some(frame=>frame.kind==='copy'));
  assert.ok(warm.frames.some(frame=>frame.kind==='launch'));
  assert.ok(warm.frames.some(frame=>frame.kind==='return'));
  assert.ok(warm.end<cold.end);
});
test('small and large cold queries favor different devices in the model', () => {
  assert.ok(makePlan(datasets.small,'cpu').end<makePlan(datasets.small,'gpu').end);
  assert.ok(makePlan(datasets.large,'gpu').end<makePlan(datasets.large,'cpu').end);
});
