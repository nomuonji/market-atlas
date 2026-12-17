import {sources,rowsFor,searchRows,ageBands,relationKinds,relationAnchors,relationNeighbors,observedIndexPath,decodeObservedIndex} from './observed-search-model.mjs';
const $=id=>document.getElementById(id),E=(tag,t,cls)=>{const el=document.createElement(tag);if(t!==undefined)el.textContent=t;if(cls)el.className=cls;return el};
function appendAttribution(detail,r){if(!r.attribution)return;detail.append(E('p',r.attribution,'digital-note'));for(const [label,url] of [[r.licenseLabel??(r.source==='rail'?'OGL 3.0':'ODbL 1.0'),r.licenseUrl],['DbCL 1.0',r.contentsLicenseUrl],['独立集計JSON',r.datasetFile?'data/'+r.datasetFile:null]].filter(([,url])=>url)){const a=E('a',label);a.href=url;const line=E('p');line.append(a);detail.append(line)}}
let rows,fail=[];
try{const res=await fetch(observedIndexPath);if(!res.ok)throw Error('HTTP '+res.status);rows=decodeObservedIndex(await res.json());}catch{const result=await Promise.allSettled(sources.map(async s=>{const r=await fetch('data/'+s.file);if(!r.ok)throw Error('HTTP '+r.status);return rowsFor(s,await r.json())}));rows=result.flatMap(r=>r.status==='fulfilled'?r.value:[]);fail=result.flatMap((r,i)=>r.status==='rejected'?[sources[i].label]:[]);}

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
  item.append(detail);host.append(item);
 }
}
function resetSearch(){page=0;render()}
previous.addEventListener('click',()=>{page--;render()});next.addEventListener('click',()=>{page++;render()});
q.addEventListener('input',resetSearch);market.addEventListener('change',resetSearch);age.addEventListener('change',resetSearch);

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
relationSource.addEventListener('change',()=>resetRelations());relationAnchor.addEventListener('change',renderRelations);resetRelations();render();
