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
