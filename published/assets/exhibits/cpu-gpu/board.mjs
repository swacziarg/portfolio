import { fmt, routesFor } from './model.mjs';
import { relationships, schema } from './store.mjs';

export const take=(root,key)=>root.querySelector('[data-'+key+']');
export const make=(tag,cls,value)=>{
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(value!=null)node.textContent=value;
  return node;
};

export function drawStore(root,id,mode){
  const used=mode==='join'?['orders','items','products']:['orders'];
  const links=relationships.filter(edge=>edge.from===id||edge.to===id);
  for(const card of root.querySelectorAll('[data-entity]')){
    const key=card.dataset.entity,own=mode==='explore'?key===id:used.includes(key);
    card.setAttribute('aria-pressed',String(own));
    card.toggleAttribute('data-connected',mode==='explore'&&Boolean(id)&&!own&&links.some(link=>[link.from,link.to].includes(key)));
    card.toggleAttribute('data-unused',mode!=='explore'&&!own);
  }
  for(const edge of root.querySelectorAll('[data-edge]'))edge.toggleAttribute('data-connected',mode==='explore'?links.some(link=>link.id===edge.dataset.edge):mode==='join'&&edge.dataset.edge!=='customer-order');
  take(root,'entity-info').textContent=mode==='join'?'Orders link to products through order items.':mode==='query'?'Only Orders is needed for this question.':id?schema[id].note:'Tap a group to trace its links.';
}

export const duration=n=>Number(n.toFixed(1)).toLocaleString('en-US')+' ms';
const names={lookup:'Find row by ID',prepare:'Prepare on CPU',evict:'Free GPU space',reuse:'Read saved input',copy:'Copy to GPU',launch:'Launch GPU',filter:'Check rows',sort:'Rank rows',merge:'Merge on CPU',return:'Return result'};
const type=k=>k==='copy'||k==='return'?'transfer':k==='launch'?'launch':k==='prepare'||k==='lookup'||k==='merge'?'cpu':'work';

function groups(plan){
  const unique=new Map();
  for(const step of plan.steps){
    const item=unique.get(step.kind)??{kind:step.kind,time:0,count:0};
    item.time+=step.end-step.start;item.count++;
    unique.set(step.kind,item);
  }
  return [...unique.values()];
}

export function timeline(plan,max){
  const band=make('div','qz-bar');
  band.style.width=(plan.end/max*100)+'%';
  band.setAttribute('aria-hidden','true');
  for(const step of plan.steps){
    const seg=make('i','');
    seg.dataset.type=plan.device==='cpu'&&['filter','sort'].includes(step.kind)?'cpu':type(step.kind);
    seg.title=(names[step.kind]??step.kind)+' · '+duration(step.end-step.start);
    seg.style.flexGrow=step.end-step.start;
    band.append(seg);
  }
  return band;
}

export function drawCard(plan, label, metric, max, fastest){
  const card=make('section','qz-plan');
  card.toggleAttribute('data-fastest',fastest);
  const head=make('div','qz-plan-head');
  head.append(make('h3','',label),make('strong','',duration(plan.end)));
  card.append(head);
  const barWrap=make('div','qz-bar-wrap');barWrap.append(timeline(plan,max));card.append(barWrap);
  const moves=make('ol','qz-breakdown');
  for(const {kind,time,count} of groups(plan)){
    const row=make('li','');
    row.dataset.type=plan.device==='cpu'&&['filter','sort'].includes(kind)?'cpu':type(kind);
    const checks=kind==='filter'&&count>1?count+' groups':count>1?String(count)+'×':'';
    row.append(make('span','', (names[kind]??kind)+(checks?' · '+checks:'')),make('span','',duration(time)));
    moves.append(row);
  }
  card.append(moves);
  const facts=metric==='batches'?plan.copyCount+' batches · '+plan.peak+' cells peak':
    metric==='payload'?fmt(plan.inputCells)+' cells copied':
    metric==='join'?fmt(plan.intermediate)+' order-item pairs examined':
    metric==='reuse'?plan.copyCount===0?'No new input copy':fmt(plan.inputCells)+' cells copied':
    plan.checked+' rows checked';
  card.append(make('p','qz-fact',facts));
  return card;
}

export function drawJob(root,job,plan){
  const title=make('h3','',job.name);
  const note=make('p','',plan.correct?'Verified result · '+(job.query.type==='sort'?plan.total+' ranked, first order #'+plan.ids[0]:plan.total+' matching'):'Result differs from the reference. This route cannot score.');
  const cells=make('p','',(plan.warm?'Reused saved input':plan.copyCount?plan.copyCount+' '+(plan.copyCount===1?'copy':'copies')+' · '+plan.inputCells+' input cells':'Read system memory')+' · '+plan.peak+' cells peak on the GPU');
  const trace=make('ol','qz-trace');
  for(const step of plan.steps){
    const extra=step.kind==='copy'?' · '+step.cells+' cells, batch '+step.index+'/'+step.batches:'';
    trace.append(make('li','',duration(step.start)+'–'+duration(step.end)+' · '+(names[step.kind]??step.kind)+extra));
  }
  root.replaceChildren(title,note,cells,trace);
  root.hidden=false;
}

export function queueRows(root,jobs,settings,move,setRoute){
  root.replaceChildren(...jobs.map((job,index)=>{
    const node=make('li','qm-job');
    const title=make('strong','',job.name);
    const controls=make('div','qp-routes');
    const cpu=make('button','','CPU'),gpu=make('button','','GPU');
    for(const [button,title] of [[cpu,'CPU'],[gpu,'GPU']]){
      button.type='button';button.setAttribute('aria-label','Use '+title+' for '+job.name);
    }
    const select=make('select','');
    select.setAttribute('aria-label','Route for '+job.name);
    const variants=routesFor(job);
    for(const [i,route] of variants.entries()){
      if(i===0)continue;
      const option=make('option','',route.label.replace(/^GPU · /,''));
      option.value=String(i);select.append(option);
    }
    let chosen=Number(settings[job.id]??0), lastGPU=chosen||1;
    function reflect(){
      cpu.setAttribute('aria-pressed',String(chosen===0));
      gpu.setAttribute('aria-pressed',String(chosen!==0));
      select.hidden=chosen===0||variants.length<3;
      select.value=String(lastGPU);
    }
    function choose(value){
      chosen=value;if(value)lastGPU=value;reflect();setRoute(job.id,value);
    }
    cpu.onclick=()=>choose(0);
    gpu.onclick=()=>choose(lastGPU);
    select.onchange=()=>choose(Number(select.value));
    reflect();
    controls.append(cpu,gpu,select);
    const up=make('button','','↑');
    up.type='button';up.dataset.jobUp='';up.setAttribute('aria-label','Move '+job.name+' earlier');up.disabled=index===0;
    up.onclick=()=>move(index);
    const detail=make('div','qm-job-state');
    detail.dataset.jobState=job.id;
    node.dataset.job=job.id;node.append(title,controls,up,detail);
    return node;
  }));
}

export function drawSnapshot(plan,time){
  const step=plan.steps.find(s=>s.end>time);
  const checked=plan.steps.filter(s=>s.kind==='filter'&&s.end<=time).reduce((count,s)=>count+s.units.length,0);
  return (step?names[step.kind]:'Finished')+' · '+checked+' checked';
}

// One diagram per plan, driven by the same ordered steps as its score.
export function makeDemonstration(plan,label,hot,{rows=false}={}){
  const panel=make('section','qz-demo');
  const header=make('div','qz-demo-head');
  const elapsed=make('strong','','0 ms');
  const badge=make('span','qp-stage-stamp','Ready');
  header.append(make('h3','',label));
  if(!rows)header.append(elapsed);
  header.append(badge);
  const source=make('div','qz-source');
  source.append(make('span','','Input'),make('strong','',String(plan.source.length)));
  const path=make('div','qz-path');
  const link=make('div','qz-link');
  const packets=Array.from({length:3},()=>make('i',''));
  link.append(...packets);
  const caption=make('small','');
  path.append(link,caption);
  const tray=make('div','qz-worktray');
  const slots=Array.from({length:plan.device==='gpu'?9:3},()=>make('i',''));
  const workers=make('div','qz-workers');workers.append(...slots);
  const output=make('small','');
  tray.append(workers,output);
  const info=make('p','qz-state');
  const critical=make('p','qz-critical',hot);
  panel.dataset.device=plan.device;
  const resultRows=rows?make('div','qz-result-rows'):null;
  if(resultRows){
    resultRows.setAttribute('aria-hidden','true');
    resultRows.append(...plan.source.map(()=>make('i','')));
  }
  panel.append(header,source,path,tray);
  if(resultRows)panel.append(resultRows);
  panel.append(info,critical);
  const assign=(element,text)=>{if(element.textContent!==text)element.textContent=text;};
  function frame(ms){
    const time=Math.min(plan.end,ms);
    const step=plan.steps.find(x=>x.end>time);
    const kind=step?.kind??'done';
    const ratio=step?Math.min(1,Math.max(0,(time-step.start)/(step.end-step.start))):1;
    panel.dataset.phase=kind;
    assign(badge,kind==='done'?'Done':kind==='copy'?'Waiting':kind==='filter'?'Checking':kind==='launch'?'Starting':kind==='prepare'?'Preparing':kind==='return'?'Returning':'Working');
    assign(elapsed,duration(time));
    assign(source.querySelector('strong'),String(kind==='prepare'&&step.after?Math.round(step.before+(step.after-step.before)*ratio):plan.checked));
    assign(caption,kind==='copy'?'Copy '+step.index+' of '+step.batches:plan.device==='cpu'?'No GPU copy':kind==='reuse'?'Already in GPU memory':kind==='launch'?'Starting GPU workers':kind==='return'?'Return answer':kind==='prepare'?'Reducing input':kind==='done'?'Input complete':'GPU has the input');
    for(const [i,packet] of packets.entries()){
      const visible=kind==='copy'||kind==='return';
      packet.hidden=!visible;
      if(visible){
        const x=(ratio+i*.19)%1;
        packet.style.left=((kind==='return'?1-x:x)*92+2)+'%';
      }
    }
    const active=kind==='filter'||kind==='sort'?step.units.length:0;
    workers.style.setProperty('--qz-work',String(Math.round(ratio*100))+'%');
    for(const [i,slot] of slots.entries())slot.toggleAttribute('data-working',i<active);
    const checked=plan.steps.filter(s=>(s.kind==='filter'||s.kind==='sort')&&s.end<=time).reduce((n,s)=>n+s.units.length,0);
    if(resultRows){
      const completed=new Map(plan.steps.filter(s=>s.kind==='filter'&&s.end<=time).flatMap(s=>s.units).map(unit=>[unit.id,unit.matching]));
      for(const [i,cell] of [...resultRows.children].entries()){
        const id=plan.source[i].id;
        cell.dataset.row=completed.has(id)?(completed.get(id)?'match':'rejected'):'waiting';
      }
    }
    assign(output,kind==='copy'?'Workers idle':checked+' / '+plan.checked+' checked');
    assign(info,kind==='done'?plan.total+' matches · done':
      kind==='copy'?'Workers are waiting for data.':
      kind==='filter'?(step.label??'Checking rows')+' · '+active+' active':
      names[kind]??kind);
  }
  frame(0);
  return {panel,frame};
}
