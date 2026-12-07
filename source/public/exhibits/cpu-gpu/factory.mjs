import { jobs } from './campaign.mjs';
import { machine, planQuery, routesFor, runWorkload, workloadFloor } from './model.mjs';
import { makeFactoryFloor } from './floor.mjs';

const shiftTake=(root,key)=>root.querySelector('[data-shift-'+key+']');
const shiftNode=(tag,text)=>{
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  return node;
};
const shiftTime=ms=>(ms/1000).toFixed(2)+' s';
const shiftTitles={
  lookup:'Find #3',sales100:'West >$100',catalog:'Climbing',scan:'Rank orders',sales125:'West >$125',
};
const shiftVariants={
  'full rows':'Copy everything',
  'needed fields':'Copy only needed fields',
  'evict, then stream':'Clear the saved copy first',
  'narrow first':'Keep only qualifying orders',
  'narrow + keep':'Keep a West copy for later',
};
const idleLane={phase:'idle',progress:0,active:0,label:'Waiting',complete:0};
const shiftRoutes=new Map(jobs.map(job=>[job.id,routesFor(job)]));

function describeGpuChoice(job,route,cache,following){
  const plan=planQuery(job,route,cache);
  const copied=plan.steps.reduce((cells,step)=>cells+(step.kind==='copy'?step.cells:0),0);
  const size=copied+' cells · '+plan.copyCount+(plan.copyCount===1?' trip':' trips');
  const choice=route.label.split(' · ')[1];
  const saved=job.query.west&&job.query.type==='filter'?'West copy':'copy';
  const title=route.early&&!route.pin&&job.query.type!=='join'?'Copy only West orders':shiftVariants[choice]??choice;
  let explanation;
  if(route.evict){
    if(!cache)explanation='Nothing saved to clear. Same as copying only needed fields.';
    else {
      const keeping=planQuery(job,{...route,evict:false},cache);
      const fewer=keeping.copyCount-plan.copyCount;
      explanation=fewer>0?'Save '+fewer+(fewer===1?' trip':' trips')+' now, but erase the saved West orders.':
        'Erase the saved West orders without reducing trips for this job.';
    }
  }else if(route.pin){
    const later=following(plan.nextCache);
    const reuse=later.find(entry=>entry.plan.warm);
    if(plan.warm)explanation='The West orders are already on the GPU. Check prices without sending them again.';
    else if(reuse)explanation='Keep '+(plan.nextCache?.cells??0)+' cells so '+shiftTitles[reuse.job.id]+' won’t copy them again.';
    else if(plan.nextCache){
      const losesCopy=later.some((entry,i)=>planQuery(entry.job,entry.route,plan.nextCache).warm&&
        later.slice(0,i).some(({plan})=>plan.steps.some(step=>step.kind==='evict')));
      explanation='Save '+plan.nextCache.cells+' cells. '+(losesCopy?'The copy is cleared before it can be reused.':'No later job uses this copy with the current routes.');
    }else explanation='Filter West on the CPU before sending prices to the GPU.';
  }else if(plan.warm){
    explanation='Reuse the saved '+saved+'. No need to copy the same orders again.';
  }else if(route.early){
    const selection=job.query.type==='join'?'West and price filters':'West filter';
    explanation='The CPU applies the '+selection+' first. Send '+plan.checked+' of '+plan.source.length+' orders and only needed fields.';
  }else if(route.project){
    explanation='The CPU removes unused fields first; all '+plan.checked+' orders still go.';
  }else explanation='No CPU prep. Send every field'+(job.query.type==='join'?', including linked item data.':'.');
  return {title,size,explanation};
}

export function mountFactoryShift(root){
  const ui=Object.fromEntries(['floor','status','tickets','editor','name','cpu','gpu','variant-wrap','variant','hint','place','earlier','later','run','stop','reset','score','result'].map(key=>[key,shiftTake(root,key)]));
  const floor=makeFactoryFloor();
  ui.floor.replaceChildren(floor.node);
  let queue=[...jobs], choices={}, remembered={}, chosen=queue[0].id, report=null;
  const baseline=runWorkload(jobs,{}).total;
  let target,frame=0,running=false,finishPlayback=null;
  const routeFor=job=>shiftRoutes.get(job.id)[choices[job.id]??0];
  function setText(node,text){if(node.textContent!==text)node.textContent=text;}
  function paintIdle(){
    const selected=queue.find(job=>job.id===chosen), route=routeFor(selected);
    floor.paint({
      cpu:{...idleLane,label:route.device==='cpu'?'Assigned: '+shiftTitles[selected.id]:'Waiting'},
      gpu:{...idleLane,label:route.device==='gpu'?'Assigned: '+shiftTitles[selected.id]:'Waiting'},
    });
  }
  function drawScore(current){
    const meters=[['This shift',current===undefined?'–':shiftTime(current)],['CPU only',shiftTime(baseline)],['Best possible',target===undefined?'–':shiftTime(target)]];
    ui.score.replaceChildren(...meters.map(([label,value])=>{
      const cell=shiftNode('div');cell.append(shiftNode('dt',label),shiftNode('dd',value));return cell;
    }));
  }
  function drawTickets(focus=false){
    ui.tickets.replaceChildren(...queue.map((job,i)=>{
      const li=shiftNode('li');
      const button=shiftNode('button');button.type='button';
      button.dataset.job=job.id;button.dataset.route=routeFor(job).device;
      button.setAttribute('aria-label','Job '+(i+1)+': '+job.name+', '+routeFor(job).device.toUpperCase());
      button.setAttribute('aria-pressed',String(chosen===job.id));
      button.disabled=running;
      button.append(shiftNode('small',String(i+1)),shiftNode('strong',shiftTitles[job.id]),shiftNode('span',routeFor(job).device.toUpperCase()));
      button.onclick=()=>{chosen=job.id;drawTickets(true);drawEditor();if(!report)paintIdle();};
      li.append(button);return li;
    }));
    if(focus)ui.tickets.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  function drawEditor(){
    const index=queue.findIndex(job=>job.id===chosen), job=queue[index];
    const variants=shiftRoutes.get(job.id), route=routeFor(job);
    ui.name.textContent=job.name;
    const gpu=route.device==='gpu';
    ui.cpu.setAttribute('aria-pressed',String(!gpu));
    ui.gpu.setAttribute('aria-pressed',String(gpu));
    const optionOnGPU=gpu&&variants.length>2;
    ui['variant-wrap'].hidden=!optionOnGPU;
    ui['variant-wrap'].disabled=running;
    const retained=optionOnGPU?runWorkload(queue.slice(0,index),Object.fromEntries(queue.slice(0,index).map(previous=>[previous.id,routeFor(previous)]))).cache:null;
    const after=cache=>queue.slice(index+1).map(next=>{
      const route=routeFor(next),plan=planQuery(next,route,cache);
      cache=plan.nextCache;return {job:next,route,plan};
    });
    const activeChoice=ui.variant.contains(document.activeElement)?document.activeElement.value:null;
    ui.variant.replaceChildren(...(optionOnGPU?variants.slice(1).map((option,i)=>{
      const summary=describeGpuChoice(job,option,retained,after);
      const row=shiftNode('label');
      const input=shiftNode('input');
      input.type='radio';input.name='factory-gpu-input';input.value=String(i+1);
      input.checked=choices[job.id]===i+1;
      const title=shiftNode('strong',summary.title);
      title.id='qp-shift-policy-'+(i+1);
      const metric=shiftNode('b',summary.size);
      const note=shiftNode('span',summary.explanation);
      note.id=title.id+'-note';metric.id=title.id+'-metric';
      input.setAttribute('aria-labelledby',title.id);
      input.setAttribute('aria-describedby',metric.id+' '+note.id);
      row.append(input,title,metric,note);
      return row;
    }):[]));
    if(activeChoice)ui.variant.querySelector('input[value="'+activeChoice+'"]')?.focus({preventScroll:true});
    ui.place.textContent='Runs '+(index+1)+' of '+queue.length;
    ui.earlier.setAttribute('aria-label','Move '+job.name+' earlier');
    ui.later.setAttribute('aria-label','Move '+job.name+' later');
    ui.earlier.disabled=running||index===0;
    ui.later.disabled=running||index===queue.length-1;
    for(const control of [ui.cpu,ui.gpu,ui.reset])control.disabled=running;
    ui.hint.hidden=optionOnGPU;
    ui.hint.textContent=gpu?'The GPU copies one order (4 cells, 1 trip), then starts its workers; there’s only one order to check.':
      job.id==='lookup'?'The CPU can find one order without a copy.':'The CPU reads orders directly without a GPU copy.';
  }
  function changed(){
    report=null;
    ui.result.textContent='';
    setText(ui.status,'Jobs run one at a time, in numbered order.');
    drawScore();drawTickets();drawEditor();paintIdle();
  }
  ui.cpu.onclick=()=>{choices[chosen]=0;changed();};
  ui.gpu.onclick=()=>{choices[chosen]=remembered[chosen]??1;changed();};
  ui.variant.onchange=event=>{
    if(!event.target.matches('input[type=radio]'))return;
    remembered[chosen]=Number(event.target.value);choices[chosen]=remembered[chosen];changed();
  };
  function reorder(move){
    const i=queue.findIndex(job=>job.id===chosen), next=i+move;
    if(next<0||next>=queue.length)return;
    [queue[i],queue[next]]=[queue[next],queue[i]];
    changed();
    setText(ui.status,shiftTitles[chosen]+' now runs '+(next+1)+' of '+queue.length+'.');
    const control=move<0?ui.earlier:ui.later;
    if(control.disabled)ui.tickets.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  ui.earlier.onclick=()=>reorder(-1);
  ui.later.onclick=()=>reorder(1);
  ui.reset.onclick=()=>{queue=[...jobs];choices={};remembered={};chosen=queue[0].id;changed();};
  function markTickets(active,completed){
    for(const [i,ticket] of [...ui.tickets.children].entries()){
      ticket.toggleAttribute('data-processing',i===active);
      ticket.toggleAttribute('data-complete',i<completed);
    }
  }
  function result(done,restore=true){
    if(!report)return;
    running=false;
    finishPlayback=null;
    cancelAnimationFrame(frame);
    floor.paint({cpu:{...idleLane,phase:'done',complete:done.cpu,label:'Finished'},gpu:{...idleLane,phase:'done',complete:done.gpu,label:'Finished'}});
    setText(ui.status,'5 / 5 jobs complete');
    const restoreFocus=restore&&document.activeElement===ui.stop;
    ui.run.disabled=false;ui.stop.hidden=true;
    if(restoreFocus&&!root.hidden)ui.run.focus({preventScroll:true});
    drawTickets();markTickets(-1,queue.length);drawEditor();
    drawScore(report.total);
    const reuse=report.records.find(({plan})=>plan.warm);
    const longest=report.records.reduce((top,item)=>item.plan.end>top.plan.end?item:top);
    const verdict=report.total===target?'Fastest shift in this model.':report.total<baseline?'You beat the CPU-only shift.':'Try rerouting a larger job to the GPU.';
    const takeaway=reuse?shiftTitles[reuse.job.id]+' used the saved GPU copy.':'Slowest job: '+shiftTitles[longest.job.id]+' ('+shiftTime(longest.plan.end)+').';
    ui.result.replaceChildren(shiftNode('strong',verdict),shiftNode('span',takeaway));
  }
  function playShift(run){
    running=true;
    drawTickets();drawEditor();ui.run.disabled=true;ui.stop.hidden=false;
    const complete={cpu:0,gpu:0};
    for(const {plan} of run.records)complete[plan.device]++;
    finishPlayback=restore=>result(complete,restore);
    ui.stop.onclick=()=>finishPlayback?.();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){result(complete);return;}
    let current=-1;
    const started=performance.now();
    const timelines=run.records.map(({plan})=>{
      const base=Math.max(840,Math.min(2250,plan.end/run.total*6800));
      let end=0;
      const shown=new Set();
      const steps=plan.steps.map(step=>{
        let span=(step.end-step.start)*base/plan.end;
        if(!shown.has(step.kind)&&['copy','return','reuse','lookup','filter'].includes(step.kind)){
          span=Math.max(span,step.kind==='copy'?980:310);
          shown.add(step.kind);
        }
        if(step.kind==='copy')span=Math.max(span,740);
        const start=end;end+=span;return {step,start,end};
      });
      return {steps,end};
    });
    function tick(now){
      let wall=now-started, index=0;
      const done={cpu:0,gpu:0};
      while(index<timelines.length&&wall>=timelines[index].end){
        done[run.records[index].plan.device]++;wall-=timelines[index++].end;
      }
      if(index>=timelines.length){result(complete);return;}
      if(index!==current){current=index;markTickets(index,index);}
      const {job,plan}=run.records[index];
      const display=timelines[index].steps.find(entry=>entry.end>wall)??timelines[index].steps.at(-1);
      const {step}=display;
      const fraction=(wall-display.start)/(display.end-display.start);
      const kinds={copy:'copy',return:'return',reuse:'resident',lookup:'work',filter:'work',sort:'work',launch:'idle',prepare:'work',merge:'work',evict:'idle'};
      const labels={copy:'Copying orders',return:'Sending result',reuse:'Using saved orders',lookup:'Looking up one order',filter:'Checking orders',sort:'Ranking orders',launch:'Starting GPU',prepare:'Filtering before copy',merge:'Combining results',evict:'Clearing GPU memory'};
      const device=['prepare','merge'].includes(step.kind)?'cpu':plan.device;
      const states={cpu:{...idleLane,complete:done.cpu},gpu:{...idleLane,complete:done.gpu}};
      states[device]={phase:kinds[step.kind]??'idle',progress:Math.max(0,Math.min(1,fraction)),
        active:step.units?.length??(['lookup','prepare','merge'].includes(step.kind)?1:0),
        label:labels[step.kind]??'Running',complete:done[device]};
      if(step.kind==='copy')Object.assign(states.gpu,{
        load:step.cells,capacity:machine.cellCapacity-(step.baseline??0),trip:step.index,trips:step.batches,unit:'cells',
      });
      const cached=run.records[index-1]?.plan.nextCache;
      if(cached&&step.kind!=='reuse'&&!plan.evicted&&device==='cpu')states.gpu.label='West copy saved';
      floor.paint(states);
      setText(ui.status,(index+1)+' / '+run.records.length+' · '+shiftTitles[job.id]+': '+states[device].label+'.');
      frame=requestAnimationFrame(tick);
    }
    if(!root.hidden)ui.stop.focus({preventScroll:true});
    frame=requestAnimationFrame(tick);
  }
  ui.run.onclick=()=>{
    if(running)return;
    const picked=Object.fromEntries(queue.map(job=>[job.id,routeFor(job)]));
    report=runWorkload(queue,picked);
    if(!report.correct){ui.result.textContent='No score: an answer differs from the reference.';return;}
    target??=workloadFloor(jobs);drawScore();ui.result.textContent='';
    playShift(report);
  };
  changed();
  return {
    enter(){
      target??=workloadFloor(jobs);
      if(!report){drawScore();paintIdle();}
    },
    leave(){if(running)finishPlayback?.(false);else cancelAnimationFrame(frame);},
  };
}
