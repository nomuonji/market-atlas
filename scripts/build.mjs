import {readFile} from 'node:fs/promises';import {fileURLToPath} from 'node:url';import {validate} from '../public/model.mjs';import {validateBrief} from '../public/brief-model.mjs';import {assemblePublic,validateCatalog} from './public-release.mjs';
import {validateOutcomes} from '../public/outcomes-model.mjs';
const read=async name=>JSON.parse(await readFile(new URL('../public/data/'+name,import.meta.url),'utf8'));
const [data,brief,catalog,outcomes]=await Promise.all(['romance-jp-v0.1.json','coffee-dripper-choice-jp-v0.1.json','catalog.json','creator-commercial-outcomes-jp-v0.1.json'].map(read));
const errors=[...validate(data),...validateBrief(brief),...validateCatalog(catalog),...validateOutcomes(outcomes)];
if(catalog.datasets.find(d=>d.id===data.market.id)?.version!==data.release||catalog.datasets.find(d=>d.id===brief.id)?.version!==brief.release||catalog.datasets.find(d=>d.id===outcomes.id)?.version!==outcomes.release)errors.push('catalog version mismatch');
if(errors.length)throw Error(errors.join('\n'));
await assemblePublic(fileURLToPath(new URL('../public',import.meta.url)),fileURLToPath(new URL('../dist',import.meta.url)));
console.log('Built research prototype '+catalog.release);
