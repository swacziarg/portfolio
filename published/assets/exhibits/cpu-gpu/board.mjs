import { fmt, routesFor, machine } from './model.mjs';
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
  take(root,'entity-info').textContent=mode==='join'?'Orders link to products through order items.':mode==='query'?'Only Orders is needed for this question.':id?schema[id].note:'Tap a table to see how it connects.';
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

export function timeline(plan,max,{singleWork=false}={}){
  const band=make('div','qz-bar');
  band.style.width=(plan.end/max*100)+'%';
  band.setAttribute('aria-hidden','true');
  for(const step of plan.steps){
    const seg=make('i','');
    seg.dataset.type=!singleWork&&plan.device==='cpu'&&['filter','sort'].includes(step.kind)?'cpu':type(step.kind);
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

// Logical query steps are separate from the physical route and timing below.
export function queryParts(query,{compact=false}={}){
  if(query.type==='lookup')return [compact?'Index lookup':'Index lookup: order #'+query.id,'Return order'];
  if(query.type==='sort')return ['Scan Orders',compact?'Sort by total':'Sort by total, high to low','Return ranked orders'];
  const predicate='Filter: '+(query.west?'West and ':'')+'total > $'+query.cutoff;
  if(query.type==='join')return ['Scan Orders',compact?'Join items':'Join order items and products',compact?'Filter climbing orders':predicate+' and climbing','Count unique orders'];
  return ['Scan Orders',compact?'Filter':predicate,'Count matches'];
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
    const title=make('div','qp-job-title');
    title.append(make('strong','',job.name),make('small','',queryParts(job.query,{compact:true}).join(' → ')));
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

// Both plans share an axis. Regions show real elapsed model time, not row counts.
export function comparisonTrack(plans,labels){
  const limit=Math.max(...plans.map(plan=>plan.end));
  const chart=make('section','qp-cause-track');
  chart.setAttribute('aria-label','Where the time goes');
  const legend=make('div','qp-track-legend');
  legend.append(make('strong','','Where the time goes'));
  for(const [kind,label] of [['work','Check'],['transfer','Copy / return'],['launch','Start GPU'],['cpu','CPU prep']]){
    if(!plans.some(plan=>plan.steps.some(step=>type(step.kind)===kind)))continue;
    const key=make('span','',label);key.dataset.type=kind;legend.append(key);
  }
  chart.append(legend);
  const needles=[];
  for(const [i,plan] of plans.entries()){
    const row=make('div','qp-track-row');
    row.append(make('strong','',labels[i]),make('span','',duration(plan.end)));
    const strip=make('div','qp-track-strip');
    strip.append(timeline(plan,limit,{singleWork:true}));
    const needle=make('i','qp-track-needle');
    needle.setAttribute('aria-hidden','true');strip.append(needle);needles.push(needle);
    row.append(strip);chart.append(row);
  }
  return {chart,frame(time){
    for(const needle of needles)needle.style.left=Math.min(100,time/limit*100)+'%';
  }};
}

// Keep the changed thing visible even after playback has stopped.
export function comparisonInput(plan,metric,limit){
  if(!metric)return null;
  const figure=make('div','qp-input-figure');
  const tiles=make('div','qp-input-pieces');
  figure.append(tiles);
  if(metric==='batches'||metric==='payload'){
    const copies=plan.steps.filter(step=>step.kind==='copy');
    for(const copy of copies){
      const piece=make('i','');
      piece.style.setProperty('--fill',copy.cells/limit*100+'%');
      piece.setAttribute('aria-hidden','true');
      tiles.append(piece);
    }
    if(metric==='batches')figure.append(make('small','',limit+' cells fit per trip'));
    else figure.append(make('small','',plan.checked+' orders × '+plan.inputCells/plan.checked+' fields'));
    return {node:figure,frame(step,ratio){
      for(const [i,tile] of [...tiles.children].entries()){
        const active=step?.kind==='copy'&&step.index===i+1;
        tile.toggleAttribute('data-current',active);
        tile.style.setProperty('--motion',active?ratio:1);
      }
    }};
  }
  const piece=make('i','');
  if(metric==='join'){
    piece.style.setProperty('--fill',plan.intermediate/limit*100+'%');
    figure.append(make('small','',plan.checked+' candidate orders'));
  }else{
    piece.style.setProperty('--fill','100%');
    piece.toggleAttribute('data-saved',plan.warm);
    figure.append(make('small','',plan.warm?plan.inputCells+' cells already here':plan.inputCells+' cells travel again'));
  }
  piece.setAttribute('aria-hidden','true');
  tiles.append(piece);
  return {node:figure,frame(step){piece.toggleAttribute('data-current',step?.kind==='copy'||step?.kind==='reuse');}};
}

// A fixed three-station board. The two lanes receive the same shared clock.
function makeOrderBench(plan,{prices=false}={}){
  const gpu=plan.device==='gpu';
  const wrapper=make('div','qp-order-path');
  const graphic=make('div','qp-order-flow qp-sorting-board');
  const input=make('div','qp-bench-source');
  const volume=make('strong','qp-bench-number',String(plan.source.length));
  const sourceNote=make('span','qp-bench-note','In CPU memory');
  input.append(make('span','qp-bench-label','INPUT'),volume,sourceNote);

  const work=make('div','qp-bench-work');
  const slots=make('div','qp-bench-slots');
  slots.setAttribute('aria-hidden','true');
  const workers=Array.from({length:gpu?machine.gpuWorkers:machine.cpuWorkers},()=>make('span','qp-processor',''));
  slots.append(...workers);
  const workNote=make('span','qp-bench-note','');
  work.append(make('span','qp-bench-label',workers.length+' WORKERS'),slots,workNote);

  const output=make('div','qp-bench-output');
  const count=make('strong','qp-bench-number','–');
  const outputNote=make('span','qp-bench-note','Matches');
  const amounts=make('span','qp-bench-prices','');
  const priced=new Map(plan.source.map(row=>[row.id,row.total]));
  output.append(make('span','qp-bench-label','RESULT'),count,outputNote,amounts);

  const inlet=make('span','qp-bench-arrow qp-bench-inlet','→');
  const outlet=make('span','qp-bench-arrow qp-bench-outlet','→');
  const copy=make('span','qp-copy-ticket');
  const copyValue=make('strong','');
  copy.append(copyValue,make('small','','to GPU'));
  const returning=make('span','qp-return-token');
  const returnValue=make('strong','');
  returning.append(returnValue,make('small','','back to CPU'));
  for(const decorative of [inlet,outlet,copy,returning])decorative.setAttribute('aria-hidden','true');
  graphic.append(input,work,output,inlet,outlet,copy,returning);
  wrapper.append(graphic);

  function set(node,label){if(node.textContent!==label)node.textContent=label;}
  function slide(node,ratio,start,end){
    const eased=ratio*ratio*(3-2*ratio);
    const x=start+(end-start)*eased;
    node.style.setProperty('--position',x+'%');
  }
  function frame(kind,step,ratio,checked){
    const busy=kind==='filter'||kind==='sort';
    const units=busy?step.units:[];
    graphic.dataset.flow=kind;
    graphic.style.setProperty('--wave',Math.max(0,(ratio-.12)/.88)*100+'%');
    copy.hidden=kind!=='copy';
    returning.hidden=kind!=='return';
    if(kind==='copy'){
      set(copyValue,step.rows+(step.rows===1?' order':' orders'));
      slide(copy,ratio,14,50);
    }
    if(kind==='return'){
      set(returnValue,plan.total+(plan.total===1?' match':' matches'));
      slide(returning,ratio,52,85);
    }
    set(sourceNote,kind==='copy'?'Copying to GPU':kind==='reuse'?'Copy already on GPU':'In CPU memory');
    set(workNote,busy?units.length+' at once':kind==='copy'?'Waiting for copy':kind==='launch'?'Starting up':
      kind==='return'?'Done checking':kind==='prepare'?'Preparing input':kind==='done'?'Finished':'');
    const landed=kind==='done';
    output.toggleAttribute('data-result',landed);
    set(count,landed?String(plan.total):'–');
    set(amounts,landed&&prices?plan.ids.map(id=>'$'+priced.get(id)).join(' · '):'');
    for(const [i,node] of workers.entries()){
      const unit=units[i];
      node.toggleAttribute('data-active',Boolean(unit));
      set(node,unit?'$'+unit.total:'');
    }
    set(outputNote,landed?(plan.total===1?'Match':'Matches'):kind==='return'?'Coming back':'Matches');
    work.setAttribute('aria-label',busy?units.length+' orders checking together':checked+' orders checked');
  }
  return {wrapper,frame};
}

export function makeDemonstration(plan,label,hot,{rows=false,input=null}={}){
  const panel=make('section','qz-demo qp-bench-lane');
  const header=make('div','qz-demo-head');
  const badge=make('span','qp-stage-stamp','Ready');
  header.append(make('h3','',label),badge);
  const flow=makeOrderBench(plan,{prices:rows});
  const reading=make('div','qp-flow-reading');
  const caption=make('strong','');
  const output=make('span','');
  reading.append(caption,output);
  const critical=make('span','qz-critical',hot);
  panel.dataset.device=plan.device;
  panel.append(header,flow.wrapper,reading,critical);
  if(input)panel.append(input.node);
  const assign=(element,text)=>{if(element.textContent!==text)element.textContent=text;};
  const workSteps=plan.steps.filter(s=>s.kind==='filter'||s.kind==='sort');
  function frame(ms){
    const time=Math.min(plan.end,ms);
    const step=plan.steps.find(x=>x.end>time);
    const kind=step?.kind??'done';
    const ratio=step?Math.min(1,Math.max(0,(time-step.start)/(step.end-step.start))):1;
    const checked=workSteps.filter(s=>s.end<=time).reduce((n,s)=>n+s.units.length,0);
    panel.dataset.phase=kind;
    input?.frame(step,ratio);
    flow.frame(kind,step,ratio,checked);
    assign(badge,kind==='done'?'Done':kind==='copy'?'Copying input':kind==='filter'?'Checking':kind==='launch'?'Starting':kind==='prepare'?'Preparing':kind==='return'?'Returning':'Working');
    assign(caption,kind==='copy'?'GPU copy '+step.index+' of '+step.batches:
      kind==='launch'?'Start workers':kind==='reuse'?'Reuse saved rows':kind==='prepare'?'Prepare input':
      kind==='filter'?'Check orders':kind==='return'?'Return results':kind==='done'?'Finished':names[kind]??'Working');
    assign(output,checked+' / '+plan.checked+' checked');
  }
  frame(0);
  return {panel,frame};
}
