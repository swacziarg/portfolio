# Factory floor design review

# Compare: factory design rounds

The same illustrative 12-tick shift and job stream run on both sides. Time is simulated, not a benchmark or comparison of equally priced hardware. The three workload cases respectively finish CPU/GPU 12/3, 2/4, and 3/1 jobs. The SSD example is a specified simulation policy, not a claim that every GPU join spills to disk.

| Round | Applied change | Browser review |
| --- | --- | --- |
| 1 | Open directly on the factory with a cold lookup, warm scan and spill-limited join. | Chromium, 390px; selected each case and checked exact modeled totals. |
| 2 | Name the actual constraint in each case; explain one lane, resident input and SSD spill. | Chromium, 390px; confirmed all three conditions and results are distinguishable. |
| 3 | Add one clock showing both elapsed simulated ticks and time left. | Chromium, 320px; clock reaches 12 and no horizontal overflow. |
| 4 | Mark the winning side only at the end, not before the run. | Chromium, 390px; verified exact result selection and disabled animation under reduced motion. |
| 5 | Provide selected/unselected case semantics in initial HTML. | Chromium, 1440px; switching each workload updates pressed state. |
| 6 | Consolidate readouts and improve small counter legibility. | Chromium, 390px; checked the result and terminal clock. |
| 7 | Mark the saved GPU memory bay in the warm case and foreground the memory constraint in the join case. | Chromium, 1440px; preserved nine active GPU lanes for the warm scan and a real SSD phase for the join. |
| 8 | Move pause ahead of the drawing so a phone user does not have to scroll past the machines to control them. | Chromium, 320px; walked all three outcomes with no horizontal overflow. |
| 9 | Reveal precise phase costs only in an optional model drawer and combine repeated identical phases. | Chromium, 390px; source-evaluated costs yield the receipt totals. |
| 10 | Stop animation on navigation or hidden-tab events and honor reduced motion mid-play. | Chromium, 320px; verified reduced-motion presentation and bounded terminal time. |
| 11 | Reserve room for the explanation and mark the result with one restrained border. | Chromium, 1440px; all three end states and layout captured. |
| 12 | Add arrow, Home and End controls on case buttons and a visible focus indicator. | Chromium, 320px; also checked real-motion pause/resume, exit cancellation, replay and the GPU SSD phase. |
| 13 | Remove the duplicate score strip and skip control. Pair one replay/pause toggle with the clock, and clarify that the model does not assume equal hardware prices. | Chromium, retested at 320px and 1440px with the same result, resume and navigation assertions. |

Each round rendered current TSX and used the actual shared factory SVG and Compare controller. Every run checked the three totals, selected-case state, no horizontal overflow and no browser runtime exceptions. Final motion checks were performed separately from the reduced-motion snapshots.
## Factory: 12 applied design and review rounds

1. **Playable arrival.** Replaced the required practice lookup with the five-job shift. Shared floor is above one compact editor and the five numbered work tickets.
2. **A working floor.** Routed real job plan steps into CPU/GPU floor states, enabled keyboard Run and a synchronous reduced-motion result, and added an explicit way to skip playback.
3. **Keep choices.** Temporarily changing a job to CPU preserves its chosen GPU preparation policy when you switch it back.
4. **Make order visible.** Added one-at-a-time queue instructions, the selected position, job-specific reorder button names, and a visible move confirmation.
5. **Actionable score.** Report what happened in the model: a later job reused a copy, or which job cost the most.
6. **A useful target.** Show the all-CPU time and exact best achievable serial-plan time up front, even before the first run.
7. **Progress on actual tickets.** Numbered tickets visibly move from queued to working to complete as each modeled job runs.
8. **Leave cleanly.** Stop outstanding animation on tab change, preserve the result, and do not programmatically click a control when leaving.
9. **Accurate hardware cues.** Reuse stays in GPU memory (not the SSD path); the GPU status can tell you a copy is saved while the CPU runs another job.
10. **Readable motion.** Give the first copy, work, reuse, and return of a job usable screen time without changing scored model durations.
11. **Touch layout.** Reviewed 320 and 390 widths; used 44 px editing targets and compact ticket labels.
12. **Keyboard outcome.** Run moves focus to Show result, skip restores Run, and tab changes do not move focus back into the factory.

Every round rendered its JSX to HTML, mounted the module in Chromium, opened the five tickets without a prerequisite, routed West jobs to GPU, changed the real queue order, ran the modeled workload by keyboard, and reset at 320, 390 and 820 CSS px. Later rounds also asserted remembered variants and real reuse. The first two component runs used a temporary floor contract stub while the shared renderer was being built; rounds after integration used the actual shared floor.

## Shared integration review

- Both chapters use the same route geometry, physical copy shuttle, memory dock, occupied belts, result counters, and SSD dock. Compare is clickable on first entry, and the shift no longer requires playing a separate practice round.
- The comparison is a teaching simulation. One clock, same job on both sides, partial jobs excluded. It is not a benchmark or evidence of equal dollar hardware cost. The game still checks actual results against its reference query evaluator.
- Removed the superseded chart, per-operation viewer and one-job gate from the client UI, while retaining tested model utilities. The release manifest includes new modules and fingerprints the standalone build.
- Production build, lint, typecheck, and all 64 automated tests passed. Chromium covered first navigation, three cases, the GPU copy bus, editing and scoring a five-job shift, no overflow, and the original Store and West sorter. In a 390 CSS px Chromium emulation, a 45-frame sample during Compare autoplay showed p95 frame interval of 16.8 ms. This is a local sample, not a device-wide performance guarantee.

## One System RAM dock

The diagram now makes the host-memory topology explicit. A direct conveyor branches from System RAM to the CPU belts. The shuttle takes a separate route from the same dock to GPU memory without crossing the CPU workers. Warm scans start at the GPU memory dock and do not show the shuttle. Compare and Factory use the same paths. Timing and game scoring are unchanged.

## Six workloads and visible batch capacity

Compare adds a cold bulk scan, a wide-row scan requiring three copies, and the same query with unused columns removed. The wide input takes 24, 24, and 6 of a possible 24 cells across its three trips; trimming fits the needed 18 cells in one. A cell here is one modeled field value, not a real byte count or hardware bus limit. In Factory, the same readout uses the actual modeled batch, available GPU capacity, and trip number after any reserved cells.

Compare runs at about 8.9 seconds per 12-tick shift (around 1.5 seconds per copy), with pause and skip preserved. Factory copies also get more screen time without changing scored durations.

## Query plans with relational algebra

Three new Compare workloads execute against the 60-order sample store: selection, order-item equijoin and grouping/sum in Sales rollup; selection, bag projection, duplicate elimination and a name join in Unique buyers; and explicit intersection of two buyer sets followed by a name join in Buyer overlap. CPU and GPU highlights follow each operation on their own modeled clocks. Operator counts and result rows come from the evaluator; the timing assumptions only illustrate the flows. The new examples model preloaded inputs, leaving the existing cold-copy and capacity cases intact.

## Clear choices before running

Compare groups its nine workloads and labels the operation and input situation on every button before the run. The two column-transfer examples now ask the same question, with three fields versus one as the visible difference. Arrow keys navigate the three-column grid, and on narrow screens the Compare heading and floor are scrolled into view without moving focus into the animation.

Factory compares available GPU routes inline. Each radio row shows the actual cells and trips for that selected job in the current queue, along with the tradeoff. The preview uses the cache produced by earlier jobs; it checks later modeled jobs before claiming a saved West copy will be reused or cleared. Running the shift still uses the same scoring model. Chromium verified the Compare picker at 320/1440 and Factory route/reuse/eviction behavior at 320/390/1440; the full production build and all 75 automated tests passed.
