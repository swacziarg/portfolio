import { fmt, machine } from './model.mjs';
import { relationships, schema, query } from './store.mjs';

export const take = (root, key) => root.querySelector('[data-' + key + ']');

export function makeStoreView(root) {
  const cards = [...root.querySelectorAll('[data-entity]')];
  const edges = [...root.querySelectorAll('[data-edge]')];
  const info = take(root,'entity-info');
  return (id, mode) => {
    const links = relationships.filter(edge => edge.from===id || edge.to===id);
    for (const card of cards) {
      const own = card.dataset.entity===id;
      card.setAttribute('aria-pressed',String(own));
      card.toggleAttribute('data-connected', mode==='explore' && !own && links.some(link=>[link.from,link.to].includes(card.dataset.entity)));
      card.toggleAttribute('data-unused', mode==='query' && !own);
    }
    for (const edge of edges) edge.toggleAttribute('data-connected',mode==='explore' && links.some(link=>link.id===edge.dataset.edge));
    if (mode==='query') info.textContent = 'Only Orders is needed. The filter reads its total.';
    else if (id) info.textContent = schema[id].attributes + '. ' + schema[id].note;
    else info.textContent = 'Tap a group to see how it connects.';
  };
}

function tile(unit) {
  const el = document.createElement('span');
  el.className = 'qm-tile';
  el.textContent = unit.label;
  return el;
}

export function makeBeltView(root) {
  const source = take(root,'source');
  const accepted = take(root,'accepted');
  const rejected = take(root,'rejected');
  const count = take(root,'count');
  const gate = take(root,'op');
  let originals = new Map(), drawn = 0, frameStart = -1;
  const flying = new Set();

  function cleanup() {
    for (const flyer of flying) flyer.remove();
    flying.clear();
  }

  function reset(data, hardware) {
    cleanup();
    frameStart=-1; drawn=0;
    source.toggleAttribute('data-pages',data.size>data.units.length);
    accepted.toggleAttribute('data-pages',data.size>data.units.length);
    originals = new Map(data.units.map(unit=>[unit.id,tile(unit)]));
    source.replaceChildren(...originals.values());
    accepted.replaceChildren();
    count.textContent='0';
    rejected.hidden=true;
    take(root,'source-label').textContent=hardware?'Orders in system memory':'Orders';
    take(root,'source-note').textContent=data.size>data.units.length ? '24 pages · 10,000 orders each' : 'The original rows stay here.';
    delete gate.dataset.processing;
  }

  function fly(unit, duration) {
    const rect = originals.get(unit.id)?.getBoundingClientRect();
    if (!rect || !Element.prototype.animate) return;
    const via=gate.getBoundingClientRect(), to=accepted.getBoundingClientRect();
    const loc=(box)=>'translate('+(box.left+box.width/2-rect.left-rect.width/2)+'px,'+(box.top+box.height/2-rect.top-rect.height/2)+'px)';
    const end=unit.matching ? loc(to) : loc(via)+' translateY(1.45rem)';
    const clone=tile(unit);
    clone.setAttribute('aria-hidden','true');
    clone.classList.add('qm-fly');
    Object.assign(clone.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px'});
    document.body.append(clone);
    flying.add(clone);
    const anim=clone.animate([{transform:'translate(0,0)'},{transform:loc(via),offset:.56},{transform:end,opacity:.1}],{duration,easing:'ease-in-out'});
    anim.finished.catch(()=>{}).finally(()=>{ clone.remove(); flying.delete(clone); });
  }

  function draw(state, observe, motion) {
    const filtering=state.frame?.kind==='filter';
    gate.toggleAttribute('data-processing',!!filtering);
    if (filtering && observe && motion && frameStart!==state.frame.start) {
      frameStart=state.frame.start;
      fly(state.frame.units[0],state.frame.end-state.frame.start);
    }
    if (state.done.length===drawn) return;
    for (const unit of state.done.slice(drawn)) {
      originals.get(unit.id)?.setAttribute('data-read','');
      if (unit.matching) {
        const output=tile(unit);
        if (unit.rows>1) output.textContent='+'+fmt(unit.matching);
        accepted.append(output);
      }
    }
    drawn=state.done.length;
    count.textContent=fmt(state.count);
    const excluded=state.done.reduce((sum,unit)=>sum+unit.rows-unit.matching,0);
    rejected.hidden=excluded===0;
    rejected.textContent=fmt(excluded)+' filtered out';
  }
  return { reset, draw, cleanup };
}

export function makeHardwareView(root) {
  const lane = Object.fromEntries([...root.querySelectorAll('[data-lane]')].map(el=>[el.dataset.lane,el]));
  const readouts=Object.fromEntries(Object.entries(lane).map(([id,el])=>[id,take(el,'lane-state')]));
  const workers=Object.fromEntries(Object.entries(lane).map(([id,el])=>[id,[...take(el,'workers').children]]));
  const slots=[...take(root,'memory').children];
  const occupancy=take(root,'occupancy');
  const evict=take(root,'evict');
  const copy=take(root,'copy');
  const bar=take(root,'copy-bar');
  return (id,state,resident,units,ended=false) => {
    for(const key of ['cpu','gpu']) {
      const own=id===key;
      lane[key].toggleAttribute('data-active',own && Boolean(state?.frame));
      const active=own && state?.frame?.kind==='filter'?state.frame.units.length:0;
      workers[key].forEach((slot,i)=>slot.toggleAttribute('data-working',i<active));
      let label='Ready';
      if(own && ended) label='Finished';
      else if(own && state?.frame?.kind==='launch') label='Launching GPU work';
      else if(own && state?.frame?.kind==='return') label='Returning the answer';
      else if(own && state?.frame?.kind==='copy') label='Waiting for the copy';
      else if(active) label='Filtering '+active+' at once';
      if(readouts[key].textContent!==label) readouts[key].textContent=label;
    }
    const copying=id==='gpu' && state?.frame?.kind==='copy';
    lane.gpu.toggleAttribute('data-copying',copying);
    bar.style.setProperty('--progress', copying ? state.progress : resident || state?.uploaded ? 1 : 0);
    const filled=state?.uploaded ?? (resident?units:0);
    slots.forEach((slot,i)=>slot.toggleAttribute('data-used',i<filled));
    const caption=filled+' / '+machine.gpuSlots+' slots';
    if(occupancy.textContent!==caption) occupancy.textContent=caption;
    evict.hidden=!resident || Boolean(state?.frame);
    const status=copying?'Copying from system memory…':resident?'Copy ready. No new transfer.':'System memory → GPU memory';
    if(copy.textContent!==status) copy.textContent=status;
  };
}
