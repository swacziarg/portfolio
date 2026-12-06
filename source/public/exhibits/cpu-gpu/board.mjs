import { fmt, machine, routesFor } from './model.mjs';
import { relationships, schema } from './store.mjs';

export const take=(root,key)=>root.querySelector('[data-'+key+']');
const say=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
const el=(tag,cls,value)=>{
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(value!=null)node.textContent=value;
  return node;
};

export function makeStoreView(root){
  const cards=[...root.querySelectorAll('[data-entity]')],edges=[...root.querySelectorAll('[data-edge]')],info=take(root,'entity-info');
  return (id,mode)=>{
    const links=relationships.filter(edge=>edge.from===id||edge.to===id);
    const used=mode==='join'?['orders','items','products']:['orders'];
    for(const card of cards){
      const key=card.dataset.entity,own=mode==='explore'?key===id:used.includes(key);
      card.setAttribute('aria-pressed',String(own));
      card.toggleAttribute('data-connected',mode==='explore'&&!own&&links.some(link=>[link.from,link.to].includes(key)));
      card.toggleAttribute('data-unused',mode!=='explore'&&!own);
    }
    for(const edge of edges)edge.toggleAttribute('data-connected',mode==='explore'?links.some(link=>link.id===edge.dataset.edge):mode==='join'&&edge.dataset.edge!=='customer-order');
    say(info,mode==='join'?'Orders link to products through order items.':mode==='query'?'This query uses only Orders.':id?schema[id].note:'1 = one row · N = many rows. Tap a group to trace its links.');
  };
}

const tile=value=>el('span','qm-tile',value);

export function makeBeltView(root){
  const source=take(root,'source'),accepted=take(root,'accepted'),reject=take(root,'rejected'),count=take(root,'count'),gate=take(root,'op');
  let originals=new Map(),drawn=0,last=-1;
  const flying=new Set();
  function cleanup(){for(const node of flying)node.remove();flying.clear();}
  function reset(rows,hardware){
    cleanup();drawn=0;last=-1;
    const grouped=rows.length>24;
    originals=new Map(rows.map(row=>[row.id,tile('$'+row.total)]));
    source.toggleAttribute('data-packed',grouped);
    source.replaceChildren(...(grouped?Array.from({length:Math.ceil(rows.length/10)},(_,i)=>tile(Math.min(10,rows.length-i*10)+' rows')):originals.values()));
    accepted.replaceChildren();count.textContent='0';reject.hidden=true;
    take(root,'source-label').textContent=hardware?'System memory':'Orders';
    take(root,'source-note').textContent=rows.length+' original orders stay here.';
    delete gate.dataset.processing;
  }
  function fly(row,ms){
    const rect=originals.get(row.id)?.getBoundingClientRect();
    if(!rect||!Element.prototype.animate)return;
    const via=gate.getBoundingClientRect(),to=accepted.getBoundingClientRect();
    const pos=box=>'translate('+(box.left+box.width/2-rect.left-rect.width/2)+'px,'+(box.top+box.height/2-rect.top-rect.height/2)+'px)';
    const sprite=tile(row.label);
    sprite.setAttribute('aria-hidden','true');sprite.classList.add('qm-fly');
    Object.assign(sprite.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px'});
    document.body.append(sprite);flying.add(sprite);
    sprite.animate([{transform:'translate(0,0)'},{transform:pos(via),offset:.56},{transform:row.matching?pos(to):pos(via)+' translateY(1.45rem)',opacity:.1}],{duration:ms,easing:'ease-in-out'}).finished.catch(()=>{}).finally(()=>{sprite.remove();flying.delete(sprite);});
  }
  function draw(state, oneByOne, motion){
    const filtering=['filter','sort'].includes(state.step?.kind);
    gate.toggleAttribute('data-processing',!!filtering);
    if(filtering&&oneByOne&&motion&&last!==state.step.start){last=state.step.start;fly(state.step.units[0],state.step.end-state.step.start);}
    if(state.done.length===drawn)return;
    for(const row of state.done.slice(drawn)){
      originals.get(row.id)?.setAttribute('data-read','');
      if(row.matching&&accepted.children.length<12)accepted.append(tile(row.label));
    }
    drawn=state.done.length;count.textContent=fmt(state.count);
    const stopped=state.done.length-state.count;
    reject.hidden=stopped===0;
    reject.textContent=fmt(stopped)+' ruled out here';
  }
  function rank(ids){
    accepted.replaceChildren(...ids.slice(0,12).map(id=>tile(originals.get(id)?.textContent??'')));
    reject.hidden=true;
  }
  return {reset,draw,cleanup,rank};
}

const stepLabel={prepare:'Prepare rows',evict:'Free space',reuse:'Use saved copy',copy:'Copy to GPU',launch:'Launch GPU',filter:'Check rows',sort:'Rank rows',merge:'Merge ranked batches',return:'Return result'};

export function makeHardwareView(root){
  const lanes=Object.fromEntries([...root.querySelectorAll('[data-lane]')].map(lane=>[lane.dataset.lane,lane]));
  const rack=Object.fromEntries(Object.entries(lanes).map(([id,node])=>[id,[...take(node,'workers').children]]));
  const slots=[...take(root,'memory').children],copy=take(root,'copy'),bar=take(root,'copy-bar');
  const steps=take(root,'steps');
  let lastPlan=null;
  return (device,state,cache,plan,finished=false)=>{
    const step=state?.step;
    if(plan!==lastPlan){
      lastPlan=plan;
      const sequence=[...new Set(plan?.steps.map(s=>s.kind)??[])];
      steps.replaceChildren(...sequence.map(kind=>{const node=el('li','',stepLabel[kind]);node.dataset.stepLabel=kind;return node;}));
    }
    for(const node of steps.children){
      node.toggleAttribute('data-now',node.dataset.stepLabel===step?.kind);
      if(node.dataset.stepLabel===step?.kind)node.setAttribute('aria-current','step');else node.removeAttribute('aria-current');
    }
    for(const key of ['cpu','gpu']){
      const own=device===key, work=own&&['filter','sort'].includes(step?.kind)?Math.min(rack[key].length,step.units.length):0;
      lanes[key].toggleAttribute('data-active',own);
      const assigned=take(lanes[key],'assigned');
      assigned.hidden=!own;
      if(own)say(assigned,plan?.steps.some(step=>step.kind==='sort')?'Sort placed here':'Query placed here');
      rack[key].forEach((slot,i)=>slot.toggleAttribute('data-working',i<work));
      let label='Ready';
      if(own&&finished)label='Finished';
      else if(own&&step)label=step.kind==='copy'?'Waiting for batch '+step.index+' of '+step.batches:
        step.kind==='launch'?'Launching GPU work':step.kind==='return'?'Returning the result':step.kind==='merge'?'CPU is merging sorted batches':
        step.kind==='reuse'?'Using rows already here':step.kind==='evict'?'Clearing an old copy':
        step.kind==='prepare'?'CPU is preparing input':work?(step.label??'Filter')+' · '+work+' at once':'Ready';
      say(take(lanes[key],'lane-state'),label);
    }
    const copying=device==='gpu'&&step?.kind==='copy';
    lanes.gpu.toggleAttribute('data-copying',!!copying);
    bar.style.setProperty('--progress',copying?state.progress:0);
    const cells=finished?(cache?.cells??0):state?.memory??(cache?.cells??0);
    slots.forEach((slot,i)=>slot.style.setProperty('--fill',Math.max(0,Math.min(1,(cells-i*4)/4))));
    say(take(root,'occupancy'),cells+' / '+machine.cellCapacity+' cells');
    say(copy,copying?'Copying '+step.rows+' rows · batch '+step.index+' of '+step.batches:cache?cache.label+' kept here':'System memory → GPU memory');
    take(root,'evict').hidden=!cache||Boolean(step);
  };
}

export function queueRows(root,jobs,settings,move){
  root.replaceChildren(...jobs.map((job,index)=>{
    const node=el('li','qm-job');
    const title=el('strong','',job.name);
    const select=el('select','');
    select.setAttribute('aria-label','Route for '+job.name);
    const options=routesFor(job);
    for(const [i,route] of options.entries()){const option=el('option','',route.label);option.value=String(i);select.append(option);}
    select.value=String(settings[job.id]??0);
    select.onchange=()=>{settings[job.id]=Number(select.value);};
    const up=el('button','','↑');up.type='button';up.setAttribute('aria-label','Move '+job.name+' earlier');up.disabled=index===0;
    up.onclick=()=>move(index);
    const state=el('small','qm-job-state','Queued');state.dataset.jobState=job.id;
    node.dataset.job=job.id;
    node.append(title,select,up,state);
    return node;
  }));
}
