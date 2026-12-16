import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {validateBrief} from '../public/brief-model.mjs';
const d=JSON.parse(await readFile(new URL('../public/data/coffee-dripper-choice-jp-v0.1.json',import.meta.url),'utf8'));
test('valid manufacturer-only decision brief',()=>assert.deepEqual(validateBrief(d),[]));
for(const [name,mutate] of [['invented conversion',x=>x.unknown.purchaseRate=1],['missing source',x=>x.entities[0].sourceId='missing'],['unapproved record field',x=>x.entities[0].privateProfile='test'],['unresolved decision',x=>x.decisions[0].optionIds=['missing']],['false observed decision',x=>x.decisions[0].status='OBSERVED'],['external source',x=>x.sources[0].url='https://example.invalid/private']])test(name,()=>{const x=structuredClone(d);mutate(x);assert.ok(validateBrief(x).length)});

test('filter reference must resolve',()=>{const x=structuredClone(d);x.entities[0].filterSourceId='missing';assert.ok(validateBrief(x).length)});
