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
 const W=800,H=533, WAIT=5000, FLIP=790, ASSEMBLE=1720;
 const scale=canvas.width/W;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let clicks=0, pieces, flecks, active=false, frame, timer, shake, run=0, art;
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
  flecks=[];
  pieces.forEach((p,index)=>{
   const pixels=p.layer.getContext('2d').getImageData(0,0,p.w,p.h).data;
   for(let y=2;y<p.h;y+=6)for(let x=2;x<p.w;x+=6){
    const px=Math.min(p.w-1,x+(rand()*4|0)),py=Math.min(p.h-1,y+(rand()*4|0));
    const k=(py*p.w+px)*4;
    if(pixels[k+3]<212)continue;
    const dx=px-p.w/2,dy=py-p.h/2;
    const [cx,cy,angle,sx,sy]=p.end;
    const tx=p.home[0]+dx, ty=p.home[1]+dy;
    flecks.push({
     x:cx+dx*sx*Math.cos(angle)-dy*sy*Math.sin(angle),
     y:cy+dx*sx*Math.sin(angle)+dy*sy*Math.cos(angle),
     tx,ty, dx:(rand()-.5)*84,dy:-18-rand()*68,
     delay:.03+tx/W*.24+rand()*.14,
     radius:1.35+rand()*2.05,tilt:rand()*Math.PI,
     fill:rand()<.15?palettes[index]:'rgb('+pixels[k]+','+pixels[k+1]+','+pixels[k+2]+')',
    });
   }
  });
 }
 function clear(){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);g.scale(scale,canvas.height/H);}
 function piece(p,pose,alpha=1){
  if(alpha<=0)return;
  g.save();g.globalAlpha=alpha;
  g.translate(pose[0],pose[1]);g.rotate(pose[2]);g.scale(pose[3],pose[4]);
  g.drawImage(p.layer,-p.w/2,-p.h/2);g.restore();
 }
 function still(){clear();for(const p of pieces)piece(p,p.end);}
 function flip(t){
  clear();const z=ease(t);
  for(const [i,p] of pieces.entries()){
   const [x,y,angle,sx,sy]=p.end;
   if(i===0){
    const bump=Math.sin(Math.PI*z);
    const face=Math.cos(Math.PI*z);
    piece(p,[mix(p.home[0],x,z),mix(p.home[1],y,z)-bump*76,-.31*bump+angle*z,1-.12*bump-.06*z,Math.abs(face)<.013 ? .013 : face*mix(1,.94,z)]);
   }else{
    const t1=clip((t-(i-1)*.04)/(.79-(i-1)*.04));
    const lift=Math.sin(Math.PI*t1)*(45+i*12);
    const q=ease(t1), bounce=t1===1?Math.sin(Math.PI*clip((t-.79)/.21))*9:0;
    piece(p,[mix(p.home[0],x,q),mix(p.home[1],y,q)-lift-bounce,mix(0,angle,q)+Math.sin(Math.PI*t1)*(.28*i-.52),mix(1,sx,q),mix(1,sy,q)]);
   }
  }
 }
 function rebuild(t){
  clear();
  const leave=1-ease(t/.33);
  for(const p of pieces)piece(p,p.end,leave);
  // A wave travels across the original artwork as the flecks settle into it.
  g.save();
  const edge=mix(-100,W+150,ease((t-.26)/.69));
  g.beginPath();g.moveTo(0,0);g.lineTo(edge+44,0);g.lineTo(edge-32,H);g.lineTo(0,H);g.closePath();g.clip();
  for(const p of pieces)piece(p,p.home,ease((t-.33)/.49));
  g.restore();
  for(const f of flecks){
   const q=clip((t-f.delay)/.54),d=ease(q),sail=Math.sin(Math.PI*d);
   const gain=ease((t-.015)/.23)* (1-ease((q-.79)/.21));
   if(gain<.02)continue;
   g.globalAlpha=gain;
   g.fillStyle=f.fill;
   g.beginPath();
   g.ellipse(mix(f.x,f.tx,d)+sail*f.dx,mix(f.y,f.ty,d)+sail*f.dy,f.radius*(1+1.7*sail),f.radius*.60,f.tilt+sail*1.3,0,2*Math.PI);
   g.fill();
  }
  g.globalAlpha=1;
  const snap=ease((t-.88)/.12);
  if(snap>0){g.globalAlpha=snap;g.drawImage(art,0,0);g.globalAlpha=1;}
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
