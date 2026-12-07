import { copyFile, cp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

const base=process.env.SITE_BASE||(process.env.SITE_URL?new URL(process.env.SITE_URL).pathname:'/');
if(!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base))throw new Error('Invalid site mount');
const dist='dist',repo='..',published=join(repo,'published');
await rm(dist,{recursive:true,force:true});
await mkdir(join(dist,'media'),{recursive:true});
await Promise.all([
 cp('public',dist,{recursive:true}),
 cp(join(published,'assets/fonts'),join(dist,'fonts'),{recursive:true}),
 cp(join(published,'assets/images'),join(dist,'media'),{recursive:true,force:true}),
 ...['favicon.svg','simon-wacziarg-resume.pdf','watercolor-icon-32.png','watercolor-touch-icon.png'].map(file=>copyFile(join(repo,file),join(dist,file))),
 ...['watercolor-share.png','social.png'].map(file=>copyFile(join(repo,file),join(dist,'media',file))),
]);
