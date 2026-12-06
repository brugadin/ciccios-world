# Ciccio’s Worlds

Paint a T-rex and take it racing. Or slip into Sunfall Lagoon as a baby crocodile and chase your first minnow. In the Flower Garden, Ciccio and his cousin Ada fly through a tropical valley as a bee and a butterfly.

**[Play Ciccio’s Worlds](https://ciccios-world.brugadin.com/)**

| Ciccio’s Dino World | Ciccio’s Crocodile | Ciccio & Ada’s Flower Garden |
| --- | --- | --- |
| ![A dinosaur on a wooden dock beside the ducklings in Dino World](docs/duckling-lagoon.jpg) | ![A baby crocodile on the sandy shore with crabs, a tortoise and a capybara above the floating logs](crocodile/docs/sunfall-shore.jpg) | ![Two players land their bee and butterfly on the giant flower above the waterfall](flowers/docs/shared-landing.webp) |
| Paint a dinosaur, tap the heart to bring it to life, then explore the islands together. Build a track and race in the colours you painted. | Chase minnows through the lagoon or follow the beach east past crabs, birds and capybaras. Roll coconuts across the rippled sand and steer around the boulders. Grow Mighty to push heavy wood on land and in the water, then follow the golden sunfin to earn a crown. | Fly between tropical flowers as a bee and a butterfly. Wake the giant bloom together, then follow a shape trail to find a secret orchid. |
| [Play Dino World](https://ciccios-world.brugadin.com/dino/) · [Dino play guide](docs/dino-world.md) | [Play Ciccio’s Crocodile](https://ciccios-world.brugadin.com/crocodile/) · [Lagoon play guide](crocodile/README.md) | [Play Flower Garden](https://ciccios-world.brugadin.com/flowers/) |

## Playing and switching worlds

Pick a picture on the home screen. Tap or click, use the arrow keys and Enter, or choose with an Xbox controller's D-pad and A. In Dino World, use touch, mouse or keyboard to paint, build, explore and race. In the lagoon, the same controls steer on land and in water. A double arrow marks wood you can push, a padlock marks the branch you can move once you grow Mighty, and a raised hand marks fixed rocks.

In the garden, press **A** on each Xbox controller to join on one screen. Steer with the left stick and press **Y** to swap insects. A solo player can also use the arrow keys or tap the garden to fly. A helper takes the other insect. Wake three flowers around the waterfall and land together on the giant bloom. Press **X** to follow the optional shape trail and find the hidden orchid. Each discovery lengthens the next trail, up to five shapes.

Fly right from the waterfall to wake two water lilies in the pond, then two orchids beneath the stone arch. On touchscreens, tap a side arrow to fly to the next place. The camera follows both children and splits into two views when they explore apart.

**Level 1 · Waterfall** is the original flying adventure. Choose **Level 2 · Ada’s flower beds** for a garden-care challenge. Three beds grow hibiscus, orchid and bird of paradise. Clear the litter, plant a seed, water it and move the shading leaf. Watch each bed while tending the others. Two gusts during each plant’s growth bring litter back, and larger plants need fresh water or more light. Growth pauses until the bed is healthy. Each flower keeps the growth it has earned. Bring all three into bloom to reveal the celebration garden.

Tap a tool and then a bed, or fly beside a bed and use **X** to choose a tool and **A** to apply it (**Space** on keyboard). Xbox players choose tools independently. **RB** or **2** switches levels. The nursery saves separately and waits while you are away.

The garden speaks English, Spanish, Dutch and Polish, including the shape sequences. It starts in a supported browser language and remembers changes made with the language menu. Tap the speaker beside the instructions, press **LB** on an Xbox controller or **H** on a keyboard to hear the current hint again. If a browser needs a tap to enable audio, tap that speaker once. The recordings work in the offline download.

Choose **Worlds** to return home. Each game remembers progress in the browser profile where you played. Dino World and the lagoon support English, Spanish, Dutch and Polish.

**Offline play.** Save the games you want in the same folder and keep their filenames. Open one in your browser and use **Worlds** to switch between the downloaded games. Offline progress is separate from progress on the website. [Download Dino World](https://ciccios-world.brugadin.com/Ciccios-Dino-World.html) · [Download Ciccio’s Crocodile](https://ciccios-world.brugadin.com/Ciccios-Crocodile.html) · [Download Flower Garden](https://ciccios-world.brugadin.com/Ciccio-and-Ada-Flower-Garden.html)

## How the worlds work

GitHub Pages serves four self-contained pages. The home screen loads three picture cards. Selecting a card loads that game’s code and artwork. From then on, the player’s device handles input, game rules, graphics, audio and saves.

![The home screen opens each game. Each game updates its own simulation, draws the result with its renderer and reads and writes its own browser saves.](docs/architecture.png)

| Inside the browser | Dino World | Ciccio’s Crocodile | Flower Garden |
| --- | --- | --- | --- |
| Input and rules | The active tool gives a tap its meaning. In Paint it colours a block. In the track editor it can place a flag. Build and Race read the same course, so moving a flag changes the next lap. | Steering feeds a simulation that advances 120 times per simulated second. The shoreline changes traction and blends swimming into walking. The same size rule controls the heavy branch and its on-screen sign. | Two independent insects share one garden. A helper flies alongside a solo player. |
| Rendering | WebGL 2 draws nearby terrain in chunks and batches repeated shapes. The renderer can lower its resolution when frames take longer to draw. | WebGL 2 combines painted scenery, animated water and an articulated crocodile. A Canvas 2D renderer can draw the adventure if WebGL initialization fails. | Canvas 2D draws the visible part of a painted panorama for each camera. The waterfall and lily pond reuse the lagoon’s animated foam strokes, rings and spray. |
| Storage | A versioned JSON save holds painted friends, buildings, courses and settings. | Separate JSON saves hold adventure progress and preferences, so adjusting the sound leaves discoveries intact. | The garden saves its discoveries under its own key. |

The three games use `localStorage` under the same site address. Dino World owns `ciccio.dino.world.v1`. The lagoon owns `crocodile-world.adventure.v1` and `crocodile-world.options.v1`. The garden owns `ciccio.flower.garden.v1` and separate sound and language preferences. Reopening a world restores its own data. Clearing the site’s browser data removes those saves.

## Build and run locally

From the repository root, run these commands with Python 3.

```sh
python build.py
python -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000/) to try the chooser and all three games. The [shared menu](shared/), [Dino game](game/), [lagoon game](crocodile/) and [flower garden](flowers/) live in separate source directories.

On a push to `main`, GitHub Actions builds the site, tests the games and plays through world switching in Chrome. It then deploys the tested files and checks the public copies against the build. [Build and deployment guide](docs/deployment.md) · [Workflow](.github/workflows/pages.yml)
