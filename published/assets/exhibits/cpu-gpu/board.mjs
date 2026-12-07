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

