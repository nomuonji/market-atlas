import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../../planning/artifacts/paper-sound-quiz.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const core=script.split('// BEGIN CORE')[1].split('// END CORE')[0];
const api=vm.runInNewContext(core+';({RATE,makeWave,choices,correctAnswer})');
test('textures are deterministic, bounded and distinct; gain scales the signal',()=>{
  const rub=api.makeWave('rub'),fold=api.makeWave('fold'),quiet=api.makeWave('rub',0.5);
  assert.equal(rub.length,Math.round(api.RATE*0.85));
  assert.ok(rub.some(v=>Math.abs(v)>0.01));
  assert.ok(fold.some(v=>Math.abs(v)>0.01));
  assert.ok(rub.every(v=>Number.isFinite(v)&&Math.abs(v)<=0.8));
  assert.ok(rub.some((v,i)=>Math.abs(v-fold[i])>0.01));
  assert.ok(rub.every((v,i)=>Math.abs(v*0.5-quiet[i])<0.00001));
  assert.throws(()=>api.makeWave('missing'));
  assert.throws(()=>api.makeWave('rub',-1));
});
test('answer follows order and buttons expose both variants',()=>{
  assert.equal(api.correctAnswer(api.choices(false)),'a');
  assert.equal(api.correctAnswer(api.choices(true)),'b');
  for(const id of ['sample','a','b','answer-a','answer-b','result','text-clues','audio-status'])
    assert.ok(html.includes('id="'+id+'"'),id);
});
test('answer feedback and text alternative work with swapped order',()=>{
  const nodes=new Map();
  const document={getElementById(id){if(!nodes.has(id))nodes.set(id,{});return nodes.get(id)}};
  vm.runInNewContext(script,{document,location:{search:'?order=ba'},URLSearchParams,window:{}});
  nodes.get('answer-a').onclick();
  assert.match(nodes.get('result').textContent,/もう一度/);
  nodes.get('answer-b').onclick();
  assert.match(nodes.get('result').textContent,/正解/);
  assert.match(nodes.get('text-clues').textContent,/A は短い折れ音/);
});

test('prototype is discoverable through the registry and can be excluded',async()=>{
  const {spawnSync}=await import('node:child_process');
  const run=spawnSync('python3',['-B','-c',`
import sys
sys.path.insert(0,'planning')
from prototypes import select
norm=lambda s:s.lower()
q={'goal':'紙の音当てクイズ','mediaKind':'sound'}
rows=select(q,norm,[])
assert any(r['id']=='jp/paper-sound-quiz' for r in rows)
q['exclude']=['jp/paper-sound-quiz']
assert not select(q,norm,[])
`],{encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
});
