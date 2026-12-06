// Illustrative animation timings, not a hardware performance model.
export const scenarios = {
  one: { orders: 1, room: 12, prompt: 'Both start with the same order. Watch who can start checking first.' },
  many: { orders: 12, room: 12, prompt: 'Twelve orders this time. Watch how many each side can check at once.' },
  memory: { orders: 24, room: 6, prompt: 'The GPU only has room for six orders. Watch what happens when it fills up.' },
};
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
  return { orders, room, cpu, gpu, end: Math.max(cpu.end, gpu.end) };
}

export function sample(track, t) {
  const stage = track.stages.find(({ end }) => t < end);
  if (!stage) {
    const last = track.stages.at(-1);
    return { kind: 'done', done: last.done + last.count, working: 0, loaded: last.count };
  }
  const { kind, count, done, start, end } = stage;
  return { kind, done, working: kind === 'check' ? count : 0,
    loaded: kind === 'copy' ? Math.floor(count * Math.max(0, t - start) / (end - start)) : count };
}
