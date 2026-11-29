---
name: crocodile-release
description: Use for Ciccio's Crocodile changes involving the painted lagoon, rendering performance, browser smoke tests or GitHub Pages releases.
---

# Rendering and release

Run the lagoon-only checks below from `crocodile/`. Run the combined build and Pages checks from the repository root.

If public routes or offline downloads change, check the play and download links in the [root README](../../../README.md) against the built output.

1. Keep the character, waterline, log contacts and wake aligned in the fixed camera. Test the portrait crop as well as landscape. Repaint from `art/` and regenerate affected prepared assets when art changes. The full build order is in the [README](../../../crocodile/README.md).
2. Run `python build.py` and `node tests/adaptation.cjs`. For browser tests use Playwright with Chromium. Set `LIVING_CANVAS_PLAYWRIGHT` or `LIVING_CANVAS_BROWSER` if using a non-default installation. For example, run `node tests/input-and-render.cjs dist/index.html output desktop` and repeat with `portrait` or `fallback`.
3. For a title or translation change, run `node tests/family.cjs dist/index.html output tests/results/earned-save.json`. Verify the canonical name in the title screen and browser tab, the language-specific subtitle, and the restored save. Capture screenshots from the renderer.
4. Record the tested HTML digest and the actual device, browser and viewport. Distinguish an emulated viewport or controller from a physical device. Compare timings at matched resolution and quality. Only report GPU time from valid timing queries.
5. At the repository root, run `python build.py` and `node tests/pages.cjs`. Pages deploys the chooser and both games from `dist/`. The root opens the chooser, `/crocodile/` opens the lagoon and `/dino/` opens Dino World. Check the return to the chooser from both games and the compact panel in the named downloads. Check the deployment's digest verification for all five public routes. Distribute the two named HTML files together for offline travel.

When setting up a new GitHub repository, select **GitHub Actions** under **Settings → Pages → Build and deployment → Source**, then push `main` or run the publishing workflow. The build job exposes the SHA-256 digest used by the post-deployment check.
