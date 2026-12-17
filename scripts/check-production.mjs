import {validateBridges} from '../public/cultural-bridges-model.mjs';
import {validateMotives} from '../public/human-motives-model.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validate} from '../public/model.mjs';
import {validateBrief} from '../public/brief-model.mjs';
import {validateOutcomes} from '../public/outcomes-model.mjs';
import {validateLeisure} from '../public/leisure-model.mjs';
import {validateTaste} from '../public/taste-model.mjs';
import {validateDigital} from '../public/digital-model.mjs';
import {validatePaths} from '../public/hobby-path-model.mjs';
import {validateMedia} from '../public/media-model.mjs';
import {validateRoutes} from '../public/purchase-route-model.mjs';
import {validateHhkb} from '../public/hhkb-evidence-model.mjs';
import {validateBoardgameAwareness} from '../public/boardgame-awareness-model.mjs';
import {validateGamePlay} from '../public/game-play-model.mjs';
import {validateGameSpending} from '../public/game-spending-model.mjs';
import {validateCrossUse} from '../public/cross-use-model.mjs';
import {validateSvod} from '../public/svod-combinations-model.mjs';
import {validateRetail} from '../public/retail-basket-model.mjs';
import {validateNavigation} from '../public/culture-navigation-model.mjs';
import {validateColoan} from '../public/library-coloan-model.mjs';
import {validateDeveloperOverlap} from '../public/developer-overlap-model.mjs';
import {validateReadingFormats} from '../public/reading-formats-model.mjs';
import {validateRailFlows} from '../public/rail-flow-model.mjs';
import {validateEvModels} from '../public/ev-models-model.mjs';
import {validateCatalog} from './public-release.mjs';
import {sources,rowsFor,encodeObservedIndex,decodeObservedIndex,observedIndexPath,validateNpsVisits,validateHobbySns} from '../public/observed-search-model.mjs';

import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {publicFiles} from './public-release.mjs';

const candidate=process.argv.includes('--candidate');
if(process.argv.slice(2).some(arg=>arg!=='--candidate'))throw Error('unknown verification option');
const productionOrigin='https://market-atlas-eam.pages.dev';
let origin=productionOrigin,server;
if(candidate){
 // Serve the actual assembled allowlist over loopback. This is a candidate
 // HTTP test, not a Cloudflare edge or production-cache test.
 const root=fileURLToPath(new URL('../dist/',import.meta.url));
 const rules=(await readFile(join(root,'_headers'),'utf8')).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 assert.deepEqual(rules,['/*','! Cache-Control','Cache-Control: no-store','X-Robots-Tag: noindex, nofollow'],'candidate header policy changed');
 const allowed=new Set([...publicFiles.filter(p=>p!=='_headers'),observedIndexPath]);
 const types={'.html':'text/html; charset=utf-8','.json':'application/json; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
 server=createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   let path=decodeURIComponent(url.pathname).replace(/^\//,'');
   if(!path||path.endsWith('/'))path+='index.html';
   if(req.method!=='GET'||!allowed.has(path)){res.writeHead(404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end('Not found');return;}
   const body=await readFile(join(root,path));
   const type=types[path.slice(path.lastIndexOf('.'))]??'application/octet-stream';
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});res.end(body);
  }catch(e){res.writeHead(500);res.end('Candidate read failed');}
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 origin='http://127.0.0.1:'+server.address().port;
}
console.log('HTTP_VERIFICATION_MODE='+(candidate?'local-candidate':'production')+' origin='+origin);

const readLocal=async p=>JSON.parse(await readFile(new URL('../public/'+p,import.meta.url),'utf8'));
const checks=[];
async function check(name,fn){try{await fn();checks.push({name,ok:true});}catch(e){checks.push({name,ok:false,error:e.message});}}
async function get(path){const url=new URL(path,origin);assert.equal(url.origin,origin);return fetch(url,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}});}
async function diagnoseExcluded(path,res){const meta=r=>({status:r.status,contentType:r.headers.get('content-type'),age:r.headers.get('age'),cacheStatus:r.headers.get('cf-cache-status'),etag:r.headers.get('etag')});const result={normal:meta(res)};try{const fresh=new URL(path,origin);fresh.searchParams.set('atlas_probe',process.env.GITHUB_RUN_ID+'-'+process.env.GITHUB_RUN_ATTEMPT);const probe=await get(fresh.href);result.cacheBusted=meta(probe);await probe.body?.cancel();}catch(e){result.probeError=e.message}return JSON.stringify(result)}
const catalog=await readLocal('data/catalog.json');
function assertFreshPolicy(res){assert.match(res.headers.get('cache-control')||'',/(?:^|,\s*)no-store(?:\s*,|$)/i,'expected project no-store header');}
import {validatePos} from '../public/pos-baskets-model.mjs';
import {validateCinema} from '../public/cinema-admissions-model.mjs';
import {validateHumanContext} from '../public/human-context-model.mjs';
const validators={'jp-public-cultural-bridges':validateBridges,'jp-human-motives-2024-26':validateMotives,'jp-human-context-2026':validateHumanContext,'jp-hobby-sns-2026':validateHobbySns,'us-nps-visits-2025':validateNpsVisits,'fr-cinema-admissions-2023-25':validateCinema,'idn-pos-baskets-2025':validatePos,'wa-new-ev-title-models-2026':validateEvModels,'gb-rail-authority-flows-2025-26':validateRailFlows,'seattle-reading-formats-2025':validateReadingFormats,'developer-tool-overlap-2026':validateDeveloperOverlap,'jp-romance':validate,'coffee-dripper-choice-jp':validateBrief,'creator-commercial-outcomes-jp':validateOutcomes,'jp-leisure-participation':validateLeisure,'public-taste-space-jp':validateTaste,'jp-digital-behavior-2025':validateDigital,'named-hobby-paths-jp':validatePaths,'jp-named-media-2024':validateMedia,'jp-short-video-purchase-routes-2026':validateRoutes,'hhkb-choice-evidence-jp':validateHhkb,'jp-boardgame-awareness-2025':validateBoardgameAwareness,'jp-named-game-play-2026':validateGamePlay,'jp-game-spending-choice-2026':validateGameSpending,'jp-pokemon-cross-use-2021':validateCrossUse,'jp-svod-combinations-2023':validateSvod,'uk-retail-copurchase-2010-11':validateRetail,'jp-culture-navigation-2026-06':validateNavigation,'fi-library-coloan-2016-17':validateColoan};
try{await Promise.all([
 check('/'+observedIndexPath,async()=>{const res=await get('/'+observedIndexPath);assert.equal(res.status,200);assertFreshPolicy(res);assert.match(res.headers.get('content-type')||'',/application\/json/i);const actual=await res.json();const local=(await Promise.all(sources.map(async s=>rowsFor(s,await readLocal('data/'+s.file))))).flat();assert.deepEqual(actual,encodeObservedIndex(local));assert.deepEqual(decodeObservedIndex(actual),local);}),
 ...['/','/coffee/','/outcomes/'].map(path=>check(path,async()=>{const res=await get(path);assert.equal(res.status,200);assertFreshPolicy(res);assert.match(res.headers.get('content-type')||'',/text\/html/i);const html=await res.text();assert.match(html,/<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i);assert.match(html,/Market Atlas/i);if(path==='/'){assert.match(html,/data\/catalog\.json/);assert.match(html,/id="taste-space"/);assert.match(html,/id="human-context"/);assert.match(html,/id="human-motives"/);assert.match(html,/id="cultural-bridges"/);assert.match(html,/src="cultural-bridges\.mjs"/);assert.match(html,/src="human-motives\.mjs"/);assert.match(html,/src="human-context\.mjs"/);assert.match(html,/src="taste\.mjs"/);assert.match(html,/id="digital-behavior"/);assert.match(html,/src="digital\.mjs"/);assert.match(html,/id="named-media"/);assert.match(html,/src="media\.mjs"/);assert.match(html,/id="purchase-routes"/);assert.match(html,/id="taste-topology"/);assert.match(html,/id="named-evidence-search"/);assert.match(html,/id="boardgame-awareness"/);assert.match(html,/id="named-game-play"/);assert.match(html,/id="game-spending"/);assert.match(html,/id="cross-use"/);assert.match(html,/id="svod-combinations"/);assert.match(html,/id="retail-basket"/);assert.match(html,/id="retail-holdout-results"/);assert.match(html,/id="developer-overlap-matrix"/);assert.match(html,/id="reading-formats-chart"/);assert.match(html,/id="rail-flow-chart"/);assert.match(html,/id="ev-chart"/);assert.match(html,/id="pos-pairs"/);assert.match(html,/id="cinema-chart"/);assert.match(html,/id="observed-search"/);assert.match(html,/id="observed-relation-graph"/);assert.match(html,/id="taste-coverage-section"/);assert.match(html,/id="culture-navigation"/);assert.match(html,/id="navigation-graph"/);assert.match(html,/id="library-coloan"/);assert.match(html,/src="culture-navigation\.mjs"/);assert.match(html,/src="observed-search\.mjs"/);assert.match(html,/src="retail-basket\.mjs"/);assert.match(html,/src="cross-use\.mjs"/);}if(path==='/outcomes/')assert.match(html,/creator-commercial-outcomes-jp-v0\.2\.json/);})),
 ...['catalog.json',...catalog.datasets.map(d=>d.path)].map(name=>check('/data/'+name,async()=>{const res=await get('/data/'+name);assert.equal(res.status,200);assertFreshPolicy(res);assert.match(res.headers.get('content-type')||'',/application\/json/i);const data=await res.json();assert.deepEqual(data,await readLocal('data/'+name));const entry=catalog.datasets.find(d=>d.path===name);assert.deepEqual(name==='catalog.json'?validateCatalog(data):validators[entry.id](data),[]);})),
 ...['/scripts/build.mjs','/README.md','/_headers','/data/creator-commercial-outcomes-jp-v0.1.json','/data/nonexistent-private-probe.json','/data/public-taste-space-jp-v0.1.json','/data/public-taste-space-jp-v0.2.json','/data/public-taste-space-jp-v0.3.json','/data/named-hobby-paths-jp-v0.1.json'].map(path=>check(path,async()=>{const res=await get(path);if(res.status!==404){const diagnostic=await diagnoseExcluded(path,res);await res.body?.cancel();assert.fail('unexpected status for excluded path (including soft 404): '+diagnostic)}await res.body?.cancel();}))
]);
for(const result of checks)console.log(JSON.stringify(result));
if(checks.some(c=>!c.ok))process.exitCode=1;
}finally{if(server)await new Promise(resolve=>server.close(resolve));}
