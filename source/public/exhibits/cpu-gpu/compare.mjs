import { makeFactoryFloor } from './floor.mjs';
import { evaluateRelationalQuery, relationalQueryIds } from './relational.mjs';

// Both sides process the same stream of independent jobs, one job at a time.
// Ticks model the cost balance in this example, not real hardware.
export const factoryCompareBudget=12;
export const factoryCompareTickMs=740;
const compareBusCapacity=24;
const compareBusTicks=2;
// Anchor only workload analogues, not unrelated lookup, spill, or join cases.
// Whole-suite cold TPC-H SF10000 (NVIDIA/Sirius), and warm ClickBench Q5.
export const compareCalibration={
  bulk:{cpuSeconds:2369.4,gpuSeconds:729.9,cpuTicks:12,gpuWave:.45},
  scan:{cpuSeconds:.091,gpuSeconds:.019,cpuTicks:9.6,gpuWave:.7},
};
const compareTargetTicks=id=>{
  const anchor=compareCalibration[id];
  return anchor.cpuTicks*anchor.gpuSeconds/anchor.cpuSeconds;
};
function compareCopy(load,trip=1,trips=1){
  return [compareBusTicks,'copy',0,'Copy '+load+(load===1?' cell':' cells'),{load,capacity:compareBusCapacity,trip,trips,unit:'cells'}];
}
function compareWaves(rows,width,{ticks=1,action='Check'}={}){
  return Array.from({length:Math.ceil(rows/width)},(_,i)=>{
    const active=Math.min(width,rows-i*width);
    return [ticks,'work',active,action+' '+active+(active===1?' price':' prices')];
  });
}
function comparePackedScan(rows,cellsPerRow,{trim=false,waveTicks=1,returnTicks=1}={}){
  // Preserve row boundaries, so each group starts on the GPU only after its copy.
  const rowsPerTrip=Math.floor(compareBusCapacity/cellsPerRow);
  const trips=Math.ceil(rows/rowsPerTrip);
  const result=trim?[[1,'idle',0,'CPU picks Total']]:[];
  for(let trip=1;trip<=trips;trip++){
    const count=Math.min(rowsPerTrip,rows-(trip-1)*rowsPerTrip);
    result.push(compareCopy(count*cellsPerRow,trip,trips),...compareWaves(count,9,{ticks:waveTicks}));
  }
  result.push([returnTicks,'return',0,'Return the matches']);
  return result;
}
const compareSteps={
  lookup:{ title:'Find one order by ID', setup:'The CPU uses an index to go straight to the order. The GPU example scans 24 IDs from RAM.',
    cpu:[[1,'work',1,'Index lookup']],
    gpu:[compareCopy(24),...compareWaves(24,9),[1,'return',0,'Return the order']],
    cause:'DuckDB can probe an eligible ART index without scanning the column. The modeled GPU scan reads the IDs in batches. This does not claim Sirius offloads the ART probe.' },
  bulk:{ title:'How many of the 24 orders cost more than $100?', setup:'The prices start in RAM. The GPU can bring all 24 across in one trip.',
    cpu:compareWaves(24,3,{ticks:compareCalibration.bulk.cpuTicks/8}),
    gpu:comparePackedScan(24,1,{waveTicks:compareCalibration.bulk.gpuWave,
      returnTicks:compareTargetTicks('bulk')-compareBusTicks-3*compareCalibration.bulk.gpuWave}),
    cause:'One copy is enough. The nine GPU lanes finish enough work to make up for that trip.' },
  scan:{ title:'How many different prices are there?', setup:'Each price counts once. The prices are already in GPU memory, so there’s no shuttle.',
    cpu:[...compareWaves(18,3,{ticks:(compareCalibration.scan.cpuTicks-.6)/6,action:'Dedup'}),[.6,'return',0,'Merge distinct counts']],
    gpu:[...compareWaves(18,9,{ticks:compareCalibration.scan.gpuWave,action:'Dedup'}),
      [compareTargetTicks('scan')-2*compareCalibration.scan.gpuWave,'return',0,'Merge and return count']],
    cause:'The resident column skips the upload. Each machine deduplicates its batches, then combines the distinct values.' },
  wide:{ title:'How many of the 18 orders cost more than $100?', setup:'This version copies three fields per order. That’s 54 cells, or three shuttle trips.',
    cpu:compareWaves(18,3),
    gpu:comparePackedScan(18,3),
    cause:'Copying whole rows takes 24, 24, then 6 cells here. That is a comparison baseline, not a claim that Sirius always reads or transfers unused columns.' },
  trim:{ title:'How many of the 18 orders cost more than $100?', setup:'Same query as Copy whole orders. Send only the price: 18 cells fit in one trip.',
    cpu:compareWaves(18,3),
    gpu:comparePackedScan(18,1,{trim:true}),
    cause:'Reading only Total avoids two bus trips here. Column pruning can happen during a real scan; it does not require a separate CPU pass.' },
  join:{ title:'Match orders to their line items', setup:'DuckDB fits its working data in RAM. In this scenario Sirius runs out of GPU and pinned host memory, so it uses SSD.',
    cpu:[[4,'work',3,'Join in memory']],
    gpu:[compareCopy(24),[2,'work',9,'Build join'],[4,'ssd',0,'Spill to storage'],[1,'work',9,'Finish join'],[1,'return',0,'Return the matches']],
    cause:'Sirius can keep batches in pinned host RAM before falling back to disk. A full GPU alone does not imply an SSD spill. DuckDB can also spill if its memory is insufficient.' },
};
for(const id of relationalQueryIds){
  const algebra=evaluateRelationalQuery(id);
  const lane=device=>algebra.steps.map((step,operator)=>{
    const limit=device==='cpu'?3:9;
    const work=typeof step.from==='number'?step.from:limit;
    const label=device==='gpu'?(step.sirius??step.name):step.name;
    return [step[device],'work',Math.min(limit,work),label,{operator}];
  });
  compareSteps[id]={...algebra,algebra:true,cpu:lane('cpu'),gpu:[...lane('gpu'),[1,'return',0,'Return result rows']]};
}
const stepsDuration=steps=>steps.reduce((sum,step)=>sum+step[0],0);
function compareLane(steps,time,budget=factoryCompareBudget){
  const jobTime=stepsDuration(steps);
  const complete=Math.floor(time/jobTime);
  let within=time-complete*jobTime;
  if(time>=budget)return {phase:'done',progress:1,active:0,label:'Time’s up',complete};
  for(const [duration,phase,active,label,cargo] of steps){
    if(within<duration)return {phase,progress:within/duration,active,label,complete,...cargo};
    within-=duration;
  }
  throw Error('Unreachable compare lane phase');
}
export function simulateFactoryCompare(id,tick,budget=factoryCompareBudget){
  const selected=compareSteps[id];
  if(!selected)throw RangeError('Unknown compare case');
  const time=Math.min(budget,Math.max(0,tick));
  const gpu=compareLane(selected.gpu,time,budget);
  if(id==='scan'||selected.algebra)gpu.resident=true;
  return {cpu:compareLane(selected.cpu,time,budget),gpu};
}

export function mountFactoryCompare(root){
  const element=name=>root.querySelector('[data-'+name+']');
  const floor=makeFactoryFloor();
  element('compare-floor').append(floor.node);
  const buttons=[...root.querySelectorAll('[data-floor-case]')];
  const plan=element('algebra-plan'), algebraOutput=element('algebra-output');
  let operatorNodes=[];
  function renderAlgebra(model){
    plan.hidden=!model.algebra;
    algebraOutput.hidden=true;
    operatorNodes=[];
    if(!model.algebra)return;
    operatorNodes=model.steps.map(step=>{
      const node=document.createElement('li');
      const title=document.createElement('strong');
      const meaning=document.createElement('span');
      const numbers=document.createElement('small');
      title.textContent=step.symbol+' '+step.name;
      meaning.textContent=step.detail;
      numbers.textContent=step.from+' → '+step.to+' rows';
      node.append(title,meaning,numbers);
      return node;
    });
    element('algebra-ops').replaceChildren(...operatorNodes);
    algebraOutput.textContent=(model.labels.length?model.labels.length+' output '+(model.labels.length===1?'row':'rows')+': '+model.labels.join(' · '):'No matching rows.');
  }
  function markAlgebra(state){
    for(const [i,node] of operatorNodes.entries()){
      const cpu=i===state.cpu.operator,gpu=i===state.gpu.operator;
      if(node.hasAttribute('data-cpu')!==cpu)node.toggleAttribute('data-cpu',cpu);
      if(node.hasAttribute('data-gpu')!==gpu)node.toggleAttribute('data-gpu',gpu);
    }
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const toggle=element('floor-toggle'), skip=element('floor-skip');
  let selected='lookup',active=false,running=false,frame=0,time=0,last=null;

  function draw(){
    const state=simulateFactoryCompare(selected,time);
    floor.paint(state);
    markAlgebra(state);
    element('floor-cpu-count').textContent=String(state.cpu.complete);
    element('floor-gpu-count').textContent=String(state.gpu.complete);
    element('floor-tick').textContent=String(Math.floor(time));
    element('floor-tick').closest('.qp-compare-time').style.setProperty('--tick-progress',time/factoryCompareBudget*100+'%');
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;last=null;running=false;
  }
  function finish(){
    stop();time=factoryCompareBudget;draw();
    const outcome=simulateFactoryCompare(selected,time);
    root.dataset.floorWinner=outcome.cpu.complete===outcome.gpu.complete?'tie':outcome.cpu.complete>outcome.gpu.complete?'cpu':'gpu';
    element('floor-result').textContent=compareSteps[selected].cause;
    const ratio=element('floor-ratio'), model=compareSteps[selected];
    ratio.hidden=!compareCalibration[selected];
    if(!ratio.hidden)ratio.textContent=(stepsDuration(model.cpu)/stepsDuration(model.gpu)).toFixed(2)+'× modeled speedup per query';

    algebraOutput.hidden=!compareSteps[selected].algebra;
    toggle.textContent='Replay';
    skip.disabled=true;
  }
  function run(now){
    if(!active||!running)return;
    if(reduced.matches){finish();return;}
    if(last!==null)time+=Math.min(80,now-last)/factoryCompareTickMs;
    last=now;
    if(time>=factoryCompareBudget){finish();return;}
    draw();frame=requestAnimationFrame(run);
  }
  function play(){
    if(!active)return;
    if(reduced.matches){finish();return;}
    if(time>=factoryCompareBudget){time=0;draw();}
    last=null;running=true;toggle.textContent='Pause';skip.disabled=false;
    root.removeAttribute('data-floor-winner');
    element('floor-result').textContent='';
    element('floor-ratio').hidden=true;
    algebraOutput.hidden=true;
    frame=requestAnimationFrame(run);
  }
  function explain(steps){
    const phases=[];
    for(const [duration,,,label] of steps){
      const previous=phases.at(-1);
      if(previous?.label===label)previous.duration+=duration;
      else phases.push({duration,label});
    }
    return phases.map(({duration,label})=>label+' '+Number(duration.toFixed(2))).join(' + ');
  }
  function choose(id){
    stop();selected=id;time=0;root.dataset.activeFloorCase=id;
    const model=compareSteps[id];
    renderAlgebra(model);
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.floorCase===id));
    element('floor-task').textContent=model.title;
    element('floor-setup').textContent=model.setup;
    element('floor-costs').textContent='Ticks per job: CPU '+explain(model.cpu)+'. GPU '+explain(model.gpu)+'.';
    element('floor-calibration').hidden=!compareCalibration[id];
    for(const anchor of root.querySelectorAll('[data-calibration-case]'))anchor.hidden=anchor.dataset.calibrationCase!==id;
    draw();play();
  }
  for(const [index,button] of buttons.entries()){
    button.onclick=()=>choose(button.dataset.floorCase);
    button.onkeydown=event=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
      event.preventDefault();
      const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[event.key];
      const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:
        (index+buttons.length+delta)%buttons.length;
      buttons[next].focus();choose(buttons[next].dataset.floorCase);
    };
  }
  toggle.onclick=()=>{
    if(running){stop();toggle.textContent='Resume';}
    else play();
  };
  skip.onclick=finish;
  document.addEventListener('visibilitychange',()=>{
    if(active&&running&&document.hidden){stop();toggle.textContent='Resume';}
  });
  return {enter(){active=true;choose(selected);},leave(){active=false;stop();}};
}
