import { datasets } from './store.mjs';
import { basic, west, lessons, jobs } from './campaign.mjs';
import { fmt, costs, planQuery, runWorkload, routesFor, workloadFloor, smallQueryMoments, compareScanCosts } from './model.mjs';
import { take, make, duration, drawStore, drawCard, drawJob, queueRows, makeDemonstration, comparisonTrack, comparisonInput } from './board.mjs';

import { mountMemoryLab } from './lab.mjs';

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
    for(const [key,node] of Object.entries(pages))node.hidden=key!==page;
    take(root,'store').hidden=page!=='intro';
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
    example.textContent='Next: pack a GPU copy →';
  };
  mountMemoryLab(pages.lab,{
    solved:()=>{packSolved=true;},
    compare:()=>{index=0;show('lesson');},
    game:()=>show('game'),
  });

  function prepareLesson(){
    const item=lessons[index];
    take(root,'position').textContent=(index+1)+' / '+lessons.length+' · '+item.title;
    take(root,'title').textContent=item.question;
    question.textContent=(item.query.type==='join'?'Count distinct West orders over $100 containing climbing products.':
      'Count '+(item.query.west?'West ':'')+'orders over $'+item.query.cutoff+'.')+' '+(item.size==='small'?'6':item.size==='large'?'24':'60')+' input rows.';
    reveal.textContent=item.action;
    const scale=take(root,'scale');
    scale.hidden=index>1;
    for(const button of scale.children)button.setAttribute('aria-pressed',String(button.dataset.size===item.size));
    take(root,'back').textContent=index===0?'← Store':'← '+lessons[index-1].title;
    take(root,'next').textContent=index===lessons.length-1?'Optimize workload →':lessons[index+1].title+' →';
    take(root,'evidence').hidden=true;
    lessonCards.replaceChildren();
  }
  for(const [i,button] of [...take(root,'scale').children].entries()){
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
  reveal.onclick=()=>{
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
    lessonCards.replaceChildren(track.chart,...demos.map(demo=>demo.panel),detail);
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
      let selected=0;
      function mark(i){
        selected=i;
        take(root,'beat-caption').textContent=moments[i].text;
        for(const [j,button] of selectors.entries())button.setAttribute('aria-pressed',String(i===j));
        takeaway.hidden=i!==2;
      }
      const draw=renderFrame;
      function go(i){
        cancelAnimationFrame(playback);mark(i);
        draw(moments[i].end);player.textContent=i===2?'Replay':'Play steps';
      }
      function auto(from){
        cancelAnimationFrame(playback);
        if(reduced.matches){go(from);return;}
        let base=null;
        const held=1500;
        mark(from);draw(moments[from].start);
        player.textContent='Pause';
        const tick=now=>{
          base??=now;
          const elapsed=now-base;
          const i=Math.min(2,from+Math.floor(elapsed/held));
          if(i!==selected)mark(i);
          const moment=moments[i];
          const ratio=Math.min(1,(elapsed%held)/1050);
          draw(moment.start+(moment.end-moment.start)*ratio);
          if(i===2){player.textContent='Replay';return;}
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
        if(player.textContent==='Pause'){cancelAnimationFrame(playback);player.textContent='Play steps';}
        else auto(selected===2?0:selected);
      };
      if(reduced.matches)go(0);else auto(0);
      return;
    }
    scrub.max=String(Math.ceil(max));
    const pause=take(root,'pause-motion');
    let cursor=0;
    function seek(time){
      cursor=Math.min(max,time);
      scrub.value=String(Math.floor(cursor));
      take(root,'clock').textContent=duration(cursor);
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
      const length=Math.min(5200,Math.max(2600,max*1.45));
      const tick=now=>{
        const delta=previous==null?0:Math.min(90,now-previous);
        previous=now;
        seek(cursor+delta*max/length);
        if(cursor<max)playback=requestAnimationFrame(tick);else stopPlayer();
      };
      playback=requestAnimationFrame(tick);
    }
    pause.onclick=()=>{if(pause.textContent==='Pause')stopPlayer();else startPlayer();};
    scrub.oninput=()=>{seek(Number(scrub.value));stopPlayer();};
    take(root,'skip-motion').onclick=()=>{seek(max);stopPlayer();};
    if(reduced.matches){seek(max);stopPlayer();return;}
    seek(0);startPlayer();
  };
  take(root,'back').onclick=()=>{if(index===0)show('intro');else{index--;show('lesson');}};
  take(root,'next').onclick=()=>{if(index===lessons.length-1)show('game');else{index++;show('lesson');}};

  const list=take(root,'jobs'), detail=take(root,'job-detail'), score=take(root,'queue-score');
  const scoreBoard=take(root,'scoreboard');
  const shortTime=n=>n>=1000?(n/1000).toFixed(2)+' s':duration(n);
  function planChanged(){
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
      for(const button of root.querySelectorAll('[data-first-route]'))button.setAttribute('aria-pressed',String(button===first));
      take(root,'first-score').textContent=plan.correct?'Found it in '+duration(plan.end)+' on '+route.toUpperCase()+'. '+(route==='gpu'?'This route also copied the row and started the GPU.':'No GPU copy needed.'):'This route did not return the expected row.';
      take(root,'open-queue').hidden=false;
    };
  }
  take(root,'open-queue').onclick=()=>{
    drawQueue();
    take(root,'first-job').hidden=true;
    take(root,'full-queue').hidden=false;
    list.querySelector('button:enabled').focus({preventScroll:true});
    list.scrollIntoView({block:'nearest'});
  };
  drawQueue();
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
    score.textContent='All five answers verified. '+(run.total===floor?'Fastest possible in this model.':run.total<baseline?'Faster than the all-CPU plan.':'Try routing a bigger job to the GPU.');
    scoreBoard.replaceChildren(...[['This run',run.total],['CPU only',baseline],['Target',floor]].map(([label,value])=>{
      const card=make('div','');
      card.append(make('dt','',label),make('dd','',shortTime(value)));
      return card;
    }));
    scoreBoard.hidden=false;
    detail.hidden=true;
    take(root,'attempts').replaceChildren(...history.slice(0,4).map(attempt=>make('li','',shortTime(attempt.time)+' · '+attempt.summary)));
  };
  show('intro',{focus:false});
}
if(typeof document!=='undefined')mount(document.querySelector('[data-query-lab]'));
