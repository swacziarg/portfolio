(() => {
 const sheet = document.querySelector('.turn-paper');
 let surface = document.querySelector('.page-surface');
 const root = document.documentElement;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const base = sheet?.dataset.base;
 const revision = sheet?.dataset.revision;
 if (!sheet || !surface || !base) return;
 const pendingKey = 'portfolio-turn-destination';
 const lastKey = 'portfolio-turn-last';
 const countKey = 'portfolio-turn-count';
 const stateKey = 'portfolioTurnIndex';
 const chainKey = 'portfolioTurnDocument';
 const chain = Math.random().toString(36).slice(2);
 const get = key => {
  try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
 };
 const put = (key,value) => {
  try { sessionStorage.setItem(key,JSON.stringify(value)); return true; } catch { return false; }
 };
 const clear = key => { try { sessionStorage.removeItem(key); } catch { /* storage unavailable */ } };
 const internal = url => url.origin === location.origin && url.pathname.startsWith(base)
  && !/\.(?:pdf|zip|svg|jpg|webp|png|xml|txt)$/i.test(url.pathname);
 const depth = pathname => pathname.slice(base.length).split('/').filter(Boolean).length;
 const directionFor = (from,to) => depth(to) < depth(from) ? 'left' : 'right';

 let timer, raf, paintTimer, unlock, busy=false, grain, generation=0;
 function stop() {
  generation++;
  cancelAnimationFrame(raf);
  clearTimeout(paintTimer);
  clearTimeout(timer);
  clearTimeout(unlock);
  root.classList.remove('turn-paper-wait','turning-page');
  surface.style.removeProperty('--turn-cut-left');
  surface.style.removeProperty('--turn-cut-right');
  root.style.removeProperty('--turn-background-cut');
  root.style.removeProperty('--turn-background-side');
  root.style.removeProperty('--turn-strip');
  root.style.removeProperty('--turn-strip-left');
  busy=false;
 }
 const random = (n) => {
  const v=Math.sin(n * 97.17 + 61.3) * 43758.5453;
  return v-Math.floor(v);
 };
 const tex = () => {
  if (grain) return grain;
  const tile=document.createElement('canvas');
  tile.width=tile.height=152;
  const ctx=tile.getContext('2d');
  if (!ctx) return null;
  const data=ctx.createImageData(152,152);
  for(let i=0;i<data.data.length;i+=4){
   const v=random(i), tint=v>.48?255:83;
   data.data[i]=data.data[i+1]=data.data[i+2]=tint;
   data.data[i+3]=(4+v*19)|0;
  }
  ctx.putImageData(data,0,0);
  grain=tile.toDataURL();
  return grain;
 };
 // One repeating, shaded paper edge. It is a background on the document root,
 // so its gradient and torn silhouette cannot end at a separate layer's bottom.
 const stripWidth=96, repeatHeight=274, edgeCache=new Map();
 function paperStrip(hiddenSide,pageColor){
  const key=hiddenSide+pageColor;
  if(edgeCache.has(key))return edgeCache.get(key);
  const points=[];
  for(let y=0;y<=repeatHeight;y+=2){
   const w=2*Math.PI*y/repeatHeight;
   const torn=5.5*Math.sin(3*w)+2.8*Math.sin(7*w)+1.05*Math.sin(29*w)+.86*Math.sin(53*w);
   points.push([stripWidth/2+torn,y]);
  }
  const ridge=points.map(([x,y],i)=>`${i?'L':'M'}${x.toFixed(2)},${y}`).join(' ');
  const face=ridge+` H0 V0Z`;
  const clear=ridge+` H${stripWidth} V0Z`;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${stripWidth}" height="${repeatHeight}" viewBox="0 0 ${stripWidth} ${repeatHeight}">
   <defs>
    <linearGradient id="shade" gradientUnits="userSpaceOnUse" x1="2" x2="56"><stop stop-color="#ab7835" stop-opacity="0"/><stop offset=".65" stop-color="#b48243" stop-opacity=".26"/><stop offset="1" stop-color="#9b6b32" stop-opacity=".40"/></linearGradient>
    <linearGradient id="shadow" gradientUnits="userSpaceOnUse" x1="42" x2="68"><stop stop-color="#634021" stop-opacity=".19"/><stop offset="1" stop-color="#634021" stop-opacity="0"/></linearGradient>
   </defs>
   <g${hiddenSide==='right'?' transform="translate(96 0) scale(-1 1)"':''}>
    <path d="${clear}" fill="${pageColor}"/><path d="${clear}" fill="url(#shadow)"/>
    <path d="${face}" fill="url(#shade)"/><path d="${ridge}" fill="none" stroke="#f8eacb" stroke-opacity=".88" stroke-width="1.55"/>
   </g></svg>`;
  const url=`url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  edgeCache.set(key,url);
  return url;
 }
 // The homepage tear animates for one second: 18 frames at 18 fps.
 const introPace = 1000;
 function turn(navigationDirection,phase,done=stop,onePass=false,toTrace=false) {
  // Mirror the restored slider without changing the stored history direction.
  const direction=navigationDirection==='right'?'left':'right';
  if(reduced.matches||!CSS.supports('clip-path','inset(0 10px 0 0)')){done();return;}
  const ms=onePass?introPace:phase==='exit'?introPace*.43:introPace*.57;
  const cover=phase==='exit';
  const hiddenSide=(direction==='left')!==cover?'left':'right';
  const pigment=tex();
  if(pigment)root.style.setProperty('--turn-grain',`url(${pigment})`);
  const pad=stripWidth/2+8;
  if(!root.clientWidth){done();return;}
  sheet.dataset.direction=direction;
  sheet.dataset.phase=phase;
  const bg=getComputedStyle(root).getPropertyValue('--bg').trim();
  root.style.setProperty('--turn-strip',paperStrip(hiddenSide,bg));
  root.style.setProperty('--turn-background-side',hiddenSide==='left'?'to right':'to left');
  let start;
  // The leading edge covers the departing page; the trailing edge reveals the next.
  function paint(t){
   const w=root.clientWidth;
   const p=cover?t*(1.18-.18*t):1-Math.pow(1-t,1.48);
   // Start just outside the first torn fibers, not a full strip-width offscreen.
   // Retain the larger far-edge margin so the final frame stays fully covered.
   const edge=-12+(w+pad+12)*p;
   const x=direction==='left'?w-edge:edge;
   const hidden=hiddenSide==='left'?x:w-x;
   const cut=Math.max(0,Math.min(w,hidden+11));
   // The strip paints the ragged boundary. Behind it, a root gradient continues
   // both colors vertically at every scroll position and viewport height.
   root.style.setProperty('--turn-strip-left',`${x-stripWidth/2}px`);
   root.style.setProperty('--turn-background-cut',`${cut/w*100}%`);
   surface.style.setProperty(`--turn-cut-${hiddenSide}`,`${cut}px`);
  }
  let completed=false;
  const finish=()=>{
   if(completed)return;
   completed=true;clearTimeout(timer);clearTimeout(paintTimer);cancelAnimationFrame(raf);
   if(phase==='exit')paint(1);
   done();
  };
  paint(0);
  root.classList.add('turning-page');
  root.classList.remove('turn-paper-wait');
  // WebKit can pause animation-frame callbacks during a document handoff.
  // Keep the Trace reveal clock independent of that initial pause.
  const traceHandoff=toTrace||surface.classList.contains('trace-surface')||(!cover&&document.referrer.startsWith(location.origin+base+'trace/'));
  timer=setTimeout(finish,ms+160);
  const queueFrame=()=> {
   if(traceHandoff)paintTimer=setTimeout(()=>frame(performance.now()),16);
   else raf=requestAnimationFrame(frame);
  };
  function frame(now){
   if(start===undefined) start=now;
   const elapsed=Math.min(1,(now-start)/ms);
   if(elapsed===1){finish();return}
   paint(elapsed);queueFrame();
  }
  queueFrame();
 }

 // Keep the paper and the DOM in the same viewport for the desk's main links.
 // Those routes remain ordinary HTML documents for reloads and direct visits.
 const portfolioRoutes=new Set(['','about/','projects/shotz/']);
 const localPage=url=>internal(url)&&!url.hash&&portfolioRoutes.has(url.pathname.slice(base.length));
 const trackedHead='link[rel="canonical"],meta[name="description"],meta[property^="og:"],meta[name^="twitter:"],script[type="application/ld+json"]';
 const pages=new Map();
 const scrolls=new Map();
 let activePath=location.pathname, activeIndex;
 const capture=(doc,node)=>({
  surface:node,title:doc.title,meta:[...doc.head.querySelectorAll(trackedHead)].map(el=>el.cloneNode(true)),
  styles:[...doc.head.querySelectorAll('link[rel="stylesheet"]')].map(el=>el.href),
  initializers:[...doc.querySelectorAll('script[data-turn-init]')].map(el=>el.textContent),
 });
 const initial=capture(document,surface);
 initial.initializers=[];
 pages.set(activePath,initial);
 async function prepare(url){
  if(pages.has(url.pathname))return pages.get(url.pathname);
  try{
   const request=new URL(url);
   if(revision)request.searchParams.set('paper',revision);
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),4000);
   let response,markup;
   try{
    response=await fetch(request,{signal:controller.signal});
    if(!response.ok||new URL(response.url).origin!==location.origin)return null;
    markup=await response.text();
   }finally{clearTimeout(timeout);}
   const doc=new DOMParser().parseFromString(markup,'text/html');
   const marker=doc.querySelector('.turn-paper');
   const node=doc.querySelector('.page-surface');
   if(!node||marker?.dataset.revision!==revision||marker.dataset.base!==base)return null;
   // Parse relative stylesheet paths against this response, not the outgoing route.
   const page=capture(doc,node);
   page.styles=[...doc.head.querySelectorAll('link[rel="stylesheet"]')]
    .map(el=>new URL(el.getAttribute('href'),response.url).href);
   return page;
  }catch{return null;}
 }
 async function ensureStyles(page){
  const existing=new Set([...document.head.querySelectorAll('link[rel="stylesheet"]')].map(el=>el.href));
  const missing=page.styles.filter(href=>!existing.has(href));
  return (await Promise.all(missing.map(href=>new Promise(resolve=>{
   const link=document.createElement('link');
   const timeout=setTimeout(()=>{link.remove();resolve(false);},2400);
   link.rel='stylesheet';link.href=href;
   link.onload=()=>{clearTimeout(timeout);resolve(true);};
   link.onerror=()=>{clearTimeout(timeout);link.remove();resolve(false);};
   document.head.append(link);
  })))).every(Boolean);
 }
 function install(page,url,index,y){
  surface.style.removeProperty('--turn-cut-left');
  surface.style.removeProperty('--turn-cut-right');
  surface.replaceWith(page.surface);
  surface=page.surface;
  document.title=page.title;
  for(const tag of document.head.querySelectorAll(trackedHead))tag.remove();
  for(const tag of page.meta)document.head.append(tag.cloneNode(true));
  for(const source of page.initializers){
   const script=document.createElement('script');
   script.textContent=source;
   document.body.append(script);script.remove();
  }
  page.initializers=[];
  pages.set(url.pathname,page);
  activePath=url.pathname;activeIndex=index;
  put(lastKey,{index,path:activePath});
  window.scrollTo({top:y,left:0,behavior:'instant'});
 }
 function nativeTurn(url,direction){
  const target=new URL(url);
  if(revision)target.searchParams.set('paper',revision);
  put(pendingKey,{href:target.href,direction,time:Date.now()});
  unlock=setTimeout(stop,12000);
  try{location.assign(target.href);}catch{stop();}
 }
 function turnInPlace(url,direction,nextIndex=null){
  stop();busy=true;
  const token=generation;
  const fromIndex=activeIndex;
  scrolls.set(fromIndex,scrollY);
  const ready=prepare(url).then(async page=>page&&await ensureStyles(page)?page:null);
  const swap=async()=>{
   root.classList.add('turn-paper-wait');
   const page=await ready;
   if(token!==generation)return;
   if(!page){
    if(nextIndex===null)nativeTurn(url,direction);
    else location.reload();
    return;
   }
   let index=nextIndex;
   if(index===null){
    index=Math.max(get(countKey)||0,Number(fromIndex)||0)+1;
    put(countKey,index);
    try{
     history.pushState({[stateKey]:index,[chainKey]:chain},'',url.href);
     history.scrollRestoration='manual';
    }catch{nativeTurn(url,direction);return;}
   }
   install(page,url,index,nextIndex===null?0:scrolls.get(index)||0);
   // Keep one fully covered frame between pages, even on a very fast cache hit.
   requestAnimationFrame(()=>{
    if(token!==generation)return;
    turn(direction,'enter',()=>{
     stop();
     const main=surface.querySelector('main');
     if(main){
      main.tabIndex=-1;
      // Restored history entries and synthesized clicks also move focus here.
      main.dataset.turnFocus='';
      main.addEventListener('blur',()=>{delete main.dataset.turnFocus;},{once:true});
      main.focus({preventScroll:true});
     }
    });
   });
  };
  turn(direction,'exit',swap);
 }
 addEventListener('popstate',event=>{
  const index=event.state?.[stateKey];
  const url=new URL(location.href);
  if(event.state?.[chainKey]!==chain||!Number.isInteger(index)||activePath===url.pathname)return;
  if(!localPage(url)){location.reload();return;}
  const direction=index>activeIndex?'right':'left';
  if(reduced.matches){
   const page=pages.get(url.pathname);
   if(page)install(page,url,index,scrolls.get(index)||0);
   else location.reload();
   return;
  }
  turnInPlace(url,direction,index);
 });
 function enter(restored=false) {
  stop();
  const nav=performance.getEntriesByType('navigation')[0];
  const last=get(lastKey);
  const here=new URL(location.href);
  let index=history.state?.[stateKey];
  const historyTrip=restored||nav?.type==='back_forward';
  if (!Number.isInteger(index)) {
   index=Math.max(get(countKey)||0,last?.index||0)+1;
   put(countKey,index);
  }
  try { history.replaceState({...history.state,[stateKey]:index,[chainKey]:chain},''); } catch { /* history unavailable */ }
  if(restored&&here.pathname!==activePath&&pages.has(here.pathname)){
   install(pages.get(here.pathname),here,index,scrolls.get(index)||0);
  }
  activeIndex=index;
  activePath=here.pathname;
  put(lastKey,{index,path:here.pathname});
  if(reduced.matches||root.classList.contains('desk-intro')||nav?.type==='reload'&&!restored)return;
  const pending=get(pendingKey);
  let direction;
  if(pending?.href===here.href && Date.now()-pending.time<15000){
   direction=pending.direction==='left'?'left':'right';
   clear(pendingKey);
  } else if(historyTrip) {
   // Each real history entry keeps its sequence through the browser's back cache.
   direction=last?.index!==undefined && index>last.index?'right':'left';
  } else {
   try{
    const from=new URL(document.referrer);
    if(internal(from)&&from.pathname!==here.pathname)direction=directionFor(from.pathname,here.pathname);
   }catch{/* no referrer */}
  }
  if(direction)turn(direction,'enter',stop,historyTrip);
 }
 addEventListener('pagehide',()=>{
  // WebKit and Chromium can snapshot the outgoing document during this event.
  // Freeze its final opaque frame; clearing it here can expose the old page.
  if(busy&&root.classList.contains('turn-paper-wait')){
   cancelAnimationFrame(raf);
   clearTimeout(paintTimer);
   clearTimeout(timer);
   clearTimeout(unlock);
  } else stop();
 });
 addEventListener('pageshow',e=>{if(e.persisted)enter(true)});
 enter();
 document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||reduced.matches)return;
  const a=e.target instanceof Element?e.target.closest('a[href]'):null;
  if(!a||a.hasAttribute('download')||a.target&&a.target!=='_self')return;
  const url=new URL(a.href);
  if(!internal(url)||url.pathname===location.pathname)return;
  if(busy){e.preventDefault();return;}
  if(root.classList.contains('desk-intro'))return;
  const direction=directionFor(location.pathname,url.pathname);
  e.preventDefault();
  if(localPage(new URL(location.href))&&localPage(url)){
   turnInPlace(url,direction);
   return;
  }
  stop();
  busy=true;
  turn(direction,'exit',()=>{
   if(root.classList.contains('turning-page'))root.classList.add('turn-paper-wait');
   nativeTurn(url,direction);
  },false,url.pathname===base+'trace/');
 });
})();
