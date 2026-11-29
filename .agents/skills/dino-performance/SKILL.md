---
name: dino-performance
description: Profile the voxel renderer and verify Iris Xe performance and resource lifetime.
---

Inspect game/engine.js for instanced faces, culling, palette uploads and disposal. Inspect game/game.js for Eco budgets, resolution hysteresis and tab visibility. Add repeated geometry to existing batches. Release actor palettes and obsolete chunk buffers when replacing them.

Rebuild with python build.py. Benchmark dist/dino/index.html with Chrome installed using npm install followed by npm run benchmark. Use measurements from the target laptop for hardware claims. Hosted Actions validates gameplay separately. Read work/performance.json for the actual GPU, internal dimensions, average FPS, 95th-percentile frame times and resource counts after repeated mode changes.

Target 60 FPS at 1280 × 720 on Iris Xe, with a 30 FPS gameplay floor. Check painting, building and roaming separately. Distinguish the artificial slowdown used to test adaptive resolution from ordinary gameplay. Report the measured hardware and whether touch was simulated.
