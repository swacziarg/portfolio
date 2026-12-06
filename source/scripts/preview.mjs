import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const root=resolve('dist');
const host='127.0.0.1',port=Number(process.env.PORT ?? 4173);
const mount=process.env.SITE_BASE||(process.env.SITE_URL?new URL(process.env.SITE_URL).pathname:'/');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.pdf':'application/pdf','.xml':'application/xml','.txt':'text/plain'};
createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://'+host);
  if(url.pathname==='/'&&mount!=='/'){
   res.writeHead(302,{Location:mount});res.end();return;
  }
  if(!url.pathname.startsWith(mount))throw Error('Outside preview');
  const rel=decodeURIComponent(url.pathname.slice(mount.length));
  let file=resolve(root,rel);
  if(file!==root&&!file.startsWith(root+sep))throw Error('Outside preview');
  if((await stat(file)).isDirectory())file=join(file,'index.html');
  const body=await readFile(file);
  res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'});res.end(body);
 }catch{
  res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});res.end(await readFile(join(root,'404.html')).catch(()=>Buffer.from('Preview not built')));
 }
}).listen(port,host,()=>console.log('Portfolio preview: http://'+host+':'+port+mount));
