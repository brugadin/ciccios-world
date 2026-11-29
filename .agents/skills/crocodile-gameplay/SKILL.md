---
name: crocodile-gameplay
description: Use for changes to swimming, reactive animation, wildlife, progression, controls or local saves in Ciccio's Crocodile.
---

# Crocodile gameplay

Run the lagoon commands below from `crocodile/`. For changes to the world menu, also run `python build.py` and `node tests/pages.cjs` from the repository root.

When changing controls, growth or saves, update the affected player instructions in the [root README](../../../README.md) and the [detailed lagoon guide](../../../crocodile/README.md).

1. Trace the input through `src/controls.js`, the fixed-step world in `src/physics.js`, and the behavior in `src/adventure.js`. Keyboard, touch, pointing and gamepad steering feed the same simulation. Use world coordinates for decisions and the camera transform for pointer input.
2. For a turn, impact or bite, inspect `src/swimmer.js` and the animation observers in `tests/rig.cjs`. The physical body owns position and heading. The rig carries the stroke phase, yields on contact and blends back into the swim. Test at multiple headings and include mid-action interruptions.
3. Adjust species and growth via `src/game-data.js`. Run `node tests/mechanics.cjs` for individual interactions, `node tests/loop.cjs` for all four stages and the crown, and `node tests/rig.cjs` when changing a pose.
4. For persistence, open a fixture from `tests/results/earned-save.json` through the normal Continue path. Verify the earned stage, discoveries and settings at the same origin. Keep stable storage keys and handle unavailable storage.
5. Rebuild with `python build.py`. Use the browser scenarios in `tests/input-and-render.cjs` for the affected input, including touch and controller when changing focus, pause or recovery behavior. The [engineering notes](../../../crocodile/ENGINEERING.md) list the available scenarios.
