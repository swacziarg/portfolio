# Maintaining the portfolio

## What lives where

- Write page copy and metadata in `source/src/portfolio/`, case studies in `source/content/projects/`, and shared styles in `source/public/`. The paper turn, desk interactions, and About gallery live under `source/src/`.
- Build scripts, the local preview server, release scripts, and regression tests are grouped under `source/tooling/`.
- Edit the portfolio-specific Trace theme in `source/trace/theme.css`. Gameplay lives in the [standalone Trace repository](https://github.com/swacziarg/trace-grid-memory). The exact upstream commit and file hashes are in `source/trace/release.json`. For an offline build, set `TRACE_SOURCE_DIR` to an exact checkout of that commit.
- The CPU vs. GPU exhibit has static markup in `source/src/exhibits/`. In `source/public/exhibits/cpu-gpu/`, `model.mjs` produces deterministic races, `board.mjs` renders each board independently, and `view.mjs` handles controls and playback. Each experiment can run directly or in order. Keep the timings illustrative, not benchmark claims. Run `npm run preview:cpu-gpu` from `source/` for a self-contained `dist/cpu-gpu-preview.html` you can open without a server.
- `published/pages/` contains rendered pages with Jekyll permalinks. Do not hand-edit them. `published/assets/` contains both generated styles/Trace files and the canonical media and fonts. The build copies the media and fonts; they are not duplicated under `source/`.
- The PDF, icons, and sharing images at the root are canonical assets. Keep their filenames stable so existing links work. The old lab remains at `/lab/`; its HTML and JavaScript are a [frozen snapshot](https://github.com/swacziarg/portfolio/tree/8ccce85b7ca232b8616401ddc19979c79a1ae4f0/source/src/lab), not part of the portfolio app.

## Verify and release

From `source/`:

1. `npm ci` installs the locked dependencies.
2. `npm run dev` starts a local preview. `npm run verify` runs lint, TypeScript, the build, and route/content tests without touching published files.
3. `npm run release` builds with the production URL, validates the staged links and routes, and copies only generated files back into the checked-in Pages tree. It does not push, delete pages, or overwrite media.
4. Run `git diff` and review both source and generated output. Commit them together. `npm run release:check` fails if the committed output disagrees with the build.
5. After Pages deploys, verify the public URL and the pages changed. For desk changes, test a tap, a held burst, and a full rebuild on mouse and touch. Roll back a bad release with a revert commit so its source and HTML roll back together.

Keep GitHub Pages set to `main`, root. The Jekyll front matter provides the existing URLs. Do not add a second copy of the site at the root or edit the generated HTML in GitHub.

## Desk animation

The desk sketch, click targets, and watercolor overlays are in `source/src/desk/effects.tsx` and `source/src/portfolio/pages.tsx`. The explode/rebuild state machine is in `source/src/desk/rattle.js`; the footer drop and visibility rules are in `source/public/desk-rattle.css`.

The blast starts a five-second rebuild deadline. Another blast replaces that deadline. Reassembly starts from the most recently drawn shard poses, and returns the artwork to its original placement. Once the artwork is back, the Shotz, Trace, and About labels drop in, then the three footer links drop together. If a hold is still active, completion consumes that hold and fires another blast instead. Reduced motion skips the animated movement.
