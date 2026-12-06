import { packFields, memoryPuzzle } from './model.mjs';
import { take, make, duration } from './board.mjs';

export function mountMemoryLab(root){
  const docks=Object.fromEntries([...root.querySelectorAll('[data-dock]')].map(el=>[el.dataset.dock,el]));
  const bins=Object.fromEntries([...root.querySelectorAll('[data-fields]')].map(el=>[el.dataset.fields,el]));
  const cells=[...take(root,'gpu-cells').children];
  const previous=take(root,'prev-batch'),next=take(root,'next-batch');
  const note=take(root,'pack-note'),verdict=take(root,'pack-result');
  const west=take(root,'west');
  let early=false,removed=new Set(),index=0,plan,drag=null,suppress=false,won=false;
  const buttons=packFields.map(field=>{
    const button=make('button','qz-field',field.label);
    button.type='button'; button.dataset.field=field.key; button.disabled=Boolean(field.locked);
    button.onclick=()=>{if(!suppress)place(field.key,removed.has(field.key)?'gpu':'cpu',button);};
    if(!field.locked) {
      button.addEventListener('pointerdown',event=>{
        if(event.button!==0||drag)return;
        suppress=false;drag={id:event.pointerId,x:event.clientX,y:event.clientY,button,field};
        button.setPointerCapture(event.pointerId);
      });
      button.addEventListener('pointermove',event=>{
        if(drag?.id!==event.pointerId)return;
        if(!drag.ghost&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>7){
          drag.ghost=make('span','qz-field-ghost',field.label);
          drag.ghost.setAttribute('aria-hidden','true');
          document.body.append(drag.ghost);
        }
        if(!drag.ghost)return;
        drag.ghost.style.transform='translate('+event.clientX+'px,'+event.clientY+'px) translate(-50%,-50%)';
        const dock=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-dock]');
        for(const panel of Object.values(docks))panel.toggleAttribute('data-drop',panel===dock);
      });
      button.addEventListener('pointerup',event=>{
        if(drag?.id!==event.pointerId)return;
        suppress=Boolean(drag?.ghost);
        const dock=suppress?document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-dock]'):null;
        stopDrag();
        if(dock&&root.contains(dock))place(field.key,dock.dataset.dock,button);
        setTimeout(()=>{suppress=false;},0);
      });
      button.addEventListener('pointercancel',stopDrag);
    }else button.title='Order ID stays to verify which rows matched.';
    return button;
  });

  function stopDrag(){
    const active=drag;
    drag=null;
    active?.ghost?.remove();
    if(active?.button.hasPointerCapture(active.id))active.button.releasePointerCapture(active.id);
    for(const dock of Object.values(docks))dock.removeAttribute('data-drop');
  }
  function place(key,dock,focus){
    if((dock==='cpu')===removed.has(key))return;
    if(dock==='cpu')removed.add(key);else removed.delete(key);
    render(false);
    focus?.focus({preventScroll:true});
  }

  function drawBatch(){
    const batch=plan.batches[index];
    for(const [i,node] of cells.entries()){
      const value=batch?.cells[i];
      if(value){node.dataset.cell=value.key;node.toggleAttribute('data-first',value.first);}
      else {node.removeAttribute('data-cell');node.removeAttribute('data-first');}
    }
    take(root,'cell-count').textContent=(batch?.cells.length??0)+' / '+cells.length;
    take(root,'batch-legend').textContent=batch?'Copy '+(index+1)+' of '+plan.batches.length+' · '+batch.rows+' rows':'No rows to copy';
    previous.disabled=index===0;
    next.disabled=index>=plan.batches.length-1;
  }

  function render(start=false){
    index=0;
    plan=memoryPuzzle({early,removed:[...removed]});
    west.setAttribute('aria-pressed',String(early));
    take(root,'west-count').textContent=early?'20 rows':'60 rows';
    for(const [i,button] of buttons.entries()){
      const field=packFields[i], dock=removed.has(field.key)?'cpu':'gpu';
      bins[dock].append(button);
      button.setAttribute('aria-label',field.label+(field.locked?', stays for validation':dock==='gpu'?', move to CPU':', move to GPU'));
    }
    root.toggleAttribute('data-pack-solvable',plan.solved);
    drawBatch();
    note.textContent=plan.missing.length?plan.missing.join(' '):plan.solved?'The complete input fits. Try the pack.':'Each slot is one field from one order. The source rows stay on the CPU.';
    take(root,'pack-metrics').textContent=plan.valid?'CPU only '+duration(plan.cpu.end)+' · this GPU plan '+duration(plan.gpu.end):'Invalid input · query cannot be scored';
    verdict.textContent=start?'':won?'Best result: one correct copy.':'';
  }
  west.onclick=()=>{early=!early;render(false);};
  previous.onclick=()=>{if(index>0){index--;drawBatch();}};
  next.onclick=()=>{if(index<plan.batches.length-1){index++;drawBatch();}};
  take(root,'reset-pack').onclick=()=>{early=false;removed=new Set();won=false;render(true);};
  take(root,'check-pack').onclick=()=>{
    if(!plan.valid){verdict.textContent='No score. '+plan.missing.join(' ');return;}
    won ||= plan.solved;
    verdict.textContent=plan.solved
      ? 'Solved: '+plan.gpu.total+' correct matches in one copy. '+plan.gpu.inputCells+' cells used.'
      : plan.gpu.total+' correct matches, but this still takes '+plan.batches.length+' copies.';
  };
  render(true);
}
