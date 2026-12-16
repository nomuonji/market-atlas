export const sources=Object.freeze([
 {key:'coloan',file:'fi-library-coloan-2016-17-v0.1.json',section:'library-coloan',label:'共同貸出クラスタ',period:'2016–17',market:'books'},
 {key:'navigation',file:'jp-culture-navigation-2026-06-v0.1.json',section:'culture-navigation',label:'文化横断の閲覧遷移',period:'2026-06',market:'culture-navigation'},
 {key:'pokemon',file:'jp-pokemon-cross-use-2021-v0.1.json',section:'cross-use',label:'作品・媒体の併用',period:'2021',market:'game-media'},
 {key:'svod',file:'jp-svod-combinations-2023-v0.1.json',section:'svod-combinations',label:'有料動画サービス',period:'2023',market:'video'},
 {key:'retail',file:'uk-retail-copurchase-2010-11-v0.1.json',section:'retail-basket',label:'英国小売の併買',period:'2010–11',market:'retail'},
 {key:'game',file:'jp-named-game-play-2026-v0.1.json',section:'named-game-play',label:'実名ゲームのプレイ',period:'2026',market:'game'},
 {key:'media',file:'jp-named-media-2024-v0.1.json',section:'named-media',label:'実名媒体利用',period:'2024',market:'media'}
]);
const p=v=>v.toFixed(1)+'%';
export function rowsFor(s,d){
 const make=(names,metric,value,base,extra='')=>({source:s.key,section:s.section,sourceLabel:s.label,period:s.period,market:s.market,names,metric,value,base,extra,limitations:d.limitations,sourceUrl:d.source.url});
 switch(s.key){
 case 'coloan':return [...d.clusters,...d.authorLists].flatMap(c=>c.members.map(n=>make([n],'公表クラスタ・著者表の所属',c.label,'ヴァンター市立図書館の研究（個別分母不明）','直接の併貸相手・人数・率は不明')));

 case 'navigation':return d.pairs.map(r=>make([r.from.replaceAll('_',' '),r.to.replaceAll('_',' ')],'方向付きリンク遷移',r.transitions+'回',r.publishedOutgoingLinkTransitions+'公開出リンク遷移','閲覧遷移のみ・嗜好や共同選好ではない'));

 case 'pokemon':return d.observations.map(o=>{const a=d.cohorts.find(c=>c.id===o.base),b=d.targets.find(t=>t.id===o.target);return make([a.label,b.label],'方向付き媒体・作品併用',p(o.rate),a.label+' 利用者（人数不明）','逆方向未観測')});
 case 'svod':return d.groups.flatMap(g=>g.rows.map(r=>make(r.services.map(k=>d.services[k]),g.exactly===2?'2サービスの組合せ':'単独サービス構成',p(r.rate),'ちょうど'+g.exactly+'種類利用する'+g.n+'人')));
 case 'retail':return d.pairs.map(r=>{const a=d.products[r.a],b=d.products[r.b];return make([a.label,b.label],'同一注文内併買',r.jointOrders+'注文',d.coverage.eligibleInvoices+'対象注文','A→B '+p(100*r.jointOrders/a.orders)+'（'+a.orders+'注文）／B→A '+p(100*r.jointOrders/b.orders)+'（'+b.orders+'注文）')});
 case 'game':return d.cohorts.flatMap(c=>c.reported.map(r=>make([d.titles.find(t=>t.id===r.titleId).name],'プレイ率',p(r.rate),c.label+' '+c.n+'人（対象ゲーム利用者）','併遊・購買は不明')));
 case 'media':return d.cohorts.flatMap(c=>d.services.filter(s=>Number.isFinite(c.rates[s.id])).map(s=>make([s.label],'媒体利用率',p(c.rates[s.id]),c.label+' '+c.n+'人','併用は不明')));
 default:throw Error('unknown source');
 }
}
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
export function searchRows(rows,q='',market='all'){const tokens=normalize(q).split(' ').filter(Boolean);return rows.filter(r=>(market==='all'||r.market===market)&&tokens.every(t=>normalize(r.names.join(' ')).includes(t)))}

// Each edge is a single reported pair from one source. No cross-study join,
// inferred reverse rate, similarity metric, or clique expansion.
export const relationKinds=Object.freeze({pokemon:'directed',svod:'undirected',retail:'undirected',navigation:'directed'});
export function directRelationRows(rows,source){if(!Object.hasOwn(relationKinds,source))return [];return rows.filter(r=>r.source===source&&r.names.length===2&&r.names[0]!==r.names[1])}
export function relationAnchors(rows,source){return [...new Set(directRelationRows(rows,source).flatMap(r=>r.names))].sort((a,b)=>a.localeCompare(b,'ja'))}
export function relationNeighbors(rows,source,anchor){return directRelationRows(rows,source).flatMap(r=>{
 const index=r.names.indexOf(anchor);if(index<0)return [];
 return [{other:r.names[1-index],direction:relationKinds[source]==='undirected'?'undirected':index===0?'outgoing':'incoming',observation:r}];
})}
