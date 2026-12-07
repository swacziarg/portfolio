import { datasets } from './store.mjs';
import { basic, west, lessons, jobs } from './campaign.mjs';
import { fmt, costs, planQuery, runWorkload, routesFor, workloadFloor, smallQueryMoments, compareScanCosts } from './model.mjs';
import { take, make, duration, drawStore, drawCard, drawJob, queueRows, makeDemonstration, comparisonTrack, comparisonInput, queryParts } from './board.mjs';

import { mountWestOrders } from './lab.mjs';

export function mount(root){
  if(!root||root.dataset.mounted!==undefined)return;
  root.dataset.mounted='';
  const pages={intro:take(root,'intro'),lab:take(root,'lab'),lesson:take(root,'comparison'),game:take(root,'workload')};
  const nav=[...root.querySelectorAll('[data-mode]')];
  const hint=take(root,'model-note');
  const lessonCards=take(root,'panes');
  const question=take(root,'question');
  const reveal=take(root,'reveal');
  const example=take(root,'example');
  const demo=planQuery({size:'small',query:basic},{device:'cpu'});
  let page='intro',index=0,exampleShown=false,packSolved=false, playback=0, queue=[...jobs], settings={}, history=[], best=Infinity, floor, initial=true;

  function show(name,{focus=true}={}){
    cancelAnimationFrame(playback);
    page=name;
    take(root,'chapter').textContent={intro:'01 / 04 · Store',lab:'02 / 04 · West orders',lesson:'03 / 04 · Compare',game:'04 / 04 · Factory'}[name];
    for(const [key,node] of Object.entries(pages))node.hidden=key!==page;
    take(root,'store').hidden=page!=='intro';
    take(root,'exhibit-purpose').hidden=page!=='intro';
    nav.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===page)));
    hint.hidden=page==='intro'||page==='lab';
    take(root,'secondary-nav').hidden=!packSolved||page==='intro'||page==='lab';
    if(initial){
      initial=false;
      const assumptions=make('details','qz-assumptions');
      assumptions.append(make('summary','','Model rates'),
        make('p','',`One work group: CPU checks up to ${costs.cpuWorkers} rows for ${costs.cpuWave} ms; GPU up to ${costs.gpuWorkers} for ${costs.gpuWave} ms. A GPU batch costs ${costs.launch} ms to launch. Copy cost is ${costs.copyStart} ms setup + ${costs.copyCell} ms per cell. A full Orders row occupies four cells. Join and sort also charge for their intermediate work; ranking returns rows, not just a count.`));
      hint.after(assumptions);
    }
    root.querySelector('.qz-assumptions').hidden=page==='intro'||page==='lab';
    if(page==='lesson')prepareLesson();
    if(focus){const heading=pages[page].querySelector('h2');heading.focus({preventScroll:true});heading.scrollIntoView({block:'nearest'});}
  }
  for(const button of nav){button.disabled=false;button.onclick=()=>show(button.dataset.mode);}
  for(const card of root.querySelectorAll('[data-entity]')){
    card.disabled=false;
    card.onclick=()=>drawStore(root,card.dataset.entity,'explore');
  }
  drawStore(root,null,'explore');
  take(root,'example-source').replaceChildren(...demo.source.map(row=>{
    const tile=make('span','qz-tile','$'+row.total);tile.dataset.orderId=row.id;return tile;
  }));
  example.disabled=false;
  example.onclick=()=>{
    if(exampleShown){show('lab');return;}
    drawStore(root,'orders','query');
    const ids=new Set(demo.ids);
    for(const tile of take(root,'example-source').children)tile.toggleAttribute('data-match',ids.has(Number(tile.dataset.orderId)));
    take(root,'pass-copies').replaceChildren(...demo.source.filter(row=>ids.has(row.id)).map(row=>make('span','qz-tile','$'+row.total)));
    take(root,'example-output').hidden=false;
    take(root,'example-answer').textContent=demo.total+' orders match.';
    exampleShown=true;
    example.textContent='Next: West orders →';
  };
  mountWestOrders(pages.lab,{
    solved:()=>{packSolved=true;},
    compare:()=>{index=0;show('lesson');},
    game:()=>show('game'),
  });

  function displayToModelTime(value,checkpoints){
    for(let i=1;i<checkpoints.length;i++){
      const [until,time]=checkpoints[i];
      if(value<=until){
        const [start,previous]=checkpoints[i-1];
        return previous+(time-previous)*(value-start)/(until-start);
      }
    }
    return checkpoints.at(-1)[1];
  }
  function modelToDisplayTime(value,checkpoints){
    for(let i=1;i<checkpoints.length;i++){
      const [until,time]=checkpoints[i];
      if(value<=time){
        const [start,previous]=checkpoints[i-1];
        return start+(until-start)*(value-previous)/(time-previous);
      }
    }
    return checkpoints.at(-1)[0];
  }
  function prepareLesson(){
    const item=lessons[index];
    take(root,'position').textContent=(index+1)+' / '+lessons.length+' · '+item.title;
    take(root,'title').textContent=item.question;
    question.textContent=(item.query.type==='join'?'Count distinct West orders over $100 containing climbing products.':
      'Count '+(item.query.west?'West ':'')+'orders over $'+item.query.cutoff+'.')+' '+(item.size==='small'?'6':item.size==='large'?'24':'60')+' input rows.';
    take(root,'compare-context').textContent=[
      'CPU reads orders directly. GPU copies them first, then checks more at once.',
      'CPU reads orders directly. GPU copies them first, then checks more at once.',
      'Both use a GPU. If the orders don’t fit, the GPU checks one batch before the next batch is copied.',
      'Both use a GPU. One sends every field; the other uses the CPU to cut the data down first.',
      'Both use a GPU. Joining means looking up the items in an order. Filter first to do fewer lookups.',
      'Both use a GPU. One copies orders from scratch; the other keeps the copy from an earlier query.',
    ][index];
    const parts=queryParts(item.query);
    if(item.query.type==='join')parts.splice(1,2,'Join items and filter qualifying orders');
    take(root,'query-parts').hidden=index<2;
    take(root,'query-parts').replaceChildren(...parts.map(part=>make('li','',part)));
    const starts=['Run on CPU and GPU','Run on CPU and GPU','Run both memory sizes','Run both ways of copying','Run both join orders','Run with and without a saved copy'];
    reveal.textContent=starts[index];
    const scale=take(root,'scale');
    scale.hidden=index>1;
    for(const button of scale.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.size===item.size));
    take(root,'back').textContent=index===0?'← West orders':'← '+lessons[index-1].title;
    take(root,'next').textContent=index===lessons.length-1?'Optimize workload →':lessons[index+1].title+' →';
    take(root,'evidence').hidden=true;
    lessonCards.replaceChildren();
  }
  for(const [i,button] of [...take(root,'scale').querySelectorAll('button')].entries()){
    button.onclick=()=>{
      if(index===i)return;
      cancelAnimationFrame(playback);index=i;prepareLesson();reveal.click();
    };
  }
  const scrub=take(root,'scrub');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function calculatePairs(item){
    return item.options.map(option=>{
      const cache=option.reuse?planQuery({...item,query:west},{...option,pin:true}).nextCache:null;
      return planQuery(item,option,cache);
    });
  }
  function criticalText(plan,idx){
    const sum=(...kinds)=>plan.steps.filter(step=>kinds.includes(step.kind)).reduce((n,step)=>n+step.end-step.start,0);
    if(index===0)return idx===0?'Checks immediately':'Copy + launch: '+duration(sum('copy','launch'));
    if(index===1)return (idx===0?'CPU':'GPU')+' checking: '+duration(sum('filter'));
    if(index===2)return plan.copyCount+' copy-and-launch cycles';
    if(index===3)return fmt(plan.inputCells)+' cells sent';
    if(index===4)return fmt(plan.intermediate)+' joined pairs';
    return plan.copyCount?'Input copy: '+duration(sum('copy')):'No new input copy';
  }
  reveal.onclick=event=>{
    cancelAnimationFrame(playback);
    const item=lessons[index];
    const plans=calculatePairs(item);
    const max=Math.max(...plans.map(plan=>plan.end));
    const min=Math.min(...plans.map(plan=>plan.end));
    const agree=plans.every(plan=>plan.correct)&&JSON.stringify(plans[0].ids)===JSON.stringify(plans[1].ids);
    const small=index===0;
    const demos=plans.map((plan,i)=>{
      const limit=item.metric==='batches'&&item.options[i].half?costs.capacityCells/2:item.metric==='join'?
        Math.max(...plans.map(candidate=>candidate.intermediate)):costs.capacityCells;
      return makeDemonstration(plan,item.options[i].label,criticalText(plan,i),{rows:small,input:comparisonInput(plan,item.metric,limit)});
    });
    const detail=make('details','qz-cost-details');
    detail.append(make('summary','','Time breakdown'));
    const breakdown=make('div','qz-panes');
    breakdown.append(...plans.map((plan,i)=>drawCard(plan,item.options[i].label,item.metric,max,plan.end===min)));
    detail.append(breakdown);
    const track=comparisonTrack(plans,item.options.map(option=>option.label));
    reveal.textContent=index<2?'Restart CPU and GPU':'Restart comparison';
    lessonCards.replaceChildren(...demos.map(demo=>demo.panel),track.chart,detail);
    function renderFrame(time){
      for(const demo of demos)demo.frame(time);
      track.frame(time);
      if(index===0&&time<max)take(root,'takeaway').hidden=true;
      else if(index===0)take(root,'takeaway').hidden=false;
    }
    take(root,'evidence').hidden=false;
    const result=take(root,'takeaway');
    if(index<2&&agree){
      const {saved,overhead,delta}=compareScanCosts(...plans);
      const heading=delta===0?'Tie':(delta>0?'GPU':'CPU')+' wins by '+duration(Math.abs(delta));
      result.replaceChildren(make('strong','',heading),
        make('span','', 'GPU saves '+duration(saved)+' checking. Copy, startup and return add '+duration(overhead)+'.'));
    }else{
      result.replaceChildren(make('strong','',agree?'Same answer: '+fmt(plans[0].total)+' matches.':'The plans disagree.'),make('span','',item.takeaway));
    }
    const beats=take(root,'beats');
    const takeaway=take(root,'takeaway');
    beats.hidden=!small;
    take(root,'scrub-panel').hidden=small;
    takeaway.hidden=small;
    if(small){
      const moments=smallQueryMoments(...plans);
      const selectors=[...beats.querySelectorAll('[data-beat]')];
      const player=take(root,'beat-play');
      const ends=moments.map(moment=>moment.end);
      const copyEnd=plans[1].steps.find(step=>step.kind==='copy').end;
      const launchEnd=plans[1].steps.find(step=>step.kind==='launch').end;
      const returnEnd=plans[1].steps.find(step=>step.kind==='return').end;
      const returnStart=plans[1].steps.find(step=>step.kind==='return').start;
      // Deliberately slow selected transitions without changing the shared model clock.
      const holds=[
        [0,0],[2000,ends[0]],[2700,ends[0]],[3200,copyEnd],[5050,launchEnd],
        [6650,ends[1]],[7400,ends[1]],[8375,returnStart],[10375,returnEnd],
      ];
      const stops=[2000,6650,10375];
      const finished=stops[2];
      let position=0, playing=false, lastCaption='';
      function mark(i,caption=moments[i].text){
        if(caption!==lastCaption){take(root,'beat-caption').textContent=caption;lastCaption=caption;}
        for(const [j,button] of selectors.entries()){
          const pressed=String(i===j);
          if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
        }
      }
      function at(p){
        position=Math.min(p,finished);
        const i=position>=stops[2]?2:position>=stops[1]?1:0;
        const time=displayToModelTime(position,holds);
        const gpuStage=plans[1].steps.find(step=>step.end>time)?.kind;
        const caption=position>=finished?moments[2].text:gpuStage==='return'?'GPU workers finished. The result still has to come back.':
          time>=plans[0].end?moments[1].text:gpuStage==='filter'?'Both machines are checking orders.':
          gpuStage==='launch'?'CPU is checking orders. The GPU is starting its workers.':moments[0].text;
        mark(i,caption);
        renderFrame(time);
      }
      function go(i){
        cancelAnimationFrame(playback);playing=false;
        at(stops[i]);
        player.textContent=i===2?'Replay':'Play';
      }
      function auto(){
        cancelAnimationFrame(playback);
        if(reduced.matches){go(position>=finished?0:position>=stops[1]?2:1);return;}
        if(position>=finished)at(0);
        playing=true;
        player.textContent='Pause';
        let previous=null;
        const tick=now=>{
          if(previous!=null)at(position+Math.min(70,now-previous));
          previous=now;
          if(position>=finished){playing=false;player.textContent='Replay';return;}
          playback=requestAnimationFrame(tick);
        };
        playback=requestAnimationFrame(tick);
      }
      for(const [i,button] of selectors.entries()){
        button.onclick=()=>go(i);
        button.onkeydown=event=>{
          if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
          event.preventDefault();
          const next=Math.max(0,Math.min(2,i+(event.key==='ArrowRight'?1:-1)));
          go(next);selectors[next].focus();
        };
      }
      player.onclick=()=>{
        if(playing){cancelAnimationFrame(playback);playing=false;player.textContent='Resume';}
        else auto();
      };
      if(reduced.matches)go(0);else {at(0);auto();}
      if(event.isTrusted&&matchMedia('(max-width: 550px)').matches){
        selectors[0].focus({preventScroll:true});
        beats.scrollIntoView({block:'start',behavior:'instant'});
      }
      return;
    }
    scrub.max=String(max);
    const parallelWave=index===1?plans[1].steps.find(step=>step.kind==='filter'&&step.units.length===costs.gpuWorkers&&step.end<plans[0].end):null;
    const keyStages=plans[1].steps.filter((step,i,steps)=>
      step.kind==='copy'&&step.index===1||step.kind==='return'||step===parallelWave||
      step.kind==='filter'&&steps[i-1]?.kind==='launch'&&!parallelWave).slice(0,5);
    const baseLength=Math.min(14000,Math.max(9400,max*1.55));
    const presentation=[[0,0]];
    let lastTime=0,wall=0;
    for(const stage of keyStages){
      if(stage.start>lastTime){
        wall+=(stage.start-lastTime)*baseLength/max;
        presentation.push([wall,stage.start]);
      }
      wall+=Math.max(stage.kind==='filter'?1150:1750,(stage.end-stage.start)*baseLength/max);
      presentation.push([wall,stage.end]);
      lastTime=stage.end;
    }
    if(lastTime<max)presentation.push([wall+(max-lastTime)*baseLength/max,max]);
    const pause=take(root,'pause-motion');
    let cursor=0;
    function seek(time){
      cursor=Math.min(max,time);
      scrub.value=String(cursor);
      take(root,'clock').textContent=duration(cursor);
      scrub.setAttribute('aria-valuetext',duration(cursor)+' of '+duration(max));
      renderFrame(cursor);
    }
    function stopPlayer(){
      cancelAnimationFrame(playback);
      pause.textContent=cursor>=max?'Replay':'Play';
    }
    function startPlayer(){
      cancelAnimationFrame(playback);
      let previous;
      if(cursor>=max)seek(0);
      pause.textContent='Pause';
      let elapsed=modelToDisplayTime(cursor,presentation);
      const tick=now=>{
        const delta=previous==null?0:Math.min(90,now-previous);
        previous=now;
        elapsed+=delta;seek(displayToModelTime(elapsed,presentation));
        if(cursor<max)playback=requestAnimationFrame(tick);else stopPlayer();
      };
      playback=requestAnimationFrame(tick);
    }
    pause.onclick=()=>{if(pause.textContent==='Pause')stopPlayer();else startPlayer();};
    scrub.oninput=()=>{seek(Number(scrub.value));stopPlayer();};
    take(root,'skip-motion').onclick=()=>{seek(max);stopPlayer();};
    const parallel=take(root,'parallel-frame');
    const wave=parallelWave;
    parallel.hidden=!wave;
    const sharedWork=wave&&plans[0].steps.flatMap(step=>{
      if(step.kind!=='filter'||step.units.length!==costs.cpuWorkers)return [];
      const held=stage=>[stage.start+.24*(stage.end-stage.start),stage.start+.82*(stage.end-stage.start)];
      const [cpuIn,cpuOut]=held(step),[gpuIn,gpuOut]=held(wave);
      const start=Math.max(cpuIn,gpuIn),end=Math.min(cpuOut,gpuOut);
      return start<=end?[(start+end)/2]:[];
    })[0];
    parallel.onclick=wave?()=>{seek(sharedWork??(wave.start+wave.end)/2);stopPlayer();}:null;
    if(event.isTrusted&&matchMedia('(max-width: 550px)').matches){
      scrub.focus({preventScroll:true});
      take(root,'scrub-panel').scrollIntoView({block:'start',behavior:'instant'});
    }
    if(reduced.matches){seek(max);stopPlayer();return;}
    seek(0);startPlayer();
  };
  take(root,'back').onclick=()=>{if(index===0)show('lab');else{index--;show('lesson');}};
  take(root,'next').onclick=()=>{if(index===lessons.length-1)show('game');else{index++;show('lesson');}};

  const list=take(root,'jobs'), detail=take(root,'job-detail'), score=take(root,'queue-score');
  const scoreBoard=take(root,'scoreboard');
  const factory=take(root,'factory-belt'), factoryPacket=take(root,'factory-packet');
  const factoryPhase=take(root,'factory-phase'), factoryOutput=take(root,'factory-output');
  const factoryMemory=take(root,'factory-memory'), factorySkip=take(root,'factory-skip');
  const cacheMeter=take(root,'cache-meter'), ticketList=take(root,'dispatch-tickets');
  const factoryPaths={
    cpu:factory.querySelector('.qp-belt-cpu'),
    gpu:factory.querySelector('.qp-belt-gpu'),
  };
  const factoryMachines=[...factory.querySelectorAll('[data-machine]')];
  let factoryFrame=0;
  function showSavedCopy(cache,{reuse=false}={}){
    cacheMeter.style.setProperty('--fill',(cache?.cells??0)/costs.capacityCells*100+'%');
    cacheMeter.toggleAttribute('data-reuse',reuse);
    factoryMemory.textContent=cache?cache.cells+' cells saved'+(reuse?' · reused':''):'No saved copy';
  }
  const clipMotion=t=>Math.min(1,Math.max(0,t));
  function coast(t){
    const u=clipMotion(t);
    return u*u*(3-2*u);
  }
  function beltMovement(time,length){
    const enter=Math.min(300,length*.25), leave=Math.min(270,length*.23);
    const dock=.603;
    if(time<enter)return {position:dock*coast(time/enter),state:'arriving',at:0};
    if(time<length-leave)return {position:dock,state:'docked',at:(time-enter)/(length-enter-leave)};
    return {position:dock+(1-dock)*coast((time-length+leave)/leave),state:'leaving',at:1};
  }
  function paintFactory(device,kind,fraction,num,work=0,state='docked'){
    factory.dataset.route=device;
    factory.dataset.phase=kind;
    factory.dataset.ticketState=state;
    for(const machine of factoryMachines){
      const active=machine.dataset.machine===device;
      machine.toggleAttribute('data-active',active&&state==='docked'&&['lookup','filter','sort','launch'].includes(kind));
      for(const [i,slot] of [...machine.querySelectorAll('i')].entries()){
        slot.toggleAttribute('data-occupied',active&&state==='docked'&&i<work);
      }
    }
    const line=factoryPaths[device];
    if(!line)return;
    const point=line.getPointAtLength(line.getTotalLength()*fraction);
    factoryPacket.hidden=kind==='done';
    const code=num===1&&take(root,'first-job').hidden===false?'#03':'JOB '+num;
    if(factoryPacket.textContent!==code)factoryPacket.textContent=code;
    factoryPacket.style.left=point.x/4+'%';
    factoryPacket.style.top=point.y/1.86+'%';
  }
  function showFirstTrip(plan){
    cancelAnimationFrame(factoryFrame);
    const finish=()=>{
      paintFactory(plan.device,'done',1,1);
      factoryPhase.textContent=plan.device==='gpu'?'GPU used a copy to find the order.':'CPU read the order directly.';
      factoryOutput.textContent='1 result';
      factorySkip.hidden=true;
    };
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
    const start=performance.now();
    factorySkip.hidden=false;
    factorySkip.onclick=()=>{cancelAnimationFrame(factoryFrame);finish();};
    factoryOutput.textContent='Results';
    const length=plan.device==='gpu'?1540:1060;
    const travel=now=>{
      const time=now-start;
      if(time>=length||pages.game.hidden){finish();return;}
      const movement=beltMovement(time,length);
      const step=plan.steps.find(piece=>piece.end>movement.at*plan.end);
      const phase=movement.state==='leaving'?'return':
        movement.state==='arriving'&&plan.device==='gpu'?'copy':step?.kind??'filter';
      paintFactory(plan.device,phase,movement.position,1,phase==='filter'||phase==='lookup'?1:0,movement.state);
      const status=phase==='copy'?'Copying order #3 to GPU memory.':phase==='return'?'Putting order #3 in Results.':
        phase==='launch'?'Starting the GPU workers.':'Looking up order #3.';
      if(factoryPhase.textContent!==status)factoryPhase.textContent=status;
      factoryFrame=requestAnimationFrame(travel);
    };
    factoryFrame=requestAnimationFrame(travel);
  }

  function factoryWaiting(){
    cancelAnimationFrame(factoryFrame);
    factoryPacket.hidden=true;factorySkip.hidden=true;
    factory.removeAttribute('data-route');factory.removeAttribute('data-phase');factory.removeAttribute('data-ticket-state');
    factoryMachines.forEach(machine=>machine.removeAttribute('data-active'));
    factoryOutput.textContent='Results · 0 / 5';
    factoryPhase.textContent='Set the routes, then run the shift.';
    showSavedCopy(null);
  }
  function playShift(run){
    cancelAnimationFrame(factoryFrame);
    const count=run.records.length;
    let active=-1,lastKind='';
    const finish=()=>{
      for(const ticket of ticketList.children){
        ticket.removeAttribute('data-running');ticket.dataset.done='';
      }
      const final=run.records.at(-1);
      paintFactory(final.plan.device,'done',1,count);
      factoryOutput.textContent='Results · '+count+' / '+count;
      factoryPhase.textContent='Shift complete. All answers verified.';
      showSavedCopy(run.cache);
      factorySkip.hidden=true;
    };
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
    factorySkip.hidden=false;
    factorySkip.onclick=()=>{
      cancelAnimationFrame(factoryFrame);finish();
      take(root,'run-queue').focus({preventScroll:true});
    };
    factoryOutput.textContent='Results · 0 / '+count;
    for(const ticket of ticketList.children)ticket.removeAttribute('data-done');
    const lengths=run.records.map(({plan})=>Math.max(920,Math.min(1530,plan.end/run.total*4400)));
    const at=performance.now();
    const phrasings={lookup:'finding row',prepare:'preparing input on CPU',evict:'clearing GPU memory',reuse:'reusing GPU copy',copy:'copying to GPU',launch:'starting GPU',filter:'checking orders',sort:'ranking orders',merge:'merging on CPU',return:'returning result'};
    function tick(now){
      let cursor=now-at, index=0;
      while(index<count&&cursor>=lengths[index])cursor-=lengths[index++];
      if(index===count||pages.game.hidden){finish();return;}
      const {job,plan}=run.records[index];
      const ratio=cursor/lengths[index], movement=beltMovement(cursor,lengths[index]);
      const step=plan.steps.find(piece=>piece.end>movement.at*plan.end);
      const kind=movement.state==='leaving'?'return':step?.kind??'return';
      paintFactory(plan.device,kind,movement.position,index+1,step?.units?.length??(kind==='lookup'?1:0),movement.state);
      if(index!==active||kind!==lastKind){
        const saved=plan.evicted&&(!step||kind!=='evict')?null:run.records[index-1]?.plan.nextCache;
        showSavedCopy(saved,{reuse:plan.warm});
      }
      if(index!==active){
        active=index;factoryOutput.textContent='Results · '+index+' / '+count;
        for(const [i,ticket] of [...ticketList.children].entries()){
          ticket.toggleAttribute('data-running',i===index);
          ticket.toggleAttribute('data-done',i<index);
        }
      }
      if(kind!==lastKind||ratio<.03){
        lastKind=kind;
        factoryPhase.textContent=(index+1)+' / '+count+' · '+job.name+': '+(phrasings[kind]??'running')+'.';
      }
      factoryFrame=requestAnimationFrame(tick);
    }
    factoryFrame=requestAnimationFrame(tick);
  }
  const shortTime=n=>n>=1000?(n/1000).toFixed(2)+' s':duration(n);
  function drawTickets(){
    ticketList.replaceChildren(...queue.map((job,index)=>{
      const item=make('li','');
      const route=routesFor(job)[settings[job.id]??0].device;
      item.dataset.route=route;
      const button=make('button','','');
      button.type='button';button.setAttribute('aria-label','Job '+(index+1)+': '+job.name+', '+route.toUpperCase());
      button.append(make('strong','',String(index+1)),make('small','',route.toUpperCase()));
      button.onclick=()=>{
        const machine=list.children[index].querySelector('button[aria-pressed=true]');
        machine.focus({preventScroll:true});
        machine.scrollIntoView({block:'nearest'});
      };
      item.append(button);return item;
    }));
  }
  function planChanged(){
    factoryWaiting();
    drawTickets();
    scoreBoard.hidden=true;
    for(const node of list.querySelectorAll('[data-job-state]'))node.replaceChildren();
    detail.hidden=true;
    score.textContent=history.length?'Plan changed. Score it again.':'';
  }
  function drawQueue(){
    queueRows(list,queue,settings,i=>{
      [queue[i-1],queue[i]]=[queue[i],queue[i-1]];
      drawQueue();planChanged();
      (list.children[i-1].querySelector('[data-job-up]:enabled')??list.children[i-1].querySelector('button:enabled')).focus();
    },(id,route)=>{settings[id]=route;planChanged();});
  }
  for(const first of root.querySelectorAll('[data-first-route]')){
    first.onclick=()=>{
      const route=first.dataset.firstRoute;
      const job=jobs[0], plan=planQuery(job,{device:route});
      settings[job.id]=route==='cpu'?0:1;
      showFirstTrip(plan);
      for(const button of root.querySelectorAll('[data-first-route]'))button.setAttribute('aria-pressed',String(button===first));
      take(root,'first-score').textContent=plan.correct?'Found it in '+duration(plan.end)+' on '+route.toUpperCase()+'. '+(route==='gpu'?'This route also copied the row and started the GPU.':'No GPU copy needed.'):'This route did not return the expected row.';
      take(root,'open-queue').hidden=false;
    };
  }
  take(root,'open-queue').onclick=()=>{
    factoryWaiting();drawQueue();drawTickets();ticketList.hidden=false;
    take(root,'first-job').hidden=true;
    take(root,'full-queue').hidden=false;
    list.querySelector('button:enabled').focus({preventScroll:true});
    list.scrollIntoView({block:'nearest'});
  };
  drawQueue();
  take(root,'back-to-run').onclick=()=>{const run=take(root,'run-queue');run.focus({preventScroll:true});run.scrollIntoView({block:'nearest'});};
  take(root,'reset-plan').onclick=()=>{queue=[...jobs];settings={};drawQueue();planChanged();};
  take(root,'run-queue').onclick=()=>{
    const choices=Object.fromEntries(queue.map(job=>[job.id,routesFor(job)[settings[job.id]??0]]));
    const run=runWorkload(queue,choices);
    if(!run.correct){score.textContent='No score. At least one result failed the correctness check.';return;}
    const baseline=runWorkload(jobs,{}).total;
    floor??=workloadFloor(jobs);
    best=Math.min(best,run.total);
    history.unshift({time:run.total,summary:run.records.map(({job})=>choices[job.id].label.split(' · ')[0]).join(' / ')});
    for(const {job,plan} of run.records){
      const cell=list.querySelector('[data-job-state='+job.id+']');
      const inspect=make('button','','Trace');
      inspect.type='button';
      inspect.setAttribute('aria-label','Trace '+job.name);
      inspect.onclick=()=>{drawJob(detail,job,plan);detail.scrollIntoView({block:'nearest'});};
      cell.replaceChildren(make('span','',shortTime(plan.end)+(plan.warm?' · GPU copy reused':'')),inspect);
    }
    const slowest=run.records.reduce((largest,record)=>record.plan.end>largest.plan.end?record:largest);
    score.textContent='All five answers verified. '+(run.total===floor?'Fastest possible in this model.':run.total<baseline?'Faster than the all-CPU plan.':'The shift did not beat the CPU-only time.');
    if(run.total!==floor){
      const balanced=run.records.some(record=>record.plan.warm);
      const hint=run.records.every(record=>record.plan.device==='cpu')?' Try the GPU for a job that checks many orders.':
        balanced?' You reused a copy. Try improving the longest job next.':' Try keeping a GPU copy for another job that uses the same rows.';
      score.append(make('span','qp-factory-bottleneck','Longest job: '+slowest.job.name+' · '+shortTime(slowest.plan.end)+'.'+hint));
    }
    scoreBoard.replaceChildren(...[['This shift',run.total],['CPU only',baseline],['Best possible',floor]].map(([label,value])=>{
      const card=make('div','');
      card.append(make('dt','',label),make('dd','',shortTime(value)));
      return card;
    }));
    scoreBoard.hidden=false;
    playShift(run);
    if(!reduced.matches)factory.scrollIntoView({block:'nearest'});
    detail.hidden=true;
    take(root,'factory-history').hidden=false;
    take(root,'attempts').replaceChildren(...history.slice(0,4).map(attempt=>make('li','',shortTime(attempt.time)+' · '+attempt.summary)));
  };
  show('intro',{focus:false});
}
if(typeof document!=='undefined')mount(document.querySelector('[data-query-lab]'));
