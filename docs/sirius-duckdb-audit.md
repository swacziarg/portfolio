# DuckDB / Sirius exhibit audit

The host is DuckDB in both lanes. One lane uses the CPU engine; the other depicts work that a suitable Sirius backend can run on an NVIDIA GPU. Unsupported queries can return to the CPU engine. A loaded extension or a GPU-enabled session is not proof that a particular query used the GPU.

| Exhibit case | What maps to the engines | What is modeled |
|---|---|---|
| Tiny lookups | DuckDB uses an eligible single-column ART index for the sample equality query. | The other path is an illustrative cold GPU **scan**, not a GPU ART index probe or proof that Sirius would choose that route. |
| Cold bulk / warm scans | A host-staged scan can upload data; input resident in VRAM can avoid another upload. The scan source, residency and configured prefetch matter. | Bus capacity, three/nine lanes, batch durations, and serialized transfer. Not hardware or scheduling constants. |
| Wide rows / trim columns | Scans can prune unneeded columns. Trimming reduces data when the baseline really does stage full rows. | The wide case deliberately forces a host-staged whole-row baseline. The narrow case is not a claim that either engine needs a separate CPU projection pass. |
| Large joins | DuckDB can stream data and spill intermediates. Sirius has GPU, pinned-host and disk tiers. | This case assumes DuckDB fits in RAM and the Sirius path has enough pressure to reach disk; exceeding VRAM alone does not imply disk. |
| Sales rollup / unique buyers | Equijoins, filters, projection, deduplication, and grouped aggregate have Sirius paths for suitable plans and types. | The visible operators are logical steps, not a literal plan trace. The optimizers can fuse, reorder, or push them down. |
| Buyer overlap | Current upstream has a distinct INTERSECT integer-key path using a semi join and grouping for deduplication. Older builds can differ or fall back. | The exhibit uses a logical intersection and does not claim that every Sirius release offloads the exact SQL shown here. |
| Factory | Copying, keeping resident data, and data reduction can change the work. | Player routing, memory budgets, and the exact best score are mechanics, not a reproduction of the Sirius planner or profiler. |

## What was run

`python source/tooling/dev/verify-duckdb.py` loads the same sample data into DuckDB 2.0.1. It verifies the CPU ART index execution with `EXPLAIN ANALYZE`, executes and compares all three relational SQL results, and checks the 18/24-row projections give the same results as the full-row queries. Install the `duckdb==2.0.1` Python package separately if needed; it is not a website dependency.

There was no NVIDIA device exposed in the environment. No Sirius GPU runtime results, supported-query measurements, or equal-price comparisons were obtained. To measure that separately, use the same DuckDB build with Sirius disabled and enabled, record the Sirius backend/build and per-query execution/fallback evidence, separate cold storage, warm host, and GPU-resident tests, and hold the dataset, SQL, and result materialization constant. For a throughput claim, run a fixed workload at steady state, measure completed queries and latency, and report the full machine or instance cost. Loader status alone is not per-query evidence.

## Primary references

- [DuckDB 2.0 Sirius extension](https://duckdb.org/docs/2.0/core_extensions/sirius)
- [DuckDB ART indexing](https://duckdb.org/docs/current/guides/performance/indexing)
- [DuckDB streaming and spilling](https://duckdb.org/2024/07/09/memory-management)
- [Sirius plan generation, pinned upstream revision](https://github.com/sirius-db/sirius/blob/f213cd7d6db610f5226823f93603c93ce872ec58/docs/super-sirius/physical-plan-generation.md)
- [Sirius set-operation implementation at the same revision](https://github.com/sirius-db/sirius/blob/f213cd7d6db610f5226823f93603c93ce872ec58/src/planner/sirius_plan_set_operation.cpp)
- [Sirius memory tiers](https://github.com/sirius-db/sirius/blob/f213cd7d6db610f5226823f93603c93ce872ec58/docs/super-sirius/memory-management.md)

## Ratio calibration

The exhibit borrows the magnitude of two published speed ratios, not the benchmark runs themselves. The simulator still runs its own clock and operations. Compare shows modeled **per-query latency ratios** separately from the discrete number of finished jobs in the fixed shift.

| Case | Published anchor | How it is used |
|---|---|---|
| Cold bulk | 2,369.4 s DuckDB CPU / 729.9 s Sirius GPU, about 3.25×. [NVIDIA cold-S3 TPC-H write-up](https://developer.nvidia.com/blog/get-started-with-gpu-accelerated-duckdb-analytics-using-the-sirius-core-extension) and [Sirius GitHub run recipe](https://github.com/sirius-db/sirius/tree/f213cd7d6db610f5226823f93603c93ce872ec58/bench/core-extension-rc-2026-11). | Sets the relative duration of a toy cold bulk scan, not its seconds or any operator durations. The published figure is the whole SF10000 suite, using different tuned AWS instances and development builds. DuckDB includes CSV output; Sirius excludes result export. |
| Warm scans / DISTINCT | 0.091 s / 0.019 s, about 4.79×, for ClickBench Q5 (distinct search phrases), taking the faster of the two warm entries of the pinned [DuckDB CPU record](https://github.com/ClickHouse/ClickBench/blob/4603a432c459034383a12c0e46b0b19a1d21bc2e/duckdb/results/20261110/c7a.metal-48xl.json) and [Sirius GPU record](https://github.com/ClickHouse/ClickBench/blob/4603a432c459034383a12c0e46b0b19a1d21bc2e/sirius/results/20260309/lambda-GH200.json). | Sets relative duration of a warm distinct-price analogue. The records differ in machine, date, and build, and do not establish equal price or timings for the exhibit's query. |

The other cases keep transparent teaching parameters. Published aggregate results do not identify transfer, spill, and operator timings for the toy workload, and these sources do not establish directly comparable ratios for its point lookup, row projection, storage spill, or multi-operator plans.
