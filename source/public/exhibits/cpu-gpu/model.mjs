// Illustrative animation timings, not a hardware performance model.
export const scenarios = {
  one: { orders: 1, room: 12, prompt: 'Same receipt. The GPU has to move it before it can check the price.' },
  many: { orders: 12, room: 12, prompt: 'Can the GPU make up for the trip by checking twelve receipts at once?' },
  memory: { orders: 24, room: 6, prompt: 'Twenty-four receipts. The GPU tray only fits six at a time.' },
};
const prices = [128, 36, 108, 82, 234, 68, 92, 100, 114, 17, 62, 149, 40, 176, 110, 51, 219, 96, 52, 129, 43, 75, 155, 89];
export const lanes = { cpu: 4, gpu: 12 };
const CHECK = { cpu: 460, gpu: 390 };

function* batches(count, size) {
  for (let start = 0; start < count; start += size) yield Math.min(size, count - start);
}

function timeline(device, orders, room) {
  let end = 0;
  let done = 0;
  const stages = [];
  const add = (kind, count, duration) => {
    stages.push({ kind, count, done, start: end, end: end + duration });
    end += duration;
    if (kind === 'check') done += count;
  };
  for (const count of batches(orders, device === 'gpu' ? room : lanes.cpu)) {
    if (device === 'gpu') add('copy', count, 500 + count * 24);
    add('check', count, CHECK[device]);
  }
  return { stages, end };
}

export function buildRace(id, expanded = false) {
  const { orders, room: base } = scenarios[id];
  const room = id === 'memory' && expanded ? 12 : base;
  const cpu = timeline('cpu', orders, room);
  const gpu = timeline('gpu', orders, room);
  return { orders, room, prices: prices.slice(0, orders), cpu, gpu, end: Math.max(cpu.end, gpu.end) };
}

export function sample(track, t) {
  const stage = track.stages.find(({ end }) => t < end);
  if (!stage) {
    const last = track.stages.at(-1);
    return { kind: 'done', done: last.done + last.count, working: 0, loaded: last.count, progress: 1 };
  }
  const { kind, count, done, start, end } = stage;
  const progress = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return { kind, done, progress, working: kind === 'check' ? count : 0,
    loaded: kind === 'copy' ? Math.floor(count * progress) : count };
}
