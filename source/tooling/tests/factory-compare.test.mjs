import test from 'node:test';
import assert from 'node:assert/strict';
import { compareCalibration, factoryCompareBudget, factoryCompareTickMs, simulateFactoryCompare } from '../../public/exhibits/cpu-gpu/compare.mjs';

const byCase={lookup:[12,2],bulk:[1,3],scan:[1,5],wide:[2,1],trim:[2,2],join:[3,1]};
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
  assert.equal(simulateFactoryCompare('join',4.25).gpu.phase,'ssd');
  assert.equal(simulateFactoryCompare('join',4.25).cpu.phase,'work');
});

test('cold batches carry exact payloads with fixed capacity and repeat per query',()=>{
  const sample=(id,tick)=>{
    const {phase,load,capacity,trip,trips,unit}=simulateFactoryCompare(id,tick).gpu;
    return {phase,load,capacity,trip,trips,unit};
  };
  const expected=(load,trip,trips)=>({phase:'copy',load,capacity:24,trip,trips,unit:'cells'});
  assert.deepEqual(sample('lookup',.5),expected(24,1,1));
  assert.deepEqual(sample('bulk',.5),expected(24,1,1));
  assert.deepEqual([sample('wide',.5),sample('wide',3.5),sample('wide',6.5)],[expected(24,1,3),expected(24,2,3),expected(6,3,3)]);
  assert.deepEqual(sample('wide',10.5),expected(24,1,3));
  assert.deepEqual(sample('trim',1.5),expected(18,1,1));
  assert.equal(sample('scan',0).load,undefined);
  assert.ok(factoryCompareTickMs*2>=1200);
  assert.ok(factoryCompareTickMs*factoryCompareBudget>=8000 && factoryCompareTickMs*factoryCompareBudget<=10000);
});

test('calibrated cases reproduce the published ratio but retain their own timing units',()=>{
  function completion(id,device){
    let lo=0,hi=factoryCompareBudget;
    for(let i=0;i<48;i++){
      const probe=(lo+hi)/2;
      if(simulateFactoryCompare(id,probe)[device].complete>0)hi=probe;else lo=probe;
    }
    return hi;
  }
  for(const [id,{cpuSeconds,gpuSeconds}] of Object.entries(compareCalibration)){
    const modelRatio=completion(id,'cpu')/completion(id,'gpu');
    assert.ok(Math.abs(modelRatio-cpuSeconds/gpuSeconds)<1e-9,id);
  }
});
