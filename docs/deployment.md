# Building and publishing

Run these commands from the repository root. Python 3 assembles the entire game, including its sounds, from the files in `game/`.

```sh
python build.py
python -m http.server 8000 --directory dist
```

Open <http://localhost:8000/>. Both `dist/index.html` and `dist/Ciccios-Dino-World.html` contain the same bytes. The named copy can be opened directly from disk. Git ignores `dist/`.

## Tests

With Node.js 22 and Chrome installed, run `npm install` after cloning. Build the game, then run `node tests/pages.cjs` for the hosted entry and offline copy, or `npm test` for the full gameplay suite. The hosted check also covers browser language matching, the Beautiful preset and saved preferences. Run `npm run benchmark` on the target hardware to measure frame times at 1280 × 720. The benchmark uses Eco for comparison with earlier results. Set the `DINO_PRESET` environment variable to `beautiful` or `balanced` to measure either preset at the same resolution.

## GitHub Pages

In repository **Settings → Pages → Build and deployment**, select **GitHub Actions** as the publishing source. The workflow builds on pull requests and pushes to `main`. It checks the terrain and saved worlds, compares the two HTML files and exercises an actual browser session under the project URL prefix.

On `main`, the deploy job publishes the tested `dist/` artifact to the `github-pages` environment. To retry after enabling Pages, open **Actions → Build and publish game → Run workflow** and select `main`. The successful deployment summary links to the live site. To roll back, revert the source change on `main` and let the workflow publish that revision.

[Play the hosted game](https://brugadin.github.io/ciccios-world/) · [Workflow runs](https://github.com/brugadin/ciccios-world/actions/workflows/pages.yml)
