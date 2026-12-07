import { planQuery } from './model.mjs';
import { orders } from './store.mjs';
import { take, make } from './board.mjs';

const cutoff=100;
const nodes={
  start:[12,76],region:[216,76],price:[396,76],east:[100,188],low:[300,188],match:[500,188],
};
const branches={
  east:[nodes.region,[216,125],[100,119],nodes.east],
  low:[nodes.price,[396,125],[300,120],nodes.low],
  match:[nodes.price,[464,76],[500,124],nodes.match],
};
const mix=(a,b,t)=>a+(b-a)*t;
const line=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function curve([a,b,c,d],t){
  return line(line(line(a,b,t),line(b,c,t),t),line(line(b,c,t),line(c,d,t),t),t);
}

export function mountWestOrders(root,actions){
  const sheet=take(root,'order-sheet'),result=take(root,'pack-result');
  const belt=take(root,'sort-tickets'),button=take(root,'pack-step');
  const region=take(root,'sort-region'),price=take(root,'sort-price');
  const counts={east:take(root,'east-count'),low:take(root,'low-count'),match:take(root,'match-count')};
  const plan=planQuery({query:{type:'filter',west:true,cutoff},size:'warehouse'},{device:'cpu'});
  const matches=new Set(plan.ids);
  const route=order=>order.region!=='West'?'east':matches.has(order.id)?'match':'low';
  // Start with one visible example of each outcome, then run the remaining rows.
  const examples=['match','east','low'].map(kind=>orders.find(order=>route(order)===kind&&(kind!=='east'||order.total>cutoff)));
  const sequence=[...examples,...orders.filter(order=>!examples.includes(order))];
  const totals={east:0,low:0,match:0};
  const elapsedExamples=[0,1450,2550];
  const counters={...totals};
  let stage='ready',animation=0;

  function setPoint(ticket,[x,y]){
    ticket.style.left=x/6+'%';
    ticket.style.top=y/2.1+'%';
  }

  function makeTicket(entry){
    const ticket=make('span','qp-sort-ticket');
    ticket.dataset.kind=entry.kind;
    if(entry.example)ticket.append(make('small','',entry.order.region),make('strong','','$'+entry.order.total));
    else ticket.classList.add('qp-sort-chip');
    return ticket;
  }

  const entries=sequence.map((order,index)=>({
    order,kind:route(order),example:index<3,
    start:elapsedExamples[index]??(4050+(index-3)*55),ticket:null,landed:false,phase:'',
  }));

  function draw(entry,ms){
    const {example,kind}=entry;
    const t=ms-entry.start;
    if(t<0||entry.landed)return;
    const east=kind==='east';
    const intake=example?300:115,check=example?205:0,cross=example?245:135,drop=example?365:210;
    const branchAt=intake+check+(east?0:cross+check);
    const ticket=entry.ticket??=makeTicket(entry);
    if(!ticket.isConnected)belt.append(ticket);
    if(t>=branchAt+drop){
      entry.landed=true;
      ticket.remove();
      counts[kind].textContent=String(++counters[kind]);
      counts[kind].closest('.qp-sort-bin').dataset.filled='';
      return;
    }
    let point,phase;
    if(t<intake){point=line(entry===entries[0]?[64,76]:nodes.start,nodes.region,t/intake);phase='intake';}
    else if(t<intake+check){point=nodes.region;phase='region';}
    else if(t<branchAt){
      point=line(nodes.region,nodes.price,Math.min(1,(t-intake-check)/cross));
      phase=t<intake+check+cross?'cross':'price';
    }else {point=curve(branches[kind],(t-branchAt)/drop);phase='drop';}
    setPoint(ticket,point);
    if(phase!==entry.phase){entry.phase=phase;ticket.dataset.phase=phase;}
  }

  function finish(){
    if(stage!=='running')return;
    cancelAnimationFrame(animation);
    stage='done';
    sheet.dataset.state=stage;
    belt.replaceChildren();
    region.removeAttribute('data-active');
    price.removeAttribute('data-active');
    for(const entry of entries)totals[entry.kind]++;
    for(const kind of Object.keys(counts)){
      counts[kind].textContent=String(totals[kind]);
      counts[kind].closest('.qp-sort-bin').dataset.filled='';
    }
    result.textContent='Only '+(totals.low+totals.match)+' of '+orders.length+' orders needed a price check.';
    take(root,'sort-answer').textContent=plan.ids.map(id=>'#'+id).join(', ');
    take(root,'sort-ids').hidden=false;
    button.textContent='Compare CPU and GPU →';
    button.dataset.openCompare='';
    actions.solved();
  }

  const preview=makeTicket(entries[0]);
  belt.append(preview);
  setPoint(preview,[64,76]);

  button.onclick=()=>{
    if(stage==='done'){actions.compare();return;}
    if(stage==='running'){finish();return;}
    stage='running';
    sheet.dataset.state=stage;
    entries[0].ticket=preview;
    button.textContent='Show result now';
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
    const start=performance.now();
    function tick(now){
      const t=now-start;
      for(const entry of entries)draw(entry,t);
      region.toggleAttribute('data-active',entries.some(entry=>!entry.landed&&entry.phase==='region'));
      price.toggleAttribute('data-active',entries.some(entry=>!entry.landed&&entry.phase==='price'));
      if(entries.every(entry=>entry.landed))finish();
      else animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
  };
}
