import { datasets, joined, matchingIds } from './store.mjs';

export const machine={ cpuWorkers:3, gpuWorkers:9, slots:24, cellCapacity:96 };
export const fmt=n=>n.toLocaleString('en-US');
export const seconds=n=>(n/1000).toFixed(2)+' s';
export const costs=Object.freeze({cpuWorkers:3,gpuWorkers:9,capacityCells:96,cpuWave:410,gpuWave:165,launch:365,copyStart:220,copyCell:5.5,returnScalar:150,indexProbe:75});
const waves=(list,size)=>Array.from({length:Math.ceil(list.length/size)},(_,i)=>list.slice(i*size,(i+1)*size));

function pack(list,capacity){
  const batches=[];
  let batch=[],used=0;
  for(const unit of list){
    if(used+unit.cells>capacity&&batch.length){batches.push(batch);batch=[];used=0;}
    batch.push(unit);used+=unit.cells;
  }
  if(batch.length)batches.push(batch);
  return batches;
}

export function planQuery(spec, opts={}, cache=null){
  const {size,query}=spec;
  const cleared=Boolean(opts.evict&&cache);
  if(cleared)cache=null;
  const {device='cpu',early=false,project=false,pin=false,half=false,columns=null}=opts;
  const source=datasets[size];
  const expected=matchingIds(source,query);
  const orderIndex=new Map(source.map(row=>[row.id,row]));
  const byPrice=(a,b)=>b.total-a.total||a.id-b.id;
  const matchPred=row=>(!query.west||row.region==='West')&&row.total>query.cutoff;
  const isJoin=query.type==='join', isSort=query.type==='sort';
  const narrowed=early&&query.west?source.filter(row=>isJoin?matchPred(row):row.region==='West'):
    query.type==='lookup'?(orderIndex.has(query.id)?[orderIndex.get(query.id)]:[]):source;
  const inputKey=size+':'+(isJoin?'join-'+(early?query.cutoff:'full'):query.type==='lookup'?'lookup-'+query.id:isSort?'sort':early&&query.west?'west':'all')+':'+(columns?columns.join('-'):project?'thin':'full');
  // Joined input charges for each candidate order and its linked item/product data.
  const linksByOrder=new Map();
  if(isJoin)for(const pair of joined(narrowed))linksByOrder.set(pair.order.id,(linksByOrder.get(pair.order.id)??0)+1);
  const input=narrowed.map(row=>{
    const cells=columns?.length??(isJoin
      ? (project?(early?2:3):4)+(linksByOrder.get(row.id)??0)*(project?3:5)
      : project?(query.west&&!early&&!isSort?3:2):4);
    return {id:row.id,cells};
  });
  const inputCells=input.reduce((sum,row)=>sum+row.cells,0);
  const warm=device==='gpu'&&cache?.key===inputKey;
  const gpu=device==='gpu';
  const transient=half?48:machine.cellCapacity;
  const pinned=cache?.cells??0;
  const canRetain=Boolean(gpu&&pin&&inputCells<=transient);
  const evicted=Boolean(gpu&&!warm&&cache&&(transient-pinned<Math.max(0,...input.map(row=>row.cells)) || canRetain&&inputCells+pinned>transient));
  const baseline=gpu&&!warm&&!evicted?pinned:0;
  const batches=gpu&&!warm?pack(input,transient-baseline):[input];
  const nextCache=canRetain?{key:inputKey,cells:inputCells,label:early&&query.west?'West orders':isJoin?'Join inputs':'Orders'}:evicted?null:cache;
  const steps=[], runs=[];
  let end=0;
  const add=(kind,ms,more={})=>{steps.push({kind,start:end,end:end+ms,...more});end+=ms;};
  if(query.type==='lookup')add('lookup',costs.indexProbe);
  if(evicted||cleared)add('evict',105);
  if(!warm && (early&&query.west || (project||columns&&columns.length<4)&&gpu)) add('prepare',70+(early&&query.west?source.length*3:0)+(project||columns&&columns.length<4?narrowed.length:0),{before:source.length,after:narrowed.length,cells:inputCells});
  const evaluation=(batch)=>{
    const rows=batch.map(unit=>orderIndex.get(unit.id));
    const pairs=isJoin?joined(rows):null;
    return rows.map(row=>{
      const linked=pairs?.filter(p=>p.order.id===row.id);
      const matched=isSort || query.type==='lookup'&&row.id===query.id ||
        matchPred(row)&&(!isJoin||linked.some(p=>p.product.category==='climbing'));
      return {id:row.id,total:row.total,rows:1,label:'$'+row.total,matching:Number(matched),work:linked?.length??1};
    });
  };
  if(device==='observe'){
    for(const row of evaluation(input))add('filter',420,{units:[row],label:'Check total'});
  }else{
    if(warm)add('reuse',130,{cells:inputCells});
    batches.forEach((batch,index)=>{
      const cells=batch.reduce((sum,row)=>sum+row.cells,0);
      if(gpu&&!warm)add('copy',costs.copyStart+cells*costs.copyCell,{index:index+1,batches:batches.length,cells,rows:batch.length,baseline,rowIds:batch.map(row=>row.id)});
      if(gpu)add('launch',costs.launch);
      if(isSort){
        const ranked=evaluation(batch).sort(byPrice);
        runs.push(ranked);
        add('sort',130+batch.length*Math.log2(Math.max(2,batch.length))*(gpu?4:6),{units:ranked,label:'Rank by total'});
        return;
      }
      for(const wave of waves(evaluation(batch),gpu?machine.gpuWorkers:machine.cpuWorkers)){
        const work=wave.reduce((sum,w)=>sum+w.work,0);
        add('filter',(gpu?costs.gpuWave:costs.cpuWave)*(isJoin?work/wave.length:1),{units:wave,label:isJoin?'Join items and match':'Filter rows'});
      }
    });
    if(gpu)add('return',costs.returnScalar+(isSort?source.length*9:0));
    if(isSort&&batches.length>1)add('merge',90+source.length*4);
  }
  const ids=[];
  if(isSort){
    const heads=runs.map(()=>0);
    for(;;){
      let best=-1;
      for(let i=0;i<runs.length;i++){
        const row=runs[i][heads[i]];
        if(row&&(best<0||byPrice(row,runs[best][heads[best]])<0))best=i;
      }
      if(best<0)break;
      ids.push(runs[best][heads[best]++].id);
    }
  }else{
    const matching=steps.flatMap(step=>(step.units??[]).filter(row=>row.matching).map(row=>row.id));
    ids.push(...new Set(matching));
  }
  const correct=JSON.stringify(ids)===JSON.stringify(expected);
  const peak=Math.max(gpu?(warm?inputCells:baseline):(cache?.cells??0),...steps.filter(s=>s.kind==='copy').map(s=>s.cells+s.baseline));
  return { device,steps,end,total:ids.length,ids,correct,peak,inputCells,source,intermediate:isJoin?joined(narrowed).length:null,
    checked:narrowed.length,batches:batches.length,copyCount:steps.filter(s=>s.kind==='copy').length,
    warm,nextCache,canRetain,evicted };
}

export function stateAt(plan,time){
  const frames=plan.steps;
  const done=frames.filter(s=>(s.kind==='filter'||s.kind==='sort')&&s.end<=time).flatMap(s=>s.units);
  const step=frames.find(s=>time<s.end);
  const progress=step?Math.max(0,(time-step.start)/(step.end-step.start)):1;
  const copy=[...frames].reverse().find(s=>s.kind==='copy'&&s.start<=time);
  const memory=copy ? copy.baseline+(time>=copy.end?copy.cells:Math.floor(copy.cells*progress)) : null;
  return {done,step,progress,memory,count:done.reduce((sum,unit)=>sum+unit.matching,0)};
}

export function runWorkload(jobs,settings){
  let cache=null,total=0;
  const records=jobs.map(job=>{
    const plan=planQuery(job,settings[job.id],cache);
    cache=plan.nextCache;
    total+=plan.end;
    return {job,plan};
  });
  return {records,total,cache,correct:records.every(({plan})=>plan.correct)};
}

export function routesFor(job){
  const routes=[{ label:'CPU · direct',device:'cpu' },{ label:'GPU · full rows',device:'gpu' }];
  if(job.query.type==='lookup')return routes;
  routes.push({label:'GPU · needed fields',device:'gpu',project:true});
  if(!job.query.west)routes.push({label:'GPU · evict, then stream',device:'gpu',project:true,evict:true});
  if(job.query.west){
    routes.push({label:'GPU · narrow first',device:'gpu',early:true,project:true});
    if(job.query.type==='filter')routes.push({label:'GPU · narrow + keep',device:'gpu',early:true,project:true,pin:true});
  }
  return routes;
}

export function workloadFloor(jobs){
  const all=(1<<jobs.length)-1, memo=new Map(), plans=new Map();
  const optimal=(mask,cache)=>{
    if(mask===all)return 0;
    const key=mask+':'+(cache?.key??'-');
    if(memo.has(key))return memo.get(key);
    let min=Infinity;
    for(let i=0;i<jobs.length;i++){
      if(mask&(1<<i))continue;
      for(const [r,opt] of routesFor(jobs[i]).entries()){
        const pkey=i+':'+r+':'+(cache?.key??'-');
        if(!plans.has(pkey))plans.set(pkey,planQuery(jobs[i],opt,cache));
        const plan=plans.get(pkey);
        if(plan.correct)min=Math.min(min,plan.end+optimal(mask|(1<<i),plan.nextCache));
      }
    }
    memo.set(key,min);
    return min;
  };
  return optimal(0,null);
}

export const packFields=[
  {key:'id',label:'Order ID',locked:true},
  {key:'customer',label:'Customer ID'},
  {key:'region',label:'Region'},
  {key:'total',label:'Total'},
];

export function memoryPuzzle({early=false,removed=[]}={}){
  const columns=packFields.filter(field=>field.locked||!removed.includes(field.key)).map(field=>field.key);
  const query={type:'filter',west:true,cutoff:100};
  const spec={query,size:'warehouse'};
  const cpu=planQuery(spec,{device:'cpu'});
  const gpu=planQuery(spec,{device:'gpu',early,columns,half:true});
  const missing=[];
  if(!columns.includes('total'))missing.push('Total is needed to check the price.');
  if(!early&&!columns.includes('region'))missing.push('Keep Region, or filter to West before copying.');
  const batches=gpu.steps.filter(step=>step.kind==='copy').map(step=>({
    cells:step.rowIds.flatMap(id=>columns.map((key,i)=>({key,id,first:i===0}))),
    rows:step.rows,
  }));
  const valid=missing.length===0&&gpu.correct;
  return {cpu,gpu,columns,batches,missing,valid,solved:valid&&batches.length===1};
}


export function compareScanCosts(cpu,gpu){
  const checking=plan=>plan.steps.filter(step=>step.kind==='filter').reduce((sum,step)=>sum+step.end-step.start,0);
  const cpuCheck=checking(cpu), gpuCheck=checking(gpu);
  return {
    saved:cpuCheck-gpuCheck,
    overhead:(gpu.end-gpuCheck)-(cpu.end-cpuCheck),
    delta:cpu.end-gpu.end,
  };
}

export function smallQueryMoments(cpu,gpu) {
  const copy=gpu.steps.find(step=>step.kind==='copy');
  const checking=gpu.steps.find(step=>step.kind==='filter'&&step.end>cpu.end);
  const afterCpu=checking?Math.max(cpu.end,checking.start):cpu.end;
  const finish=Math.max(cpu.end,gpu.end);
  return [
    {start:0,end:copy.end*.82,text:'CPU checks 3 at a time. GPU waits for the rows to copy.'},
    {start:afterCpu+3,end:Math.min((checking?.end??finish)-3,afterCpu+65),text:'CPU is done. The GPU checks all 6 at once, but started late.'},
    {start:finish,end:finish,text:'Both find 2 matches. The GPU checked faster but spent longer getting started.'},
  ];
}
