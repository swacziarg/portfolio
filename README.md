# Simon Wacziarg

[Portfolio](https://swacziarg.github.io/portfolio/) · [Play Trace](https://swacziarg.github.io/portfolio/trace/)

A static React and TypeScript site, published on GitHub Pages.

| To change | Start here |
| --- | --- |
| Site pages and copy | [source/src/portfolio](source/src/portfolio/) |
| Project writeups | [source/content/projects](source/content/projects/) |
| Desk, paper, and gallery interactions | [Desk](source/src/desk/) · [Gallery](source/src/about/) |
| Trace appearance and integration | [source/trace](source/trace/) |
| Build, tests, and release scripts | [source/tooling](source/tooling/) |

## Develop

Use Node.js 22.13 or newer.

```sh
cd source
npm ci
npm run dev
```

## Release

Run `npm run release` from `source/` to test the site and refresh the generated files. Review the diff and commit the source and output together. `npm run release:check` reports drift without writing to published files.

GitHub Pages serves `main` from the root. Files in `published/` and the root public assets keep their existing URLs. See the [maintenance guide](docs/maintenance.md) for what to edit, what not to edit, and how to verify a deployment.
