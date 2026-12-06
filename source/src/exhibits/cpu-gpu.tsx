import React from "react";

const entities = [
  ["customers", "Customers", "id · name · email"],
  ["orders", "Orders", "id · customer_id · total · region"],
  ["products", "Products", "id · name · category"],
  ["items", "Order items", "order_id · product_id · quantity"],
] as const;

const icons = {
  customers: "M7 8a3 3 0 1 0 6 0 3 3 0 0 0-6 0Zm-2 9v-2c0-4 10-4 10 0v2",
  orders: "M5 3h10v14l-2-1.5-3 1.5-3-1.5L5 17ZM8 7h4M8 10h4",
  products: "m3 6 7-3 7 3v8l-7 3-7-3ZM3 6l7 3 7-3M10 9v8",
  items: "m3 7 7-4 7 4-7 4Zm0 4 7 4 7-4m-14 4 7 4 7-4",
};

function Branch({ position, edge, label }: {position: "top" | "down" | "bottom"; edge: string; label: string}) {
  const vertical = position === "down";
  return <span className={"qm-edge qm-" + position} data-edge={edge} role="img" aria-label={label}>
    <svg viewBox={vertical ? "0 0 24 42" : "0 0 42 24"} aria-hidden="true">
      <g transform={vertical ? "translate(24 0) rotate(90)" : undefined}>
        <path d="M2 12h11C23 12 25 4 34 4h5M13 12h26M13 12c10 0 12 8 21 8h5" />
        <path d="m35 1 4 3-4 3m0 2 4 3-4 3m0 2 4 3-4 3" />
      </g>
    </svg>
  </span>;
}

function Store() {
  return <section className="qm-store" aria-label="Store database">
    <div className="qm-schema">
      {entities.map(([id, name, caption]) => <button type="button" key={id} data-entity={id} className={"qm-entity qm-" + id} aria-pressed="false" disabled>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d={icons[id]} /></svg>
        <span><strong>{name}</strong><small>{caption}</small></span>
      </button>)}
      <Branch position="top" edge="customer-order" label="One customer can place many orders" />
      <Branch position="down" edge="order-item" label="One order can contain many order items" />
      <Branch position="bottom" edge="product-item" label="One product can appear in many order items" />
    </div>
    <p data-entity-info className="qm-context" aria-live="polite">Tap a group to trace its links.</p>
  </section>;
}

function FirstQuery() {
  return <section className="qm-query" data-intro aria-labelledby="qm-question">
    <h2 id="qm-question" tabIndex={-1}>How many orders cost more than $100?</h2>
    <div className="qz-example">
      <div><strong>Orders</strong><div className="qz-tiles" data-example-source /></div>
      <div className="qz-filter" aria-label="Filter: total over 100 dollars">Over $100 <span aria-hidden="true">→</span></div>
      <div><strong>Matches</strong><div className="qz-tiles" data-example-result /><p data-example-answer role="status" /></div>
    </div>
    <div className="qz-actions">
      <button type="button" className="qm-primary" data-example disabled>Show the answer</button>
      <button type="button" className="qm-primary" data-play-memory disabled>Play the memory puzzle →</button>
    </div>
  </section>;
}

function Comparison() {
  return <section className="qz-lesson" data-comparison hidden aria-labelledby="qm-lesson-title">
    <p className="qz-kicker" data-position />
    <h2 id="qm-lesson-title" data-title tabIndex={-1} />
    <p data-question />
    <button type="button" className="qm-primary" data-reveal>Watch both</button>
    <div data-evidence hidden>
      <div className="qz-panes" data-panes />
      <p className="qz-explain" role="status" data-takeaway />
      <div className="qz-scrub"><label htmlFor="qz-time">Drag through both runs <output data-clock /></label><input id="qz-time" type="range" min="0" max="1" defaultValue="0" data-scrub /><div data-snapshots className="qz-snapshots" /></div>
    </div>
    <div className="qz-navigation">
      <button type="button" data-back>← Back</button><button type="button" className="qm-primary" data-next>Next →</button>
    </div>
  </section>;
}

function MemoryPuzzle() {
  return <section className="qz-memory-lab" data-lab hidden aria-labelledby="qz-lab-title">
    <p className="qz-kicker">Memory puzzle</p>
    <h2 id="qz-lab-title" tabIndex={-1}>Make it fit in one copy.</h2>
    <p>Count West orders over $100. The GPU has room for 48 cells. Keep the answer right.</p>
    <div className="qz-pack">
      <div className="qz-package">
        <h3>Pack the input</h3>
        <button type="button" className="qz-west" data-west aria-pressed="false">Filter to West on CPU <span data-west-count>60 rows</span></button>
        <p>Tap a field to move it, or drag it to the other tray.</p>
        <div className="qz-dock" data-dock="gpu">
          <h4>Copy to GPU <small>one cell per field, per row</small></h4>
          <div data-fields="gpu" />
        </div>
        <div className="qz-dock" data-dock="cpu">
          <h4>Leave on CPU</h4>
          <div data-fields="cpu" />
        </div>
      </div>
      <div className="qz-bin">
        <h3>GPU memory <span data-cell-count>0 / 48</span></h3>
        <div className="qz-cells" aria-hidden="true" data-gpu-cells>{Array.from({length:48},(_,i)=><i key={i} />)}</div>
        <div className="qz-batch-nav">
          <button type="button" data-prev-batch aria-label="Previous copy">←</button>
          <p data-batch-legend />
          <button type="button" data-next-batch aria-label="Next copy">→</button>
        </div>
        <p className="qz-pack-metrics" data-pack-metrics />
        <p className="qz-pack-note" data-pack-note role="status" />
      </div>
    </div>
    <div className="qz-actions">
      <button type="button" className="qm-primary" data-check-pack>Try this pack</button>
      <button type="button" data-reset-pack>Reset pack</button>
    </div>
    <p className="qz-pack-result" role="status" data-pack-result />
  </section>;
}

function Workload() {
  return <section className="qm-workload" aria-labelledby="qm-workload-title" data-workload hidden>
    <p className="qz-kicker">Final challenge</p>
    <h2 id="qm-workload-title" tabIndex={-1}>Run the whole shift.</h2>
    <p>Five jobs. Same machine. Beat your last total time without changing any answers.</p>
    <p className="qz-constraint">Jobs run in order, one at a time. The GPU has 96 cells to share between saved data and new batches.</p>
    <ol data-jobs className="qm-jobs" />
    <div className="qz-actions"><button type="button" className="qm-primary" data-run-queue>Score this plan</button><button type="button" data-reset-plan>Reset to CPU</button></div>
    <p className="qm-score" role="status" data-queue-score />
    <div className="qz-job-detail" data-job-detail hidden />
    <ol data-attempts className="qm-attempts" aria-label="Recent workload attempts" />
  </section>;
}

export function CpuGpu() {
  return <article className="query-lab" data-query-lab>
    <header className="qm-head"><p>CPU vs. GPU databases</p><h1>The Query Machine</h1></header>
    <nav className="qz-nav" aria-label="Exhibit pages">
      <button type="button" data-mode="intro" aria-pressed="true" disabled>Store</button>
      <button type="button" data-mode="lab" aria-pressed="false" disabled>Play</button>
      <button type="button" data-mode="lesson" aria-pressed="false" disabled>Compare</button>
      <button type="button" data-mode="game" aria-pressed="false" disabled>Optimize workload</button>
    </nav>
    <div data-store><Store /></div>
    <React.Fragment><FirstQuery /><MemoryPuzzle /><Comparison /><Workload /></React.Fragment>
    <p className="qm-model-note" data-model-note hidden>Illustrative timings for a discrete GPU. This is not a hardware benchmark. Jobs do not overlap.</p>
    <noscript><p>Enable JavaScript to explore the store and run a query.</p></noscript>
  </article>;
}
