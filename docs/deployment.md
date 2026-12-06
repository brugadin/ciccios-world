# Building and publishing

Run these commands from the repository root. Python 3 embeds each game, its artwork and sounds, and the shared world menu into a separate portable HTML document.

```sh
python build.py
python -m http.server 8000 --directory dist
```

Open <http://localhost:8000/> to choose a world. The chooser has its own portable HTML, which embeds the cover art and uses relative links that work on a custom domain and under a GitHub project prefix. The lagoon lives at `/crocodile/`, the studio at `/dino/` and the flower garden at `/flowers/`. Open `dist/index.html` directly to use the chooser offline with the complete build. The named downloads also work in a folder of their own and include a compact world switcher. Git ignores `dist/`.

## Tests

With Node.js 22 and Chrome installed, run `npm install` after cloning. Build the game, then run `node tests/pages.cjs` for the hosted entry and offline copy, or `npm test` for the full gameplay suite. The hosted check also covers browser language matching, the Beautiful preset and saved preferences. Run `npm run benchmark` on the target hardware to measure frame times at 1280 × 720. The benchmark uses Eco for comparison with earlier results. Set the `DINO_PRESET` environment variable to `beautiful` or `balanced` to measure either preset at the same resolution.

## GitHub Pages

In repository **Settings → Pages → Build and deployment**, select **GitHub Actions** as the publishing source. The workflow builds on pull requests and pushes to `main`. It checks the games and named downloads in the build. Chrome exercises navigation under the project URL prefix. A crocodile's first catch and a saved dinosaur survive a round trip.

On `main`, the deploy job publishes the tested `dist/` artifact to the `github-pages` environment. It fetches the chooser, lagoon, studio and their two named downloads and checks their SHA-256 digests against the build. To retry after enabling Pages, open **Actions → Build and publish game → Run workflow** and select `main`. To roll back, revert the source change on `main` and let the workflow publish that revision.

[Play the lagoon](https://ciccios-world.brugadin.com/crocodile/) · [Open the Dino studio](https://ciccios-world.brugadin.com/dino/) · [Visit Flower Garden](https://ciccios-world.brugadin.com/flowers/) · [Workflow runs](https://github.com/brugadin/ciccios-world/actions/workflows/pages.yml)
