import test from 'node:test';
import assert from 'node:assert/strict';
import { factoryCompareBudget, simulateFactoryCompare } from '../../public/exhibits/cpu-gpu/compare.mjs';

const byCase={lookup:[12,3],scan:[2,4],join:[3,1]};
for(const [id,done] of Object.entries(byCase)){
  test(`compare: ${id} counts only completed jobs on the same clock`,()=>{
    const finish=simulateFactoryCompare(id,factoryCompareBudget);
    assert.deepEqual([finish.cpu.complete,finish.gpu.complete],done);
    assert.equal(finish.cpu.phase,'done');
    assert.equal(finish.gpu.phase,'done');
    assert.deepEqual(simulateFactoryCompare(id,100),finish);
    const previous={cpu:0,gpu:0};
    for(let tick=0;tick<factoryCompareBudget;tick+=.125){
      const parts=simulateFactoryCompare(id,tick);
      for(const [key,state] of Object.entries(parts)){
        assert.ok(state.progress>=0&&state.progress<1);
        assert.ok(state.complete>=previous[key]);
        assert.ok(state.active<=(key==='cpu'?3:9));
        if(['copy','ssd','return'].includes(state.phase))assert.equal(state.active,0);
        previous[key]=state.complete;
      }
    }
  });
}

test('warm rows bypass copying; the modeled large join actually spills',()=>{
  assert.equal(simulateFactoryCompare('lookup',.75).gpu.phase,'copy');
  assert.equal(simulateFactoryCompare('lookup',.75).cpu.phase,'work');
  const warm=new Set(Array.from({length:120},(_,i)=>simulateFactoryCompare('scan',i/10).gpu.phase));
  assert.deepEqual([...warm],['work','return']);
  assert.equal(simulateFactoryCompare('join',4).gpu.phase,'ssd');
  assert.equal(simulateFactoryCompare('join',4).cpu.phase,'work');
});
