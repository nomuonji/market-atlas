import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateRomanceAudience,selectRomanceDecision} from '../public/romance-audience-model.mjs';
const data=JSON.parse(readFileSync(new URL('../public/data/romance-audience-jp-v0.1.json',import.meta.url)));
test('source scope and reference integrity',()=>{
  assert.deepEqual(validateRomanceAudience(data),[]);
  const bad=structuredClone(data);bad.decisions[0].evidenceIds=['missing'];
  assert.ok(validateRomanceAudience(bad).length);
  const wrong=structuredClone(data);wrong.observations[0].sourceId='bridalnet-price';
  assert.ok(validateRomanceAudience(wrong).length);
  const duplicate=structuredClone(data);duplicate.sources.push(duplicate.sources[0]);
  assert.ok(validateRomanceAudience(duplicate).length);
});
test('selection depends on exact scene and intent; no inferred sales route',()=>{
  assert.equal(selectRomanceDecision(data,'contact-initiation','observe').intent,'observe');
  assert.equal(selectRomanceDecision(data,'contact-initiation','compare'),null);
  assert.equal(selectRomanceDecision(data,'unknown','observe'),null);
  assert.equal(selectRomanceDecision(data,'service-choice','compare').intent,'compare');
  assert.notEqual(selectRomanceDecision(data,'payment-change','converse').content,
    selectRomanceDecision(data,'budget-control','converse').content);
});
test('an invalid model cannot be selected',()=>{
  const bad=structuredClone(data);bad.observations[0].value=101;
  assert.throws(()=>selectRomanceDecision(bad,'payment-change','converse'));
});

import {spawnSync} from 'node:child_process';
test('planning uses the selected scene and refuses an incompatible intent',()=>{
  function run(intent) {
    const env={...process.env};delete env.PLANNING_DB;delete env.PLANNING_SNAPSHOT;
    const r=spawnSync('node',['planning/cli/main.mjs'],{encoding:'utf8',env,
      input:JSON.stringify({schema:1,mode:'create',market:'JP',goal:'恋人の連絡',romanceScene:'contact-initiation',romanceIntent:intent})});
    assert.equal(r.status,0,r.stderr || r.stdout);
    return JSON.parse(r.stdout).romanceAudience;
  }
  const selected=run('observe');
  assert.equal(selected.decision.id,'contact-initiation');
  assert.ok(selected.evidence.every(e=>e.source.url && e.observation.limits));
  assert.equal(run('compare').status,'UNKNOWN');
});
