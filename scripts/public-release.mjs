import {readFile,mkdir,copyFile,rm,lstat,readdir} from 'node:fs/promises';
import {join,dirname} from 'node:path';
export const publicFiles=Object.freeze(['human-context.mjs','human-context-model.mjs','data/jp-human-context-2026-v0.1.json','data/jp-hobby-sns-2026-v0.1.json','data/us-nps-visits-2025-v0.1.json','cinema-admissions.mjs','cinema-admissions-model.mjs','data/fr-cinema-admissions-2023-25-v0.1.json','pos-baskets.mjs','pos-baskets-model.mjs','data/idn-pos-baskets-2025-v0.1.json','ev-models.mjs','ev-models-model.mjs','data/wa-new-ev-title-models-2026-v0.1.json','rail-flow.mjs','rail-flow-model.mjs','data/gb-rail-authority-flows-2025-26-v0.1.json','reading-formats.mjs','reading-formats-model.mjs','data/seattle-reading-formats-2025-v0.1.json','developer-overlap.mjs','developer-overlap-model.mjs','data/developer-tool-overlap-2026-v0.1.json',"library-coloan.mjs","library-coloan-model.mjs","data/fi-library-coloan-2016-17-v0.1.json","culture-navigation.mjs","culture-navigation-model.mjs","data/jp-culture-navigation-2026-06-v0.1.json","observed-search.mjs","observed-search-model.mjs","retail-basket.mjs","retail-basket-model.mjs","data/uk-retail-copurchase-2010-11-v0.1.json","svod-combinations.mjs","svod-combinations-model.mjs","data/jp-svod-combinations-2023-v0.1.json","cross-use.mjs","cross-use-model.mjs","data/jp-pokemon-cross-use-2021-v0.1.json","game-spending.mjs","game-spending-model.mjs","data/jp-game-spending-choice-2026-v0.1.json","game-play.mjs","game-play-model.mjs","data/jp-named-game-play-2026-v0.1.json","boardgame-awareness.mjs","boardgame-awareness-model.mjs","data/jp-boardgame-awareness-2025-v0.1.json","hhkb-evidence-model.mjs","data/hhkb-choice-evidence-jp-v0.1.json","purchase-routes.mjs","purchase-route-model.mjs","data/jp-short-video-purchase-routes-2026-v0.1.json","_headers","media.mjs","media-model.mjs","data/jp-named-media-2024-v0.1.json","hobby-path-model.mjs","data/named-hobby-paths-jp-v0.2.json","digital.mjs","digital-model.mjs","data/jp-digital-behavior-2025-v0.1.json","taste.mjs","taste-model.mjs","data/public-taste-space-jp-v0.4.json","atlas.mjs","leisure-model.mjs","data/jp-leisure-participation-v0.1.json","index.html","404.html","style.css","app.mjs","model.mjs","brief-model.mjs","coffee/index.html","coffee/brief.mjs","data/romance-jp-v0.1.json","data/coffee-dripper-choice-jp-v0.1.json","data/catalog.json","outcomes/index.html","outcomes/outcomes.mjs","outcomes-model.mjs","data/creator-commercial-outcomes-jp-v0.2.json"]);
export function validateCatalog(c){
 const errors=[];
 if(c.schemaVersion!==1||c.status!=='research_prototype'||!Array.isArray(c.datasets))return ['invalid catalog'];
 const ids=new Set(),paths=new Set();
 for(const d of c.datasets){
  if(!d.id||ids.has(d.id)||paths.has(d.path)||!d.version||!d.title||!d.usage||!d.limitations||!['official_survey_summary','manufacturer_specification','interested_company_report','editorial_hypothesis','observed_transaction_aggregate','observed_navigation_aggregate','observed_colending_cluster','observed_survey_overlap','observed_checkout_aggregate','observed_mobility_estimate','observed_admissions_aggregate'].includes(d.evidence)||!publicFiles.includes('data/'+d.path)||d.path==='catalog.json')errors.push('invalid dataset '+d.id);
  ids.add(d.id);paths.add(d.path);
 }
 const expected=publicFiles.filter(p=>p.startsWith('data/')&&p!=='data/catalog.json').map(p=>p.slice(5));
 if(expected.some(p=>!paths.has(p))||paths.size!==expected.length)errors.push('catalog coverage mismatch');
 return errors;
}
export async function assemblePublic(source,dest){
 // Check inputs before touching the current build. Reject symlink inputs/parents.
 for(const path of publicFiles){const seg=path.split('/');let at=source;for(let i=0;i<seg.length;i++){at=join(at,seg[i]);const st=await lstat(at);if(st.isSymbolicLink()||(i===seg.length-1?!st.isFile():!st.isDirectory()))throw Error('invalid public input '+path);}}
 await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});
 for(const path of publicFiles){const out=join(dest,path);await mkdir(dirname(out),{recursive:true});await copyFile(join(source,path),out);}
}
