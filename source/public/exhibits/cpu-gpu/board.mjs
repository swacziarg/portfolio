import { lanes } from './model.mjs';

export const take = (root, key) => root.querySelector('[data-' + key + ']');
export const say = (el, value) => { if (el.textContent !== value) el.textContent = value; };

export function createBoard(root, gpu) {
  const memory = take(root, 'memory');
  const tally = take(root, 'count');
  const status = take(root, 'stage');
  const pieceGroups = ['slots', 'workers', 'orders'].map(key => Array.from(take(root, key).children));
  const paint = (nodes, total, filled) => nodes.forEach((el, i) => {
    if (el.hidden !== (i >= total)) el.hidden = i >= total;
    el.toggleAttribute('data-filled', i < filled);
  });
  return (race, state, phase) => {
    const { orders, room } = race;
    const { kind, done, working, loaded } = state ?? { kind: 'ready', done: 0, working: 0, loaded: 0 };
    const shelf = gpu ? room : 24;
    const fill = gpu ? loaded : orders;
    paint(pieceGroups[0], shelf, fill);
    paint(pieceGroups[1], gpu ? lanes.gpu : lanes.cpu, working);
    paint(pieceGroups[2], orders, done);
    say(memory, gpu ? loaded + ' / ' + room : orders + (orders === 1 ? ' order' : ' orders'));
    say(tally, done + ' / ' + orders);
    const batch = Math.floor(done / room) + 1;
    const batches = Math.ceil(orders / room);
    say(status, kind === 'ready' ? (gpu ? 'Must copy the orders first' : 'Can read the orders directly')
      : kind === 'copy' ? (batches > 1 ? 'Copying batch ' + batch + ' of ' + batches : 'Copying to GPU…')
      : kind === 'check' ? 'Checking ' + working + (working === 1 ? ' order…' : ' orders…')
      : phase === 'winner' ? 'Finished first' : 'Finished');
    root.dataset.phase = phase;
    root.dataset.step = kind;
  };
}

