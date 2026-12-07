# The Query Machine: eleven review passes

Work was isolated to the exhibit and verified against the existing portfolio. Each numbered pass revised one part of the experience and ran a new browser walkthrough against the generated standalone preview. The walkthrough checks the first answer, the memory puzzle, all six comparisons, and a scored workload. Screenshots were captured for the area changed in each pass.

| Pass | What the earlier version made hard | What changed and what was checked |
| --- | --- | --- |
| 1 · Opening | The title and the first action competed with the diagram. | Gave the opening a consistent editorial hierarchy and kept one action. Reviewed the first view and the first answer at 390px. |
| 2 · Relationships | The schema looked like four buttons rather than linked groups. | Separated the diagram from the action with a printed-paper grid, stronger branching arrows, and distinct field labels. Reviewed at 390px. |
| 3 · First result | A color change alone didn’t show where the answer came from. | The two qualifying prices now appear in their own output strip. Verified that the six source rows remain and exactly two qualify. |
| 4 · Filter | “Keep West” changed a counter but didn’t show which orders disappeared from the input. | Added separate West and East bands; the East band is crossed out rather than erased. Checked the reduction at 375px. |
| 5 · Copies | A full tray could look like the entire transfer. | The tray shows one batch, and separate trip marks show how many batches are needed. Checked the starting five-copy state and the one-copy answer at 375px. |
| 6 · Processor state | An idle GPU and a finished CPU were easy to confuse. | Lanes now say Waiting, Checking, or Done. Checked that the same moment shows CPU done while GPU is still checking. |
| 7 · Playback | “Play” could mean opening the puzzle or playing the comparison. | Distinguished Play steps from the navigation and added arrow-key stepping between the three held moments. Replayed the comparison at 390px. |
| 8 · Bottlenecks | Explanations repeated the interface instead of saying what changed. | Trimmed the six takeaways and kept timings secondary to the highlighted cause. Reviewed the comparison at 768px. |
| 9 · Workload | CPU and GPU were buried in a menu next to advanced GPU options. | Made CPU/GPU direct choices on every job. The extra GPU options appear only when relevant. Checked a full queue score at 390px. |
| 10 · Small screens and input | Narrow screens, focus, and touch targets needed a separate check. | Tightened small-screen navigation, made beat and field targets taller, and checked the full path at 320px. |
| 11 · Score readout | The scored queue ended in a sentence of large millisecond values. | Put the run, CPU baseline, and target into three comparable numbers. Checked the score at 390px. |

The timing model is still illustrative. The review checks layout, interactions, and deterministic results; it is not a usability study with participants or a hardware benchmark.

## Five follow-up comparison passes

The memory puzzle now puts the original orders directly above the GPU tray. The
same color-coded fields light up on both. Inspect any copy to see which source
orders it contains; other copies are separate trips, not simultaneous occupancy.

1. Added a 6/24-order switch next to the same query, so the only thing changing
   in the first experiment is the number of orders.
2. Added time-proportional lanes on one axis. Checking, copy/return, GPU startup,
   and CPU preparation have separate colors. The playhead moves with both plans.
3. Put the actual six prices in both live lanes. Active, rejected, and matched
   orders stay distinguishable in the held moments; 3 vs. 9 worker slots are labeled.
4. Illustrated the changed input in each later lesson: tray loads per trip,
   orders × fields, order–item pairs examined, and preloaded vs. recopied cells.
5. Added the causal result: checking time saved versus copy, startup and return
   cost. Verified that subtracting the second from the first gives the modeled
   time gap at both sizes.

Each pass was rebuilt and run through the browser, including the opening, tray
puzzle, comparison states, and workload scoring. The timings are simulated;
they are not hardware benchmarks.

## Guided copy, worker flows, and factory

- Replaced the first tray exercise's simultaneous dragging and guessing with three clear actions: keep West, keep ID and Total, run. The original remains directly above the GPU copy and the same simulated answer now takes five, then two, then one trip. Inspecting individual trips is optional.
- Put animated, model-driven flow diagrams above the comparison timelines. The small example shows three CPU orders being checked while the GPU waits on transfer, then six GPU branches active together. Each filled worker represents a distinct order in that wave. The modeled machine supports up to three CPU or nine GPU workers.
- Redesigned the workload in five rounds: illustrated machine lanes; a one-job routing tutorial; sequential dispatch and visible completion; active workers and a retained GPU-memory indicator; then selectable job tickets and a bottleneck hint after scoring. The workload still uses the same correctness and timing model.

## Ten whole-exhibit rounds after integration

1. Added a chapter label, consistent navigation names and a direct route back to the copy puzzle.
2. Made the entry question, its result, and the next action use the same plain language.
3. Put the actual number of orders in the selected GPU trip beside the cell count.
4. Clarified the direction of the flow into the worker branches and distinguished the input node.
5. Separated primary playback and secondary time inspection; replay and scrub controls say what they do.
6. Tied the status beneath each machine to the visible workers and orders, including an explicit reason for idle GPU slots.
7. Matched the factory's hierarchy and spacing to the comparison instead of treating it as another app.
8. Rebalanced mobile heading, flow height, and touch targets at narrow widths.
9. Improved keyboard focus and reduced-motion handling across the controls.
10. Made results and next steps more prominent, with a plain-language explanation of what the timings mean.

The combined build was run from opening to a scored factory shift after each round. The browser review checked the actual source and GPU cell counts, reachable comparison states, active worker branches, both introductory factory routes, the dispatched tickets, completed results, and horizontal overflow.

## Query purpose, operation labels, and comparison fixes

The West exercise now states the question and why the copy matters before asking
for any action: the model GPU only checks data copied into its memory, and the
goal is to fit the necessary data in one 48-cell trip. The steps connect each
edit to the query. The real matching IDs and totals can be inspected after it
runs. Ordered operation labels distinguish a scan/filter/count from an indexed
lookup, joins, or ranking. A logical query is shown separately from physical
CPU/GPU costs.

Reproduced two playback issues on the previous build at 320px: resuming the
small run reset the playhead, and wrapping live timestamps displaced some
diagrams by 22px. The revised animation resumes at the held position, passes
through the GPU result return, and keeps the moving diagrams anchored. The
shared scrub and pause controls are above the diagrams.

## Ten clean-session first-visit passes

Each applied change was followed by a new browser session from the opening
screen through the scored factory. Viewports rotated between 320, 390 and
1440px, without carrying prior progress across the rounds. These are walkthroughs,
not a usability study with recruited participants.

| Pass | First-visit improvement |
| --- | --- |
| 1 | Say what the exhibit is for before visitors explore the store schema. |
| 2 | Label what the sample actually shows and name the next GPU action. |
| 3 | Mark that the original stays put and explicitly label the copy arrow. |
| 4 | Distinguish preparing a copy from running the query on the GPU. |
| 5 | Label order count as the input size shared by the two routes. |
| 6 | Name the held moments and read out elapsed and total time on the scrubber. |
| 7 | Explain what the lines and lit workers mean above the diagrams, once. |
| 8 | Introduce the factory as one lookup followed by a five-job shift. |
| 9 | Give visitors a direct way back to Run shift from the bottom of the job list. |
| 10 | Show a situational next move beside the factory's longest job. |

## Ticket motion

In Compare, a labeled batch goes to GPU memory and individual order prices fan
into the worker slots. The slots hold their prices while work is in progress. The
GPU result returns as a labeled piece, with no moving trace while a machine is
idle. The factory's numbered job ticket now arrives, stops at its machine while
the work happens, and moves to Results. Both still use the same simulation,
scoring, and reduced-motion controls.

## Compare board redesign

Compare now uses the same three stations for both machines: Input, Workers, and
Result. The crossing branches and duplicate price lists were removed. Only the
GPU batch and returned result travel between stations; the worker slots stay in
place, with one price in each active slot. The 24-order lesson offers a held
frame where three CPU and nine GPU workers are checking at the same instant.
The shared clock, simulation, and Factory animation are unchanged.

## West funnel and readable playback

The West exercise folds the steps into one illustration: scan 60 CPU orders,
send 20 West orders through the funnel, leave 40 East orders on the CPU, and see
the GPU tray's trip count drop to one. The actual orders and query answer have
not changed. Compare names the two routes before running and uses larger order
and result cards. Playback deliberately lingers on copy, check, and return;
the displayed model timing and scoring still come from the same shared clock.

## Separate filter and capacity steps

The West funnel now shows only the region split: 20 orders kept, 40 skipped.
There is no GPU tray or capacity control on that screen. The next screen uses
one capacity line to show 80 fields taking two copies and 40 fields fitting
in one. The example still returns the same 17 orders. Compare and the factory
use the same plans and playback as before.

## One-click West query

The West scenario is now one order sheet. One action excludes 40 East orders
and then marks 17 qualifying prices among 20 West orders on the same view.
The next action opens Compare. No separate funnel, capacity step or field
selection gates this route. GPU capacity is still demonstrated in Compare’s
Limited memory lesson; Compare and Factory retain their existing behavior.

### West orders: a working sorter

- One run animates the same 60 rows as the query model. At the first gate, an East order above $100 still goes straight to the East bin; only West tickets reach the price gate. Then the other orders follow the same routes as compact tickets, not as fake benchmark traffic.
- Live bin counts explain predicate order: 40 skip the price check, 3 fail it, and 17 return their IDs. Reduced-motion users get the same result immediately, and the running animation can be skipped using the same control.
- The staged export changes only the exhibit. The CPU/GPU comparison, the workload game, and the live portfolio are unmodified.

### Compare: parallel assembly lines

- The same visual language as the West sorter now runs across all six comparisons. Each working ticket follows its SVG belt on the existing model clock. CPU has three belts; GPU has nine, but no tickets reach those belts during a copy. Return crosses back as a result ticket. Non-matching records stop at the worker instead of entering the result.
- The larger query's “See 3 vs. 9 working” holds a time where all twelve tickets are visibly on separate belts. Other scenarios retain their batch counts, data sizes, cache state, and exact timing breakdowns. This is a visual metaphor for simultaneous work, not a hardware schematic.

### GPU memory shuttle and resident rows

- During each modeled inbound copy, a shuttle shows the actual batch order count and travels from CPU memory to GPU memory. The worker belts wait until the batch arrives and launch completes. The result return remains separate.
- The last comparison now shows identical queries starting with rows in CPU memory versus already resident in GPU memory. It illustrates one GPU-native optimization, not a claim that GPU-native systems never move data. See [Kinetica’s memory-tier architecture](https://kineticadb.github.io/charts/latest/Architecture/db_architecture/).

The shared factory-floor redesign and its 25+ applied rounds are recorded in [the factory design review](factory-design-review.md).
