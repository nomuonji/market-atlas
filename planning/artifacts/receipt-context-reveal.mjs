function renderBoard(baseline=false) {
 const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
 const text=(x,y,s,size=18,fill="#243747",weight=500,anchor="start")=>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`;
 const receipt=(x,y,lines,accent="#237b72",scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">
  <path d="M0 0H206V144L196 137 186 144 176 137 166 144 156 137 146 144 136 137 126 144 116 137 106 144 96 137 86 144 76 137 66 144 56 137 46 144 36 137 26 144 16 137 0 144Z" fill="#fffdf5" stroke="#415460" stroke-width="2"/>
  <path d="M15 39H191 M15 109H191" stroke="${accent}" stroke-dasharray="4 4" stroke-width="2"/>
  ${lines.map((s,i)=>text(15,28+i*30,s,i===1?20:16,i===1?accent:"#243747",i===1?700:500)).join("")}
 </g>`;
 const labels=baseline?["01 状況","02 確認","03 話し合い","04 次の予定"]:["01 先に金額","02 札をずらす","03 違いを読む","04 次回の相談"];
 const cards=labels.map((label,i)=>{
  let art="";
  if(i===0) {
   art=receipt(148,63,baseline?["先月は一人払い","今月 各3,000円","更新費用がある"]:["今月の会計","各3,000円","二人の食事"]);
  } else if(i===1) {
   art=receipt(49,67,["先月の会計","一人が6,000円","その場では合意"],"#237b72",.74);
   art+=`<path d="M218 119H269M257 108L269 119 257 130" fill="none" stroke="#237b72" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
   art+=receipt(289,67,["今月の事情","家賃の更新","予算を見直す"],"#ab5239",.74);
  } else if(i===2) {
   art=`<rect x="38" y="66" width="206" height="112" rx="14" fill="#d5e9e5" stroke="#237b72" stroke-width="2"/>
   <rect x="264" y="66" width="206" height="112" rx="14" fill="#f4dfc7" stroke="#ab5239" stroke-width="2"/>
   ${text(141,105,"金額の話",20,"#237b72",700,"middle")}
   ${text(141,142,"3,000円ずつ",16,"#243747",500,"middle")}
   ${text(367,105,"変更の話",20,"#ab5239",700,"middle")}
   ${text(367,142,"前回との違い",16,"#243747",500,"middle")}`;
  } else {
   art=`<path d="M34 64H455V129H79L63 143V129H34Z" fill="#d5e9e5" stroke="#237b72" stroke-width="2"/>
   ${text(51,103,"次は一人3,000円くらいでどう？",19,"#243747",600)}
   <path d="M121 145H475V203H439L426 215V203H121Z" fill="#f4dfc7" stroke="#ab5239" stroke-width="2"/>
   ${text(138,181,"先に店の予算を決めよう",19,"#243747",600)}`;
  }
  const caption=baseline?["変更の事情を最初に説明","前回と今回を整理","金額と変更を話す","予算を決めてから店選び"][i]:
    ["金額だけで、何が変わったか分かる？","前回の合意と今月の事情が見える","同じ金額でも気になる点は違う","次は予算から話してみる"][i];
  return `<g transform="translate(${(i%2)*526+24} ${Math.floor(i/2)*324+100})">
   <rect width="506" height="304" rx="18" fill="#fff8e9" stroke="#a8b3ae" stroke-width="2"/>
   ${text(20,34,label,21,"#243747",700)}
   ${art}
   <path d="M20 231H486" stroke="#c6c9bd"/>
   ${text(22,265,caption,17,"#243747",600)}
  </g>`;
 }).join("\n");
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 772" width="1080" height="772" font-family="system-ui, 'Noto Sans CJK JP', sans-serif">
 <title>${baseline?"会計の事情を説明する通常案":"レシートの裏にある会計の食い違い"}</title>
 <rect width="1080" height="772" fill="#e7eee8"/>
 ${text(24,40,baseline?"会計変更の説明":"レシートの裏にある会計の食い違い",27,"#243747",700)}
 ${text(24,70,"架空の場面・編集比較用",15,"#52665d",500)}
 ${cards}
 ${text(24,751,"前回の合意と今回の予算を分けて考える",16,"#52665d",500)}
 </svg>\n`;
}
process.stdout.write(renderBoard(process.argv.includes("--baseline")));
