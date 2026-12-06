import { buildRace, sample, scenarios } from './model.mjs';
import { createBoard, take, say } from './board.mjs';

const outcomes = {
  one: 'CPU wins. Checking one order is quick. Copying it to the GPU takes longer than doing the work.',
  many: 'GPU wins. It has to copy the orders first, but then it checks all twelve together.',
  memory: 'CPU wins. The GPU has to stop and copy four separate batches.',
  expanded: 'GPU wins. With twice the room it makes two trips instead of four.',
};
const nextStep = { one: 'many', many: 'memory' };
const nextLabel = { one: 'Try 12 orders →', many: 'Try a bigger table →' };

export function mount(root) {
  if (!root || root.dataset.mounted !== undefined) return;
  root.dataset.mounted = '';
  const controls = Array.from(root.querySelectorAll('[data-work]'));
  const run = take(root, 'run');
  const next = take(root, 'next');
  const compare = take(root, 'compare');
  const prompt = take(root, 'prompt');
  const result = take(root, 'result');
  const cpu = createBoard(root.querySelector('[data-board=cpu]'), false);
  const gpu = createBoard(root.querySelector('[data-board=gpu]'), true);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const on = (el, fn) => el.addEventListener('click', fn);
  let id = 'one', expanded = false, frame = 0;

  const idleText = { one: 'The first race uses one order.', many: 'Both sides check the same twelve orders.', memory: 'Both sides check the same twenty-four orders.' };
  function render(race, time) {
    for (const [device, draw] of [['cpu', cpu], ['gpu', gpu]]) {
      const track = race[device];
      const other = race[device === 'cpu' ? 'gpu' : 'cpu'];
      const state = time == null ? null : sample(track, time);
      draw(race, state, state?.kind === 'done' ? (track.end < other.end ? 'winner' : 'done') : '');
    }
  }

  function choose(key) {
    cancelAnimationFrame(frame);
    id = key;
    expanded = false;
    for (const button of controls) button.setAttribute('aria-pressed', String(button.dataset.work === key));
    say(prompt, scenarios[id].prompt);
    say(result, idleText[id]);
    run.innerHTML = 'Run race <span aria-hidden="true">→</span>';
    next.hidden = compare.hidden = true;
    render(buildRace(id), null);
  }

  function start() {
    cancelAnimationFrame(frame);
    next.hidden = compare.hidden = true;
    const race = buildRace(id, expanded);
    say(result, 'Race running. Watch both sides.');
    run.innerHTML = 'Restart race <span aria-hidden="true">↻</span>';
    const finish = () => {
      render(race, race.end);
      say(result, outcomes[expanded ? 'expanded' : id]);
      run.innerHTML = 'Run again <span aria-hidden="true">↻</span>';
      if (nextStep[id]) {
        say(next, nextLabel[id]);
        next.hidden = false;
      } else {
        say(compare, expanded ? 'Try with less room' : 'Give the GPU more room');
        compare.hidden = false;
      }
    };
    if (reduced.matches) { finish(); return; }
    render(race, 0);
    const startTime = performance.now();
    const tick = now => {
      if (!root.isConnected) { finish(); return; }
      const time = Math.max(0, now - startTime) / 1.4;
      if (reduced.matches || time >= race.end) finish();
      else {
        render(race, time);
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
  }

  for (const button of controls) {
    button.disabled = false;
    on(button, () => choose(button.dataset.work));
  }
  run.disabled = false;
  on(run, start);
  on(next, () => {
    choose(nextStep[id]);
    run.focus({ preventScroll: true });
    start();
  });
  on(compare, () => {
    expanded = !expanded;
    say(prompt, expanded ? 'Same 24 orders, but the GPU now has room for twelve.' : scenarios[id].prompt);
    run.focus({ preventScroll: true });
    start();
  });
  choose('one');
}

if (typeof document !== 'undefined') mount(document.querySelector('[data-query-lab]'));
