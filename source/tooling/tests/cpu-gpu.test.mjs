import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareScanCosts, smallQueryMoments, memoryPuzzle, planQuery, stateAt, machine, routesFor, runWorkload, workloadFloor } from '../../public/exhibits/cpu-gpu/model.mjs';
import { datasets, customers, orders, items, products, matchingIds } from '../../public/exhibits/cpu-gpu/store.mjs';
import { lessons as campaign, jobs } from '../../public/exhibits/cpu-gpu/campaign.mjs';

test('store relationships actually resolve their foreign keys',()=>{
  assert.ok(orders.every(row=>customers.some(c=>c.id===row.customer_id)));
  assert.ok(items.every(row=>orders.some(o=>o.id===row.order_id)&&products.some(p=>p.id===row.product_id)));
});
test('all routes preserve the result; no frame exceeds capacity',()=>{
  for(const level of campaign)for(const device of ['observe','cpu','gpu'])for(const early of [false,true])for(const project of [false,true]){
    const plan=planQuery(level,{device,early,project});
    assert.equal(plan.correct,true);
    assert.deepEqual(plan.ids,matchingIds(datasets[level.size],level.query));
    assert.equal(stateAt(plan,plan.end).count,plan.total);
    assert.ok(plan.steps.filter(s=>s.kind==='copy').every(s=>s.cells+s.baseline<=machine.cellCapacity));
  }
  assert.equal(planQuery(campaign[0],{device:'observe'}).total,2);
});
test('small and large favor different processors; batching changes copy and launch counts',()=>{
  const ms=(i,device)=>planQuery(campaign[i],{device}).end;
  assert.ok(ms(0,'cpu')<ms(0,'gpu'));
  assert.ok(ms(1,'gpu')<ms(1,'cpu'));
  assert.equal(planQuery(campaign[2],{device:'gpu',half:true}).copyCount,5);
  assert.equal(planQuery(campaign[2],{device:'gpu'}).copyCount,3);
});
test('projection shrinks payload and filtering early shrinks intermediate join rows',()=>{
  const wide=planQuery(campaign[3],{device:'gpu'}),thin=planQuery(campaign[3],{device:'gpu',project:true});
  const late=planQuery(campaign[4],{device:'gpu'}),early=planQuery(campaign[4],{device:'gpu',early:true});
  assert.ok(thin.inputCells<wide.inputCells);
  assert.ok(early.intermediate<late.intermediate);
  assert.deepEqual(early.ids,late.ids);
  assert.equal(new Set(late.ids).size,late.total);
});
test('changing a cutoff reuses the West copy but evaluates a new correct answer',()=>{
  const options={device:'gpu',early:true,project:true,pin:true};
  const plan=planQuery(campaign[5],options);
  const next={...campaign[5],query:{...campaign[5].query,cutoff:150}};
  const warm=planQuery(next,options,plan.nextCache);
  assert.ok(warm.warm);
  assert.equal(warm.copyCount,0);
  assert.ok(warm.total<plan.total);
});
test('the mixed queue supports effective reuse and an attainable reference',()=>{
  const routes={sales100:routesFor(jobs[1]).at(-1),sales125:routesFor(jobs[4]).at(-1)};
  const baseline=runWorkload(jobs,{});
  const hybrid=runWorkload(jobs,routes);
  assert.ok(hybrid.records.at(-1).plan.warm);
  assert.ok(hybrid.total<baseline.total);
  const floor=workloadFloor(jobs);
  assert.ok(floor>0&&floor<=hybrid.total);
});

test('ranking returns all order IDs in descending price order and charges for readback and merge',()=>{
  const rank=jobs.find(job=>job.query.type==='sort');
  const plan=planQuery(rank,{device:'gpu'});
  assert.deepEqual(plan.ids,matchingIds(datasets.warehouse,rank.query));
  assert.equal(plan.ids[0],7);
  assert.ok(plan.steps.some(step=>step.kind==='return'&&step.end-step.start>150));
  assert.ok(plan.steps.some(step=>step.kind==='merge'));
});

test('all selectable workload routes satisfy the independent answer and efficiency checks',()=>{
  const seed=planQuery(campaign.at(-1),{device:'gpu',early:true,project:true,pin:true}).nextCache;
  for(const job of jobs)for(const route of routesFor(job))for(const cache of [null,seed]){
    const plan=planQuery(job,route,cache);
    assert.ok(plan.correct);
    assert.ok(plan.peak<=machine.cellCapacity);
    assert.equal(plan.steps.reduce((total,step)=>total+step.end-step.start,0),plan.end);
  }
});

test('the memory challenge reaches one copy only with the right fields and rows',()=>{
  const initial=memoryPuzzle();
  assert.equal(initial.batches.length,5);
  assert.equal(initial.batches[0].cells.length,48);
  assert.ok(initial.valid);assert.equal(initial.solved,false);
  assert.equal(memoryPuzzle({removed:['region']}).valid,false);
  assert.equal(memoryPuzzle({early:true,removed:['total']}).valid,false);
  const solution=memoryPuzzle({early:true,removed:['region','customer']});
  assert.ok(solution.solved);
  assert.equal(solution.gpu.inputCells,40);
  assert.deepEqual(solution.gpu.ids,initial.gpu.ids);
});

test('small-query moments show an actual wait, CPU completion, then equal results',()=>{
  const cpu=planQuery(campaign[0],{device:'cpu'}),gpu=planQuery(campaign[0],{device:'gpu'});
  const [copy,lead,done]=smallQueryMoments(cpu,gpu);
  assert.equal(stateAt(gpu,copy.end).step.kind,'copy');
  assert.equal(stateAt(cpu,copy.end).step.kind,'filter');
  assert.equal(stateAt(cpu,lead.start).step,undefined);
  assert.equal(stateAt(gpu,lead.start).step.kind,'filter');
  assert.equal(stateAt(cpu,done.start).count,stateAt(gpu,done.start).count);
});

test('the scan explanation accounts for the whole gap and flips with input size',()=>{
  const summaries=campaign.slice(0,2).map(level=>compareScanCosts(
    planQuery(level,{device:'cpu'}),planQuery(level,{device:'gpu'})));
  assert.deepEqual(summaries[0],{saved:655,overhead:867,delta:-212});
  assert.deepEqual(summaries[1],{saved:2785,overhead:1263,delta:1522});
  for(const {saved,overhead,delta} of summaries)assert.equal(saved-overhead,delta);
});

test('guided GPU copy moves from five trips to two to one without changing the answer',()=>{
  const states=[memoryPuzzle(),memoryPuzzle({early:true}),memoryPuzzle({early:true,removed:['customer','region']})];
  assert.deepEqual(states.map(plan=>plan.batches.length),[5,2,1]);
  assert.deepEqual(states.map(plan=>plan.batches[0].cells.length),[48,48,40]);
  assert.deepEqual(states.map(plan=>plan.gpu.inputCells),[240,80,40]);
  assert.deepEqual(states.map(plan=>plan.gpu.ids),Array(3).fill(states[0].cpu.ids));
  assert.equal(states[2].gpu.total,17);
});
