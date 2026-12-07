import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const mode = process.argv[2];
if (!['--check','--write'].includes(mode) || process.argv.length !== 3) {
 throw new Error('Use npm run release:check or npm run release.');
}
const source = fileURLToPath(new URL('../../', import.meta.url));
const root = resolve(source, '..');
const env = {
 ...process.env,
 SITE_URL: 'https://swacziarg.github.io/portfolio/',
 SITE_BASE: '/portfolio/',
 SITE_INDEX: 'true',
};

function run(args) {
 const result = spawnSync(process.execPath, args, {cwd:source, env, stdio:'inherit'});
 if (result.error) throw result.error;
 if (result.status !== 0) throw new Error(`Failed: ${args.join(' ')}`);
}

function generated(name) {
 if (name === 'sitemap.xml' || name === 'robots.txt') return true;
 if (/^published\/assets\/exhibits\/cpu-gpu\/(?:style\.css|view\.mjs|board\.mjs|model\.mjs|store\.mjs|campaign\.mjs|lab\.mjs|floor\.mjs|compare\.mjs|factory\.mjs|relational\.mjs)$/.test(name)) return true;
 if (name.startsWith('published/pages/')) return name.endsWith('.html') && name !== 'published/pages/lab.html';
 return /^published\/assets\/(?:[^/]+\.css|trace\/(?:app\.mjs|engine\.mjs|style\.css|theme\.css))$/.test(name);
}

async function walk(dir, prefix = '') {
 const files = [];
 for (const item of await readdir(dir, {withFileTypes:true})) {
  const path = prefix + item.name;
  if (item.isDirectory()) files.push(...await walk(resolve(dir,item.name),path+'/'));
  else if (item.isFile()) files.push(path);
  else throw new Error('Unexpected release entry: '+path);
 }
 return files.sort();
}

if (!process.env.npm_execpath) throw new Error('Run this command through npm.');
run([process.env.npm_execpath,'run','verify']);
const temp = await mkdtemp(resolve(source,'.release-'));
const staged = resolve(temp,'site');
try {
 run(['tooling/release/stage-pages.mjs',relative(source,staged)]);
 run(['tooling/release/check-pages.mjs',relative(source,staged)]);

 const drift = [];
 for (const path of await walk(staged)) {
  const from=resolve(staged,path), to=resolve(root,path);
  const actual=await readFile(to).catch(error=>{
   if (error.code === 'ENOENT') return null;
   throw error;
  });
  const expected=await readFile(from);
  if (actual?.equals(expected)) continue;
  if (!generated(path)) throw new Error('Release would change a source asset: '+path);
  drift.push(path);
 }
 const expected = new Set(await walk(resolve(staged,'published/pages')));
 const stale = (await walk(resolve(root,'published/pages'))).filter(path=>!expected.has(path)&&generated('published/pages/'+path));
 if (stale.length) {
  throw new Error('Obsolete output. Review and remove these generated pages manually:\n'+stale.join('\n'));
 }
 if (mode === '--write') for (const path of drift) {
  const to=resolve(root,path);
  await mkdir(dirname(to),{recursive:true});
  await copyFile(resolve(staged,path),to);
 }
 if (drift.length) {
  console.log(drift.map(path=>(mode==='--write'?'Updated ':'Out of date: ')+path).join('\n'));
  if (mode==='--check') throw new Error('Run npm run release and commit the generated changes.');
 } else console.log('Published output matches the verified build.');
} finally {
 await rm(temp,{recursive:true,force:true});
}
