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

function Query() {
  return <section className="qm-query" aria-label="Query and answer">
    <button type="button" className="qm-question" data-question disabled>
      <span data-prompt>How many orders cost more than $100?</span>
      <span data-question-verb>Run query <span aria-hidden="true">→</span></span>
    </button>
    <div className="qm-belt" data-belt hidden>
      <div className="qm-source">
        <h2 data-source-label>Orders</h2>
        <div className="qm-tile-grid" data-source></div>
        <small data-source-note>The original rows stay here.</small>
      </div>
      <div className="qm-gate">
        <span className="qm-arrow qm-in" aria-hidden="true">→</span>
        <button type="button" className="qm-op" data-op aria-label="Filter: over $100" disabled><small data-op-kind>FILTER</small><strong data-operation>Over $100</strong></button>
        <span className="qm-arrow qm-out" aria-hidden="true">→</span>
        <small className="qm-rejected" data-rejected hidden></small>
      </div>
      <div className="qm-answer">
        <h2 data-answer-title>Matching orders</h2><strong className="qm-count" data-count>0</strong>
        <div className="qm-accepted" data-accepted aria-hidden="true"></div>
      </div>
    </div>
    <p className="qm-announcement" role="status" data-result></p>
  </section>;
}

function Hardware() {
  return <section className="qm-hardware" data-hardware hidden aria-labelledby="hardware-title">
    <div className="qm-hardware-head">
      <div><h2 id="hardware-title" tabIndex={-1}>Where should the filter run?</h2><p data-instruction>Drag the highlighted filter to CPU or GPU, or tap a lane.</p></div>
    </div>
    <div className="qm-options" data-options hidden>
      <button type="button" data-option="half" aria-pressed="false" hidden>Half-size batches</button>
      <button type="button" data-option="early" aria-pressed="false" hidden>Filter rows first</button>
      <button type="button" data-option="project" aria-pressed="false" hidden>Copy only needed fields</button>
      <button type="button" data-option="pin" aria-pressed="false" hidden>Keep West rows on GPU</button>
      <button type="button" data-cutoff hidden>Change cutoff to $125</button>
    </div>
    <div className="qm-lanes">
      {(["cpu", "gpu"] as const).map((unit) => <section className={"qm-lane qm-" + unit} key={unit} data-lane={unit} aria-label={unit.toUpperCase() + " lane"}>
        <button type="button" data-run={unit}><strong>{unit.toUpperCase()}</strong><small data-lane-action>Choose <span aria-hidden="true">→</span></small></button>
        <div className="qm-assigned" data-assigned hidden>Filter placed here</div>
        {unit === "gpu" && <div className="qm-copy"><span data-copy>System memory → GPU memory</span><div aria-hidden="true"><i data-copy-bar /></div></div>}
        {unit === "cpu" && <div className="qm-local">Reads system memory</div>}
        <div className="qm-workers" data-workers aria-hidden="true">{Array.from({length: unit === "cpu" ? 3 : 9}, (_, i) => <i key={i} />)}</div>
        <p data-lane-state>Ready</p>
        <button type="button" className="qm-primary qm-execute" data-execute aria-label={"Run query on " + unit.toUpperCase()} hidden>Run query</button>
        {unit === "gpu" && <section className="qm-memory" aria-label="GPU memory">
          <div><h3>GPU memory</h3><span data-occupancy>0 / 96 cells</span><button type="button" data-evict hidden>Evict</button></div>
          <div data-memory className="qm-slots" aria-hidden="true">{Array.from({length: 24}, (_, i) => <i key={i} />)}</div>
        </section>}
      </section>)}
    </div>
    <ol className="qm-steps" aria-label="Execution steps" data-steps></ol>
    <p data-score className="qm-score" role="status"></p>
  </section>;
}

function Workload() {
  return <section className="qm-workload" aria-label="Mixed workload" data-workload hidden>
    <h2>Plan the queue</h2>
    <p>Pick a route for each job. Move a job earlier if another can reuse its input.</p>
    <ol data-jobs className="qm-jobs"></ol>
    <button type="button" className="qm-primary" data-run-queue>Run workload →</button>
    <p className="qm-score" role="status" data-queue-score></p>
    <ol data-attempts className="qm-attempts" aria-label="Recent workload attempts"></ol>
    <button type="button" className="qm-link" data-reset>Start campaign over</button>
  </section>;
}

export function CpuGpu() {
  return <article className="query-lab" data-query-lab>
    <header className="qm-head"><p>An interactive database exhibit <span data-round hidden /></p><h1>The Query Machine</h1></header>
    <React.Fragment><Store /><Query /><Hardware /><Workload /></React.Fragment>
    <div className="qm-next" data-next-panel hidden>
      <p data-next-hint role="status"></p><button type="button" className="qm-primary" data-next hidden>Next →</button>
    </div>
    <p className="qm-model-note" data-model-note hidden>Discrete GPU model. Times and capacities are illustrative, not hardware benchmarks.</p>
    <noscript><p>Enable JavaScript to explore the store and run a query.</p></noscript>
  </article>;
}
