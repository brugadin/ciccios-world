# Ciccio's Crocodile

Swim through **Sunfall Lagoon** as a baby crocodile. Follow the fish, nudge a floating log and grow into the King of the Lagoon. The golden sunfin remembers your first encounter. Follow its glints to meet it again, earn the crown and explore at your own pace.

## Start playing

Choose **Play** to start or **Continue** to return to a saved adventure. Keyboard, touch and standard-layout controllers all work. The standalone HTML contains the entire lagoon, including its artwork and audio.

Choose **Worlds** on the title or pause screen to return to the illustrated home screen. Tap the T-rex there to visit Dino World. [Choose a world](https://ciccios-world.brugadin.com/) · [Play Ciccio’s Crocodile](https://ciccios-world.brugadin.com/crocodile/)

![The compact Worlds menu in the standalone lagoon download](../docs/worlds-menu.jpg)

### Play from a checkout

Run `python crocodile/play-local.py` from the repository root. It builds both games on first use and opens the lagoon at `http://localhost:8765/crocodile/`. After editing, run `python build.py` from the repository root and refresh. Python 3 and its standard library are sufficient. For offline travel, copy `dist/Ciccios-Crocodile.html` and `dist/Ciccios-Dino-World.html` into the same folder.

**For Ciccio.** Let him steer toward the little fish that matches the picture at the top. A pair of golden ripples marks a nearby snack. The crocodile turns, bites and swallows automatically. The four medallions along the bottom show the path from hatchling to king. If a bigger neighbour nudges him away, he can swim on. Earned growth stays with him.

| Action | Touch and mouse | Keyboard | Xbox on Windows |
| --- | --- | --- | --- |
| Swim | Drag the touch stick or tap/click the water | Arrows or WASD | Left stick; D-pad also works |
| Swim gently | Move the stick partway | Release to coast | Tilt the stick partway |
| Bite | Automatic in reach | Automatic, or X | Automatic, or X |
| Strong stroke | Optional on other inputs | Space or Shift | RT |
| Pause and resume | Round pause button, then Play | Escape | Menu |
| Choose an option | Tap or click | Arrows and Enter, or Tab and Enter | D-pad or left stick, then A |
| Go back | Back arrow | Escape | B |

Pair an Xbox One or Series controller with Windows or connect it over USB. Focus the game and press a controller button. The touch stick hides when controller input takes over. Disconnecting the active controller pauses the game. Press A on the reconnected controller to continue.

Use the same browser and address to continue a saved game. A download, localhost and the public site each have their own storage. Players returning to the same address can use their existing Crocodile World saves. If controller access is restricted for a local file, use the local server or the HTTPS site. A first click or tap may be needed for sound.

## Four ways to grow

| Stage | New food | What changes |
| --- | --- | --- |
| Baby | Minnows, tadpoles, dragonflies | Quick little turns, broad eyes and short snout |
| Young | Striped fish, frogs, shrimp | Longer reach, a stronger tail and more momentum |
| Mighty | Crabs and coral fish | Broader body and enough strength to dislodge the heavy branch |
| Lagoon King | Golden sunfin | Longest jaw and most powerful stroke. Follow the sunfin through its playful leap to earn the crown |

First discoveries award a little extra growth. Pause and open **How to play** to see the illustrated field guide. A check marks a species already discovered. Two amber chevrons by an animal signal that it can push back. A log hit near the end gives it a spin. Try the longer floating log and then revisit the grounded branch as a Mighty crocodile.

## Family settings and saving

Settings include separate music and effects levels, mute, reduced celebration effects, prey hints, controller vibration, optional local spoken clues and four interface languages. The game initially uses the first supported browser language among English, Spanish, Dutch and Polish. A manual selection takes priority. Speech requires an installed local voice for the chosen language.

Growth, discoveries, the sunfin encounter, positions of the swimmer and logs, and settings are saved on this device. Short-term prey positions and decorative ripples are regenerated when reopening. A confirmed **New game** starts over. Private browsing or clearing site data can remove a save. If storage is unavailable, the current visit remains playable. There are no accounts or network calls during play.

## Source and evidence

- `src/` contains the game, renderer, shaders and interface.
- `assets/` contains the prepared artwork. `art/` includes the original editable habitat paintings and the new fauna and UI preparation scripts.
- Open the previous playable log test for a side-by-side comparison. [Driftwood Passage 0.5](baseline/Driftwood-Passage-0.5.html)
- Read about rendering, physical animation, the new wildlife and the next improvements. [Engineering notes](ENGINEERING.md)
- Find the contributor workflow and project-specific guides for gameplay, testing and deployment. [AGENTS.md](AGENTS.md)
- Inspect the actual hardware timings, gameplay tests and captured frames. [Test results](tests/RESULTS.md) · [Screenshots](tests/results/screenshots/)

To revise painted assets, install Pillow and NumPy, run `python art/prepare.py`, then `python art/game_art.py` and rebuild. The preserved Living Canvas 0.5 log test and the original benchmark records are included for comparison.
