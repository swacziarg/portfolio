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
export const shotz = {slug:'shotz',name:'Shotz',label:'iOS · Subscription product',title:'Shotz',summary:'GLP-1 tracker for iPhone and iPad. I built the app and backend.',stack:['SwiftUI','Supabase / PostgreSQL','StoreKit','Gemini API'],status:'Live on the App Store',links:[['Shotz on the App Store',person.apple],['Shotz product site','https://shotzapp.app/'],['Shotz privacy policy','https://shotzapp.app/privacy']],images:[['shotz-home','Shotz home screen showing the upcoming dose and routine summary']]} as const;
export const menuFit = {
 company:'MenuFit',
 role:'Back End Developer',
 when:'Jun 2026–present',
 where:'Miami, FL',
 link:'https://www.linkedin.com/company/menufit/',
 summary:'Built an API for finding DoorDash and Uber Eats deals. Cut lookup latency from 17 seconds to under 2.',
 stack:'Extended menu ingestion on AWS. Built a discovery pipeline covering 1,000+ restaurant chains.',
};
