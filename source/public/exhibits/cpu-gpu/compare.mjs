import { makeFactoryFloor } from './floor.mjs';

// Both sides process the same stream of independent jobs, one job at a time.
// Ticks model the cost balance in this example, not real hardware.
export const factoryCompareBudget=12;
const compareSteps={
  lookup:{ title:'Find one order by ID', setup:'Every lookup needs a different row. Nothing is preloaded on the GPU.',
    cpu:[[1,'work',1,'Index lookup']],
    gpu:[[2,'copy',0,'Copy one order'],[1,'work',1,'Index lookup'],[1,'return',0,'Return the order']],
    cause:'One row uses one lane on either machine. The GPU spends the extra ticks moving it.' },
  scan:{ title:'Check 18 prices per scan', setup:'The same table is already in GPU memory.',
    cpu:Array.from({length:6},()=>[1,'work',3,'Check 3 prices']),
    gpu:[[1,'work',9,'Check 9 prices'],[1,'work',9,'Check 9 prices'],[1,'return',0,'Return the matches']],
    cause:'No input copy this time. Nine prices at once beats three, even after returning the result.' },
  join:{ title:'Join orders and items', setup:'The join’s temporary rows fit in CPU memory. In this model, the GPU spills them to SSD.',
    cpu:[[4,'work',3,'Join in memory']],
    gpu:[[1,'copy',0,'Copy input'],[2,'work',9,'Build join'],[5,'ssd',0,'Spill to storage'],[1,'work',9,'Finish join'],[1,'return',0,'Return the matches']],
    cause:'The GPU has more lanes, but this join waits on SSD. Fit the temporary data in memory and that penalty can go away.' },
};
const stepsDuration=steps=>steps.reduce((sum,step)=>sum+step[0],0);
function compareLane(steps,time,budget=factoryCompareBudget){
  const jobTime=stepsDuration(steps);
  const complete=Math.floor(time/jobTime);
  let within=time-complete*jobTime;
  if(time>=budget)return {phase:'done',progress:1,active:0,label:'Time’s up',complete};
  for(const [duration,phase,active,label] of steps){
    if(within<duration)return {phase,progress:within/duration,active,label,complete};
    within-=duration;
  }
  throw Error('Unreachable compare lane phase');
}
export function simulateFactoryCompare(id,tick,budget=factoryCompareBudget){
  const selected=compareSteps[id];
  if(!selected)throw RangeError('Unknown compare case');
  const time=Math.min(budget,Math.max(0,tick));
  const gpu=compareLane(selected.gpu,time,budget);
  if(id==='scan')gpu.resident=true;
  return {cpu:compareLane(selected.cpu,time,budget),gpu};
}

export function mountFactoryCompare(root){
  const element=name=>root.querySelector('[data-'+name+']');
  const floor=makeFactoryFloor();
  element('compare-floor').append(floor.node);
  const buttons=[...root.querySelectorAll('[data-floor-case]')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const toggle=element('floor-toggle');
  let selected='lookup',active=false,running=false,frame=0,time=0,last=null;
  const tickMs=270;
  function draw(){
    const state=simulateFactoryCompare(selected,time);
    floor.paint(state);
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
    const result=simulateFactoryCompare(selected,time);
    root.dataset.floorWinner=result.cpu.complete===result.gpu.complete?'tie':result.cpu.complete>result.gpu.complete?'cpu':'gpu';
    element('floor-result').textContent=compareSteps[selected].cause;
    toggle.textContent='Replay';
  }
  function run(now){
    if(!active||!running)return;
    if(reduced.matches){finish();return;}
    if(last!==null)time+=Math.min(80,now-last)/tickMs;
    last=now;
    if(time>=factoryCompareBudget){finish();return;}
    draw();frame=requestAnimationFrame(run);
  }
  function play(){
    if(!active)return;
    if(reduced.matches){finish();return;}
    if(time>=factoryCompareBudget){time=0;draw();}
    last=null;running=true;toggle.textContent='Pause';
    root.removeAttribute('data-floor-winner');
    element('floor-result').textContent='';
    frame=requestAnimationFrame(run);
  }
  function explain(steps){
    const phases=[];
    for(const [duration,,,label] of steps){
      const previous=phases.at(-1);
      if(previous?.label===label)previous.duration+=duration;
      else phases.push({duration,label});
    }
    return phases.map(({duration,label})=>label+' '+duration).join(' + ');
  }
  function choose(id){
    stop();selected=id;time=0;root.dataset.activeFloorCase=id;
    const model=compareSteps[id];
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.floorCase===id));
    element('floor-task').textContent=model.title;
    element('floor-setup').textContent=model.setup;
    element('floor-costs').textContent='Ticks per job: CPU '+explain(model.cpu)+'. GPU '+explain(model.gpu)+'.';
    draw();play();
  }
  for(const [index,button] of buttons.entries()){
    button.onclick=()=>choose(button.dataset.floorCase);
    button.onkeydown=event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:
        (index+buttons.length+(event.key==='ArrowLeft'?-1:1))%buttons.length;
      buttons[next].focus();choose(buttons[next].dataset.floorCase);
    };
  }
  toggle.onclick=()=>{
    if(running){stop();toggle.textContent='Resume';}
    else play();
  };
  document.addEventListener('visibilitychange',()=>{
    if(active&&running&&document.hidden){stop();toggle.textContent='Resume';}
  });
  return {enter(){active=true;choose(selected);},leave(){active=false;stop();}};
}
