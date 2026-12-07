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
    figure.append(make('small','',plan.warm?plan.inputCells+' cells in GPU memory':plan.inputCells+' cells copied in'));
  }
  piece.setAttribute('aria-hidden','true');
  tiles.append(piece);
  return {node:figure,frame(step){piece.toggleAttribute('data-current',step?.kind==='copy'||step?.kind==='reuse');}};
}

// SVG and tickets share coordinates so scrubbing never detaches a row from its belt.
const conveyorGeometry={width:600,height:220,mid:120,feed:63,split:153,first:245,last:397,merge:486,out:542};
const conveyorSVG='http://www.w3.org/2000/svg';
const conveyorY=(i,count)=>count===1?conveyorGeometry.mid:
  (count<=3?70:46)+i*(count<=3?100:148)/(count-1);
const conveyorEase=t=>t*t*(3-2*t);
const conveyorLerp=(a,b,p)=>a+(b-a)*p;

function makeOrderConveyor(plan,{prices=false}={}){
  const gpu=plan.device==='gpu', n=gpu?machine.gpuWorkers:machine.cpuWorkers;
  const g=conveyorGeometry;
  const wrapper=make('div','qp-order-path');
  const graphic=make('div','qp-order-flow qp-sorting-board qp-conveyor');
  const belts=document.createElementNS(conveyorSVG,'svg');
  belts.setAttribute('viewBox',`0 0 ${g.width} ${g.height}`);
  belts.setAttribute('preserveAspectRatio','none');
  belts.setAttribute('aria-hidden','true');
  belts.classList.add('qp-conveyor-rails');
  function path(d,cls){
    const el=document.createElementNS(conveyorSVG,'path');
    el.setAttribute('d',d);el.setAttribute('class',cls);belts.append(el);
    return el;
  }
  const curveTo=(a,b,y,z)=>`C${a+(b-a)/3} ${y} ${a+(b-a)*2/3} ${z} ${b} ${z}`;
  path(`M${g.feed} ${g.mid}H${g.split} M${g.merge} ${g.mid}H${g.out}`,'qp-conveyor-trunk');
  const routes=Array.from({length:n},(_,i)=>{
    const y=conveyorY(i,n);
    const d=`M${g.split} ${g.mid}${curveTo(g.split,g.first,g.mid,y)}H${g.last}${curveTo(g.last,g.merge,y,g.mid)}`;
    const rail=path(d,'qp-conveyor-branch');
    const dash=path(d,'qp-conveyor-dashes');
    return {y,rail,dash};
  });
  for(const [x,y] of [[g.split,g.mid],[g.merge,g.mid]]){
    const join=document.createElementNS(conveyorSVG,'circle');
    join.setAttribute('cx',String(x));join.setAttribute('cy',String(y));join.setAttribute('r','4');
    belts.append(join);
  }

  const input=make('span','qp-conveyor-in',plan.source.length+' orders');
  const gate=make('span','qp-conveyor-gate',n+' worker belts');
  const output=make('span','qp-conveyor-out','Matches');
  const live=make('span','qp-conveyor-count','–');
  output.prepend(live);
  const port=make('span','qp-conveyor-port',plan.warm?'In GPU memory':gpu?'GPU':'CPU');
  const shuttle=make('div','qp-shuttle');
  shuttle.hidden=true;
  shuttle.setAttribute('aria-hidden','true');
  const road=make('div','qp-shuttle-road');
  const depots=make('div','qp-shuttle-depots');
  depots.append(make('span','','CPU memory'),make('span','','GPU memory'));
  shuttle.append(road,depots);
  const workers=routes.map(()=>make('span','qp-processor qp-conveyor-order'));
  const amounts=make('span','qp-conveyor-answer','');
  const priced=new Map(plan.source.map(row=>[row.id,row.total]));
  const decorated=(cls,suffix)=>{
    const packet=make('span',cls),label=make('strong','');
    packet.append(label,make('small','',suffix));packet.setAttribute('aria-hidden','true');
    return [packet,label];
  };
  const bus=make('div','qp-copy-ticket qp-shuttle-bus');
  const copyValue=make('strong','qp-shuttle-cargo');
  const busBody=make('span','qp-shuttle-body');
  busBody.append(...Array.from({length:3},()=>make('i','')));
  bus.append(copyValue,busBody);
  shuttle.append(bus);
  const [returning,returnValue]=decorated('qp-return-token','back to CPU');
  const workerLayer=make('div','qp-conveyor-tickets');
  workerLayer.setAttribute('aria-hidden','true');
  workerLayer.append(...workers,returning);
  graphic.append(belts,input,gate,output,port,workerLayer,shuttle);
  wrapper.append(graphic,amounts);

  function set(node,label){if(node.textContent!==label)node.textContent=label;}
  function place(node,x,y){
    node.style.setProperty('--position',x/g.width*100+'%');
    node.style.setProperty('--track',y/g.height*100+'%');
  }
  function frame(kind,step,ratio,checked){
    const busy=kind==='filter'||kind==='sort';
    const units=busy?step.units:[];
    graphic.dataset.flow=kind;
    shuttle.hidden=kind!=='copy';
    returning.hidden=kind!=='return';
    if(kind==='copy'){
      set(copyValue,step.rows+(step.rows===1?' order':' orders'));
      place(bus,conveyorLerp(88,510,conveyorEase(ratio)),g.mid);
      set(gate,'Belts waiting');
    }
    if(kind==='return'){
      set(returnValue,plan.total+(plan.total===1?' match':' matches'));
      place(returning,conveyorLerp(g.merge-85,g.out-30,conveyorEase(ratio)),g.mid);
    }
    const landed=kind==='done';
    output.toggleAttribute('data-result',landed);
    set(live,landed?String(plan.total):'–');
    set(amounts,landed&&prices?plan.ids.map(id=>'$'+priced.get(id)).join(' · '):'');
    for(const [i,node] of workers.entries()){
      const unit=units[i], route=routes[i];
      node.hidden=!unit;
      node.toggleAttribute('data-active',Boolean(unit));
      route.rail.toggleAttribute('data-active',Boolean(unit));
      route.dash.toggleAttribute('data-active',Boolean(unit));
      if(!unit)continue;
      const join=.2,exit=.86,drop=!unit.matching&&ratio>=exit;
      const p=drop?exit:ratio;
      const x=p<join?conveyorLerp(g.split,g.first,p/join):
        p<exit?conveyorLerp(g.first,g.last,(p-join)/(exit-join)):conveyorLerp(g.last,g.merge,(p-exit)/(1-exit));
      const y=p<join?conveyorLerp(g.mid,route.y,conveyorEase(p/join)):
        p<exit?route.y:conveyorLerp(route.y,g.mid,conveyorEase((p-exit)/(1-exit)));
      place(node,x,y);
      // Rejected tickets stop and fade at the end of their check belt.
      node.style.opacity=drop?String(1-(ratio-exit)/(1-exit)):'1';
      set(node,'$'+unit.total);
    }
    set(gate,kind==='copy'?'Belts waiting':busy?units.length+' checking together':n+' worker belts');
    graphic.setAttribute('aria-label',kind==='copy'?'Copying orders from CPU to GPU':busy?
      units.length+' orders on separate belts, '+checked+' checked so far':landed?
      plan.total+' matches returned':n+' worker belts');
  }
  return {wrapper,frame};
}

export function makeDemonstration(plan,label,hot,{rows=false,input=null}={}){
  const panel=make('section','qz-demo qp-bench-lane');
  const header=make('div','qz-demo-head');
  const badge=make('span','qp-stage-stamp','Ready');
  header.append(make('h3','',label),badge);
  const flow=makeOrderConveyor(plan,{prices:rows});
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
