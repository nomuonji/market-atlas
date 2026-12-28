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
test('relocation panel observations retain their denominators and remain background',()=>{
  const source=data.sources.find(s=>s.id==='jilpt-tenkin-2024');
  assert.equal(source.kind,'panel_study');
  const rows=data.observations.filter(o=>o.sourceId===source.id);
  assert.deepEqual(rows.map(o=>o.n),[84,99]);
  assert.ok(rows.every(o=>o.kind==='OBSERVED' && o.limits));
  const selected=selectRomanceDecision(data,'career-reciprocity','converse');
  assert.equal(selected.status,'HYPOTHESIS');
  assert.notEqual(selected.content,selectRomanceDecision(data,'career-after-move','converse').content);
  assert.equal(selectRomanceDecision(data,'career-reciprocity','compare'),null);
  const bad=structuredClone(data);bad.observations.find(o=>o.sourceId===source.id).kind='REPORTED';
  assert.ok(validateRomanceAudience(bad).length);
  const impossible=structuredClone(data);impossible.observations.find(o=>o.sourceId===source.id).value=101;
  assert.ok(validateRomanceAudience(impossible).length);
});

import {spawnSync} from 'node:child_process';
test('planning uses the selected scene and refuses an incompatible intent',()=>{
  function run(intent, scene='contact-initiation') {
    const env={...process.env};delete env.PLANNING_DB;delete env.PLANNING_SNAPSHOT;
    const r=spawnSync('node',['planning/cli/main.mjs'],{encoding:'utf8',env,
      input:JSON.stringify({schema:1,mode:'create',market:'JP',goal:'恋人の連絡',romanceScene:scene,romanceIntent:intent})});
    assert.equal(r.status,0,r.stderr || r.stdout);
    return JSON.parse(r.stdout).romanceAudience;
  }
  const selected=run('observe');
  assert.equal(selected.decision.id,'contact-initiation');
  assert.ok(selected.evidence.every(e=>e.source.url && e.observation.limits));
  assert.equal(run('compare').status,'UNKNOWN');
  const relocation=run('converse','career-reciprocity');
  assert.equal(relocation.decision.id,'career-reciprocity');
  assert.ok(relocation.evidence.some(e=>e.source.id==='jilpt-tenkin-2024'));
  assert.equal(run('observe','career-reciprocity').status,'UNKNOWN');
});

test('payment disclosure does not infer a request or a purchase route',()=>{
  const scene=selectRomanceDecision(data,'payment-disclosure','observe');
  assert.equal(scene.status,'HYPOTHESIS');
  assert.notEqual(scene.content,selectRomanceDecision(data,'payment-change','converse').content);
  assert.equal(selectRomanceDecision(data,'payment-disclosure','compare'),null);
});

test('age preferences remain separate from observed married couples',()=>{
  const scene=selectRomanceDecision(data,'age-preference-reciprocity','observe');
  assert.equal(scene.status,'HYPOTHESIS');
  assert.equal(selectRomanceDecision(data,scene.id,'compare'),null);
  const observations=scene.evidenceIds.map(id=>data.observations.find(o=>o.id===id));
  assert.deepEqual(observations.map(o=>[o.value,o.n]),[[17.4,2444],[27.8,9394]]);
  assert.ok(observations.every(o=>o.kind==='REPORTED' && o.limits.includes('希望')));
  assert.equal(data.sources.find(s=>s.id===observations[0].sourceId).kind,'publisher_report');
});

test('disclosure discomfort has no invented survey or purchase evidence',()=>{
  const scene=selectRomanceDecision(data,'experience-disclosure','observe');
  assert.deepEqual(scene.evidenceIds,[]);
  assert.equal(selectRomanceDecision(data,scene.id,'compare'),null);
  assert.ok(scene.limit.includes('未確認'));
});

test('payment framing keeps public viewpoints distinct from money survey evidence',()=>{
  const scene=selectRomanceDecision(data,'payment-framing','observe');
  assert.equal(selectRomanceDecision(data,scene.id,'compare'),null);
  assert.deepEqual(scene.evidenceIds,['ibj-money-concern']);
  assert.ok(scene.evidenceRole.includes('直接測っていない'));
  assert.notEqual(scene.content,selectRomanceDecision(data,'payment-change','converse').content);
});

test('wedding ritual roles separates an illustrative interview from measured evidence',()=>{
  const scene=selectRomanceDecision(data,'wedding-ritual-roles','converse');
  assert.equal(scene.status,'HYPOTHESIS');
  assert.equal(selectRomanceDecision(data,scene.id,'compare'),null);
  assert.deepEqual(scene.evidenceIds,[]);
  assert.ok(scene.evidenceRole.includes('https://wasedalinks.com/interview/1132/'));
  assert.ok(scene.limit.includes('測っていない'));
  const catalog=JSON.parse(readFileSync(new URL('../public/data/catalog.json',import.meta.url)));
  assert.equal(catalog.datasets.find(d=>d.id===data.id).version,data.release);
});

test('surname administration and identity remain separate unmeasured accounts',()=>{
  const scene=selectRomanceDecision(data,'surname-identity-and-administration','converse');
  assert.equal(scene.status,'HYPOTHESIS');
  assert.equal(selectRomanceDecision(data,scene.id,'observe'),null);
  assert.deepEqual(scene.evidenceIds,[]);
  assert.ok(scene.evidenceRole.includes('https://gakusei-kichi.com/?p=51938'));
  assert.ok(scene.evidenceRole.includes('https://www.fnn.jp/articles/-/661712?display=full'));
  assert.ok(scene.limit.includes('測定しておらず'));
  const catalog=JSON.parse(readFileSync(new URL('../public/data/catalog.json',import.meta.url)));
  assert.equal(catalog.datasets.find(d=>d.id===data.id).version,data.release);
});

test('phone use and private messages require purpose and timing to be distinguished',()=>{
  const scene=selectRomanceDecision(data,'partner-phone-privacy-and-consent','converse');
  assert.equal(scene.status,'HYPOTHESIS');
  assert.equal(selectRomanceDecision(data,scene.id,'compare'),null);
  assert.deepEqual(scene.evidenceIds,[]);
  for(const url of ['https://note.com/sonomanma22/n/naf1700be27ad',
    'https://news.mynavi.jp/article/housekeeping-62/',
    'https://note.com/fufu_saikochiku/n/n5c091a303383']) assert.ok(scene.evidenceRole.includes(url));
  assert.ok(scene.limit.includes('測定していない'));
  const surname=selectRomanceDecision(data,'surname-identity-and-administration','converse');
  assert.deepEqual(surname.evidenceIds,[]);
  const catalog=JSON.parse(readFileSync(new URL('../public/data/catalog.json',import.meta.url)));
  assert.equal(catalog.datasets.find(d=>d.id===data.id).version,data.release);
});
