import { packFields, memoryPuzzle } from './model.mjs';
import { orders } from './store.mjs';
import { take, make } from './board.mjs';

export function mountMemoryLab(root,actions){
  const docks=Object.fromEntries([...root.querySelectorAll('[data-dock]')].map(el=>[el.dataset.dock,el]));
  const bins=Object.fromEntries([...root.querySelectorAll('[data-fields]')].map(el=>[el.dataset.fields,el]));
  const cells=[...take(root,'gpu-cells').children];
  const note=take(root,'pack-note'),verdict=take(root,'pack-result');
  const west=take(root,'west');
  let batchIndex=0, early=false,removed=new Set(),plan,drag=null,suppress=false,won=false;
  const original=take(root,'original');
  const sourceOrders=['West','East'].flatMap(region=>orders.filter(order=>order.region===region));
  const sourceCells=sourceOrders.map(order=>{
    const tile=make('span','qp-original-order');
    const fields=packFields.map(field=>{
      const cell=make('i','');cell.dataset.cell=field.key;return cell;
    });
    tile.append(...fields);original.append(tile);
    return {order,fields};
  });
  const picker=take(root,'copy-indicators');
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
          docks.cpu.hidden=false;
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
    docks.cpu.hidden=!early&&!removed.size;
  }
  function place(key,dock,focus){
    if((dock==='cpu')===removed.has(key))return;
    if(dock==='cpu')removed.add(key);else removed.delete(key);
    won=false;
    render();
    focus?.focus({preventScroll:true});
  }

  function drawBatch(){
    const batch=plan.batches[batchIndex];
    const selected=new Set(batch?.cells.map(cell=>cell.id));
    for(const {order,fields} of sourceCells){
      for(const [i,cell] of fields.entries()){
        cell.toggleAttribute('data-sent',selected.has(order.id)&&plan.columns.includes(packFields[i].key));
      }
    }
    for(const [i,node] of cells.entries()){
      const value=batch?.cells[i];
      if(value){node.dataset.cell=value.key;node.toggleAttribute('data-first',value.first);}
      else {node.removeAttribute('data-cell');node.removeAttribute('data-first');}
    }
    take(root,'cell-count').textContent=(batch?.cells.length??0)+' / '+cells.length;
    const count=plan.batches.length;
    take(root,'batch-legend').textContent=count+(count===1?' copy':' copies');
    picker.hidden=count<=1;
    if(picker.children.length!==count){
      picker.replaceChildren(...plan.batches.map((_,i)=>{
        const button=make('button','',String(i+1));
        button.type='button';
        button.setAttribute('aria-label','Copy '+(i+1)+' of '+count);
        button.onclick=()=>{batchIndex=i;drawBatch();};
        return button;
      }));
    }
    for(const [i,button] of [...picker.children].entries()){
      button.setAttribute('aria-pressed',String(i===batchIndex));
    }
  }

  function render(){
    batchIndex=0;
    plan=memoryPuzzle({early,removed:[...removed]});
    west.setAttribute('aria-pressed',String(early));
    take(root,'regions').toggleAttribute('data-west-only',early);
    take(root,'west-count').textContent=early?'20 orders':'60 orders';
    for(const [i,button] of buttons.entries()){
      const field=packFields[i], dock=removed.has(field.key)?'cpu':'gpu';
      bins[dock].append(button);
      button.setAttribute('aria-label',field.label+(field.locked?', stays for validation':dock==='gpu'?', leave on CPU':', return to GPU'));
      button.removeAttribute('data-guide');
    }
    docks.cpu.hidden=!(early||removed.size||drag?.ghost);
    root.toggleAttribute('data-pack-solvable',plan.solved);
    drawBatch();
    const check=take(root,'check-pack');
    check.hidden=!plan.solved||won;
    take(root,'reset-pack').hidden=!won;
    take(root,'after-pack').hidden=!won;
    west.removeAttribute('data-guide');
    note.hidden=won;
    if(won)return;
    let focusKey=null;
    if(removed.has('total')){
      note.textContent='Put Total back. We need the price.';focusKey='total';
    }else if(!early){
      note.textContent='First, keep only the West orders.';west.dataset.guide='';
    }else if(!removed.has('customer')){
      note.textContent='Tap Customer ID to leave it behind.';focusKey='customer';
    }else if(!removed.has('region')){
      note.textContent='Tap Region too. Only West orders are left.';focusKey='region';
    }else note.textContent='It fits. Check the answer.';
    if(focusKey)buttons.find(button=>button.dataset.field===focusKey).dataset.guide='';
    verdict.textContent='';
  }
  west.onclick=()=>{early=!early;won=false;render();};
  take(root,'reset-pack').onclick=()=>{early=false;removed=new Set();won=false;verdict.textContent='';render();west.focus({preventScroll:true});};
  take(root,'check-pack').onclick=()=>{
    if(!plan.solved)return;
    won=true;
    verdict.textContent=plan.gpu.total+' matching orders. One copy instead of five.';
    actions.solved();
    render();
  };
  take(root,'open-compare').onclick=actions.compare;
  take(root,'open-game').onclick=actions.game;
  render();
}
