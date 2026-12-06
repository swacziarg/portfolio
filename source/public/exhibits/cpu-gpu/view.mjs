import { bestTime, matches, missions, scorePlan } from './model.mjs';
import { take, drawFlow, revealStep, drawAttempts } from './board.mjs';

export function mount(root) {
  if (!root || root.dataset.mounted !== undefined) return;
  root.dataset.mounted = '';
  const documentBody = root.ownerDocument;
  const schema = root.querySelector('[data-screen=schema]');
  const workshop = root.querySelector('[data-screen=workshop]');
  const rows = [...schema.querySelectorAll('[data-sample-row]')];
  const check = take(schema, 'check');
  const reveal = take(schema, 'sql-reveal');
  const schemaFeedback = take(schema, 'schema-feedback');
  const start = take(schema, 'start');
  const form = take(workshop, 'config');
  const run = take(workshop, 'run');
  const verdict = take(workshop, 'verdict');
  const next = take(workshop, 'next');
  const restart = take(workshop, 'restart');
  const best = take(workshop, 'best');
  const flow = take(workshop, 'flow');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let mission = 'single', timer = 0, unlocked = false, entered = false;
  const history = { single: new Map(), dashboard: new Map() };

  function show(screen) {
    schema.hidden = screen !== schema;
    workshop.hidden = screen !== workshop;
    screen.querySelector('h2').focus({ preventScroll: true });
    screen.scrollIntoView({ block: 'start' });
  }

  for (const row of rows) {
    const input = take(row, 'select');
    input.disabled = false;
    input.addEventListener('change', () => { row.toggleAttribute('data-selected', input.checked); schemaFeedback.textContent = ''; });
    row.addEventListener('click', event => {
      if (!unlocked && !event.target.closest('label,input')) input.click();
    });
  }
  check.disabled = false;
  check.addEventListener('click', () => {
    const checked = rows.filter(row => take(row,'select').checked);
    const expected = rows.filter(row => matches(row.dataset.region, Number(row.dataset.total)));
    if (!checked.length) { schemaFeedback.textContent = 'Select the matching rows first.'; return; }
    if (checked.some(row => !expected.includes(row))) {
      schemaFeedback.textContent = 'At least one selection is outside West or isn’t over $100. Exactly $100 doesn’t count.';
      return;
    }
    if (checked.length < expected.length) {
      schemaFeedback.textContent = 'Those rows match. Look for another West order over $100.';
      return;
    }
    unlocked = true;
    for (const row of rows) take(row, 'select').disabled = true;
    check.hidden = true;
    schemaFeedback.textContent = checked.length + ' matching rows.';
    reveal.hidden = false;
    reveal.querySelector('h3').focus();
  });

  function config() {
    const data = new FormData(form);
    return { input: data.get('input'), device: data.get('device'), reuse: data.has('reuse') };
  }

  function attempts() {
    const scored = [...history[mission].values()].sort((a,b) => a.total - b.total);
    drawAttempts(take(workshop,'attempts'), scored);
    best.textContent = scored.length ? 'Best: ' + scored[0].total.toFixed(2) + ' ms' : '';
    const solved = scored.length && scored[0].total === bestTime(mission);
    next.hidden = !(mission === 'single' && solved && scored.length >= 2);
    restart.hidden = !(mission === 'dashboard' && solved);
  }

  function prepare(message) {
    clearTimeout(timer);
    run.textContent = 'Run plan';
    const options = config();
    const canKeep = mission === 'dashboard' && (options.device === 'gpu' || options.input === 'west');
    take(form,'keep-row').hidden = !canKeep;
    form.elements.reuse.disabled = !canKeep;
    const plan = scorePlan(mission, config());
    drawFlow(flow, plan);
    take(form,'constraint').textContent = plan.valid ? '' : plan.reason;
    verdict.textContent = message ?? 'Run the plan to see its simulated time and result.';
    return plan;
  }

  function enter(key) {
    mission = key;
    form.reset();
    take(workshop,'level').textContent = key === 'single' ? 'Round 1 of 2' : 'Round 2 of 2';
    take(workshop,'heading').textContent = missions[key].name;
    take(workshop,'brief').textContent = key === 'single' ?
      'Count West orders over $100. Find the fastest plan, and compare it with at least one other.' :
      'Run ten queries on the same table. The West filter stays the same; the minimum price goes from $100 to $190. Find the fastest plan for all ten together.';
    prepare();
    attempts();
    show(workshop);
  }

  start.addEventListener('click', () => {
    if (entered) { show(workshop); return; }
    entered = true;
    enter(mission);
  });
  take(workshop,'schema-back').addEventListener('click', () => {
    if (run.textContent === 'Restart run') prepare('Run canceled. Your plan is still selected.');
    start.textContent = 'Back to your plan →';
    show(schema);
  });
  next.addEventListener('click', () => enter('dashboard'));
  restart.addEventListener('click', () => {
    clearTimeout(timer);
    unlocked = entered = false;
    start.textContent = 'Plan the query →';
    mission = 'single';
    history.single.clear(); history.dashboard.clear();
    for (const row of rows) {
      const input = take(row,'select');
      input.disabled = input.checked = false;
      row.removeAttribute('data-selected');
    }
    schemaFeedback.textContent = '';
    check.hidden = false;
    reveal.hidden = true;
    show(schema);
  });

  form.addEventListener('change', () => prepare());
  form.addEventListener('submit', event => {
    event.preventDefault();
    const plan = prepare('Running query plan…');
    if (!plan.valid) {
      verdict.textContent = 'Plan rejected: it exceeds available GPU memory. No time recorded.';
      return;
    }
    const cards = [...flow.children];
    const level = mission;
    run.textContent = 'Restart run';
    let i = 0;
    function finish() {
      for (const card of cards) { delete card.dataset.active; revealStep(card); }
      history[level].set(plan.key, plan);
      const solved = plan.total === bestTime(level);
      const compareNeeded = level === 'single' && history[level].size < 2;
      verdict.textContent = plan.total.toFixed(2) + ' ms simulated. ' + (level === 'single'
        ? plan.counts[0].toLocaleString('en-US') + ' matching orders. '
        : plan.counts[0].toLocaleString('en-US') + ' matches at $100; ' + plan.counts.at(-1).toLocaleString('en-US') + ' at $190. ')
        + (solved ? 'Fastest plan in this model.' + (compareNeeded ? ' Compare one more plan to unlock the dashboard.' : '') : level === 'single' ? 'Try a different split between CPU and GPU.' : 'Can you do some work once instead of ten times?');
      run.textContent = 'Run plan';
      attempts();
    }
    if (motion.matches) { finish(); return; }
    function step() {
      if (!root.isConnected || documentBody.hidden || motion.matches || i === cards.length) { finish(); return; }
      if (i) { delete cards[i-1].dataset.active; revealStep(cards[i-1]); }
      cards[i++].dataset.active = '';
      timer = setTimeout(step, 145 + Math.min(430, plan.steps[i-1].cost * 6));
    }
    step();
  });
}

if (typeof document !== 'undefined') mount(document.querySelector('[data-query-lab]'));
