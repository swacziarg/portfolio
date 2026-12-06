// The sprites are clipped from the original desk artwork. The upright image is never replaced.
(()=>{
 const scene=document.querySelector('.desk-scene');
 const button=scene?.querySelector('.desk-rattle');
 const canvas=scene?.querySelector('.desk-flip');
 const image=scene?.querySelector('picture img');
 const nav=scene?.querySelector('nav');
 const runner=scene?.querySelector('.desk-maze-preview');
 const pigment=runner?.querySelector('image');
 const dot=new Image();
 if(pigment?.getAttribute('href'))dot.src=pigment.getAttribute('href');
 const status=scene?.querySelector('.desk-flip-status');
 const g=canvas?.getContext('2d');
 if(!button||!g||!image||!nav||!status||typeof Path2D==='undefined')return;
 const W=800,H=533, WAIT=5000, IMPACT=12, STEP=1/120;
 const TAP_MS=120,FULL_CHARGE_MS=1800;
 const scale=canvas.width/W;
 // Keep the desk at its original size; give the animation the spare space around it.
 let gutterX=0,gutterTop=0,gutterBottom=0,floorY=H-7;
 function fitField(){
  const box=scene.getBoundingClientRect(),unit=box.width/W;
  const viewW=document.documentElement.clientWidth;
  gutterX=Math.max(0,Math.floor(Math.min(145,box.left/unit,(viewW-box.right)/unit)-3));
  gutterTop=Math.max(0,Math.floor(Math.min(106,box.top/unit)-5));
  const view=window.visualViewport;
  const bottom=view?view.height+view.offsetTop:document.documentElement.clientHeight;
  floorY=Math.max(104,Math.floor((bottom-box.top-5)/unit));
  gutterBottom=Math.max(0,floorY-H+5);
  canvas.width=Math.round((W+2*gutterX)*scale);
  canvas.height=Math.round((H+gutterTop+gutterBottom)*scale);
  Object.assign(canvas.style,{
   left:`${-gutterX/W*100}%`,top:`${-gutterTop/H*100}%`,
   width:`${(W+2*gutterX)/W*100}%`,height:`${(H+gutterTop+gutterBottom)/H*100}%`,
  });
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let clicks=0, pieces, shards, impactPoint, impactCharge=0, cascade, contactsPaint, plume, burstLength, assemblyLength, active=false, frame, timer, shake, run=0, burstSerial=0, art, dotShard, dotX, dotY, shownPoses;
 const clip=(n)=>Math.max(0,Math.min(1,n));
 const ease=(n)=>{n=clip(n);return n*n*(3-2*n);};
 const mix=(a,b,t)=>a+(b-a)*t;
 const limit=(value,min,max)=>Math.max(min,Math.min(max,value));
 function cubic([a,b,c,d],t){
  const q=1-t,aa=q*q*q,bb=3*q*q*t,cc=3*q*t*t,dd=t*t*t;
  return [a[0]*aa+b[0]*bb+c[0]*cc+d[0]*dd,a[1]*aa+b[1]*bb+c[1]*cc+d[1]*dd];
 }
 const elbows=[.61,.70,.54,.63];
 const propLift=[0,141,150,154];
 const propDrops=[];
 const DROP_MS=320,TOUCHDOWN_MS=34,BOUNCE_MS=167;
 function propOffset(group,elapsed){
  if(!group)return 0;
  const age=elapsed-propDrops[group];
  if(age<0)return -propLift[group];
  if(age<DROP_MS)return -propLift[group]*(1-(age/DROP_MS)**2);
  if(age<DROP_MS+TOUCHDOWN_MS)return 0;
  const bounce=clip((age-DROP_MS-TOUCHDOWN_MS)/BOUNCE_MS);
  return -[0,10,8,9][group]*4*bounce*(1-bounce);
 }
 function flightAt(p,t){
  const bend=elbows[p.group];
  if(t<bend)return cubic(p.flight,ease(t/bend));
  const u=clip((t-bend)/(1-bend));
  if(p.group===0){
   const q=u<.68?1.065*Math.pow(u/.68,1.78):1+.065*Math.pow(1-(u-.68)/.32,2);
   return cubic(p.dock,q);
  }
  if(p.group===1){
   const [x,y]=cubic(p.dock,1-Math.pow(1-u,3.6));
   return [x+p.swing*5*Math.sin(Math.PI*u),y-2*Math.sin(Math.PI*u)];
  }
  if(p.group===2){
   const [x,y]=cubic(p.dock,ease(u));
   const flap=Math.sin(Math.PI*u);
   return [x+p.swing*9*Math.sin(u*Math.PI*2)*flap,y+7*Math.sin(u*Math.PI*3)*flap];
  }
  const [x,y]=cubic(p.dock,1-Math.pow(1-u,2.15));
  return [x,y+9*Math.sin(Math.PI*u)];
 }
 function dockPose(p,x,y,phase){
  const bend=elbows[p.group],u=clip((phase-bend)/(1-bend));
  const live=p.end[2]+Math.sin(Math.PI*phase)*p.spin;
  const turn=(at,length)=>ease((phase-at)/length);
  if(p.group===0){
   const rotation=mix(live,0,turn(.52,.30));
   const kick=Math.sin(Math.PI*clip((u-.61)/.39));
   return [x,y,rotation,mix(p.end[3],1,turn(.38,.45))*(1+.027*kick),mix(p.end[4],1,turn(.15,.68))*(1-.10*kick)];
  }
  if(p.group===1){
   const hinge=turn(.56,.16);
   const rotation=mix(live,p.swing*.47,hinge)*(1-ease((u-.15)/.85));
   return [x,y,rotation,mix(p.end[3],1,hinge),mix(p.end[4],1,hinge)];
  }
  if(p.group===2){
   const crease=Math.sin(Math.PI*u);
   const rotation=mix(live,0,turn(.44,.56))+p.swing*.34*Math.sin(Math.PI*u*2)*crease;
   return [x,y,rotation,mix(p.end[3],1,turn(.20,.45))*(1-.64*crease),mix(p.end[4],1,turn(.24,.52))];
  }
  const rotation=mix(live,0,turn(.47,.53))+p.swing*.29*Math.sin(Math.PI*u);
  const hinge=Math.sin(Math.PI*u)*.48;
  return [x,y,rotation,mix(p.end[3],1,turn(.40,.40)),mix(p.end[4],1,turn(.45,.42))*(1-hinge)];
 }
 const shapes=[
  {key:'table',box:[19,373,761,135],path:'M22 416L20 397 34 377 48 373 751 373Q770 375 778 393L779 417 743 420 745 505 707 507 688 420 109 420 92 507 53 507 63 420Z',end:[401,412,-.085,.94,-.94]},
  {key:'phone',box:[113,154,128,226],path:'M114 252L115 185Q117 156 138 154L210 154Q238 155 239 183L240 343Q238 378 213 379L136 380Q113 379 115 351Z',end:[131,379,-1.03,.83,.83]},
  {key:'maze',box:[275,171,217,213],path:'M278 173 410 192 488 170 491 365 410 383 352 371 276 385Z',end:[360,414,.36,.82,.82]},
  {key:'folder',box:[515,178,213,202],path:'M516 250Q514 226 530 226L531 197 662 178Q667 178 669 206L706 207Q714 209 718 225 726 225 728 239L726 361Q725 379 712 379L527 380Q517 379 517 367Z',end:[633,368,.53,.80,.80]},
 ];
 const palettes=['#965a2c','#1b3876','#c75231','#ecaf2d'];
 // Trace a shard's painted silhouette, not its rectangular image bounds.
 function shardShape(rgba,w,h){
  let area=0,xSum=0,ySum=0,r2=0;
  const border=[];
  for(let y=0;y<h;y++){
   let left=w,right=-1;
   for(let x=0;x<w;x++){
    if(rgba[(y*w+x)*4+3]<160)continue;
    const a=x+.5,b=y+.5;
    area++;xSum+=a;ySum+=b;r2+=a*a+b*b;
    left=Math.min(left,x);right=x;
   }
   if(right>=0&&(y%2===0||border.length===0||y===h-1))border.push([left,y],[right+1,y+1]);
  }
  if(area<85)return null;
  const cx=xSum/area,cy=ySum/area;
  border.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function chain(points){
   const line=[];
   for(const q of points){
    while(line.length>1&&cross(line.at(-2),line.at(-1),q)<=1.15)line.pop();
    line.push(q);
   }
   return line.slice(0,-1);
  }
  let hull=[...chain(border),...chain([...border].reverse())].map(([x,y])=>[x-cx,y-cy]);
  if(hull.length<3)hull=[[-cx,-cy],[w-cx,-cy],[w-cx,h-cy],[-cx,h-cy]];
  return {area,cx,cy,hull,spread:Math.max(45,r2/area-cx*cx-cy*cy)};
 }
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
   const cols=group===0?12:group===1?3:3;
   const rows=group===0?2:group===1?3:4;
   const nodes=Array.from({length:cols*rows},(_,i)=>{
    const row=Math.floor(i/cols);
    const x=(i%cols+.07+rand()*.86)*p.w/cols;
    // Split the wood along its grain. The lower strip divides the apron and legs.
    const y=group===0?(row===0?4+rand()*18:28+rand()*21)
     :(row+.12+rand()*.76)*p.h/rows;
    return [x,y];
   });
   if(group===0){
    for(const x of [48,706])for(const y of [72,110])nodes.push([x+(rand()-.5)*16,y]);
   }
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
    const shape=shardShape(bytes,w,h);
    if(!shape)continue;
    const {area}=shape;
    const ox=cx-p.w/2,oy=cy-p.h/2;
    const homeX=p.home[0]+ox,homeY=p.home[1]+oy;
    shards.push({
     parent:p,w,h,layer,ox,oy,group,shape,cut:outline,home:[homeX,homeY,0,1,1],
     launch:60+(rand()*.36+rand()*.64)*86,
     area,color:palettes[group],spin:(rand()>.5?1:-1)*(1.3+rand()*2.25),
    });
   }
  }
 }
 function captureDot(){
  dotShard=null;
  if(!runner?.transform.baseVal.numberOfItems||!dot.complete||!dot.naturalWidth)return;
  const m=runner.transform.baseVal.getItem(0).matrix;
  dotX=m.e*W/1536;dotY=m.f*H/1024;
  const pen=art.getContext('2d');
  const maze=shards.filter(p=>p.group===2);
  dotShard=maze.find(p=>pen.isPointInPath(p.cut,dotX-p.home[0]+p.w/2,dotY-p.home[1]+p.h/2));
  if(!dotShard)dotShard=maze.sort((a,b)=>
   Math.hypot(a.home[0]-dotX,a.home[1]-dotY)-Math.hypot(b.home[0]-dotX,b.home[1]-dotY))[0];
 }
 function paintDot(x,y){
  if(dotShard)g.drawImage(dot,x-6.25,y-6.25,12.5,12.5);
 }
 function planAssembly(){
  let seed=207633;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(const [i,p] of shards.entries()){
   const [hx,homeY]=p.home;
   const hy=homeY-propLift[p.group];
   const [ex,ey]=p.end;
   const side=(i+p.group)%2?1:-1;
   const dx=hx-ex,dy=hy-ey,len=Math.hypot(dx,dy)||1;
   const px=-dy/len*side,py=dx/len*side;
   const hook=p.group===0?72+rand()*56:88+rand()*57;
   p.swing=side;
   const lane=hx<W*.34?1:hx>W*.67?-1:side;
   const lateral=rand(),vertical=rand();
   const tangentX=lane*([26,84,58,31][p.group]+lateral*[25,20,28,26][p.group]);
   const tangentY=p.group===0?(p.oy>0?1:-1)*(44+vertical*19)
                 :p.group===1?(p.home[1]<260?1:-1)*(6+vertical*12)
                 :p.group===2?-(33+vertical*34):(44+vertical*25);
   const gate=[limit(hx+tangentX,29,W-29),limit(hy+tangentY,130,H-28)];
   p.flight=[
    [ex,ey],
    [limit(ex+dx*.14+px*hook,21,W-21),limit(ey+dy*.10+py*hook-47,112,H-18)],
    [limit(gate[0]+px*hook*.94+tangentX*.45,19,W-19),limit(gate[1]+py*hook*.95+tangentY*.44,106,H-14)],
    gate,
   ];
   p.dock=[gate,[mix(gate[0],hx,.46),mix(gate[1],hy,.25)],[mix(gate[0],hx,.86),mix(gate[1],hy,.95)],[hx,hy]];
  }
  // Join one object at a time. Timings follow the construction order, not the scatter.
  const priorities=[
   p=>(p.oy>0?2000:0)+p.home[0],               // Tabletop across, then its legs.
   p=>-p.oy+.27*Math.abs(p.ox),                 // Phone from its base.
   p=>.68*Math.abs(p.ox)+.24*p.oy,             // Maze from its crease out.
   p=>.79*p.oy+.28*p.ox,                      // Folder from the sheet down.
  ];
  let now=26,order=0;
  for(let group=0;group<4;group++){
   const rank=priorities[group];
   const sequence=shards.filter(p=>p.group===group).sort((a,b)=>rank(a)-rank(b));
   sequence.forEach(p=>{
    const distance=Math.hypot(p.home[0]-p.end[0],p.home[1]-propLift[group]-p.end[1]);
    const travel=[73,69,64,68][group]+Math.min(33,distance*.055)+(group===0?Math.min(10,p.area*.004):0);
    p.depart=now;
    p.arrive=now+travel;
    p.order=++order;
    // Leave the joint visibly closed before the next piece even lifts.
    now=p.arrive+[14,12,12,13][group];
   });
   if(group){
    // Give the finished artwork time to take one coherent fall and rebound.
    propDrops[group]=now+42;
    now=propDrops[group]+DROP_MS+TOUCHDOWN_MS+BOUNCE_MS+45;
   }else now+=84;
  }
  assemblyLength=now;
 }
 function childPose(pose,x,y){
  const [cx,cy,angle,sx,sy]=pose;
  const dx=x*sx,dy=y*sy;
  return [cx+dx*Math.cos(angle)-dy*Math.sin(angle),cy+dx*Math.sin(angle)+dy*Math.cos(angle),angle,sx,sy];
 }
 function clear(){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);g.setTransform(scale,0,0,scale,gutterX*scale,gutterTop*scale);}
 function piece(p,pose,alpha=1){
  if(alpha<=0)return;
  g.save();g.globalAlpha=alpha;
  g.translate(pose[0],pose[1]);g.rotate(pose[2]);g.scale(pose[3],pose[4]);
  g.drawImage(p.layer,-p.w/2,-p.h/2);
  if(p===dotShard)paintDot(dotX-p.home[0],dotY-p.home[1]);
  g.restore();
 }
 function still(){
  clear();
  shownPoses=shards.map(p=>[...p.end,p.endLayer]);
  shards.map((p,i)=>({p,pose:shownPoses[i]})).sort((a,b)=>a.pose[5]-b.pose[5])
   .forEach(({p,pose})=>piece(p,pose));
 }
 function tip(p){return p.home;}
 function outline(o){
  const ca=Math.cos(o.angle),sa=Math.sin(o.angle);
  // Match the corners that are actually drawn. Only an edge-on shard
  // gets a minimum thickness so its convex hull stays solvable.
  const sy=Math.sign(o.sy||o.floorScale)*Math.max(.16,Math.abs(o.sy));
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  const points=o.p.shape.hull.map(([x,y])=>{
   x*=o.sx;y*=sy;
   const u=o.x+x*ca-y*sa,v=o.y+x*sa+y*ca;
   x0=Math.min(x0,u);y0=Math.min(y0,v);x1=Math.max(x1,u);y1=Math.max(y1,v);
   return [u,v];
  });
  if(sy<0)points.reverse();
  return {points,x0,y0,x1,y1};
 }
 function manifold(a,b){
  const va=a.points,vb=b.points;
  let depth=Infinity,nx=0,ny=0;
  for(const v of [va,vb])for(let i=0;i<v.length;i++){
   const u=v[i],w=v[(i+1)%v.length];
   const dx=w[0]-u[0],dy=w[1]-u[1],len=Math.hypot(dx,dy);
   if(len<.01)continue;
   const ax=dy/len,ay=-dx/len;
   let alo=Infinity,ahi=-Infinity,blo=Infinity,bhi=-Infinity;
   for(const [x,y] of va){const p=x*ax+y*ay;alo=Math.min(alo,p);ahi=Math.max(ahi,p);}
   for(const [x,y] of vb){const p=x*ax+y*ay;blo=Math.min(blo,p);bhi=Math.max(bhi,p);}
   const overlap=Math.min(ahi-blo,bhi-alo);
   if(overlap<=0)return null;
   if(overlap<depth){
    const flip=ahi-blo<=bhi-alo?1:-1;
    depth=overlap;nx=ax*flip;ny=ay*flip;
   }
  }
  if(!Number.isFinite(depth))return null;
  // Clip the actual two outlines to locate the point of contact on the shard.
  let cut=va;
  for(let i=0;i<vb.length&&cut.length;i++){
   const u=vb[i],v=vb[(i+1)%vb.length],dx=v[0]-u[0],dy=v[1]-u[1];
   const distance=p=>dx*(p[1]-u[1])-dy*(p[0]-u[0]);
   const next=[];
   for(let j=0;j<cut.length;j++){
    const p=cut[j],q=cut[(j+1)%cut.length],d=distance(p),e=distance(q);
    if(d>=0)next.push(p);
    if((d>=0)!==(e>=0)){const t=d/(d-e);next.push([mix(p[0],q[0],t),mix(p[1],q[1],t)]);}
   }
   cut=next;
  }
  if(!cut.length)return null;
  let x=0,y=0;
  for(const p of cut){x+=p[0];y+=p[1];}
  return {nx,ny,depth,x:x/cut.length,y:y/cut.length};
 }
 function touch(a,b,m,friction,rebound){
  const {nx,ny,x,y}=m,ax=x-a.x,ay=y-a.y,bx=x-b.x,by=y-b.y;
  const vx=()=>b.vx-b.spin*by-a.vx+a.spin*ay;
  const vy=()=>b.vy+b.spin*bx-a.vy-a.spin*ax;
  const speed=vx()*nx+vy()*ny;
  if(speed>=-.15)return 0;
  const mass=a.im+b.im;
  const torque=(rx,ry,u,v)=>rx*v-ry*u;
  const apply=(u,v,pulse)=>{
   const spinA=torque(ax,ay,u,v),spinB=torque(bx,by,u,v);
   a.vx-=u*pulse*a.im;a.vy-=v*pulse*a.im;a.spin-=spinA*pulse*a.ii;
   b.vx+=u*pulse*b.im;b.vy+=v*pulse*b.im;b.spin+=spinB*pulse*b.ii;
  };
  const ra=torque(ax,ay,nx,ny),rb=torque(bx,by,nx,ny);
  const j=-(1+(speed<-37?rebound:0))*speed/(mass+ra*ra*a.ii+rb*rb*b.ii);
  apply(nx,ny,j);
  const tx=-ny,ty=nx,ka=torque(ax,ay,tx,ty),kb=torque(bx,by,tx,ty);
  const slide=-(vx()*tx+vy()*ty)/(mass+ka*ka*a.ii+kb*kb*b.ii);
  apply(tx,ty,limit(slide,-j*friction,j*friction));
  return -speed;
 }

 // Rigid shapes roll and turn on the tabletop plane, with a separate lift axis.
 async function simulateScatter([ix,iy],token,from,charge){
  const now=performance.now();
  const density=[2.1,2.65,.58,.91], air=[.60,.43,1.38,1.08];
  const rollLoss=[48,39,23,29], rollSpin=[1.7,1.45,.95,1.2];
  const restitution=[.36,.40,.15,.24];
  const edgeFriction=[.46,.26,.37,.38];
  const thickness=[14,10,3,5];
  const entropy=typeof globalThis.crypto?.getRandomValues==='function'
   ? globalThis.crypto.getRandomValues(new Uint32Array(1))[0]
   : Math.floor(Math.random()*4294967296);
  let seed=(entropy^Math.imul(++burstSerial,0x9e3779b9)^Math.round(ix)*3049^Math.round(iy)*1033)>>>0;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const strength=(.84+rand()*.34)*(1+1.72*charge),wakeX=(rand()-.5)*108,wakeY=(rand()-.5)*64;
  let contacts=0,hops=0,nextLandOrder=0;
  contactsPaint=[];
  const bodies=shards.map((p,i)=>{
   const group=p.group,mass=Math.max(.32,p.area/1500)*density[group];
   const source=from?.[i] ?? p.home;
   const reach=Math.hypot(source[0]-ix,(source[1]-iy)*.87);
   const release=from ? IMPACT+Math.min(36,reach*.022)+rand()*9
    : IMPACT+Math.min(21,reach*.038)+rand()*5;
   const anchor=from?.[i] ?? childPose(tip(p.parent,group,release),p.ox,p.oy);
   const comX=p.shape.cx-p.w/2,comY=p.shape.cy-p.h/2;
   const [x,y,angle,sx,sy]=childPose(anchor,comX,comY);
   const length=Math.max(1,Math.hypot(x-ix,y-iy));
   const dx=x-ix,dy=y-iy,d=Math.hypot(dx,dy),fan=[1.22,1.12,2.32,1.92][group];
   const a=(d<8?rand()*Math.PI*2:Math.atan2(dy,dx))+(rand()-.5)*fan*(from ? .42 : 1);
   const impulse=limit((970+1540/(1+(d/200)**1.34))*(.57+rand()*.97)*strength/Math.sqrt(.68+mass),390,2450+1550*charge);
   return {p,group,release,comX,comY,x,y,z:0,stack:0,stackGoal:0,landOrder:0,angle,sx,sy,
    im:1/mass,ii:1/(mass*p.shape.spread),
    vx:Math.cos(a)*impulse+wakeX/Math.sqrt(.7+mass),
    vy:Math.sin(a)*impulse*.94+28+wakeY/Math.sqrt(.7+mass),
    // A follow-up gust can lift grounded shards even when the tap is above them.
    vz:(from ? 500+220/(1+(d/260)**1.5) : 292+245/(1+(d/188)**1.5))
     *(.56+rand()*.70)*(1+1.22*charge)/Math.sqrt(.66+mass*.46),
    spin:limit((rand()-.5)*(group<2?20:32)/Math.sqrt(.7+mass*.42)+(x-ix)/length*3,-15,15),
    flutter:(rand()-.5)*Math.PI*2, lateral:[12,11,235,142][group]*(.65+rand()*.75),
    floorScale:group===0?-.87:.91,started:false};
  });
  plume=[...bodies].sort((a,b)=>a.release-b.release).slice(0,7+Math.round(6*charge)).flatMap((o,i)=>
   Array.from({length:3+(i%2)},(_,j)=>{
    const direction=Math.atan2(o.vy,o.vx)+(rand()-.5)*.70;
    const speed=(490+rand()*500)*(1-.041*i)*(1+.70*charge);
    return {vx:Math.cos(direction)*speed,vy:Math.sin(direction)*speed,
     start:Math.max(0,(o.release-IMPACT)*.65+j*6),length:200+rand()*227,
     thin:.85+rand()*2.8,color:['#80502f','#bb8146','#f0b955','#fbe4a4'][i%4]};
   }));
  const wall={x:0,y:0,vx:0,vy:0,spin:0,im:0,ii:0};
  function contactPaint(o,ms,power,x=o.x,y=o.y-o.z*.83){
   if(contactsPaint.length<110)contactsPaint.push({x,y,ms,power:limit(power,65,375),color:palettes[o.group],spin:o.angle});
  }
  function contain(o,ms){
   let edge=outline(o);
   const top=Math.min(floorY-55,9-gutterTop+o.z*.83), bottom=floorY;
   o.supported=edge.y1>=bottom-2;
   const left=8-gutterX,right=W-8+gutterX;
   for(const [nx,ny,amount] of [[-1,0,left-edge.x0],[1,0,edge.x1-right],[0,-1,top-edge.y0],[0,1,edge.y1-bottom]]){
    if(amount<=0)continue;
    let point=edge.points[0];
    for(const p of edge.points)if(p[0]*nx+p[1]*ny>point[0]*nx+point[1]*ny)point=p;
    const landing=ny===1,incoming=o.vy;
    const power=touch(o,wall,{nx,ny,x:point[0],y:point[1]},edgeFriction[o.group],landing?restitution[o.group]:.31);
    if(power>165)contactPaint(o,ms,power*.7,point[0],point[1]-o.z*.83);
    o.x-=nx*amount;o.y-=ny*amount;
    if(landing&&incoming>112&&power>55)hops++;
    // Only the normal contact constrains the piece at the floor.
    // Its tangential speed and spin carry into the next step.
   }
   if(o.vx<-70&&edge.x0<left+36)o.vx+=Math.min(36,left+36-edge.x0)*STEP*20;
   if(o.vx>70&&edge.x1>right-36)o.vx-=Math.min(36,edge.x1-right+36)*STEP*20;
   if(o.vy<-70&&edge.y0<top+36)o.vy+=Math.min(36,top+36-edge.y0)*STEP*24;
   return edge.x0>=left&&edge.x1<=right&&edge.y0>=top&&edge.y1<=bottom?edge:outline(o);
  }
  cascade=[];
  let slice=performance.now(),longest=0;
  const channel=new MessageChannel();
  const pause=()=>new Promise(resolve=>{
   channel.port1.onmessage=resolve;
   channel.port2.postMessage(null);
  });
  for(let tick=0;;tick++){
   if(performance.now()-slice>7){
    longest=Math.max(longest,performance.now()-slice);
    await pause();
    if(token!==run){channel.port1.close();channel.port2.close();return false;}
    slice=performance.now();
   }
   const ms=tick*STEP*1000;
   for(const o of bodies){
    if(ms<o.release)continue;
    o.started=true;
    const i=o.group,floor=o.z===0&&o.vz===0;
    const drag=Math.exp(-air[i]*STEP);
    o.vx*=drag;o.vy*=drag;
    // Gravity pulls each shard toward the screen floor, not the artwork's frame.
    // The depth channel is separate and gives the initial burst its lift.
    if(floor&&o.loaded&&o.vy>=0&&o.vy<112)o.vy*=Math.exp(-STEP*32);
    else o.vy+=STEP*1820;
    if(floor&&o.loaded){
     o.vx=Math.sign(o.vx)*Math.max(0,Math.abs(o.vx)-STEP*rollLoss[i]);
    }
    if(!floor){
     // Thin sheets react to the gust and flutter; dense shards mostly keep momentum.
     const life=(ms-o.release)/1000;
     const sway=Math.sin(life*9+o.flutter)+.36*Math.cos(life*14+o.angle);
     o.vx+=o.lateral*sway*STEP;
     o.vy+=o.lateral*.62*Math.cos(life*7+o.flutter)*STEP;
     o.vz-=STEP*1040;o.z+=o.vz*STEP;
     if(o.z<=0){
      o.z=0;
      if(o.vz<-27){
       if(o.vz<-101)contactPaint(o,ms,-o.vz);
       o.vz=-o.vz*restitution[i];
       hops++;
      }else o.vz=0;
     }
    }
    o.spin*=Math.exp(-(floor&&o.loaded?rollSpin[i]:.8)*STEP);
    o.x+=o.vx*STEP;o.y+=o.vy*STEP;o.angle+=o.spin*STEP;
    o.sx=mix(o.sx,.94,STEP*8);o.sy=mix(o.sy,o.floorScale,STEP*(floor?13:7));
    o.bounds=contain(o,ms);
   }
   // Sweep by the left edge so distant pieces never enter the polygon solver.
   const visible=bodies.filter(o=>o.started).sort((a,b)=>a.bounds.x0-b.bounds.x0);
   const supports=[];
   for(const o of visible){
    const floor=o.z===0&&o.vz===0;
    o.stackGoal=0;
    o.loaded=floor&&(o.supported||(o.loadY!==undefined&&Math.abs(o.y-o.loadY)<3));
   }
   for(let i=0;i<visible.length;i++)for(let j=i+1;j<visible.length;j++){
    const a=visible[i],b=visible[j],p=a.bounds,q=b.bounds;
    if(q.x0>p.x1)break;
    if(p.y1<q.y0||q.y1<p.y0)continue;
    if(Math.abs(a.z-b.z)>(thickness[a.group]+thickness[b.group])*.72+6)continue;
    const m=manifold(p,q);
    if(!m)continue;
    const paper=a.group>=2&&b.group>=2, speed=Math.hypot(a.vx-b.vx,a.vy-b.vy);
    if(a.z===0&&a.vz===0&&b.z===0&&b.vz===0&&Math.abs(a.y-b.y)>4){
     supports.push(a.y<b.y?[a,b]:[b,a]);
    }
    // Thin scraps can end up layered instead of being forced into a flat packing.
    if(paper&&a.z<1&&b.z<1&&speed<95&&m.depth<15){
     if(a.y<b.y)b.stackGoal=2.4;else a.stackGoal=2.4;
     continue;
    }
    const hit=touch(a,b,m,Math.sqrt(edgeFriction[a.group]*edgeFriction[b.group]),paper ? .11 : .25);
    if(hit>36)contacts++;
    if(hit>133&&a.z<26&&b.z<26)contactPaint(a,ms,hit,m.x,m.y-Math.min(a.z,b.z)*.83);
    const quiet=a.loaded&&b.loaded&&speed<40;
    // A packed pile admits a little compression instead of chasing tiny
    // overlaps indefinitely and feeding that correction back into motion.
    const correcting=(quiet?Math.min(.12,Math.max(0,m.depth-1.7)*.07):
     Math.max(0,m.depth-(paper?3.2:.55))*(paper ? .19 : .36))/(a.im+b.im);
    a.x-=m.nx*correcting*a.im;a.y-=m.ny*correcting*a.im;
    b.x+=m.nx*correcting*b.im;b.y+=m.ny*correcting*b.im;
   }
   // Propagate the floor's support through the pile. Without this a
   // grounded piece pushes into its neighbor under gravity every tick.
   for(let pass=0;pass<visible.length;pass++){
    let changed=false;
    for(const [above,below] of supports)if(below.loaded&&!above.loaded){
     above.loaded=true;changed=true;
    }
    if(!changed)break;
   }
   for(const o of visible){
    if(o.loaded){
     if(!o.landOrder)o.landOrder=++nextLandOrder;
     if(o.supported||supports.some(([above,below])=>above===o&&below.loaded))o.loadY=o.y;
     if(o.vy>=0&&o.vy<112)o.vy=o.vy<1?0:o.vy*Math.exp(-STEP*32);
    }else o.loadY=undefined;
    o.stack=mix(o.stack,o.stackGoal,STEP*13);
   }
   cascade.push(bodies.map((o,i)=>{
    if(!o.started)return from?.[i] ?? [...childPose(tip(o.p.parent,o.group,ms),o.p.ox,o.p.oy),0];
    const flutter=o.z>1&&o.group>=2 ? .075*Math.sin(ms*.029+o.angle) : 0;
    const swell=1+o.z*.00145;
    // At ground level keep a stable paint order as scraps rub together.
    const layer=o.z>3?o.z+1:o.landOrder/(shards.length+1);
    return [...childPose([o.x,o.y-o.z*.83-o.stack,o.angle,o.sx*swell,(o.sy+flutter)*swell],-o.comX,-o.comY),layer];
   }));
   // Check sustained motion, not an elapsed-time cutoff. Judge quiet
   // contacts over 150ms, so isolated subpixel contact jitter won't
   // make an already stationary pile wait for several more seconds.
   if(ms>1040&&tick%6===0&&bodies.every(o=>
    o.started&&o.z===0&&o.vz===0&&Math.hypot(o.vx,o.vy)<22&&Math.abs(o.spin)<.62)){
    const tail=cascade.slice(-18);
    const resting=bodies.every((o,i)=>{
     let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,lo=Infinity,hi=-Infinity;
     for(const pose of tail){
      const [x,y,r]=pose[i];
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
      lo=Math.min(lo,r);hi=Math.max(hi,r);
     }
     return Math.hypot(right-left,bottom-top)<1.35&&hi-lo<.035;
    });
    if(resting)break;
   }
  }
  channel.port1.close();channel.port2.close();
  burstLength=(cascade.length-1)*STEP*1000;
  const end=cascade.at(-1);
  shards.forEach((p,i)=>{p.end=end[i].slice(0,5);p.endLayer=end[i][5];});
  scene.dataset.deskSettleMs=String(Math.round(burstLength));
  scene.dataset.deskRebounds=String(hops);
  scene.dataset.deskContacts=String(contacts);
  scene.dataset.deskSolveMs=String(Math.round(performance.now()-now));
  scene.dataset.deskSolveSlice=String(Math.ceil(Math.max(longest,performance.now()-slice)));
  return true;
 }
 function impactWash(t,painter=g,origin=impactPoint,viewScale=1){
  const g=painter;
  const elapsed=t-IMPACT;
  const lifeScale=1+.36*impactCharge;
  if(elapsed<0||elapsed>540*lifeScale)return;
  const [x,y]=origin;
  const size=viewScale*(1+.95*impactCharge);
  g.save();g.translate(x,y);g.scale(size,size);
  const flash=clip(elapsed/(103*lifeScale));
  if(flash<1){
   const r=15+76*(1-Math.pow(1-flash,2.7));
   g.globalAlpha=.83*(1-flash*.84);
   const light=g.createRadialGradient(0,0,1,0,0,r);
   light.addColorStop(0,'#fffdf0');light.addColorStop(.25,'#fff2ba');
   light.addColorStop(.62,'#e3a64bab');light.addColorStop(1,'#d88e3200');
   g.fillStyle=light;g.fillRect(-r,-r,r*2,r*2);
  }
  const wave=clip(elapsed/(202*lifeScale));
  if(wave<1){
   g.globalAlpha=.45*Math.pow(1-wave,1.25);g.strokeStyle='#c69752';
   g.lineWidth=1+3*(1-wave);g.lineCap='round';
   const r=14+182*(1-Math.pow(1-wave,1.4));
   for(const [a,b,s] of [[.13,.68,.87],[.87,1.8,.89],[2.03,2.77,.99],[3.32,3.97,.96],[4.19,4.92,1],[5.18,6.06,.98]]){
    g.beginPath();g.ellipse(0,-4,r*s,r*.67*s,0,a,b);g.stroke();
   }
  }
  // A dense central burst thins into torn watercolor wisps away from the tap.
  for(const p of plume){
   const life=elapsed/lifeScale-p.start;
   if(life<=0||life>=p.length)continue;
   const seconds=life/1e3,growth=(1-Math.exp(-seconds*4.9))/4.9;
   const tail=(1-Math.exp(-Math.max(0,seconds-.051)*4.9))/4.9;
   const x=p.vx*growth,y=p.vy*growth+seconds*seconds*220;
   const u=p.vx*tail,v=p.vy*tail+Math.max(0,seconds-.051)**2*220;
   const n=Math.hypot(p.vx,p.vy)||1,widen=p.thin*(1.48-life/p.length*.85);
   const sx=-p.vy/n*widen,sy=p.vx/n*widen;
   g.globalAlpha=(1-life/p.length)**1.55*.94;g.fillStyle=p.color;
   g.beginPath();g.moveTo(x,y);g.lineTo(mix(x,u,.54)+sx,mix(y,v,.54)+sy);
   g.lineTo(u,v);g.lineTo(mix(x,u,.68)-sx,mix(y,v,.68)-sy);g.closePath();g.fill();
  }
  g.restore();
 }
 function flip(ms,repeat){
  clear();
  if(!repeat&&ms<IMPACT){g.drawImage(art,0,0);paintDot(dotX,dotY);return;}
  const frame=Math.min(cascade.length-1,ms/(STEP*1000));
  const i=Math.min(cascade.length-2,Math.floor(frame)),f=frame-i;
  const sort=[];
  shownPoses=[];
  for(const [j,p] of shards.entries()){
   const a=cascade[i][j],b=cascade[i+1][j],pose=a.map((value,k)=>mix(value,b[k],f));
   shownPoses.push(pose);
   sort.push({p,pose});
  }
  for(const hit of contactsPaint){
   const age=(ms-hit.ms)/240;
   if(age<0||age>=1)continue;
   g.save();g.fillStyle=hit.color;
   const travel=Math.min(25,hit.power*.075)*age;
   for(let j=0;j<5;j++){
    const angle=hit.spin+j*1.71;
    g.globalAlpha=(1-age)**2*(.36-j*.041);
    g.beginPath();g.ellipse(hit.x+Math.cos(angle)*travel,hit.y+Math.sin(angle)*travel*.56,2.6-j*.32,.8,angle,0,Math.PI*2);g.fill();
   }
   g.restore();
  }
  sort.sort((a,b)=>a.pose[5]-b.pose[5]);
  for(const {p,pose} of sort)piece(p,pose);
  if(!repeat)impactWash(ms);
 }
 function seatMark(p,age,offset){
  if(age<0||age>=88)return;
  const fading=1-age/88;
  const [x,homeY]=p.home,y=homeY+offset;
  g.save();g.strokeStyle=p.color;g.fillStyle=p.color;g.lineCap='round';
  if(p.group===0){
   g.globalAlpha=fading*.58;g.lineWidth=1.8;
   for(let j=0;j<5;j++){
    const v=j*1.14+p.swing*.7, dx=Math.cos(v),dy=Math.sin(v);
    const r=Math.min(p.w,p.h)*.26+age*.17;
    g.beginPath();g.moveTo(x+dx*r,y+dy*r);g.lineTo(x+dx*(r+6+fading*4),y+dy*(r+6+fading*4));g.stroke();
   }
  }else if(p.group===1){
   g.globalAlpha=fading*.51;g.lineWidth=1.25;
   for(const side of [-1,1]){
    const a=x+side*(p.w*.21+age*.08),b=y+side*2;
    g.beginPath();g.moveTo(a,b);g.lineTo(a+side*(7+fading*4),b);g.stroke();
   }
  }else{
   g.globalAlpha=fading*.37;
   for(let j=0;j<3;j++){
    g.beginPath();g.ellipse(x+p.swing*(8+j*4+age*.1),y+(p.group===2?-1:1)*(7+j*2+age*.08),1.9-j*.35,.73,.43,0,Math.PI*2);g.fill();
   }
  }
  g.restore();
 }
 function rebuild(t){
  clear();
  const moving=[];
  const seated=[];
  const loose=[];
  const elapsed=t*assemblyLength;
  const offsets=propLift.map((_,group)=>propOffset(group,elapsed));
  const complete=propDrops.map((at)=>elapsed>=at-42);
  shownPoses=[];
  for(const p of shards){
   if(elapsed<p.depart){
    const pose=[...p.end,p.endLayer];
    shownPoses.push(pose);loose.push({p,pose});continue;
   }
   if(elapsed>=p.arrive){
    const pose=[p.home[0],p.home[1]+offsets[p.group],0,1,1,0];
    shownPoses.push(pose);
    if(!complete[p.group])seated.push({p,pose});
    continue;
   }
   const phase=clip((elapsed-p.depart)/(p.arrive-p.depart));
   const [x,y]=flightAt(p,phase);
   const pose=dockPose(p,x,y,phase);
   shownPoses.push([...pose,0]);
   moving.push({p,pose,phase});
  }
  loose.sort((a,b)=>a.pose[5]-b.pose[5]);
  for(const {p,pose} of loose)piece(p,pose);
  for(const {p,pose} of seated)piece(p,pose);
  for(let group=1;group<4;group++)if(complete[group]){
   const prop=pieces[group];
   piece(prop,[prop.home[0],prop.home[1]+offsets[group],0,1,1]);
   if(group===2)paintDot(dotX,dotY+offsets[group]);
  }
  for(const {p} of seated)seatMark(p,elapsed-p.arrive,offsets[p.group]);
  for(const {p,pose,phase} of moving){
   // Paper dust follows the actual curved trajectory and vanishes before docking.
   if(phase>.08&&phase<.94){
    g.save();g.strokeStyle=p.color;g.lineCap='round';
    for(let i=0;i<3;i++){
     const q=clip(phase-(i+1)*.048);
     const [x,y]=flightAt(p,q),[u,v]=flightAt(p,clip(q-.012));
     g.globalAlpha=(.37-i*.09)*Math.sin(Math.PI*phase);
     g.lineWidth=2-i*.33;
     g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
    }
    g.restore();
   }
   piece(p,pose);
  }
  const docked=shards.length-loose.length-moving.length;
  if(scene.dataset.deskDocked!==String(docked))scene.dataset.deskDocked=String(docked);
  if(scene.dataset.deskAirborne!==String(moving.length))scene.dataset.deskAirborne=String(moving.length);
  const dropGroup=propDrops.findIndex(at=>elapsed>=at&&elapsed<at+DROP_MS+TOUCHDOWN_MS+BOUNCE_MS);
  const drop=dropGroup>0?pieces[dropGroup].key:'';
  if(scene.dataset.deskDrop!==drop)scene.dataset.deskDrop=drop;
  const chapter=moving.length?pieces[moving[0].p.group].key:'';
  if(scene.dataset.deskChapter!==chapter)scene.dataset.deskChapter=chapter;
  if(t===1){clear();g.drawImage(art,0,0);paintDot(dotX,dotY);}
 }
 function set(mode){scene.dataset.deskState=mode;}
 function finish(){
  run+=1;clearTimeout(timer);cancelAnimationFrame(frame);
  active=false;press=null;pulse=null;stopInk();shownPoses=null;clicks=0;scene.dataset.deskClicks='0';set('idle');canvas.hidden=true;nav.inert=false;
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
 function completeRebuild(){
  const gesture=press;
  press=null;
  // Consume the hold before firing, so lifting the same finger can't
  // trigger another blast after the rebuild has already detonated it.
  if(gesture&&scatterAgain(gesture,performance.now()-gesture.at))return;
  scene.dataset.deskLinksLanded='';
  finish();
 }
 function fallApart(token){
  if(token!==run)return;
  still();set('overturned');status.textContent='Desk overturned.';
 }
 function beginRebuild(token){
  if(token!==run)return;
  // Stop the running blast at the pose that was actually drawn, rather than
  // jumping to the final positions the physics simulation predicted.
  cancelAnimationFrame(frame);
  const rebuildToken=++run;
  if(reduced.matches){
   shownPoses=shards.map(p=>[...p.home,0]);
   completeRebuild();return;
  }
  const from=shownPoses??shards.map(p=>[...p.home,0]);
  shards.forEach((p,i)=>{p.end=from[i].slice(0,5);p.endLayer=from[i][5];});
  planAssembly();
  scene.dataset.deskDocked='0';
  set('assembling');status.textContent='Putting the desk back together.';
  animate(assemblyLength,rebuild,completeRebuild,rebuildToken);
 }
 async function launch(origin){
  delete scene.dataset.deskLinksLanded;
  active=true;
  button.setAttribute('aria-disabled','true');
  const token=++run;
  scene.dataset.deskBurstCount='1';
  try{
   if(!pieces){await Promise.all([image.decode(),dot.src?dot.decode().catch(()=>{}):null]);if(token!==run)return;makeSprites();}
   else if(token!==run)return;
   shake?.cancel();
   fitField();captureDot();clear();g.drawImage(art,0,0);paintDot(dotX,dotY);canvas.hidden=false;nav.inert=true;
   await scatterAndPlay(origin,token);
  }catch{if(token===run)finish();}
 }
 async function scatterAndPlay(origin,token,from,charge=0){
  impactCharge=charge;
  scene.dataset.deskBlastCharge=charge.toFixed(2);
  scene.dataset.deskImpact=origin.map(Math.round).join(',');
  scene.dataset.deskShards=String(shards.length);
  impactPoint=origin;
  timer=setTimeout(()=>beginRebuild(token),WAIT);
  if(reduced.matches){
   if(await simulateScatter(origin,token,from,charge))fallApart(token);
   return;
  }
  // Paint the ignition immediately while the solver fills the first frames.
  plume=[];
  set('flipping');
  if(!from)impactWash(IMPACT+21);
  let ready=false,start=null;
  const solving=simulateScatter(origin,token,from,charge).then(ok=>{ready=ok;},()=>{if(token===run)finish();});
  function roll(now){
   if(token!==run)return;
   const latest=(cascade.length-1)*STEP*1000;
   if(cascade.length>1&&(from||latest>=IMPACT+21)){
    if(start===null)start=now;
    const time=(from?0:IMPACT+21)+now-start;
    flip(Math.min(time,latest),!!from);
    if(ready&&time>=burstLength){fallApart(token);return;}
   }
   frame=requestAnimationFrame(roll);
  }
  frame=requestAnimationFrame(roll);
  await solving;
 }
 // Draw the preview and follow-up burst in viewport coordinates, so a
 // click outside the desk still has a visible center of impact.
 let ink,inkFrame,pulse;
 const chargeFor=ms=>clip((ms-TAP_MS)/(FULL_CHARGE_MS-TAP_MS));
 function stopInk(){
  cancelAnimationFrame(inkFrame);inkFrame=0;
  ink?.remove();ink=null;
 }
 function wakeInk(){
  if(!inkFrame)inkFrame=requestAnimationFrame(paintInk);
 }
 function chargeRing(ctx,gesture,charge,now){
  const full=charge===1;
  const shake=full&&!reduced.matches ? 1 : 0;
  const time=now-gesture.at-FULL_CHARGE_MS;
  ctx.save();
  ctx.translate(gesture.x+shake*(2.4*Math.sin(time*.065)+.8*Math.sin(time*.11)),
                gesture.y+shake*1.9*Math.cos(time*.09));
  if(charge>0){
   const start=-Math.PI/2;
   const sweep=Math.PI*2*charge+.28*ease((charge-.96)/.04);
   // The centerline stays circular. Only the brush's two ends taper
   // and split, like pigment catching on the grain of the paper.
   function wash(color,halfWidth,shift,fray){
    const steps=Math.max(3,Math.ceil(sweep*28));
    const tip=Math.min(.32,sweep*.52);
    const bristle=(d,side)=>{
     const begin=clip(d/tip),end=clip((sweep-d)/tip);
     const narrow=.37+.63*ease(Math.min(begin,end));
     const rag=(1-Math.min(begin,end))*(.29*Math.sin(d*80+side)+.22*Math.cos(d*52-side));
     return halfWidth*narrow+rag*fray;
    };
    ctx.beginPath();
    for(const side of [1,-1])for(let i=0;i<=steps;i++){
     const d=(side===1?i:steps-i)/steps*sweep;
     const a=start+d,r=22+shift+side*bristle(d,side);
     if(side===1&&i===0)ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);
     else ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
   }
   wash('#c45d4a65',3.8,.05,1.1);
   wash(full?'#9c3027df':'#aa3c30d4',2.92,.03,1);
   wash('#bd5546a0',1.43,-.86,.65);
   wash('#f4b39a56',.43,-1.62,.4);
  }
  ctx.restore();
  ink.dataset.chargeProgress=charge.toFixed(2);
  ink.dataset.chargeShaking=String(Boolean(shake));
 }
 function paintInk(now){
  inkFrame=0;
  if(pulse&&now-pulse.at>760)pulse=null;
  if(!active||(!press&&!pulse)){stopInk();return;}
  if(!ink){
   ink=document.createElement('canvas');
   ink.className='desk-burst-ink';
   ink.setAttribute('aria-hidden','true');
   (scene.closest('.page-surface')??scene.parentElement).append(ink);
  }
  const ctx=ink.getContext('2d');
  if(!ctx){stopInk();return;}
  const ratio=Math.min(1.5,devicePixelRatio||1),w=Math.round(ink.clientWidth*ratio),h=Math.round(ink.clientHeight*ratio);
  if(ink.width!==w||ink.height!==h){ink.width=w;ink.height=h;}
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.setTransform(ratio,0,0,ratio,0,0);
  if(pulse&&!reduced.matches){
   impactWash(IMPACT+Math.max(0,now-pulse.at),ctx,[pulse.x,pulse.y],pulse.scale);
   ink.dataset.burstScale=(pulse.scale*(1+.95*impactCharge)).toFixed(2);
  }
  if(press)chargeRing(ctx,press,chargeFor(now-press.at),now);
  else{
   delete ink.dataset.chargeProgress;
   delete ink.dataset.chargeShaking;
  }
  wakeInk();
 }
 function scatterAgain(gesture,heldMs){
  const box=scene.getBoundingClientRect();
  if(!box.width||!box.height)return;
  // Convert viewport coordinates without clamping to the desk artwork.
  const origin=[(gesture.x-box.left)/box.width*W,(gesture.y-box.top)/box.height*H];
  const from=shownPoses;
  clearTimeout(timer);cancelAnimationFrame(frame);
  const token=++run;
  const charge=chargeFor(heldMs);
  pulse=reduced.matches ? null : {
   x:gesture.x,y:gesture.y,at:performance.now(),scale:limit(box.width/W,.69,1.16)*1.22,
  };
  scene.dataset.deskBurstCount=String(Number(scene.dataset.deskBurstCount||1)+1);
  scatterAndPlay(origin,token,from,charge).catch(()=>{if(token===run)finish();});
  wakeInk();
  return true;
 }
 // Mobile WebKit can omit click on blank, non-interactive parts of the
 // page. Pointer events still give the actual tap point in those areas.
 let press;
 const drift=event=>Math.hypot(event.clientX-press.x,event.clientY-press.y);
 function cancelPress(){press=null;}
 document.addEventListener('pointerdown',event=>{
  if(active&&shownPoses&&event.isPrimary&&event.button===0){
   press={id:event.pointerId,x:event.clientX,y:event.clientY,at:performance.now()};
   wakeInk();
  }
 },true);
 document.addEventListener('pointermove',event=>{
  if(press?.id===event.pointerId&&drift(event)>12)cancelPress();
 },true);
 document.addEventListener('pointercancel',event=>{
  if(press?.id===event.pointerId)cancelPress();
 },true);
 document.addEventListener('pointerup',event=>{
  if(press?.id!==event.pointerId)return;
  if(!active||!shownPoses||drift(event)>12){cancelPress();return;}
  const gesture=press;press=null;
  scatterAgain(gesture,performance.now()-gesture.at);
 },true);
 document.addEventListener('contextmenu',event=>{if(active&&shownPoses)event.preventDefault();},true);
 addEventListener('blur',cancelPress);
 document.addEventListener('click',event=>{
  if(!active||!shownPoses||event.detail===0)return;
  event.preventDefault();event.stopPropagation();
 },true);
 button.hidden=false;
 button.addEventListener('click',event=>{
  if(active)return;
  clicks+=1;scene.dataset.deskClicks=String(clicks);
  if(clicks===10){
   shake?.cancel();
   const box=scene.getBoundingClientRect();
   const origin=event.detail>0&&box.width&&box.height
    ? [limit((event.clientX-box.left)/box.width*W,0,W),limit((event.clientY-box.top)/box.height*H,0,H)]
    : [W/2,395];
   launch(origin);return;
  }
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
