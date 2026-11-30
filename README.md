# Ciccio’s Worlds

Open [Ciccio’s Worlds](https://ciccios-world.brugadin.com/) and pick a picture. The T-rex opens **Ciccio’s Dino World** for painting, building and racing. The smiling crocodile opens **Ciccio’s Crocodile** for a swim in Sunfall Lagoon. Tap or click a card, use the arrow keys and Enter, or choose with an Xbox controller’s D-pad and A.

Choose **Worlds** beside the Dino studio’s wordmark or on the lagoon’s title or pause screen to return home. Both games keep their own progress in the same browser.

| World | Play online | Download for offline play |
| --- | --- | --- |
| Ciccio’s Crocodile | [Sunfall Lagoon](https://ciccios-world.brugadin.com/crocodile/) | [Ciccios-Crocodile.html](https://ciccios-world.brugadin.com/Ciccios-Crocodile.html) |
| Ciccio’s Dino World | [Dino studio](https://ciccios-world.brugadin.com/dino/) | [Ciccios-Dino-World.html](https://ciccios-world.brugadin.com/Ciccios-Dino-World.html) |

To switch worlds offline, download both HTML files into the same folder and keep their filenames. The previous named Dino download still opens the studio. The [lagoon guide](crocodile/README.md) covers swimming, growth, controller support and saves.

## How the worlds work

GitHub Pages serves three self-contained pages. The home screen loads its two picture cards first. Choosing a card opens a new page and starts that game’s simulation and renderer on the player’s device.

```mermaid
flowchart TD
    H["World chooser /"] <-->|Choose or return| D["Dino World /dino/"]
    H <-->|Choose or return| C["Sunfall Lagoon /crocodile/"]
    D --> DL["Painting, building, exploration and racing"]
    C --> CL["Swimming, wildlife and growth"]
    DL --> DR["WebGL 2 voxel renderer"]
    CL --> CR["WebGL 2 or Canvas 2D renderer"]
    DL <-->|Save and restore| S["Browser localStorage"]
    CL <-->|Save and restore| S
```

| Inside each game | Dino World | Sunfall Lagoon |
| --- | --- | --- |
| Input | Touch, mouse and keyboard control the active tool. A tap can paint a dinosaur, place a block or send a friend walking. | Touch, mouse, keyboard and standard gamepads feed the same swimming controls. |
| Game rules | Building and racing share course data. Moving a flag changes the route the racers follow. | Swimming and collisions advance in fixed steps at 120 ticks per simulated second. Catching prey earns growth and unlocks discoveries. |
| Rendering | WebGL 2 draws the voxel landscape in nearby chunks and batches repeated shapes. Adaptive resolution adjusts the drawing cost. | WebGL 2 combines painted scenery, animated water and a posed crocodile. A Canvas 2D fallback can display the same adventure if WebGL initialization fails. |

**Where progress lives.** Each game restores its own JSON data from the browser’s local storage. Dino uses `ciccio.dino.world.v1` for painted friends, construction, courses and settings. The lagoon keeps catches, growth and discoveries in `crocodile-world.adventure.v1`, with preferences in `crocodile-world.options.v1`. Switching worlds preserves both saves. Another device or browser profile has its own progress.

**From source to play.** On a push to `main`, GitHub Actions runs the Python build, tests the games and world switching, publishes the HTML to Pages and verifies the deployed files. During play, the browser handles input, simulation, drawing, audio and saves. [Shared chooser](shared/) · [Dino engine and gameplay](game/) · [Lagoon engine and gameplay](crocodile/src/) · [Build](build.py) · [Deployment workflow](.github/workflows/pages.yml)

## Ciccio’s Dino World 🦖

Paint a dinosaur or a little winged dragon, tap the heart and go exploring together. Ciccio’s original tropical island is home. Footbridges and a hot-air balloon lead to more islands in every direction. Tap to hear the dinosaur greet Ciccio in the game’s language.

### Play in your browser

Ciccio’s Dino World runs in a web browser with JavaScript and WebGL 2 enabled. It supports mouse and touch controls. The game was tested in Chrome on a Windows 11 Dell Inspiron with Intel Iris Xe graphics. Other devices with a compatible browser should also work.

For offline play, right-click the offline HTML link and choose **Save link as**. Open the saved file in your browser. To keep an existing offline world, replace the old file in its original folder using the same filename and browser profile. The hosted game keeps a separate browser save.

| Mode | Try this |
| --- | --- |
| 🎨 Pintar | Choose a colour and drag over the dinosaur. The brush paints individual blocks. The bucket fills a body part. Drag the sky to turn the dinosaur, or pinch to zoom. Tap the heart to bring it to life. |
| 🧱 Construir | Choose **Pradera** for a level building spot beside the circuit. Tap to place blocks, plant a palm or build a shelter. |
| 🦖 Explorar | Tap the ground to walk. Choose the hand, fruit or saddle, then tap a dinosaur. Tap the duck marked **Patitos** to visit the lagoon. **Mapa** shows the lakes, falls, pinwheels and racecourse. Look for eggs near the cave. |
| 🏁 Carrera | Choose a racer at the starting grid and tap **¡A correr!**. |

### Race together 🏁

Tap the **Carrera** tab beside **Explorar**. The **Óvalo de las palmas** is a 412-block loop on a level grass meadow. Two long straights and broad bends make it easy to follow. The T-rex runs, the dragon glides, and the five other dinosaurs drive karts. Every racer wears the colours Ciccio painted. The racers follow the road automatically. Ciccio’s racer is a little faster. When Ciccio crosses the finish line, the flag says **¡Ganaste, Ciccio!** His friends follow him home. Use the big arrows to change lanes. Bring the T-rex alongside a friend to see him turn his head, open his mouth and make a playful air-chomp. Tap **Otra vuelta** for another lap.

- **Remove a piece.** Tap the trash can marked **Quitar pieza**, then tap a flag, the starting arch or one square of road. You can also tap the matching arch or numbered flag below the track. Removing a flag reroutes the road. Removing the arch keeps the flags for later. The curved arrows undo and redo your changes.
- **Clear the entire circuit.** Open **Editar pista** and tap **Borrar pista**. The ground stays clear when you reopen the game. Tap **Recuperar óvalo** whenever you want the original oval back.
- **Make your own.** Choose **Nueva pista** in Carrera. In Construir, **Pista aquí** starts a course where you are, or opens the one beside you. Tap the ground for an arch, then tap at least two different spots for flags. The road joins the flags in order and loops back to the arch. Drag the ground to pan and pinch or use the mouse wheel to zoom. Tap **¡A correr!** to try your course. Find your saved circuits under **Mi pista**.

### Explore past the beach 🎈

The home island spans 640 by 588 blocks. The oval and its building meadow are flat. Beyond them, grass terraces lead into flowering groves and tree ferns.

**Explorar → Patitos** takes Ciccio to a little wooden dock. Look for the green-headed duck with two yellow ducklings. Tap the water to hear a plop and watch rings spread. Reeds, floating lilies and willows grow along the banks. In **Construir**, the first block placed on a lake sits at the waterline, so Ciccio can extend the dock or build a bridge.

![Ciccio and a dinosaur watching the ducklings from the dock](docs/duckling-lagoon.jpg)

Open **Mapa** to see the river in blue. On a fresh home island it runs from **Lago de la nube**, down **Cascada de jade**, through **Laguna de los patitos** and out to sea. Tap a lake pin to land on its dock. The pinwheel visits **Los molinillos**, and the checkered flag visits the starting arch. Clearing the starter course leaves a meadow marker there.

Walk or ride across the wooden piers, or tap **Otra isla** for a balloon trip. On the outer islands the arrows take you west, north or south, and **Otra isla** takes you east. Look for a rainbow arch, a stone dinosaur, giant mushrooms or sunflowers. Switch to **Construir** wherever you land. **Mi taller** takes you back to your most recent build. The house button always returns to painting on the home island.

Creations save automatically in this browser. To update an existing copy, replace the old HTML in the same folder, keep its filename, and reopen it in the same browser profile. Existing paintings, friends, custom courses and builds carry over, including those on older outer islands. The water upgrade preserves the ground under earlier builds and tracks. If someone already built in the proposed lake basin, the game looks for another place for the waterways. The game recreates distant terrain from its coordinates and stores your edits locally. The amount you can save depends on the browser’s available storage. Clearing browser data can erase your creations.

On a first visit, the game starts with **Beautiful** graphics. It checks your browser’s language preferences in order and picks the first match for Spanish, English, Dutch or Polish. If none match, it welcomes Ciccio in Spanish. The play guide above uses the Spanish button names.

The gear opens language, music, volume and graphics settings. The game remembers those choices with your world. You can select **Balanced** or **Eco** there, and every preset automatically adjusts rendering resolution when play slows down. **Ver rendimiento** displays frame times. Resetting the island requires answering a parent challenge.

<details>
<summary>Performance on the Dell</summary>

These measurements used the offline game in headless Chrome 158 on a Dell Inspiron 7506 2-in-1 with a Core i7-1165G7 and Intel Iris Xe graphics. Eco held a 1280 × 720 internal canvas for every activity in the table.

| Activity | Duration | Average FPS | 95th-percentile frame interval |
| --- | ---: | ---: | ---: |
| Painting by dragging | 13.0 s | 59.94 | 18.1 ms |
| Building and undoing | 10.5 s | 60.03 | 17.7 ms |
| Exploring with dinosaurs | 11.7 s | 60.02 | 17.7 ms |
| Complete starter lap | 59.8 s | 60.02 | 17.3 ms |
| Jade Falls | 5.1 s | 60.02 | 17.0 ms |
| Pinwheel Grove | 5.1 s | 60.02 | 17.0 ms |
| Cloud Lake dock | 5.1 s | 60.03 | 17.0 ms |
| Duckling Lagoon dock | 5.1 s | 60.02 | 17.2 ms |
| Balloon trips across three islands | 27.1 s | 60.02 | 17.3 ms |
| Roaming on foot | 59.3 s | 59.99 | 17.8 ms |

During the race the renderer used 13–27 draw calls and 9,713–22,091 triangles per frame. The longest frame took 31.9 ms on the oval and 28.3 ms during a balloon trip. An artificial slowdown reduced the canvas from 1280 × 720 to 1126 × 634. It recovered to 1216 × 684 on the next upward step. During a minute on foot, 99.92% of frames took under 34 ms. The slowest took 48.5 ms.

After 294 mode changes the renderer held the same 9 textures, 253 buffers and 254 vertex arrays as after warmup. Live GPU resource counts also stayed stable across 56 racer swaps and repeated track removal and restoration.

Browser checks used simulated touch, including a 390 × 844 portrait viewport. They exercised lake travel, splashing, construction above high water, reopening older hillside builds, painting, the track editor, the T-rex’s chomp and the order at the finish. The frame measurements above are from Chrome.

</details>

## Ciccio’s Crocodile 🐊

Swim through **Sunfall Lagoon** as a baby crocodile. Chase minnows, nudge floating logs and grow big enough to move a grounded branch. Follow the golden sunfin’s glints and its playful leap to earn the lagoon crown.

### Play in your browser

Choose **Play** to start or **Continue** to return to your saved adventure. Swim by tapping or clicking the water, dragging the touch stick, using the arrow keys or WASD, or moving the left stick on a standard-layout controller. The crocodile bites automatically when food is in reach. Press Space, Shift or the right trigger for a strong stroke.

For offline play, save **Ciccios-Crocodile.html** from the table above and open it in your browser. The file includes the lagoon’s artwork and audio. Reopen it at the same location in the same browser profile to continue your offline save. The hosted game keeps its own save.

### Grow and explore 🌿

Follow the food picture at the top of the screen. Golden ripples mark a nearby snack, and the four medallions along the bottom show how far you’ve grown. Pause and open **How to play** to see the animals you’ve discovered.

| Stage | Try this |
| --- | --- |
| Baby | Chase minnows, tadpoles and dragonflies. |
| Young | Use your longer reach to catch striped fish, frogs and shrimp. |
| Mighty | Look for crabs and coral fish, then try shifting the grounded branch. |
| Lagoon King | Follow the golden sunfin through its leap to earn the crown, then keep exploring. |

Growth, discoveries and settings save automatically in your browser. Settings include music and effects volume, prey hints, reduced celebration effects, controller vibration and optional spoken clues. The game starts in the first supported language in your browser preferences. Choose English, Spanish, Dutch or Polish in Settings.

## Working on the games

Edit Dino World in `game/`, the lagoon in `crocodile/` and their common menu in `shared/`. From the repository root, run `python build.py` and open `dist/index.html`. Pull requests test the two games and travel between them. Successful pushes to `main` publish the site to GitHub Pages.

[Build, test and deploy](docs/deployment.md) · [Agent handoff](AGENTS.md)
