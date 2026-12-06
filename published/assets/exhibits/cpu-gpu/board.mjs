import { lanes } from './model.mjs';

export const take = (root, key) => root.querySelector('[data-' + key + ']');
export const say = (el, value) => { if (el.textContent !== value) el.textContent = value; };

export function createBoard(root, gpu) {
  const source = take(root, 'source');
  const sourceNote = take(root, 'source-note');
  const prepare = take(root, 'prepare');
  const prepareNote = take(root, 'prepare-note');
  const width = take(root, 'width');
  const tally = take(root, 'count');
  const working = [...take(root, 'workers').children];
  return (race, state) => {
    const { orders, room, onGpu } = race;
    const { kind, done, batch, working: active } = state ?? { kind: 'ready', done: 0, working: 0 };
    const maximum = gpu ? room : lanes.cpu;
    const batches = gpu ? race.gpu.batches : race.cpu.batches;
    for (const [i, slot] of working.entries()) {
      slot.toggleAttribute('data-working', i < active);
      slot.toggleAttribute('data-unavailable', i >= maximum);
    }
    root.dataset.step = kind;
    root.dataset.skip = String(!gpu || onGpu);
    say(source, gpu && onGpu ? 'GPU memory' : 'System memory');
    say(sourceNote, orders + (orders === 1 ? ' row to read' : ' rows to read'));
    say(prepare, !gpu ? 'No GPU copy' : onGpu ? 'Skip the copy' : 'Copy into GPU memory');
    say(prepareNote, !gpu ? 'Read system memory directly' : onGpu ? 'The GPU already has the rows' :
      kind === 'copy' && batches > 1 ? 'Copying batch ' + batch + ' of ' + batches :
      batches > 1 ? batches + ' batches; room for ' + room + ' rows' :
      'Original stays in system memory');
    say(width, 'Up to ' + maximum + ' at once in this model');
    say(tally, done + ' / ' + orders + ' checked');
  };
}
