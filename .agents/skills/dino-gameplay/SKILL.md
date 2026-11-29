---
name: dino-gameplay
description: Maintain painting, building, exploration and save compatibility in Ciccio’s Dino World.
---

Trace an interaction from the pointer handlers in game/game.js through the edit journal in game/world.js. Group a continuous stroke into one undo action. Verify a pinch starting over a dinosaur leaves its paint intact.

Dinosaur cell indices identify painted voxels in saved drafts and album snapshots. Keep the ordering in game/dinosaurs.js stable or migrate existing indices explicitly. Open an old saved creation when changing the schema. Keep album snapshots independent from editable drafts.

Update the four language entries in game/words.js when adding controls. Rebuild with python build.py and run npm test against dist/dino/index.html. Verify the named Dino offline copy matches the studio entry byte for byte. Run node tests/pages.cjs for both travel directions. Test the first tap, bucket fill, undo, heart and album through the visible controls. Close and reopen the browser to verify persistence.
