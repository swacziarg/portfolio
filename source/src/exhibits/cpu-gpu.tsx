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
    <p className="qp-diagram-label">Store database</p>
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

function QueryParts({parts}: {parts: string[]}) {
  return <ol className="qp-query-parts" aria-label="Query steps">{parts.map(part=><li key={part}>{part}</li>)}</ol>;
}

function FirstQuery() {
  return <section className="qm-query" data-intro aria-labelledby="qm-question">
    <h2 id="qm-question" tabIndex={-1}>Which orders are over $100?</h2>
    <QueryParts parts={["Scan Orders","Filter: total > $100","Show matching orders"]} />
    <div className="qz-intro-orders" data-example-source />
    <div className="qp-filter-output" data-example-output hidden><span>Matched prices</span><div data-pass-copies /></div>
    <p data-example-answer role="status" />
    <button type="button" className="qm-primary" data-example disabled>Check the orders</button>
  </section>;
}

function Comparison() {
  return <section className="qz-lesson" data-comparison hidden aria-labelledby="qm-lesson-title">
    <p className="qz-kicker" data-position aria-live="polite" />
    <h2 id="qm-lesson-title" data-title tabIndex={-1} />
    <p className="qp-compare-query" data-question />
    <p className="qp-compare-context" data-compare-context />
    <ol className="qp-query-parts" aria-label="Query steps" data-query-parts />
    <div className="qp-compare-top">
      <div className="qp-scale" data-scale role="group" aria-label="Order count for both routes"><span className="qp-scale-label">Input size</span>
        <button type="button" data-size="small">6 orders</button>
        <button type="button" data-size="large">24 orders</button>
      </div>
      <button type="button" className="qm-primary" data-reveal>Run on CPU and GPU</button>
    </div>
    <div data-evidence hidden>
      <section className="qz-beats" data-beats hidden aria-label="Three moments in the small query">
        <p data-beat-caption role="status"></p>
        <div>
          <button type="button" data-beat="0">Copy to GPU</button>
          <button type="button" data-beat="1">CPU finishes</button>
          <button type="button" data-beat="2">Both finish</button>
          <button type="button" data-beat-play>Pause</button>
        </div>
      </section>
      <div className="qz-scrub" data-scrub-panel><label htmlFor="qz-time">Scrub the run <output data-clock /></label><input id="qz-time" type="range" min="0" max="1" step="any" defaultValue="0" data-scrub /><button type="button" data-pause-motion>Pause</button> <button type="button" data-skip-motion>Show result</button> <button type="button" data-parallel-frame hidden>See 3 vs. 9 working</button></div>
      <p className="qp-flow-guide">Every price on a worker is an order being checked at the same time.</p>
      <div className="qz-panes" data-panes />
      <p className="qz-explain" role="status" data-takeaway />
    </div>
    <div className="qz-navigation">
      <button type="button" data-back>← Back</button><button type="button" className="qm-primary" data-next>Next →</button>
    </div>
  </section>;
}

function WestOrders() {
  return <section className="qz-memory-lab" data-lab hidden aria-labelledby="qz-lab-title">
    <h2 id="qz-lab-title" tabIndex={-1}>Which West orders are over $100?</h2>
    <figure className="qp-sorter" data-order-sheet data-state="ready">
      <div className="qp-sort-board" aria-hidden="true">
        <span className="qp-sort-intake">60 orders in</span>
        <span className="qp-sort-gate qp-sort-region" data-sort-region>West?</span>
        <span className="qp-sort-gate qp-sort-price" data-sort-price>Over $100?</span>
        <svg className="qp-sort-tracks" viewBox="0 0 600 210" preserveAspectRatio="none">
          <path className="qp-sort-belt" d="M0 76H396 M216 76C216 125 100 119 100 188 M396 76C396 125 300 120 300 188 M396 76C464 76 500 124 500 188" />
          <path className="qp-sort-track qp-sort-main" d="M0 76H396" />
          <path className="qp-sort-track qp-sort-east" d="M216 76C216 125 100 119 100 188" />
          <path className="qp-sort-track qp-sort-low" d="M396 76C396 125 300 120 300 188" />
          <path className="qp-sort-track qp-sort-yes" d="M396 76C464 76 500 124 500 188" />
          <path className="qp-sort-arrows" d="m142 71 6 5-6 5m144-10 6 5-6 5 M95 179l5 6 5-6m190 0 5 6 5-6m190 0 5 6 5-6" />
        </svg>
        <div className="qp-sort-tickets" data-sort-tickets />
      </div>
      <div className="qp-sort-bins">
        <div className="qp-sort-bin qp-sort-bin-east"><strong>East</strong><span><b data-east-count>0</b> skipped</span></div>
        <div className="qp-sort-bin qp-sort-bin-low"><strong>$100 or less</strong><span><b data-low-count>0</b> skipped</span></div>
        <div className="qp-sort-bin qp-sort-bin-yes"><strong>Matches</strong><span><b data-match-count>0</b> kept</span></div>
      </div>
      <figcaption className="qp-sort-result" role="status" data-pack-result>Skip East orders before checking prices.</figcaption>
      <details className="qp-sort-ids" data-sort-ids hidden><summary>Matching order IDs</summary><p data-sort-answer /></details>
    </figure>
    <button type="button" className="qm-primary qp-sheet-action" data-pack-step>Run the sorter</button>
  </section>;
}

function Workload() {
  return <section className="qm-workload qp-factory" aria-labelledby="qm-workload-title" data-workload hidden>
    <p className="qz-kicker">Final challenge</p>
    <h2 id="qm-workload-title" tabIndex={-1}>The order factory</h2>
    <p>Try one lookup. Then route five jobs and beat the CPU-only time.</p>
    <div className="qp-factory-frame">
      <ol data-dispatch-tickets className="qp-dispatch-tickets" aria-label="Jobs in dispatch order" hidden />
      <div className="qp-factory-belt" data-factory-belt>
        <span className="qp-factory-input">Incoming jobs</span>
        <svg className="qp-factory-pipes" viewBox="0 0 400 186" preserveAspectRatio="none" aria-hidden="true">
          <path className="qp-belt-cpu" d="M200 18V30 Q200 41 184 41H106 Q94 41 94 55V126 Q94 141 110 141H185 Q200 141 200 154V170" />
          <path className="qp-belt-gpu" d="M200 18V30 Q200 41 216 41H294 Q306 41 306 55V126 Q306 141 290 141H215 Q200 141 200 154V170" />
        </svg>
        <div className="qp-factory-machines">
          <div className="qp-factory-machine" data-machine="cpu">
            <strong>CPU</strong>
            <div className="qp-machine-slots" aria-hidden="true"><i /><i /><i /></div>
            <small>Reads orders directly</small>
          </div>
          <div className="qp-factory-machine" data-machine="gpu">
            <strong>GPU</strong>
            <div className="qp-machine-slots" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} />)}</div>
            <small data-factory-memory>No saved copy</small>
            <span className="qp-cache-meter" data-cache-meter aria-hidden="true" />
          </div>
        </div>
        <span className="qp-factory-output" data-factory-output>Results</span>
        <span className="qp-belt-packet" data-factory-packet aria-hidden="true" hidden>1</span>
      </div>
      <div className="qp-factory-readout">
        <p data-factory-phase>Pick a machine for the first job.</p>
        <button type="button" data-factory-skip hidden>Skip animation</button>
      </div>
    </div>
    <div className="qz-first-job" data-first-job>
      <p className="qz-kicker">First job</p>
      <h3>Find order #3 <span className="qp-request-mark" aria-hidden="true">#03</span></h3>
      <QueryParts parts={["Index lookup: order #3","Return the order"]} />
      <p>Pick a machine to see what one lookup costs.</p>
      <div className="qz-actions">
        <button type="button" className="qm-primary" data-first-route="cpu">Run on CPU</button>
        <button type="button" className="qm-primary" data-first-route="gpu">Run on GPU</button>
      </div>
      <p role="status" data-first-score />
      <button type="button" className="qm-primary" data-open-queue hidden>Open the full queue →</button>
    </div>
    <div data-full-queue hidden>
      <p className="qz-constraint">Jobs run top to bottom. If you keep a GPU copy, a later job can reuse it.</p>
      <div className="qz-actions"><button type="button" className="qm-primary" data-run-queue>Run shift</button><button type="button" data-reset-plan>Reset to CPU</button></div>
      <p className="qm-score" role="status" data-queue-score />
      <dl className="qp-scoreboard" data-scoreboard hidden />
      <ol data-jobs className="qm-jobs" />
      <button type="button" className="qp-back-to-run" data-back-to-run>Back to Run shift ↑</button>
      <div className="qz-job-detail" data-job-detail hidden />
      <details className="qp-factory-history" data-factory-history hidden>
        <summary>Recent shifts</summary>
        <ol data-attempts className="qm-attempts" aria-label="Recent workload attempts" />
      </details>
    </div>
  </section>;
}

export function CpuGpu() {
  return <article className="query-lab" data-query-lab>
    <header className="qm-head"><span className="qp-eyebrow" data-chapter>01 / 04 · Store</span><h1>The Query Machine</h1><p className="qp-intro-purpose" data-exhibit-purpose>Find orders, then see what makes a CPU or GPU faster.</p></header>
    <nav className="qz-nav" aria-label="Exhibit pages" data-secondary-nav hidden>
      <button type="button" data-mode="intro" aria-pressed="true" disabled>Store</button>
      <button type="button" data-mode="lab" aria-pressed="false" disabled>West orders</button>
      <button type="button" data-mode="lesson" aria-pressed="false" disabled>Compare</button>
      <button type="button" data-mode="game" aria-pressed="false" disabled>Factory</button>
    </nav>
    <div data-store><Store /></div>
    <React.Fragment><FirstQuery /><WestOrders /><Comparison /><Workload /></React.Fragment>
    <p className="qm-model-note" data-model-note hidden>These timings explain the trade-offs. They’re not hardware benchmarks.</p>
    <noscript><p>Enable JavaScript to explore the store and run a query.</p></noscript>
  </article>;
}
