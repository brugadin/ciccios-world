# Working on Ciccio's Crocodile

Ciccio's Crocodile is the game's public name in every language. Sunfall Lagoon is the setting. The interface translates the lagoon name. Change the shared `GAME_TITLE` in `build.py` when changing the brand, then check the menu, browser tab and local launcher.

## Work from source

The [root crocodile section](../README.md#ciccios-crocodile-) introduces Sunfall Lagoon alongside Dino World. Keep its player-facing details aligned with the [full lagoon guide](README.md) when controls, growth, offline play or saves change.

- Edit `src/`, `assets/` and `art/`. Run `python build.py` to generate a portable `dist/index.html`. Keep the build independent of a network connection.
- Launch via `python play-local.py`, or open the built file directly for an offline check. `#lab` reveals read-only diagnostics.
- Use the [gameplay guide](../.agents/skills/crocodile-gameplay/SKILL.md) for swimming, interaction, input and persistence. Use the [release guide](../.agents/skills/crocodile-release/SKILL.md) for artwork, frame costs, browser verification and GitHub Pages. Build and test both destinations from the parent directory after changing the shared menu.
- Preserve the playable log test in `baseline/`. Its digest is recorded in [ENGINEERING.md](ENGINEERING.md). Date new measurements and identify the device, browser and input actually used. The original benchmark records are in [tests/RESULTS.md](tests/RESULTS.md).
- Existing players use the `crocodile-world.adventure.v1` and `crocodile-world.options.v1` storage keys. Include a migration and a real old-save test if their format ever changes.

## Before publishing

Build from a clean checkout. Run the mechanics, rig and frame-adaptation checks and exercise the affected route in a browser. Start a new adventure and resume an existing one when changing the interface or persistence. Publish from `main`; the Pages workflow builds and deploys the standalone HTML. Check its deployment result and the live page before reporting a release.
