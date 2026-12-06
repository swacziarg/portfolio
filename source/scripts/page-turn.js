(() => {
 const sheet = document.querySelector('.turn-paper');
 const root = document.documentElement;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const base = sheet?.dataset.base;
 const revision = sheet?.dataset.revision;
 if (!sheet || !base) return;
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

 let g, timer, raf, unlock, busy=false, grain;
 function stop() {
  cancelAnimationFrame(raf);
  clearTimeout(timer);
  clearTimeout(unlock);
  root.classList.remove('turn-paper-wait','turning-page');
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
  grain=tile;
  return tile;
 };
 // The homepage tear animates for one second: 18 frames at 18 fps.
 const introPace = 1000;
 function turn(navigationDirection,phase,done=stop,onePass=false) {
  // Mirror the restored slider without changing the stored history direction.
  const direction=navigationDirection==='right'?'left':'right';
  if (reduced.matches) { done(); return; }
  try { g = sheet.getContext('2d'); } catch { /* no canvas */ }
  if (!g) { root.classList.remove('turn-paper-wait'); done(); return; }
  const ms=onePass?introPace:phase==='exit'?introPace*.25:introPace*.75;
  let start;
  root.classList.add('turning-page');
  sheet.dataset.direction=direction;
  sheet.dataset.phase=phase;
  const w=sheet.clientWidth,h=sheet.clientHeight;
  if(!w||!h){root.classList.remove('turn-paper-wait');done();return}
  const dpr=Math.min(1.55,devicePixelRatio||1);
  sheet.width=Math.round(w*dpr);sheet.height=Math.round(h*dpr);
  const pattern=tex()?g.createPattern(tex(),'repeat'):null;
  const points=[];
  const pad=27;
  for(let y=-15,i=0;y<=h+15;y+=2.4,i++){
   const shape=5.7*Math.sin(y*.041)+3.6*Math.sin(y*.102+1.7)+1.15*Math.sin(y*.47);
   const strand=random(i+909)>.70?1.3+random(i+13)*3.4:0;
   points.push({y,x:shape+(random(i+175)-.5)*3.2,strand});
  }
  // In both phases the ragged edge moves in the requested direction.
  // The leading edge covers the departing page; the trailing edge reveals the next.
  function paint(t){
   g.setTransform(dpr,0,0,dpr,0,0);
   g.clearRect(0,0,w,h);
   const p=phase==='exit'?t*(.82+.18*t):1-Math.pow(1-t,1.48);
   const edge=-pad+(w+2*pad)*p;
   if(direction==='left'){g.translate(w,0);g.scale(-1,1)}
   const away=phase==='exit'?-45:w+45, side=phase==='exit'?-1:1;
   const face=new Path2D();
   const outline=new Path2D();
   for(let i=0;i<points.length;i++){
    const v=points[i], x=edge+v.x;
    if(i===0){ face.moveTo(x,v.y); outline.moveTo(x,v.y); }
    else { face.lineTo(x,v.y); outline.lineTo(x,v.y); }
   }
   face.lineTo(away,h+14);face.lineTo(away,-15);face.closePath();
   const color=g.createLinearGradient(edge-8,0,edge+side*100,0);
   color.addColorStop(0,'#e6cfad');color.addColorStop(.28,'#ecdbbd');color.addColorStop(1,'#ecdcc1');
   g.save();
   g.shadowColor='rgba(63,39,18,.27)';
   g.shadowBlur=10*dpr;
   g.shadowOffsetX=-side*3*dpr;
   g.fillStyle=color;g.fill(face);
   g.restore();
   if(pattern){g.save();g.clip(face);g.fillStyle=pattern;g.fillRect(0,0,w,h);g.restore()}
   g.strokeStyle='#f8ebcf';g.lineWidth=1.65;g.stroke(outline);
   g.strokeStyle='rgba(255,243,217,.89)';g.lineWidth=.73;g.beginPath();
   for(const v of points){
    if(!v.strand)continue;
    const x=edge+v.x;
    g.moveTo(x+side*.8,v.y);
    g.quadraticCurveTo(x-side*v.strand*.58,v.y-.6,x-side*v.strand,v.y+1.6);
   }
   g.stroke();
  }
  let completed=false;
  const finish=()=>{
   if(completed)return;
   completed=true;clearTimeout(timer);cancelAnimationFrame(raf);
   if(phase==='exit')paint(1);
   done();
  };
  paint(0);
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
