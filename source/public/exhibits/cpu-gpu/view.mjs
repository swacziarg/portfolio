import { at, buildRace, workloads } from './model.mjs';

const lab=document.querySelector('[data-query-lab]');
if(lab){
 const $=name=>lab.querySelector('[data-'+name+']');
 const all=name=>[...$(name).children];
 const source=all('source'),vram=all('vram-cells');
 const lanes={cpu:all('cpu-lanes'),gpu:all('gpu-lanes')};
 const output={cpu:all('cpu-output'),gpu:all('gpu-output')};
 const control=[...lab.querySelectorAll('[data-controls]')];
 const sql={lookup:'SELECT total FROM orders WHERE id = 42',scan:'SELECT SUM(total) FROM orders',wide:'SELECT SUM(total) FROM orders_archive'};
 const tone=['rust','ochre','green','blue'];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let workload='scan',capacity=8,memory=[],animation=0,drag,copied=false;
 function paint(cells,ids,prefix){
  cells.forEach((cell,i)=>{
   const id=ids[i];
   const active=id===undefined?'':tone[Math.floor(id/4)%tone.length];
   if(cell.dataset.tone!==active){
    cell.dataset.tone=active;
    if(prefix&&active&&!reduced.matches)cell.animate([{transform:'translateY(-5px)',opacity:.3},{transform:'none',opacity:1}],{duration:260,easing:'ease-out'});
   }
  });
 }
 function syncMemory(ids) {
  paint(vram,ids,true);
  vram.forEach((cell,i)=>{cell.hidden=i>=capacity;});
 }
 function status(message){$('result').textContent=message;}
 function reset(message){
  const tileCount=workloads[workload];
  for(const button of lab.querySelectorAll('[data-work]'))button.setAttribute('aria-pressed',String(button.dataset.work===workload));
  $('sql').textContent=sql[workload];
  $('quantity').textContent=tileCount===1?'1 data tile':tileCount+' data tiles';
  $('capacity').innerHTML=capacity+' slots <span aria-hidden="true">↕</span>';
  $('capacity').setAttribute('aria-label','Switch GPU memory capacity. Currently '+capacity+' slots');
  $('load').textContent=memory.length?'Clear VRAM':'Load from RAM';
  source.forEach((cell,i)=>{cell.hidden=i>=tileCount;cell.dataset.tone=tone[Math.floor(i/4)%tone.length];});
  syncMemory(memory);
  for(const name of ['cpu','gpu']){
   paint(lanes[name],[]);paint(output[name],[]);
   $(name+'-count').textContent='0 / '+tileCount;
   $(name+'-stage').textContent=name==='cpu'?'Ready to read':memory.length?'Tiles ready':'Memory empty';
   lab.querySelector('.ql-'+name).removeAttribute('data-phase');
  }
  if(message)status(message);
 }
 function preload(){
  if(animation)return;
  memory=Array.from({length:Math.min(capacity,workloads[workload])},(_,i)=>i);
  reset(memory.length<workloads[workload]
   ? memory.length+' tiles loaded. The rest still need to move in batches.'
   : 'All tiles are in VRAM. Run the query to skip the copy.');
 }
 function change(work){
  workload=work;memory=[];
  reset(work==='lookup'?'An index leads to one row. How many lanes will it use?':
   work==='wide'?'This table cannot fit in VRAM at once.':'Same scan, more lanes or a direct read. Try it cold, then load VRAM.');
 }
 lab.querySelectorAll('[data-work]').forEach(button=>button.addEventListener('click',()=>change(button.dataset.work)));
 $('capacity').addEventListener('click',()=>{
  capacity=capacity===8?16:8;memory=memory.slice(0,capacity);
  reset(capacity+' VRAM slots. Run the same workload to see what changes.');
 });
 $('load').addEventListener('click',()=>{
  if(memory.length){memory=[];reset('VRAM cleared. The next GPU run starts cold.');}
  else preload();
 });
 $('stack').addEventListener('click',()=>{if(!copied)preload();copied=false;});
 $('stack').addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||animation)return;
  copied=false;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  $('stack').setPointerCapture(e.pointerId);
 });
 $('stack').addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){
   drag.ghost=document.createElement('span');
   drag.ghost.className='ql-ghost';
   drag.ghost.setAttribute('aria-hidden','true');
   drag.ghost.textContent=workloads[workload]+' tiles';
   lab.append(drag.ghost);
  }
  if(drag.ghost){
   drag.ghost.style.transform=`translate(${e.clientX+10}px,${e.clientY+10}px)`;
   $('vram').toggleAttribute('data-target',Boolean(document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-vram]')));
  }
 });
 function endDrag(e,commit){
  if(drag?.id!==e.pointerId)return;
  if(drag.ghost){
   copied=true;
   const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-vram]');
   if(commit&&hit)preload();
   else if(commit)status('Drop the tiles on VRAM to load GPU memory.');
   drag.ghost.remove();
   $('vram').removeAttribute('data-target');
  }
  drag=null;
 }
 $('stack').addEventListener('pointerup',e=>endDrag(e,true));
 $('stack').addEventListener('pointercancel',e=>endDrag(e,false));
 function transfer(step){
  if(reduced.matches)return;
  const box=$('stack').getBoundingClientRect();
  const dest=$('vram-cells').getBoundingClientRect();
  step.ids.slice(0,12).forEach((id,i)=>{
   const chip=document.createElement('i');
   chip.className='ql-flying-tile';
   chip.dataset.tone=tone[Math.floor(id/4)%tone.length];
   chip.setAttribute('aria-hidden','true');
   lab.append(chip);
   const startX=box.left+box.width*(.08+(i%6)*.074);
   const startY=box.top+box.height*.62;
   const endX=dest.left+dest.width*((i%8)+.5)/8;
   const endY=dest.top+6+Math.floor(i/8)*12;
   const point=(x,y)=>`translate(${x}px,${y}px)`;
   const trip=chip.animate([
    {transform:point(startX,startY),opacity:0},
    {transform:point(startX+7,startY+10),opacity:1,offset:.16},
    {transform:point(endX,endY),opacity:1,offset:.89},
    {transform:point(endX,endY),opacity:0},
   ],{duration:540,delay:i*19,easing:'cubic-bezier(.33,.06,.46,.94)',fill:'both'});
   trip.onfinish=()=>chip.remove();
  });
 }
 const phaseText={read:'Reading RAM',copy:'RAM → VRAM',compute:'Crunching tiles',launch:'Starting GPU',return:'Returning result'};
 $('run').addEventListener('click',()=>{
  if(animation)return;
  const initial=memory.slice();
  const race=buildRace(workload,capacity,initial);
  const begin=performance.now();
  let last=-1, lastCopy=-1;
  control.forEach(el=>el.disabled=true);
  $('run').disabled=true;
  status('Running the same query on both.');
  function frame(now) {
   const tick=reduced.matches?Math.max(race.cpuEnd,race.gpuEnd):Math.max(0,Math.floor((now-begin)/150));
   if(tick===last){animation=requestAnimationFrame(frame);return;}
   last=tick;
   for(const name of ['cpu','gpu']){
    const state=at(race[name],tick,name==='gpu'?initial:[]);
    const lane=state.stage?.kind==='compute'?state.stage.ids:[];
    const board=lab.querySelector('.ql-'+name);
    board.dataset.phase=state.stage?.kind??'done';
    paint(lanes[name],lane,true);
    paint(output[name],state.finished);
    $(name+'-stage').textContent=state.done?'Result ready':phaseText[state.stage.kind];
    $(name+'-count').textContent=state.finished.length+' / '+race.tiles.length;
    if(name==='gpu'){
     syncMemory(state.memory);
     if(state.stage?.kind==='copy'&&state.stage.from!==lastCopy){
      lastCopy=state.stage.from;transfer(state.stage);
     }
    }
   }
   if(tick<Math.max(race.cpuEnd,race.gpuEnd)){animation=requestAnimationFrame(frame);return;}
   animation=0;memory=race.memory;
   $('load').textContent='Clear VRAM';
   control.forEach(el=>el.disabled=false);$('run').disabled=false;
   const verdict=race.cpuEnd<race.gpuEnd?'CPU finished first.':race.gpuEnd<race.cpuEnd?'GPU finished first.':'They finished together.';
   const uploads=race.gpu.filter(stage=>stage.kind==='copy').length;
   const why=workload==='lookup'?' An indexed lookup doesn’t fill the extra lanes.':
    race.tiles.length>capacity?' With limited VRAM, GPU work had to run in batches.':
    uploads?' The GPU had to copy data before it could use its lanes.':' The data was already in VRAM, so the GPU could get straight to work.';
   status(verdict+why);
  }
  animation=requestAnimationFrame(frame);
 });
 control.forEach(el=>el.disabled=false);$('run').disabled=false;
 reset();
}
