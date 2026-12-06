import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';

const out = resolve(process.argv[2] ?? '.pages');
const root = resolve('.');
const dist = join(root, 'dist');
if ([root, dirname(root), dist].includes(out) || !out.startsWith(root + '/')) {
  throw new Error('Choose a fresh staging directory inside source/, such as .pages');
}
await mkdir(out); // Refuse to overwrite existing files.
const base = process.env.SITE_URL ?? 'https://swacziarg.github.io/portfolio/';
const mount = new URL(base).pathname;
async function stage(dir, relative = '') {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const from = join(dir, entry.name);
    const path = join(relative, entry.name);
    if (entry.isDirectory()) {
      await stage(from, path);
      continue;
    }
    const flatAsset = /^(assets|fonts|media)\//.test(path);
    const to = join(out, flatAsset ? entry.name : path);
    const isHtml = extname(path) === '.html';
    const isTraceTheme = path === join('trace', 'theme.css');
    let body = await readFile(from, isHtml || isTraceTheme || path === 'portfolio.css' ? 'utf8' : undefined);
    if (isHtml) {
      // Keep the existing public asset URLs when publishing build output.
      body = body.replaceAll(mount + 'media/', mount);
      if (path === 'lab/index.html') body = body.replaceAll(mount + 'assets/', mount);
    } else if (path === 'portfolio.css') {
      body = body.replaceAll('./fonts/', './');
    } else if (isTraceTheme) {
      body = body.replaceAll('../fonts/', '../');
    }
    await mkdir(dirname(to), { recursive: true });
    await writeFile(to, body, { flag: 'wx' });
  }
}
await stage(dist);
console.log('Staged GitHub Pages files in ' + out);
