import { planQuery } from './model.mjs';
import { orders } from './store.mjs';
import { take, make } from './board.mjs';

export function mountWestOrders(root,actions){
  const sheet=take(root,'order-sheet'), result=take(root,'pack-result');
  const eastCount=take(root,'east-count'), button=take(root,'pack-step');
  const westOrders=orders.filter(order=>order.region==='West');
  const otherOrders=orders.length-westOrders.length;
  const plan=planQuery({query:{type:'filter',west:true,cutoff:100},size:'warehouse'},{device:'cpu'});
  const matches=new Set(plan.ids);
  const cards=westOrders.map(order=>{
    const card=make('li','','$'+order.total);
    card.dataset.orderId=String(order.id);
    return {card,order};
  });
  take(root,'west-prices').append(...cards.map(({card})=>card));
  take(root,'east-marks').append(...Array.from({length:otherOrders},()=>make('i','')));
  let stage='ready';

  function showRegion(){
    sheet.dataset.state='west';
    eastCount.textContent=otherOrders+' skipped';
    result.textContent='Checking '+westOrders.length+' West prices…';
  }

  function showResult(){
    stage='done';
    sheet.dataset.state=stage;
    for(const {card,order} of cards){
      const match=matches.has(order.id);
      card.dataset.match=String(match);
      card.setAttribute('aria-label','Order '+order.id+', $'+order.total+(match?', matches':', does not match'));
    }
    result.textContent=plan.total+' West orders match';
    button.textContent='Compare CPU and GPU →';
    button.dataset.openCompare='';
    button.removeAttribute('aria-disabled');
    actions.solved();
  }

  button.onclick=()=>{
    if(stage==='done'){actions.compare();return;}
    if(stage!=='ready')return;
    stage='running';
    button.setAttribute('aria-disabled','true');
    showRegion();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)showResult();
    else setTimeout(showResult,820);
  };
}
