const sources={maestro:'https://www.bunka.go.jp/seisaku/geijutsubunka/maestro_tieup.html',forest:'https://www.bunka.go.jp/seisaku/geijutsubunka/hitsujitohaganenomori_tieup.html',design:'https://www.bunka.go.jp/koho_hodo_oshirase/hodohappyo/92632601.html'};
export const evidenceLabels={documented:'公表事実',reported:'実施報告',announced:'企画発表'};
export function validateBridges(d){
 const e=[];if(!d||d.id!=='jp-public-cultural-bridges'||d.schemaVersion!==1||d.release!=='0.1.0'||d.checkedAt!=='2026-12-18'||d.terms!=='https://www.mext.go.jp/b_menu/1351168.htm'||!d.attribution||!d.scope||!d.limitations)return ['invalid bridge metadata'];
 if(Object.keys(d.sources??{}).length!==3||Object.entries(sources).some(([k,url])=>d.sources?.[k]?.url!==url||!d.sources[k].period||!d.sources[k].locator))e.push('invalid bridge sources');
 const expected={'maestro-manga':['maestro','documented'],'maestro-music':['maestro','reported'],'forest-performance':['forest','reported'],'forest-talk':['forest','reported'],'design-museum':['design','announced']};
 if(!Array.isArray(d.relations)||d.relations.length!==5||new Set(d.relations.map(r=>r.id)).size!==5||d.relations.some(r=>!expected[r.id]||r.source!==expected[r.id][0]||r.kind!==expected[r.id][1]||!r.from||!r.to||!r.purpose||!r.note||Object.keys(r).some(k=>!['id','purpose','from','to','kind','source','note'].includes(k))))e.push('invalid bridge relations');
 return e;
}
export function bridgeOptions(d,mode){return mode==='purpose'?[...new Set(d.relations.map(r=>r.purpose))]:mode==='name'?[...new Set(d.relations.flatMap(r=>[r.from,r.to]))]:[];}
export function bridgeMatches(d,mode,key,kind='all'){if(!bridgeOptions(d,mode).includes(key)||!['all',...Object.keys(evidenceLabels)].includes(kind))return [];return d.relations.filter(r=>(mode==='purpose'?r.purpose===key:r.from===key||r.to===key)&&(kind==='all'||r.kind===kind));}
