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

const compareWorkloads = [
  { title: "Look up and scan", choices: [
    ["lookup", "Find one order", "Look up an order ID"],
    ["bulk", "Count orders over $100", "Read 24 prices from RAM"],
    ["scan", "Count different prices", "Prices already on the GPU"],
  ] },
  { title: "Move data", choices: [
    ["wide", "Copy whole orders", "18 orders, 3 fields each"],
    ["trim", "Copy only prices", "Same 18 orders, 1 field each"],
    ["join", "Join orders and items", "Working data spills to SSD"],
  ] },
  { title: "Answer store questions", choices: [
    ["rollup", "Units by product", "West orders over $100"],
    ["buyers", "Who bought in the West?", "Orders over $100, no repeats"],
    ["overlap", "Who bought big and small?", "One order >$150, another <$75"],
  ] },
] as const;

function Comparison() {
  return <section className="qz-lesson qp-compare-floor" data-comparison hidden aria-labelledby="qm-lesson-title">
    <div className="qp-compare-heading">
      <h2 id="qm-lesson-title" tabIndex={-1}>Same time. How much gets done?</h2>
      <p>DuckDB CPU vs. DuckDB with Sirius. Simulated, not benchmarked.</p>
    </div>
    <div className="qp-compare-picker" role="group" aria-label="Choose a workload">
      {compareWorkloads.map(({title,choices},index)=><div key={title} className="qp-compare-group" role="group" aria-labelledby={"qp-case-group-"+index}>
        <h3 id={"qp-case-group-"+index}>{title}</h3>
        <div className="qp-compare-cases">
          {choices.map(([id,label,note])=><button key={id} type="button" data-floor-case={id} aria-pressed={id==="lookup"}>
            <strong>{label}</strong><small>{note}</small>
          </button>)}
        </div>
      </div>)}
    </div>
    <div className="qp-compare-scenario">
      <h3 data-floor-task>Find one order by ID</h3>
      <p data-floor-setup>The CPU uses an index to go straight to the order. The GPU example scans 24 IDs from RAM.</p>
    </div>
    <section className="qp-algebra-plan" data-algebra-plan aria-label="Relational algebra plan" hidden>
      <p>Query plan <span className="qp-algebra-key">Rows in → out <b>CPU</b><b>GPU</b></span></p>
      <ol data-algebra-ops />
    </section>
    <div className="qp-compare-play">
      <div className="qp-compare-time" role="group" aria-label="Elapsed simulated ticks"><span>Same clock</span><strong><span data-floor-tick>0</span> / 12</strong></div>
      <div className="qp-compare-play-controls">
        <button type="button" data-floor-toggle>Pause</button>
        <button type="button" data-floor-skip>Skip to result</button>
      </div>
    </div>
    <div data-compare-floor />
    <div hidden><span data-floor-cpu-count>0</span><span data-floor-gpu-count>0</span></div>
    <p className="qp-compare-result" data-floor-result aria-live="polite"></p>
    <p className="qp-calibrated-ratio" data-floor-ratio hidden />
    <p className="qp-algebra-output" data-algebra-output hidden />
    <div className="qp-compare-actions">
      <details className="qp-compare-assumptions">
        <summary>Model rules and engine notes</summary>
        <p>Both sides get 12 teaching ticks. The lanes, fixed batch limit and sequential jobs are illustrations, not real hardware or an equal-price benchmark. The operator plans use actual sample rows but do not reproduce the optimizer’s exact plan.</p>
        <p>Sirius is a DuckDB extension. Operator support depends on the backend build and data types. If Sirius cannot run a plan, DuckDB runs it on CPU. The shuttle only shows a host-staged copy: real scans may prune columns and overlap transfer with compute. Preloaded VRAM skips that upload.</p>
        <p><a href="https://duckdb.org/docs/2.0/core_extensions/sirius">DuckDB’s Sirius extension</a> · <a href="https://github.com/sirius-db/sirius/blob/f213cd7d6db610f5226823f93603c93ce872ec58/docs/super-sirius/physical-plan-generation.md">Sirius plan coverage</a> · <a href="https://github.com/sirius-db/sirius/blob/f213cd7d6db610f5226823f93603c93ce872ec58/docs/super-sirius/memory-management.md">Sirius memory tiers</a></p>
        <p data-floor-costs />
        <div data-floor-calibration hidden>
          <p data-calibration-case="bulk" hidden><strong>What sets the ratio:</strong> the large cold-analytics example uses the scale of the <a href="https://developer.nvidia.com/blog/get-started-with-gpu-accelerated-duckdb-analytics-using-the-sirius-core-extension/">published 10 TB TPC-H comparison</a>. It was a whole suite on different tuned AWS instances, not this query. DuckDB included CSV output and Sirius excluded result export.</p>
          <p data-calibration-case="scan" hidden><strong>What sets the ratio:</strong> this warm DISTINCT example uses the scale of ClickBench Q5, using the faster of the last two reported times per engine. <a href="https://github.com/ClickHouse/ClickBench/blob/4603a432c459034383a12c0e46b0b19a1d21bc2e/duckdb/results/20261110/c7a.metal-48xl.json">DuckDB CPU data</a> and <a href="https://github.com/ClickHouse/ClickBench/blob/4603a432c459034383a12c0e46b0b19a1d21bc2e/sirius/results/20260309/lambda-GH200.json">Sirius GPU data</a> are different machines, dates, and software builds.</p>
        </div>
      </details>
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
  return <section className="qm-workload qp-shift" aria-labelledby="qm-workload-title" data-workload hidden>
    <p className="qz-kicker">Final challenge</p>
    <h2 id="qm-workload-title" tabIndex={-1}>The order factory</h2>
    <p className="qp-shift-goal">Choose CPU or GPU for each job. Beat the CPU-only shift in this model.</p>
    <div data-shift-floor />
    <p className="qp-shift-status" data-shift-status role="status">Choose a job below to set its route.</p>
    <ol className="qp-shift-tickets" aria-label="Jobs in dispatch order" data-shift-tickets />
    <div className="qp-shift-editor" data-shift-editor aria-labelledby="qp-shift-job-name">
      <h3 id="qp-shift-job-name" data-shift-name />
      <div className="qp-shift-routes" role="group" aria-label="Machine for the selected job">
        <button type="button" data-shift-cpu>CPU</button>
        <button type="button" data-shift-gpu>GPU</button>
      </div>
      <fieldset className="qp-shift-settings" data-shift-variant-wrap hidden>
        <legend>What should the GPU get?</legend>
        <p className="qp-shift-unit">One cell is one field value, like an order’s price.</p>
        <div data-shift-variant />
      </fieldset>
      <p className="qp-shift-hint" data-shift-hint />
      <div className="qp-shift-reorder" role="group" aria-label="When to run the selected job">
        <span data-shift-place />
        <button type="button" data-shift-earlier>← Earlier</button>
        <button type="button" data-shift-later>Later →</button>
      </div>
    </div>
    <div className="qp-shift-actions">
      <button type="button" className="qm-primary" data-shift-run>Run shift</button>
      <button type="button" data-shift-stop hidden>Show result</button>
      <button type="button" data-shift-reset>Reset routes</button>
    </div>
    <dl className="qp-scoreboard" data-shift-score aria-label="Shift times" />
    <p className="qp-shift-result" data-shift-result role="status" />
  </section>;
}

export function CpuGpu() {
  return <article className="query-lab" data-query-lab>
    <header className="qm-head"><span className="qp-eyebrow" data-chapter>01 / 04 · Store</span><h1>The Query Machine</h1><p className="qp-intro-purpose" data-exhibit-purpose>Find orders, then see what makes a CPU or GPU faster.</p></header>
    <nav className="qz-nav" aria-label="Exhibit pages" data-secondary-nav>
      <button type="button" data-mode="intro" aria-pressed="true" disabled>Store</button>
      <button type="button" data-mode="lab" aria-pressed="false" disabled>West orders</button>
      <button type="button" data-mode="lesson" aria-pressed="false" disabled>Compare</button>
      <button type="button" data-mode="game" aria-pressed="false" disabled>Factory</button>
    </nav>
    <div data-store><Store /></div>
    <React.Fragment><FirstQuery /><WestOrders /><Comparison /><Workload /></React.Fragment>
    <noscript><p>Enable JavaScript to explore the store and run a query.</p></noscript>
  </article>;
}
