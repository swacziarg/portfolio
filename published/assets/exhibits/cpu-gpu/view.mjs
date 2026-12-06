import { buildRace, sample } from './model.mjs';
import { createBoard, take, say } from './board.mjs';

function explain(id, race) {
  if (race.onGpu && id === 'one') return 'No copy, but the CPU still finishes first here. The GPU has to launch work for just one row.';
  if (race.onGpu) return 'The GPU skips the copy because the rows are already there.';
  if (id === 'one') return 'CPU finishes first here. Copying one row costs more time than filtering it.';
  if (id === 'many') return 'GPU finishes first here. It checks all twelve together, making up for the copy.';
  if (race.room === 6) return 'CPU finishes first here. The GPU can only fit six rows, so it copies four batches.';
  return 'GPU finishes first here. With space for twelve rows, it copies two batches instead of four.';
}

export function mount(root) {
  if (!root || root.dataset.mounted !== undefined) return;
  root.dataset.mounted = '';
  const choices = [...root.querySelectorAll('[data-work]')];
  const run = take(root, 'run');
  const resident = take(root, 'resident');
  const room = take(root, 'room');
  const output = take(root, 'output');
  const matches = take(root, 'matches');
  const result = take(root, 'result');
  const cpu = createBoard(root.querySelector('[data-board=cpu]'), false);
  const gpu = createBoard(root.querySelector('[data-board=gpu]'), true);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let id = 'many', frame = 0;
  const nextPlan = () => buildRace(id, { expanded: room.checked, resident: resident.checked });

  function render(race, time) {
    cpu(race, time == null ? null : sample(race.cpu, time));
    gpu(race, time == null ? null : sample(race.gpu, time));
    output.toggleAttribute('data-complete', time != null && time >= race.end);
    say(matches, race.matches + (race.matches === 1 ? ' matching row' : ' matching rows'));
  }

  function reset() {
    cancelAnimationFrame(frame);
    for (const el of choices) el.setAttribute('aria-pressed', String(el.dataset.work === id));
    take(root, 'resident-row').hidden = id === 'memory';
    take(root, 'room-row').hidden = id !== 'memory';
    say(run, 'Run query');
    say(result, id === 'memory' ? 'Try doubling GPU memory. The query and rows stay the same.' :
      'Try running with and without a copy already on the GPU.');
    render(nextPlan(), null);
  }

  function start() {
    cancelAnimationFrame(frame);
    const race = nextPlan();
    say(run, 'Restart');
    say(result, 'Watch the highlighted steps.');
    const finish = () => {
      render(race, race.end);
      say(run, 'Run again');
      say(result, explain(id, race));
    };
    if (reduced.matches) { finish(); return; }
    render(race, 0);
    const started = performance.now();
    const tick = now => {
      const time = Math.max(0, now - started) / 1.2;
      if (!root.isConnected || reduced.matches || time >= race.end) { finish(); return; }
      render(race, time);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  take(root, 'workloads').disabled = false;
  resident.disabled = room.disabled = run.disabled = false;
  for (const el of choices) el.addEventListener('click', () => { id = el.dataset.work; reset(); });
  resident.addEventListener('change', reset);
  room.addEventListener('change', reset);
  run.addEventListener('click', start);
  reset();
}

if (typeof document !== 'undefined') mount(document.querySelector('[data-query-lab]'));
