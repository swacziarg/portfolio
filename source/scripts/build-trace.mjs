import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const release = JSON.parse(await readFile('trace/release.json','utf8'));
const files = ['index.html','style.css','app.mjs','engine.mjs'];
const repository = 'https://raw.githubusercontent.com/swacziarg/trace-grid-memory/';
const canonical = 'https://swacziarg.github.io/trace-grid-memory/';
const publicUrl = new URL('trace/', process.env.SITE_URL ?? 'https://swacziarg.github.io/portfolio/').href;
const description = 'Walk a route, rotate the board, and retrace it. A spatial memory game by Simon Wacziarg.';
const image = canonical + 'trace-preview.jpg';
const preview = [
 ['og:type','website'], ['og:title','Trace | A spatial memory game'],
 ['og:description',description], ['og:url',publicUrl], ['og:image',image],
 ['og:image:width','1200'], ['og:image:height','627'],
 ['og:image:alt','Trace title and a game board with a route of colored tiles.'],
].map(([property,content])=>'<meta property="'+property+'" content="'+content+'">').join('');

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
if (!/^[a-f0-9]{40}$/.test(release.commit)) throw new Error('Pin Trace to a Git commit.');

async function load(name) {
 const offline = process.env.TRACE_SOURCE_DIR;
 let body;
 if (offline) body = await readFile(join(offline,name));
 else {
  for (let attempt=1; attempt<=3; attempt++) {
   try {
    const response = await fetch(repository + release.commit + '/' + name, {
     redirect:'error', signal:AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    body = Buffer.from(await response.arrayBuffer());
    break;
   } catch (error) {
    if (attempt === 3) {
     throw new Error('Could not fetch Trace ' + name + '. Use TRACE_SOURCE_DIR for an offline build.', {cause:error});
    }
   }
  }
 }
 if (sha(body) !== release.sha256[name]) throw new Error('Trace checksum mismatch: ' + name);
 return body;
}
const upstream = Object.fromEntries(await Promise.all(files.map(async name => [name,await load(name)])));
const [paper,pigment] = await Promise.all(['paper','pigment'].map(name=>readFile('../published/assets/trace/'+name+'.webp')));
const artUrl = (name,bytes) => name+'.webp?v='+sha(bytes).slice(0,12);
const [portfolioCSS, armPageTurn, playPageTurn, desk] = await Promise.all([
 readFile('public/portfolio.css','utf8'),readFile('src/desk/arm-page-turn.js','utf8'),
 readFile('src/desk/page-turn.js','utf8'),readFile('dist/index.html','utf8'),
]);
const sharedTurn = portfolioCSS.split('/* Shared paper turn: start */')[1]?.split('/* Shared paper turn: end */')[0];
const marker = desk.match(/<div class="turn-paper" data-base="[^"]*" data-revision="[^"]*" aria-hidden="true"><\/div>/)?.[0];
if (!sharedTurn || !marker) throw new Error('Could not carry over the portfolio paper turn');
const style = (await readFile('trace/theme.css','utf8'))
 .replaceAll('__TRACE_PAPER__',artUrl('paper',paper))
 .replaceAll('__TRACE_PIGMENT__',artUrl('pigment',pigment)) + sharedTurn;
let html = upstream['index.html'].toString('utf8');
function replaceOnce(pattern, text) {
 if (!pattern.test(html)) throw new Error('Trace markup changed: ' + pattern);
 html = html.replace(pattern,text);
}
replaceOnce(/<body>/, '<body><div class="page-surface trace-surface">');
replaceOnce(/(<script type="module" src="app\.mjs[^"]*"><\/script>)<\/body>/,
 (_, app) => '</div>'+marker+'<script>'+playPageTurn+'</script>'+app+'</body>');
replaceOnce(/initial-scale=1"/, 'initial-scale=1, viewport-fit=cover"');
replaceOnce(/<title>[^<]+<\/title>/, '<title>Trace | Simon Wacziarg</title>');
replaceOnce(/<link rel="icon"[^>]+>/, '<link rel="icon" type="image/png" href="../watercolor-icon-32.png">');
replaceOnce(/<\/head>/, '<link rel="canonical" href="'+canonical+'"><link rel="stylesheet" href="theme.css?v='+sha(style).slice(0,12)+'"><link rel="preload" as="image" href="'+artUrl('paper',paper)+'"><meta name="description" content="'+description+'"><meta name="twitter:card" content="summary_large_image">'+preview+'<meta name="theme-color" content="#f6ede0"><script>'+armPageTurn+'</script></head>');
// Separate reading from navigation so the two actions stay in view on phones.
html = html.replace(/(<section id="intro-(?:science|game)"[^>]*>)([\s\S]*?)(<div class="onboarding-bottom">)([\s\S]*?)(<\/div>\s*<\/section>)/g,
 (_, section, reading, footer, actions, end) => {
  const tip = actions.match(/^<p>[\s\S]*?<\/p>/)?.[0] ?? '';
  return section+'<div class="onboarding-reading">'+reading+
   (tip ? tip.replace('<p>', '<p class="onboarding-tip">') : '')+
   '</div>'+footer+actions.slice(tip.length)+end;
 });
replaceOnce(/A grid cell fires at multiple spots arranged in a repeating grid\. One cell alone can’t tell you which spot you’re in\./, 'A grid cell fires at many spots in a repeating pattern. One cell alone can’t tell you where you are.');
replaceOnce(/Grid cells fire in patterns with different spacing and offsets\. Together, their signals carry information about location\./, 'Grids with different spacing overlap. Together, they narrow down where you are.');
replaceOnce(/Landmarks can anchor firing patterns\. In Trace, the landmarks and patterns turn with the board\./, 'Landmarks help anchor the patterns. In Trace, both rotate with the board.');
// Paint the native onboarding modal before the game board or game module.
replaceOnce(/(<dialog id="onboarding"[\s\S]*?<\/dialog>)/, '$1<script>const intro=document.getElementById("onboarding");if(typeof intro.showModal==="function")intro.showModal();const steps=[...intro.querySelectorAll("section")];const reset=new MutationObserver(changes=>{for(const {target} of changes)if(!target.hidden)target.querySelector(".onboarding-reading").scrollTop=0;});for(const step of steps)reset.observe(step,{attributes:true,attributeFilter:["hidden"]});</script>');
replaceOnce(/<header class="site-head">/, '<header class="site-head"><a class="trace-desk" href="../"><span aria-hidden="true">←</span> Desk</a>');
replaceOnce(/<canvas id="board"/, '<canvas id="board" data-paper-art="'+artUrl('paper',paper)+'" data-pigment-art="'+artUrl('pigment',pigment)+'"');
await mkdir('dist/trace',{recursive:true});
await Promise.all([
 writeFile('dist/trace/index.html',html),
 writeFile('dist/trace/theme.css',style),
 writeFile('dist/trace/paper.webp',paper),
 writeFile('dist/trace/pigment.webp',pigment),
 ...files.slice(1).map(name=>writeFile('dist/trace/'+name,upstream[name])),
]);
console.log('Built portfolio Trace from ' + release.commit.slice(0,10));
