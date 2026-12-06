import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at, buildRace, workloads, GPU_LANES, CPU_LANES } from '../../public/exhibits/cpu-gpu/model.mjs';

test('CUDA teaching model respects work lanes, batch capacity, and complete tile work',()=>{
 for(const workload of Object.keys(workloads))for(const capacity of [8,16]){
  const race=buildRace(workload,capacity);
  for(const [name,limit] of [['cpu',CPU_LANES],['gpu',GPU_LANES]]){
   const stages=race[name];
   const processed=stages.filter(s=>s.kind==='compute').flatMap(s=>s.ids);
   assert.deepEqual(processed,race.tiles);
   for(const s of stages){
    if(s.kind==='compute')assert.ok(s.ids.length<=limit);
    if(s.memory)assert.ok(s.memory.length<=capacity);
    for(let t=s.from;t<s.to;t++)assert.ok(at(stages,t).memory.length<=capacity);
   }
  }
 }
});
test('Lookup, residency, and batch tradeoffs are distinct',()=>{
 const lookup=buildRace('lookup',16);
 assert.ok(lookup.cpuEnd<lookup.gpuEnd);
 const warm=buildRace('scan',16,Array.from({length:16},(_,i)=>i));
 const cold=buildRace('scan',16);
 assert.ok(warm.gpuEnd<warm.cpuEnd&&warm.gpuEnd<cold.gpuEnd);
 assert.ok(warm.gpu.every(s=>s.kind!=='copy'));
 const small=buildRace('wide',8),large=buildRace('wide',16);
 assert.equal(small.gpu.filter(s=>s.kind==='copy').length,4);
 assert.equal(large.gpu.filter(s=>s.kind==='copy').length,2);
 assert.ok(small.gpuEnd>large.gpuEnd);
});
