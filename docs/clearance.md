# Cross braces and vehicle clearance

## Executive Summary

**Classic** preserves the original crossings, scores and timed replays. Select **Clearance → Enable clearance** to add physical collisions with bridge members. An impact by a road vehicle, locomotive or wagon fails the test. The mode keeps its own records. Reloading opens the main menu in Classic. Choose **Resume Clearance** to return to the crossing shown on the button.

Thirteen Classic reference bridges have conflicts. All 66 crossings have a tested Clearance design that meets the optional savings target. On *Passing Trains* a higher truss clears the roof within budget. A truss below the deck also meets the savings target. Removing every diagonal makes this bridge collapse.

## Build and inspect

Enable **Clearance** from the main menu, level list, build view or editor. A campaign win in either mode unlocks the next crossing for both. The map counts each crossing once. The map and final results use the active mode’s best score where available and label scores from the other mode.

In the campaign, **Switch to Classic** keeps you on the same crossing. The first visit in either mode copies the other mode’s draft. If both drafts exist and differ, **Keep this bridge** saves the previous Classic bridge in **Saved designs** before copying the Clearance bridge. **Load Classic draft** opens your previous Classic bridge instead.

Each mode tracks its own costs, variants, custom level verifications and dispatch times. **Saved designs → Copy here** copies the other mode’s latest draft. Undo restores the previous bridge. In Sandbox, enabling Clearance for the first time also copies Classic limits.

The [guide](../src/game/clearance.ts) sweeps a vehicle profile along the waypoints for each scheduled route. It accounts for lane offsets, direction of travel, track height, equipment on the roof and trailing wagons. The cyan band shows the route in side view. Rotate the camera to see the profile on each track. Red diamonds mark potential strikes. A preview includes the diagonals that a mirrored stroke will add.

On *Double Decker* the two bands sit 15 m apart. The lower band includes the train and all its wagons. The upper one follows the truck on its side of the road. On *The Switchyard*, both routes carry trains. The lift profile includes the full 10 m of vertical travel between them.

On grades the profile tilts with the road. At a vehicle lift, the guide also covers the full vertical path between the two road heights. The **Lift** cross section includes the vehicle height and the distance the platform travels. During the test the vehicle can hit a member on the way up or down. Leave room for sideways movement as the driver brakes.

![Cross-section and selected diagonal at the front track of Passing Trains](clearance.jpg)

Click a red diamond to inspect that member. In side view, several braces can share a marker. Click it again to cycle through them. You can also open **Clearance** and use the arrows to step through every risk, including those hidden by joints. **Remove** cuts just the selected part. For a new stroke, you can toggle **X braces** in **Advanced tools**. The eye hides the guide while the challenge stays active.

Static inspection counts each obstructing member once and shows the first affected route. It assumes an unloaded deck and straight travel between waypoints. The test follows the actual vehicle pose, steering, moving bridge and cable sag. A marked obstruction need not result in a hit. A flexible bridge can also move into a route that looked clear.

## What happens at impact

The [vehicle profiles](../src/core/profiles.ts) approximate the model using several boxes for bodywork, wheels, mirrors and roof equipment. A rounded tube surrounds each structural segment, including the flange corners on girders. Stone uses the corner radius of a 1.8 m square section in both the build guide and the moving contact test. Hydraulic cylinders have a wider barrel and a narrower rod. These conservative shapes can register very close passes before the visible surfaces overlap.

On each 20 ms step the [contact solver](../src/physics/clearance.ts) checks moving members against the moving vehicle. It splits large changes in orientation into short arcs. A [sweep](../src/core/segment.ts) tests the two moving endpoints in the vehicle frame, including contacts between ticks. Each vehicle and link pair receives one response per step. The contact transfers impulse and sliding friction to the eight vehicle masses and the member endpoints. A position correction separates the bodies and respects fixed anchors. Broken links leave the contact set. Driving surfaces and ship contacts use their existing rules.

The first strike blocks a successful result even if the member gives way. The simulation pauses after another half second so you can see the structural response. **Replay impact** rewinds one second, runs at quarter speed and stops at contact. **Repair** marks the member on the intact draft. Open **Clearance** there to inspect the recorded vehicle and member at impact, including strikes caused by movement. Editing the bridge recalculates the static forecast. Classic and Clearance use separate replay versions.

![A rail impact and the following structural failure in the test view](impact.jpg)

Run `npm run report -- --clearance` to simulate all 66 Clearance designs at three dispatch times. With immediate traffic on *Passing Trains*, the original $6,507 bridge registers 24 risks. The express strikes a brace at 6.48 s. The first member breaks at 6.50 s. The $6,889 version with 17.5 m peaks passes at tick 821. Putting the truss 12.5 m below the rails costs $6,143 and passes at tick 823 with a 71.05% peak load. The savings target is $6,600.

## Classic geometry study

The measurements below explain the reason for offering a separate challenge. They use Classic trajectories and sample the rendered geometry. The live Clearance solver uses the swept contact shapes described above.

- The [builder](../src/core/build.ts) normally draws two thin diagonals across the width of a mirrored metal panel. Each diagonal is an individually priced member. The [network](../src/physics/network.ts) adds its mass at its endpoints, applies drag and solves a breakable length constraint. These members can keep the upper chords from slipping sideways.
- Following [chapter 04](spezifikation/04-verkehr-und-phasen.md), [road and rail vehicles](../src/physics/vehicles.ts) apply wheel loads to terrain and deck faces. In Classic their other body contacts cover deck faces and vehicle hulls. Ships test individual members against their six hull faces and transfer their drift velocity to each member's free ends.
- A [rendered vehicle](../src/view/vehicles.ts) has a shaped roof, mirrors, buffers and wheels. Its simulation hull has eight moving corners. Likewise, a [rendered I-beam](../src/view/bridge.ts) has flanges on either side of the line between its endpoints. A test of beam axes against hulls misses some visible intersections and includes others where the bodywork is clear.
- The [driver camera](../src/view/camera.ts) looks forward from above the vehicle centre and a little ahead of its front end. A brace near the eye can fill the screen even on a bridge that clears the entire visible car.

### Observations

Run `npm run report:clearance` after installing the dependencies. The [probe](../scripts/clearance.ts) samples the [reference designs](../tests/fixtures.ts) with traffic requested at tick zero. All 66 bridges finish intact. Twenty-one use no cross braces and are excluded from the following counts. The second table in the report gives alternate designs for *Short Gorge* and *Passing Trains*. Both are excluded from all totals.

The first three measurements count **distinct diagonals** over the whole run. *Hull* uses the member axis against the six deforming simulation faces. *Mesh* uses the axis against rendered vehicle triangles. *Profile* adds the four longitudinal edges of the two outer flanges to that sample. *Eye* is the closest approach from a driver-camera position to a member axis in metres, considering all road and rail bodies.

| Bridge | Diagonals | Hull | Mesh | Profile | Eye | First sampled surface hit |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Short Gorge | 16 | 0 | 0 | 0 | 0.13 | — |
| Extra Freight | 22 | 0 | 0 | 0 | 1.85 | — |
| Tidal Window | 12 | 12 | 6 | 12 | 0.37 | Truck, tick 310 |
| Passing Trains | 32 | 0 | 0 | 24 | 1.36 | Express, tick 326 |
| The Junction | 44 | 0 | 6 | 8 | 0.55 | Truck, tick 345 |
| Continental | 64 | 0 | 0 | 0 | 1.84 | — |
| Last Light | 12 | 12 | 12 | 12 | 0.01 | Locomotive, tick 515 |
| Bascule Bay | 10 | 6 | 6 | 6 | 0.48 | Truck, tick 322 |
| Lock Keeper | 24 | 12 | 12 | 12 | 0.77 | Van, tick 419 |
| Short Gorge, low fan | 8 | 4 | 4 | 4 | 0.04 | Rally car, tick 346 |

The first *Passing Trains* hit lies on the outer edge of the express roof, 4.00 m above the local model origin and 1.88 m off centre. All 32 centre lines clear both the simulated hulls and the visible vehicles. On *Tidal Window* the truck body intersects even the beam axis two ticks after the flange first crosses the cab. The first *Short Gorge* bridge has enough room for the car, yet the camera comes within 13 cm of a diagonal.

Across the 45 designs, the probe finds **142 of 628** diagonals touching the visible geometry. Sampling at fixed 20 ms ticks with five lines per girder can miss a contact between ticks or between lines. The test ignores decorative shadows, fragments, ships and cables. It measures the specific reference designs. A different truss height, spacing or dispatch time can change a result.

## Classic design comparisons

### Raise the truss

The two *Passing Trains* designs use three 15 m sections per track and all 32 diagonals. The second raises the upper joints by 2.5 m, one step on the fine grid. Both trains reach the far bank with zero breaks.

| Height | Cost | Peak load | Arrival tick | Diagonals with a sampled hit | Nearest camera approach |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 15 m | $6,507 | 57.12% | 822 | 24 | 1.36 m |
| 17.5 m | $6,889 | 47.26% | 821 | 0 | 1.85 m |

The extra height steepens each diagonal as it leaves the edge of the track. That gives the roof more room. The higher design clears the sampled vehicle geometry and stays within the $8,000 budget, but misses the optional $6,600 savings target by $289. The peak and arrival time change as well. Raising members automatically would change the player's design and invalidate its recorded run.

### Remove cross braces

For comparison the script simulates two fresh copies of each affected blueprint. One omits every cross brace. The other omits both members of an X if either touched a sampled vehicle surface in the baseline. This models switching off cross bracing for selected strokes. The diagnostic can also remove protected bracing on repair sites. All ordinary lateral ties, deck edges and other members stay in place. The original solver runs for up to 6,000 ticks (120 seconds) per copy.

| Experiment | Designs | Finished intact | Finished with breaks | Unfinished |
| --- | ---: | ---: | ---: | ---: |
| All X pairs omitted | 45 | 14 | 1 | 30 |
| Only affected X pairs omitted | 13 | 2 | 1 | 10 |

On *Passing Trains*, omitting every X changes the bill from $6,507 to $4,209 and produces 35 breaks. Removing only the 24 affected diagonals also produces 35 breaks. *The Junction* survives a targeted removal and fails after a blanket removal. These comparisons measure how much the original designs depend on their bracing.
