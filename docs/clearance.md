# Cross braces and vehicle clearance

## Executive Summary

**Keep the current collision rules for the campaign.** In 11 of the 18 reference bridges that use cross braces, a sampled line on a diagonal intersects a visible vehicle surface. Removing every X leaves 14 of those 18 bridges unfinished. Even removing just the affected pairs leaves 8 of 11 unfinished. Changing the geometry can work within the existing rules. Raising the truss on *Passing Trains* by one fine grid square eliminates every sampled overlap and costs $382 more.

A useful first experiment would be an optional clearance overlay in the builder. A separate driver-camera fade could help when the camera itself approaches a girder. Both can preserve the original loads, costs, saved designs and timed replays. Neither can make an obstructed lane physically clear. True collisions would warrant a separate ruleset and a new campaign balance pass.

This is an offline analysis. The game retains its existing visibility, construction and collision rules for cross braces.

## Why the two systems disagree

- The [builder](../src/core/build.ts) normally draws two thin diagonals across the width of a mirrored metal panel. Each diagonal is an individually priced member. The [network](../src/physics/network.ts) adds its mass at its endpoints, applies drag and solves a breakable length constraint. These members can keep the upper chords from slipping sideways.
- Following [chapter 04](../spezifikation/04-verkehr-und-phasen.md), [road and rail vehicles](../src/physics/vehicles.ts) apply wheel loads to terrain and deck faces. Their other body contacts cover deck faces and vehicle hulls. Only ships test individual members against their six hull faces. On contact the ship transfers its drift velocity to the member's free ends. Reusing that response on a train would push the truss while letting the train continue through it.
- A [rendered vehicle](../src/view/vehicles.ts) has a shaped roof, mirrors, buffers and wheels. Its simulation hull has eight moving corners. Likewise, a [rendered I-beam](../src/view/bridge.ts) has flanges on either side of the line between its endpoints. A test of beam axes against hulls misses some visible intersections and includes others where the bodywork is clear.
- The [driver camera](../src/view/camera.ts) looks forward from above the vehicle centre and a little ahead of its front end. A brace near the eye can fill the screen even on a bridge that clears the entire visible car.

## Observations

Run `npm run report:clearance` after installing the dependencies. The [probe](../scripts/clearance.ts) replays each [reference design](../tests/fixtures.ts) with traffic requested at tick zero. All 24 designs finish intact. Six use no cross braces and are excluded from the following counts. The second table in the report gives alternate designs for *Short Gorge* and *Passing Trains*. Both are excluded from all totals.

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
| Short Gorge, low fan | 8 | 4 | 4 | 4 | 0.04 | Rally car, tick 346 |

The first *Passing Trains* hit lies on the outer edge of the express roof, 4.00 m above the local model origin and 1.88 m off centre. All 32 centre lines clear both the simulated hulls and the visible vehicles. On *Tidal Window* the truck body intersects even the beam axis two ticks after the flange first crosses the cab. The first *Short Gorge* bridge has enough room for the car, yet the camera comes within 13 cm of a diagonal.

Across the 18 designs, the probe finds **124 of 350** diagonals touching the visible geometry. Sampling at fixed 20 ms ticks with five lines per girder can miss a contact between ticks or between lines. The test ignores decorative shadows, fragments, ships and cables. It measures the specific reference designs. A different truss height, spacing or dispatch time can change a result.

## Changing the design

### Raise the truss

The two *Passing Trains* designs use three 15 m sections per track and all 32 diagonals. The second raises the upper joints by 2.5 m, one step on the fine grid. Both trains reach the far bank with zero breaks.

| Height | Cost | Peak load | Arrival tick | Diagonals with a sampled hit | Nearest camera approach |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 15 m | $6,507 | 57.12% | 822 | 24 | 1.36 m |
| 17.5 m | $6,889 | 47.26% | 821 | 0 | 1.85 m |

The extra height steepens each diagonal as it leaves the edge of the track. That gives the roof more room. The higher design clears the sampled vehicle geometry and stays within the $8,000 budget, but misses the optional $6,600 savings target by $289. The peak and arrival time change as well. Raising members automatically would change the player's design and invalidate its recorded run.

### Remove cross braces

For comparison the script simulates two fresh copies of each affected blueprint. One omits every cross brace. The other omits both members of an X if either touched a sampled vehicle surface in the baseline. This models switching off cross bracing for selected strokes. All ordinary lateral ties, deck edges and other members stay in place. The original solver runs for up to 6,000 ticks (120 seconds) per copy.

| Experiment | Designs | Finished intact | Finished with breaks | Unfinished |
| --- | ---: | ---: | ---: | ---: |
| All X pairs omitted | 18 | 3 | 1 | 14 |
| Only affected X pairs omitted | 11 | 2 | 1 | 8 |

On *Passing Trains*, omitting every X changes the bill from $6,507 to $4,209 and produces 35 breaks. Removing only the 24 affected diagonals also produces 35 breaks. *The Junction* survives a targeted removal and fails after a blanket removal. These comparisons measure structural dependence. They do not predict the number of failures under a new contact solver or rule out redesigning a bridge.

## Options for a future change

1. **Show clearance while building.** Sweep the planned vehicles' cross sections along each lane and highlight possible obstructions. Allow the player to keep building. Static estimates will need margins for sag, sway and moving wings. A replay could mark observed overlaps more accurately.
2. **Reduce obstruction at the camera.** Fade only the small area around the eye in the driver view. Keep full members visible in overview and stress views. The *Short Gorge* camera would benefit. The truck passing through a diagonal in a side view would still be visible.
3. **Introduce mechanical clearance as an opt-in challenge.** Test swept, finite-thickness members against vehicles, resolve one contact per feature and share impulses between vehicle masses and the member endpoints. Cover seams, locked joints, moving wings and high speeds. Recheck all budgets and timings, retain the original replay rules for saved runs and version the new solver separately.
