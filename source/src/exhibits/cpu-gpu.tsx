import React from "react";

const previewRows = [
  [101, "West", 128], [102, "East", 240], [103, "West", 75],
  [104, "West", 100], [105, "South", 52], [106, "West", 164],
] as const;

function Schema() {
  return <section data-screen="schema" aria-labelledby="schema-heading">
    <h2 id="schema-heading" tabIndex={-1}>Meet the <code>orders</code> table.</h2>
    <p>One row per order. <strong>Select the West orders over $100.</strong></p>
    <table className="qp-table">
      <caption className="qp-sr">Sample orders. Select all rows that match.</caption>
      <thead><tr>
        <th scope="col"><span className="qp-sr">Select</span></th>
        <th scope="col"><code>order_id</code><small>integer</small></th>
        <th scope="col"><code>region</code><small>text</small></th>
        <th scope="col"><code>total</code><small>USD</small></th>
      </tr></thead>
      <tbody>{previewRows.map(([id, region, total]) => <tr key={id} data-sample-row data-region={region} data-total={total}>
        <td><label className="qp-pick"><input type="checkbox" data-select aria-label={`Select order ${id}, ${region}, $${total}`} disabled /></label></td>
        <th scope="row">{id}</th><td>{region}</td><td>${total}</td>
      </tr>)}</tbody>
    </table>
    <p className="qp-feedback" role="status" data-schema-feedback></p>
    <button type="button" className="qp-primary" data-check disabled>Check rows</button>
    <div className="qp-reveal" data-sql-reveal hidden>
      <h3 tabIndex={-1}>That’s the query.</h3>
      <pre><code>{"SELECT COUNT(*)\nFROM orders\nWHERE region = 'West'\n  AND total > 100;"}</code></pre>
      <p>Same question. Now try it on a table with a million orders.</p>
      <button type="button" className="qp-primary" data-start>Plan the query →</button>
    </div>
    <noscript><p>Enable JavaScript to select rows and compare query plans.</p></noscript>
  </section>;
}

function Workshop() {
  return <section data-screen="workshop" hidden aria-labelledby="mission-heading">
    <div className="qp-mission">
      <div><p className="qp-eyebrow" data-level>Round 1 of 2</p><h2 id="mission-heading" tabIndex={-1} data-heading>One query</h2></div>
      <button type="button" className="qp-link" data-schema-back>See sample rows</button>
    </div>
    <p data-brief>Count West orders over $100. Find the fastest correct plan on this machine.</p>
    <dl className="qp-machine">
      <div><dt>Orders in system memory</dt><dd>1,000,000</dd></div>
      <div><dt>West orders</dt><dd>200,000</dd></div>
      <div><dt>GPU memory holds</dt><dd>250,000 rows</dd></div>
    </dl>
    <div className="qp-workbench">
      <form className="qp-controls" data-config>
        <fieldset>
          <legend>1. What should the plan read?</legend>
          <label><input type="radio" name="input" value="all" defaultChecked /> All orders</label>
          <label><input type="radio" name="input" value="west" /> Filter to West on CPU first</label>
        </fieldset>
        <fieldset>
          <legend>2. Where should it finish?</legend>
          <label><input type="radio" name="device" value="cpu" defaultChecked /> CPU</label>
          <label><input type="radio" name="device" value="gpu" /> GPU</label>
        </fieldset>
        <label className="qp-keep" data-keep-row hidden><input type="checkbox" name="reuse" /> Keep the prepared rows between queries</label>
        <p className="qp-constraint" data-constraint></p>
        <button type="submit" className="qp-primary" data-run>Run plan</button>
      </form>
      <section className="qp-plan" aria-labelledby="plan-heading"><h3 id="plan-heading">Your query plan</h3>
        <ol className="qp-flow" data-flow></ol>
      </section>
    </div>

    <section className="qp-score" aria-labelledby="score-heading">
      <div className="qp-score-head"><h3 id="score-heading">Attempts</h3><span data-best></span></div>
      <p role="status" aria-atomic="true" data-verdict>Run a plan to see its simulated time and result.</p>
      <ol data-attempts className="qp-attempts"></ol>
      <button type="button" className="qp-primary" data-next hidden>Try the dashboard →</button>
      <button type="button" className="qp-link" data-restart hidden>Start over</button>
    </section>
    <details className="qp-note">
      <summary>Model and assumptions</summary>
      <p>Times come from a toy cost model, not a hardware benchmark. The whole table starts in system memory. The GPU has separate memory. It can read the data you copy into it in batches, and it can keep data between queries only if the whole prepared input fits. A copy does not remove data from system memory.</p>
      <p>The model charges for CPU scanning and preparing a reusable subset, host-to-GPU copies, GPU work, and fixed costs per GPU batch. It does not model copy and compute overlapping, indexes, compression, or scratch space beyond the stated input capacity. The dashboard uses different price cutoffs, so caching one answer isn’t enough.</p>
      <p><a href="https://www.vldb.org/pvldb/vol15/p2491-yogatama.pdf">Read about data placement in CPU/GPU databases</a></p>
    </details>
  </section>;
}

export function CpuGpu() {
  return <article className="query-lab" data-query-lab>
    <header className="qp-head">
      <p className="qp-eyebrow">CPU vs. GPU databases</p>
      <h1>Query Planner</h1>
    </header>
    <React.Fragment><Schema /><Workshop /></React.Fragment>
  </article>;
}
