// A deterministic teaching model. Milliseconds are simulated, not hardware measurements.
export const machine = Object.freeze({ rows: 1_000_000, west: 200_000, gpuCapacity: 250_000 });
export const missions = Object.freeze({
  single: { name: 'One query', thresholds: [100] },
  dashboard: { name: 'The dashboard', thresholds: [100, 110, 120, 130, 140, 150, 160, 170, 180, 190] },
});

const rates = { cpuFilter: 8, prepareWest: 9, copy: 24, copySetup: 0.4, gpuFilter: 1, launch: 0.18 };
const fmt = n => n.toLocaleString('en-US');
const millions = n => n / 1_000_000;
const round = n => Math.round(n * 100) / 100;
export const matches = (region, total, cutoff = 100) => region === 'West' && total > cutoff;

// Synthetic million-row snapshot: 1,000 West orders at each whole price from $21 to $220.
function countOver(cutoff) {
  let answer = 0;
  for (let price = 21; price <= 220; price++) if (matches('West', price, cutoff)) answer += 1_000;
  return answer;
}

export function scorePlan(mission, options) {
  const thresholds = missions[mission].thresholds;
  const { input, device } = options;
  const west = input === 'west', gpu = device === 'gpu', n = thresholds.length;
  const reuse = n > 1 && (west || gpu) && Boolean(options.reuse);
  const rows = west ? machine.west : machine.rows;
  const batch = Math.min(rows, machine.gpuCapacity);
  const batches = Math.ceil(rows / machine.gpuCapacity);
  const steps = [{ device: 'DATA', title: 'Read orders', text: fmt(machine.rows) + ' rows in system memory', cost: 0 }];
  const key = [input,device,reuse ? 'keep' : 'fresh'].join('/');
  const name = (west ? 'West first → ' : '') + device.toUpperCase() + (reuse ? ' + reuse' : '');

  if (reuse && gpu && rows > machine.gpuCapacity) {
    steps.push({ device: 'GPU', title: 'Keep rows in GPU memory', text: fmt(rows) + ' rows won’t fit', cost: null });
    return { valid: false, key, name, steps, rows, batches, reuse, reason: 'Keeping all ' + fmt(rows) + ' rows on the GPU exceeds its ' + fmt(machine.gpuCapacity) + '-row limit. Stream them in batches or narrow to West first.' };
  }
  if (west) {
    const preparations = reuse ? 1 : n;
    steps.push({ device: 'CPU', title: 'Keep West rows', text: fmt(machine.rows) + ' in → ' + fmt(rows) + ' out · ' + (preparations === 1 ? 'prepare once' : preparations + ' preparations'), cost: rates.prepareWest * preparations });
  }
  if (!gpu) {
    steps.push({ device: 'CPU', title: 'Filter and count', text: fmt(rows) + ' rows per query' + (west ? ' · price > cutoff' : ' · West and price > cutoff'), cost: rates.cpuFilter * millions(rows) * n });
  } else {
    const copy = rates.copy * millions(rows) + rates.copySetup * batches;
    const work = rates.gpuFilter * millions(rows) + rates.launch * batches;
    if (batches > 1) {
      steps.push({ device: 'CPU → GPU', title: 'Copy → filter each batch', text: batches + ' batches of ' + fmt(batch) + ' rows per query', cost: (copy + work) * n,
        detail: round(copy * n) + ' ms copy + ' + round(work * n) + ' ms GPU work' });
    } else {
      steps.push({ device: 'CPU → GPU', title: 'Copy input to GPU memory', text: fmt(rows) + ' rows · ' + (reuse ? 'copy once' : n === 1 ? 'one copy' : n + ' copies'), cost: copy * (reuse ? 1 : n) });
      steps.push({ device: 'GPU', title: 'Filter and count', text: fmt(rows) + ' rows per query' + (west ? ' · price > cutoff' : ' · West and price > cutoff'), cost: work * n });
    }
  }
  const counts = thresholds.map(countOver);
  steps.push({ device: 'RESULT', title: n === 1 ? fmt(counts[0]) + ' matching orders' : '10 query results', text: n === 1 ? "West and total > $100" : 'Different cutoffs, same table snapshot', cost: 0 });
  return { valid: true, key, name, steps, rows, batches, reuse, counts, total: round(steps.reduce((sum, s) => sum + s.cost, 0)) };
}

export function bestTime(mission) {
  const all = [];
  for (const input of ['all', 'west']) for (const device of ['cpu', 'gpu']) for (const reuse of [false, true]) {
    const plan = scorePlan(mission, { input, device, reuse });
    if (plan.valid) all.push(plan.total);
  }
  return Math.min(...all);
}
