import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {validateCatalog} from '../../scripts/public-release.mjs';

const artifact='planning/artifacts/meal-cleanup.html';
const html=readFileSync(artifact,'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const core=scripts[0][1].split('// BEGIN CORE')[1].split('// END CORE')[0];
const {createSession,transition,presentation,scenes}=new Function(core+';return {createSession,transition,presentation,scenes}')();
function query(extra={}){
  const r=spawnSync(process.execPath,['planning/cli/main.mjs'],{
    input:JSON.stringify({schema:1,mode:'create',market:'JP',purpose:'acquisition',goal:'自炊の片付けを選ぶ参加型',limit:3,...extra}),
    encoding:'utf8',env:{...process.env,PLANNING_DB:'',PLANNING_SNAPSHOT:''}
  });
  assert.equal(r.status,0,r.stderr+r.stdout);return JSON.parse(r.stdout);
}
test('both versions use the same facts with the cue order changed',()=>{
  const a=presentation('first','baseline','ab'),b=presentation('first','cleanup','ab');
  assert.equal(a[0].primary,'12分');assert.equal(b[0].primary,'洗い物 3点');
  assert.deepEqual(a.map(({id,time,wash,items})=>({id,time,wash,items})),b.map(({id,time,wash,items})=>({id,time,wash,items})));
  assert.deepEqual(presentation('first','cleanup','ba').map(o=>o.id),['b','a']);
  assert.deepEqual(presentation('transfer','baseline','ab'),presentation('transfer','cleanup','ab'));
  for(const options of Object.values(scenes))for(const o of options)assert.equal(o.items.length,o.wash);
  assert.equal(scripts.length,1);assert.doesNotThrow(()=>new Function(scripts[0][1]));
});
test('transfer requires a first choice and is included in the completion record',()=>{
  let s=createSession('cleanup','ba');
  assert.throws(()=>transition(s,{type:'choose',id:'a'},1));
  s=transition(s,{type:'start'},10);
  assert.throws(()=>transition(s,{type:'choose',id:'x'},11));
  s=transition(s,{type:'choose',id:'b'},15);
  assert.equal(s.phase,'reveal');
  assert.throws(()=>transition(s,{type:'choose',id:'a'},16));
  s=transition(s,{type:'continue'},20);
  s=transition(s,{type:'choose',id:'a'},35);
  assert.deepEqual([s.phase,s.first,s.transfer,s.elapsed],['done','b','a',25]);
  assert.throws(()=>transition(s,{type:'continue'},36));
});
test('the real planning CLI links the study to the scoped survey and honors exclusions',()=>{
  const result=query(),study=result.prototypes.find(x=>x.id==='jp/meal-cleanup');
  assert.ok(study);assert.equal(study.effect,'unmeasured');assert.ok(study.artifacts.includes(artifact));
  assert.ok(!query({exclude:['jp/meal-cleanup']}).prototypes.some(x=>x.id==='jp/meal-cleanup'));
  const item=query({jpFilter:{rowId:'cleanup'}}).japan.find(x=>x.id==='jp/one-bowl-dinner');
  assert.ok(item);assert.equal(item.atlas.row.value,30.8);
  assert.equal(item.atlas.context.survey.n,1000);
  assert.equal(item.evidence.status,'unmeasured');assert.equal(item.evidence.value,null);
  const catalog=JSON.parse(readFileSync('public/data/catalog.json','utf8'));
  assert.deepEqual(validateCatalog(catalog),[]);
});
