export const take = (root, key) => root.querySelector('[data-' + key + ']');

function el(tag, className, label) {
  const node = document.createElement(tag);
  node.className = className;
  if (label != null) node.textContent = label;
  return node;
}

export function drawFlow(root, plan) {
  const cards = plan.steps.map(step => {
    const card = el('li', 'qp-step');
    card.dataset.kind = step.device === 'CPU' ? 'cpu' : step.device === 'GPU' || step.device.includes('GPU') ? 'gpu' : 'neutral';
    const line = el('div', 'qp-step-line');
    line.append(el('span', 'qp-step-device', step.device));
    const time = el('span', 'qp-step-time', step.cost > 0 ? step.cost.toFixed(2) + ' ms' : '');
    time.hidden = true;
    line.append(time);
    card.append(line, el('strong', 'qp-step-title', step.title), el('small', 'qp-step-caption', step.text));
    if (step.detail) {
      const breakdown = el('small', 'qp-step-detail', step.detail);
      breakdown.hidden = true;
      card.append(breakdown);
    }
    return card;
  });
  root.replaceChildren(...cards);
  return cards;
}

export function revealStep(card) {
  for (const node of card.querySelectorAll('.qp-step-time, .qp-step-detail')) node.hidden = false;
}

export function drawAttempts(root, attempts) {
  root.replaceChildren(...attempts.map(({ name, total }) => {
    const li = el('li', 'qp-attempt');
    li.append(el('span', '', name), el('strong', '', total.toFixed(2) + ' ms'));
    return li;
  }));
}
