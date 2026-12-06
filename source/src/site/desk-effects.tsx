import React, { type CSSProperties } from 'react';

// The centerlines meet at common painted junctions in the source art.
const mazeEdges = [
 [0, 1, 'M573 397 L569 405 L567 499 L579 511 L603 511 L615 499 L615 461 L627 449 L683 447'],
 [1, 2, 'M683 447 L691 447 L699 439 L699 413 L709 403 L729 403 L769 413 L781 427 L781 457 L787 463 L809 463 L821 451 L823 417 L833 407 L857 403 L875 397 L897 397 L905 405 L905 419 L907 421 L907 543 L895 555 L867 559 L855 571 L855 601 L863 609 L897 609 L907 619 L907 649 L893 661 L883 661 L843 671 L829 671 L819 675 L811 675'],
 [2, 3, 'M811 675 L795 675'],
 [2, 4, 'M811 675 L801 679 L773 679 L745 671 L735 671 L727 667 L709 665 L699 655 L699 567 L707 559 L725 559 L733 567 L735 571 L735 607 L747 619 L779 625 L797 625 L801 623 L811 613 L813 523 L823 513 L853 507 L865 495 L865 451'],
 [1, 5, 'M683 447 L685 449 L713 451 L721 455 L733 455 L743 465 L743 499'],
 [5, 6, 'M743 499 L735 507 L717 507 L701 503 L669 503 L659 515 L659 553 L647 565 L579 569 L567 581 L567 651 L577 661 L603 661 L615 649 L615 635 L629 621 L663 621'],
 [5, 7, 'M743 499 L753 511 L759 513 L771 525 L771 567'],
 [0, 8, 'M573 397 L627 397 L631 393'],
] as const;

// Single-line pen strokes, including the separate cross stroke on t.
const glyphs:Record<string,{w:number;strokes:string[]}>={
 d:{w:12,strokes:['M8 1 Q5 -6 1 -2 Q-1 2 2 5 Q6 8 8 3 Q10 -4 10 -13 Q9 -8 9 0 Q9 6 12 4']},
 o:{w:11,strokes:['M8 -3 Q4 -7 1 -2 Q-1 3 2 6 Q7 7 9 2 Q10 -2 7 -4']},
 w:{w:15,strokes:['M0 -4 Q2 9 5 5 Q7 2 8 -3 Q8 8 11 5 Q13 2 14 -4']},
 n:{w:12,strokes:['M1 -4 Q2 0 1 6 Q4 -4 8 -3 Q10 -2 10 3 Q10 6 12 5']},
 l:{w:7,strokes:['M0 1 Q6 -4 5 -12 Q3 -16 2 -8 Q0 1 3 5 Q5 7 7 4']},
 a:{w:12,strokes:['M8 -3 Q4 -7 1 -2 Q-1 3 2 6 Q6 7 8 1 L9 -3 Q8 5 11 5']},
 s:{w:10,strokes:['M9 -3 Q5 -7 2 -4 Q0 -1 5 0 Q11 2 7 5 Q4 8 0 5']},
 h:{w:13,strokes:['M0 0 Q7 -7 6 -13 Q4 -16 2 -8 Q0 0 1 6 Q4 -4 8 -3 Q11 -3 10 3 Q10 6 13 4']},
 t:{w:9,strokes:['M5 -11 Q3 -4 3 2 Q4 8 9 3','M0 -3 Q5 -4 9 -4']},
 z:{w:11,strokes:['M1 -3 Q4 -5 10 -4 Q6 0 1 5 Q6 4 11 5']},
};

function Handwriting({bloom}:{bloom:string}) {
 // The travel keyframes land at the first d stroke's transformed M8 1.
 const firstStrokeAt = 1580; // The low loop hands off here to the first stroke.
 let pen=firstStrokeAt;
 const lines=[['download',261,433,1.62],['shotz',285,493,2.1],['now',301,565,2.06]] as const;
 return <React.Fragment>
  <g transform="translate(341 512)">
   <g className="desk-phone-blot" mask="url(#desk-cover-mask)">
    <use href="#desk-paint-source" x="-341" y="-478"/>
   </g>
   <g className="desk-phone-travel">
    <g className="desk-phone-core"><use href="#desk-painted-dot"/></g>
   </g>
   <g transform="translate(-66.99 -77.83)">
    <g className="desk-phone-bloom">
     <image href={bloom} x="-11" y="-11" width="22" height="22"/>
    </g>
   </g>
  </g>
  <g className="desk-ink" fill="none" stroke="#a73517" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" filter="url(#desk-brush-edge)">
   {lines.map(([word,x,y,scale])=>{
    let cursor=0;
    return <g key={word} transform={`translate(${x} ${y}) scale(${scale}) rotate(-2)`}>
     {Array.from(word).map((letter,index)=>{
      const glyph=glyphs[letter], start=cursor;
      cursor+=glyph.w+.85;
      return <g key={index} transform={`translate(${start} 0)`}>
       {glyph.strokes.map((d,i)=>{
        const delay=pen, lead=delay===firstStrokeAt;
        pen+=i===0?252:112;
        return <path key={i} className={lead?"desk-pen-lead":undefined} pathLength={1} d={d} style={{'--pen-at':`${delay}ms`,'--pen-time':lead?'415ms':i===0?'455ms':'190ms'} as CSSProperties}/>;
       })}
      </g>;
     })}
    </g>;
   })}
  </g>
 </React.Fragment>;
}

// Desk-coordinate trace of the actual painted folder lip, back to front.
const folderLip = 'H1244 Q1227 396 1222 405 Q1218 412 1214 423 Q1210 434 1197 435 Q1181 437 1160 437 L1136 436 Q1121 438 1105 437 L1088 437 Q1060 440 1023 440';
// Replace the full footprint of the painted sheet, but never paint over the gold lip.
const exposedPaper = `M1016 336 H1292 V397 ${folderLip} L1018 440Z`;
const backRidge = 'M1007 443 Q1009 432 1017 428 Q1025 424 1047 424 L1171 418 Q1190 417 1205 417 Q1221 417 1234 422 L1241 451 H1007Z';

function MiniResume({paper}:{paper:string}){
 return <g className="desk-paper-motion">
  <g transform="translate(1164 492)">
   <g className="desk-paper-turn" clipPath="url(#desk-sheet-shape)">
    {/* Both faces share this exact piece of cream stock, including its clean outline. */}
    <svg className="desk-paper-stock" x="-129" y="-135" width="258" height="270" viewBox="1037 384 163 44" preserveAspectRatio="none">
     <use href="#desk-paint-source"/>
    </svg>
    <g transform="rotate(6.6) translate(-1164 -492)">
     <use href="#desk-paint-source" clipPath="url(#desk-sheet-cap)" mask="url(#desk-sheet-cap-fade)"/>
    </g>
    <rect className="desk-paper-blank" x="-129" y="-135" width="258" height="270" fill="#ddaf70" fillOpacity=".045"/>
    <g className="desk-paper-written" clipPath="url(#desk-letter-area)">
     {/* Preserve the original hand-lettering, not its blue washed paper or torn edge. */}
     <image href={paper} x="-129" y="-135" width="258" height="270" preserveAspectRatio="none" filter="url(#desk-letter-ink)"/>
    </g>
   </g>
  </g>
 </g>;
}

export function DeskEffects({art,paper,teal,bloom}:{art:string; paper:string; teal:string; bloom:string}){
 return <svg className="desk-effects" viewBox="0 0 1536 1024" aria-hidden="true" focusable="false">
  <defs>
   <filter id="desk-brush-edge" x="-8%" y="-10%" width="116%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency=".36" numOctaves="2" seed="12" result="paperGrain"/>
    <feDisplacementMap in="SourceGraphic" in2="paperGrain" scale="1.2" xChannelSelector="R" yChannelSelector="G"/>
   </filter>
   {mazeEdges.map(([from,to,d])=><path key={from+':'+to} data-maze-from={from} data-maze-to={to} d={d}/>)}
   <image id="desk-paint-source" href={art} width="1536" height="1024"/>
   <radialGradient id="desk-pigment-edge">
    <stop offset=".79" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
   </radialGradient>
   <mask id="desk-dot-mask" maskUnits="userSpaceOnUse" x="-14" y="-14" width="28" height="28" style={{maskType:'alpha'}}>
    <circle r="11.8" fill="url(#desk-pigment-edge)"/>
   </mask>
   <mask id="desk-cover-mask" maskUnits="userSpaceOnUse" x="-20" y="-20" width="40" height="40" style={{maskType:'alpha'}}>
    <circle r="16.2" fill="url(#desk-pigment-edge)"/>
   </mask>
   <g id="desk-painted-dot" mask="url(#desk-dot-mask)">
    <use href="#desk-paint-source" x="-341" y="-512"/>
   </g>
   <clipPath id="folder-opening">
    <path d={`M955 70 H1430 V397 ${folderLip} L955 440Z`}/>
   </clipPath>
   <clipPath id="desk-sheet-cap">
    <path d="M1020 377 Q1021 375 1025 374 L1274 346 Q1278 347 1279 354 L1282 392 Q1242 389 1217 398 Q1201 405 1199 427 L1025 438Z"/>
   </clipPath>
   <linearGradient id="desk-cap-wash" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="397" y2="437">
    <stop stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
   </linearGradient>
   <mask id="desk-sheet-cap-fade" maskUnits="userSpaceOnUse" x="1008" y="337" width="282" height="104" style={{maskType:'alpha'}}>
    <rect x="1008" y="337" width="282" height="104" fill="url(#desk-cap-wash)"/>
   </mask>
   <clipPath id="desk-sheet-shape">
    <path d="M-129-129 Q-129-134-123-134 L123-135 Q128-135 129-129 L128 130 Q129 135 123 135 L-123 134 Q-129 134-128 128Z"/>
   </clipPath>
   <clipPath id="desk-page-seat"><path d={exposedPaper}/></clipPath>
   <clipPath id="desk-folder-ridge"><path d={backRidge}/></clipPath>
   <clipPath id="desk-letter-area">
    <rect x="-99" y="-107" width="198" height="72"/>
    <rect x="-106" y="-35" width="213" height="132"/>
   </clipPath>
   <filter id="desk-letter-ink" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
    <feColorMatrix type="matrix" values="0 0 0 0 .18  0 0 0 0 .25  0 0 0 0 .34  -1.276 -4.291 -.433 0 4.35" result="letterColor"/>
    <feComposite in="letterColor" in2="SourceAlpha" operator="in"/>
   </filter>
  </defs>
  <g className="desk-maze-preview" transform="translate(573 397)">
   <g className="desk-maze-dot"><image href={teal} x="-12" y="-12" width="24" height="24"/></g>
  </g>
  <Handwriting bloom={bloom}/>
  <g className="desk-folder-empty" clipPath="url(#desk-page-seat)">
   <use href="#desk-paint-source" y="181"/>
   <g className="desk-folder-rear-panel" clipPath="url(#desk-folder-ridge)">
    <use href="#desk-paint-source" y="-82"/>
    <path d={backRidge} fill="#914c13" fillOpacity=".24"/>
    <path d="M1017 428 Q1031 424 1047 424 L1171 418 Q1190 417 1205 417 Q1221 417 1234 422" fill="none" stroke="#965a18" strokeOpacity=".27" strokeWidth="1.8"/>
   </g>
  </g>
  <g className="desk-paper-back" clipPath="url(#folder-opening)"><MiniResume paper={paper}/></g>
  <g className="desk-paper-front"><MiniResume paper={paper}/></g>
 </svg>;
}
