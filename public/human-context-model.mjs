// Published aggregate observations only. A shared topic is not a shared denominator.
const media=['X','Instagram','TikTok','Facebook'];
export function validateHumanContext(d){
 const e=[];
 const keys=(o,k)=>o&&Object.keys(o).sort().join('|')===k.slice().sort().join('|');
 const rate=v=>v===null||Number.isFinite(v)&&v>=0&&v<=100;
 if(!d||d.id!=='jp-human-context-2026'||d.release!=='0.1.0'||d.schemaVersion!==1||!d.attribution?.includes('NTTドコモ モバイル社会研究所')||d.licenseUrl!=='https://www.moba-ken.jp/term/'||!d.limitations)e.push('invalid context metadata');
 const defs={ict:[7775,'https://www.moba-ken.jp/project/service/20260727.html'],info:[7279,'https://www.moba-ken.jp/project/lifestyle/20260629.html'],role:[1267,'https://www.moba-ken.jp/project/service/20260212.html']};
 if(!keys(d?.sources,Object.keys(defs))||Object.entries(defs).some(([k,[n,url]])=>d.sources[k].n!==n||d.sources[k].url!==url||!d.sources[k].scope||!d.sources[k].period||!d.sources[k].locator))e.push('invalid context sources');
 if(!Array.isArray(d?.metrics)||d.metrics.length!==6||new Set(d.metrics).size!==6)return [...e,'invalid metrics'];
 for(const [k,n,known] of [['counts',3,18],['hobbies',8,12]]){
  const a=d[k];if(!Array.isArray(a)||a.length!==n||new Set(a.map(x=>x.id)).size!==n||a.some(x=>!x.label||!Array.isArray(x.rates)||x.rates.length!==6||!x.rates.every(rate))||a.flatMap(x=>x.rates).filter(v=>v!==null).length!==known)e.push('invalid '+k);
 }
 if(!Array.isArray(d.information)||d.information.length!==9||new Set(d.information.map(x=>x[0])).size!==9||d.information.some(x=>!x[0]||!rate(x[1])||x[1]===null))e.push('invalid information');
 if(!Array.isArray(d.roles)||d.roles.length!==6||new Set(d.roles.map(x=>x.name)).size!==6||d.roles.some(x=>!x.name||!x.connection||!rate(x.view)||!rate(x.post))||d.roles.flatMap(x=>[x.view,x.post]).filter(v=>v!==null).length!==5)e.push('invalid roles');
 return e;
}
export function groupOptions(d,sns){
 const map=new Map();
 for(const g of [...sns.groups,...d.hobbies]){
  if(map.has(g.id)&&map.get(g.id)!==g.label)throw Error('unverified hobby label match '+g.id);
  map.set(g.id,g.label);
 }
 return [...d.counts.map(g=>({id:'count:'+g.id,label:g.label})),...[...map].map(([id,label])=>({id:'hobby:'+id,label}))];
}
const row=(label,value)=>({label,value:value??null});
const panel=(title,source,base,rows)=>({title,source,base,rows});
export function groupPanels(d,sns,id){
 const g=groupOptions(d,sns).find(g=>g.id===id);if(!g)return [];
 const [type,key]=id.split(':');
 const ict=(type==='count'?d.counts:d.hobbies).find(x=>x.id===key);
 const s=type==='hobby'?sns.groups.find(x=>x.id===key):null;
 const base=key==='all'&&type==='count'?'全スマートフォン利用者7775人':'該当する群の人数は未取得（調査分析対象7775人）';
 return [panel('スマートフォンで利用するサービス',d.sources.ict,base,d.metrics.map((m,i)=>row(m,ict?.rates[i]))),...(type==='hobby'?[panel('実名SNSの利用（趣味別）',{url:sns.source.url,period:sns.period,n:sns.survey.n,scope:sns.survey.scope},'該当趣味が最も熱中する趣味の人（人数不明、調査全体7946人）',media.map(m=>row(m,s?.rates[m])))]:[])];
}
export function marketOptions(d,sns){return [...d.metrics.map((m,i)=>({id:'ict:'+i,label:m})),...[...new Set([...media,...d.information.map(x=>x[0]),...d.roles.map(x=>x.name)])].map(m=>({id:'media:'+m,label:m}))]}
export function marketPanels(d,sns,id){
 if(!marketOptions(d,sns).some(x=>x.id===id))return [];
 if(id.startsWith('ict:')){const i=Number(id.slice(4));return [panel('趣味の個数別の利用率',d.sources.ict,'各群の分母は別（全スマートフォン利用者7775人、群人数不明）',d.counts.map(g=>row(g.label,g.rates[i]))),panel('最も熱中する趣味別の利用率',d.sources.ict,'各趣味群の人数は未取得',d.hobbies.map(g=>row(g.label,g.rates[i])))]}
 const m=id.slice(6),info=d.information.find(x=>x[0]===m),role=d.roles.find(x=>x.name===m);
 const out=[];
 if(media.includes(m))out.push(panel('趣味別のSNS利用率',{url:sns.source.url,period:sns.period,n:sns.survey.n,scope:sns.survey.scope},'分母は各趣味群（人数不明）であり、SNS利用者の趣味構成ではない',sns.groups.map(g=>row(g.label,g.rates[m]))));
 out.push(panel(m==='特に該当なし'?'趣味の情報源に該当なし':'趣味の情報源としての利用',d.sources.info,'趣味のある人7279人・主な情報源（複数回答）',[row(m,info?.[1])]));
 if(!role)return out;
 out.push(panel('閲覧・視聴（メッセージ含む）',d.sources.role,'別調査の全1267人',[row(m,role?.view)]));
 out.push({...panel('閲覧者のうち発信する割合',d.sources.role,'当該媒体の閲覧者（人数未取得）',[row(m,role?.post)]),connection:role?.connection??null});
 return out;
}
