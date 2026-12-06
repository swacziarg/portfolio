// The sprites are clipped from the original desk artwork. The upright image is never replaced.
(()=>{
 const scene=document.querySelector('.desk-scene');
 const button=scene?.querySelector('.desk-rattle');
 const canvas=scene?.querySelector('.desk-flip');
 const image=scene?.querySelector('picture img');
 const nav=scene?.querySelector('nav');
 const status=scene?.querySelector('.desk-flip-status');
 const g=canvas?.getContext('2d');
 if(!button||!g||!image||!nav||!status||typeof Path2D==='undefined')return;
 const W=800,H=533, WAIT=5000, FLIP=910, ASSEMBLE=2300;
 const scale=canvas.width/W;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let clicks=0, pieces, shards, active=false, frame, timer, shake, run=0, art;
 const clip=(n)=>Math.max(0,Math.min(1,n));
 const ease=(n)=>{n=clip(n);return n*n*(3-2*n);};
 const mix=(a,b,t)=>a+(b-a)*t;
 const shapes=[
  {key:'table',box:[19,373,761,135],path:'M22 416L20 397 34 377 48 373 751 373Q770 375 778 393L779 417 743 420 745 505 707 507 688 420 109 420 92 507 53 507 63 420Z',end:[401,412,-.085,.94,-.94]},
  {key:'phone',box:[113,154,128,226],path:'M114 252L115 185Q117 156 138 154L210 154Q238 155 239 183L240 343Q238 378 213 379L136 380Q113 379 115 351Z',end:[131,379,-1.03,.83,.83]},
  {key:'maze',box:[275,171,217,213],path:'M278 173 410 192 488 170 491 365 410 383 352 371 276 385Z',end:[360,414,.36,.82,.82]},
  {key:'folder',box:[515,178,213,202],path:'M516 250Q514 226 530 226L531 197 662 178Q667 178 669 206L706 207Q714 209 718 225 726 225 728 239L726 361Q725 379 712 379L527 380Q517 379 517 367Z',end:[633,368,.53,.80,.80]},
 ];
 const palettes=['#965a2c','#1b3876','#c75231','#ecaf2d'];
 function makeSprites(){
  art=Object.assign(document.createElement('canvas'),{width:W,height:H});
  const source=art.getContext('2d');
  source.drawImage(image,0,0,W,H);
  pieces=shapes.map(shape=>{
   const [x,y,w,h]=shape.box;
   const layer=Object.assign(document.createElement('canvas'),{width:w,height:h});
   const pen=layer.getContext('2d',{willReadFrequently:true});
   pen.save();pen.translate(-x,-y);pen.clip(new Path2D(shape.path));
   pen.drawImage(art,0,0);
   if(shape.key==='table'){
    // The top strip behind the three objects is covered in the original.
    for(const [left,right,bottom] of [[115,242,381],[275,493,386],[515,730,381]]){
     for(let col=left;col<right;col+=81){
      const width=Math.min(81,right-col);
      pen.drawImage(art,24,390,width,bottom-373,col,373,width,bottom-373);
     }
    }
   }
   pen.restore();
   return {...shape,layer,home:[x+w/2,y+h/2,0,1,1],w,h};
  });
  let seed=4167;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  shards=[];
  for(const [group,p] of pieces.entries()){
   const cols=group===0?8:group===1?2:3;
   const rows=group===0?2:3;
   const nodes=Array.from({length:cols*rows},(_,i)=>[
    (i%cols+.18+rand()*.64)*p.w/cols,
    (Math.floor(i/cols)+.2+rand()*.6)*p.h/rows,
   ]);
   for(const [id,point] of nodes.entries()){
    let poly=[[0,0],[p.w,0],[p.w,p.h],[0,p.h]];
    // Cut a Voronoi cell. Neighboring fragments share the exact same cut.
    for(const [j,n] of nodes.entries()){
     if(j===id)continue;
     const dx=n[0]-point[0],dy=n[1]-point[1];
     const bias=(n[0]*n[0]+n[1]*n[1]-point[0]*point[0]-point[1]*point[1])/2;
     const distance=v=>v[0]*dx+v[1]*dy-bias;
     const next=[];
     for(let k=0;k<poly.length;k++){
      const a=poly[k],b=poly[(k+1)%poly.length],da=distance(a),db=distance(b);
      if(da<=0)next.push(a);
      if((da<=0)!==(db<=0)){
       const t=da/(da-db);next.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);
      }
     }
     poly=next;
    }
    if(poly.length<3)continue;
    const left=Math.max(0,Math.floor(Math.min(...poly.map(v=>v[0]))));
    const top=Math.max(0,Math.floor(Math.min(...poly.map(v=>v[1]))));
    const right=Math.min(p.w,Math.ceil(Math.max(...poly.map(v=>v[0]))));
    const bottom=Math.min(p.h,Math.ceil(Math.max(...poly.map(v=>v[1]))));
    const w=right-left,h=bottom-top;
    if(w<2||h<2)continue;
    const cx=left+w/2,cy=top+h/2;
    const layer=Object.assign(document.createElement('canvas'),{width:w,height:h});
    const pen=layer.getContext('2d',{willReadFrequently:true});
    const outline=new Path2D();
    poly.forEach(([x,y],i)=>i?outline.lineTo(x-left,y-top):outline.moveTo(x-left,y-top));outline.closePath();
    pen.clip(outline);pen.drawImage(p.layer,-left,-top);
    const bytes=pen.getImageData(0,0,w,h).data;
    let area=0;
    for(let k=3;k<bytes.length;k+=4)if(bytes[k]>160)area++;
    if(area<85)continue;
    const ox=cx-p.w/2,oy=cy-p.h/2;
    const homeX=p.home[0]+ox,homeY=p.home[1]+oy;
    const endBase=childPose(p.end,ox,oy);
    const direction=oy/p.h;
    // Table splinters scatter mostly lengthwise; paper and glass tumble more.
    const scatteredX=Math.max(w*.26,Math.min(W-w*.26,endBase[0]+ox*(group===0?.085:.24)+(rand()-.5)*(group===0?32:58)));
    const scatteredY=Math.max(160,Math.min(H-h*.38,endBase[1]+direction*30+(rand()-.45)*(group===0?66:96)));
    const end=[scatteredX,scatteredY,endBase[2]+(rand()-.5)*(group===0?.9:2.0),endBase[3]*.88,endBase[4]*.88];
    const order=group===0?homeX/W*.30: .31+(group-1)*.054+cy/p.h*.10;
    shards.push({
     parent:p,w,h,layer,ox,oy,end,home:[homeX,homeY,0,1,1],
     start:.32+rand()*.16,arcX:(rand()-.5)*102,arcY:-26-rand()*100,
     delay:order+rand()*.055,color:palettes[group],angle:(rand()>.5?1:-1)*Math.PI*2,
    });
   }
  }
  scene.dataset.deskShards=String(shards.length);
 }
 function childPose(pose,x,y){
  const [cx,cy,angle,sx,sy]=pose;
  const dx=x*sx,dy=y*sy;
  return [cx+dx*Math.cos(angle)-dy*Math.sin(angle),cy+dx*Math.sin(angle)+dy*Math.cos(angle),angle,sx,sy];
 }
 function clear(){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);g.scale(scale,canvas.height/H);}
 function piece(p,pose,alpha=1){
  if(alpha<=0)return;
  g.save();g.globalAlpha=alpha;
  g.translate(pose[0],pose[1]);g.rotate(pose[2]);g.scale(pose[3],pose[4]);
  g.drawImage(p.layer,-p.w/2,-p.h/2);g.restore();
 }
 function still(){clear();for(const p of shards)piece(p,p.end);}
 function tumble(p,i,t){
  const z=ease(t);
  const [x,y,angle,sx,sy]=p.end;
  if(i===0){
   const bump=Math.sin(Math.PI*z),face=Math.cos(Math.PI*z);
   return [mix(p.home[0],x,z),mix(p.home[1],y,z)-bump*76,-.31*bump+angle*z,1-.12*bump-.06*z,Math.abs(face)<.013 ? .013 : face*mix(1,.94,z)];
  }
  const t1=clip((t-(i-1)*.04)/(.79-(i-1)*.04));
  const lift=Math.sin(Math.PI*t1)*(45+i*12);
  const q=ease(t1);
  return [mix(p.home[0],x,q),mix(p.home[1],y,q)-lift,mix(0,angle,q)+Math.sin(Math.PI*t1)*(.28*i-.52),mix(1,sx,q),mix(1,sy,q)];
 }
 function flip(t){
  clear();
  const poses=new Map(pieces.map((p,i)=>[p,tumble(p,i,t)]));
  if(t<.32){for(const p of pieces)piece(p,poses.get(p));return;}
  for(const p of shards){
   const attached=childPose(poses.get(p.parent),p.ox,p.oy);
   const q=ease((t-p.start)/(1-p.start));
   const flight=Math.sin(Math.PI*q);
   const pose=p.end.map((v,i)=>mix(attached[i],v,q));
   pose[0]+=p.arcX*.32*flight;
   pose[1]+=p.arcY*.52*flight;
   piece(p,pose);
  }
 }
 function rebuild(t){
  clear();
  const moving=[];
  // Pieces hook in along the wood first; the three objects close up on top.
  for(const p of shards){
   const phase=clip((t-p.delay)/.47);
   const q=ease(phase), swing=Math.sin(q*Math.PI);
   if(phase===0){piece(p,p.end);continue;}
   if(phase===1){piece(p,p.home);continue;}
   const leg=p.home.map((v,i)=>mix(p.end[i],v,q));
   leg[0]+=swing*p.arcX;
   leg[1]+=swing*p.arcY;
   leg[2]+=swing*p.angle*.37;
   moving.push({p,leg,phase});
  }
  for(const {p,leg,phase} of moving){
   // A short pigment trail follows the moving fragment, not a second reveal layer.
   g.save();g.fillStyle=p.color;
   for(let i=0;i<3;i++){
    const back=(i+1)*.035;
    const q=ease(clip(phase-back)),arc=Math.sin(q*Math.PI);
    const x=mix(p.end[0],p.home[0],q)+p.arcX*arc;
    const y=mix(p.end[1],p.home[1],q)+p.arcY*arc;
    g.globalAlpha=(1-i*.25)*Math.sin(Math.PI*phase)*.55;
    g.beginPath();g.ellipse(x,y,2.1-i*.35,1.3,leg[2],0,2*Math.PI);g.fill();
   }
   g.restore();
   piece(p,leg);
  }
  // The final frame is the unaltered artwork, matching the underlying desk.
  if(t===1){clear();g.drawImage(art,0,0);}
 }
 function set(mode){scene.dataset.deskState=mode;}
 function finish(){
  run+=1;clearTimeout(timer);cancelAnimationFrame(frame);
  active=false;clicks=0;scene.dataset.deskClicks='0';set('idle');canvas.hidden=true;nav.inert=false;
  button.removeAttribute('aria-disabled');status.textContent='Desk restored.';
 }
 function animate(duration,draw,done,token){
  let start=null;
  function tick(now){
   if(token!==run)return;
   if(start===null)start=now;
   const t=clip((now-start)/duration);
   draw(t);
   if(t<1)frame=requestAnimationFrame(tick);else done();
  }
  frame=requestAnimationFrame(tick);
 }
 function fallApart(token){
  if(token!==run)return;
  still();set('overturned');status.textContent='Desk overturned.';
  timer=setTimeout(()=>{
   if(token!==run)return;
   if(reduced.matches){finish();return;}
   set('assembling');status.textContent='Putting the desk back together.';
   animate(ASSEMBLE,rebuild,finish,token);
  },WAIT);
 }
 async function launch(){
  active=true;
  button.setAttribute('aria-disabled','true');
  const token=++run;
  try{
   if(!pieces){await image.decode();if(token!==run)return;makeSprites();}
   else if(token!==run)return;
  }catch{finish();return;}
  shake?.cancel();
  // Start with the exact illustration so the first frame cannot jump.
  clear();g.drawImage(art,0,0);canvas.hidden=false;nav.inert=true;
  if(reduced.matches)fallApart(token);
  else {set('flipping');animate(FLIP,flip,()=>fallApart(token),token);}
 }
 button.hidden=false;
 button.addEventListener('click',()=>{
  if(active)return;
  clicks+=1;scene.dataset.deskClicks=String(clicks);
  if(clicks===10){launch();return;}
  if(reduced.matches)return;
  shake?.cancel();
  const a=clicks%2?1:-1,k=.85+clicks*.085;
  shake=scene.animate([
   {transform:'translate(0) rotate(0deg)'},
   {transform:'translate('+(-2.7*a*k)+'px,1px) rotate('+(-.56*a*k)+'deg)',offset:.19},
   {transform:'translate('+(2.5*a*k)+'px,-1px) rotate('+(.54*a*k)+'deg)',offset:.39},
   {transform:'translate('+(-1.3*a*k)+'px,0) rotate('+(-.22*a*k)+'deg)',offset:.63},
   {transform:'translate(0) rotate(0deg)'}
  ],{duration:240,easing:'cubic-bezier(.2,.6,.38,1)'});
 });
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active)finish();});
 addEventListener('pagehide',()=>{if(active)finish();});
})();
