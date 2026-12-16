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
import {validateCatalog} from './public-release.mjs';

const origin='https://market-atlas-eam.pages.dev';
const readLocal=async p=>JSON.parse(await readFile(new URL('../public/'+p,import.meta.url),'utf8'));
const checks=[];
async function check(name,fn){try{await fn();checks.push({name,ok:true});}catch(e){checks.push({name,ok:false,error:e.message});}}
async function get(path){const url=new URL(path,origin);assert.equal(url.origin,origin);return fetch(url,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}});}
const catalog=await readLocal('data/catalog.json');
const validators={'jp-romance':validate,'coffee-dripper-choice-jp':validateBrief,'creator-commercial-outcomes-jp':validateOutcomes,'jp-leisure-participation':validateLeisure,'public-taste-space-jp':validateTaste,'jp-digital-behavior-2025':validateDigital,'named-hobby-paths-jp':validatePaths,'jp-named-media-2024':validateMedia};
await Promise.all([
 ...['/','/coffee/','/outcomes/'].map(path=>check(path,async()=>{const res=await get(path);assert.equal(res.status,200);assert.match(res.headers.get('content-type')||'',/text\/html/i);const html=await res.text();assert.match(html,/<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i);assert.match(html,/Market Atlas/i);if(path==='/'){assert.match(html,/data\/catalog\.json/);assert.match(html,/id="taste-space"/);assert.match(html,/src="taste\.mjs"/);assert.match(html,/id="digital-behavior"/);assert.match(html,/src="digital\.mjs"/);assert.match(html,/id="named-media"/);assert.match(html,/src="media\.mjs"/);}if(path==='/outcomes/')assert.match(html,/creator-commercial-outcomes-jp-v0\.2\.json/);})),
 ...['catalog.json',...catalog.datasets.map(d=>d.path)].map(name=>check('/data/'+name,async()=>{const res=await get('/data/'+name);assert.equal(res.status,200);assert.match(res.headers.get('content-type')||'',/application\/json/i);const data=await res.json();assert.deepEqual(data,await readLocal('data/'+name));const entry=catalog.datasets.find(d=>d.path===name);assert.deepEqual(name==='catalog.json'?validateCatalog(data):validators[entry.id](data),[]);})),
 ...['/scripts/build.mjs','/README.md','/data/creator-commercial-outcomes-jp-v0.1.json','/data/nonexistent-private-probe.json','/data/public-taste-space-jp-v0.1.json'].map(path=>check(path,async()=>{const res=await get(path);assert.equal(res.status,404,'unexpected status for excluded path (including soft 404)');await res.body?.cancel();}))
]);
for(const result of checks)console.log(JSON.stringify(result));
if(checks.some(c=>!c.ok))process.exitCode=1;
