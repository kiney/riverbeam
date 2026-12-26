# Riverbeam

## Executive Summary

Riverbeam is a single-player bridge builder for desktop browsers with **66 crossings in eleven chapters**. Draw a bridge in side view, send traffic across in 3D and follow the load through each beam. Replay the first crack in slow motion, repair the weak spot and see how much of the budget you can save.

After building, double-click **`dist/index.html`** or **`dist/Riverbeam.html`** to play. Choose **Start campaign** for a guided first crossing or **Sandbox** to try any crossing immediately. In the **Level editor** you can shape a valley, schedule traffic, prove a solution and share the challenge.

Riverbeam starts in **Classic**. For a tougher engineering challenge, select **Clearance → Enable clearance**. You can inspect each vehicle’s path while building, then put the bridge through a test with physical impacts. Each mode saves its own designs and best runs.

![Riverbeam start screen with a steam train crossing the river on an iron arch bridge](docs/riverbeam.jpg)

## Run from source

Use Node.js 20.19+ or 22.12+ with npm. Development and release tests used Node.js 20.19.2.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. To prepare both release formats and preview the web version, run

```sh
npm run build
npm run preview
```

- **Local play** — Opening `dist/index.html` from disk takes you to `dist/Riverbeam.html`, so both shortcuts use the same local saves. To take the game with you, copy just `Riverbeam.html`. It includes the game, fonts and licenses.
- **Web hosting** — Serve the contents of `dist/`. The server opens `index.html` by default and the browser loads scripts, styles and fonts from `assets/`. Relative URLs also work in a subdirectory.

The browser stores drafts, named variants, best runs, settings and custom levels under `riverbeam:1` in local storage. Use the same browser profile and address to resume. Browsers can isolate local files, different paths, ports and web origins. Moving the standalone file may change which saves are visible. If storage is blocked or full, new changes stay in the current tab.

## First crossing

1. Select **Start campaign**. Click the glowing bank anchor, then the highlighted points. A level iron stroke creates a road with both sides. The price includes the mirrored parts.
2. Choose **Simulate** and observe the empty bridge. The first crack is marked both in the test and on the intact draft after **Repair**. Use **Replay in slow motion** to see how the joints moved.
3. Follow the rings to brace the deck. Start gravity again, then choose **Start traffic** when ready. Each test uses a fresh copy. The draft and undo history survive damage.
4. After a successful crossing, **Inspect peak** returns to the most heavily loaded member at the exact simulation tick. **Results** brings back the completed run. Continue to the next crossing or improve the cost.

The tutorial can be skipped, resumed or restarted from the menu on *Short Gorge*. Other levels offer a briefing and progressive hints through the light bulb. A valid crossing counts even if some parts break. Savings targets are optional.

## Campaign

| Chapter | Crossings | Engineering challenges |
| --- | --- | --- |
| First Bridges | 01–06 | Build a truss, suspend a railway and open a passage for a ship. |
| Branch Lines | 07–12 | Work with scarce materials, unequal spans, crosswinds and a road beside a railway. |
| Mountain Division | 13–18 | Brace against tremors, carry five ore wagons and lift a bridge from overhead towers. |
| Grand Traverse | 19–24 | Open two channels at once, span 200 m and combine freight, shipping and an earthquake. |
| Moving Ground | 25–30 | Climb between uneven banks, lift a van, carry trains through tremors and bring a truck down on a return trip. |
| Outer Reaches | 31–36 | Suspend a railway from one mast, lift a 700-tonne locomotive, carry two trains over 240 m and operate twin lifts above a shipping lane. |
| Under Tension | 37–42 | Balance unequal spans, sling a railway from below and hang a working lift from a main cable. Try a tensegrity design in the finale. |
| Keystone | 43–48 | Raise stone piers, brace an arch against sideways thrust and carry freight over two tiers of vaults. |
| Crossroads | 49–54 | Cross a dip, brace a railway for two shocks, lift a shipping span and build a road above a working railway. |
| Turning Points | 55–60 | Hang a railway from a rock arch, brace a foundry train with heavy steel, switch tracks by lift and build stone towers for a suspension bridge. |
| Second Life | 61–66 | Reinforce existing bridges, restore a protected arch, add a second track and recover materials for a final evacuation train. |

Classic and Clearance share one campaign. A win in either mode unlocks the next crossing in both. Each crossing counts once. Select a chapter on the map to revisit a design or switch to **Sandbox** to practice the same crossing.

If you finished *Citadel*, **Second Life** opens at *The Old Mill*. Your earlier designs, scores and replays stay with their crossings.

### Second Life

Start by testing the bridge you inherit. Some spans can still carry traffic. Others need immediate support just to hold their own weight. The budget covers your repairs. Keeping existing parts is free, and each new installation costs the normal rate.

**Repair view** marks the original structure in grey, protected members in gold and salvageable members in mint. Attach new work to gold joints while keeping those members intact. Right-click mint parts to return them to your material stock. The circular arrow next to **Undo** restores the original bridge and supplies. You can undo that reset too.

Use **Sandbox** to try any of the six repairs. In **My levels**, a Second Life template gives you the site, traffic, materials and funding for a fresh build with editable anchors.

### Double Decker

In crossing 54 the truck uses the upper road and the train runs 15 m below it. Draw both decks in the same side view. **Auto road** follows either dashed line. The vehicles travel at the same time and must reach their own exit heights. In Clearance, check both cyan profiles before adding cross braces.

### The Switchyard

In crossing 58 two railways share a moving section. The first locomotive boards on the lower line and leaves on the upper line. A second train crosses while the lift is up. Once the track locks back into place, a third train uses the lower route. In Clearance, cycle through **Lower**, **Lift** and **Upper** to check the space the locomotive needs at each stage.

### Building with stone

Select **Stone** with **7**. Draw from an anchor or joint, just as you would with a beam. Each mirrored stroke builds two solid stone members, one on each side of the road. They cost $3 per metre each and must be shorter than 22.5 m. Use iron or steel for the deck.

Stone carries compression. A gap takes the load off a joint and a wide gap breaks it apart. Start an arch steeply at each foot and flatten it towards the crown. If the feet spread, brace them against the valley walls or tie them together with a cable. **Repair** distinguishes an open joint from a crushed member.

Try stone on earlier crossings with **Sandbox → Sandbox rules → All materials**. The level editor also offers stone stock and the **Tuscany** landscape.

### Grades and vehicle lifts

Follow the dashed grade with iron or steel in **Auto road**. Press **G** for the 2.5 m grid. A gold arrow marks a lift stop. Open the level briefing to see the entry height, exit height and hydraulic action at each stop.

Build a level deck under the arrow. The driver brakes on the platform and starts the hydraulics. **Open** extends Push arms by half and shortens Pull arms by half. **Close** returns them to their original lengths and reconnects split joints. Every arm moves on the same command. Watch the live height during the ride. The vehicle needs support on all four wheels at the exit before it can drive on.

On *Epicenter* and *The Incline*, a train triggers an earthquake when it reaches the marked point. Check **Peak** after the shock to find the members carrying the extra load.

<details>
<summary>See the train lift on <em>Ore Hoist</em> (partial solution)</summary>

![A locomotive midway between the approach and the upper track on a suspended platform](docs/ore-hoist.jpg)

</details>

## Clearance challenge

Select **Clearance** on the main menu, level list, build screen or in the editor and choose **Enable clearance**. The challenge applies to campaign, sandbox and custom levels until you switch back or reload.

After a reload, the main menu opens in Classic. Each mode shows its last crossing. Choose **Resume Clearance** to return to your Clearance bridge with collisions enabled or **Resume Classic** to open your Classic bridge.

1. Follow the cyan guide along each lane. Red diamonds mark members that could catch a vehicle. You can see risks before placing a stroke.
2. Click a diamond or open **Clearance** to inspect a risk end-on. Click the same diamond again to cycle through overlapping members. **Remove** cuts only the selected member. **Undo** restores it. The eye hides the guide while collisions stay active.
3. Allow space for the bridge to bend. A car, truck, locomotive or wagon striking a beam, cable or hydraulic arm transfers load to the structure and fails the run. Use **Replay impact** to pause at contact and **Repair** to find that member in your intact design.

To make a campaign crossing easier, select **Switch to Classic** in the top right of the build screen. You stay on the same crossing and keep a copy of your bridge. If you already have a different Classic bridge, choose **Load Classic draft** or **Keep this bridge**. Keeping the current bridge saves your previous Classic draft under **Saved designs**.

Each mode keeps its own drafts, named designs, best scores and replays. **Saved designs → Copy here** brings a copy across at any time.

[![A red brace crossing the cyan train profile on Passing Trains](docs/clearance.jpg)](docs/clearance.md)

## Controls

Riverbeam uses a mouse and keyboard. The menus, tutorial and field guide are in English.

| Action | Default control |
| --- | --- |
| Extend a chain, keep the same starting joint | Left-click, Shift + left-click |
| End the current action, remove a highlighted joint or beam when idle | Right-click |
| Select, copy, flip, paste, remove selected free joints | Drag a box on empty space, C, X, V, Delete |
| Undo, redo, save a named design | U, O, F9 |
| Select a material, toggle fine grid | 1–7, G |
| Open build planes, mirror, cross braces, thin metal, cycle road mode | F2, M, B, Tab, backtick |
| Narrow or widen the planes, shift both, adjust the rear plane | R / F, Shift + R / F, Ctrl + R / F |
| Restore 10 m width, mark a split joint | Space, J |
| Assign parts to either half of a split | F2 → **Split sides**, or Shift-click a marked joint with **Split** active |
| Cycle both tracks, front track and back track | N |
| Switch hydraulic direction | Select Hydraulic again |
| Pan, orbit, zoom | Middle drag, Shift + middle drag, wheel |
| Keyboard camera, rotate, zoom | WASD, arrows, Q / Z |
| Side view, fit view | E, Shift + E |
| Simulate, then request traffic, or do both at once | T, T or Shift + T |
| Pause, single 20 ms step, slow motion, fast forward | P or Space, period, L, F |
| Current stress, highest stress per member | R, **Peak** |
| Overview, follow vehicle, driver view | 1, 2–9, X |
| Restore build tools or restart the simulation | F1 |
| Return to the draft during a test, open the menu while idle | Esc |
| Field guide | H or ? |

Under **Settings**, rebind shortcuts, increase grid contrast, reduce motion, adjust volume or choose a lighter graphics mode. **FPS counter** controls the small frame-rate display in the bottom right corner. On-screen controls give you access to tools when the browser reserves a shortcut.

### Space, traffic and loads

The drawing grid stands in a vertical plane. One stroke normally creates the mirrored side and the required cross members. For a single member across two depths, turn off **Mirror**, choose the first joint, change depth and set the other end. **Main cable** takes two endpoints and a third click for the curve.

On two-track crossings, **Both** builds the two spans together. Each shared edge is billed once. Choose **Front** or **Back** to edit a single track. The bars show deck coverage and a dashed outline shows the other track in side view. If one track is empty, the copy button shows the price of filling it from the other track. You can undo the copy in one step.

For a moving span, mark a joint with **Split**. Open **Advanced tools → Split sides** and click a pink diamond. Choose **Left** (mint) or **Right** (orange) for each attached arm, beam or cable. The road panels define the two halves. Turn off **Link mirrored parts** to edit the front and back separately. Use the arrows to reach joints that overlap in side view.

**Auto** follows the geometry when the split opens. A part follows the right half if its next joint is more than 1 m to the right, and the left half otherwise. For a cable, the first segment counts. The preview uses the unloaded bridge. During closing, the gap in centimetres identifies joints that have yet to lock.

Red solid lines indicate compression, blue dashed lines indicate tension. Hover over a member to read its current and peak utilization. **Peak** includes the empty bridge and every traffic phase.

Under **Settings → Sound**, choose **Game + river** (default), **Game + music**, **Game only** or **Mute**. The speaker on the main menu mutes and restores your last mix.

Riverbeam synthesizes its own sounds as you play. Engine pitch follows vehicle speed, and a snapping cable sounds different from a breaking steel beam. The optional music pairs a gentle piano melody with sustained chords. Its tempo stays steady even during fast-forward.

In **Sandbox**, the sliders open build rules or test experiments. Allow more materials or remove the budget limit independently. In the experiment panel, Shift-drag a free joint, trigger an earthquake with K, drive with U and WASD, hold phases with M, operate hydraulics with 8 / 9 or advance with 0. A forced advance is marked as a skipped test. Sandbox keeps its own drafts and rules separate from the campaign.

### Level editor

Create a level from a blank valley or a campaign template. Edit rules, sculpt terrain, position anchors, add routes and wagons, order traffic and movement phases, and place scenery. Clicking a waypoint in the traffic controls selects it for placement. A single brush stroke is one undo operation. The editor saves drafts as you work.

Use *Double Decker* or *The Switchyard* as a template for a stacked crossing. Keep both banks level, run straight routes over the same centre line and place matching upper anchors 5 m to either side at each bank. With a road or a second track at least 10 m above a ground-level railway, Riverbeam adds fixed elevated approaches on both banks.

Set the west and east bank heights in **Terrain**. In the traffic controls, select an intermediate land waypoint and choose **Hydraulic stop** or **Trigger earthquake**. Only one route per traffic phase can control the hydraulics. That route can have several stops. To create a return trip, duplicate the route and reverse the copy. Reversing swaps the landing heights and hydraulic commands.

**Build & test** checks the current revision. Finish the crossing within its budget and stock limits to enable export. Geometry, loads and rule changes require another successful test. Compatible working drafts can carry forward. Cosmetic edits preserve verification. Exported `.riverbeam.json` files carry the challenge, author, briefing and hints. Solutions, records and profile data stay on the original device. **Import level** creates an independent local copy.

## Verification

```sh
npm test
npm run report
npm run report -- --clearance
npm run test:balance
npx playwright install chromium
npm run test:all
```

The Chromium installation is only needed if the Playwright browser is missing. The full suite builds the releases, runs the headless tests and budget sweep, then starts its own local server for browser tests. The launch tests open both local files offline and exercise the web version under a subdirectory. `npm run report` prints dispatch, arrival, peak and break data for all 66 Classic bridges at three start times each. Add `-- --clearance` to run the Clearance designs through the same checks.

The [original specification](docs/spezifikation/README.md) guided the first draft and is no longer binding. Riverbeam now evolves iteratively. See [validation and design choices](docs/validation.md) for measured differences from that draft. The [clearance guide](docs/clearance.md) covers the collision model, the design tradeoffs and the original cross-brace measurements. Calibration designs live under `tests/`.

## Project layout

- [Chapter ideas](docs/ideas.md) collects construction puzzles and possible mechanics for future crossings.
- `src/core/` contains the campaign, level format, terrain, construction limits, pricing and edit history.
- `src/physics/` contains the fixed-step simulation, particle networks, contacts, vehicles, moving joints and phase rules.
- `src/view/` contains procedural landscapes and models, 3D rendering, camera controls and drawing overlays.
- `src/game/` and `src/ui/` contain the tutorial, input, menus, editor, profiles, audio and replay handling.
- `tests/`, `e2e/` and `scripts/` contain browser and solver tests, calibration tools and the portable build.

## License

Riverbeam is distributed under the [Apache License 2.0](LICENSE). See the [third-party notices](public/THIRD_PARTY_NOTICES.txt) for Three.js, Lucide, Manrope and Barlow Condensed.
