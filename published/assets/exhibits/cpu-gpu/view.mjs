import { basic } from './campaign.mjs';
import { planQuery } from './model.mjs';
import { take, make, drawStore } from './board.mjs';
import { mountWestOrders } from './lab.mjs';
import { mountFactoryCompare } from './compare.mjs';
import { mountFactoryShift } from './factory.mjs';

export function mount(root){
  if(!root||root.dataset.mounted!==undefined)return;
  root.dataset.mounted='';
  const pages={intro:take(root,'intro'),lab:take(root,'lab'),lesson:take(root,'comparison'),game:take(root,'workload')};
  const nav=[...root.querySelectorAll('[data-mode]')];
  const example=take(root,'example');
  const demo=planQuery({size:'small',query:basic},{device:'cpu'});
  const compare=mountFactoryCompare(pages.lesson);
  const shift=mountFactoryShift(pages.game);
  const controllers={lesson:compare,game:shift};
  let page,exampleShown=false;

  function show(name,{focus=true}={}){
    if(name===page)return;
    controllers[page]?.leave?.();
    page=name;
    take(root,'chapter').textContent={intro:'01 / 04 · Store',lab:'02 / 04 · West orders',lesson:'03 / 04 · Compare',game:'04 / 04 · Factory'}[name];
    for(const [key,node] of Object.entries(pages))node.hidden=key!==page;
    take(root,'store').hidden=page!=='intro';
    take(root,'exhibit-purpose').hidden=page!=='intro';
    nav.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===page)));
    controllers[page]?.enter?.();
    if(focus){
      const heading=pages[page].querySelector('h2');
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:name==='lesson'&&matchMedia('(max-width: 570px)').matches?'start':'nearest'});
    }
  }
  for(const button of nav){button.disabled=false;button.onclick=()=>show(button.dataset.mode);}
  for(const card of root.querySelectorAll('[data-entity]')){
    card.disabled=false;
    card.onclick=()=>drawStore(root,card.dataset.entity,'explore');
  }
  drawStore(root,null,'explore');
  take(root,'example-source').replaceChildren(...demo.source.map(row=>{
    const tile=make('span','qz-tile','$'+row.total);tile.dataset.orderId=row.id;return tile;
  }));
  example.disabled=false;
  example.onclick=()=>{
    if(exampleShown){show('lab');return;}
    drawStore(root,'orders','query');
    const ids=new Set(demo.ids);
    for(const tile of take(root,'example-source').children)tile.toggleAttribute('data-match',ids.has(Number(tile.dataset.orderId)));
    take(root,'pass-copies').replaceChildren(...demo.source.filter(row=>ids.has(row.id)).map(row=>make('span','qz-tile','$'+row.total)));
    take(root,'example-output').hidden=false;
    take(root,'example-answer').textContent=demo.total+' orders match.';
    exampleShown=true;
    example.textContent='Next: West orders →';
  };
  mountWestOrders(pages.lab,{solved:()=>{},compare:()=>show('lesson')});
  show('intro',{focus:false});
}
if(typeof document!=='undefined')mount(document.querySelector('[data-query-lab]'));
