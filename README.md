# Simon Wacziarg

[Portfolio](https://swacziarg.github.io/portfolio/) · [Trace](https://swacziarg.github.io/portfolio/trace/)

A static personal site built with TypeScript and React.

| Folder | What goes here |
| --- | --- |
| [`source/`](source/) | The project you edit: pages, case studies, artwork, and build scripts. |
| [`published/pages/`](published/pages/) | Generated pages. The legacy lab is a frozen snapshot. |
| [`published/assets/`](published/assets/) | Artwork, fonts, and deployed styles and game assets. Original media is stored here once. |

The résumé, icons, and social images at the root keep their existing public URLs. Trace’s standalone game code lives in [its own repo](https://github.com/swacziarg/trace-grid-memory).

## Develop

Use Node.js 22.13 or later.

```sh
cd source
npm ci
npm run dev
```

## Publish

Build from `source/`:

```sh
export SITE_URL=https://swacziarg.github.io/portfolio/
export SITE_INDEX=true
npm run lint && npm run typecheck && npm run build && npm test
node scripts/stage-pages.mjs .pages
node scripts/check-pages.mjs .pages
```

Review the staged output, then update `published/` and the staged root files together. The build reads the artwork and fonts directly from the checked-in asset folders. The old lab source is preserved in [Git history](https://github.com/swacziarg/portfolio/tree/8ccce85b7ca232b8616401ddc19979c79a1ae4f0/source/src/lab); its compiled snapshot still serves `/lab/`. GitHub Pages publishes from `main` at the root. The only job of the Jekyll front matter is to keep the clean public page URLs.

The [Trace theme](source/trace/) is local; the [release pin](source/trace/release.json) records exactly which game files it uses. Set `TRACE_SOURCE_DIR` to an exact checkout of that commit for offline builds.
