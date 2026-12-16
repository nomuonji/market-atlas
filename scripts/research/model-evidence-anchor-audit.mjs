import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const normalize=s=>s.normalize('NFKC').trim().toLowerCase();
const files=Object.freeze({
 spec:['coffee-dripper-choice-jp-v0.1.json',d=>d.entities.map(e=>e.name)],
 commercial:['creator-commercial-outcomes-jp-v0.2.json',d=>d.records.flatMap(r=>[r.product,...r.actions.flatMap(a=>[a.actor,a.target])])],
 hobby:['named-hobby-paths-jp-v0.2.json',d=>d.cases.flatMap(c=>c.nodes.map(n=>n.label))],
 hhkb:['hhkb-choice-evidence-jp-v0.1.json',d=>d.connections.flatMap(c=>[c.from,c.to])],
 board:['jp-boardgame-awareness-2025-v0.1.json',d=>d.observations.map(o=>o.name)],
 media:['jp-named-media-2024-v0.1.json',d=>d.services.map(o=>o.label)],
 pokemon:['jp-pokemon-cross-use-2021-v0.1.json',d=>[...d.cohorts.map(c=>c.label),...d.targets.map(t=>t.label)]],
 svod:['jp-svod-combinations-2023-v0.1.json',d=>Object.values(d.services)],
 game:['jp-named-game-play-2026-v0.1.json',d=>d.titles.map(t=>t.name)],
 navigation:['jp-culture-navigation-2026-06-v0.1.json',d=>d.pairs.flatMap(p=>[p.from,p.to])],
 coloan:['fi-library-coloan-2016-17-v0.1.json',d=>[...d.clusters,...d.authorLists].flatMap(c=>c.members)]
});
export async function loadPublicAnchors(keys=Object.keys(files)){
 const out=[];
 for(const key of [...new Set(keys)]){
  if(!Object.hasOwn(files,key))throw Error('unknown source key');
  const [file,extract]=files[key],d=JSON.parse(await readFile(new URL('../../public/data/'+file,import.meta.url),'utf8'));
  const names=extract(d);
  if(!Array.isArray(names)||names.some(n=>typeof n!=='string'||!n.trim()))throw Error('invalid public anchor names');
  out.push({key,file,names:[...new Set(names)]});
 }
 return out;
}
// A normalized exact string match is a candidate for identity review, not
// proof of same product variant, audience, event, or a validated consumer model.
export function auditModel(m,sources){
 const g=m?.definition?.marketGraph;
 if(typeof m?.id!=='string'||typeof m?.version!=='string'||!Array.isArray(g?.entities)||!Array.isArray(g?.cases))throw Error('invalid model');
 const ids=new Set();for(const e of g.entities){if(typeof e.id!=='string'||typeof e.name!=='string'||!e.name.trim()||ids.has(e.id))throw Error('invalid entity');ids.add(e.id);}
 for(const c of g.cases){if(!Array.isArray(c.steps)||c.steps.some(s=>!ids.has(s.entity)))throw Error('unresolved case entity');}
 const matched=new Set(),links=[];
 for(const s of sources){
  if(typeof s.key!=='string'||!Array.isArray(s.names)||s.names.some(n=>typeof n!=='string'||!n.trim()))throw Error('invalid source');
  const publicNames=new Map();for(const name of s.names){const k=normalize(name);if(!publicNames.has(k))publicNames.set(k,name);}
  for(const e of g.entities){
   const name=publicNames.get(normalize(e.name));if(name===undefined)continue;
   matched.add(e.id);
   // No private source URLs, case text, personal identifiers or unmatched names.
   links.push({source:s.key,publicName:name,caseCount:g.cases.filter(c=>c.steps.some(a=>a.entity===e.id)).length,status:'EXACT_LABEL_CANDIDATE'});
  }
 }
 return {modelId:m.id,version:m.version,entities:g.entities.length,cases:g.cases.length,matchedEntities:matched.size,sourceLinks:links.length,links};
}
export async function run(argv){
 const paths=argv.filter(x=>!x.startsWith('--')),sourceArg=argv.find(x=>x.startsWith('--sources='));
 if(!paths.length||argv.some(x=>x.startsWith('--')&&!x.startsWith('--sources=')))throw Error('usage: node scripts/research/model-evidence-anchor-audit.mjs [--sources=spec,media] /private/model.json ...');
 const sources=await loadPublicAnchors(sourceArg?sourceArg.slice(10).split(','):undefined),models=[];
 for(const path of paths){const raw=JSON.parse(await readFile(path,'utf8'));models.push(auditModel(raw.model??raw,sources));}
 return {status:'internal_research_only',sources:sources.map(({key,file})=>({key,file})),models,limitations:'Exact labels are candidates only. No entity alias merging, rates, case joining, audience overlap, or population inference. Private input and output must not be published.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{console.log(JSON.stringify(await run(process.argv.slice(2)),null,2));}catch{console.error('Anchor audit failed: invalid input, source, or arguments. No private data printed.');process.exitCode=1;}
}
