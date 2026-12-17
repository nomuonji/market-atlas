import {validateDeveloperOverlap,groupNames} from './developer-overlap-model.mjs';
import {validateRailFlows} from './rail-flow-model.mjs';
import {validateReadingFormats,formats,labels,formatShare} from './reading-formats-model.mjs';
import {validateEvModels} from './ev-models-model.mjs';
import {validatePos,posPair} from './pos-baskets-model.mjs';
import {validateCinema} from './cinema-admissions-model.mjs';
export function validateNpsVisits(d){
 const errors=[],c=d?.coverage;
 if(d?.schemaVersion!==1||d.id!=='us-nps-visits-2025'||d.release!=='0.1.0'||d.year!==2025||d.source?.url!=='https://www.nps.gov/orgs/1207/03-13-26-2025-visitation-statsitics.htm'||d.source?.licenseUrl!=='https://home.nps.gov/aboutus/disclaimer.htm'||!d.source?.attribution?.includes('No claim to original U.S. Government works.')||!d.limitations)errors.push('invalid NPS metadata');
 if(c?.reportingUnits!==406||c.totalVisits!==323014305||c.listedUnits!==19||c.listedVisits!==131134664)errors.push('invalid NPS coverage');
 if(!Array.isArray(d?.rows)||d.rows.length!==19)return [...errors,'invalid NPS rows'];
 const validRank=n=>n===null||Number.isInteger(n)&&n>=1&&n<=10;
 if(d.rows.some(r=>typeof r?.name!=='string'||!r.name||!Number.isSafeInteger(r.visits)||r.visits<=0||!validRank(r.allRank)||!validRank(r.npRank)||(r.allRank===null&&r.npRank===null))||new Set(d.rows.map(r=>r.name)).size!==19)return [...errors,'invalid NPS row'];
 for(const key of ['allRank','npRank']){
  const ranked=d.rows.filter(r=>r[key]!==null).sort((a,b)=>a[key]-b[key]);
  if(ranked.length!==10||ranked.some((r,i)=>r[key]!==i+1||(i>0&&r.visits>ranked[i-1].visits)))errors.push('invalid NPS ranking '+key);
 }
 if(d.rows.filter(r=>r.allRank!==null&&r.npRank!==null).length!==1||d.rows.reduce((n,r)=>n+r.visits,0)!==c?.listedVisits)errors.push('invalid NPS deduplication or total');
 return errors;
}
export function validateHobbySns(d){
 const errors=[],expected=['X','Instagram','TikTok','Facebook'];
 if(d?.schemaVersion!==1||d.id!=='jp-hobby-sns-2026'||d.release!=='0.1.0'||d.survey?.n!==7946||d.survey?.groupN!==null||d.survey?.grouping!=='最も熱中している趣味（単一回答）'||d.source?.url!=='https://www.moba-ken.jp/project/service/20260817.html'||d.source?.licenseUrl!=='https://www.moba-ken.jp/term/'||!d.source?.attribution?.includes('NTTドコモ モバイル社会研究所')||!d.limitations)errors.push('invalid hobby SNS metadata');
 const valid=r=>r&&Object.keys(r).length===4&&expected.every(k=>Object.hasOwn(r,k)&&(r[k]===null||Number.isFinite(r[k])&&r[k]>=0&&r[k]<=100));
 if(JSON.stringify(d?.services)!==JSON.stringify(expected)||!valid(d?.overall)||!Array.isArray(d?.groups)||d.groups.length!==9||d.groups.some(g=>!g.id||!g.label||!valid(g.rates))||new Set(d.groups.map(g=>g.id)).size!==9)return [...errors,'invalid hobby SNS groups'];
 if(Object.values(d.overall).filter(v=>v!==null).length!==3||d.groups.flatMap(g=>Object.values(g.rates)).filter(v=>v!==null).length!==12)errors.push('unexpected published cell coverage');
 return errors;
}
export const sources=Object.freeze([
 {key:'hobby-sns',file:'jp-hobby-sns-2026-v0.1.json',section:'hobby-sns',label:'趣味別SNS利用',period:'2026-02',market:'hobby-media'},
 {key:'nps',file:'us-nps-visits-2025-v0.1.json',section:'nps-visits',label:'米国公園・文化施設の来訪実績',period:'2025',market:'outdoor-visits'},
 {key:'cinema',file:'fr-cinema-admissions-2023-25-v0.1.json',section:'cinema-admissions',label:'映画館入場実績（フランス）',period:'2023–25',market:'cinema'},
 {key:'pos',file:'idn-pos-baskets-2025-v0.1.json',section:'pos-baskets',label:'飲食店POSの注文・併買',period:'2025-01–09',market:'food-beverage'},
 {key:'ev',file:'wa-new-ev-title-models-2026-v0.1.json',section:'ev-models',label:'新車EV名義取引',period:'2026-01–10',market:'automotive'},
 {key:'rail',file:'gb-rail-authority-flows-2025-26-v0.1.json',section:'rail-flows',label:'地域間鉄道移動',period:'2025–26',market:'mobility'},
 {key:'reading',file:'seattle-reading-formats-2025-v0.1.json',section:'reading-formats',label:'書籍の媒体別貸出',period:'2025',market:'books'},
 {key:'developer',file:'developer-tool-overlap-2026-v0.1.json',section:'developer-overlap',label:'開発技術の共同利用',period:'2026',market:'developer'},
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
 case 'hobby-sns':{if(validateHobbySns(d).length)throw Error('invalid hobby SNS data');const meta={attribution:d.source.attribution,licenseUrl:d.source.licenseUrl,licenseLabel:d.source.licenseLabel,datasetFile:s.file};const baseline=d.services.filter(k=>d.overall[k]!==null).map(k=>({...make([k],'全体SNS利用率',p(d.overall[k]),'全国15〜59歳男女 7946人（Web割付標本）','趣味別の条件率ではない'),...meta}));return [...baseline,...d.groups.flatMap(g=>d.services.filter(k=>g.rates[k]!==null).map(k=>({...make([g.label,k],'最も熱中する趣味別SNS利用率',p(g.rates[k]),g.label+'が最も熱中する趣味の回答者（人数不明、全体7946人）','趣味→SNSの条件率。逆向きの趣味構成比・併用・購入ではない'),...meta})))];}
 case 'nps':{if(validateNpsVisits(d).length)throw Error('invalid NPS visits');return d.rows.map(r=>({...make([r.name],'年間レクリエーション来訪回数',r.visits+'回',d.coverage.totalVisits+'回（2025年・NPS全406報告単位）',(100*r.visits/d.coverage.totalVisits).toFixed(2)+'%（全来訪回数に対する構成比）／全管理単位順位 '+(r.allRank??'未掲載')+'／National Park指定順位 '+(r.npRank??'未掲載')+'。人数・共同訪問ではない'),attribution:d.source.attribution,licenseUrl:d.source.licenseUrl,licenseLabel:d.source.licenseLabel,datasetFile:s.file}));}
 case 'cinema':{if(validateCinema(d).length)throw Error('invalid cinema admissions');const meta={attribution:d.source.attribution,licenseUrl:d.source.licenseUrl,licenseLabel:'Licence Ouverte / Open Licence',datasetFile:s.file};return d.years.flatMap(y=>y.rows.map(r=>({...make([r.title],'年別映画館入場回数',r.admissions+'回',y.listedAdmissions+'回（フランス・'+y.year+'年の掲載'+y.listedFilms+'作品）',p(100*r.admissions/y.listedAdmissions)+'・年内順位 '+r.rank+'位／公開日 '+r.releaseDate+'／国籍（原典表記） '+r.nationalitySource+'。人数・全市場シェア・共同鑑賞ではない'),period:String(y.year),observationYear:y.year,...meta})));}
 case 'pos':{if(validatePos(d).length)throw Error('invalid POS baskets');const n=d.coverage.eligibleReceipts,meta={attribution:d.source.attribution,licenseUrl:d.source.licenseUrl,licenseLabel:'CC BY 4.0',datasetFile:s.file},base=n+'正額レシート（インドネシア3店舗）';return [...d.marginals.map(r=>({...make([r.name],'商品別注文頻度',r.receipts+'件',base,(100*r.receipts/n).toFixed(2)+'%・購入者数ではない'),...meta})),...d.pairs.map(r=>{const x=posPair(d,r);return {...make([r.a,r.b],'同一レシート内併買',r.joint+'件',base,r.a+'→'+r.b+' '+(100*x.aToB).toFixed(2)+'%（'+r.aReceipts+'件）／'+r.b+'→'+r.a+' '+(100*x.bToA).toFixed(2)+'%（'+r.bReceipts+'件）／lift '+x.lift.toFixed(2)+'（独立性比較、推薦効果は不明）'),...meta}})];}
 case 'ev':{if(validateEvModels(d).length)throw Error('invalid EV title models');return d.models.map(r=>({...make([r.make+' '+r.model],r.type+'の新車初回名義取引',r.count+'件',r.type+'全対象 '+d.coverage.totals[r.type]+'件（米国ワシントン州）',p(100*r.count/d.coverage.totals[r.type])+'・30件未満の車種グループは非掲載。購入者数・販売・共同選好ではない'),attribution:d.source.attribution,licenseUrl:d.source.licenseUrl,datasetFile:s.file}));}
 case 'rail':{if(validateRailFlows(d).length)throw Error('invalid rail flows');return d.pairs.map(r=>({...make([r.a,r.b],'両方向合計の鉄道移動推計',r.journeys+'回','2025–26年間・自治体間の選定56組（非負19,154組中）','方向・人数・観光目的・購入・構成比は不明'),attribution:d.source.attribution,licenseUrl:d.source.licenseUrl,datasetFile:s.file}));}
 case 'reading':{if(validateReadingFormats(d).length)throw Error('invalid reading formats');return d.works.flatMap(w=>formats.map(k=>({...make([w.title,w.author],labels[k]+'の貸出構成比',p(100*formatShare(w,k)),w.total+'回（選定3媒体）',labels[k]+' '+w.counts[k]+'回・人数や共同選好ではない'),attribution:'Seattle Public Library / City of Seattle — Public Domain',datasetFile:s.file})));}
 case 'developer':{if(validateDeveloperOverlap(d).length)throw Error('invalid developer overlap');return d.groups.flatMap(g=>g.pairs.map(r=>({...make([r.a,r.b],'過去1年の同一回答内利用',r.joint+'人',groupNames[g.a]+'×'+groupNames[g.b]+' 両設問回答 '+g.n+'人',r.a+'→'+r.b+' '+p(100*r.joint/r.aCount)+'（'+r.aCount+'人）／'+r.b+'→'+r.a+' '+p(100*r.joint/r.bCount)+'（'+r.bCount+'人）'),attribution:d.source.attribution,licenseUrl:d.source.licenseUrl,contentsLicenseUrl:d.source.contentsLicenseUrl,datasetFile:s.file})));}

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
const cinemaNormalize=s=>normalize(s).normalize('NFKD').replace(/\p{Diacritic}/gu,'');
// Published adult age labels only. These independent studies have different populations.
// This is an observation filter, not an individual persona or a cross-study join.
export const ageBands=Object.freeze(['20','30','40','50','60','70']);
export function observationAgeBand(row){
 const pattern=row.source==='media'?/^(20|30|40|50|60|70)代 /:row.source==='game'?/^(?:男性|女性)(20|30|40|50|60)代 /:null;
 return pattern?.exec(row.base)?.[1]??null;
}
export function searchRows(rows,q='',market='all',age='all'){const tokens=normalize(q).split(' ').filter(Boolean);return rows.filter(r=>{if(market!=='all'&&r.market!==market)return false;if(age!=='all'&&(!ageBands.includes(age)||observationAgeBand(r)!==age))return false;if(r.source==='cinema'){const hay=cinemaNormalize(r.names.join(' ')+' '+r.observationYear);return tokens.every(t=>hay.includes(cinemaNormalize(t)));}return tokens.every(t=>normalize(r.names.join(' ')+(['reading','ev'].includes(r.source)?' '+r.metric:'')).includes(t));})}

// The age label is a presentation key only, never a join of respondents.
// Keep each source/sex cohort's original observations, including its denominator.
export function ageMarketMatrix(rows,age='all'){
 const columns=[{id:'media',source:'media'},{id:'game-men',source:'game',sex:'男性'},{id:'game-women',source:'game',sex:'女性'}];
 return ageBands.filter(b=>age==='all'||age===b).map(b=>({age:b,cells:columns.map(c=>{
  const observations=rows.filter(r=>r.source===c.source&&observationAgeBand(r)===b&&(!c.sex||r.base.startsWith(c.sex+b+'代 ')));
  return {id:c.id,status:observations.length?'observed':c.source==='game'&&b==='70'?'outside-scope':'unknown',observations};
 })}));
}

// Each edge is a single reported pair from one source. No cross-study join,
// inferred reverse rate, similarity metric, or clique expansion.
export const relationKinds=Object.freeze({'hobby-sns':'directed',pokemon:'directed',svod:'undirected',retail:'undirected',pos:'undirected',navigation:'directed',developer:'undirected',rail:'undirected'});
export function directRelationRows(rows,source){if(!Object.hasOwn(relationKinds,source))return [];return rows.filter(r=>r.source===source&&r.names.length===2&&r.names[0]!==r.names[1])}
export function relationAnchors(rows,source){return [...new Set(directRelationRows(rows,source).flatMap(r=>r.names))].sort((a,b)=>a.localeCompare(b,'ja'))}
export function relationNeighbors(rows,source,anchor){return directRelationRows(rows,source).flatMap(r=>{
 const index=r.names.indexOf(anchor);if(index<0)return [];
 return [{other:r.names[1-index],direction:relationKinds[source]==='undirected'?'undirected':index===0?'outgoing':'incoming',observation:r}];
})}

/* Public search projection: one source-group header and compact tuples.
   Only existing public rows are encoded; no internal models or inferred relations. */
export const observedIndexPath='data/observed-search-index-v1.json';
export function encodeObservedIndex(rows){
 const groups=sources.map(s=>{
  const list=rows.filter(r=>r.source===s.key);
  if(!list.length)throw Error('missing public source '+s.key);
  const keys=[...new Set(list.flatMap(r=>Object.keys(r)))];
  const common={},columns=[];
  for(const k of keys){if(list.every(r=>Object.hasOwn(r,k)&&JSON.stringify(r[k])===JSON.stringify(list[0][k])))common[k]=list[0][k];else columns.push(k)}
  return {source:s.key,common,columns,rows:list.map(r=>columns.map(k=>Object.hasOwn(r,k)?r[k]:null))};
 });
 if(groups.reduce((n,g)=>n+g.rows.length,0)!==rows.length)throw Error('unknown public source');
 return {schemaVersion:1,observationCount:rows.length,groups};
}
export function decodeObservedIndex(index){
 if(index?.schemaVersion!==1||!Array.isArray(index.groups)||index.groups.length!==sources.length)throw Error('invalid search index');
 const allowed=new Set(['source','section','sourceLabel','period','market','names','metric','value','base','extra','limitations','sourceUrl','attribution','licenseUrl','licenseLabel','contentsLicenseUrl','datasetFile','observationYear']);
 const seen=new Set(),rows=[];
 for(const g of index.groups){
  const s=sources.find(s=>s.key===g?.source);
  if(!s||seen.has(g.source)||!g.common||typeof g.common!=='object'||Array.isArray(g.common)||!Array.isArray(g.columns)||!Array.isArray(g.rows)||!g.rows.length)throw Error('invalid source group');
  const keys=[...Object.keys(g.common),...g.columns];
  if(new Set(keys).size!==keys.length||keys.some(k=>!allowed.has(k)))throw Error('invalid index columns');
  seen.add(g.source);
  for(const tuple of g.rows){
   if(!Array.isArray(tuple)||tuple.length!==g.columns.length)throw Error('invalid index tuple');
   const row={...g.common};g.columns.forEach((k,i)=>{if(tuple[i]!==null)row[k]=tuple[i]});
   if(row.source!==s.key||row.market!==s.market||row.section!==s.section||!Array.isArray(row.names)||!row.names.length||row.names.some(n=>typeof n!=='string'||!n)||['period','metric','value','base','sourceUrl'].some(k=>typeof row[k]!=='string'||!row[k])||!(typeof row.limitations==='string'&&row.limitations.length>0||Array.isArray(row.limitations)&&row.limitations.length>0&&row.limitations.every(v=>typeof v==='string'&&v.length>0)))throw Error('invalid observation');
   rows.push(row);
  }
 }
 if(rows.length!==index.observationCount)throw Error('index count mismatch');
 return rows;
}
