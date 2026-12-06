(() => {
 const sheet = document.querySelector('.turn-paper');
 const surface = document.querySelector('.page-surface');
 const root = document.documentElement;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const base = sheet?.dataset.base;
 const revision = sheet?.dataset.revision;
 if (!sheet || !surface || !base) return;
 const pendingKey = 'portfolio-turn-destination';
 const lastKey = 'portfolio-turn-last';
 const countKey = 'portfolio-turn-count';
 const stateKey = 'portfolioTurnIndex';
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

 let timer, raf, unlock, busy=false, grain;
 function stop() {
  cancelAnimationFrame(raf);
  clearTimeout(timer);
  clearTimeout(unlock);
  root.classList.remove('turn-paper-wait','turning-page');
  surface.style.removeProperty('--turn-cut-left');
  surface.style.removeProperty('--turn-cut-right');
  root.style.removeProperty('--turn-background-cut');
  root.style.removeProperty('--turn-background-side');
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
 // The homepage tear animates for one second: 18 frames at 18 fps.
 const introPace = 1000;
 function turn(navigationDirection,phase,done=stop,onePass=false) {
  // Mirror the restored slider without changing the stored history direction.
  const direction=navigationDirection==='right'?'left':'right';
  if (reduced.matches || !CSS.supports('clip-path','polygon(0 0,100% 0,0 100%)') ||
      !CSS.supports('clip-path','inset(0 10px 0 0)')) { done(); return; }
  const ms=onePass?introPace:phase==='exit'?introPace*.25:introPace*.75;
  const cover=phase==='exit';
  const position=cover?'100%':'0%';
  const edge=[];
  // The leading edge covers the departing page; the trailing edge reveals the next.
  // Percent-height vertices run along the entire sheet, including its overscan.
  for(let i=0;i<=360;i++){
   const y=i/360;
   const rough=5.7*Math.sin(i*.123)+3.6*Math.sin(i*.306+1.7)+1.15*Math.sin(i*1.41);
   const fiber=(random(i+175)-.5)*3.2+(random(i+909)>.8?1.5:0);
   const x=(cover?-28:28)+rough+fiber;
   edge.push(`calc(${position} ${x<0?'-':'+'} ${Math.abs(x).toFixed(2)}px) ${(y*100).toFixed(3)}%`);
  }
  const far=cover?'0':'100%';
  sheet.style.clipPath=`polygon(${edge.join(',')},${far} 100%,${far} 0)`;
  const pigment=tex();
  if(pigment){root.style.setProperty('--turn-grain',`url(${pigment})`);}
  const pad=34;
  if(!root.clientWidth){done();return;}
  sheet.dataset.direction=direction;
  sheet.dataset.phase=phase;
  const hiddenSide=(direction==='left')!==cover?'left':'right';
  root.style.setProperty('--turn-background-side',hiddenSide==='left'?'to right':'to left');
  let start;
  function paint(t){
   const w=root.clientWidth;
   const p=cover?t*(.82+.18*t):1-Math.pow(1-t,1.48);
   const edge=-pad+(w+2*pad)*p;
   const x=edge-(cover?w+36:28);
   sheet.style.transform=`scaleX(${direction==='left'?-1:1}) translateX(${x}px)`;
   // Reveal only the page past the paper edge, independently of the sheet's
   // height. Leave a small overlap to account for the rough paper fibers.
   const cut=Math.max(0,Math.min(w,(cover?edge:w-edge)+12));
   surface.style.setProperty(`--turn-cut-${hiddenSide}`,`${cut}px`);
   root.style.setProperty('--turn-background-cut',`${cut/w*100}%`);
  }
  let completed=false;
  const finish=()=>{
   if(completed)return;
   completed=true;clearTimeout(timer);cancelAnimationFrame(raf);
   if(phase==='exit')paint(1);
   done();
  };
  paint(0);
  root.classList.add('turning-page');
  root.classList.remove('turn-paper-wait');
  timer=setTimeout(finish,ms+94);
  function frame(now){
   if(start===undefined) start=now;
   const elapsed=Math.min(1,(now-start)/ms);
   if(elapsed===1){finish();return}
   paint(elapsed);raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);
 }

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
   try { history.replaceState({...history.state,[stateKey]:index},''); } catch { /* history unavailable */ }
  }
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
  // A freshly opened document must not navigate to an older cached slider.
  // Only version real internal documents; canonical links stay clean in HTML.
  if(revision)url.searchParams.set('paper',revision);
  if(busy){e.preventDefault();return}
  if(root.classList.contains('desk-intro'))return;
  const direction=directionFor(location.pathname,url.pathname);
  if(!put(pendingKey,{href:url.href,direction,time:Date.now()}))return;
  e.preventDefault();
  stop();
  busy=true;
  turn(direction,'exit',()=>{
   // Bridge the last exit frame to the destination's pre-paint paper. A slow
   // document request must not briefly reveal the page we are leaving.
   if(root.classList.contains('turning-page'))root.classList.add('turn-paper-wait');
   unlock=setTimeout(stop,12000); // Let a cancelled navigation recover.
   try{location.assign(url.href)}catch{stop()}
  });
 });
})();
