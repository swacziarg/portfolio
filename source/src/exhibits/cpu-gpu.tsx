import React from "react";

const entities = [
  ["customers", "Customers", "People who buy"],
  ["orders", "Orders", "Purchases and totals"],
  ["products", "Products", "Things for sale"],
  ["items", "Order items", "What’s in an order"],
] as const;

const icons = {
  customers: "M7 8a3 3 0 1 0 6 0 3 3 0 0 0-6 0Zm-2 9v-2c0-4 10-4 10 0v2",
  orders: "M5 3h10v14l-2-1.5-3 1.5-3-1.5L5 17ZM8 7h4M8 10h4",
  products: "m3 6 7-3 7 3v8l-7 3-7-3ZM3 6l7 3 7-3M10 9v8",
  items: "m3 7 7-4 7 4-7 4Zm0 4 7 4 7-4m-14 4 7 4 7-4",
};

function Store() {
  return <section className="qm-store" aria-label="Store database">
    <div className="qm-schema">
      {entities.map(([id, name, caption]) => <button type="button" key={id} data-entity={id} className={"qm-entity qm-" + id} aria-pressed="false" disabled>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d={icons[id]} /></svg>
        <span><strong>{name}</strong><small>{caption}</small></span>
      </button>)}
      <span className="qm-edge qm-top" data-edge="customer-order" aria-hidden="true">→</span>
      <span className="qm-edge qm-down" data-edge="order-item" aria-hidden="true">↓</span>
      <span className="qm-edge qm-bottom" data-edge="product-item" aria-hidden="true">→</span>
    </div>
    <p data-entity-info className="qm-context" aria-live="polite">Tap a group to see how it connects.</p>
  </section>;
}

function Query() {
  return <section className="qm-query" aria-label="Query and answer">
    <button type="button" className="qm-question" data-question disabled>
      <span>How many orders cost more than $100?</span>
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
        <button type="button" className="qm-op" data-op aria-label="Filter: over $100" disabled><small>FILTER</small><strong>Over $100</strong></button>
        <span className="qm-arrow qm-out" aria-hidden="true">→</span>
        <small className="qm-rejected" data-rejected hidden></small>
      </div>
      <div className="qm-answer">
        <h2>Matching orders</h2><strong className="qm-count" data-count>0</strong>
        <div className="qm-accepted" data-accepted aria-hidden="true"></div>
      </div>
    </div>
    <p className="qm-announcement" role="status" data-result></p>
    <div className="qm-tools" data-tools hidden>
      <button type="button" className="qm-primary" data-unlock>Pick a processor →</button>
      <details><summary>See SQL</summary><pre><code>{"SELECT COUNT(*)\nFROM orders\nWHERE total > 100;"}</code></pre></details>
    </div>
  </section>;
}

function Hardware() {
  return <section className="qm-hardware" data-hardware hidden aria-labelledby="hardware-title">
    <div className="qm-hardware-head">
      <div><h2 id="hardware-title" tabIndex={-1}>Where should the filter run?</h2><p>Tap a processor or drag the filter onto it.</p></div>
      <button type="button" data-size>Try more orders</button>
    </div>
    <div className="qm-lanes">
      {(["cpu", "gpu"] as const).map((unit) => <section className={"qm-lane qm-" + unit} key={unit} data-lane={unit} aria-label={unit.toUpperCase() + " lane"}>
        <button type="button" data-run={unit}><strong>{unit.toUpperCase()}</strong><small>Run filter <span aria-hidden="true">→</span></small></button>
        {unit === "gpu" && <div className="qm-copy"><span data-copy>System memory → GPU memory</span><div aria-hidden="true"><i data-copy-bar /></div></div>}
        {unit === "cpu" && <div className="qm-local">Reads system memory</div>}
        <div className="qm-workers" data-workers aria-hidden="true">{Array.from({length: unit === "cpu" ? 3 : 9}, (_, i) => <i key={i} />)}</div>
        <p data-lane-state>Ready</p>
      </section>)}
    </div>
    <section className="qm-memory" aria-label="GPU memory">
      <div><h3>GPU memory</h3><span data-occupancy>0 / 24 slots</span><button type="button" data-evict hidden>Clear copy</button></div>
      <div data-memory className="qm-slots" aria-hidden="true">{Array.from({length: 24}, (_, i) => <i key={i} />)}</div>
    </section>
    <p data-score className="qm-score" role="status"></p>
    <details className="qm-note"><summary>About this machine</summary><p>This is a simulated discrete GPU with its own memory. Workers, memory slots and times are illustrative, not hardware specifications. The model charges for input copies when needed, launching GPU work, parallel filtering, and returning the answer.</p></details>
  </section>;
}

export function CpuGpu() {
  return <article className="query-lab" data-query-lab>
    <header className="qm-head"><p>An interactive database exhibit</p><h1>The Query Machine</h1></header>
    <React.Fragment><Store /><Query /><Hardware /></React.Fragment>
    <noscript><p>Enable JavaScript to explore the store and run a query.</p></noscript>
  </article>;
}
