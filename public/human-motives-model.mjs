const media=['X','Instagram','TikTok','Facebook'];
export function validateMotives(d){
 const e=[];if(!d||d.id!=='jp-human-motives-2024-26'||d.release!=='0.1.0'||d.schemaVersion!==1||!d.attribution?.includes('NTTドコモ モバイル社会研究所')||d.licenseUrl!=='https://www.moba-ken.jp/term/'||!d.limitations)return ['invalid metadata'];
 const sources={motives:[6962,'20250929'],friends:[3936,'20241209'],entry:[7279,'20261019']};
 if(Object.entries(sources).some(([k,[n,p]])=>d.sources?.[k]?.n!==n||d.sources[k].url!=='https://www.moba-ken.jp/project/lifestyle/'+p+'.html'||!d.sources[k].base||!d.sources[k].period||!d.sources[k].locator))e.push('invalid sources');
 if(!Array.isArray(d.relations)||d.relations.length!==8||new Set(d.relations.map(r=>r.id)).size!==8||d.relations.some(r=>!r.id||!r.condition||!media.includes(r.media)||!['motives','friends'].includes(r.source)||!r.finding||Object.hasOwn(r,'rate')))e.push('invalid qualitative relations');
 const rate=x=>Number.isFinite(x)&&x>=0&&x<=100;
 if(!Array.isArray(d.entry)||d.entry.length!==4||new Set(d.entry.map(r=>r.label)).size!==4||d.entry.some(r=>!rate(r.start)||!(r.solo===null||rate(r.solo)))||d.entry.filter(r=>r.solo===null).length!==1||!rate(d.soloOverall))e.push('invalid entry rates');
 return e;
}
export function motiveOptions(d,direction){if(!['condition','media'].includes(direction))return [];return [...new Set(d.relations.map(r=>r[direction]))];}
export function motiveMatches(d,direction,key){if(!motiveOptions(d,direction).includes(key))return [];return d.relations.filter(r=>r[direction]===key);}
