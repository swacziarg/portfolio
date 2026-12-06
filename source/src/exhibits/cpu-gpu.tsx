import React from "react";

const workloads = [["one", "1 row"], ["many", "12 rows"], ["memory", "24 rows"]];

function Junction({ merge = false }: { merge?: boolean }) {
  return <svg className="qf-junction" viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true">
    {merge
      ? <React.Fragment><path d="M100 0v7h200V0M200 7v18" /><path d="m195 20 5 6 5-6" /></React.Fragment>
      : <React.Fragment><path d="M200 0v8M100 25V8h200v17" /><path d="m95 20 5 6 5-6m190 0 5 6 5-6" /></React.Fragment>}
  </svg>;
}

function FlowLane({ gpu = false }: { gpu?: boolean }) {
  const lanes = gpu ? 12 : 4;
  const name = gpu ? "GPU" : "CPU";
  return <section className="qf-lane" data-board={name.toLowerCase()} aria-label={name + " query path"}>
    <h2>{name}</h2>
    <div className="qf-node" data-stage="input">
      <strong data-source>System memory</strong><small data-source-note>12 rows to read</small>
    </div>
    <i className="qf-arrow" aria-hidden="true" />
    <div className="qf-node qf-prep" data-stage="copy">
      <strong data-prepare>{gpu ? "Copy rows to GPU memory" : "No GPU copy"}</strong>
      <small data-prepare-note>{gpu ? "Original stays in system memory" : "CPU reads system memory directly"}</small>
    </div>
    <i className="qf-arrow" aria-hidden="true" />
    <div className="qf-node qf-filter" data-stage="check">
      <strong>Filter rows</strong><small data-width>Up to {lanes} at once in this model</small>
      <div className="qf-workers" data-workers aria-hidden="true">{Array.from({ length: lanes }, (_, i) => <i key={i} />)}</div>
      <small className="qf-count" data-count>0 / 12 checked</small>
    </div>
  </section>;
}

export function CpuGpu() {
  return <article className="query-lab" data-query-lab>
    <header className="qf-head">
      <p>CPU vs. GPU databases</p>
      <h1>Same query. Two paths.</h1>
    </header>
    <div className="qf-controls">
      <fieldset data-workloads disabled>
        <legend>Rows to check</legend>
        {workloads.map(([id, label]) => <button key={id} type="button" data-work={id} aria-pressed={id === "many"}>{label}</button>)}
      </fieldset>
      <button type="button" className="qf-run" data-run disabled>Run query</button>
      <label className="qf-toggle" data-resident-row><input type="checkbox" data-resident disabled /> A copy is already in GPU memory</label>
      <label className="qf-toggle" data-room-row hidden><input type="checkbox" data-room disabled /> Double GPU memory: 6 → 12 rows per batch</label>
    </div>
    <div className="qf-flow">
      <div className="qf-endpoint qf-question"><small>QUERY</small><strong>Which orders are over $100?</strong></div>
      <Junction />
      <div className="qf-lanes"><FlowLane /><FlowLane gpu /></div>
      <Junction merge />
      <div className="qf-endpoint qf-output" data-output><small>SAME RESULT</small><strong data-matches>5 matching rows</strong></div>
    </div>
    <p className="qf-result" data-result role="status" aria-atomic="true">Try running with and without a copy already on the GPU.</p>
    <details className="qf-note">
      <summary>What this leaves out</summary>
      <p>This illustrates a filter on a discrete GPU with its own memory. We model checking rows, a fixed GPU launch cost per batch, and an input copy when needed. Real engines can overlap copy and compute, share memory on some systems, or pay other costs to return results. The row counts, batch sizes, and timing are examples, not hardware measurements.</p>
      <p><a href="https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#data-transfer-between-host-and-device">CUDA: memory transfers</a><br /><a href="https://www.vldb.org/pvldb/vol15/p2491-yogatama.pdf">VLDB: data placement in CPU/GPU databases</a></p>
    </details>
    <noscript><p>Enable JavaScript to step through the query. For the discrete GPU modeled here, the engine can check rows already in GPU memory or copy them there first. The CPU reads its own copy in system memory.</p></noscript>
  </article>;
}
