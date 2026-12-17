import {sources,rowsFor,searchRows,ageBands,ageMarketMatrix,relationKinds,relationAnchors,relationNeighbors,observedIndexPath,decodeObservedIndex} from './observed-search-model.mjs';
import {loadPublicTaste,matchingGameProfiles} from './taste-model.mjs';
const $=id=>document.getElementById(id),E=(tag,t,cls)=>{const el=document.createElement(tag);if(t!==undefined)el.textContent=t;if(cls)el.className=cls;return el};
function appendAttribution(detail,r){if(!r.attribution)return;detail.append(E('p',r.attribution,'digital-note'));for(const [label,url] of [[r.licenseLabel??(r.source==='rail'?'OGL 3.0':'ODbL 1.0'),r.licenseUrl],['DbCL 1.0',r.contentsLicenseUrl],['独立集計JSON',r.datasetFile?'data/'+r.datasetFile:null]].filter(([,url])=>url)){const a=E('a',label);a.href=url;const line=E('p');line.append(a);detail.append(line)}}
let rows,fail=[];const tasteProjection=loadPublicTaste().catch(()=>null);
try{const res=await fetch(observedIndexPath);if(!res.ok)throw Error('HTTP '+res.status);rows=decodeObservedIndex(await res.json());}catch{const result=await Promise.allSettled(sources.map(async s=>{const r=await fetch('data/'+s.file);if(!r.ok)throw Error('HTTP '+r.status);return rowsFor(s,await r.json())}));rows=result.flatMap(r=>r.status==='fulfilled'?r.value:[]);fail=result.flatMap((r,i)=>r.status==='rejected'?[sources[i].label]:[]);}

const profiles=(await tasteProjection)?.profiles??[];
const q=$('observed-search-query'),market=$('observed-search-market'),host=$('observed-search-results');
const ageLabel=E('label','年代（公表区分）'),age=E('select'),ageNote=E('p',undefined,'digital-note');
age.id='observed-search-age';ageNote.id='observed-age-note';ageNote.setAttribute('aria-live','polite');
for(const value of ['all',...ageBands]){const o=E('option',value==='all'?'指定なし':value+'代');o.value=value;age.append(o)}
ageLabel.append(age);market.parentElement.parentElement.append(ageLabel);
$('observed-search-count').after(ageNote);
const pageSize=40;let page=0;
const pager=E('div',undefined,'digital-controls'),previous=E('button','前の40件'),next=E('button','次の40件'),pageNote=E('span',undefined,'digital-note');
pager.id='observed-search-pagination';previous.id='observed-search-prev';next.id='observed-search-next';pageNote.id='observed-search-page';
previous.type=next.type='button';pager.append(previous,pageNote,next);host.after(pager);
const matrixPanel=E('section',undefined,'observed-relation-panel'),matrixHost=E('div',undefined,'digital-matrix-scroll'),matrixNote=E('p',undefined,'digital-note');
matrixPanel.id='observed-age-matrix';matrixHost.id='observed-age-matrix-content';matrixNote.id='observed-age-matrix-note';
matrixPanel.append(E('h3','年代 × 市場：実名の観測一覧'),E('p','年代を共通の表示軸とし、別々の調査を並べます。同一人物の利用・共同選好ではありません。実名検索や市場指定とは独立し、年代指定だけを反映します。','digital-note'),matrixNote,matrixHost);
pager.after(matrixPanel);
function renderAgeMatrix(){
 const table=E('table',undefined,'digital-matrix'),thead=E('thead'),head=E('tr'),tbody=E('tbody');
 table.setAttribute('aria-label','年代別の実名媒体・ゲーム観測（独立調査）');
 for(const label of ['年代','媒体利用（2024年）','ゲーム・男性（2026年）','ゲーム・女性（2026年）']){const th=E('th',label);th.scope='col';head.append(th)}thead.append(head);table.append(thead,tbody);
 for(const row of ageMarketMatrix(rows,age.value)){
  const tr=E('tr'),th=E('th',row.age+'代');th.scope='row';tr.dataset.age=row.age;tr.append(th);
  for(const cell of row.cells){
   const td=E('td');td.dataset.cohort=cell.id;td.dataset.status=cell.status;td.style.verticalAlign='top';td.style.minWidth='180px';
   if(cell.status!=='observed'){td.append(E('p',cell.status==='outside-scope'?'調査対象外':'未掲載・取得不能（不明）','digital-note'));}
   else{
    const first=cell.observations[0];td.append(E('p',first.base,'digital-note'));
    for(const r of cell.observations){
     const item=E('div');item.dataset.observation=r.names[0];item.style.marginBottom='0.6rem';
     item.append(E('span',r.names.join(' × ')),E('strong',' '+r.value));
     const meter=E('meter');meter.min=0;meter.max=100;meter.value=Number.parseFloat(r.value);meter.setAttribute('aria-label',r.names.join(' × ')+' '+r.metric+' '+r.value);meter.style.display='block';meter.style.width='100%';item.append(meter);td.append(item);
    }
    const link=E('a','元の比較画面へ');link.href='#'+first.section;const detail=E('details');detail.append(E('summary','原典・限界'),E('p',first.limitations));const src=E('a','原典');src.href=first.sourceUrl;detail.append(src);appendAttribution(detail,first);td.append(link,detail);
   }tr.append(td);
  }tbody.append(tr);
 }
 matrixNote.textContent='媒体は年代別の利用率、ゲームは月1回以上家庭用ゲームを遊ぶ男女別回答者の公表上位作品のみ。未掲載作品は0%ではありません。棒はセル内の各公表率で、別調査の割合を合算・比較して人口比を推定しません。';
 matrixHost.replaceChildren(table);
}

function render(){
 const found=searchRows(rows,q.value,market.value,age.value),pages=Math.max(1,Math.ceil(found.length/pageSize));
 page=Math.max(0,Math.min(page,pages-1));const start=page*pageSize,shown=found.slice(start,start+pageSize);
 host.replaceChildren();
 ageNote.textContent=age.value==='all'?'年代の指定は、年代別の公表値がある媒体利用（2024年）とゲーム作品（2026年）を対象にします。':age.value+'代：媒体利用 '+found.filter(r=>r.source==='media').length+'観測／ゲーム作品 '+found.filter(r=>r.source==='game').length+'観測。媒体は年代別調査、ゲームは月1回以上プレイする男女別の上位作品。別年・別標本のため共同選好や同一人物の行動ではありません。70代のゲームは対象外です。';
 $('observed-search-count').textContent=found.length+'観測'+(found.length?'／'+(start+1)+'–'+(start+shown.length)+'件を表示':'／一致なし（未掲載はゼロではありません）')+(fail.length?'／読み込み失敗：'+fail.join('、'):'');
 previous.disabled=page===0;next.disabled=page>=pages-1;pageNote.textContent=(page+1)+' / '+pages+' ページ';pager.hidden=pages===1;pager.style.display=pages===1?'none':'';
 for(const r of shown){
  const item=E('article',undefined,'topology-panel');item.append(E('p',r.sourceLabel+' · '+r.period+' · '+r.metric,'digital-note'),E('h3',r.names.join(' × ')),E('strong',r.value),E('p','分母：'+r.base,'digital-note'));if(r.extra)item.append(E('p',r.extra,'digital-note'));
  const link=E('a','元の比較画面へ');link.href='#'+r.section;
  const detail=E('details');detail.append(E('summary','出典・限界'),E('p',r.limitations));const src=E('a','原典');src.href=r.sourceUrl;detail.append(src);appendAttribution(detail,r);item.append(link);
  if(Object.hasOwn(relationKinds,r.source)&&r.names.length===2&&r.names[0]!==r.names[1]){
   const jump=E('button','関係図で見る');jump.type='button';jump.dataset.relationSource=r.source;
   jump.addEventListener('click',()=>{relationSource.value=r.source;resetRelations(r.names[0]);relationAnchor.focus();});item.append(jump);
  }
  for(const profile of matchingGameProfiles(profiles,r)){
   const jump=E('button','同じ作品の選択仮説を見る');jump.type='button';jump.dataset.tasteProfile=profile.id;
   jump.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('atlas:open-taste-profile',{detail:{id:profile.id}})));
   item.append(jump,E('p','同一作品名の接続のみ。利用理由・共同選好の証明ではありません。','digital-note'));
  }
  item.append(detail);host.append(item);
 }
}
function resetSearch(){page=0;render()}
function renderHobbyMatrix(){
 const host=$('hobby-sns-matrix'),note=$('hobby-sns-note');if(!host)return;
 const groupRows=rows.filter(r=>r.source==='hobby-sns'&&r.names.length===2),services=['X','Instagram','TikTok','Facebook'];
 if(!groupRows.length){note.textContent='データを取得できませんでした。';return}
 const groups=[...new Set(groupRows.map(r=>r.names[0]))],table=E('table',undefined,'digital-matrix'),head=E('tr'),thead=E('thead'),body=E('tbody');
 const first=E('th','最も熱中する趣味');first.scope='col';head.append(first);
 function openAnchor(name){relationSource.value='hobby-sns';resetRelations(name);relationAnchor.focus();$('observed-relation-graph').scrollIntoView({block:'start'})}
 for(const service of services){const th=E('th'),button=E('button',service);button.type='button';button.dataset.hobbyService=service;button.addEventListener('click',()=>openAnchor(service));th.append(button);head.append(th)}thead.append(head);table.append(thead);
 for(const group of groups){const tr=E('tr'),th=E('th'),b=E('button',group);th.scope='row';b.type='button';b.dataset.hobbyGroup=group;b.addEventListener('click',()=>openAnchor(group));th.append(b);tr.append(th);
  for(const service of services){const td=E('td'),r=groupRows.find(r=>r.names[0]===group&&r.names[1]===service);td.dataset.hobby=group;td.dataset.service=service;td.dataset.status=r?'observed':'unknown';if(r){const value=Number.parseFloat(r.value);td.append(E('strong',r.value));const meter=E('meter');meter.min=0;meter.max=100;meter.value=value;meter.style.width='100%';meter.setAttribute('aria-label',group+' '+service+' '+r.value);td.append(meter)}else td.append(E('span','不明','digital-note'));tr.append(td)}body.append(tr)}
 table.append(body);host.replaceChildren(table);
 note.textContent=groupRows.length+'条件率／'+(groups.length*services.length-groupRows.length)+'未取得セル。行・列のボタンで同じ観測を逆方向から探せますが、分母は常に趣味の回答者。全体7946人は各行の分母ではありません。';
}
$('nps-search-button')?.addEventListener('click',()=>{q.value='';market.value='outdoor-visits';age.value='all';resetSearch();renderAgeMatrix();q.focus();$('observed-search').scrollIntoView({block:'start'});});
previous.addEventListener('click',()=>{page--;render()});next.addEventListener('click',()=>{page++;render()});
q.addEventListener('input',resetSearch);market.addEventListener('change',resetSearch);age.addEventListener('change',()=>{resetSearch();renderAgeMatrix()});

const relationSource=$('observed-relation-source'),relationAnchor=$('observed-relation-anchor'),relationHost=$('observed-relation-graph'),relationNote=$('observed-relation-note');
const option=(value,label)=>{const o=E('option',label);o.value=value;return o};
for(const s of sources.filter(s=>Object.hasOwn(relationKinds,s.key)))relationSource.append(option(s.key,s.label+' · '+s.period));
relationSource.value='pokemon';
function renderRelations(){
 const source=relationSource.value,anchor=relationAnchor.value,neighbors=relationNeighbors(rows,source,anchor);
 relationHost.replaceChildren();
 if(!anchor||!neighbors.length){relationNote.textContent=fail.includes(sources.find(s=>s.key===source)?.label)?'このデータ源を読み込めませんでした。':'掲載された直接関係がありません。未掲載はゼロを意味しません。';return;}
 relationNote.textContent=neighbors.length+'件の直接観測。選択したデータ源内のみ。矢印は報告された方向、両側線は組合せを示し、距離・面積・線幅に数値的意味はありません。';
 const graph=E('div',undefined,'observed-relation-map'),hub=E('div',undefined,'observed-relation-hub');
 hub.append(E('small','選択中の実名'),E('strong',anchor));
 const branches=E('div',undefined,'observed-relation-branches');
 for(const n of neighbors){
  const r=n.observation,line=E('article',undefined,'observed-relation-line'),edge=E('div',undefined,'observed-relation-edge'),target=E('div',undefined,'observed-relation-target');
  edge.append(E('span',n.direction==='incoming'?'←':n.direction==='outgoing'?'→':'↔','observed-relation-arrow'),E('strong',r.value),E('small',r.metric));
  const pick=E('button',n.other);pick.type='button';pick.addEventListener('click',()=>{relationAnchor.value=n.other;renderRelations();relationAnchor.focus()});
  target.append(pick,E('p','分母：'+r.base,'digital-note'));if(r.extra)target.append(E('p',r.extra,'digital-note'));
  const detail=E('details');detail.append(E('summary','原典・限界'),E('p',r.limitations));const a=E('a','原典');a.href=r.sourceUrl;detail.append(a);appendAttribution(detail,r);target.append(detail);
  line.append(edge,target);branches.append(line);
 }
 graph.append(hub,branches);relationHost.append(graph);
}
function resetRelations(anchor){const names=relationAnchors(rows,relationSource.value);relationAnchor.replaceChildren(...names.map(n=>option(n,n)));relationAnchor.disabled=!names.length;if(names.includes(anchor))relationAnchor.value=anchor;else if(relationSource.value==='pokemon'&&names.includes('Pokémon GO'))relationAnchor.value='Pokémon GO';renderRelations()}
relationSource.addEventListener('change',()=>resetRelations());relationAnchor.addEventListener('change',renderRelations);resetRelations();render();renderAgeMatrix();renderHobbyMatrix();
