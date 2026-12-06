import { datasets } from './store.mjs';
import { campaign, jobs } from './campaign.mjs';
import { fmt, seconds, planQuery, stateAt, runWorkload, routesFor, workloadFloor } from './model.mjs';
import { take, makeStoreView, makeBeltView, makeHardwareView, queueRows } from './board.mjs';

export function mount(root){
  if(!root||root.dataset.mounted!==undefined)return;
  root.dataset.mounted='';
  const question=take(root,'question'),belt=take(root,'belt'),hardware=take(root,'hardware'),op=take(root,'op');
  const result=take(root,'result'),score=take(root,'score'),next=take(root,'next'),hint=take(root,'next-hint');
  const workload=take(root,'workload'),optionsBar=take(root,'options');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const schema=makeStoreView(root),beltView=makeBeltView(root),renderMachine=makeHardwareView(root);
  const optionButtons=[...root.querySelectorAll('[data-option]')],lanes=[...root.querySelectorAll('[data-lane]')];
  let level=0, settings={}, seen=new Map(), cache=null, cutoff=100, frame=0, generation=0;
  let drag=null, draggingFrame=0, clickBlocked=false, selected=null;
  let queue=[...jobs],routeIndex={},attempts=[],best=Infinity,target;
  const optsFor=[
    [],[],[],['half'],['early','project'],['early'],['pin'],[],
  ];
  const current=()=>campaign[level];
  const spec=()=>level===6?{...current(),query:{...current().query,cutoff}}:current();
  function stop(){
    generation++;cancelAnimationFrame(frame);beltView.cleanup();
    endDrag();
  }
  function focus(node){node.focus({preventScroll:true});node.scrollIntoView({block:'nearest'});}
  function setOptions(){
    const enabled=optsFor[level];
    optionsBar.hidden=!enabled.length;
    for(const button of optionButtons){
      const key=button.dataset.option;
      button.hidden=!enabled.includes(key);
      button.setAttribute('aria-pressed',String(Boolean(settings[key])));
      if(key==='early')button.textContent=level===5?'Filter before join':'Keep West rows first';
    }
    const control=take(root,'cutoff');
    control.hidden=level!==6;
    control.textContent='Change cutoff to $'+(cutoff===100?125:100);
  }

  function gateText(query){
    if(query.type==='lookup')return 'Order #'+query.id;
    if(query.type==='join')return 'Join + filter';
    if(query.type==='sort')return 'Rank by total';
    return (query.west?'West · ':'')+'Over $'+query.cutoff;
  }
  function board(job){
    schema('orders',job.query.type==='join'?'join':'query');
    take(root,'operation').textContent=gateText(job.query);
    take(root,'op-kind').textContent=({sort:'SORT',join:'JOIN',lookup:'LOOKUP'})[job.query.type]??'FILTER';
    take(root,'answer-title').textContent=job.query.type==='sort'?'Ranked orders':'Matching orders';
    if(level===7&&job.name)take(root,'prompt').textContent=job.name;
    belt.hidden=false;
    beltView.reset(datasets[job.size],level>0);
  }

  function chooseLevel(index){
    stop();level=index;seen=new Map();settings={};cache=null;cutoff=100;selected=null;
    if(level===3)settings.half=true;
    if(level===6)settings={early:true,project:true,pin:true};
    const scene=current(),final=level===7;
    const round=take(root,'round');
    round.hidden=level===0;
    round.textContent='· '+(level+1)+' / '+campaign.length+' · '+scene.title;
    take(root,'next-panel').hidden=level===0||final;
    next.hidden=true;
    hardware.hidden=level===0;
    workload.hidden=!final;
    question.disabled=false;
    take(root,'model-note').hidden=level===0;
    take(root,'prompt').textContent=scene.prompt??campaign[0].prompt;
    take(root,'question-verb').textContent='Run query →';
    take(root,'instruction').textContent=scene.hint??'';
    op.disabled=level===0||final;
    op.draggable=false;
    op.toggleAttribute('data-pickable',level>0&&!final);
    for(const lane of lanes)take(lane,'run').disabled=final;
    syncAssignment();
    setOptions();score.textContent='';result.textContent='';
    hint.textContent=scene.hint??'';
    renderMachine(null,null,null,null);
    if(level===0){belt.hidden=true;schema(null,'explore');return;}
    board(spec());
    if(final){
      question.disabled=true;
      queue=[...jobs];routeIndex={};attempts=[];best=Infinity;
      take(root,'queue-score').textContent='Start with all CPU routes to set a baseline, or make your own first plan.';
      take(root,'attempts').replaceChildren();
      drawQueue();
      take(root,'run-queue').scrollIntoView({block:'nearest'});
    }else focus(hardware.querySelector('h2'));
  }

  function milestone(plan,device){
    let key=device;
    if(level===3)key=device+'-'+!!settings.half;
    if(level===4)key=device+'-'+!!(settings.early||settings.project);
    if(level===5)key=device+'-'+!!settings.early;
    if(level===6)key=device+'-'+plan.warm+'-'+cutoff;
    seen.set(key,plan);
    let done=false,message='';
    const pair=(a,b)=>seen.has(a)&&seen.has(b);
    if(level===0){done=true;message='The answer came from Orders alone. Now assign the filter to hardware.';}
    if(level===1||level===2){
      done=pair('cpu','gpu');
      if(done)score.textContent='CPU '+seconds(seen.get('cpu').end)+' · GPU '+seconds(seen.get('gpu').end)+' simulated.';
      message=done?(level===1?'For six orders, the copy and GPU launch outweighed the extra workers.':'More rows gave the GPU workers enough to do to make up for setup.'):
        'Next: run this same filter on '+(device==='cpu'?'the GPU.':'the CPU.');
    }
    if(level===3){done=pair('gpu-true','gpu-false');
      if(done)score.textContent='Half tray: '+seen.get('gpu-true').copyCount+' copies · full tray: '+seen.get('gpu-false').copyCount+' copies.';
      message=done?'A larger batch fits more rows, reducing copies and launches.':
      device!=='gpu'?'Next: run this plan on the GPU to see batches.':settings.half?'Next: turn off Half-size batches and run on the GPU again.':'Next: turn on Half-size batches and compare.';}
    if(level===4){done=pair('gpu-true','gpu-false');
      if(done)score.textContent='Full input: '+fmt(seen.get('gpu-false').inputCells)+' cells · your smaller input: '+fmt(seen.get('gpu-true').inputCells)+' cells.';
      message=done?'You changed the number of rows or fields copied, without changing the answer.':
      device!=='gpu'?'Next: run a GPU plan so you can compare transfer costs.':settings.early||settings.project?'Next: turn both options off and compare the full transfer.':'Next: try Keep West rows first or Copy only needed fields, then run GPU again.';}
    if(level===5){done=pair('gpu-true','gpu-false')||pair('cpu-true','cpu-false');
      if(done&&pair(device+'-true',device+'-false'))score.textContent='Join first: '+fmt(seen.get(device+'-false').intermediate)+' intermediate rows · filter first: '+fmt(seen.get(device+'-true').intermediate)+' rows.';
      message=done?'Filtering before the join reduced the intermediate rows. The matched orders did not change.':
      'Next: '+(settings.early?'turn off':'turn on')+' Filter before join, and run on the same processor to compare.';}
    if(level===6){done=seen.has('gpu-true-125');message=done?'The cutoff changed, but the prepared West rows didn’t. The GPU reused its copy.':
      device==='gpu'&&cache&&cutoff===100?'Next: change the cutoff to $125, then run GPU again.':'Next: keep West rows on GPU, run at $100, then change the cutoff to $125.';}
    take(root,'next-panel').hidden=false;
    hint.textContent=message;
    next.hidden=!done;
    next.textContent=(current().next??'Continue')+' →';
    if(done&&matchMedia('(max-width:580px)').matches)next.scrollIntoView({block:'nearest'});
  }

  function play(job,device,plan,done,multiplier=1,context=''){
    const token=++generation;
    board(job);
    result.textContent=context||'';
    score.textContent='';
    if(level>0){
      renderMachine(device,null,cache,plan);
      take(root,'instruction').textContent=(job.query.type==='sort'?'Sort':'Filter')+' assigned to '+device.toUpperCase()+'. Follow the highlighted step.';
    }
    const finish=()=>{
      const stable=stateAt(plan,plan.end);
      beltView.draw(stable,false,false);
      if(job.query.type==='sort')beltView.rank(plan.ids);
      if(level>0){
        cache=plan.nextCache;
        take(root,'instruction').textContent=device.toUpperCase()+' finished. '+(level===7?'See the job results in the queue.':'See the next action below.');
        renderMachine(device,stable,cache,plan,true);
      }
      result.textContent=job.query.type==='lookup'?(plan.total?'Order found.':'Order not found.'):job.query.type==='sort'?fmt(plan.total)+' orders ranked. Highest total: order #'+plan.ids[0]+'.':fmt(plan.total)+' matching orders.';
      if(level>0){
        const details=[device.toUpperCase()+' · '+seconds(plan.end)+' simulated'];
        if(plan.warm)details.push('no new copy');
        else if(plan.copyCount)details.push(plan.copyCount+' '+(plan.copyCount===1?'copy':'copy batches')+' · '+fmt(plan.inputCells)+' cells sent');
        if(plan.intermediate!==null)details.push(fmt(plan.intermediate)+' joined rows before counting');
        score.textContent=details.join(' · ');
      }
      done();
    };
    if(motion.matches){finish();return;}
    const draw=time=>{
      const state=stateAt(plan,time);
      beltView.draw(state,device==='observe',true);
      if(level>0)renderMachine(device,state,cache,plan);
    };
    let previous=null, time=0;
    draw(0);
    const tick=now=>{
      if(token!==generation||!root.isConnected)return;
      if(previous!==null)time+=Math.min(45,Math.max(0,now-previous))*multiplier;
      previous=now;
      if(time>=plan.end||motion.matches){finish();return;}
      draw(time);
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
  }

  function syncAssignment(running=false) {
    for(const lane of lanes){
      const chosen=lane.dataset.lane===selected&&level>0&&level<7;
      const selector=take(lane,'run'), execute=take(lane,'execute');
      selector.setAttribute('aria-pressed',String(chosen));
      take(lane,'lane-action').textContent=chosen?'Selected':'Choose →';
      execute.hidden=!chosen;
      execute.disabled=running;
    }
    if(level>0&&level<7)take(root,'question-verb').textContent=selected?'Run on '+selected.toUpperCase()+' →':'Choose a processor ↓';
  }
  function assign(device,{ direct=false }={}){
    if(level===0||level===7)return;
    stop();selected=device;next.hidden=true;
    board(spec());score.textContent='';result.textContent='';
    renderMachine(device,null,cache,null);
    syncAssignment();
    take(root,'instruction').textContent='Filter assigned to '+device.toUpperCase()+'. Press Run query in that lane.';
    hint.textContent='Next: run the assigned query.';
    if(direct)focus(take(lanes.find(lane=>lane.dataset.lane===device),'execute'));
  }
  function run(device){
    if(level===7||level>0&&device!==selected)return;
    stop();next.hidden=true;
    if(level>0)syncAssignment(true);
    const job=spec();
    const plan=planQuery(job,{...settings,device},cache);
    if(level>0)hint.textContent='Running on '+device.toUpperCase()+'…';
    play(job,device,plan,()=>{syncAssignment();milestone(plan,device);});
    belt.scrollIntoView({block:'nearest'});
  }
  for(const card of root.querySelectorAll('[data-entity]')){
    card.disabled=false;
    card.onclick=()=>schema(card.dataset.entity,'explore');
  }
  question.onclick=()=>{
    if(level===0)run('observe');
    else if(selected)run(selected);
    else if(level<7)focus(take(lanes[0],'run'));
  };
  next.onclick=()=>chooseLevel(level+1);
  function targetAt(x,y){
    return document.elementFromPoint(x,y)?.closest('[data-lane]');
  }
  function placeGhost(){
    if(!drag?.ghost)return;
    drag.ghost.style.transform='translate('+drag.x+'px,'+drag.y+'px) translate(-50%,-50%)';
    const hit=targetAt(drag.x,drag.y);
    for(const lane of lanes)lane.toggleAttribute('data-drop',lane===hit);
  }
  function pan(){
    if(!drag?.ghost)return;
    const speed=drag.y>innerHeight-46?8:drag.y<38?-8:0;
    if(speed){window.scrollBy(0,speed);placeGhost();}
    draggingFrame=requestAnimationFrame(pan);
  }
  function endDrag(){
    const active=drag;
    drag=null;
    cancelAnimationFrame(draggingFrame);
    active?.ghost?.remove();
    root.removeAttribute('data-dragging');
    for(const lane of lanes)lane.removeAttribute('data-drop');
    if(active&&op.hasPointerCapture(active.id))op.releasePointerCapture(active.id);
    return active;
  }
  op.onclick=()=>{
    if(clickBlocked)return;
    focus(take(lanes[0],'run'));
  };
  op.onpointerdown=event=>{
    if(level===0||level===7||event.button!==0||drag)return;
    clickBlocked=false;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY};
    op.setPointerCapture(event.pointerId);
  };
  op.onpointermove=event=>{
    if(drag?.id!==event.pointerId)return;
    drag.x=event.clientX;drag.y=event.clientY;
    if(!drag.ghost&&Math.hypot(drag.x-drag.startX,drag.y-drag.startY)>8){
      const ghost=document.createElement('span');
      ghost.className='qm-drag-chip';
      ghost.textContent=take(root,'operation').textContent;
      ghost.setAttribute('aria-hidden','true');
      document.body.append(ghost);drag.ghost=ghost;
      root.dataset.dragging='';
      take(root,'instruction').textContent='Drop the filter on CPU or GPU.';
      draggingFrame=requestAnimationFrame(pan);
    }
    placeGhost();
  };
  op.onpointerup=event=>{
    if(drag?.id!==event.pointerId)return;
    const hit=drag.ghost?targetAt(event.clientX,event.clientY):null;
    clickBlocked=Boolean(drag.ghost);
    endDrag();
    if(hit)assign(hit.dataset.lane,{direct:true});
    else if(clickBlocked)take(root,'instruction').textContent=current().hint??'';
    setTimeout(()=>{clickBlocked=false;},0);
  };
  op.onpointercancel=()=>{endDrag();take(root,'instruction').textContent=current().hint??'';};
  for(const lane of lanes){
    const id=lane.dataset.lane;
    take(lane,'run').onclick=()=>assign(id,{direct:true});
    take(lane,'execute').onclick=()=>run(id);
  }
  for(const button of optionButtons)button.onclick=()=>{
    stop();
    const key=button.dataset.option;
    settings[key]=!settings[key];setOptions();
    board(spec());renderMachine(selected,null,cache,null);syncAssignment();score.textContent='';result.textContent='';
    hint.textContent='Plan updated. Assign the filter or run it in the selected lane.';
  };
  take(root,'cutoff').onclick=()=>{
    stop();cutoff=cutoff===100?125:100;setOptions();
    board(spec());renderMachine(selected,null,cache,null);syncAssignment();score.textContent='';result.textContent='';
    take(root,'operation').textContent=gateText(spec().query);
    hint.textContent='New question: West orders over $'+cutoff+'. Run on the GPU again.';
  };
  take(root,'evict').onclick=()=>{
    if(root.hasAttribute('data-queue-running'))return;
    stop();cache=null;renderMachine(selected,null,null,null);syncAssignment();score.textContent='GPU copy removed. The original orders are still in system memory.';
  };

  const list=take(root,'jobs');
  function drawQueue(){
    queueRows(list,queue,routeIndex,i=>{
      [queue[i-1],queue[i]]=[queue[i],queue[i-1]];drawQueue();
      const moved=list.children[i-1];(moved.querySelector('button:enabled')??moved.querySelector('select')).focus();
    });
  }
  take(root,'run-queue').onclick=()=>{
    stop();cache=null;
    const queueButton=take(root,'run-queue');
    const plans=Object.fromEntries(queue.map(job=>[job.id,routesFor(job)[routeIndex[job.id]??0]]));
    const evaluated=runWorkload(queue,plans);
    target??=workloadFloor(jobs);
    queueButton.disabled=true;root.dataset.queueRunning='';
    for(const control of list.querySelectorAll('button,select'))control.disabled=true;
    const status=take(root,'queue-score');
    let n=0;
    const nextJob=()=>{
      if(n===evaluated.records.length){
        best=Math.min(best,evaluated.total);
        attempts.unshift({time:evaluated.total,order:queue.map(job=>job.name).join(' → ')});
        status.textContent='All 5 answers correct · '+seconds(evaluated.total)+' total · best '+seconds(best)+'. '+(best===target?'Fastest schedule in this model.':'Fastest possible with these controls: '+seconds(target)+'. Try keeping the West copy or moving the dashboards together.');
        const ledger=take(root,'attempts');
        ledger.replaceChildren(...attempts.slice(0,4).map(entry=>{const li=document.createElement('li');li.textContent=seconds(entry.time)+' · '+entry.order;return li;}));
        queueButton.disabled=false;root.removeAttribute('data-queue-running');
        for(const [i,row] of [...list.children].entries()){
          row.querySelector('select').disabled=false;row.querySelector('button').disabled=i===0;
        }
        status.scrollIntoView({block:'nearest'});
        return;
      }
      const {job,plan}=evaluated.records[n++];
      status.textContent='Running '+n+' / '+evaluated.records.length+': '+job.name;
      const cell=list.querySelector('[data-job-state='+job.id+']');
      cell.textContent='Running…';
      play(job,plan.device,plan,()=>{
        cell.textContent='✓ '+plan.total+' '+(job.query.type==='lookup'?'found':job.query.type==='sort'?'ranked':'matched')+' · '+seconds(plan.end)+(plan.warm?' · reused GPU copy':'');
        nextJob();
      },4.5,job.name);
    };
    for(const node of list.querySelectorAll('[data-job-state]'))node.textContent='Queued';
    nextJob();
  };
  take(root,'reset').onclick=()=>{
    take(root,'run-queue').disabled=false;root.removeAttribute('data-queue-running');
    chooseLevel(0);
    focus(question);
  };
  chooseLevel(0);
}
if(typeof document!=='undefined')mount(document.querySelector('[data-query-lab]'));
