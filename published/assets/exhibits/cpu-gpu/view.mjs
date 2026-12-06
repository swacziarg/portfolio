import { datasets, query } from './store.mjs';
import { fmt, makePlan, stateAt, machine } from './model.mjs';
import { take, makeBeltView, makeStoreView, makeHardwareView } from './board.mjs';

export function mount(root) {
  if (!root || root.dataset.mounted!==undefined) return;
  root.dataset.mounted='';
  const question=take(root,'question');
  const tools=take(root,'tools');
  const hardware=take(root,'hardware');
  const operation=take(root,'op');
  const size=take(root,'size');
  const result=take(root,'result');
  const score=take(root,'score');
  const belt=take(root,'belt');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const drawStore=makeStoreView(root);
  const drawBelt=makeBeltView(root);
  const drawHardware=makeHardwareView(root);
  let cap='small', resident=false, ready=false, enabled=false, frame=0, current=null;
  let history={};
  const data=()=>datasets[cap];

  for (const card of root.querySelectorAll('[data-entity]')) {
    card.disabled=false;
    card.addEventListener('click',()=>drawStore(card.dataset.entity,'explore'));
  }

  function revealHardware() {
    if (enabled) return;
    enabled=true;
    hardware.hidden=false;
    operation.draggable=true;
    operation.disabled=false;
    take(root,'unlock').hidden=true;
    take(root,'source-label').textContent='Orders in system memory';
    drawHardware(null,null,resident,data().units.length);
    hardware.querySelector('h2').focus({preventScroll:true});
    hardware.scrollIntoView({block:'nearest'});
  }

  function run(device) {
    cancelAnimationFrame(frame);
    const spec=data();
    const wasResident=resident;
    const plan=makePlan(spec,device,wasResident);
    current=device;
    belt.hidden=false;
    drawStore(query.table,'query');
    drawBelt.reset(spec,enabled);
    result.textContent='';
    if(enabled) {
      score.textContent='';
      drawHardware(device,null,resident,spec.units.length);
    }
    const finish=()=>{
      drawBelt.draw(stateAt(plan,plan.end),false,false);
      if(device==='observe'){
        ready=true;
        tools.hidden=false;
        result.textContent=fmt(plan.total)+' orders cost more than $100.';
        take(root,'question-verb').textContent='Run again';
      } else {
        if(device==='gpu') resident=spec.units.length<=machine.gpuSlots;
        const title=device.toUpperCase()+(device==='gpu'?(wasResident?' (copy reused)':' (new copy)'):'');
        history[title]=(plan.end/1000).toFixed(2)+' s';
        const clocks=Object.entries(history).map(([label,value])=>label+' '+value).join(' · ');
        const compared = history.CPU && history['GPU (new copy)'];
        const takeaway = !compared ? '' : cap==='small'
          ? ' For six orders, GPU copy and launch cost more than the extra workers save.'
          : ' With more orders, the GPU’s extra workers more than make up for the copy and launch.';
        score.textContent=clocks+' simulated.'+takeaway;
        result.textContent=fmt(plan.total)+' matching orders. Same answer.';
        drawHardware(device,null,resident,spec.units.length,true);
      }
    };
    if(motion.matches) { finish(); return; }
    const start=performance.now();
    const tick=now=>{
      if(!root.isConnected)return;
      const time=Math.max(0,now-start);
      if(time>=plan.end||motion.matches){finish();return;}
      const state=stateAt(plan,time);
      drawBelt.draw(state,device==='observe',true);
      if(enabled)drawHardware(device,state,resident,spec.units.length);
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
  }
  question.disabled=false;
  question.addEventListener('click',()=>{
    run(enabled&&current!=='observe'&&current ? current:'observe');
    belt.scrollIntoView({block:'nearest'});
  });
  take(root,'unlock').addEventListener('click',()=>{ if(ready)revealHardware(); });
  operation.addEventListener('click',()=>{
    if(enabled) hardware.querySelector('[data-run=cpu]').focus();
  });
  operation.addEventListener('dragstart',event=>{
    event.dataTransfer.setData('text/plain','query-machine-filter');
    event.dataTransfer.effectAllowed='move';
  });
  for(const lane of hardware.querySelectorAll('[data-lane]')){
    const id=lane.dataset.lane;
    take(lane,'run').addEventListener('click',()=>run(id));
    lane.addEventListener('dragover',event=>{
      if(!enabled)return;
      event.preventDefault();
      event.dataTransfer.dropEffect='move';
      lane.dataset.drop='';
    });
    lane.addEventListener('dragleave',event=>{if(!lane.contains(event.relatedTarget))delete lane.dataset.drop;});
    lane.addEventListener('drop',event=>{
      event.preventDefault();
      delete lane.dataset.drop;
      if(event.dataTransfer.getData('text/plain')==='query-machine-filter')run(id);
    });
  }
  take(root,'evict').addEventListener('click',()=>{
    resident=false;
    drawHardware(null,null,false,data().units.length);
    score.textContent='GPU copy cleared. The original orders are still in system memory.';
  });
  size.addEventListener('click',()=>{
    cancelAnimationFrame(frame);
    current=null;
    cap=cap==='small'?'large':'small';
    resident=false;
    history={};
    size.textContent=cap==='small'?'Try more orders':'Back to six orders';
    drawStore(query.table,'query');
    drawBelt.reset(data(),true);
    drawHardware(null,null,false,data().units.length);
    result.textContent='Pick a processor to check '+fmt(data().size)+' orders.';
    score.textContent='';
  });
}

if(typeof document!=='undefined') mount(document.querySelector('[data-query-lab]'));
