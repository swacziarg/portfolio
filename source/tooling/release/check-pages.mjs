import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const root=resolve(process.argv[2] ?? '.pages');
const website=new URL(process.env.SITE_URL ?? 'https://swacziarg.github.io/portfolio/');
const files=new Map();
const pages=new Map();
async function walk(dir,rel=''){
  for(const item of await readdir(dir,{withFileTypes:true})){
    const absolute=join(dir,item.name), name=rel+item.name;
    if(item.isDirectory()){await walk(absolute,name+'/');continue;}
    files.set(name,absolute);
    if(name.startsWith('published/pages/')&&name.endsWith('.html')){
      const raw=await readFile(absolute,'utf8');
      const match=/^---\r?\npermalink: (\/[^\r\n]+)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
      assert.ok(match, 'Missing permalink: '+name);
      const [,route,html]=match;
      assert.ok(!pages.has(route),'Duplicate permalink: '+route);
      pages.set(route,html);
    }
  }
}
await walk(root);
function verify(url,ref){
  if(url.origin!==website.origin||!url.pathname.startsWith(website.pathname))return;
  const fragment=url.pathname.slice(website.pathname.length);
  const target='/'+fragment;
  const ok=files.has(fragment)||pages.has(target)||pages.has(target.endsWith('/')?target+'index.html':target+'/');
  assert.ok(ok,'Missing '+url.pathname+' referenced by '+ref);
}
for(const [route,html] of pages){
  const publicUrl=new URL(route.slice(1),website);
  assert.match(html,/^<!doctype html>/i);
  for(const [,raw] of html.matchAll(/(?:href|src|data-paper-art|data-pigment-art)="([^"]+)"/g)){
    if(raw.startsWith('#'))continue;
    verify(new URL(raw.replaceAll('&amp;','&'),publicUrl),route);
  }
}
for(const [file,absolute] of files){
  if(!file.endsWith('.css'))continue;
  const css=await readFile(absolute,'utf8');
  for(const match of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)){
    verify(new URL(match[1],new URL(file,website)),file);
  }
}
const required=['/index.html','/404.html','/about/','/contact/','/experience/','/exhibits/cpu-gpu/','/lab/','/projects/','/projects/shotz/','/projects/trace/','/resume/','/trace/','/writing/'];
assert.deepEqual([...pages.keys()].sort(),required.sort());
for(const requiredFile of ['robots.txt','sitemap.xml','simon-wacziarg-resume.pdf','watercolor-share.png']){
  assert.ok(files.has(requiredFile),requiredFile);
}
console.log('Verified '+pages.size+' public routes and their staged assets.');
