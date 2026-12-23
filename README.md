# Riverbeam

## Executive Summary

Riverbeam is a single-player bridge builder for desktop browsers with WebGL 2. Open **`dist/Riverbeam.html`** after building to play offline, or serve the whole `dist/` folder for a regular web installation. The game uses a mouse and keyboard, local saves, English text and synthesized sound effects. It has no music, account service or WebGPU dependency.

Choose **Start campaign** for a guided first crossing. **Sandbox** makes all six crossings available immediately and keeps experiments separate from campaign records. **Level editor** lets you create a valley, schedule traffic, prove a solution and share the challenge.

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

- **Standalone** — Open `dist/Riverbeam.html` directly. The document includes the game, styles, fonts, icon and dependency notices. It needs no server or network connection.
- **Web** — Serve `dist/index.html` alongside `assets/`, `mark.svg` and `THIRD_PARTY_NOTICES.txt`. Relative URLs allow deployment in a subdirectory. A production server only has to serve static files.

The browser stores drafts, named variants, best runs, settings and custom levels under `riverbeam:1` in local storage. Use the same browser profile and address to resume. Browsers can isolate local files, different paths, ports and web origins. Moving the standalone file may change which saves are visible. If storage is blocked or full, new changes stay in the current tab.

## First crossing

1. Select **Start campaign**. Click the glowing bank anchor, then the highlighted points. A level iron stroke creates a road with both sides. The price includes the mirrored parts.
2. Choose **Simulate** and observe the empty bridge. The first crack is marked both in the test and on the intact draft after **Repair**. Use **Replay in slow motion** to see how the joints moved.
3. Follow the rings to brace the deck. Start gravity again, then choose **Start traffic** when ready. Each test uses a fresh copy. The draft and undo history survive damage.
4. After a successful crossing, **Inspect peak** returns to the most heavily loaded member at the exact simulation tick. **Results** brings back the completed run. Continue to the next crossing or improve the cost.

The tutorial can be skipped, resumed or restarted from the menu on *Short Gorge*. Other levels offer a briefing and progressive hints through the light bulb. A valid crossing counts even if some parts break. Savings targets are optional.

## Controls

| Action | Default control |
| --- | --- |
| Extend a chain, keep the same starting joint | Left-click, Shift + left-click |
| End the current action, remove a highlighted joint or beam when idle | Right-click |
| Select, copy, flip, paste, remove selected free joints | Drag a box on empty space, C, X, V, Delete |
| Undo, redo, save a named design | U, O, F9 |
| Select a material, toggle fine grid | 1–6, G |
| Open build planes, mirror, cross braces, thin metal, cycle road mode | F2, M, B, Tab, backtick |
| Narrow or widen the planes, shift both, adjust the rear plane | R / F, Shift + R / F, Ctrl + R / F |
| Restore 10 m width, mark a split joint | Space, J |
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

Under **Settings**, rebind shortcuts, increase grid contrast, reduce motion, adjust volume or choose a lighter graphics mode. Some desktop browsers reserve system shortcuts. The corresponding tools are also on screen. If the graphics context is interrupted, the game suspends the simulation and resumes after WebGL recovers.

### Space, traffic and loads

The drawing grid stands in a vertical plane. One stroke normally creates the mirrored side and the required cross members. For a single member across two depths, turn off **Mirror**, choose the first joint, change depth and set the other end. For adjacent tracks a compatible shared edge is billed once. **Main cable** takes two endpoints and a third click for the curve.

Red solid lines indicate compression, blue dashed lines indicate tension. Hover over a member to read its current and peak utilization. **Peak** includes the empty bridge and every traffic phase. A marked split shows both attachment groups before testing. During closing, the gap in centimetres identifies joints that have yet to lock.

In **Sandbox**, the sliders open build rules or test experiments. Allow more materials or remove the budget limit independently. In the experiment panel, Shift-drag a free joint, trigger an earthquake with K, drive with U and WASD, hold phases with M, operate hydraulics with 8 / 9 or advance with 0. A forced advance is marked as a skipped test. Sandbox runs never unlock campaign levels.

### Level editor

Create a level from a blank valley or a campaign template. Edit rules, sculpt terrain, position anchors, add routes and wagons, order traffic and movement phases, and place scenery. Clicking a waypoint in the traffic controls selects it for placement. A single brush stroke is one undo operation. The editor saves drafts as you work.

**Build & test** checks the current revision. Finish the crossing within its budget and stock limits to enable export. Geometry, loads and rule changes require another successful test. Compatible working drafts can carry forward. Cosmetic edits preserve verification. Exported `.riverbeam.json` files carry the challenge, author, briefing and hints. Solutions, records and profile data stay on the original device. **Import level** creates an independent local copy.

## Verification

```sh
npm test
npm run report
npm run test:balance
npx playwright install chromium
npm run test:all
```

The Chromium installation is only needed if the Playwright browser is missing. The full suite builds the releases, runs the headless tests and budget sweep, then starts its own local server for browser tests. The portable test opens the file with networking disabled. `npm run report` prints the 18 reference crossings with dispatch, arrival, peak and break data.

See [validation and design choices](docs/validation.md) for measured differences from the supplied [specification](spezifikation/README.md). Calibration designs live under `tests/` and are excluded from both game builds.

## Project layout

- `src/core/` contains the six crossings, level format, terrain, construction limits, pricing and edit history.
- `src/physics/` contains the fixed-step simulation, particle networks, contacts, vehicles, moving joints and phase rules.
- `src/view/` contains procedural landscapes and models, WebGL rendering, camera controls and drawing overlays.
- `src/game/` and `src/ui/` contain the tutorial, input, menus, editor, profiles, audio and replay handling.
- `tests/`, `e2e/` and `scripts/` contain browser and solver tests, calibration tools and the portable build.

The game generates its landscapes, bridge components, vehicles, illustrations and audio locally. [Third-party notices](public/THIRD_PARTY_NOTICES.txt) cover Three.js, Lucide, Manrope and Barlow Condensed.
