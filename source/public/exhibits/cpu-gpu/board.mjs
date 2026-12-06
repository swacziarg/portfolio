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

// The branches correspond to the model's simultaneous slots, not a serial route.
function makeOrderFlow(plan){
  const graphic=make('div','qp-order-flow');
  graphic.setAttribute('aria-hidden','true');
  const svg=(name,attrs={})=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));
    return el;
  };
  const gpu=plan.device==='gpu';
  const canvas=svg('svg',{viewBox:'0 0 260 104',preserveAspectRatio:'none'});
  const origin=gpu?67:20, destination=244;
  const transfer=svg('path',{d:'M19 52H67',class:'qp-transfer-wire'});
  const transferPacket=make('span','qp-copy-ticket');
  transferPacket.hidden=true;
  const directTip=svg('path',{d:'M62 48l5 4-5 4',class:gpu?'qp-transfer-wire':'qp-direct-wire'});
  if(gpu)canvas.append(transfer,directTip);
  else canvas.append(svg('path',{d:'M19 52H67',class:'qp-direct-wire'}),directTip);
  canvas.append(svg('path',{d:'M67 52H86',class:'qp-intake-wire'}));
  const rows=Array.from({length:gpu?machine.gpuWorkers:machine.cpuWorkers},(_,i)=>{
    const x=165, y=gpu?9+i*10.75:18+i*34;
    const start=86, bend=(start+x)/2, end=x-12;
    const wire=svg('path',{d:'M'+start+' 52 C'+bend+' 52 '+bend+' '+y+' '+end+' '+y,class:'qp-worker-in'});
    const ticket=make('span','qp-worker-ticket');
    ticket.hidden=true;
    const out=svg('path',{d:'M'+(x+10)+' '+y+' C'+(x+36)+' '+y+' '+(destination-18)+' 52 '+destination+' 52',class:'qp-worker-out'});
    const worker=make('span','qp-processor','');
    worker.style.left=x/260*100+'%';worker.style.top=y/104*100+'%';
    return {x,y,start,bend,end,wire,out,ticket,worker};
  });
  canvas.append(...rows.map(obj=>obj.out),...rows.map(obj=>obj.wire));
  const returnWire=svg('path',{d:'M176 52H244',class:'qp-return-wire'});
  const returnPacket=make('span','qp-return-token','Result');
  returnPacket.hidden=true;
  if(gpu)canvas.append(returnWire);
  const start=make('i','qp-flow-node qp-flow-input');
  const intake=make('i','qp-flow-node qp-flow-intake');
  intake.style.left=origin===20?'26%':origin/260*100+'%';
  const sink=make('i','qp-flow-node qp-flow-sink');
  graphic.append(canvas,start,intake,sink,...rows.map(obj=>obj.worker),...rows.map(obj=>obj.ticket));
  if(gpu)graphic.append(transferPacket,returnPacket);
  const captions=make('div','qp-flow-labels');
  captions.append(make('span','','Orders'),make('span','',gpu?'GPU memory':'Direct read'),make('strong','',rows.length+' workers'),make('span','','Done'));
  const wrapper=make('div','qp-order-path');
  wrapper.append(graphic,captions);
  const clamp=t=>Math.min(1,Math.max(0,t));
  const ease=t=>t*t*(3-2*t);
  const label=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  function place(node,x,y,scale=1){
    node.style.setProperty('--x',x/260*100+'%');
    node.style.setProperty('--y',y/104*100+'%');
    node.style.setProperty('--scale',String(scale));
  }
  function frame(kind,step,ratio){
    const work=kind==='filter'||kind==='sort';
    const units=work?step.units:[];
    if(graphic.dataset.flow!==kind)graphic.dataset.flow=kind;
    if(gpu){
      transfer.toggleAttribute('data-active',kind==='copy');
      directTip.toggleAttribute('data-active',kind==='copy');
      transferPacket.hidden=kind!=='copy';
      if(kind==='copy'){
        label(transferPacket,step.rows+' rows');
        const moving=ease(clamp(ratio/.88));
        place(transferPacket,19+48*moving,52,.78+.22*Math.sin(Math.PI*moving));
      }
      returnPacket.hidden=kind!=='return';
      if(kind==='return'){
        const x=176+68*ease(ratio);
        place(returnPacket,x,52,.94);
        returnPacket.dataset.position=String(x);
      }
    }
    const landed=ratio>=.36;
    for(const [i,row] of rows.entries()){
      const unit=units[i], active=Boolean(unit);
      row.worker.toggleAttribute('data-active',active);
      row.worker.toggleAttribute('data-docked',active&&landed);
      row.wire.toggleAttribute('data-active',active);
      row.out.toggleAttribute('data-active',active&&ratio>.84);
      row.ticket.hidden=!active||landed;
      if(!active){label(row.worker,'');continue;}
      const price='$'+unit.total;
      label(row.worker,landed?price:'');
      if(!landed){
        label(row.ticket,price);
        // Open the fan from its first visible fork. Tickets move in one cohort,
        // while the tiny visual offset prevents every price occupying one pixel.
        const t=.27+.73*ease(clamp((ratio-i*.006)/(.36-i*.006))), u=1-t;
        const x=u*u*u*row.start+3*u*u*t*row.bend+3*u*t*t*row.bend+t*t*t*row.x;
        const y=(u*u*u+3*u*u*t)*52+(3*u*t*t+t*t*t)*row.y;
        place(row.ticket,x,y,.8+.2*t);
      }
      row.worker.style.setProperty('--done',String(Math.round(clamp((ratio-.36)/.64)*100))+'%');
    }
  }
  return {wrapper,frame};
}

// One diagram per plan, driven by the same ordered steps as its score.
export function makeDemonstration(plan,label,hot,{rows=false,input=null}={}){
  const panel=make('section','qz-demo');
  const header=make('div','qz-demo-head');
  const badge=make('span','qp-stage-stamp','Ready');
  header.append(make('h3','',label));
  header.append(badge);
  const flow=makeOrderFlow(plan);
  const reading=make('div','qp-flow-reading');
  const caption=make('strong','');
  const output=make('span','');
  reading.append(caption,output);
  const info=make('p','qz-state');
  const critical=make('p','qz-critical',hot);
  panel.dataset.device=plan.device;
  const resultRows=rows?make('div','qz-result-rows'):null;
  if(resultRows){
    resultRows.setAttribute('aria-hidden','true');
    resultRows.append(...plan.source.map(row=>make('i','', '$'+row.total)));
  }
  panel.append(header,flow.wrapper,reading);
  if(resultRows)panel.append(resultRows);
  panel.append(info,critical);
  if(input)panel.append(input.node);
  const assign=(element,text)=>{if(element.textContent!==text)element.textContent=text;};
  function frame(ms){
    const time=Math.min(plan.end,ms);
    const step=plan.steps.find(x=>x.end>time);
    const kind=step?.kind??'done';
    const ratio=step?Math.min(1,Math.max(0,(time-step.start)/(step.end-step.start))):1;
    panel.dataset.phase=kind;
    input?.frame(step,ratio);
    assign(badge,kind==='done'?'Done':kind==='copy'?'Waiting':kind==='filter'?'Checking':kind==='launch'?'Starting':kind==='prepare'?'Preparing':kind==='return'?'Returning':'Working');
    flow.frame(kind,step,ratio);
    const active=kind==='filter'||kind==='sort'?step.units.length:0;
    assign(caption,kind==='copy'?'Copy '+step.index+' / '+step.batches:
      kind==='launch'?'Starting workers':kind==='reuse'?'Use saved rows':kind==='prepare'?'Prepare input':
      kind==='filter'?active+' checking together':kind==='return'?'Return results': kind==='done'?'Finished':'Working');
    const checked=plan.steps.filter(s=>(s.kind==='filter'||s.kind==='sort')&&s.end<=time).reduce((n,s)=>n+s.units.length,0);
    if(resultRows){
      const activeIds=new Set(kind==='filter'?step.units.map(unit=>unit.id):[]);
      const completed=new Map(plan.steps.filter(s=>s.kind==='filter'&&s.end<=time).flatMap(s=>s.units).map(unit=>[unit.id,unit.matching]));
      for(const [i,cell] of [...resultRows.children].entries()){
        const id=plan.source[i].id;
        cell.dataset.row=completed.has(id)?(completed.get(id)?'match':'rejected'):activeIds.has(id)?'active':'waiting';
      }
    }
    assign(output,(kind==='copy'?'Workers idle':checked+' / '+plan.checked+' checked'));
    assign(info,kind==='done'?plan.total+' matches · done':
      kind==='copy'?'GPU workers cannot start until the copy arrives.':
      kind==='filter'?'':
      names[kind]??kind);
  }
  frame(0);
  return {panel,frame};
}
