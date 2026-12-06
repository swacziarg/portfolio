# Simon Wacziarg

[Live portfolio](https://swacziarg.github.io/portfolio/) · [Source code](source/)

A static personal site built with React, TypeScript, and Vite. The portfolio is rendered to HTML at build time; the browser does not need React to read it.

## Local development

Use Node.js 22.13 or later. From the repository root:

```sh
cd source
npm ci
npm run dev
```

Vite prints the preview URL. Local builds are non-indexable by default.

## Where to make changes

- [Pages and layout](source/src/site/pages.tsx)
- [Résumé and project links](source/src/site/data.ts)
- [Project writeups](source/content/projects/)
- [Styles](source/public/portfolio.css)
- [Art, photos, and downloadable résumé](source/public/)
- [Paper transitions and desk animations](source/scripts/)

## Publishing

GitHub Pages publishes `main` from the repository root. The files outside `source/` are its generated output. Edit the source first, then run these commands from `source/`:

```sh
export SITE_URL=https://swacziarg.github.io/portfolio/
export SITE_INDEX=true
npm run lint && npm run typecheck && npm run build && npm test
node scripts/stage-pages.mjs
```

The last command writes to a fresh `.pages/` staging directory. Review the diff, then copy the generated files into the repository root. For later builds, use a new directory name or remove the old staging directory first. Commit the reviewed source and generated changes together; leave `_config.yml` in place.

Trace lives in its [own repository](https://github.com/swacziarg/trace-grid-memory). The legacy `/lab/` URL still works but is not part of the main site navigation.

## Trace

[The portfolio edition](https://swacziarg.github.io/portfolio/trace/) uses the same game files as [standalone Trace](https://swacziarg.github.io/trace-grid-memory/), with a paper theme and a link back to the desk. The game is maintained in the standalone [Trace repository](https://github.com/swacziarg/trace-grid-memory), not in this repository.

To update the portfolio edition after a Trace release, update the commit and four SHA-256 checksums in [the release pin](source/trace/release.json), then rebuild and stage the portfolio as above. The build verifies the pinned files before using them. If working offline, set `TRACE_SOURCE_DIR` to a checkout of that exact Trace commit.
