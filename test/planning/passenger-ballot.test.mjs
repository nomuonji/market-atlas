import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const html=readFileSync('planning/artifacts/passenger-ballot.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const core=script.split('// BEGIN CORE')[1].split('// END CORE')[0];
const {initial,step,record}=new Function(core+';return {initial,step,record}')();
test('ballot rejects invalid sequences and keeps comparison variant',()=>{
 for(const variant of ['scene','label']){
  let s=initial(variant);
  assert.throws(()=>record(s));
  assert.throws(()=>step(s,{type:'answer',id:'b'}));
  assert.throws(()=>step(s,{type:'vote',id:'z'}));
  s=step(s,{type:'vote',id:'a'});
  s=step(s,{type:'answer',id:'b'});
  assert.deepEqual(record(s),{schema:1,variant,choice:'a',answer:'b',correct:true});
  assert.throws(()=>step(s,{type:'answer',id:'a'}));
 }
 assert.throws(()=>initial('unknown'));
 assert.doesNotThrow(()=>new Function(script));
});
test('prototype is found by participation request and can be excluded',()=>{
 function query(extra={}){
  const r=spawnSync(process.execPath,['planning/cli/main.mjs'],{input:JSON.stringify({schema:1,mode:'create',market:'JP',purpose:'acquisition',goal:'車内展示の投票を使う参加型企画',mediaKind:'participation',...extra}),encoding:'utf8',env:{...process.env,PLANNING_DB:'',PLANNING_SNAPSHOT:''}});
  assert.equal(r.status,0,r.stderr+r.stdout);return JSON.parse(r.stdout).prototypes;
 }
 const item=query().find(x=>x.id==='jp/passenger-ballot');
 assert.ok(item);assert.equal(item.effect,'unmeasured');
 assert.ok(!query({exclude:[item.id]}).some(x=>x.id===item.id));
 assert.ok(!query({mediaKind:'sound'}).some(x=>x.id===item.id));
});
