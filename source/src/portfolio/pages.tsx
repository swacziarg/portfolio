import React from 'react';
import type { ReactNode } from 'react';
import { ChipMark, CpuGpu } from '../exhibits/cpu-gpu';
import { DeskEffects } from '../desk/effects';
import { person, projects, jobs, type Project } from './data';

export type Paths = (path: string) => string;
export type Page = { path:string; title:string; description:string; name:string; kind?:'ProfilePage'|'Article'; project?:Project; view:ReactNode };
const intro = 'Simon Wacziarg. CS and philosophy at UW–Madison. Shotz and Trace.';
export function Frame({path, route, children}:{path:Paths; route:string; children:ReactNode}) {
 return <>
   {route==='/'&&<canvas className="paper-rip" aria-hidden="true"/>}
   <div className="page-surface">
   <a className="skip" href="#main">Skip to main content</a>
   {route!=='/'&&<header className="header"><div className="wrap head">
     <a className="wordmark desk-return" href={path('/')}><span aria-hidden="true">←</span> Desk</a>
   </div></header>}
   <main id="main" className={route==='/'?'wrap home-main':'wrap interior-main'}>{children}</main>
   {route==='/'&&<footer className="desk-links wrap" aria-label="Professional links">
    <a href={path('/resume/')}>Résumé</a><a href={person.github}>GitHub</a><a href={person.linkedin}>LinkedIn</a>
   </footer>}
   </div>
 </>;
}
function Intro({label,title,desc,children}:{label:string;title:string;desc:string;children?:ReactNode}) {
 return <div className="intro">{label==='404'&&<p className="error-code">404</p>}<h1>{title}</h1>{desc&&<p className="lead">{desc}</p>}{children}</div>;
}
function Tags({items}:{items:readonly string[]}){return <ul className="tags" aria-label="Technologies">{items.map(item=><li key={item}>{item}</li>)}</ul>;}
function ShotzImage({p,path,eager=false}:{p:Project;path:Paths;eager?:boolean}) {
 const image=p.images[0];
 if (!image) return null;
 return <figure className="shotz-image"><img src={path('/media/'+image[0]+'.webp')} alt={image[1]} width="554" height="1200" loading={eager?'eager':'lazy'} decoding="async"/></figure>;
}
function Work({p,path,heading:Heading="h2",eager=false,compact=false}:{p:Project;path:Paths;heading?:"h2"|"h3";eager?:boolean;compact?:boolean}) {
 return <article className={p.images.length?'work featured-work':'work text-work'}>
  <div className="work-copy"><Heading>{p.name}</Heading><p>{p.summary}</p>
   {!compact&&p.images.length>0&&<Tags items={p.stack}/>}
   <div className="links"><a className="primary-link" href={path('/projects/'+p.slug+'/')} aria-label={p.name+' case study'}>Case study</a><a href={p.slug==='trace'?path('/trace/'):p.links[0][1]}>{p.slug==='shotz'?'App Store':'Play Trace'}</a></div></div>
   {p.images.length>0&&<ShotzImage p={p} path={path} eager={eager}/>}
 </article>;
}
function Home({path,deskInkRevision}:{path:Paths;deskInkRevision:string}) {
 const ink=(name:string)=>path('/media/'+name)+'?wash='+deskInkRevision;
 return <section className="desk-home" aria-labelledby="desk-title">
   <div className="desk-heading"><h1 id="desk-title">{person.name}</h1><p>CS + philosophy, UW–Madison.</p></div>
   <div className="desk-scene">
    <picture aria-hidden="true"><source media="(max-width: 650px)" srcSet={path('/media/desk-800.webp')}/><img src={path('/media/desk-1536.webp')} width="1536" height="1024" alt="" decoding="async" fetchPriority="high"/></picture>
    <nav className="desk-nav" aria-label="Projects and about">
     <a className="desk-object desk-phone" href={path('/projects/shotz/')}><span>Shotz</span></a>
     <a className="desk-object desk-maze" href={path('/trace/')}><span>Trace</span></a>
     <a className="desk-object desk-folder" href={path('/about/')}><span>About</span></a>
    </nav>
    <DeskEffects art={path('/media/desk-1536.webp')} paper={ink('desk-resume-paper.webp')} teal={ink('desk-teal-wash.webp')} bloom={ink('desk-vermilion-bloom.webp')}/>
    <canvas className="desk-flip" width="1200" height="800" aria-hidden="true" hidden/>
    <button type="button" className="desk-rattle" aria-label="Shake the desk" hidden/>
    <span className="desk-flip-status" role="status"/>
   </div>
   <a className="desk-lab-link" href={path('/exhibits/cpu-gpu/')}><ChipMark/><span>CPU vs. GPU</span></a>
 </section>;
}
const aboutIntro = 'Hi, I’m Simon. I’m from LA and I’m wrapping up my degree in CS and philosophy at UW–Madison.';
const aboutPhotos = [
 {id:'winter', label:'Budapest', alt:'Simon in a dark jacket in a snowy courtyard.', width:630, height:840},
 {id:'climb', file:'fontainebleau', label:'Climbing in Fontainebleau', alt:'Simon climbing a boulder in the woods with a blue crash pad below.', width:630, height:840},
 {id:'mountain', label:'Mountaineering in the Sierra', alt:'A hiker in blue crossing a snowfield below a rocky ridge.', width:960, height:541},
] as const;

function About({path}:{path:Paths}) {
 return <article className="about-page" aria-labelledby="about-name">
   <div className="about-note">
    <header className="about-heading">
     <h1 id="about-name">About</h1>
     <p>{aboutIntro}</p>
    </header>
    <div className="about-interests">
     <p>Some things I like:</p>
     <ul>
      <li>Outdoor climbing</li>
      <li>Chess</li>
      <li>Traveling</li>
      <li>Philosophy of mind</li>
      <li>Building things on the internet</li>
      <li>Watching France play soccer</li>
     </ul>
    </div>
    <p className="about-away">I’m French-American. I’ve lived in France, worked in India, and studied in Barcelona.</p>
    <nav className="about-links" aria-label="Professional links">
     <a href={path('/resume/')}>Résumé</a><a href={person.github}>GitHub</a><a href={person.linkedin}>LinkedIn</a>
    </nav>
   </div>
   <div className="about-photos">
    {aboutPhotos.map(photo=>{
     const src=path(`/media/about-${"file" in photo ? photo.file : photo.id}.webp`);
     return <figure className={`about-print about-print-${photo.id}`} key={photo.id}>
      <a className="about-photo-link" href={src} aria-label={`Enlarge photo: ${photo.label}`}>
       <img src={src} width={photo.width} height={photo.height} alt={photo.alt} loading="lazy" decoding="async"/>
      </a>
      <figcaption>{photo.label}</figcaption>
     </figure>;
    })}
   </div>
   <dialog className="about-lightbox" aria-labelledby="about-lightbox-caption">
    <div className="about-lightbox-content">
     <form method="dialog"><button className="about-lightbox-close" type="submit" autoFocus>Close</button></form>
     <figure><img alt="Enlarged photograph"/><figcaption id="about-lightbox-caption"></figcaption></figure>
    </div>
   </dialog>
 </article>;
}
function JobList({heading:Heading="h3"}:{heading?:"h2"|"h3"}) {
 return <div className="job-list">{jobs.map(j=><article id={j.company.toLowerCase().replaceAll(' ','-')} className="job" key={j.company}>
  <div className="job-date">{j.when}{j.where&&<span>{j.where}</span>}</div>
  <div><Heading>{j.link?<a href={j.link}>{j.company}</a>:j.company}</Heading>{j.role&&<p className="job-role">{j.role}</p>}<p>{j.summary}</p>{j.stack&&<p className="job-stack">{j.stack}</p>}</div>
 </article>)}</div>;
}
function Resume({path,pdfRevision}:{path:Paths;pdfRevision:string}) {
 const experience = [
  {id:'menufit', company:'MenuFit', role:'Backend engineering', when:'Jun 2026–present', result:'Cut restaurant-deal lookups from 17 seconds to under 2.'},
  {id:'shoptimus-ai', company:'Shoptimus AI', role:'Analytics engineering', when:'Jan–May 2026', result:'Cut a Databricks SQL workload from 2 hours to 5 minutes.'},
  {id:'aristotle', company:'Aristotle', role:'Data management', when:'Jun–Aug 2024', result:'Built centralized usage reporting for 40+ Power BI reports.'},
 ];
 const work = [
  {name:'Shotz', href:path('/projects/shotz/'), detail:'Co-founded and built a paid GLP-1 tracker for iOS.'},
  {name:'NexusPoint', href:'https://nexuspoint.lol/', detail:'A news game built on historical prediction-market prices.'},
  {name:'GazeTrack', href:'https://github.com/swacziarg/GazeTrack', detail:'A prototype for studying what users notice and click.'},
  {name:'HappyApp', href:'https://github.com/swacziarg/HappyApp', detail:'Garmin data and mood trends.'},
  {name:'Trace', href:path('/trace/'), detail:'A maze memory game with a rotating board.'},
 ];
 return <article className="resume">
  <header className="resume-head">
   <div><h1>{person.name}</h1><nav className="resume-profiles" aria-label="Professional links"><a href={person.linkedin}>LinkedIn</a><a href={person.github}>GitHub</a></nav></div>
   {pdfRevision&&<a className="resume-download" href={path('/simon-wacziarg-resume.pdf')+'?rev='+pdfRevision} download="Simon-Wacziarg-Resume.pdf">Download PDF <span aria-hidden="true">↓</span></a>}
  </header>
  <section className="resume-section" aria-labelledby="resume-education">
   <h2 id="resume-education">Education</h2>
   <div className="resume-row"><div><h3>{person.school}</h3><p>{person.degree}</p></div><p className="resume-date">{person.graduation}</p></div>
  </section>
  <section className="resume-section" aria-labelledby="resume-experience">
   <h2 id="resume-experience">Experience</h2>
   <div className="resume-list">{experience.map(job=><article className="resume-row" key={job.id} id={job.id}>
    <div><h3>{job.company}</h3><p className="resume-role">{job.role}</p><p>{job.result}</p></div><p className="resume-date">{job.when}</p>
   </article>)}</div>
  </section>
  <section className="resume-section" aria-labelledby="resume-projects">
   <h2 id="resume-projects">Selected projects</h2>
   <ul className="resume-projects">{work.map(p=><li key={p.name}><h3><a href={p.href}>{p.name}</a></h3><p>{p.detail}</p></li>)}</ul>
  </section>
 </article>;
}
function ProjectPage({p,path,content}:{p:Project;path:Paths;content:ReactNode}){
 if(p.slug==='shotz') return <article className="shotz-page" aria-labelledby="shotz-title">
  <header className="shotz-hero">
   <div className="shotz-intro">
    <h1 id="shotz-title">Shotz</h1>
    <p>A paid GLP-1 dose tracker for iPhone and iPad. I co-founded it and built it as the sole developer.</p>
    <div className="shotz-out"><a href={p.links[0][1]}>App Store</a><a href={p.links[1][1]}>Website</a></div>
   </div>
   <div className="shotz-results" aria-label="Product results">
    <dl><div><dt>First-time downloads</dt><dd>119</dd></div><div><dt>Paying users</dt><dd>22</dd></div></dl>
    <p>December 2026 snapshot</p>
   </div>
  </header>
  <div className="shotz-details">
   <div className="shotz-notes">{content}</div>
   {p.images[0]&&<figure className="shotz-app-screen">
    <img src={path('/media/'+p.images[0][0]+'.webp')} alt={p.images[0][1]} width="554" height="1200" loading="lazy" decoding="async"/>
    <figcaption>Shotz on iPhone</figcaption>
   </figure>}
  </div>
 </article>;
 return <div className="project-sheet"><Intro label={p.label} title={p.name} desc={p.summary}><div className="links"><a className="btn dark" href={path('/trace/')}>{p.links[0][0]}</a>{p.links[1]&&<a className="text-link" href={p.links[1][1]}>{p.links[1][0]}</a>}</div></Intro>
 <article className="case"><div className="case-meta"><div><p className="meta-title">Status</p><p>{p.status}</p></div><div><p className="meta-title">Technology</p><Tags items={p.stack}/></div></div>
 <div className="prose">{content}</div></article></div>;
}
export function pages(path:Paths, articles:Record<string,ReactNode>, pdfRevision:string, deskInkRevision:string):Page[]{
 const a:Page[]=[
  {path:'/',name:'Home',title:'Simon Wacziarg | Software Engineer & Product Builder | UW–Madison',description:intro,kind:'ProfilePage',
   view:<Home path={path} deskInkRevision={deskInkRevision}/>},
  {path:'/projects/',name:'Projects',title:'Software Projects | Simon Wacziarg',description:'Explore Shotz and Trace, with technical decisions, release evidence, and links to the live products or public source.',
   view:<React.Fragment><Intro label="Selected work" title="Projects" desc=""/><div className="work-list">{projects.map(p=><Work key={p.slug} p={p} path={path} heading="h2"/>)}</div><p className="read-next"><a href={path('/exhibits/cpu-gpu/')}>Play CPU vs. GPU</a></p></React.Fragment>},
  {path:'/exhibits/cpu-gpu/',name:'CPU vs. GPU',title:'CPU vs. GPU Databases | Simon Wacziarg',description:'Move data tiles between RAM and GPU memory in an interactive exhibit about query parallelism, transfer costs, and memory capacity.',view:<CpuGpu/>},
  {path:'/about/',name:'About',title:'About Simon Wacziarg',description:aboutIntro,view:<About path={path}/>},
  {path:'/experience/',name:'Experience',title:'Engineering & Data Experience | Simon Wacziarg',description:'Simon Wacziarg’s experience includes backend engineering at MenuFit, product analytics at Shoptimus AI, and reporting automation at Aristotle.',
   view:<React.Fragment><Intro label="Professional experience" title="Experience" desc=""/><JobList heading="h2"/><div className="read-next"><a href={path('/resume/')}>Résumé</a><a href={path('/projects/')}>Projects</a></div></React.Fragment>},
  {path:'/writing/',name:'Writing',title:'Technical Case Studies | Simon Wacziarg',description:'Engineering case studies on Shotz’s subscription app and Trace’s spatial memory experiment.',
   view:<React.Fragment><Intro label="Engineering notes" title="Writing" desc=""/><div className="index-links">{projects.map(p=><article key={p.slug}><h2><a href={path('/projects/'+p.slug+'/')}>{p.title}</a></h2><p>{p.summary}</p></article>)}</div></React.Fragment>},
  {path:'/resume/',name:'Résumé',title:'Résumé | Simon Wacziarg',description:'Simon Wacziarg’s printable résumé, with MenuFit, Shoptimus AI, UW–Madison, Shotz, and more.',
   view:<Resume path={path} pdfRevision={pdfRevision}/>},
  {path:'/contact/',name:'Contact',title:'Contact Simon Wacziarg',description:'Contact Simon Wacziarg on LinkedIn about engineering, startup products, and software collaboration.',
   view:<Intro label="Contact" title="Contact" desc=""><div className="links"><a href={person.linkedin}>LinkedIn</a><a href={person.github}>GitHub</a></div></Intro>},
  ...projects.map(p=>({path:'/projects/'+p.slug+'/',name:p.name,title:p.name+' Engineering Case Study | Simon Wacziarg',description:p.slug==='shotz'?'Shotz is a paid iOS dose tracker co-founded and built by Simon Wacziarg. Notes on early sales, subscriptions, and offline logging.':p.summary,kind:'Article' as const,project:p,view:<ProjectPage p={p} path={path} content={articles[p.slug]}/>})),
  {path:'/404.html',name:'Not found',title:'Page Not Found | Simon Wacziarg',description:'Find projects, experience, or contact information on Simon Wacziarg’s website.',view:<Intro label="404" title="Page not found" desc=""><div className="links"><a className="btn dark" href={path('/')}>Home</a><a className="text-link" href={path('/projects/')}>Projects</a></div></Intro>}
 ];
 return a;
}
