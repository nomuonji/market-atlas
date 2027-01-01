function renderBoard(baseline=false) {
 const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
 const txt=(x,y,s,size,fill="#19313c",weight=600,anchor="start")=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`;
 const object=(kind,x,y,s=1)=>{
  const shapes={
   umbrella:`<path d="M-63 0 Q-54 -52 0 -57 Q54 -52 63 0 Q47 -10 31 0 Q15 -10 0 0 Q-16 -10 -32 0 Q-48 -10 -63 0Z" fill="#e46b48" stroke="#253946" stroke-width="3"/><path d="M0 -57 Q-29 -36 -32 0 M0 -57 Q29 -36 31 0 M0 -57V50 Q0 65 15 65 Q29 65 29 53" fill="none" stroke="#253946" stroke-width="4" stroke-linecap="round"/>`,
   key:`<g transform="rotate(-25)"><path d="M-5 -23 A24 24 0 1 0 -5 23 L15 12 H53 V26 H67 V9 H79 V-9 H15Z" fill="#e9b54e" stroke="#253946" stroke-width="3" stroke-linejoin="round"/><circle cx="-23" cy="0" r="10" fill="#fff4dd" stroke="#253946" stroke-width="3"/></g>`,
   notebook:`<g transform="rotate(12)"><rect x="-47" y="-58" width="94" height="116" rx="5" fill="#419087" stroke="#253946" stroke-width="3"/><path d="M-35 -58V58 M-29 -37H32 M-29 -25H32 M-29 -13H16" fill="none" stroke="#d1e9d8" stroke-width="3"/><rect x="-27" y="7" width="51" height="24" rx="3" fill="#fff4dd"/></g>`
  };
  return `<g transform="translate(${x} ${y}) scale(${s})">${shapes[kind]}<path d="M-7 0 L0 -12 L7 0Z" transform="translate(21 29)" fill="#ffdf6c" stroke="#253946" stroke-width="2"/></g>`;
 };
 const places=[["雨町","umbrella","#cce7ea"],["坂町","key","#f3d7a2"],["港町","notebook","#c4e3d2"]];
 const panel=(i)=>{
  const [place,kind,bg]=places[i];
  const icons=baseline?places.map((p,j)=>object(p[1],115+125*j,160,.52)).join(""):object(kind,255,160,1);
  return `<g><rect width="510" height="320" rx="16" fill="${bg}" stroke="#253946" stroke-width="2"/>
   <path d="M0 230H510 M0 244H510 M0 258H510" stroke="#253946" opacity=".12"/>
   ${txt(22,32,baseline?"三つの町の忘れ物展":place+"の忘れ物展",22)}
   ${txt(485,32,"架空の企画",12,"#405864",500,"end")}
   <rect x="23" y="48" width="464" height="206" rx="11" fill="#fff7e7" stroke="#253946" stroke-width="1.5"/>
   ${icons}
   ${txt(255,288,baseline?"傘・鍵・手帳は三角修理室の印でつながる":i===0?"傘の持ち手に小さな三角":i===1?"鍵にも同じ形の印":"手帳の角にも同じ印",15,"#19313c",600,"middle")}
  </g>`;
 };
 const last=`<g><rect width="510" height="320" rx="16" fill="#253946"/>
  ${txt(22,32,baseline?"展覧会の案内":"三つの町をつなぐ印",22,"#fff4dd")}
  <rect x="23" y="48" width="464" height="206" rx="11" fill="#fff4dd"/>
  ${places.map((p,i)=>object(p[1],115+125*i,143,.57)).join("")}
  <path d="M99 206H411" stroke="#da6848" stroke-width="3" stroke-dasharray="5 7"/>
  ${txt(255,233,"△ 三角修理室",21,"#253946",700,"middle")}
  ${txt(255,288,baseline?"最初から全体を紹介する":"別の町の紙面を開くと、修理印がつながる",15,"#fff4dd",600,"middle")}
 </g>`;
 const pos=(x,y,s)=>`<g transform="translate(${x} ${y})">${s}</g>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 750" role="img" aria-labelledby="title desc"><title id="title">${baseline?"通常案":"地域別の公開案"} 三つの町の忘れ物展</title><desc id="desc">架空の地域展示の四場面。傘、鍵、手帳にある印を結びます。</desc><g font-family="Noto Sans JP, Yu Gothic, sans-serif"><rect width="1080" height="750" fill="#f4ead5"/>${txt(24,35,baseline?"通常案　全地域を最初から一枚で紹介":"地域別案　各町の紙面から共通の印へ",26)}${pos(24,55,panel(0))}${pos(546,55,panel(1))}${pos(24,397,panel(2))}${pos(546,397,last)}</g></svg>\n`;
}

process.stdout.write(renderBoard(process.argv.includes('--baseline')));
