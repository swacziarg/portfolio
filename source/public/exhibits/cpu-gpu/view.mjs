import { datasets } from './store.mjs';
import { basic, west, lessons, jobs } from './campaign.mjs';
import { fmt, costs, planQuery, runWorkload, routesFor, workloadFloor } from './model.mjs';
import { take, make, duration, drawStore, drawCard, drawJob, queueRows, drawSnapshot } from './board.mjs';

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
  let page='intro',index=0,exampleShown=false,packSolved=false, queue=[...jobs], settings={}, history=[], best=Infinity, floor, initial=true;

  function show(name,{focus=true}={}){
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
    take(root,'back').textContent=index===0?'← Store':'← '+lessons[index-1].title;
    take(root,'next').textContent=index===lessons.length-1?'Optimize workload →':lessons[index+1].title+' →';
    take(root,'evidence').hidden=true;
    lessonCards.replaceChildren();
  }
  const scrub=take(root,'scrub');
  reveal.onclick=()=>{
    const item=lessons[index];
    const plans=item.options.map(option=>{
      const cache=option.reuse?planQuery({...item,query:west},{...option,pin:true}).nextCache:null;
      return planQuery(item,option,cache);
    });
    const max=Math.max(...plans.map(plan=>plan.end));
    const min=Math.min(...plans.map(plan=>plan.end));
    const agree=plans.every(plan=>plan.correct)&&JSON.stringify(plans[0].ids)===JSON.stringify(plans[1].ids);
    lessonCards.replaceChildren(...plans.map((plan,i)=>drawCard(plan,item.options[i].label,item.metric,max,plan.end===min)));
    take(root,'evidence').hidden=false;
    scrub.max=String(Math.ceil(max));
    scrub.value='0';
    function renderCursor(){
      const time=Number(scrub.value);
      take(root,'clock').textContent=duration(time);
      take(root,'snapshots').replaceChildren(...plans.map((plan,i)=>make('p','',item.options[i].label+': '+drawSnapshot(plan,time))));
    }
    scrub.oninput=renderCursor;
    renderCursor();
    take(root,'takeaway').textContent=(agree?'Same answer: '+fmt(plans[0].total)+' matches. ':'The plans disagree; do not use these timings. ')+item.takeaway;
  };
  take(root,'back').onclick=()=>{if(index===0)show('intro');else{index--;show('lesson');}};
  take(root,'next').onclick=()=>{if(index===lessons.length-1)show('game');else{index++;show('lesson');}};

  const list=take(root,'jobs'), detail=take(root,'job-detail'), score=take(root,'queue-score');
  function planChanged(){
    for(const node of list.querySelectorAll('[data-job-state]'))node.replaceChildren();
    detail.hidden=true;
    score.textContent=history.length?'Plan changed. Score it again.':'';
  }
  function drawQueue(){
    queueRows(list,queue,settings,i=>{
      [queue[i-1],queue[i]]=[queue[i],queue[i-1]];
      drawQueue();planChanged();
      (list.children[i-1].querySelector('button:enabled')??list.children[i-1].querySelector('select')).focus();
    },(id,route)=>{settings[id]=route;planChanged();});
  }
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
      cell.replaceChildren(make('span','',duration(plan.end)+(plan.warm?' · GPU copy reused':'')),inspect);
    }
    score.textContent='All five answers verified. This plan: '+duration(run.total)+' · CPU baseline: '+duration(baseline)+'. '+(run.total===floor?'You found the fastest plan in the model.':'Best: '+duration(best)+' · target: '+duration(floor)+'.');
    detail.hidden=true;
    take(root,'attempts').replaceChildren(...history.slice(0,4).map(attempt=>make('li','',duration(attempt.time)+' · '+attempt.summary)));
  };
  show('intro',{focus:false});
}
if(typeof document!=='undefined')mount(document.querySelector('[data-query-lab]'));
