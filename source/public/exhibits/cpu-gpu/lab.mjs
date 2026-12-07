import { packFields, memoryPuzzle } from './model.mjs';
import { orders } from './store.mjs';
import { take, make } from './board.mjs';

export function mountMemoryLab(root,actions){
  const heading=root.querySelector('h2');
  const region=take(root,'region-demo'), capacity=take(root,'capacity-scene');
  const note=take(root,'pack-note'), verdict=take(root,'pack-result');
  const matches=take(root,'pack-matches'), matchList=take(root,'pack-match-list');
  const advance=take(root,'pack-step'), undo=take(root,'undo-pack');
  const orderById=new Map(orders.map(order=>[order.id,order]));
  const initial=memoryPuzzle({early:true});
  const narrow=memoryPuzzle({early:true,removed:['customer','region']});
  const width=initial.gpu.inputCells;
  take(root,'capacity-limit').style.left=(48/width*100)+'%';
  const key=take(root,'field-key');
  const chips=packFields.map(field=>{
    const chip=make('span','qp-field-chip',field.label);
    chip.dataset.field=field.key;
    chip.toggleAttribute('data-optional',!narrow.columns.includes(field.key));
    key.append(chip);
    return chip;
  });
  let stage=0;

  function render(){
    const filtered=stage>=1;
    const packing=stage===2||stage===3;
    const won=stage===4;
    const trimmed=stage>=3;
    const plan=trimmed?narrow:initial;
    const cells=plan.gpu.inputCells;
    const trips=plan.batches.length;
    heading.textContent=packing?'Fit the West orders in one GPU copy':won?'West orders over $100':'Which West orders are over $100?';
    region.hidden=packing||won;
    capacity.hidden=!packing;
    region.toggleAttribute('data-filtered',filtered);
    take(root,'funnel-count').textContent=filtered?'20 West orders':'West only';
    take(root,'funnel-east').hidden=!filtered;
    capacity.toggleAttribute('data-fits',trips===1);
    take(root,'payload-count').textContent=cells+' fields';
    take(root,'payload-equation').textContent=plan.gpu.checked+' West orders × '+plan.columns.length+' fields';
    take(root,'batch-legend').textContent=trips===1?'1 copy':trips+' copies';
    take(root,'capacity-kept').style.width=(narrow.gpu.inputCells/width*100)+'%';
    take(root,'capacity-extra').style.width=((cells-narrow.gpu.inputCells)/width*100)+'%';
    take(root,'capacity-meter').setAttribute('aria-label',cells+' fields to copy; 48 fit at once');
    for(const [i,chip] of chips.entries()){
      const kept=plan.columns.includes(packFields[i].key);
      chip.toggleAttribute('data-left',!kept);
      chip.setAttribute('aria-label',packFields[i].label+(kept?', copied':', left behind'));
    }
    note.textContent=[
      'There are 20 West orders and 40 East orders.',
      '20 West orders kept. 40 East orders skipped.',
      '80 fields take two copies. Only 48 fit at once.',
      'Order ID and Total take 40 fields and fit in one copy.',
      '',
    ][stage];
    advance.textContent=['Keep West orders','Prepare GPU copy','Keep only ID and Total','Check prices over $100',''][stage];
    advance.hidden=won;
    undo.hidden=stage===0;
    undo.textContent=won?'Start over':'Undo';
    root.toggleAttribute('data-pack-solvable',trimmed);
    verdict.textContent=won?plan.gpu.total+' West orders are over $100.':'';
    take(root,'pack-output').hidden=!won;
    matches.open=false;
    matchList.replaceChildren(...(won?plan.gpu.ids.map(id=>make('li','','#'+id+' · $'+orderById.get(id).total)):[]));
    take(root,'after-pack').hidden=!won;
  }

  advance.onclick=()=>{
    if(stage>=4||(stage===3&&!narrow.solved))return;
    stage++;
    render();
    if(stage===4){actions.solved();verdict.focus();}
    else if(stage===2)heading.focus({preventScroll:true});
  };
  undo.onclick=()=>{
    stage=stage===4?0:Math.max(0,stage-1);
    render();advance.focus({preventScroll:true});
  };
  take(root,'open-compare').onclick=actions.compare;
  take(root,'open-game').onclick=actions.game;
  render();
}
