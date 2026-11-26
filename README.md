# Ciccio’s Dino World 🦖

A little island for painting dinosaurs, building castles and exploring at your own pace. The first tap plays Ciccio’s Spanish welcome.

## Play on Windows

Download **Ciccios-Dino-World.html** using GitHub’s **Download raw file** button. Double-click the downloaded file and open it in Chrome. The whole game, including its sounds, fits inside that file and works offline.

| Mode | Try this |
| --- | --- |
| 🎨 Pintar | Choose a colour and drag over the dinosaur. The brush paints individual blocks. The bucket fills a body part. Drag the sky to turn the dinosaur, or pinch to zoom. |
| ❤️ ¡Dale vida! | Tap the heart to send your painted friend onto the island. Find it again in **Álbum**. |
| 🧱 Construir | Tap to place blocks, plant a palm or build a shelter. Tap the curved arrow to undo. |
| 🦖 Explorar | Tap the ground to walk. Choose the hand, fruit or saddle, then tap a dinosaur. Look for eggs near the cave. |

Creations save automatically in the browser. Reopen the same file from the same folder and browser profile. Clearing browser data can erase the island.

The gear opens language, music, volume and graphics settings. Spanish, English, Dutch and Polish are included. Eco is the default. **Ver rendimiento** displays frame times. Resetting the island requires answering a parent challenge.

## Working on the game

Edit the modules in `game/`, run `python build.py`, then open the rebuilt HTML. Python is only needed to rebuild. For browser checks, install Node.js and Chrome, run `npm install`, then `npm test`. Run `npm run benchmark` for the hardware performance checks. Agent handoff instructions are in `AGENTS.md`.
