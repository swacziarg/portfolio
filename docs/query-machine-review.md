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
