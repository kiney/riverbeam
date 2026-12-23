# Riverbeam 1.0 calibration

## Executive Summary

All six development bridges finish without a crack at each of the three dispatch timings in [chapter 07](../spezifikation/07-eigene-aufgaben.md). Prices match the six reference designs exactly. The 144-run freight sweep reproduces the affordable, reliable and reserve counts at all seven budgets. These are engineering checks. Assessing first-time players’ understanding and the difficulty curve still requires human playtesting.

The largest change on an intact campaign bridge is the load immediately after the drawbridge locks. Conserving both halves of a joint raises peak utilization to **56.34%**. The design still passes at the specified time in both opening directions. Local coordinates, contact response and secondary damage account for other timing differences discussed below.

## Reproduce the checks

- `npm test` exercises the shared construction code, mass and load calculations, vehicle motion, failure modes, authoring, camera projection and persistence. It reads the 15 bridge rows and seven machine-readable cases directly from [chapter 06](../spezifikation/06-abnahme.md).
- `npm run report` prints the cost, dispatch, arrival, peak, sign and tick for each reference run. [Fixtures](../tests/fixtures.ts) build through the same construction operations used for ordinary play.
- `npm run test:balance` evaluates 48 designs of *Extra Freight* at three start times each.
- `npm run test:all` builds the web and offline versions, runs the headless checks and budget sweep, and drives Chromium. See [the setup instructions](../README.md#verification) for the Playwright browser installation.

## Campaign results

Time starts when the bridge begins carrying its own weight. The command at tick 0, 100 or 250 dispatches traffic at the end of tick 50, 150 or 300. Each entry below gives the **arrival tick and peak utilization**. One tick is 0.02 seconds. Utilization includes internal deck links and the period before traffic.

| Crossing | Cost / budget | Request at 0 | Request at 100 | Request at 250 |
| --- | ---: | ---: | ---: | ---: |
| Short Gorge | 2,770 / 4,200 | 535 · 50.10% | 635 · 50.10% | 785 · 50.10% |
| Extra Freight | 5,619 / 6,800 | 822 · 85.50% | 922 · 85.50% | 1,072 · 85.50% |
| High Anchors | 4,376 / 5,600 | 2,156 · 38.66% | 2,256 · 39.05% | 2,406 · 38.90% |
| Tidal Window | 5,068 / 6,600 | 2,717 · 56.34% | 2,817 · 56.34% | 2,967 · 56.34% |
| Passing Trains | 6,507 / 8,000 | 822 · 57.12% | 922 · 57.12% | 1,072 · 57.12% |
| The Catenary | 8,077 / 9,500 | 559 · 80.85% | 659 · 79.98% | 810 · 80.95% |

With the two-second pre-roll, the unbraced three-panel road on *Short Gorge* first breaks on tick 23. The tutorial bridge reaches its highest load on tick 9, well before traffic. On *Extra Freight*, the weaker iron truss fails in compression at tick 641. The taller design reaches its highest compression on that very tick and finishes at tick 922. Reversing the deck edges is tested on all six levels.

The [budget sweep](../tests/balance.ts) finds 32 reliable trusses at the regular budget of 6,800. Twenty-six stay below 90% utilization at every start. The optional target of 5,700 leaves nine reliable designs, five of them below 90%. The cheapest reliable sample costs 5,352. This search covers a defined family of trusses and makes no claim of global optimality.

## Implementation choices and differences

### Physics and replay

Solver version 1 advances in fixed 20 ms steps. The 32 rounds read velocity snapshots. Each material participates only at its designated interval. The test clock checks the same damage sequence at 30, 60 and 144 render updates per second and at ¼×, 1× and 4×. Frames contribute at most 250 ms to the accumulator, so an overloaded machine may run behind wall time. Hidden tabs and paused tests consume no simulation ticks.

An ordinary test is deterministic from the level revision, draft and request tick. Replays rebuild from that input. The first crack and first hull impact retain a location even after parts move away. The result view can rewind to peak load without replacing the draft. Changing the solver version marks older best designs and disables timed playback of those runs. Interactive sandbox interventions are outside the scored replay format.

### Wind and precision

The unbraced 45 m steel case at wind 5 breaks on tick **258**, six ticks later than the reference and outside the suggested one-tick self-weight window. A [comparison test](../tests/physics.test.ts) rounds positions after each tick to single precision at the documented offset (1,200, 320, 1,280). That change alone reproduces tick **252** on the same connection. The game retains local double-precision coordinates so moving a design in the landscape does not introduce that rounding dependency. At wind 0 the unbraced bridge passes at tick 861. Cross bracing restores the windy crossing.

### Drawbridge and water

Each split tracks its own two halves. At re-lock the solver adds the masses and takes mass-weighted positions and velocities. A comparison that discards half the mass reproduces a 52.66% peak at tick 707. The conserved joint moves the peak to 56.34% at tick 2,313. Both runs finish at 2,817. Pulling the wings below the ship passes at 47.51%. Three successive open/close cycles retain the original joint mass and finish at 3,917 with a 77.21% peak.

The 4 cm, 6 cm and 2.01 m tests distinguish locking, attraction and waiting. Hull intersections store the actual first contact, struck segment and eight corners of the ship at the time of impact. The game checks clearance against its physical box. Scenery and decorative ship details add no collision volume.

### Vehicle contacts and damage

Vehicle bodies use eight masses and 28 internal constraints. Wheel contacts use the short rays, inverse-distance weights, mass sharing and last-wagon drag from [chapter 04](../spezifikation/04-verkehr-und-phasen.md). The longitudinal axis averages the two lower edges. When the hull itself bottoms out, one corner absorbs the initial response. Its share is multiplied by 2.5 and capped at 1 to account for the next body solve sharing the impulse across eight masses. The deck receives the mass-weighted reaction. This keeps heavy vehicles from catching on the edge of a deflected deck.

*The Catenary* finishes two ticks later than the reference at each start. The deliberately damaged higher-tower variant first cracks at 545 and still reaches the goal at 667 with eight breaks. Chapter 07 records 543 and 784 with five breaks. Secondary failures and travel after damage are sensitive to collision response. The game evaluates the final waypoint independently of the damage count. Loose fragments are visual effects. They have no purchase price and cannot support a vehicle.

## Browser coverage

The [browser tests](../e2e/play.spec.ts) build the six crossing types with clicks, check the guided failure and recovery, restore and replay a personal best, verify campaign progression, operate the sandbox, edit and transfer a level, and simulate disabled storage and audio. An explicit WebGL context interruption checks that simulation time stops until graphics recover. The [offline check](../e2e/portable.spec.ts) completes the first level from a local file with networking disabled. Only the development server exposes the test handle.

At 1024 × 640 the track controls and the expanded build panel leave the bank anchors accessible. The test lays a section of each track and checks the price of their shared edge. A camera test enters the driver view, returns to the overview, re-enters the driver view, switches to a wagon and zooms out of tracking.

Separate Firefox 153.9 ESR checks used isolated Linux displays and temporary profiles. The production web build passed the initial collapse, repair, driver camera switches, peak review at 0.18 seconds and transition to *Extra Freight*. A second check opened the standalone file directly, played *Short Gorge* with mouse and keyboard, reloaded the page and confirmed that **Continue** restored the completed bridge.

Chromium and Firefox used software WebGL. Software rendering caches the static landscape, depth and water surface to keep the moving bridge and vehicles responsive. Animated reflections depend on graphics settings and the renderer. These runs do not establish frame rates on a particular GPU or coverage of every desktop browser.
