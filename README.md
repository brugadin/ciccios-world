# Ciccio’s Worlds

Paint a T-rex and take it racing. Or slip into Sunfall Lagoon as a baby crocodile and chase your first minnow. Fly through a waterfall garden with Ciccio and Ada, then grow a bouquet together.

**[Play Ciccio’s Worlds](https://ciccios-world.brugadin.com/)**

| Ciccio’s Dino World | Ciccio’s Crocodile |
| --- | --- |
| ![A dinosaur on a wooden dock beside the ducklings in Dino World](docs/duckling-lagoon.jpg) | ![A baby crocodile on the sandy shore with crabs, a tortoise and a capybara above the floating logs](crocodile/docs/sunfall-shore.jpg) |
| Paint a dinosaur, tap the heart to bring it to life, then explore the islands together. Build a track and race in the colours you painted. | Chase minnows through the lagoon or follow the beach east past crabs, birds and capybaras. Roll coconuts across the rippled sand and steer around the boulders. Grow Mighty to push heavy wood on land and in the water, then follow the golden sunfin to earn a crown. |
| [Play Dino World](https://ciccios-world.brugadin.com/dino/) · [Dino play guide](docs/dino-world.md) | [Play Ciccio’s Crocodile](https://ciccios-world.brugadin.com/crocodile/) · [Lagoon play guide](crocodile/README.md) |

## Ciccio & Ada’s Flower Garden

Play as the bee or butterfly. The garden opens directly in Level 1, Ada’s flower beds. Tend three beds on the terrace. Clear litter, plant a seed, water it and give it sunlight. Every gust drops one more piece of litter on **each** bed, even if it is already dirty or in bloom. Each cleanup removes one piece. Finish with three flowering, tidy beds. Switch to Level 2, Waterfall, to wake sleepy flowers and follow the petal trail to a hidden orchid.

On a phone, tap a tool and then a flower bed. Swipe across the terrace or tap the arrows to visit the next bed in portrait. Turn the phone sideways for a wider view. Open Options to change levels, language or player roles. Keyboard and controller play are also supported. A second controller lets a friend join. [Play Flower Garden](https://ciccios-world.brugadin.com/flowers/)

## Playing and switching worlds

Pick a picture on the home screen. Tap or click, use the arrow keys and Enter, or choose with an Xbox controller's D-pad and A. In Dino World, use touch, mouse or keyboard to paint, build, explore and race. In the lagoon, the same controls steer on land and in water. A double arrow marks wood you can push, a padlock marks the branch you can move once you grow Mighty, and a raised hand marks fixed rocks.

Choose **Worlds** in the Dino toolbar, in the Flower Garden header, or in the lagoon’s title or pause menu to return home. Each game remembers your progress in the browser profile where you played. All three games support English, Spanish, Dutch and Polish.

**Offline play.** Save the games you want in the same folder and keep their filenames. Open one in your browser and use **Worlds** to switch. Offline progress is separate from progress on the website. [Download Dino World](https://ciccios-world.brugadin.com/Ciccios-Dino-World.html) · [Download Ciccio’s Crocodile](https://ciccios-world.brugadin.com/Ciccios-Crocodile.html) · [Download Flower Garden](https://ciccios-world.brugadin.com/Ciccio-and-Ada-Flower-Garden.html)

## How the worlds work

GitHub Pages serves four self-contained pages. The home screen loads three illustrated cards. Selecting a card loads that game’s code and artwork. From then on, the player’s device handles input, game rules, graphics, audio and saves.

![The home screen opens either game. Each game updates its own simulation, draws the result with its renderer and reads and writes its own browser saves.](docs/architecture.png)

| Inside the browser | Dino World | Ciccio’s Crocodile |
| --- | --- | --- |
| Input and rules | The active tool gives a tap its meaning. In Paint it colours a block. In the track editor it can place a flag. Build and Race read the same course, so moving a flag changes the next lap. | Steering feeds a simulation that advances 120 times per simulated second. The shoreline changes traction and blends swimming into walking. The same size rule controls the heavy branch and its on-screen sign. |
| Rendering | WebGL 2 draws nearby terrain in chunks and batches repeated shapes. The renderer can lower its resolution when frames take longer to draw. | WebGL 2 combines painted scenery, animated water and an articulated crocodile. A Canvas 2D renderer can draw the adventure if WebGL initialization fails. |
| Storage | A versioned JSON save holds painted friends, buildings, courses and settings. | Separate JSON saves hold adventure progress and preferences, so adjusting the sound leaves discoveries intact. |

All three games use `localStorage` under the same site address. Dino World owns `ciccio.dino.world.v1`. The lagoon owns `crocodile-world.adventure.v1` and `crocodile-world.options.v1`. Flower Garden stores meadow progress under `ciccio.flower.garden.v1` and the three nursery beds under `ciccio.flower.nursery.v1`. Reopening a world restores its own data. Clearing the site’s browser data removes those saves.

## Build and run locally

From the repository root, run these commands with Python 3.

```sh
python build.py
python -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000/) to try the chooser and all three games. The [shared menu](shared/), [Dino game](game/), [lagoon game](crocodile/) and [Flower Garden](flowers/) live in separate source directories.

On a push to `main`, GitHub Actions builds the site, tests the games and plays through world switching in Chrome. It then deploys the tested files and checks the public copies against the build. [Build and deployment guide](docs/deployment.md) · [Workflow](.github/workflows/pages.yml)
