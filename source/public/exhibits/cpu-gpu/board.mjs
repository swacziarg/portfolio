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
    const select=make('select','');
    select.setAttribute('aria-label','Route for '+job.name);
    for(const [i,route] of routesFor(job).entries()){
      const option=make('option','',route.label);
      option.value=String(i);select.append(option);
    }
    select.value=String(settings[job.id]??0);
    select.onchange=()=>setRoute(job.id,Number(select.value));
    const up=make('button','','↑');
    up.type='button';up.setAttribute('aria-label','Move '+job.name+' earlier');up.disabled=index===0;
    up.onclick=()=>move(index);
    const detail=make('div','qm-job-state');
    detail.dataset.jobState=job.id;
    node.dataset.job=job.id;node.append(title,select,up,detail);
    return node;
  }));
}

export function drawSnapshot(plan,time){
  const step=plan.steps.find(s=>s.end>time);
  const checked=plan.steps.filter(s=>s.kind==='filter'&&s.end<=time).reduce((count,s)=>count+s.units.length,0);
  return (step?names[step.kind]:'Finished')+' · '+checked+' checked';
}
