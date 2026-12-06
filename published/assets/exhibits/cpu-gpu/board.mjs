import { lanes } from './model.mjs';

export const take = (root, key) => root.querySelector('[data-' + key + ']');
export const say = (el, value) => { if (el.textContent !== value) el.textContent = value; };

export function createBoard(root, gpu) {
  const scene = take(root, 'scene');
  const ticket = take(root, 'ticket');
  const ticketLabel = take(root, 'ticket-label');
  const amount = take(root, 'ticket-amount');
  const stamp = take(root, 'stamp');
  const memory = take(root, 'memory');
  const tally = take(root, 'count');
  const status = take(root, 'stage');
  const pieceGroups = ['slots', 'workers', 'orders'].map(key => Array.from(take(root, key).children));
  const paint = (nodes, total, filled) => nodes.forEach((el, i) => {
    if (el.hidden !== (i >= total)) el.hidden = i >= total;
    el.toggleAttribute('data-filled', i < filled);
  });
  return (race, state, phase) => {
    const { orders, room, prices } = race;
    const { kind, done, working, loaded, progress } = state ?? { kind: 'ready', done: 0, working: 0, loaded: 0, progress: 0 };
    const crossing = gpu && kind !== 'ready' ? (kind === 'copy' ? progress : 1) : 0;
    scene.style.setProperty('--cross', (crossing * 100).toFixed(2) + '%');
    scene.dataset.step = kind;
    const batchSize = gpu ? room : lanes.cpu;
    const groupStart = kind === 'done' ? Math.floor((orders - 1) / batchSize) * batchSize : done;
    const batchCount = Math.min(batchSize, orders - groupStart);
    ticket.toggleAttribute('data-stack', batchCount > 1);
    if (orders === 1) {
      say(ticketLabel, 'Receipt #01');
      say(amount, '$' + prices[0]);
    } else {
      say(ticketLabel, 'Receipts');
      say(amount, (groupStart + 1) + '–' + (groupStart + batchCount));
    }
    stamp.hidden = kind !== 'done';
    if (kind === 'done') {
      const over = prices.filter(price => price > 100).length;
      say(stamp, orders === 1 ? 'Over $100' : over + ' over $100');
    }
    const shelf = gpu ? room : 24;
    const fill = gpu ? loaded : orders;
    paint(pieceGroups[0], shelf, fill);
    paint(pieceGroups[1], gpu ? lanes.gpu : lanes.cpu, working);
    paint(pieceGroups[2], orders, done);
    say(memory, gpu ? loaded + ' / ' + room : orders + (orders === 1 ? ' receipt' : ' receipts'));
    say(tally, done + ' / ' + orders);
    const batch = Math.floor(done / room) + 1;
    const batches = Math.ceil(orders / room);
    say(status, kind === 'ready' ? (gpu ? 'Ready to move' : 'Ready to check')
      : kind === 'copy' ? (batches > 1 ? 'Copying batch ' + batch + ' of ' + batches : 'Copying to GPU…')
      : kind === 'check' ? 'Checking ' + working + (working === 1 ? ' receipt…' : ' receipts…')
      : phase === 'winner' ? 'Finished first' : 'Finished');
    root.dataset.phase = phase;
    root.dataset.step = kind;
  };
}

