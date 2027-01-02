import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

const artifact='planning/artifacts/last-reservation.html';
const html=readFileSync(artifact,'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const core=script.split('// BEGIN CORE')[1].split('// END CORE')[0];
const {createSession,transition,resultRecord}=new Function(core+';return {createSession,transition,resultRecord}')();
function query(extra={}) {
  const r=spawnSync(process.execPath,['planning/cli/main.mjs'],{
    input:JSON.stringify({schema:1,mode:'create',market:'JP',purpose:'acquisition',
      goal:'飲食店の予約キャンセルを4コマ漫画で説明する企画',mediaKind:'image',...extra}),
    encoding:'utf8',env:{...process.env,PLANNING_DB:'',PLANNING_SNAPSHOT:''}
  });
  assert.equal(r.status,0,r.stderr+r.stdout);
  return JSON.parse(r.stdout);
}
test('both comic versions contain exactly the same panels, in different orders',()=>{
  const figures=id=>{
    const article=html.match(new RegExp('<article id="'+id+'"[^>]*>([\\s\\S]*?)<\\/article>'))?.[1];
    assert.ok(article,id+' article exists');
    return [...article.matchAll(/<figure[\s\S]*?<\/figure>/g)].map(m=>m[0].replace(/<span>\d+<\/span>/,'<span>#</span>'));
  };
  const comic=figures('comic'),baseline=figures('baseline');
  assert.equal(comic.length,4);assert.equal(baseline.length,4);
  assert.deepEqual(comic,[baseline[3],...baseline.slice(0,3)]);
  for(const panel of comic) assert.match(panel,/<svg[^>]+role="img"[^>]+aria-label=/);
  assert.doesNotThrow(()=>new Function(script));
});
test('transfer cannot be answered before reading or completed twice',()=>{
  let s=createSession('comic',100);
  assert.throws(()=>transition(s,{type:'answer',id:'b'},110));
  assert.throws(()=>resultRecord(s));
  s=transition(s,{type:'next'},120);
  assert.throws(()=>transition(s,{type:'answer',id:'x'},121));
  assert.throws(()=>transition(s,{type:'answer',id:'b'},119));
  s=transition(s,{type:'answer',id:'b'},145);
  assert.deepEqual(resultRecord(s),{schema:1,variant:'comic',answer:'b',correct:true,elapsedMs:45,completed:true});
  assert.throws(()=>transition(s,{type:'answer',id:'a'},146));
  let wrong=transition(transition(createSession('baseline',0),{type:'next'},1),{type:'answer',id:'a'},2);
  assert.equal(resultRecord(wrong).correct,false);
});
test('the real CLI finds the image prototype only for matching requests',()=>{
  const item=query().prototypes.find(x=>x.id==='jp/last-reservation');
  assert.ok(item);assert.equal(item.kind,'image');assert.equal(item.effect,'unmeasured');
  assert.deepEqual(item.artifacts,[artifact]);
  assert.ok(item.references.some(x=>x.url==='https://www.synchro-food.co.jp/news/press/7131'));
  assert.ok(!query({exclude:['jp/last-reservation']}).prototypes.some(x=>x.id===item.id));
  assert.ok(!query({mediaKind:'sound'}).prototypes.some(x=>x.id===item.id));
  assert.ok(!query({goal:'陶芸の展示を音声で紹介する企画'}).prototypes.some(x=>x.id===item.id));
});
