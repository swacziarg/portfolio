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
 const W=800,H=533, WAIT=5000, FLIP=1060, IMPACT=.138;
 const scale=canvas.width/W;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let clicks=0, pieces, shards, impactPoint, assemblyLength, active=false, frame, timer, shake, run=0, art;
 const clip=(n)=>Math.max(0,Math.min(1,n));
 const ease=(n)=>{n=clip(n);return n*n*(3-2*n);};
 const mix=(a,b,t)=>a+(b-a)*t;
 const limit=(value,min,max)=>Math.max(min,Math.min(max,value));
 function cubic([a,b,c,d],t){
  const q=1-t,aa=q*q*q,bb=3*q*q*t,cc=3*q*t*t,dd=t*t*t;
  return [a[0]*aa+b[0]*bb+c[0]*cc+d[0]*dd,a[1]*aa+b[1]*bb+c[1]*cc+d[1]*dd];
 }
 const elbows=[.61,.70,.54,.63];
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
    shards.push({
     parent:p,w,h,layer,ox,oy,group,baseEnd:endBase,home:[homeX,homeY,0,1,1],
     launch:60+(rand()*.36+rand()*.64)*86,
     area,color:palettes[group],spin:(rand()>.5?1:-1)*(1.3+rand()*2.25),
    });
   }
  }
 }
 function planMotion(origin){
  impactPoint=origin;
  const [impactX,impactY]=origin;
  let seed=207633;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  scene.dataset.deskImpact=origin.map(Math.round).join(',');
  // Each cut gets its own landing zone; colors spread across the whole sheet.
  const spots=[];
  for(let y=0;y<5;y++)for(let x=0;x<8;x++){
   spots.push([40+x*102+(rand()-.5)*37+(y%2?12:-10),161+y*79+(rand()-.5)*38]);
  }
  const balance=[0,0,0,0];
  const average=shards.reduce((sum,p)=>sum+p.area,0)/4;
  const quadrant=(x,y)=>(x>=W*.5?1:0)+(y>=H*.60?2:0);
  for(const [i,p] of [...shards].sort((a,b)=>b.area-a.area).entries()){
   const [hx,hy]=p.home;
   let choice=0, best=-Infinity;
   for(const [j,[x,y]] of spots.entries()){
    const distance=Math.hypot(x-hx,(y-hy)*1.16);
    // Let a few bits stay close, but most should be thrown clear of their object.
    const region=quadrant(x,y);
    const load=balance[region]/average;
    const awayX=hx-impactX,awayY=hy-impactY,awayLength=Math.hypot(awayX,awayY)||1;
    const outward=((x-hx)*awayX+(y-hy)*awayY)/awayLength;
    const score=Math.min(400,distance)*.49+outward*.48+(rand()-.5)*88-152*load-(i%6===2?distance*.45:0);
    if(score>best){choice=j;best=score;}
   }
   const [sx,sy]=spots.length?spots.splice(choice,1)[0]:[W*rand(),180+290*rand()];
   const margin=Math.min(62,Math.hypot(p.w,p.h)*.38+8);
   const ex=limit(sx,margin,W-margin),ey=limit(sy,139+margin*.56,H-margin);
   balance[quadrant(ex,ey)]+=p.area;
   const angle=p.baseEnd[2]+(rand()-.5)*2.48;
   p.end=[ex,ey,angle,p.baseEnd[3]*.88,p.baseEnd[4]*.88];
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
  // One impact propagates across the tabletop in a few frames, not through separate beats.
  for(const p of shards){
   const distance=Math.hypot((p.home[0]-impactX)*.85,(p.home[1]-impactY)*.64);
   p.release=IMPACT+Math.min(.047,distance*.000115)+rand()*.008;
   p.detachPose=childPose(tip(p.parent,p.group,p.release),p.ox,p.oy);
   const [x,y]=p.detachPose;
   const [ex,ey]=p.end;
   const dx=x-impactX,dy=y-impactY,length=Math.hypot(dx,dy)||1;
   const kick=94+p.launch*.87;
   const ox=length<10?Math.sign(ex-impactX):dx/length;
   const oy=length<10?-1:dy/length;
   const c1=[limit(x+ox*kick,9,W-9),limit(y+oy*kick,99,H-12)];
   const c2=[mix(x,ex,.77),limit(ey-(p.group===0?28:44),114,H-14)];
   p.blast=[[x,y],c1,c2,[ex,ey]];
   const flightDistance=Math.hypot(ex-x,ey-y);
   p.land=Math.min(.92,p.release+.39+flightDistance*.00015+rand()*.104);
   p.reboundX=(p.end[0]>p.detachPose[0]?1:-1)*(2+rand()*5);
   p.reboundY=4+rand()*11;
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
    const distance=Math.hypot(p.home[0]-p.end[0],p.home[1]-p.end[1]);
    const travel=[192,145,148,161][group]+Math.min(70,distance*.13)+(group===0?Math.min(33,p.area*.012):0);
    p.depart=now;
    p.arrive=now+travel;
    p.order=++order;
    // Leave the joint visibly closed before the next piece even lifts.
    now=p.arrive+[38,28,27,31][group];
   });
   now+=group===0?132:104;
  }
  assemblyLength=now;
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
 function tip(p,i,t){
  const q=clip(t/IMPACT);
  // A small lean back followed by the front edge catching the desk's weight.
  const lean=Math.sin(Math.PI*q)*.12,drop=Math.pow(q,2.65);
  const jolt=ease((t-IMPACT)/.065);
  const [x,y]=p.home;
  if(i===0){
   const torque=(impactPoint[0]-W/2)/W;
   return [x-drop*torque*29,y-10*lean-27*drop+jolt*7,-lean+drop*(torque*.44-.095),1-.045*drop,Math.cos(Math.PI*(.57*drop-.34*lean))];
  }
  const lift=Math.pow(q,1.6)*(9+i*5);
  return [x+(i-2)*(13*drop-6*lean),y-lift-jolt*(3+i),-lean*.55+(i-2)*drop*.15,1,1];
 }
 function flyOut(p,t){
  if(t<=p.release)return childPose(tip(p.parent,p.group,t),p.ox,p.oy);
  const from=p.detachPose;
  const air=clip((t-p.release)/(p.land-p.release));
  const glide=1-Math.pow(1-air,1.7);
  // First tangent points away from the click; the last curves down to the landing.
  const [x,y]=cubic(p.blast,1-Math.pow(1-air,1.48));
  const roll=mix(from[2],p.end[2],glide)+p.spin*.76*air*(1-air)*4;
  const shape=ease(air/.77);
  if(t<p.land)return [x,y,roll,mix(from[3],p.end[3],shape),mix(from[4],p.end[4],shape)];
  const settle=clip((t-p.land)/(1-p.land));
  const bounce=Math.abs(Math.sin(settle*Math.PI*2))*Math.pow(1-settle,2.4);
  return [p.end[0]+bounce*p.reboundX,p.end[1]-bounce*p.reboundY,p.end[2]+bounce*p.spin*.12,p.end[3],p.end[4]];
 }
 function impactWash(t){
  const age=(t-IMPACT)/.36;
  if(age<0||age>=1)return;
  const [x,y]=impactPoint, r=14+108*(1-Math.pow(1-age,2.25));
  const fall=Math.pow(1-age,1.48);
  g.save();
  g.translate(x,y);
  // One localized ochre-and-cream wash, with dry pigment kicked out along the rim.
  if(age<.47){
   g.globalAlpha=Math.sin(Math.PI*clip(age/.47))*.50;
   const heat=g.createRadialGradient(0,0,1,0,0,r*.52);
   heat.addColorStop(0,'#fff3c9');heat.addColorStop(.46,'#f3bb5d');heat.addColorStop(1,'#f3bb5d00');
   g.fillStyle=heat;g.fillRect(-r,-r,r*2,r*2);
  }
  for(let i=0;i<25;i++){
   const angle=i*Math.PI*2/25+Math.sin(i*8.4)*.14;
   const c=Math.cos(angle),d=Math.sin(angle);
   const f=.62+.38*Math.pow(Math.cos(i*7.68),2);
   const inner=r*(.16+age*.37)*f,outer=r*f+8*(1-age);
   const width=(2.5+(i%5)*1.18)*(1-age*.71);
   const lift=-11*age;
   g.globalAlpha=fall*(i%4===0?.9:.60);
   g.fillStyle=['#7f4624','#b76b29','#e7a454','#ffe5a2','#a26530'][i%5];
   g.beginPath();
   g.moveTo(c*inner+d*width*.3,d*inner-c*width*.3+lift);
   g.lineTo(c*(inner+outer)*.50-d*width,d*(inner+outer)*.50+c*width+lift);
   g.lineTo(c*outer+d*width*.2,d*outer-c*width*.2+lift);
   g.lineTo(c*(inner+outer)*.59+d*width*.32,d*(inner+outer)*.59-c*width*.32+lift);
   g.closePath();g.fill();
  }
  const ring=17+140*age;
  for(let j=0;j<8;j++){
   g.globalAlpha=fall*(j%2?.52:.33);
   g.strokeStyle=j%2?'#9b572b':'#e7aa56';g.lineWidth=j%2?2.6:1.6;
   g.lineCap='round';
   g.beginPath();g.ellipse(0,-4,ring*(.92+j%3*.07),ring*.53,0,j*.81,j*.81+.20+(j%3)*.07);g.stroke();
  }
  g.restore();
 }
 function flip(t){
  clear();
  if(t<IMPACT){for(const [i,p] of pieces.entries())piece(p,tip(p,i,t));return;}
  const shock=clip((t-IMPACT)/.19);
  const kick=(1-shock)*Math.sin(Math.PI*shock*2)*.029;
  g.save();g.translate(impactPoint[0],impactPoint[1]);g.scale(1+kick,1+kick);g.translate(-impactPoint[0],-impactPoint[1]);
  for(const p of shards)piece(p,flyOut(p,t));
  g.restore();
  impactWash(t);
 }
 function seatMark(p,age){
  if(age<0||age>=88)return;
  const fading=1-age/88;
  const [x,y]=p.home;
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
  const elapsed=t*assemblyLength;
  for(const p of shards){
   if(elapsed<p.depart){piece(p,p.end);continue;}
   if(elapsed>=p.arrive){seated.push(p);continue;}
   const phase=clip((elapsed-p.depart)/(p.arrive-p.depart));
   const [x,y]=flightAt(p,phase);
   moving.push({p,pose:dockPose(p,x,y,phase),phase});
  }
  for(const p of seated)piece(p,p.home);
  for(const p of seated)seatMark(p,elapsed-p.arrive);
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
  if(scene.dataset.deskDocked!==String(seated.length))scene.dataset.deskDocked=String(seated.length);
  if(scene.dataset.deskAirborne!==String(moving.length))scene.dataset.deskAirborne=String(moving.length);
  const chapter=moving.length?pieces[moving[0].p.group].key:'';
  if(scene.dataset.deskChapter!==chapter)scene.dataset.deskChapter=chapter;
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
   scene.dataset.deskDocked='0';
   set('assembling');status.textContent='Putting the desk back together.';
   animate(assemblyLength,rebuild,finish,token);
  },WAIT);
 }
 async function launch(origin){
  active=true;
  button.setAttribute('aria-disabled','true');
  const token=++run;
  try{
   if(!pieces){await image.decode();if(token!==run)return;makeSprites();}
   else if(token!==run)return;
   planMotion(origin);
  }catch{finish();return;}
  shake?.cancel();
  // Start with the exact illustration so the first frame cannot jump.
  clear();g.drawImage(art,0,0);canvas.hidden=false;nav.inert=true;
  if(reduced.matches)fallApart(token);
  else {set('flipping');animate(FLIP,flip,()=>fallApart(token),token);}
 }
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
