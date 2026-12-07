import { packFields, memoryPuzzle } from './model.mjs';
import { orders } from './store.mjs';
import { take, make } from './board.mjs';

export function mountMemoryLab(root,actions){
  const cells=[...take(root,'gpu-cells').children];
  const note=take(root,'pack-note'), verdict=take(root,'pack-result');
  const matches=take(root,'pack-matches'), matchList=take(root,'pack-match-list');
  const orderById=new Map(orders.map(order=>[order.id,order]));
  const advance=take(root,'pack-step'),undo=take(root,'undo-pack');
  const original=take(root,'original'), key=take(root,'field-key');
  const inspect=take(root,'inspect-trips'), picker=take(root,'copy-indicators');
  let stage=0,batchIndex=0,plan;
  const sourceOrders=['West','East'].flatMap(region=>orders.filter(order=>order.region===region));
  const sourceCells=sourceOrders.map(order=>{
    const tile=make('span','qp-original-order');
    const fields=packFields.map(field=>{
      const cell=make('i','');cell.dataset.cell=field.key;return cell;
    });
    tile.append(...fields);original.append(tile);
    return {order,fields};
  });
  const chips=packFields.map(field=>{
    const chip=make('span','qp-field-chip',field.label);chip.dataset.field=field.key;
    key.append(chip);
    return chip;
  });

  function drawBatch(){
    const batch=plan.batches[batchIndex];
    take(root,'copy-order-count').textContent=batch.rows+(batch.rows===1?' order here':' orders here');
    const selected=new Set(batch?.cells.map(cell=>cell.id));
    for(const {order,fields} of sourceCells){
      for(const [i,cell] of fields.entries()){
        cell.toggleAttribute('data-sent',selected.has(order.id)&&plan.columns.includes(packFields[i].key));
      }
    }
    for(const [i,node] of cells.entries()){
      const value=batch?.cells[i];
      if(value)node.dataset.cell=value.key;
      else node.removeAttribute('data-cell');
    }
    take(root,'cell-count').textContent=(batch?.cells.length??0)+' / '+cells.length;
    const count=plan.batches.length;
    take(root,'batch-legend').textContent=count+(count===1?' trip':' trips');
    inspect.hidden=count<=1;
    if(picker.children.length!==count){
      picker.replaceChildren(...plan.batches.map((_,i)=>{
        const button=make('button','',String(i+1));
        button.type='button';button.setAttribute('aria-label','Trip '+(i+1)+' of '+count);
        button.onclick=()=>{batchIndex=i;drawBatch();};
        return button;
      }));
    }
    for(const [i,button] of [...picker.children].entries()){
      button.setAttribute('aria-pressed',String(i===batchIndex));
    }
  }

  function render(){
    const early=stage>=1;
    const won=stage===3;
    plan=memoryPuzzle({early,removed:stage>=2?['customer','region']:[]});
    batchIndex=0;inspect.open=false;
    take(root,'regions').toggleAttribute('data-west-only',early);
    const funnel=take(root,'funnel-board');
    funnel.dataset.stage=String(stage);
    take(root,'funnel-label').textContent=early?'West filter':'West filter: off';
    take(root,'funnel-count').textContent=early?'20 West orders':'60 unfiltered';
    take(root,'funnel-east').textContent=early?'40 stay on CPU':'East stays';
    take(root,'trip-goal').textContent=plan.solved?'Fits in one trip':'Goal: one trip';
    for(const [i,chip] of chips.entries()){
      const kept=plan.columns.includes(packFields[i].key);
      chip.toggleAttribute('data-left',!kept);
      chip.setAttribute('aria-label',packFields[i].label+(kept?', copied':', left on CPU'));
    }
    drawBatch();
    note.textContent=[
      '48 cells per GPU trip. Keep West orders on the copy and leave East orders on the CPU.',
      '20 West orders take two trips. Total checks the price. Order ID identifies matches.',
      'The copy fits in one trip. Check the prices on the GPU.',
      'Same answer. One trip instead of five.',
    ][stage];
    advance.textContent=['Keep 20 West orders','Keep only ID and Total','Check prices over $100',''][stage];
    advance.hidden=won;
    undo.hidden=stage===0;
    undo.textContent=won?'Start over':'Undo';
    root.toggleAttribute('data-pack-solvable',plan.solved);
    verdict.textContent=won?plan.gpu.total+' West orders are over $100.':'';
    take(root,'pack-output').hidden=!won;
    matches.open=false;
    matchList.replaceChildren(...(won?plan.gpu.ids.map(id=>make('li','','#'+id+' · $'+orderById.get(id).total)):[]));
    take(root,'after-pack').hidden=!won;
  }
  advance.onclick=()=>{
    if(stage===2&&!plan.solved)return;
    if(stage>=3)return;
    stage++;render();
    if(stage===3){actions.solved();verdict.focus();}
  };
  undo.onclick=()=>{
    stage=stage===3?0:Math.max(0,stage-1);
    render();advance.focus({preventScroll:true});
  };
  take(root,'open-compare').onclick=actions.compare;
  take(root,'open-game').onclick=actions.game;
  render();
}
