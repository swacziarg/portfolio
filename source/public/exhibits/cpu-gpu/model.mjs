// A teaching model, not hardware timing. A tile is a chunk of independent work.
export const CPU_LANES = 4;
export const GPU_LANES = 12;
export const workloads = {lookup:1, scan:16, wide:32};
const chunks = (list, width) => Array.from({length:Math.ceil(list.length/width)}, (_,i) => list.slice(i*width,(i+1)*width));

export function buildRace(workload, capacity, initial = []) {
 if (!(workload in workloads) || ![8,16].includes(capacity)) throw new RangeError('Unknown workload or capacity');
 const tiles = Array.from({length:workloads[workload]},(_,i)=>i);
 const cpu = [], gpu = [];
 let elapsed = 0;
 function push(deck, kind, length, ids = [], memory) {
  deck.push({kind, from:elapsed, to:elapsed+length, ids, memory});
  elapsed+=length;
 }
 push(cpu,'read',workload==='lookup'?1:2,tiles.slice(0,CPU_LANES));
 for (const wave of chunks(tiles,CPU_LANES)) push(cpu,'compute',3,wave);
 const cpuEnd = elapsed;
 elapsed = 0;
 let memory = [...new Set(initial.filter(id=>tiles.includes(id)))].slice(0,capacity);
 for (const wave of chunks(tiles,capacity)) {
  const missing = wave.filter(id=>!memory.includes(id));
  if(missing.length){
   const keep = memory.filter(id=>wave.includes(id));
   push(gpu,'copy',4+Math.ceil(missing.length/6),missing,keep);
   memory=[...keep,...missing];
  }
  push(gpu,'launch',1,[],memory);
  for(const batch of chunks(wave,GPU_LANES)) push(gpu,'compute',2,batch,memory);
 }
 push(gpu,'return',1,[],memory);
 return {tiles, cpu, gpu, cpuEnd, gpuEnd:elapsed, memory};
}

export function at(stages,tick,initial=[]) {
 const stage=stages.find(step=>step.from<=tick&&tick<step.to);
 const finished=stages.filter(step=>step.kind==='compute'&&step.to<=tick).flatMap(step=>step.ids);
 let memory=stage?.memory??stages.at(-1)?.memory??initial;
 if(stage?.kind==='copy') {
  const progress=Math.max(0,Math.min(1,(tick-stage.from)/(stage.to-stage.from)));
  memory=[...memory,...stage.ids.slice(0,Math.floor(progress*stage.ids.length))];
 }
 return {stage,finished,memory,done:tick>=stages.at(-1)?.to};
}
