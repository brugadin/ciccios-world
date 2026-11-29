# Ciccio's Crocodile · Release test results

The hardware benchmarks, original screenshots in `results/screenshots/` and original JSON records in `results/` describe the game under its previous title, **Crocodile World 0.1**, tested on 29 November 2026. That offline HTML had SHA-256 `9b6ef055c5b45419f028b4f712e7d2528cc9a7732b49cf8a4c30bafe393d1a10`. Its build was byte-reproducible. A separate clean artwork build regenerated all 22 shipped atlas, painting, icon and layout files from the supplied masters and preparation scripts.

## Ciccio's Crocodile title release

The rebuilt offline HTML has SHA-256 `a6b2ff2b18246edba29a1d07975ec5af1b9f7e1e7d4531a50b09b0b5ac1de27f`. Chrome ran the following scenarios from the built file. The portrait test used touch emulation. The [README title image](../docs/title.jpg) is a frame from the desktop run.

| Scenario | Checks passed | What was exercised |
| --- | ---: | --- |
| [Desktop](releases/ciccio-title/desktop.json) | 14 | WebGL 2 startup, first catch, physical log push, pause, language persistence and Continue at 1440 × 810 |
| [Portrait](releases/ciccio-title/portrait.json) | 9 | Polish startup at 393 × 873, touch steering and rotation |
| [Canvas fallback](releases/ciccio-title/fallback.json) | 5 | Startup and play with WebGL 2 unavailable |
| [Family menus](releases/ciccio-title/family.json) | 7 | All four branded title screens and browser tabs, the original earned King save, settings and sound |

All four scenarios completed without browser console errors or external game requests. The fixed-step physics, animated rig, mechanics, full growth loop and adaptive frame-policy checks also passed. Sustained frame timings below belong to the original build.

## Physical Dell measurements

Dell Inspiron 7506 2-in-1, Intel Core i7-1165G7, Intel Iris Xe, Windows 11 25H2 build 26200. Chrome 158 used ANGLE Direct3D 11 on the physical Intel GPU. The scenarios used hardware-accelerated headless Chrome, a 1280 × 720 viewport and a scripted standard-layout gamepad. The three-minute entry is the opening window of the ten-minute run. The King stress test ran in a separate browser process. Chrome's offline network setting was active and the document was opened from disk.

| Workload | Wall seconds | Mean FPS | Mean interval, ms | P95, ms | P99, ms | Median GPU query, ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Living Canvas 0.5 log test | 180.0 | 59.96 | 16.68 | 16.90 | 17.00 | 5.09 |
| Game, fresh adventure | 180.0 | 59.95 | 16.68 | 16.90 | 17.00 | 5.26 |
| Game, mature swimmer and coronation | 60.4 | 59.93 | 16.69 | 16.90 | 17.00 | 4.89 |
| Game, extended adventure and free swim | 600.9 | 59.95 | 16.68 | 16.80 | 17.00 | 5.35 |

The opening three minutes started at Baby, applied periodic boosts, reached Young and caught 56 animals. It registered 7 original-log contacts and 24 heavy-branch contacts. The captured profile was Balanced at 1280 × 720. The independent high-load run started as King with a full habitat roster and used Soft light at 1062 × 598, Balanced at 1280 × 720. The longer run earned the crown after about 6:29 of simulation and continued into free swimming.

Normal-play samples submitted 34–35 draws and 79,458–80,844 triangles. This includes repeated geometry in shadow and color passes. Allocated texture memory was approximately 30.13 MiB, compared with 26.46 MiB in the previous release. This estimate excludes renderbuffers and driver bookkeeping. GPU time came from hardware timer queries. Frame intervals came from independent timestamps around animation callbacks that issued actual GL draws.

### Extended play and memory

The ten-minute run used the real clock throughout. From the first complete minute to the last complete minute, throughput measured 59.93 and 59.95 FPS. Corresponding P95 intervals measured 16.80 and 16.90 ms. It ended at 214 meals. Peak observed counts were 21 active animals, 17 water marks and 6 gameplay effects.

Periodic collected JavaScript heap samples after warm-up ranged from 3.27 to 3.99 MiB. The final explicit garbage collection reported 3.32 MiB, with 4.72 MiB of backing storage. The collection timings and one-minute frame summaries are in results/soak.json. Driver memory, physical phone temperature and hours-long behavior remain unmeasured.

## Playing an entire adventure

A fresh, offline browser profile drove the game through navigator.getGamepads. The driver read swimmer, prey and obstacle positions and supplied stick axes and menu buttons. In the accelerated regression run, the first observed bite finished around 0.89 simulation seconds. It reached Young, Mighty and King, dismissed the coronation with A, returned to free swimming, and reopened the completed save. That run accelerated animation timestamps fivefold and provides functional evidence only. The separate ten-minute run exercised progression on the real clock.

| Deterministic input script | First catch | Young | Mighty | King form | Crown |
| --- | ---: | ---: | ---: | ---: | ---: |
| Continuous pursuit | 0.40 s | 0:42 | 3:30 | 5:13 | 5:23 |
| Partial stick with regular rests | 0.40 s | 1:11 | 3:51 | 6:22 | 6:29 |

Times after the first catch use minutes and seconds from the start. The intermittent pursuit script supplied movement for 3:37. Both scripts can observe animal positions across the lagoon. A third script explored with an eight-way stick, took breaks and only noticed food within 1.45 m of the snout. Across three seeds it reached Young in 1:39–2:16 and earned the crown in 9:32–10:40. The brief's targets were roughly 1–2 and 10–15 minutes. An earlier growth curve yielded 4:07–5:42 exploratory runs, so the final thresholds became 55, 185 and 430 XP. A supervised playtest with a child is still needed to measure first-time pacing and see which interactions are discovered independently.

## Animation, prey and physical behavior

- Keyboard steering turned the actual WebGL crocodile 430.3° in one direction. The swim phase advanced continuously and the maximum difference between the observed GPU body/jaw/paddle transforms and the interpolated CPU pose was 3e-08.
- In a controlled test, a floating log interrupted an early bite. The crocodile braced, recovered and completed the hunt. The rig retained its swim phase throughout. A second test displaced the lodged branch 0.00 m under Baby and 1.03 m under Mighty.
- The deterministic route caught all nine species and observed schooling, fleeing, hiding, resting and territorial defense. A defensive nudge moved health from full to 0.78. Health returned to full and earned XP was preserved. Ninety seconds of inactivity left the swimmer healthy.
- The adaptive director increased help during fruitless movement and introduced an easier reachable visitor. The original log-route regression cleared the gate with strokes from either side. Solver results repeated at 30, 60 and 120 Hz display cadences.
- A pre-release ten-minute run exposed a large swimmer wedged between the far gate rock and the back bank. Directional tests reproduced the pinch. The playable boundary now includes enough of the painted water beyond the rock for an adult to turn. In twelve final fixed-step cases a single left or down stick direction moved the swimmer at least 5.17 m from that recess within six seconds. The earlier failure and the release measurements are both included.

## Input, rendering and compatibility

| Area | Executed checks |
| --- | --- |
| Keyboard and mouse | Arrows and WASD, first bite, log displacement, click-to-swim, pause, blur, resume, reload, restart confirmation and F2 diagnostics |
| Standard Xbox layout | A start/confirm, analog throttle and drift suppression, D-pad and stick input, X bite, RT boost, Menu pause/resume, B back, disconnect, reconnect, and device switching. Measured half/full throttle was 0.39/1.00. The simulated actuator accepted 2 effects before its removal exercised the optional path |
| Emulated touch | Native browser-dispatched touch down/move/up on the stick, tap-to-swim, rotation, pause and resume at 393 × 873 and 873 × 393. The portrait camera tracks the swimmer across the lagoon |
| Family options | All four localized menus and the illustrated nine-species field guide, persisted settings, and a signal measurement from the Web Audio synthesis path. The audio check used browser output samples. Playback quality on physical speakers and individual installed voices remain untested |
| WebGL and fallback | Shader linkage, injected program-link rejection, real GPU context loss and restore, forced software rendering, active controls and retained progression, live profile lowering and the complete game at lower finish |
| Stored progression | Fresh, continued, completed, cancelled reset, confirmed reset, invalid version, malformed save and denied browser storage |
| Network and errors | Zero external HTTP(S) requests and zero JavaScript or browser-console errors in the release Chrome test scenarios |
| Edge runtime | Microsoft Edge WebView2 158.0.4370.45 opened the release file on Iris Xe, linked 10 programs and rendered 213 frames in its startup smoke test |
| Optional local server | The extracted launcher bound the loopback address and selected its browser URL. Its actual HTTP handler returned status 200 and the exact release bytes through an in-process request. Windows sandbox restrictions blocked a separate TCP client connection. The main browser tests opened the standalone HTML directly |

The accelerated browser run traversed all four quality profiles. The synthetic frame-policy case separately verified stable 30 FPS render pacing under persistent misses, recovery to Balanced with a cooldown, and no downgrade on a one-second transient. The controlled stage screenshots use normal engine poses from the isolated lab. The title, hunt, touch, stage arrivals, celebration, field guide and free-swimming captures come from the running game.

## Visual comparison and iterations

The screenshot with the original art brief puts a large, side-facing crocodile and a jumping fish together at the center. Sunfall Lagoon keeps its turquoise shallows, high waterfall, warm rocks, foreground hibiscus, portrait and illustrated prey objective. A freely steered hatchling occupies less of the composition. End-on views shorten the snout, and the free-moving school does not always group around the hero. The original's white rim and carefully placed water strokes read more strongly in a single frame.

The 0.2 chase capture has a larger silhouette and more controlled spacing. The 0.5 comparison already contains the articulated animal, physical driftwood and partly occluding rocks. This game retains those shapes and introduces a second log, moving prey and a localized foreground fade. In early play, the crown fish could end up across the gate from a mature swimmer, and foreground plants could cover the head. The final encounter returns to reachable water, the hibiscus softens around the swimmer, and the portrait crop shows more of the playable scene. See results/screenshots/milestones.jpg for the three running releases.

## Remaining validation

The physical Oppo Find X3 Pro, Dell touch digitizer, real Xbox One/Series pad over USB or Bluetooth, strength of actual rumble and speakers still need hands-on checks. Edge WebView2 received a startup check. Sustained timing is from Chrome. Next steps and rendering trade-offs are in ENGINEERING.md.
