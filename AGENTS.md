# Working on Ciccio’s Worlds

Build all three games with `python build.py` from the repository root. The front door serves the illustrated world chooser. `/crocodile/` opens Sunfall Lagoon, `/dino/` opens the original studio and `/flowers/` opens Ciccio & Ada’s Flower Garden. Source lives in `game/` for Dino World and `crocodile/` for the lagoon. Flower Garden lives in `flowers/`. See the [deployment guide](docs/deployment.md).

The Dino studio is the visual reference for menus. The chooser in `shared/` shares its colours and icons with all three games. It embeds the three WebP covers and loads a game only after selection. Worlds returns to the chooser online and in the complete offline build. The named offline downloads also work from the same directory using the compact Worlds dialog. Preserve the separate save keys and the canonical subpaths. Run `node tests/pages.cjs` after navigation changes to check saved progress, touch, keyboard, simulated gamepad, browser history and offline links.

The [root README](README.md) is the player guide for all three worlds. When a change affects controls, progression, offline play or saves, update the affected world’s section. The [lagoon guide](crocodile/README.md) carries the detailed controller mappings and family settings.

- For painting, construction, interaction or saves, read [.agents/skills/dino-gameplay/SKILL.md](.agents/skills/dino-gameplay/SKILL.md).
- For rendering, animation, memory or hardware testing, read [.agents/skills/dino-performance/SKILL.md](.agents/skills/dino-performance/SKILL.md).
- For the lagoon, use its [project notes](crocodile/AGENTS.md), [gameplay guide](.agents/skills/crocodile-gameplay/SKILL.md) and [release guide](.agents/skills/crocodile-release/SKILL.md).

Keep icon-led controls and local-only saves. Fresh games start in Beautiful and use the first supported browser language, with Spanish as the fallback. Restore valid saved language and graphics choices independently. Use a disposable browser profile when testing resets. Runtime dependencies must travel inside the HTML.

## Racing and travel

Paint, Build, Explore and Race are peer tabs. Race opens at the grid. Build and Race edit the same terrain and share the world undo stack. The starter oval is an ordinary saved course under `courses.starter`. Removing the arch leaves its flags, road cuts are sparse tile coordinates, and removing a whole course deletes its entry. Only a fresh game, migration from the older landscape or an explicit restore should supply the default oval.

`game/race.js` samples a closed path by distance. The first team slot belongs to Ciccio across all species and kart swaps. Celebrate when that slot crosses the line and let the two slower friends finish. The Rex checks nearby racer positions before opening its jaw and turning its head. The running mesh assigns motion to the original cells and adds two mouth surfaces and a tongue. Keep the paint indices stable. Generate and cache road geometry per nearby 64-block chunk intersecting the course bounds.

In `game/archipelago.js`, island centres are spaced 768 blocks apart. A three-by-three neighbourhood of 64-block chunks carries full terrain and props. The wide editor adds a coarse ground ring. `game/highlands.js` supplies the terraces, planting clearances and both landmark sites. The map and travel controls share these coordinates. The renderer animates pinwheels, water streaks and butterflies in the existing world batches. Pinwheel picking transforms the ray back around the same hub used for drawing.

Keep the original harbour, paint IDs, species order and `ciccio.dino.world.v1` save key stable. A v1 landscape preserves its edited small islands. A v2 landscape retains its exact course list, including a deleted starter. Upgrading to `landVersion: 3` records 16-block patches around previous constructions, painted scenery and custom courses so new hills grow around their foundations. Subsequent loads keep those same patches. Preserve the spatial index updates on edit, undo and redo.

`npm test` checks the road and lawn clearances, landmark travel, painting a moving blade, both directions of the proximity chomp and the actual crossing order at the finish. It also exercises the painting and building controls, edited tracks and older saves. `npm run benchmark` measures the full lap, the waterfalls, pinwheels and both lakes, three island crossings, adaptive resolution and repeated mode and racer swaps. Browser checks use disposable profiles.

## Lakes and rivers

`game/waterways.js` lays out a connected pair of lakes, a stepped spillway and an estuary on each island. It rasterizes only nearby 64-block chunks at two-block intervals and retains up to 64 rasters. `game/archipelago.js` merges those cells into the terrain. Map colours, water surfaces, walking and docks all read the same raster. Keep lake surfaces opaque and put glints, foam, ducks and shoreline plants in the existing instanced batches.

For movement, `heightAt` returns a traversable height on the docks and a negative value in open water. Building and course rendering use `waterSurface` for bridges above raised lakes. Water colour animation runs per vertex. Tapping water reuses the particle pool for rings and drops.

Landscape version 4 keeps the v3 terrain reservations intact. A separate `waterPatches` list protects existing work when the waterways are first introduced. Preserve that list across later reloads so building or painting in a new lake never moves it. The terrain test traces a downhill path all the way from the upper lake to the sea and reopens a house made on the v3 hills. The touch test visits both lakes and builds above the upper waterline. The benchmark measures both lakeshores.
