import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';

const root = process.cwd();
const out = resolve(root, process.argv[2] ?? '.pages');
if (!out.startsWith(root + sep) || out === join(root, 'dist')) {
  throw new Error('Choose a new staging directory in source/, such as .pages');
}
const dist = join(root,'dist');
const mount = new URL(process.env.SITE_URL ?? 'https://swacziarg.github.io/portfolio/').pathname;
if (!mount.endsWith('/')) throw new Error('SITE_URL must end in /');
const assets = mount + 'published/assets/';
const atRoot = new Set(['watercolor-share.png','social.png']);

function pagePath(file) {
  if (file === 'index.html') return ['home','/index.html'];
  if (file === '404.html') return ['404','/404.html'];
  const route = file.replace(/\/index\.html$/,'');
  return [route,'/'+route+'/'];
}

function place(file) {
  if (file.startsWith('exhibits/')) return 'published/assets/'+file;
  if (file.startsWith('fonts/')) return 'published/assets/'+file;
  if (file.startsWith('media/')) {
    const name=file.slice('media/'.length);
    return atRoot.has(name)?name:'published/assets/images/'+name;
  }
  if (file.startsWith('assets/')) return 'published/assets/legacy/'+file.slice('assets/'.length);
  if (file.startsWith('trace/') || ['portfolio.css','about-gallery.css','desk-rattle.css'].includes(file)) return 'published/assets/'+file;
  return file;
}

function relocateHtml(html,file) {
  html=html.replaceAll(mount+'media/',assets+'images/')
           .replaceAll(mount+'portfolio.css',assets+'portfolio.css')
           .replaceAll(mount+'about-gallery.css',assets+'about-gallery.css')
           .replaceAll(mount+'desk-rattle.css',assets+'desk-rattle.css');
  for(const shared of atRoot) html=html.replaceAll(assets+'images/'+shared,mount+shared);
  if(file.startsWith('exhibits/')) html=html.replaceAll(mount+'exhibits/cpu-gpu/style.css',assets+'exhibits/cpu-gpu/style.css').replaceAll(mount+'exhibits/cpu-gpu/view.mjs',assets+'exhibits/cpu-gpu/view.mjs');
  if(file==='lab/index.html') html=html.replaceAll(mount+'assets/',assets+'legacy/');
  if(file==='trace/index.html') {
    html=html.replace(/((?:href|src|data-paper-art|data-pigment-art)=")((?:style\.css|theme\.css|app\.mjs|paper\.webp|pigment\.webp)(?=[?"]))/g,
      (_,key,name)=>key+assets+'trace/'+name);
  }
  return html;
}

await mkdir(out);
async function stage(dir, relative='') {
  for(const entry of await readdir(dir,{withFileTypes:true})) {
    const from=join(dir,entry.name);
    const file=relative+entry.name;
    if(entry.isDirectory()){await stage(from,file+'/');continue;}
    let dest=place(file), body=await readFile(from);
    if(file.endsWith('.html')){
      const [slug,permalink]=pagePath(file);
      dest='published/pages/'+slug+'.html';
      const html=relocateHtml(body.toString('utf8'),file);
      if(/\{\{|\{%/.test(html))throw new Error('Escape Liquid delimiters in '+file);
      body='---\npermalink: '+permalink+'\n---\n'+html;
    }
    const target=join(out,dest);
    await mkdir(dirname(target),{recursive:true});
    await writeFile(target,body,{flag:'wx'});
  }
}
await stage(dist);
console.log('Staged source-independent Pages output in '+out);
