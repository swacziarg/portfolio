import { make } from './board.mjs';

const floorNS='http://www.w3.org/2000/svg';
const floorStates=['idle','copy','work','ssd','return','done','resident'];
const floorBands={
  cpu:{center:93,lanes:[68,93,118],dock:258},
  gpu:{center:226,lanes:[178,190,202,214,226,238,250,262,274],dock:258},
};
const floorWidth=800,floorHeight=310;
const ramDock={exit:146,y:149,bend:200};
const ramPath=(y,end)=>`M${ramDock.exit} ${ramDock.y}C164 ${ramDock.y} 182 ${y} ${ramDock.bend} ${y}H${end}`;
function ramPoint(progress,y,end){
  const x=floorInterpolate(ramDock.exit,end,progress);
  const bend=Math.min(1,(x-ramDock.exit)/(ramDock.bend-ramDock.exit));
  return [x,floorInterpolate(ramDock.y,y,floorEase(bend))];
}
const floorPalette={cpu:'#316479',gpu:'#32614c'};
const floorInterpolate=(a,b,t)=>a+(b-a)*t;
const floorEase=t=>t*t*(3-2*t);
function floorShape(name,attrs={},label){
  const node=document.createElementNS(floorNS,name);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));
  if(label)node.textContent=label;
  return node;
}

export function makeFactoryFloor(){
  const node=make('figure','qm-real-floor');
  const diagram=make('div','qm-floor-diagram');
  diagram.setAttribute('role','img');
  diagram.setAttribute('aria-label','One system RAM dock feeds the CPU belt directly and sends a shuttle to GPU memory. Data already in GPU memory starts at the GPU belts.');
  const art=floorShape('svg',{viewBox:`0 0 ${floorWidth} ${floorHeight}`,preserveAspectRatio:'none','aria-hidden':true});
  const path=(d,cls)=>floorShape('path',{d,class:cls});
  const rect=(x,y,width,height,cls,rx=0)=>floorShape('rect',{x,y,width,height,class:cls,rx});
  const circle=(cx,cy,r,cls)=>floorShape('circle',{cx,cy,r,class:cls});
  const graphics={};
  const info={};
  const stats=make('figcaption','qm-floor-stats');
  const explanation=make('p','qm-floor-extra');
  explanation.hidden=true;
  diagram.append(art);
  node.append(diagram,stats,explanation);
  function pin(text,x,y,cls){
    const tag=make('span','qm-floor-tag '+cls,text);
    tag.style.left=x/floorWidth*100+'%';tag.style.top=y/floorHeight*100+'%';
    tag.setAttribute('aria-hidden','true');
    diagram.append(tag);
    return tag;
  }

  art.append(
    rect(5,5,790,300,'qm-floor-shell',8),
    rect(16,27,768,114,'qm-floor-bay qm-floor-blue',6),
    rect(16,151,768,145,'qm-floor-bay qm-floor-green',6),
    path('M29 145H770','qm-floor-hall'),
  );

  for(const device of ['cpu','gpu']){
    const band=floorBands[device],{center,dock}=band;
    const g=floorShape('g',{'data-floor-lane':device});
    g.style.setProperty('--floor-lane',floorPalette[device]);
    const machineTop=band.lanes[0]-10,machineBottom=band.lanes.at(-1)+10;
    g.append(
      rect(291,machineTop,274,machineBottom-machineTop,'qm-floor-machine',5),
      path(`M302 ${machineTop+4}H554 M302 ${machineBottom-4}H554`,'qm-floor-beam'),
      circle(297,machineTop+5,2.6,'qm-floor-bolt'),circle(559,machineTop+5,2.6,'qm-floor-bolt'),
      rect(649,center-19,60,38,'qm-floor-outlet',4),
      path(`M661 ${center-11}H700 M661 ${center-6}H700 M661 ${center+6}H700 M661 ${center+11}H700`,'qm-floor-door'),
      path(`M599 ${center}H680`,'qm-floor-rail'),
      path(`M599 ${center}H680`,'qm-floor-stencil'),
    );
    const rails=[],chips=[];
    for(const [i,y] of band.lanes.entries()){
      const d=`M${dock} ${center}C275 ${center} 282 ${y} 302 ${y}H555C573 ${y} 582 ${center} 599 ${center}`;
      const rail=path(d,'qm-floor-rail');
      rails.push(rail);
      g.append(rail,path(d,'qm-floor-stencil'));
      const chip=floorShape('g',{class:'qm-floor-chip','data-job-chip':i});
      chip.append(rect(-10,-4.4,20,8.8,'',2),path('M-5 -1H4 M-5 1H1','qm-floor-chip-lines'));
      chip.style.display='none';
      chips.push(chip);
    }
    const port=circle(dock,center,6,'qm-floor-junction');
    const stack=rect(-9,-6,18,12,'qm-floor-unified-cargo',2);
    stack.style.display='none';
    g.append(port,circle(599,center,6,'qm-floor-junction'),stack,...chips);

    let bus=null,cargo=null,ssd=null,mark=null;
    if(device==='gpu'){
      const road=path(ramPath(center,dock),'qm-floor-road');
      road.setAttribute('data-copy-road','');
      const dash=path(ramPath(center,dock),'qm-floor-road-dash');
      g.insertBefore(road,port);g.insertBefore(dash,port);
      bus=floorShape('g',{class:'qm-floor-bus','data-copy-bus':''});
      cargo=rect(-23,-8,0,10,'qm-floor-cargo-fill',1);
      bus.append(
        rect(-27,-13,49,24,'qm-floor-bus-body',4),
        rect(12,-9,16,20,'qm-floor-bus-body',5),
        rect(14,-7,10,7,'qm-floor-bus-glass',1),
        rect(-23,-8,32,10,'qm-floor-cargo-bed',1),
        cargo,
        path('M-15 -7V1 M-7 -7V1 M1 -7V1','qm-floor-cargo-lines'),
        circle(-16,10,5,'qm-floor-wheel'),circle(17,10,5,'qm-floor-wheel'),
        circle(27,4,1.5,'qm-floor-headlight'),
      );
      bus.style.display='none';
      ssd=floorShape('g',{class:'qm-floor-storage'});
      ssd.append(
        path('M599 226Q611 286 648 286H746','qm-floor-spill-path'),
        rect(718,269,43,25,'qm-floor-disk',3),
        path('M724 276H754 M724 281H754 M724 286H740','qm-floor-disk-grille'),
      );
      mark=rect(-8,-4,16,8,'qm-floor-spill-mark',2);
      ssd.append(mark);ssd.style.display='none';
      g.append(ssd,bus);
    }else{
      g.insertBefore(path(ramPath(center,dock),'qm-floor-rail qm-floor-direct'),port);
      g.insertBefore(path(ramPath(center,dock),'qm-floor-stencil qm-floor-direct-stencil'),port);
    }
    art.append(g);
    const tag=pin(device.toUpperCase(),45,device==='cpu'?43:183,'qm-floor-device qm-floor-device-'+device);
    const dockTag=device==='gpu'?pin('GPU memory',258,device==='cpu'?43:164,'qm-floor-dock'):null;
    const diskTag=device==='gpu'?pin('SSD',738,252,'qm-floor-disk-label'):null;
    if(diskTag)diskTag.hidden=true;
    const cargoTag=device==='gpu'?pin('',380,286,'qm-floor-load'):null;
    if(cargoTag)cargoTag.hidden=true;
    pin('Out',680,device==='cpu'?55:184,'qm-floor-out-tag');

    const stat=make('div','qm-floor-stat');
    const status=make('span','qm-floor-status','Ready');
    const done=make('span','qm-floor-throughput','0 done');
    const title=make('strong','',device.toUpperCase());
    stat.dataset.floorStat=device;
    stat.append(title,status,done);
    stats.append(stat);
    const accessibleLoad=make('span','qm-floor-accessible-load');
    accessibleLoad.hidden=true;
    stat.append(accessibleLoad);
    graphics[device]={g,rails,chips,stack,bus,cargo,cargoTag,accessibleLoad,ssd,mark,tag,dockTag,diskTag,band};
    info[device]={status,done,prevStatus:null,prevCount:null,prevPhase:null,prevActive:null};
  }

  const ramGroup=floorShape('g',{'data-system-ram-dock':''});
  ramGroup.append(
    rect(23,125,124,48,'qm-floor-ram-house',5),
    path('M31 132H136 M31 166H136','qm-floor-ram-seam'),
    circle(146,149,4,'qm-floor-junction'),
  );
  art.insertBefore(ramGroup,graphics.cpu.g);
  pin('System RAM',82,149,'qm-floor-ram-label');
  const hide=(el,hidden)=>{if(el&&el.style.display!==(hidden?'none':''))el.style.display=hidden?'none':'';};
  const translate=(el,x,y)=>el.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)})`);
  function paint(data={}){
    for(const device of ['cpu','gpu']){
      const frame=data[device]??{},state=info[device],view=graphics[device];
      const kind=floorStates.includes(frame.phase)?frame.phase:'idle';
      const t=Math.max(0,Math.min(1,Number(frame.progress)||0));
      const active=kind==='work'?Math.min(view.chips.length,Math.floor(Number(frame.active)||0)):0;
      const count=Number(frame.complete)||0;
      const label=frame.label??'Ready';
      if(state.prevPhase!==kind){
        state.prevPhase=kind;
        view.g.dataset.floorPhase=kind;
        hide(view.bus,kind!=='copy');
        if(kind!=='copy'&&view.cargoTag)view.cargoTag.hidden=true;
        view.accessibleLoad.hidden=kind!=='copy';
        hide(view.stack,kind!=='return'&&kind!=='resident');
        hide(view.ssd,kind!=='ssd');
        if(view.diskTag)view.diskTag.hidden=kind!=='ssd';
      }
      if(view.dockTag){
        const resident=kind==='resident'||frame.resident===true;
        if(state.prevResident!==resident){state.prevResident=resident;view.dockTag.toggleAttribute('data-resident',resident);}
      }
      if(state.prevActive!==active){
        state.prevActive=active;
        view.rails.forEach((rail,i)=>{
          rail.toggleAttribute('data-loaded',i<active);
          hide(view.chips[i],i>=active);
        });
      }
      if(state.prevStatus!==label){state.prevStatus=label;state.status.textContent=label;}
      if(state.prevCount!==count){state.prevCount=count;state.done.textContent=count+' done';}
      const {center,dock,lanes}=view.band;
      if(kind==='copy'&&view.bus){
        const [x,y]=ramPoint(floorEase(t),center,dock);
        view.bus.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(1.28 1)`);
        const load=Number(frame.load),capacity=Number(frame.capacity);
        const valid=Number.isFinite(load)&&load>=0&&Number.isFinite(capacity)&&capacity>0;
        const trip=frame.trips>1?`Trip ${frame.trip}/${frame.trips} · `:'';
        const copyText=valid?`${trip}${load} / ${capacity} ${frame.unit??'rows'}`:'';
        if(state.prevLoad!==copyText){
          state.prevLoad=copyText;
          view.cargoTag.textContent=copyText;
          view.accessibleLoad.textContent=valid?`Shuttle payload and limit: ${copyText}.`:'';
          view.cargo.setAttribute('width',String(valid?Math.min(32,32*load/capacity):0));
        }
        view.cargoTag.hidden=!valid;
        view.accessibleLoad.hidden=!valid;
      }
      if(kind==='return')translate(view.stack,floorInterpolate(596,677,floorEase(t)),center);
      if(kind==='resident')translate(view.stack,dock,center);
      if(kind==='ssd'&&view.mark){
        const out=t<.5,p=out?t*2:(1-t)*2;
        translate(view.mark,floorInterpolate(598,738,p),floorInterpolate(center,286,floorEase(p)));
      }
      for(let i=0;i<active;i++){
        const y=lanes[i],cursor=Math.max(0,Math.min(1,t+(i%3-1)*.036));
        // CPU orders stream directly from the same RAM dock used by the shuttle.
        const feed=device==='cpu'?.23:0;
        if(cursor<feed){
          translate(view.chips[i],...ramPoint(cursor/feed,center,dock));
          continue;
        }
        const p=(cursor-feed)/(1-feed);
        const xx=p<.2?floorInterpolate(dock,302,p/.2):p>.81?floorInterpolate(555,599,(p-.81)/.19):floorInterpolate(302,555,(p-.2)/.61);
        const yy=p<.2?floorInterpolate(center,y,floorEase(p/.2)):p>.81?floorInterpolate(y,center,floorEase((p-.81)/.19)):y;
        translate(view.chips[i],xx,yy);
      }
    }
    const caption=data.caption??'';
    if(explanation.textContent!==caption){explanation.textContent=caption;explanation.hidden=!caption;}
  }
  paint();
  return {node,paint};
}
