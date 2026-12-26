# Riverbeam campaign calibration

## Executive Summary

All 66 crossings have tested solutions in both Classic and the optional [Clearance challenge](clearance.md). The reference bridges finish intact at each of three dispatch timings. Classic prices on the original six sites match the designs in [chapter 07](spezifikation/07-eigene-aufgaben.md) exactly. All 66 Clearance solutions meet their savings targets. The 144-run freight sweep reproduces the affordable, reliable and reserve counts at all seven budgets. These runs verify solvability. How long a new player needs to find a solution remains an open question.

The largest change on an intact campaign bridge is the load immediately after the drawbridge locks. Conserving both halves of a joint raises peak utilization to **56.34%**. The design still passes at the specified time in both opening directions. Local coordinates, contact response and secondary damage account for other timing differences discussed below.

## Reproduce the checks

- `npm test` exercises the shared construction code, mass and load calculations, vehicle motion, failure modes, authoring, camera projection and persistence. It reads the 15 bridge rows and seven machine-readable cases directly from [chapter 06](spezifikation/06-abnahme.md).
- `npm run report` prints the cost, dispatch, arrival, peak, sign and tick for each reference run. [Fixtures](../tests/fixtures.ts) build through the same construction operations used for ordinary play.
- `npm run report -- --clearance` runs the 198 Clearance cases with vehicle collisions active. `npm run report:clearance` reproduces the [geometry study](clearance.md#classic-geometry-study) on Classic trajectories.
- `npm run test:balance` evaluates 48 designs of *Extra Freight* at three start times each.
- `npm run test:all` builds the web and offline versions, runs the headless checks and budget sweep, and drives Chromium. See [the setup instructions](../README.md#verification) for the Playwright browser installation.

## Classic campaign results

Time starts when the bridge begins carrying its own weight. The command at tick 0, 100 or 250 dispatches traffic at the end of tick 50, 150 or 300. Each entry below gives the **arrival tick and peak utilization**. One tick is 0.02 seconds. Utilization includes internal deck links and the period before traffic.

| Crossing | Cost / budget | Request at 0 | Request at 100 | Request at 250 |
| --- | ---: | ---: | ---: | ---: |
| Short Gorge | 2,770 / 4,200 | 535 · 50.10% | 635 · 50.10% | 785 · 50.10% |
| Extra Freight | 5,619 / 6,800 | 822 · 85.50% | 922 · 85.50% | 1,072 · 85.50% |
| High Anchors | 4,376 / 5,600 | 2,156 · 38.66% | 2,256 · 39.05% | 2,406 · 38.90% |
| Tidal Window | 5,068 / 6,600 | 2,717 · 56.34% | 2,817 · 56.34% | 2,967 · 56.34% |
| Passing Trains | 6,507 / 8,000 | 822 · 57.12% | 922 · 57.12% | 1,072 · 57.12% |
| The Catenary | 8,077 / 9,500 | 559 · 80.85% | 659 · 79.98% | 810 · 80.95% |
| Needle Run | 2,258 / 2,800 | 511 · 19.98% | 611 · 19.98% | 761 · 19.98% |
| Millstone | 5,499 / 6,400 | 1,412 · 48.70% | 1,512 · 48.70% | 1,662 · 48.70% |
| Downwind | 7,835 / 9,150 | 969 · 44.77% | 1,069 · 44.77% | 1,219 · 44.77% |
| Kingfisher | 3,216 / 4,300 | 1,081 · 10.65% | 1,181 · 10.66% | 1,331 · 10.66% |
| Slipway | 3,705 / 4,800 | 3,125 · 53.16% | 3,225 · 53.16% | 3,375 · 53.16% |
| The Junction | 9,351 / 10,900 | 1,412 · 70.35% | 1,512 · 70.35% | 1,662 · 70.35% |
| Shale Shelf | 3,146 / 4,050 | 1,171 · 17.92% | 1,271 · 17.92% | 1,421 · 17.92% |
| High Wire | 4,394 / 5,350 | 2,117 · 57.59% | 2,217 · 57.59% | 2,366 · 57.59% |
| Box Canyon | 16,504 / 21,600 | 1,374 · 36.33% | 1,474 · 36.33% | 1,624 · 36.33% |
| Storm Beacon | 5,068 / 6,200 | 2,877 · 61.58% | 2,977 · 61.58% | 3,127 · 61.58% |
| Side by Side | 4,934 / 6,000 | 1,050 · 54.79% | 1,150 · 54.69% | 1,299 · 55.45% |
| North Pass | 10,748 / 12,600 | 2,024 · 87.51% | 2,125 · 89.26% | 2,275 · 89.06% |
| Iron Ledger | 9,442 / 10,700 | 2,220 · 79.46% | 2,320 · 79.46% | 2,470 · 79.46% |
| Twin Locks | 10,137 / 11,800 | 3,705 · 56.34% | 3,805 · 56.34% | 3,955 · 56.34% |
| Outrigger | 9,147 / 10,300 | 1,997 · 38.81% | 2,097 · 38.83% | 2,246 · 38.74% |
| Continental | 13,779 / 15,900 | 2,094 · 71.94% | 2,194 · 71.94% | 2,344 · 71.94% |
| Three Summits | 13,943 / 16,200 | 2,702 · 79.50% | 2,802 · 79.54% | 2,894 · 79.39% |
| Last Light | 7,981 / 10,800 | 4,429 · 75.65% | 4,529 · 75.65% | 4,679 · 75.65% |
| Cliff Road | 3,442 / 4,250 | 855 · 22.15% | 954 · 22.15% | 1,102 · 22.15% |
| Skyhook | 3,685 / 5,000 | 1,387 · 5.04% | 1,487 · 5.03% | 1,637 · 5.03% |
| Crown Channel | 4,756 / 6,400 | 982 · 4.96% | 1,083 · 4.96% | 1,232 · 4.87% |
| Epicenter | 3,922 / 4,600 | 1,375 · 54.14% | 1,475 · 54.14% | 1,625 · 54.14% |
| Bascule Bay | 4,107 / 5,050 | 2,699 · 57.07% | 2,799 · 57.07% | 2,949 · 57.07% |
| Night Shift | 5,525 / 7,600 | 3,061 · 20.52% | 3,161 · 20.52% | 3,311 · 20.52% |
| The Mast | 5,155 / 6,050 | 1,477 · 38.82% | 1,606 · 41.32% | 1,738 · 40.61% |
| The Incline | 5,484 / 6,500 | 1,469 · 68.10% | 1,569 · 68.06% | 1,719 · 68.11% |
| Ore Hoist | 5,004 / 6,200 | 1,274 · 39.20% | 1,374 · 39.21% | 1,523 · 39.21% |
| Lock Keeper | 7,883 / 9,500 | 2,937 · 32.29% | 3,037 · 32.29% | 3,187 · 32.29% |
| Long Haul | 17,720 / 20,800 | 1,956 · 40.20% | 2,056 · 41.99% | 2,206 · 40.63% |
| The Skyway | 11,371 / 14,400 | 2,931 · 11.32% | 3,031 · 11.32% | 3,181 · 11.32% |
| Backstay | 6,084 / 6,700 | 707 · 54.10% | 807 · 54.10% | 957 · 54.10% |
| The Hammock | 7,789 / 9,050 | 1,162 · 36.04% | 1,262 · 36.05% | 1,412 · 36.13% |
| Drawstrings | 6,486 / 7,250 | 2,950 · 31.87% | 3,050 · 31.87% | 3,200 · 31.87% |
| Sky Crane | 9,927 / 11,300 | 1,938 · 23.68% | 2,038 · 23.68% | 2,188 · 23.68% |
| Double Weave | 23,557 / 26,100 | 1,265 · 70.46% | 1,365 · 70.61% | 1,515 · 69.37% |
| Floating Spires | 7,286 / 8,300 | 868 · 67.96% | 966 · 68.10% | 1,118 · 66.81% |
| Roman Road | 2,266 / 2,600 | 652 · 17.37% | 752 · 17.37% | 902 · 17.37% |
| The Aqueduct | 4,712 / 5,350 | 1,776 · 19.65% | 1,876 · 19.65% | 2,026 · 19.65% |
| Flying Buttress | 3,874 / 4,450 | 1,538 · 49.45% | 1,638 · 49.45% | 1,788 · 49.45% |
| Devil’s Bridge | 4,070 / 4,750 | 1,259 · 57.36% | 1,359 · 57.36% | 1,509 · 57.36% |
| Bowstring | 4,804 / 5,450 | 863 · 76.61% | 963 · 76.61% | 1,113 · 76.61% |
| Cathedral | 5,732 / 6,700 | 2,309 · 76.62% | 2,409 · 76.62% | 2,559 · 76.62% |
| The Dip | 4,636 / 4,900 | 914 · 27.03% | 1,016 · 27.03% | 1,157 · 27.03% |
| Fault Line | 12,453 / 14,100 | 1,883 · 91.75% | 1,982 · 91.65% | 2,133 · 92.94% |
| Portcullis | 7,817 / 8,800 | 4,005 · 17.88% | 4,105 · 17.88% | 4,255 · 17.88% |
| Trade Winds | 11,915 / 13,500 | 2,157 · 73.55% | 2,257 · 73.44% | 2,408 · 73.37% |
| The Descent | 10,585 / 11,800 | 3,436 · 16.28% | 3,536 · 16.28% | 3,686 · 16.28% |
| Double Decker | 9,605 / 10,900 | 1,065 · 84.53% | 1,165 · 84.54% | 1,315 · 84.53% |
| Inverted | 5,949 / 6,500 | 1,167 · 39.64% | 1,268 · 33.97% | 1,417 · 34.24% |
| The Foundry | 34,362 / 37,500 | 2,444 · 79.52% | 2,544 · 79.52% | 2,694 · 79.52% |
| Two Tides | 8,884 / 9,900 | 3,737 · 30.39% | 3,837 · 30.39% | 3,987 · 30.39% |
| The Switchyard | 10,973 / 12,400 | 3,831 · 65.11% | 3,931 · 65.11% | 4,081 · 65.11% |
| Slipstream | 19,383 / 21,500 | 1,568 · 69.85% | 1,668 · 69.84% | 1,818 · 69.50% |
| Citadel | 16,012 / 18,300 | 1,458 · 93.91% | 1,557 · 93.91% | 1,708 · 93.91% |
| The Old Mill | 512 / 700 | 1,534 · 64.86% | 1,634 · 64.86% | 1,784 · 64.86% |
| Missing Link | 7,736 / 8,700 | 1,442 · 57.41% | 1,542 · 57.41% | 1,692 · 57.41% |
| Heritage | 3,429 / 3,800 | 1,152 · 86.18% | 1,252 · 86.18% | 1,402 · 86.18% |
| The Extension | 6,277 / 7,000 | 1,161 · 22.91% | 1,261 · 23.10% | 1,411 · 22.96% |
| New Passage | 2,112 / 2,400 | 3,075 · 30.39% | 3,175 · 30.39% | 3,325 · 30.39% |
| The Last Train | 2,235 / 2,550 | 1,887 · 93.94% | 1,987 · 93.94% | 2,137 · 93.94% |

With the two-second pre-roll, the unbraced three-panel road on *Short Gorge* first breaks on tick 23. The tutorial bridge reaches its highest load on tick 9, well before traffic. On *Extra Freight*, the weaker iron truss fails in compression at tick 641. The taller design reaches its highest compression on that very tick and finishes at tick 922. The first six levels also have tests that reverse the deck edges.

The [budget sweep](../tests/balance.ts) finds 32 reliable trusses at the regular budget of 6,800. Twenty-six stay below 90% utilization at every start. The optional target of 5,700 leaves nine reliable designs, five of them below 90%. The cheapest reliable sample costs 5,352. This search covers a defined family of trusses and makes no claim of global optimality.

## Clearance campaign results

The [Clearance checks](../tests/clearance.test.ts) test each reference solution against the guide and the moving vehicle shapes. All 198 runs finish without impacts or bridge breaks. Thirteen Classic bridges need extra room. The table shows alternative designs for those crossings and a low-cost variation for *Short Gorge*. Results use the immediate dispatch request. The other 52 crossings keep their original bridges.

| Crossing | Classic cost | Clearance cost | Arrival tick | Peak load |
| --- | ---: | ---: | ---: | ---: |
| Short Gorge | 2,770 | 1,859 | 535 | 32.62% |
| Tidal Window | 5,068 | 5,068 | 2,717 | 60.68% |
| Passing Trains | 6,507 | 6,143 | 823 | 71.05% |
| Needle Run | 2,258 | 2,258 | 511 | 19.97% |
| Millstone | 5,499 | 5,499 | 1,413 | 48.69% |
| Downwind | 7,835 | 7,835 | 969 | 44.56% |
| Slipway | 3,705 | 3,705 | 3,126 | 56.85% |
| The Junction | 9,351 | 8,841 | 1,413 | 80.77% |
| Box Canyon | 16,504 | 17,617 | 1,369 | 30.17% |
| Storm Beacon | 5,068 | 5,068 | 2,877 | 58.20% |
| Twin Locks | 10,137 | 10,137 | 3,705 | 61.28% |
| Last Light | 7,981 | 7,981 | 4,429 | 82.58% |
| Bascule Bay | 4,107 | 4,028 | 2,702 | 63.96% |
| Lock Keeper | 7,883 | 7,728 | 2,939 | 42.63% |

On *Short Gorge*, the tutorial truss passes at the original wind setting of 5. At wind 25 in the level editor, the stationary guide still shows a clear path. The car drifts into a diagonal on tick 337. The repair view retains the actual contact even though the unloaded bridge has no obstruction. The [clearance guide](clearance.md#what-happens-at-impact) explains the conservative geometry and shows the train impact on *Passing Trains*.

An additional timing check requested traffic at ticks 50, 201, 467, 729 and 1,107 on the first 36 Clearance solutions. All 180 runs passed intact. The highest load in that sample was 87.93% on *North Pass* after the longest wait. In a separate check, the thirteen Classic designs with warnings all registered a strike with the immediate request. After another 750 ticks, all thirteen still counted as failed tests, including nine bridges with no broken members. Each replay reproduced the original contact and repair profile.

## Moving Ground and Outer Reaches

The [new reference bridges](../tests/frontier-fixtures.ts) use the ordinary construction tools. At each hydraulic stop, the [simulation](../src/physics/simulation.ts) waits 25 ticks after braking, then drives the existing mechanism. The driver needs a completed stroke and 15 consecutive ticks with all four wheel positions supported by deck faces, within 2 m of the stop horizontally and 0.6 m of the exit height. A closing stroke also needs the split joints to lock. The same vehicle stays in the contact solver throughout the ride.

The [lift and route tests](../tests/frontier.test.ts) cover a stationary platform, a missed stop, insufficient travel, a beam blocking a shaft, a replay during the lift and the return lock on *Night Shift*. On *Epicenter* both engines trigger their tremors within a metre of the marker. On *Long Haul* the second engine enters before the first train’s last wagon leaves. The test checks their separation at every tick and checks the couplers at the end.

An extra sweep on crossings 25–36 requested traffic at ticks 0, 50, 100, 150, 200, 250, 375, 500, 700, 1,100, 1,500 and 2,500. All 144 Clearance runs finished without collisions, broken members or broken couplers. The highest load in that sample was 78.9% on *The Mast*.

For crossings 01–24, a comparison with the previous release used the three standard dispatch timings in each mode. Vehicle centres, phases, event counts, peak loads and arrival ticks matched throughout all 144 runs. The bridge-break counts in the tables exclude wagon couplers. The original *Three Summits* train loses coupler links in both versions.

## Under Tension

The [six designs](../tests/tension-fixtures.ts) use the default mirrored tools and the same layouts in Classic and Clearance. Each uses all its iron for the deck. Removing the west tie on *Backstay* or the short vertical ties on *Drawstrings* breaks the bridge under its own weight. On *The Hammock* and *Double Weave*, the [camera checks](../tests/tension.test.ts) cover the extra space needed to shape a main cable below the track.

On *Floating Spires*, the train crosses four connected track panels. The two steel frames have no fixed joints and share no joints with the track or each other. The test verifies that cables support the frames and all four uprights reach their peak load in compression. Players can use any design that passes the crossing.

An extra Clearance sweep on crossings 37–42 requested traffic at ticks 0, 50, 100, 150, 200, 201, 250, 375, 467, 500, 700, 729, 1,100, 1,107, 1,500 and 2,500. All 96 runs finished with intact bridges and couplers and no collisions. The highest load was 72.95% on *Double Weave*.

## Keystone

The [six stone bridges](../tests/keystone-fixtures.ts) use mirrored strokes on the 5 m grid. Their iron goes into connected deck panels. On *Flying Buttress* a diagonal pushes back against the west pier. On *Bowstring* a horizontal cable ties the tops of the piers together. The [stone tests](../tests/keystone.test.ts) remove these restraints separately and verify that each bridge fails under its own weight.

Each stone stroke models a solid member between joints. Individual dressed blocks and falling fragments are visual details. Under compression the solver limits the transverse correction to 30% of the axial reaction, representing friction across a seated joint. A gap releases both forces immediately. A joint can reseat until the gap exceeds 10 cm. Compression beyond 4.5 cm crushes the member. These distances calibrate the game’s fixed-step solver. The stress display reports compression and the repair view identifies an open joint separately.

An extra Clearance sweep on crossings 43–48 requested traffic at ticks 0, 50, 100, 200, 250, 500, 1,100 and 2,500. All 48 runs finished with intact bridges and couplers and no collisions. The highest load was 76.62% on *Cathedral*.

## Crossroads

The [six designs](../tests/crossroads-fixtures.ts) use the same layouts in Classic and Clearance. On *Portcullis*, the left hoist attaches to the right half of the split. On *The Descent*, a Push arm extends downwards to lower the platform, leaving the suspended roadway behind.

On *Double Decker*, the upper approaches are fixed surfaces outside the gap. Both vehicle groups use the same bridge contacts. The [tests](../tests/crossroads.test.ts) check that both vehicles fall without a bridge, that a truck on the lower route cannot finish and that the train and truck have all wheels on their respective decks as they meet near X 50. With immediate dispatch they pass at tick 572. Removing the connecting steel leaves two unsupported decks.

An extra Clearance sweep on crossings 49–54 requested traffic at ticks 0, 50, 100, 200, 250, 500, 1,100 and 2,500. All 48 runs finished with intact bridges and couplers and no collisions. The highest load was 93.12% on *Fault Line*.

## Turning Points

The [six reference bridges](../tests/turning-points-fixtures.ts) share their layouts across both modes. In *Inverted* the arch is scenery around six fixed sockets. Both track ends hang free. *The Foundry* uses 45 heavy steel members, including the transverse and diagonal braces. Removing the X braces gives 26 breaks in the Classic geometry probe.

In *The Switchyard* the locomotive boards at tick 409 and leaves at tick 948 with immediate dispatch. The [tests](../tests/turning-points.test.ts) follow the same deck panel as it lifts the locomotive, supports a westbound train and locks back into the lower line for the final train. The editor checks the space for trailing wagons on both elevated approaches.

The *Citadel* reference uses 48 stone members. The towers rise from Y −15 to Y 30 and carry both the central cable and the backstays. The highest compression occurs under self-weight at tick 19. An extra Clearance sweep on crossings 55–60 requested traffic at ticks 0, 50, 100, 200, 250, 500, 1,100 and 2,500. All 48 runs finished with intact bridges and couplers and no collisions.

## Second Life

The [six repairs](../tests/second-life-fixtures.ts) start with a copy of the supplied structure in both modes. The table counts only new work. The [repair tests](../tests/second-life.test.ts) check protection, stock recovery, copying, undo and workshop templates. The unmodified *Old Mill* carries a truck but loses an iron member under freight. At *New Passage* the truck crosses before the ship strikes the old truss.

An extra Clearance sweep on crossings 61–66 requested traffic at ticks 0, 50, 100, 200, 250, 500, 1,100 and 2,500. All 48 repairs finished with intact bridges and couplers and no collisions. The peak on *The Last Train* occurs as the repaired stone towers take the weight of the cables at tick 19.

## Implementation choices and differences

### Physics and replay

Classic (solver version 1) and Clearance (version 2) advance in fixed 20 ms steps. The 32 rounds read velocity snapshots. Each material participates only at its designated interval. The test clock checks the same damage sequence at 30, 60 and 144 render updates per second and at ¼×, 1× and 4×. Frames contribute at most 250 ms to the accumulator, so an overloaded machine may run behind wall time. Hidden tabs and paused tests consume no simulation ticks. The optional FPS display uses real animation frame intervals over a window of at least 750 ms, independently of simulation speed.

An ordinary test is deterministic from the level revision, draft and request tick. Replays rebuild from that input. The first crack and first hull impact retain a location even after parts move away. The result view can rewind to peak load without replacing the draft. Changing the solver version marks older best designs and disables timed playback of those runs. Interactive sandbox interventions are outside the scored replay format.

### Wind and precision

The unbraced 45 m steel case at wind 5 breaks on tick **258**, six ticks later than the reference and outside the suggested one-tick self-weight window. A [comparison test](../tests/physics.test.ts) rounds positions after each tick to single precision at the documented offset (1,200, 320, 1,280). That change alone reproduces tick **252** on the same connection. The game retains local double-precision coordinates so moving a design in the landscape does not introduce that rounding dependency. At wind 0 the unbraced bridge passes at tick 861. Cross bracing restores the windy crossing.

### Drawbridge and water

Each split tracks its own two halves. At re-lock the solver adds the masses and takes mass-weighted positions and velocities. A comparison that discards half the mass reproduces a 52.66% peak at tick 707. The conserved joint moves the peak to 56.34% at tick 2,313. Both runs finish at 2,817. Pulling the wings below the ship passes at 47.51%. Three successive open/close cycles retain the original joint mass and finish at 3,917 with a 77.21% peak.

The 4 cm, 6 cm and 2.01 m tests distinguish locking, attraction and waiting. Hull intersections store the actual first contact, struck segment and eight corners of the ship at the time of impact. The game checks clearance against its physical box. Scenery and decorative ship details add no collision volume.

### Vehicle contacts and damage

Vehicle bodies use eight masses and 28 internal constraints. Wheel contacts use the short rays, inverse-distance weights, mass sharing and last-wagon drag from [chapter 04](spezifikation/04-verkehr-und-phasen.md). The longitudinal axis averages the two lower edges. When the hull itself bottoms out, one corner absorbs the initial response. Its share is multiplied by 2.5 and capped at 1 to account for the next body solve sharing the impulse across eight masses. The deck receives the mass-weighted reaction. This keeps heavy vehicles from catching on the edge of a deflected deck.

*The Catenary* finishes two ticks later than the reference at each start. The deliberately damaged higher-tower variant first cracks at 545 and still reaches the goal at 667 with eight breaks. Chapter 07 records 543 and 784 with five breaks. Secondary failures and travel after damage are sensitive to collision response. The game evaluates the final waypoint independently of the damage count. Loose fragments are visual effects. They have no purchase price and cannot support a vehicle.

### Rendered banks and hinged panels

The [rendered banks](../src/view/banks.ts) recess the lip of an ordinary steep cliff by 1.65 m. This leaves room for the visible thickness of a panel, the crossbeams under it and the railway sleepers as a broken deck folds down. A block abutment carries the bearings. Outcrops sit beyond the shoulders. The visual offset tapers to zero at the riverbed. The terrain samples used by the editor and solver retain their original coordinates.

The [landscape test](../tests/landscape.test.ts) lets four unbraced bridges collapse under gravity. After 600 ticks it casts rays from the river against the actual meshes at both banks, across the width of the road and at six depths. The 10 m, 15 m and 20 m end panels must clear the bank by more than 0.75 m at the sampled positions. This includes *Shale Shelf*, where a submerged rock shelf shortens the cliff from 60 m to 47 m. Separate tests check the openings of high cable portals and the boundary with hand-shaped approaches.

On a central island, panels can rotate down from both sides of the same landing. A narrow axle with outboard bearings leaves the first sleepers free. The rendered island flanks recede by 1.25 m. The same 0.75 m clearance test covers all four folded panels on *Continental* at tick 235 and both panels on *Three Summits* at tick 275. It repeats after exporting and importing copies of both templates. The renderer recognizes the original shelf profile and leaves individually sculpted points in place.

| Short Gorge · road at tick 280 | Three Summits · railway at tick 275 |
| --- | --- |
| [![Folded road in front of the left bank](riverbank.jpg)](riverbank.jpg) | [![Rails and sleepers on a folded span beside the central island](island.jpg)](island.jpg) |

### Title train

The [passenger cars](../src/view/vehicles.ts) have a single surface at each end, split into paint bands. The green and cream panels meet at 2.485 m above the model origin. A 43 cm overlap used to make the visible color alternate as the train moved. A [ray test](../tests/landscape.test.ts) checks ten heights at both ends of a coach and of the locomotive’s coal tender, including the seam with the underframe.

For a motion check, Chromium rendered 96 frames of the same pass at 30 Hz. Sampling four heights at nine points across each of two moving coach ends gave 2,066 switches between green and cream before the repair and zero afterward. Both runs used software WebGL.

## Browser coverage

The [browser tests](../e2e/play.spec.ts) build all 66 reference bridges in each mode with mouse clicks at 1024 × 640, compare the resulting drafts with their fixtures and complete both campaigns in order. Other tests resume profiles with 6, 24, 36, 42, 48, 54 and 60 completed crossings, inspect a lift in motion, check the guided failure and recovery, restore and replay a personal best, operate the sandbox, edit and transfer a level, and simulate disabled storage and audio. An explicit WebGL context interruption checks that simulation time stops until graphics recover. Only the development server exposes the test handle.

The [launch tests](../e2e/portable.spec.ts) open `dist/index.html` from disk, confirm that it reaches the same saved settings as `Riverbeam.html` and complete the first level in both modes offline. When served under `/games/riverbeam/`, the same index loads scripts, styles and fonts from that directory’s `assets/` folder. Separate checks in Firefox covered both paths in a folder with spaces in its name.

The [Clearance tests](../e2e/clearance.spec.ts) cover cancellation of the opt-in, the Classic default after a reload, independent undo histories, scores, replays and level verifications. They also check preview warnings, the two-track inspector, a strike with the guide hidden, the first crack one tick later and a wind-driven impact. The [FPS check](../e2e/fps.spec.ts) covers the position, click-through behavior and saved visibility setting.

At 1024 × 640 the track controls and the expanded build panel leave the bank anchors accessible. The test lays a section of each track and checks the price of their shared edge. A camera test enters the driver view, returns to the overview, re-enters the driver view, switches to a wagon and zooms out of tracking.

Separate Firefox 153.9 ESR checks used isolated Linux displays and temporary profiles. The production web build passed the initial collapse, repair, driver camera switches, peak review at 0.18 seconds and transition to *Extra Freight*. A second check opened the standalone file directly, played *Short Gorge* with mouse and keyboard, reloaded the page and confirmed that **Continue** restored the completed bridge.

In the standalone sandbox, a fresh Firefox profile opened *Passing Trains* and built the reference truss with **Both** active. The trains crossed in 16.44 seconds of simulation time at a peak of 57.1% with zero breaks. A second check enabled Clearance on that design, found the 24 risks and replayed the express impact at 6.48 seconds. Reloading the file returned to Classic, restored the $6,507 draft and allowed both trains to cross.

Chromium and Firefox used software WebGL. Software rendering caches the landscape, depth and water surface while the camera is stationary. During tracking, it reuses the sun shadow map while the landscape layers stay visible. The driver view skips reflections on software renderers. In a short 1280 × 720 Chromium SwiftShader check at high quality, following a train on *Continental* still took roughly 200 ms per frame, including a synchronous pixel read. Hardware GPU performance remains unmeasured.
