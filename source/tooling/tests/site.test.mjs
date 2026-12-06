import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const routes=['/','/about/','/projects/','/projects/shotz/','/projects/trace/','/experience/','/exhibits/cpu-gpu/','/writing/','/resume/','/contact/'];
const base=process.env.SITE_BASE || (process.env.SITE_URL?new URL(process.env.SITE_URL).pathname:'/');
const own=(ref)=>ref.startsWith(base)?ref.slice(base.length):null;
const read=(route)=>readFileSync(join('dist',route.replace(/^\//,'')+(route.endsWith('/')?'index.html':'')),'utf8');
const robots = read('/robots.txt');
const sitemap = read('/sitemap.xml');
const index = process.env.SITE_INDEX==='true';
const extract=(html, expr)=>html.match(expr)?.[1];
const graphs=[];
for (const route of routes) {
 const html=read(route);
 test(route+' has accessible, fully rendered content and valid metadata',()=>{
  assert.match(html,/^<!doctype html><html lang="en">/);
  assert.equal((html.match(/<h1(?:>| )/g)||[]).length,1);
  const main=html.split('<main id="main"')[1].split('</main>')[0];
  const levels=[...main.matchAll(/<h([1-6])(?:>| )/g)].map(x=>Number(x[1]));
  assert.ok(levels.every((level,i)=>!i||level<=levels[i-1]+1),'heading levels must not skip a level');
  assert.match(html,/<main id="main"/);assert.match(html,/<a class="skip" href="#main"/);
  assert.match(html,/<title>[^<]+<\/title>/); assert.match(html,/<meta name="description" content="[^"]+"/);
  assert.match(html,/<meta property="og:image" content="[^"]*media\/watercolor-share\.png"/);
  assert.match(html,/<meta name="twitter:image" content="[^"]*media\/watercolor-share\.png"/);
  assert.match(html,/<link rel="icon" type="image\/png" sizes="32x32" href="[^"]*watercolor-icon-32\.png\?v=[a-f0-9]{12}"/);
  assert.match(html,/<link rel="apple-touch-icon" sizes="180x180" href="[^"]*watercolor-touch-icon\.png\?v=[a-f0-9]{12}"/);
  if(route==='/exhibits/cpu-gpu/'){
   assert.equal((html.match(/<script\b[^>]*\bsrc=/g)||[]).length,1);
   assert.match(html,/<script type="module" src="[^"]*exhibits\/cpu-gpu\/view\.mjs\?v=/);
   assert.match(main,/<noscript>[^]*?copy orders into its own memory first/);
  }else assert.doesNotMatch(html,/<script\b[^>]*\bsrc=/);
  assert.doesNotMatch(html,/Lorem ipsum|TODO_PLACEHOLDER|coming soon/i);
  const canonical=extract(html,/<link rel="canonical" href="([^"]+)"/);
  if(index) {
   assert.ok(canonical);assert.equal(canonical,new URL(base+route.slice(1),process.env.SITE_URL).href);
   assert.doesNotMatch(html,/noindex/);
   assert.ok(sitemap.includes('<loc>'+canonical+'</loc>'));
  } else assert.match(html,/noindex, nofollow/);
 });
 test(route+' JSON-LD graph has consistent identifiers and ownership',()=>{
  const payload=JSON.parse(extract(html,/<script type="application\/ld\+json">([^<]+)<\/script>/));
  assert.equal(payload['@context'],'https://schema.org');
  const graph=payload['@graph'];const person=graph.find(n=>n['@type']==='Person');
  assert.equal(person.name,'Simon Wacziarg');assert.equal(person.sameAs.length,2);
  assert.equal(new Set(graph.map(n=>n['@id'])).size,graph.length);
  if(route.startsWith('/projects/')&&route!=='/projects/') {
   const article=graph.find(n=>n['@type']==='Article');
   assert.equal(article.author['@id'],person['@id']);
   assert.ok(graph.some(n=>n['@type']==='SoftwareApplication'&&n['@id']===article.about['@id']));
  }
  graphs.push(person['@id']);
 });
 test(route+' has no missing internal destinations or images',()=>{
  for(const hit of html.matchAll(/(?:href|src)="(\/[^"#]+)"/g)){
   const attr=hit[1].split('?')[0]; const local=own(attr);
   if(local===null) throw new Error('Unexpected mounted path '+attr);
   const disk=join('dist',local+(attr.endsWith('/')?'index.html':''));
   assert.ok(existsSync(disk),attr+' maps to missing '+disk);
  }
  for(const hit of html.matchAll(/<img[^>]+>/g)) {
   if(hit[0].includes('desk-1536.webp')) assert.match(hit[0],/alt=""/);
   else assert.match(hit[0],/alt="[^"]+"/);
  }
 });
}
test('Sitemap, robots, custom 404, social image, PDF, and lab',()=>{
 assert.match(sitemap,/^<\?xml version="1.0" encoding="UTF-8"\?>/);
 assert.equal((sitemap.match(/<loc>/g)||[]).length,index?routes.length:0);
 assert.match(robots,index?/Allow: \/\n[\s\S]*Sitemap: https:\/\//:/Disallow: \//);
 assert.match(read('/404.html'),/Page not found/);assert.match(read('/404.html'),/noindex/);
 assert.match(read('/lab/'),/Back to Simon’s engineering portfolio/);
 assert.match(read('/lab/'),/<script[^>]+src="[^"]+\.js"/);
 assert.ok(existsSync('dist/media/social.png'));
 const shareImage=readFileSync('dist/media/watercolor-share.png');
 assert.equal(shareImage.readUInt32BE(16),1200);
 assert.equal(shareImage.readUInt32BE(20),630);
 assert.equal(readFileSync('dist/simon-wacziarg-resume.pdf').subarray(0,5).toString(),'%PDF-');
 assert.equal(new Set(graphs).size,1);
});

test('Illustrated objects are links and the real game replaces the sampler',()=>{
 const home=read('/');
 assert.ok(existsSync('dist/media/desk-800.webp'));
 assert.match(home,/<a class="desk-object desk-phone"[^>]+href="[^"]*projects\/shotz\/"><span>Shotz<\/span><\/a>/);
 assert.match(home,/<a class="desk-object desk-maze" href="[^"]*trace\/"><span>Trace<\/span><\/a>/);
 assert.match(home,/<a class="desk-object desk-folder"[^>]+href="[^"]*about\/"><span>About<\/span><\/a>/);
 assert.doesNotMatch(home,/trace-sampler|Rotate the board|I build software you can use/);
 assert.ok(!existsSync('dist/trace-sampler.js'));
});

test('Trace is available on the portfolio with a separate theme and the standalone canonical',()=>{
 const game=read('/trace/');
 assert.match(game,/<link rel="canonical" href="https:\/\/swacziarg\.github\.io\/trace-grid-memory\/"/);
 assert.match(game,/<canvas id="board" data-paper-art="paper\.webp\?v=.*?" data-pigment-art="pigment\.webp\?v=/);
 assert.ok(existsSync('dist/trace/paper.webp')&&existsSync('dist/trace/pigment.webp'));
 assert.match(game,/href="theme\.css\?v=/);
 assert.match(game,/<\/dialog><script>[^<]*intro\.showModal\(\)/);
 assert.match(game,/<meta property="og:image" content="https:\/\/swacziarg\.github\.io\/trace-grid-memory\/trace-preview\.jpg">/);
 assert.match(game,/<meta property="og:image:height" content="627">/);
 assert.equal((game.match(/class="onboarding-reading"/g)||[]).length,2);
 assert.match(game,/class="onboarding-tip"/);
 assert.match(game,/<body><div class="page-surface trace-surface">/);
 assert.match(game,/class="turn-paper" data-base=/);
 assert.match(game,/portfolio-turn-destination/);
 assert.match(readFileSync('dist/trace/theme.css','utf8'),/turning-page .trace-surface dialog\[open\][\s\S]*?--turn-cut-right/);
 assert.match(game,/<a class="trace-desk" href="\.\.\/"/);
 assert.match(read('/projects/trace/'),/class="btn dark" href="[^"]*trace\/">Play Trace/);
 assert.ok(existsSync('dist/trace/engine.mjs'));
});

test('Desk remains the menu and About shows only the personal note and photos',()=>{
 const home=read('/');
 const about=read('/about/');
 assert.doesNotMatch(home,/Main navigation/);
 assert.match(home,/<div class="desk-heading"><h1 id="desk-title">Simon Wacziarg<\/h1><p>CS \+ philosophy, UW–Madison\.<\/p><\/div>/);
 assert.match(home,/<footer class="desk-links wrap"[^>]*><a [^>]+>Résumé<\/a><a [^>]+>GitHub<\/a><a [^>]+>LinkedIn<\/a><\/footer>/);
 assert.doesNotMatch(about,/about-file|about-tab|about-sheet/);
 for(const route of routes) assert.doesNotMatch(read(route),/More links|>Puzzle lab<|Main navigation/);
 const note=about.match(/<article class="about-page"[^>]*>([^]*?)<\/article>/)[1];
 assert.match(note,/<h1 id="about-name">About<\/h1>/);
 assert.match(note,/<p>Hi, I’m Simon\. I’m from LA and I’m wrapping up my degree in CS and philosophy at UW–Madison\.<\/p>/);
 assert.match(note,/<p>Some things I like:<\/p>/);
 assert.deepEqual([...note.matchAll(/<li>(.*?)<\/li>/g)].map(m=>m[1]),[
   'Outdoor climbing','Chess','Traveling','Philosophy of mind',
   'Building things on the internet','Watching France play soccer',
 ]);
 assert.match(note,/<p class="about-away">I’m French-American\. I’ve lived in France, worked in India, and studied in Barcelona\.<\/p>/);
 assert.deepEqual([...note.matchAll(/<figcaption>(.*?)<\/figcaption>/g)].map(m=>m[1]),['Budapest','Climbing in Fontainebleau','Mountaineering in the Sierra']);
 assert.equal([...note.matchAll(/<img [^>]+alt="[^"]+"/g)].length,3);
 assert.doesNotMatch(note,/<h2|—|MenuFit|Shoptimus|Projects/);
 const profileNav=note.match(/<nav class="about-links"[^>]+>([^]*?)<\/nav>/)[1];
 assert.match(profileNav,/href="[^"]*resume\/">Résumé/);
 assert.match(profileNav,/href="https:\/\/github\.com\/swacziarg">GitHub/);
 assert.match(profileNav,/href="https:\/\/www\.linkedin\.com\/in\/simon-wacziarg">LinkedIn/);
 assert.equal([...note.matchAll(/class="about-photo-link"/g)].length,3);
 assert.match(note,/<dialog class="about-lightbox"/);
 assert.match(about,/<a class="wordmark desk-return" href="[^"]*">/);
});

test('Paper tear is homepage-only, first-visit, and motion-aware',()=>{
 const home=read('/');
 assert.match(home,/<canvas class="paper-rip" aria-hidden="true"><\/canvas>/);
 assert.match(home,/prefers-reduced-motion: reduce/);
 assert.match(home,/portfolio-paper-circle-v1/);
 assert.match(home,/desk-intro:not\(\.tear-ready\)::before/);
 assert.match(home,/art\.decode\(\)\.then\(play, release\)/);
 assert.doesNotMatch(home,/setTimeout\(play, 620\)/);
 assert.match(home,/nav\?\.type!=='reload'/);
 assert.doesNotMatch(read('/about/'),/class="paper-rip"/);
 const css=readFileSync('dist/portfolio.css','utf8');
 assert.match(home,/const step = 1000 \/ 18/);
 assert.match(home,/const radius = lastRadius \* \(\.49\*t \+ \.51\*t\*t\)/);
 assert.match(home,/sheet\.dataset\.frame = '18'/);
 assert.match(css,/height:calc\(100lvh \+ 4rem\)/);
 assert.match(css,/pointer-events:none;overflow:hidden/);
});

test('Directional page turns work without native transitions and honor reduced motion',()=>{
 const about=read('/about/');
 const home=read('/');
 const css=readFileSync('dist/portfolio.css','utf8');
 assert.match(about,/class="turn-paper" data-base=/);
 assert.match(about,/turn\(direction,'exit'/);
 assert.match(about,/navigationDirection==='right'\?'left':'right'/);
 assert.match(about,/The leading edge covers the departing page/);
 assert.doesNotMatch(about,/A single crack travels/);
 const js=html=>html.match(/<script>([^]*?)<\/script>/g).at(-1);
 const revision=html=>html.match(/class="turn-paper"[^>]*data-revision="([a-f0-9]{12})"/)?.[1];
 assert.ok(revision(about));
 for(const route of routes){
  assert.equal(js(read(route)),js(about),route);
  assert.equal(revision(read(route)),revision(about),route);
 }
 assert.match(about,/searchParams\.set\('paper',revision\)/);
 assert.match(about,/history\.pushState/);
 assert.match(about,/turnInPlace\(url,direction,index\)/);
 assert.match(about,/main\.dataset\.turnFocus='';[\s\S]*?main\.focus\(\{preventScroll:true\}\)/);
 assert.doesNotMatch(about,/turnPointerFocus|e\.detail>0/);
 assert.match(css,/main\[data-turn-focus\]:focus\{outline:none\}/);
 assert.match(about,/surface\.replaceWith\(page\.surface\)/);
 assert.match(about,/data-turn-init=""/);
 assert.match(about,/turn\(direction,'enter'/);
 assert.match(about,/depth\(to\) < depth\(from\) \? 'left' : 'right'/);
 assert.match(about,/e\.persisted/);
 assert.match(about,/introPace = 1000/);
 assert.match(about,/introPace\*\.43:introPace\*\.57/);
 assert.match(home,/portfolio-paper-circle-v1/);
 assert.match(home,/desk-intro:not\(\.tear-ready\)::before/);
 assert.match(home,/art\.decode\(\)\.then\(play, release\)/);
 assert.match(css,/prefers-reduced-motion:no-preference[\s\S]*background-image:var\(--turn-strip,none\)/);
 assert.match(css,/background-repeat:repeat-y,repeat-y,repeat/);
 assert.doesNotMatch(css,/--turn-top-/);
 assert.match(css,/--turn-paper-color:var\(--bg\);background:var\(--bg\)/);
 assert.match(home,/position:absolute;height:calc\(100lvh \+ 84px\);background:var\(--bg\)/);
 assert.match(home,/light = getComputedStyle\(root\)\.getPropertyValue\('--bg'\)\.trim\(\)/);
 assert.doesNotMatch(home,/topWash|#f6ede000/);
 assert.match(about,/const hiddenSide=\(direction==='left'\)!==cover\?'left':'right'/);
 assert.doesNotMatch(css,/\.turning-page \.turn-paper/);
 assert.doesNotMatch(css,/mobile-paper-settle|@view-transition/);
});
test('No Work navigation; Shotz shows the real screen and key links',()=>{
 for(const route of routes) assert.doesNotMatch(read(route),/>Work<|>All work</);
 const shotz=read('/projects/shotz/');
 assert.match(shotz,/class="shotz-hero"/);
 assert.match(shotz,/shotz-home\.webp/);
 assert.match(shotz,/href="https:\/\/apps\.apple\.com\/[^"]+">App Store/);
 assert.match(shotz,/href="https:\/\/shotzapp\.app\/">Website/);
 const hero=shotz.split('<header class="shotz-hero">')[1].split('</header>')[0];
 assert.doesNotMatch(hero,/<img/);
 assert.match(hero,/>First-time downloads<\/dt><dd>119</);
 assert.match(hero,/>Paying users<\/dt><dd>22</);
 assert.match(shotz,/StoreKit 2/);
 assert.match(shotz,/row-level security/);
 assert.match(shotz,/sync in the background/);
 assert.match(shotz,/instrumented subscription conversions/);
 assert.match(shotz,/class="shotz-app-screen"/);
 assert.doesNotMatch(shotz,/Gemini|Scheduled doses and logged doses/);
});


test('MenuFit leads experience with confirmed role and results',()=>{
 const experience=read('/experience/');
 const resume=read('/resume/');
 assert.match(experience,/<article id="menufit" class="job"><div class="job-date">Jun 2026–present/);
 assert.match(experience,/>Back End Developer<\/p><p>Built an API/);
 assert.match(experience,/from 17 seconds to under 2/);
 assert.match(experience,/two hours to five minutes/);
 assert.match(experience,/40\+ Power BI assets/);
 assert.ok(resume.includes('id="menufit"'));
});

test('Web résumé stays short and links straight to five projects and one PDF',()=>{
 const resume=read('/resume/');
 assert.match(resume,/simon-wacziarg-resume\.pdf\?rev=[a-f0-9]{12}" download="Simon-Wacziarg-Resume\.pdf"/);
 assert.match(resume,/Cut restaurant-deal lookups from 17 seconds to under 2\./);
 assert.doesNotMatch(resume,/KB Home|CreditVidya|Coursework|tel:|Technical skills/);
 for(const name of ['Shotz','NexusPoint','GazeTrack','HappyApp','Trace']){
  assert.match(resume,new RegExp('<a href="[^"]+">'+name+'<\\/a>'));
 }
});

test('The three desk previews stay decorative and preserve the links',()=>{
 const home=read('/');
 const css=readFileSync('dist/portfolio.css','utf8');
 assert.match(home,/<svg class="desk-effects" viewBox="0 0 1536 1024" aria-hidden="true" focusable="false"/);
 assert.match(home,/class="desk-maze-dot"/);
 assert.match(home,/class="desk-ink".*?pathLength="1"/);
 assert.match(home,/id="folder-opening"/);
 assert.match(home,/data-maze-from="0" data-maze-to=/);
 assert.match(home,/class="desk-maze-preview" transform="translate\(573 397\)"/);
 assert.match(home,/id="desk-painted-dot"/);
 assert.match(home,/desk-resume-paper\.webp\?wash=[a-f0-9]{12}/);
 assert.match(home,/class="desk-paper-front"/);
 assert.match(home,/options\[Math\.floor\(Math\.random\(\) \* options\.length\)\]/);
 assert.match(home,/targetSpeed=152\+Math\.random\(\)\*48/);
 assert.doesNotMatch(css,/desk-run-maze/);
 assert.match(home,/desk-teal-wash\.webp/);
 assert.match(home,/desk-vermilion-bloom\.webp/);
 assert.match(css,/desk-wet-bloom/);
 assert.match(home,/class="desk-pen-lead"[^>]+--pen-at:1580ms;--pen-time:415ms/);
 assert.match(css,/desk-ink-to-letter 1\.84s both/);
 assert.match(css,/desk-ink-absorb 1\.84s both/);
 assert.doesNotMatch(css,/offset-rotate:0deg;opacity:0/);
 assert.match(css,/desk-paper-ahead/);
 assert.match(home,/class="desk-folder-empty" clip-path="url\(#desk-page-seat\)"/);
 assert.match(home,/class="desk-paper-blank"/);
 assert.match(home,/class="desk-paper-written"/);
 assert.match(home,/class="desk-folder-rear-panel"/);
 assert.match(home,/class="desk-paper-stock"/);
 assert.match(home,/id="desk-letter-ink"/);
 assert.doesNotMatch(home,/desk-seat-feather/);
 assert.match(css,/desk-paper-flip 1.7s linear both/);
 const about=read('/about/');
 assert.doesNotMatch(about,/class="desk-effects"/);
 for(const k of ['desk-phone','desk-folder'])assert.match(css,new RegExp(k+':focus-visible'));
 assert.match(css,/pointer-events:none;--pen-state/);
});

test('Repeat desk blasts use the current shard poses and cancel the old rebuild',()=>{
 const home=read('/');
 assert.match(home,/addEventListener\('pointerup',[\s\S]*?scatterAgain\(gesture,performance\.now\(\)-gesture\.at\)/);
 assert.match(home,/const from=shownPoses;\s*clearTimeout\(timer\);cancelAnimationFrame\(frame\);\s*const token=\+\+run/);
 assert.match(home,/scatterAndPlay\(origin,token,from,charge\)/);
 assert.match(home,/const anchor=from\?\.\[i\]/);
});
test('Desk hold strength ramps up and an uninterrupted rebuild consumes the hold',()=>{
 const home=read('/');
 assert.match(home,/clip\(\(ms-TAP_MS\)\/\(FULL_CHARGE_MS-TAP_MS\)\)/);
 assert.match(home,/animate\(assemblyLength,rebuild,completeRebuild,rebuildToken\)/);
 assert.match(home,/function completeRebuild\(\)\{\s*const gesture=press;\s*press=null/);
 assert.doesNotMatch(home,/deferredRebuild|if\(!press&&last/);
 assert.match(home,/strength=\(\.84\+rand\(\)\*\.34\)\*\(1\+1\.72\*charge\)/);
});
test('Desk charge ring shakes only at full power; flying shards have no separate shadows',()=>{
 const home=read('/');
 assert.match(home,/const shake=full&&!reduced.matches/);
 assert.match(home,/const sweep=Math\.PI\*2\*charge/);
 assert.match(home,/if\(charge>0\)\{/);
 assert.doesNotMatch(home,/trace\(1,22\)/);
 assert.match(home,/1\+\.95\*impactCharge/);
 assert.doesNotMatch(home,/g.fillStyle='#4b3117'/);
});
test('Shards settle from sustained motion thresholds, not a fixed stop',()=>{
 const home=read('/');
 assert.doesNotMatch(home,/tick<=318/);
 assert.match(home,/o\.z===0&&o\.vz===0&&Math\.hypot\(o\.vx,o\.vy\)<22/);
 assert.match(home,/Math\.hypot\(right-left,bottom-top\)<1\.35/);
 assert.match(home,/const tail=cascade\.slice\(-18\)/);
});
test('Shard momentum carries through landing without a second brake',()=>{
 const home=read('/');
 assert.match(home,/const sy=Math\.sign\(o\.sy\|\|o\.floorScale\)/);
 assert.match(home,/o\.vy\+=STEP\*1820/);
 assert.match(home,/Math\.abs\(o\.vx\)-STEP\*rollLoss\[i\]/);
 assert.doesNotMatch(home,/11\.5\*o\.grip|o\.vx\*=\.80;o\.vy/);
 assert.match(home,/const layer=o\.z>3\?o\.z\+1:o\.landOrder/);
 assert.doesNotMatch(home,/o\.vy=Math\.min\(o\.vy,-incoming/);
});
test('Rebuild starts five seconds after the blast and uses current drawn poses',()=>{
 const home=read('/');
 assert.match(home,/timer=setTimeout\(\(\)=>beginRebuild\(token\),WAIT\)/);
 assert.match(home,/function beginRebuild\(token\)\{[\s\S]*?cancelAnimationFrame\(frame\);\s*const rebuildToken=\+\+run/);
 assert.match(home,/const from=shownPoses\?\?[\s\S]*?p.end=from\[i\]\.slice\(0,5\)/);
 assert.doesNotMatch(home,/function fallApart\(token\)\{[^}]*setTimeout/);
});
test('Only the desk words drop in order before the three footer links',()=>{
 const home=read('/');
 const css=readFileSync('dist/desk-rattle.css','utf8');
 assert.doesNotMatch(home,/propLift|propDrops|deskDrop\b/);
 assert.match(home,/if\(gesture&&scatterAgain\(gesture,performance.now\(\)-gesture.at\)\)return;[\s\S]*?scene.dataset.deskLinksLanded='';\s*finish\(\);/);
 assert.match(home,/label.getBoundingClientRect\(\).bottom-viewportTop/);
 assert.match(css,/var\(--desk-drop-distance,110lvh\)/);
 assert.match(css,/\.desk-object > span \{[\s\S]*?animation:desk-link-drop 520ms both/);
 assert.match(css,/\.desk-maze > span \{\s*animation-delay:520ms/);
 assert.match(css,/\.desk-folder > span \{\s*animation-delay:1040ms/);
 assert.match(css,/\.desk-links > a \{[\s\S]*?animation:desk-link-drop 600ms 1560ms both/);
});
test('Desk flip stays on the homepage and preserves existing artwork links',()=>{
 const home=read('/');
 assert.match(home,/<button type="button" class="desk-rattle" aria-label="Shake the desk" hidden/);
 assert.match(home,/<canvas class="desk-flip"[^>]*aria-hidden="true"/);
 assert.match(home,/WAIT=5000/);
 assert.match(home,/if\(clicks===10\)/);
 assert.doesNotMatch(read('/about/'),/class="desk-rattle"/);
});
