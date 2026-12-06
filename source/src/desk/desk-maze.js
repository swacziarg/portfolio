(() => {
 const link=document.querySelector('.desk-maze');
 const runner=document.querySelector('.desk-maze-preview');
 if(!link||!runner)return;
 const scene=link.closest('.desk-scene');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const resting=runner.getAttribute('transform');
 const graph=new Map();
 function add(from,edge){
  if(!graph.has(from))graph.set(from,[]);
  graph.get(from).push(edge);
 }
 try{
  for(const path of runner.ownerSVGElement.querySelectorAll('[data-maze-from]')){
   const {mazeFrom:from,mazeTo:to}=path.dataset;
   const length=path.getTotalLength();
   if(!length)continue;
   add(from,{to,path,length,reverse:false});
   add(to,{to:from,path,length,reverse:true});
  }
 }catch{return}
 if(!graph.has('0'))return;

 let pointer=false,keyboard=false,frame=0,last=0,node='0',prior='',leg,travel=0;
 let speed=176,targetSpeed=176;
 const allowed=()=>!reduced.matches&&!document.hidden&&(pointer||keyboard)&&
  (!scene?.dataset.deskState||scene.dataset.deskState==='idle');
 function choose(){
  const all=graph.get(node);
  const forward=all.filter(edge=>edge.to!==prior);
  const options=forward.length?forward:all;
  leg=options[Math.floor(Math.random() * options.length)];
  travel=0;
  // Change pace by a small amount, then ease toward it between turns.
  targetSpeed=152+Math.random()*48;
 }
 function tick(now){
  frame=0;
  if(!allowed())return;
  if(!leg)choose();
  const dt=last?Math.min(.05,(now-last)/1000):0;
  last=now;
  speed+=(targetSpeed-speed)*(1-Math.exp(-dt*3.3));
  travel+=speed*dt;
  while(travel>=leg.length){
   const remaining=travel-leg.length;
   prior=node;
   node=leg.to;
   choose();
   travel=remaining;
  }
  const point=leg.path.getPointAtLength(leg.reverse?leg.length-travel:travel);
  runner.setAttribute('transform',`translate(${point.x.toFixed(2)} ${point.y.toFixed(2)})`);
  frame=requestAnimationFrame(tick);
 }
 function reset(){
  cancelAnimationFrame(frame);
  frame=last=travel=0;
  node='0';prior='';leg=undefined;speed=targetSpeed=176;
  runner.setAttribute('transform',resting);
 }
 function sync(){
  if(!allowed()){reset();return}
  if(!frame)frame=requestAnimationFrame(tick);
 }
 link.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'){pointer=true;sync()}});
 link.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'){pointer=false;sync()}});
 link.addEventListener('focus',()=>{keyboard=link.matches(':focus-visible');sync()});
 link.addEventListener('blur',()=>{keyboard=false;sync()});
 if(scene)new MutationObserver(()=>{
  if(scene.dataset.deskState==='idle'){
   pointer=matchMedia('(hover:hover)').matches&&link.matches(':hover');
   keyboard=link.matches(':focus-visible');
  }
  sync();
 }).observe(scene,{attributes:true,attributeFilter:['data-desk-state']});
 document.addEventListener('visibilitychange',sync);
 reduced.addEventListener('change',sync);
 addEventListener('pagehide',reset);
 addEventListener('pageshow',e=>{
  if(!e.persisted)return;
  pointer=matchMedia('(hover:hover)').matches&&link.matches(':hover');
  keyboard=link.matches(':focus-visible');
  sync();
 });
})();
