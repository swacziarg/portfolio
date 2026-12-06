export const person = {
  name: 'Simon Wacziarg',
  role: 'Software engineer & product builder',
  school: 'University of Wisconsin–Madison',
  degree: 'B.S. in Computer Science and Philosophy',
  graduation: 'Expected December 2026',
  github: 'https://github.com/swacziarg',
  linkedin: 'https://www.linkedin.com/in/simon-wacziarg',
  apple: 'https://apps.apple.com/us/app/shotz-glp-1-dose-tracker/id6764775464',
};
export const projects = [
  {slug:'shotz',name:'Shotz',label:'iOS · Subscription product',title:'Shotz',summary:'GLP-1 tracker for iPhone and iPad. I built the app and backend.',stack:['SwiftUI','Supabase / PostgreSQL','StoreKit','Gemini API'],status:'Live on the App Store',links:[['Shotz on the App Store',person.apple],['Shotz product site','https://shotzapp.app/'],['Shotz privacy policy','https://shotzapp.app/privacy']],images:[['shotz-home','Shotz home screen showing the upcoming dose and routine summary']]},
  {slug:'trace',name:'Trace',label:'Web · Interactive experiment',title:'Trace',summary:'A spatial-memory game. Walk a route, rotate the board, retrace it.',stack:['Browser game'],status:'Online. Source on GitHub.',links:[['Play Trace','https://swacziarg.github.io/trace-grid-memory/'],['Trace source on GitHub','https://github.com/swacziarg/trace-grid-memory']],images:[]},
] as const;
export type Project = (typeof projects)[number];
export const menuFit = {
 company:'MenuFit',
 role:'Back End Developer',
 when:'Jun 2026–present',
 where:'Miami, FL',
 link:'https://www.linkedin.com/company/menufit/',
 summary:'Built an API for finding DoorDash and Uber Eats deals. Cut lookup latency from 17 seconds to under 2.',
 stack:'Extended menu ingestion on AWS. Built a discovery pipeline covering 1,000+ restaurant chains.',
};
export type Job = {company:string; role?:string; when?:string; where?:string; link?:string; summary:string; stack?:string};
export const jobs:readonly Job[] = [
 menuFit,
 {company:'Shoptimus AI',role:'Product Analytics Intern',when:'Jan–May 2026',where:'Barcelona, Spain',link:'https://shoptimus.ai/',summary:'Cut a Databricks SQL workload from two hours to five minutes with partitioned weekly aggregates.',stack:'Built grocery customer features and dashboards for leadership.'},
 {company:'Aristotle',role:'Data Management Intern',when:'Jun–Aug 2024',where:'Los Angeles, CA',summary:'Centralized usage reporting for 40+ Power BI assets with SQL and Power Automate.',stack:'Built a dashboard that tracked adoption across departments.'},
 {company:'KB Home',role:'Data and Insights Intern',when:'Jul–Aug 2023',where:'Los Angeles, CA',summary:'Analyzed clickstream data and built campaign dashboards.',stack:'SQL · Power BI'},
 {company:'CreditVidya',role:'Business Intelligence Intern',when:'Jul–Aug 2022',where:'Hyderabad, India',summary:'Analyzed transaction data for internal credit assessment.',stack:'Python · SQL'},
] as const;
