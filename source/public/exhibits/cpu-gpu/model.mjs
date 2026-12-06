// Relative durations for the visual, not claims about particular hardware.
export const sizes = { one: 1, many: 12, memory: 24 };
export const lanes = { cpu: 4, gpu: 12 };
const prices = [128, 36, 108, 82, 234, 68, 92, 100, 114, 17, 62, 149, 40, 176, 110, 51, 219, 96, 52, 129, 43, 75, 155, 89];

function plan(device, orders, batchSize, upload) {
  let end = 0;
  let batch = 0;
  const stages = [];
  const add = (kind, count, done, duration) => {
    stages.push({ kind, count, done, batch, start: end, end: end + duration });
    end += duration;
  };
  for (let done = 0; done < orders; done += batchSize) {
    const count = Math.min(batchSize, orders - done);
    batch++;
    if (upload) add('copy', count, done, 540 + count * 24);
    add('check', count, done, device === 'cpu' ? 510 : 440 + 135);
  }
  return { stages, end, batches: batch };
}

export function buildRace(id, { expanded = false, resident = false } = {}) {
  const orders = sizes[id];
  const room = id === 'memory' && !expanded ? 6 : 12;
  const onGpu = resident && orders <= room;
  const cpu = plan('cpu', orders, lanes.cpu, false);
  const gpu = plan('gpu', orders, room, !onGpu);
  const matches = prices.slice(0, orders).filter(price => price > 100).length;
  return { orders, room, onGpu, matches, cpu, gpu, end: Math.max(cpu.end, gpu.end) };
}

export function sample(track, t) {
  const stage = track.stages.find(({ end }) => t < end);
  if (!stage) {
    const last = track.stages.at(-1);
    return { kind: 'done', done: last.done + last.count, working: 0 };
  }
  return { kind: stage.kind, done: stage.done, working: stage.kind === 'check' ? stage.count : 0, batch: stage.batch };
}
