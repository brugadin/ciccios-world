# Ciccio's Crocodile · Engineering and art notes

**Sunfall Lagoon** is the first playable adventure. The game originally shipped under the working title *Crocodile World 0.1*. The public title comes from `GAME_TITLE` in `build.py`. The document, menu and local launcher use it. The lagoon subtitle follows the player's interface language.

## From a log test to a game

The game uses the Living Canvas 0.5 water-plane solver, sculpt, lagoon paintings, shadow passes and frame director. The camera keeps the same viewing angle and scale as it follows the crocodile along the eastern shore. The renderer projects wildlife and push signs from world coordinates. Pointer input applies the inverse mapping, including the narrower crop in portrait, so a tapped patch of sand stays the destination as the view moves. The heavier branch is a second physical body. The original pushable log still fits between the two gate rocks.

The preserved 0.5 HTML in `baseline/` has SHA-256 `f13d543c48ec64546be280a0cea8206bfca0097d726591a0201093aad1631812`.

The sandy bank to the right of the waterfall uses one shoreline profile in `game-data.js`. The painting, physics, tap destinations and shore wildlife use that profile. As the crocodile crosses the waterline, the rig blends its paddle stroke into a walk driven by distance travelled. WebGL and Canvas use the same feet, wildlife poses and cached beach artwork. Object signs project the collision bodies into the camera view and use the same growth threshold as the heavy branch.

The eastern beach uses the same sand-drift locations for painted ridges and walking resistance. Coconuts, a fallen palm trunk and fixed boulders use the existing capsule solver. Shore wildlife steers clear of their footprints. Both renderers share a small sheet of coconut poses indexed by rolling distance. The v1 save stores each movable beach object's position under a stable ID. Earlier saves start those objects at their authored positions.

A long playthrough found that an almost-grown swimmer could wedge behind the far gate rock. The art showed clear water beyond the old rectangular limit. Extending the playable bank by 0.70 m at the back and 0.25 m on the right gave the full-sized capsule room to turn. Reversing or steering toward the front now clears that recess under ordinary swimming forces. The deterministic regression starts at three previously awkward approaches with two adult body sizes.

## Where the gameplay lives

| Component | Source | Responsibility |
| --- | --- | --- |
| Lagoon and staging | `game-data.js`, `scene.js`, `beach.js` | World bounds, camera projection, painted coast, habitat locations and evolution curves |
| Unified input | `controls.js` | Keyboard, pointer, joystick and standard Gamepad API events produce water-plane axes and action pulses |
| Physics | `physics.js` | Two log capsules, the swimmer capsule, fixed rock and ledge contacts, water drag, torque and current |
| Animal AI and food chain | `adventure.js` | Wildlife locomotion, species eligibility, aiming, capture, interruption, growth, final encounter and assistance |
| Animation | `swimmer.js`, `body-shape.js`, `sculpt.js`, `volume.js` | Continuous body orientation, tail lag, steering anticipation, paddle phases, growth shapes and jaw articulation |
| Painted render | `skin-paint.js`, `shaders.js`, `renderer.js`, `gl-support.js` | Pigment in rest coordinates, bounded highlights, depth testing, shadow projection, water and GPU queries |
| Surface effects | `foam.js`, `swimmer-water.js`, `game-water.js`, `play-props.js` | Wake history, marks at the ends of logs, catch glints, contextual prey rings and celebration particles |
| Lifecycle | `app.js`, `performance.js`, `fallback.js` | Display interpolation, quality, GPU recovery, read-only diagnostics and the software renderer |
| Presentation and persistence | `interface.js`, `shell.html`, `strings.js`, `audio.js`, `save.js` | Illustrated goals and family menus, four languages, original synthesized score and cues, local save validation |

## A bite that can be interrupted

The solver runs at 120 Hz. Each fixed tick resolves physical motion, advances intentions and observes contacts for the visible rig. The head anticipates a turn and also tracks a nearby eligible animal. The tail follows recent body orientation. Separate paddle poses blend toward a load on the side of contact. A hard impact early in a bite releases the animal and retains the hunting intention. The head and forepaddles settle from their actual pose. The stroke clock keeps moving.

Lower-jaw vertices, the tongue and the lower teeth share a hinge. The upper teeth stay with the nose. A capture draws prey toward the snout, closes the jaw, then briefly swells the throat. Reward is paid once after capture. Non-eligible territorial animals can shove the player and trigger a brief dazed pose. Health recovers, and accumulated growth is retained.

A continuous age parameter changes snout length, neck width, trunk width, relative tail length, tooth profile and scutes. Baby has a relatively broad head. Later animals carry more mass and have a more deliberate stroke and wider reach. Size changes ease into the physical footprint and render pose. The fixed-step physics remains planar. Paddles, tongue and the tail tip have visual deformation and share the body's contact footprint.

The world pose and the surface material provide separate extension points. A future dive could add depth and buoyancy to the body and feed the resulting pose into the existing sculpt. A wet-to-dry transition could drive the painted highlight and saturation from time since immersion. Walking would also require ground contact for the feet, a ground-supported body solver and a new locomotion layer. The current game exercises surface swimming.

## Living water, animals and artwork

The WebGL 2 passes draw the painted floor and projected shadows, submerged wildlife and reflections, refracting colors and caustics, the bank and waterfall, persistent wakes and hand-shaped foam, depth-tested rocks, logs and swimmer, surface animals, then foreground vegetation. A soft local opening in foreground leaves preserves visibility of a swimmer among the near-bank plants. Height, shading and paint are calculated on the opaque character mesh at every angle.

The original plates are in `art/`. `prepare.py` makes the bed, bank, foliage, wildlife cels, relief geometry and water lookup. `game_art.py` adds separately authored tadpole and shrimp cels, trims the frog off its pad, repaints the juvenile and golden fish and derives the portrait and food icons. The expanded wildlife atlas batches the active prey. The log bark remains procedural. A synthesized original pentatonic tune, short reed-like tones and marimba-like catch cues keep the download self-contained.

The composition keeps the original waterfall, turquoise basin and hibiscus. The fixed 0.2 chase arranged every animal for one side view. In the game, prey can school, scatter or gather briefly behind the same rock. The camera also sees the crocodile end-on, and the nearest foliage opens as it passes. The HUD uses a painted character portrait and a parchment prey card, with four medallions in place of the old test objective. The lower-quality water has fewer marks and simpler reflections. The software renderer keeps the sculpt and jaw deformation; directional lighting and water are simplified there.

## Wildlife, assistance and local saves

Wildlife steering runs at 30 Hz with a bounded roster. Species have different movement, avoidance, nutrition and unlock rank. School fish share a swimming trajectory while keeping individual offsets. Tadpoles and shrimp sink into cover, frogs rest and hop, insects dart, and crabs guard their resting areas. A caught animal returns at its home after a delay. A single extra visitor can rise beside a struggling swimmer. The placement considers both rocks and logs, and the visible rise precedes capture.

Assistance responds to movement time since a catch and recent successful catches. It changes gradually and stays bounded. Stronger assistance slows evasive prey, enlarges the bite range and reduces the reach and frequency of defensive shoves. The golden sunfin has a two-approach encounter. It scatters gold flecks, leaps over the first approach and can be caught on the second. When a chase takes longer, it swims toward reachable water near the player. Idle time never consumes progress.

A versioned local save records XP, discoveries, final encounter state and physical positions. The game writes on meaningful events, while playing, at pause and when the page hides. Read failures, denied storage and invalid fields fall back to a fresh in-memory session. Settings are independent. The test-only lab runs in memory and preserves the family's save. Starting a new normal game requires explicit confirmation.

## Frame budget and device behavior

GPU instancing and texture atlases keep the wildlife in a handful of submissions. The swimmer uses an indexed mesh for both the visible body and its underwater shadow. The texture estimate includes allocated mip levels; it excludes driver bookkeeping and framebuffer allocations. GPU time appears only when valid timer-query results exist.

The frame director starts at Balanced, approximately 1280 × 720. Sustained misses lower resolution and water finish. At the lowest profile it paces rendering at 30 FPS. Probes and cooldowns prevent rapid oscillation. Fixed physics, controls, animal eligibility and save data continue independently. On actual context loss both rendering paths share the live game and rig. The software path depth-rasterizes the swimmer in a small offscreen buffer and composites it with the painted lagoon.

Standard-mapped controllers use radial dead zones and the full analog magnitude. Movement clears on pause, loss of focus and active-controller disconnection. Menu navigation polls while the simulation is paused. Optional vibration and locally installed voices are feature-detected. Browser controller exposure and audio activation depend on the host browser. [MDN Gamepad API guide](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API)

## Developer inspection and reproduction

Press **F2** during play to toggle the read-only diagnostics. Open `dist/index.html#lab` for an isolated test session. In its developer console, use `livingCanvas.lab.stage(2)` to inspect Mighty, `livingCanvas.lab.quality(3)` to select Steady 30, or `livingCanvas.lab.strike()` for a pose impulse. The adaptive director continues to respond after its cooldown. On any build, `getMetrics()`, `getPhysics()`, `getAnimation()` and `getGame()` on `livingCanvas` expose copies of the relevant observations.

Run `node tests/loop.cjs`, `node tests/pacing.cjs`, `node tests/discovery.cjs` and `node tests/mechanics.cjs` for deterministic gameplay cases. The discovery script only notices prey close to the snout and otherwise swims toward lagoon landmarks with an eight-way stick. The retained 0.5 physics, route, rig and adaptation regressions also run from `tests/`. Browser checks require Playwright with a local Chrome installation. Set `LIVING_CANVAS_PLAYWRIGHT` to the package path and optionally `LIVING_CANVAS_BROWSER` to a browser executable.

```sh
node tests/input-and-render.cjs dist/index.html output desktop
node tests/input-and-render.cjs dist/index.html output controller
node tests/shore-browser.cjs dist/index.html output
node tests/adventure-browser.cjs dist/index.html output adventure 420
node tests/adventure-browser.cjs dist/index.html output performance 180
node tests/adventure-browser.cjs dist/index.html output peak 60
node tests/adventure-browser.cjs dist/index.html output soak 600
node tests/loop.cjs output/loop.json output/earned-save.json
node tests/family.cjs dist/index.html output output/earned-save.json
```

Other functional scenarios are `motion`, `touch`, `portrait`, `fallback`, `shaderfail`, `restore`, `stages` and `storage`. The accelerated complete adventure and the wall-clock benchmarks use separate browser runs. The benchmark records frame intervals from actual WebGL submissions. The ten-minute soak collects live JavaScript heap samples after garbage collection and continues playing after the crown. The family test reopens a save earned by the fixed-step simulation, checks the field guide and samples the output of a real Web Audio menu cue.

## Next milestone

1. Watch a first-time player find a snack, recover from a defensive nudge and follow the sunfin. Measure where they hesitate and tune the picture cues and prey spacing from that observation.
2. Measure 15–20 minutes on the physical Oppo, including a warm restart and portrait rotation. Test real USB and Bluetooth controllers on the Dell with one re-pairing, rumble and audio activation.
3. Give each evolution more individually painted profile markings and a distinct eye or brow expression. Refine secondary animals' left/right transitions, starting with the frog's leap and the sunfin turn.
4. If playtesting calls for more physical expression, add a snout contact sensor and one secondary tail constraint. The demonstrated body-footprint contacts and layered recovery provide a measurable baseline for that change.
