import React from "react";

const experiments = [
  ["one", "One receipt"],
  ["many", "Twelve receipts"],
  ["memory", "Small GPU tray"],
];

function Squares({ count, visible = count, filled = 0 }: { count: number; visible?: number; filled?: number }) {
  return <React.Fragment>{Array.from({ length: count }, (_, i) => <i key={i} hidden={i >= visible} data-filled={i < filled ? "" : undefined} />)}</React.Fragment>;
}

function Raceway({ device, initial }: { device: "cpu" | "gpu"; initial: string }) {
  const gpu = device === "gpu";
  return <section className="ql-board" data-board={device} aria-labelledby={device + "-title"}>
    <header>
      <h2 id={device + "-title"}>{device.toUpperCase()}</h2>
      <p>{gpu ? "Move it, then check" : "Check it right here"}</p>
    </header>
    <div className="ql-scene" data-scene>
      <div className="ql-route"><span>Start</span><i aria-hidden="true" /><span>{gpu ? "GPU tray" : "Check here"}</span></div>
      <div className="ql-ticket-lane">
        <div className="ql-ticket" data-ticket>
          <span data-ticket-label>Receipt #01</span>
          <strong data-ticket-amount>$128</strong>
          <span className="ql-stamp" data-stamp hidden>Over $100</span>
        </div>
      </div>
      <p data-stage>{initial}</p>
    </div>
    <div className="ql-detail">
    <div className="ql-buffer">
      <div className="ql-meter"><span>{gpu ? "GPU memory" : "Main memory"}</span><strong data-memory>{gpu ? "0 / 12" : "1 order"}</strong></div>
      <div className="ql-slots" aria-hidden="true" data-slots><Squares count={gpu ? 12 : 24} visible={gpu ? 12 : 1} filled={gpu ? 0 : 1} /></div>
    </div>
    <div className="ql-track" aria-hidden="true"><span>Checking</span><div className="ql-workers" data-workers><Squares count={gpu ? 12 : 4} /></div></div>
    <div className="ql-meter"><span>Checked</span><strong data-count>0 / 1</strong></div>
    <div className="ql-orders" aria-hidden="true" data-orders><Squares count={24} visible={1} /></div>
    <p className="ql-lane-label">{gpu ? "Up to 12 at once" : "Up to 4 at once"}</p>
    </div>
  </section>;
}

export function CpuGpu() {
  return <article className="query-lab" data-query-lab data-experiment="one">
    <header className="ql-head">
      <p className="ql-eyebrow">CPU vs. GPU</p>
      <h1>Find the receipts over $100.</h1>
    </header>
    <div className="ql-runner">
      <p data-prompt>Same receipt. The GPU has to move it before it can check the price.</p>
      <button type="button" className="ql-run" data-run disabled>Run race <span aria-hidden="true">→</span></button>
    </div>
    <div className="ql-boards">
      <Raceway device="cpu" initial="Ready to check" />
      <Raceway device="gpu" initial="Ready to move" />
    </div>
    <div className="ql-result">
      <p data-result role="status" aria-atomic="true"></p>
      <button type="button" data-compare hidden>Give the GPU more room</button>
      <button type="button" data-next hidden />
    </div>
    <div className="ql-choices" role="group" aria-label="Choose a race">
      {experiments.map(([id, label], i) => <button key={id} type="button" data-work={id} aria-pressed={i === 0} disabled>{label}</button>)}
    </div>
    <details className="ql-note">
      <summary>About this model</summary>
      <p>Each tile is a receipt. The price check represents a database filter. The first race assumes the database already knows where to find the receipt. In this model the data starts in main memory, and the GPU has separate memory. A real engine can reuse data already on the GPU or copy the next batch while working on the current one. The rates are illustrative, not hardware benchmarks.</p>
      <p><a href="https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#data-transfer-between-host-and-device">NVIDIA: moving data to the GPU</a><br /><a href="https://pages.cs.wisc.edu/~yxy/cs839-s20/papers/GPU-db.pdf">Research: CPU and GPU database analytics</a></p>
    </details>
    <noscript><p>Enable JavaScript to run the races. The CPU can start checking immediately. The GPU checks more at a time, but has to copy orders into its own memory first.</p></noscript>
  </article>;
}
