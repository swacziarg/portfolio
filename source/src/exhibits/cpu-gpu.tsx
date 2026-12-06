import React from "react";

function Tiles({count}:{count:number}) {
 return <React.Fragment>{Array.from({length:count},(_,i)=><i key={i} aria-hidden="true"/>) }</React.Fragment>;
}

export function ChipMark() {
 return <svg viewBox="0 0 38 38" fill="none" aria-hidden="true"><path d="M11 8.5 28.3 9l.5 20-20-.5L8.5 11Z" fill="#bbccbd" stroke="#4b6459" strokeWidth="1.4"/><path d="M13 13.5h12v11H13z" fill="#4b6459" opacity=".84"/><path d="M13 5v4m6-4v4m6-4v4M13 29v4m6-4v4m6-4v4M5 13h4m-4 6h4m-4 6h4m20-12h4m-4 6h4m-4 6h4" stroke="#4b6459" strokeWidth="1.5" strokeLinecap="round"/><path d="m15 19 3 2 4-5" stroke="#f6ede0" strokeWidth="1.2" strokeLinecap="round"/></svg>;
}

export function CpuGpu() {
 return <article className="query-lab" data-query-lab>
   <header className="ql-head">
    <p className="ql-kicker">An interactive database exhibit</p>
    <h1>CPU vs. GPU</h1>
    <p>Move the data. Run the same query on both.</p>
   </header>
   <section className="ql-input" aria-label="Workload">
    <div className="ql-input-top">
     <fieldset className="ql-workloads" disabled data-controls>
      <legend>Workload</legend>
      <button type="button" data-work="lookup" aria-pressed="false">One row</button>
      <button type="button" data-work="scan" aria-pressed="true">Table scan</button>
      <button type="button" data-work="wide" aria-pressed="false">Big scan</button>
     </fieldset>
     <button type="button" className="ql-run" data-run disabled><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5 13 8l-9 5.5z" fill="currentColor"/></svg> Run query</button>
    </div>
    <div className="ql-sql"><code data-sql>SELECT SUM(total) FROM orders</code><span data-quantity>16 data tiles</span></div>
    <button className="ql-stack" type="button" aria-label="Load data into GPU memory, or drag these tiles into VRAM" data-stack data-controls disabled>
     <span className="ql-tiles" data-source><Tiles count={32}/></span>
     <span className="ql-stack-prompt">Drag tiles to VRAM <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 9 9m0-6v6H6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
    </button>
   </section>
   <div className="ql-boards">
    <section className="ql-board ql-cpu" aria-labelledby="cpu-title">
     <header className="ql-device"><h2 id="cpu-title">CPU</h2><p>4 work lanes</p></header>
     <div className="ql-memory ql-ram">
      <div className="ql-memory-head"><strong>System RAM</strong><span>Direct read</span></div>
      <div aria-hidden="true" className="ql-ram-cells"><Tiles count={16}/></div>
     </div>
     <div className="ql-rail" aria-hidden="true"><i/><i/><i/><i/></div>
     <div className="ql-lanes" aria-hidden="true" data-cpu-lanes><Tiles count={4}/></div>
     <div className="ql-stage"><span data-cpu-stage>Ready to read</span><span data-cpu-count>0 / 16</span></div>
     <div className="ql-output" aria-hidden="true" data-cpu-output><Tiles count={32}/></div>
    </section>
    <section className="ql-board ql-gpu" aria-labelledby="gpu-title">
     <header className="ql-device"><h2 id="gpu-title">GPU</h2><p>12 work lanes</p></header>
     <div className="ql-memory ql-vram" data-vram>
      <div className="ql-memory-head"><strong>VRAM</strong><button type="button" data-capacity data-controls disabled aria-label="Switch GPU memory capacity. Currently 8 slots">8 slots <span aria-hidden="true">↕</span></button></div>
      <div aria-hidden="true" className="ql-vram-cells" data-vram-cells><Tiles count={16}/></div>
      <button type="button" data-load data-controls disabled>Load from RAM</button>
     </div>
     <div className="ql-rail" aria-hidden="true"><Tiles count={12}/></div>
     <div className="ql-lanes" aria-hidden="true" data-gpu-lanes><Tiles count={12}/></div>
     <div className="ql-stage"><span data-gpu-stage>Memory empty</span><span data-gpu-count>0 / 16</span></div>
     <div className="ql-output" aria-hidden="true" data-gpu-output><Tiles count={32}/></div>
    </section>
   </div>
   <p className="ql-result" data-result role="status" aria-live="polite">Run a cold scan, then load VRAM and run it again.</p>
   <details className="ql-note">
    <summary>What this model leaves out</summary>
    <p>Each square is a chunk of data, not a core. Both processors run in parallel. This model illustrates indexed lookups, independent scan work, and batches that fit in GPU memory. It does not measure real hardware. Real engines can overlap transfers with compute, compress data, or share memory between CPU and GPU. Queries with different layouts, joins, or dependencies can behave differently.</p>
    <p><a href="https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#data-transfer-between-host-and-device">CUDA: host–device transfers</a><br/><a href="https://pages.cs.wisc.edu/~yxy/cs839-s20/papers/GPU-db.pdf">Research: CPU and GPU database analytics</a></p>
   </details>
   <noscript><p>The exhibit needs JavaScript to move the tiles. The idea: the CPU can read directly from system RAM; a discrete GPU has more parallel lanes but may need to move data into its own memory first.</p></noscript>
 </article>;
}
