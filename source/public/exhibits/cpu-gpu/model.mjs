export const machine = Object.freeze({ cpuWorkers:3, gpuWorkers:9, gpuSlots:24 });
const duration = { cpuWave:410, gpuWave:165, launch:365, copyStart:220, copyUnit:22, readback:150 };
export const fmt = n => n.toLocaleString('en-US');

export function makePlan(dataset, device, resident = false) {
  const units = dataset.units;
  const frames = [];
  let end = 0;
  const add = (kind, ms, batch = []) => { frames.push({kind, start:end, end:end+ms, units:batch}); end += ms; };
  if (device === 'observe') for (const unit of units) add('filter',420,[unit]);
  if (device === 'cpu') {
    for (let i=0;i<units.length;i+=machine.cpuWorkers) add('filter',duration.cpuWave,units.slice(i,i+machine.cpuWorkers));
  }
  if (device === 'gpu') {
    // Reuse only when the complete input fits. Larger datasets use independent copy/filter batches.
    const retained = resident && units.length <= machine.gpuSlots;
    for (let i=0;i<units.length;i+=machine.gpuSlots) {
      const batch = units.slice(i,i+machine.gpuSlots);
      if (!retained) add('copy',duration.copyStart+duration.copyUnit*batch.length,batch);
      add('launch',duration.launch);
      for (let j=0;j<batch.length;j+=machine.gpuWorkers) add('filter',duration.gpuWave,batch.slice(j,j+machine.gpuWorkers));
    }
    add('return',duration.readback);
  }
  return { device, frames, end, total:units.reduce((sum,unit)=>sum+unit.matching,0), retained: device==='gpu' && resident };
}

export function stateAt(plan, time) {
  const done = plan.frames.filter(frame=>frame.kind==='filter'&&frame.end<=time).flatMap(frame=>frame.units);
  const frame = plan.frames.find(frame=>time<frame.end);
  const progress = frame ? Math.max(0,(time-frame.start)/(frame.end-frame.start)) : 1;
  const latestCopy = [...plan.frames].reverse().find(step=>step.kind==='copy'&&step.start<=time);
  const uploaded = latestCopy ? latestCopy.end<=time ? latestCopy.units.length : Math.floor(latestCopy.units.length*progress) : null;
  return { done, frame, progress, uploaded, count:done.reduce((sum,unit)=>sum+unit.matching,0) };
}
