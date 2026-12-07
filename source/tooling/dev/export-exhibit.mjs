import { readFile, writeFile } from 'node:fs/promises';

const read=path=>readFile('dist/'+path,'utf8');
const asset=async (file,type)=>'data:'+type+';base64,'+(await readFile('dist/'+file)).toString('base64');
const html=await read('exhibits/cpu-gpu/index.html');
const main=html.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/)?.[1];
if(!main)throw new Error('Build the CPU vs. GPU exhibit before exporting it.');
const paper=await asset('trace/paper.webp','image/webp');
const font=await asset('fonts/inter-tight-latin.woff2','font/woff2');
const style=(await read('exhibits/cpu-gpu/style.css')).replace('../../trace/paper.webp',paper);
const sources=await Promise.all(['store','campaign','model','board','lab','floor','relational','compare','factory','view'].map(async name=>(await read('exhibits/cpu-gpu/'+name+'.mjs')).replace(/^import .*\n|^export /gm,'')));
const script=(sources.join('\n')).replaceAll('</script','<\\/script');
await writeFile('dist/cpu-gpu-preview.html',`<!doctype html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>CPU vs. GPU</title>
<style>@font-face{font-family:Inter Tight;src:url("${font}") format("woff2");font-weight:400 900;font-display:swap}
:root{color-scheme:light;background:#f6ede0;color:#211810;font:450 1.04rem/1.52 Inter Tight,Arial,sans-serif}
*{box-sizing:border-box}body{margin:0}main{width:calc(100% - 2rem);margin:0 auto;padding:1rem 0 3rem}
h1,h2,p{margin:0}h1,h2{font-weight:670;line-height:1.03;letter-spacing:-.046em}
a{color:inherit;text-underline-offset:.24em}${style}</style></head>
<body><main id="main">${main}</main><script type="module">${script}</script></body></html>`);
console.log('Open dist/cpu-gpu-preview.html in a browser.');
