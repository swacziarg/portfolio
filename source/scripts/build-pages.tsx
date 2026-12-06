import React from 'react';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { renderToStaticMarkup } from 'react-dom/server';
import { Frame, pages, type Page, type Paths } from '../src/portfolio/pages';
import { person, projects, menuFit } from '../src/portfolio/data';

const index = process.env.SITE_INDEX === 'true';
const site = process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined;
if (site && (site.protocol !== 'https:' || site.username || site.password || site.search || site.hash)) throw new Error('SITE_URL must be an HTTPS site origin or mount path');
if (index && !site) throw new Error('An indexable build requires its final SITE_URL');
const base = process.env.SITE_BASE || (site?.pathname ?? '/');
if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base)) throw new Error('Invalid SITE_BASE; include leading and trailing slash');
const path:Paths = (p) => base+p.replace(/^\//,'');
const url = (p:string) => site ? new URL(path(p),site).href : undefined;
const siteId = (url('/') ?? path('/')) + '#website';
const personId = (url('/') ?? path('/')) + '#simon-wacziarg';
const articleFallbackImage = url('/media/social.png') ?? path('/media/social.png');
const imageUrl = url('/media/watercolor-share.png') ?? path('/media/watercolor-share.png');
const shareRevision = createHash('sha256').update(readFileSync('dist/media/watercolor-share.png')).digest('hex').slice(0,12);
const localImage = (name:string) => url('/media/'+name+'.webp') ?? path('/media/'+name+'.webp');
const cssRevision = createHash('sha256').update(readFileSync('public/portfolio.css')).digest('hex').slice(0,12);
const pdfPath='dist/simon-wacziarg-resume.pdf';
const pdfRevision=existsSync(pdfPath)?createHash('sha256').update(readFileSync(pdfPath)).digest('hex').slice(0,12):'';
const nodes = Object.fromEntries(projects.map(({slug})=>[slug,
 readFileSync('content/projects/'+slug+'.md','utf8').trim().split(/\n\s*\n/).map((block,i)=>block.startsWith('## ')?<h2 key={i}>{block.slice(3)}</h2>:<p key={i}>{block.replaceAll('\n',' ')}</p>)
]));
const deskInkFiles=['desk-resume-paper.webp','desk-teal-wash.webp','desk-vermilion-bloom.webp'];
const deskInkHash=createHash('sha256');
for(const name of deskInkFiles)deskInkHash.update(readFileSync('dist/media/'+name));
const deskInkRevision=deskInkHash.digest('hex').slice(0,12);
const all = pages(path,nodes,pdfRevision,deskInkRevision);
const publicPages=all.filter(p=>p.path!=='/404.html');
const crumb = (p:Page) => [
 {name:'Home',item:url('/') ?? path('/')},
 ...(p.project ? [{name:'Projects',item:url('/projects/') ?? path('/projects/')}] : []),
 {name:p.name,item:url(p.path) ?? path(p.path)}
];
function graph(p:Page) {
 const pageUrl=url(p.path) ?? path(p.path);
 const project=p.project;
 const pageId=pageUrl+'#page';
 const breadcrumbs=p.path==='/'?undefined:pageUrl+'#breadcrumbs';
 const projectId=project?pageUrl+'#software':undefined;
 return {'@context':'https://schema.org','@graph':[
  {'@type':'Person','@id':personId,name:person.name,url:url('/') ?? path('/'),jobTitle:'Software engineer and product builder',description:'I build iOS and web products and the systems behind them.',affiliation:{'@type':'CollegeOrUniversity',name:person.school},...(p.path!=='/'?{worksFor:{'@type':'Organization',name:menuFit.company,url:menuFit.link}}:{}),sameAs:[person.github,person.linkedin]},
  {'@type':'WebSite','@id':siteId,url:url('/') ?? path('/'),name:'Simon Wacziarg',publisher:{'@id':personId},inLanguage:'en'},
  {'@type':p.kind==='ProfilePage'?'ProfilePage':'WebPage','@id':pageId,url:pageUrl,name:p.title,description:p.description,isPartOf:{'@id':siteId},inLanguage:'en',...(breadcrumbs?{breadcrumb:{'@id':breadcrumbs}}:{}),...(project?{mainEntity:{'@id':pageUrl+'#case-study'}}:p.kind?{mainEntity:{'@id':personId}}:{about:{'@id':personId}})},
  ...(breadcrumbs?[{'@type':'BreadcrumbList','@id':breadcrumbs,itemListElement:crumb(p).map((x,i)=>({'@type':'ListItem',position:i+1,...x}))}]:[]),
  ...(project?[{'@type':'Article','@id':pageUrl+'#case-study',headline:p.title,description:p.description,author:{'@id':personId},about:{'@id':projectId},mainEntityOfPage:{'@id':pageId},inLanguage:'en',image:project.images[0]?localImage(project.images[0][0]):articleFallbackImage},
  {'@type':'SoftwareApplication','@id':projectId,name:project.name,description:project.summary,operatingSystem:project.slug==='trace'?'Web browser':'iOS',url:project.links[0][1],creator:{'@id':personId},...(project.images[0]?{screenshot:localImage(project.images[0][0])}:{})}]:[])
 ]};
}
// Arm before paint, then start when the desk image can be shown. Reload can
// replay the intro; a normal trip back from About does not.
const armPaperRip = `(()=>{if(document.documentElement.classList.contains('turn-paper-wait')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const key='portfolio-paper-circle-v1';const nav=performance.getEntriesByType('navigation')[0];let seen=false;try{seen=sessionStorage.getItem(key)==='1'}catch{}if(nav?.type==='back_forward'||(seen&&nav?.type!=='reload'))return;document.documentElement.classList.add('desk-intro')})()`;
const playPaperRip = readFileSync('src/desk/paper-rip.js', 'utf8');
const playDeskMaze = readFileSync('src/desk/desk-maze.js', 'utf8');
const armPageTurn = `(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const nav=performance.getEntriesByType('navigation')[0];if(nav?.type==='reload')return;let p;try{p=JSON.parse(sessionStorage.getItem('portfolio-turn-destination'))}catch{}if(nav?.type==='back_forward'||(p?.href===location.href&&Date.now()-p.time<15000)){document.documentElement.classList.add('turn-paper-wait');setTimeout(()=>document.documentElement.classList.remove('turn-paper-wait'),1800)}})()`;
const playPageTurn = readFileSync('src/desk/page-turn.js','utf8');
const iconRevision = createHash('sha256').update(readFileSync('dist/watercolor-icon-32.png')).update(readFileSync('dist/watercolor-touch-icon.png')).digest('hex').slice(0,12);
const paperRevision = createHash('sha256').update(playPaperRip).update(playPageTurn).update(armPageTurn).update(cssRevision).update(deskInkRevision).update(playDeskMaze).update(iconRevision).update(shareRevision).update(readFileSync('src/desk/effects.tsx')).digest('hex').slice(0,12);
const rattleScript = readFileSync('src/desk/rattle.js','utf8');
const rattleRevision = createHash('sha256').update(readFileSync('public/desk-rattle.css')).digest('hex').slice(0,12);
const galleryScript = readFileSync('src/about/gallery.js','utf8');
const galleryRevision = createHash('sha256').update(readFileSync('public/about-gallery.css')).digest('hex').slice(0,12);
function Document({page}:{page:Page}){
 const notFound=page.path==='/404.html';
 const abs=url(page.path);
 return <html lang="en"><head>
  <meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
  <meta name="theme-color" content="#f6ede0"/>
  <title>{page.title}</title><meta name="description" content={page.description}/>
  {(!index||notFound)&&<meta name="robots" content="noindex, nofollow"/>}
  {abs&&!notFound&&<link rel="canonical" href={abs}/>}
  <link rel="icon" type="image/png" sizes="32x32" href={path('/watercolor-icon-32.png')+'?v='+iconRevision}/>
  <link rel="apple-touch-icon" sizes="180x180" href={path('/watercolor-touch-icon.png')+'?v='+iconRevision}/>
  <link rel="stylesheet" href={path('/portfolio.css')+'?v='+cssRevision}/>
  {page.path==='/'&&<link rel="stylesheet" href={path('/desk-rattle.css')+'?v='+rattleRevision}/>}
  {page.path==='/about/'&&<link rel="stylesheet" href={path('/about-gallery.css')+'?v='+galleryRevision}/>}
  <script dangerouslySetInnerHTML={{__html:armPageTurn}}/>
  {page.path==='/'&&<><style>{'@media(prefers-reduced-motion:no-preference){.desk-intro:not(.tear-ready)::before{content:"";position:fixed;top:0;left:0;width:100%;height:calc(100vh + 4rem);height:calc(100lvh + 4rem);z-index:9;pointer-events:none;background:linear-gradient(155deg,#eddfc4,#e7d4b3 43%,#e4cca8 76%,#d7bc94)}}@media(pointer:coarse) and (prefers-reduced-motion:no-preference){.desk-intro:not(.tear-ready)::before{position:absolute;height:calc(100lvh + 84px);background:linear-gradient(to bottom,#f6ede0 8px,#f6ede000 max(76px,calc(env(safe-area-inset-top,0px) + 44px))),linear-gradient(155deg,#eddfc4,#e7d4b3 43%,#e4cca8 76%,#d7bc94)}}'}</style><script dangerouslySetInnerHTML={{__html:armPaperRip}}/></>}
  <meta property="og:title" content={page.title}/><meta property="og:description" content={page.description}/>
  <meta property="og:site_name" content="Simon Wacziarg"/><meta property="og:type" content={page.project?'article':'website'}/>
  {abs&&<meta property="og:url" content={abs}/>}
  <meta property="og:image" content={imageUrl}/><meta property="og:image:alt" content="Cobalt watercolor mark on warm paper"/>
  <meta property="og:image:width" content="1200"/><meta property="og:image:height" content="630"/>
  <meta name="twitter:card" content="summary_large_image"/><meta name="twitter:image" content={imageUrl}/><meta name="twitter:image:alt" content="Cobalt watercolor mark on warm paper"/>
  <meta name="twitter:title" content={page.title}/><meta name="twitter:description" content={page.description}/>
  {!notFound&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(graph(page)).replace(/</g,'\\u003c')}}/>}
 </head><body><Frame path={path} route={page.path}>{page.view}</Frame>{page.path==='/about/'&&<script data-turn-init="" dangerouslySetInnerHTML={{__html:galleryScript}}/>}{page.path==='/'&&<><script dangerouslySetInnerHTML={{__html:playPaperRip}}/><script data-turn-init="" dangerouslySetInnerHTML={{__html:playDeskMaze}}/><script data-turn-init="" dangerouslySetInnerHTML={{__html:rattleScript}}/></>}<div className="turn-paper" data-base={base} data-revision={paperRevision} aria-hidden="true"/><script dangerouslySetInnerHTML={{__html:playPageTurn}}/></body></html>;
}
function write(name:string,data:string) {
 const destination=join('dist',name);
 mkdirSync(dirname(destination),{recursive:true});
 writeFileSync(destination,data);
}
for (const page of all) {
 const fn=page.path.endsWith('.html')?page.path.slice(1):page.path.slice(1)+'index.html';
 write(fn,'<!doctype html>'+renderToStaticMarkup(React.createElement(Document,{page})));
}
const xml = (str:string) => str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+(index? publicPages.map(p=>'<url><loc>'+xml(url(p.path)!)+'</loc></url>').join(''):'')+'</urlset>\n');
write('robots.txt', index?'User-agent: *\nAllow: /\n\nSitemap: '+url('/sitemap.xml')+'\n':'User-agent: *\nDisallow: /\n');
console.log('Generated '+all.length+' HTML pages plus the preserved interactive lab '+(index?'with indexable production metadata.':'in private preview mode.'));
