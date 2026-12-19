import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const q={schema:1,mode:'create',goal:'嫉妬'}
function call(input,db='',code=0){
  const env={...process.env,PLANNING_WRITE:'1',PLANNING_DB:db}
  delete env.PLANNING_SNAPSHOT
  const r=spawnSync(process.execPath,['planning/cli/main.mjs'],{input:JSON.stringify(input),env,encoding:'utf8'})
  assert.equal(r.status,code,r.stderr+r.stdout)
  return JSON.parse(r.stdout)
}
function pool(t){
  const dir=mkdtempSync(join(tmpdir(),'market-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return join(dir,'pool.db')
}
test('reverse lookup and falsifiable fictional scene',()=>{
  const r=call({...q,goal:'rank1'})
  assert.equal(r.status,'partial')
  assert.equal(r.items[0].market,'people-ig')
  assert.ok(r.items[0].counter && r.items[0].probe)
  assert.equal(call({...q,exclude:['rank2']}).status,'empty')
  call({...q,mode:'review'},'',2)
})
test('cursor conflict, restart, feedback and restore',t=>{
  const db=pool(t)
  call({op:'seed',base:0},db)
  const f={topic:'嫉妬',revision:2,cursor:'page2',next_question:'年齢',next_source:'別資料'}
  call({op:'append',base:1,frontier:[f]},db)
  call({op:'append',base:1},db,2)
  assert.equal(call({...q,mode:'research'},db).resume[0].cursor,'page2')
  const entry={output:'script',version:'1',market:'people-ig',pair:'rank',verdict:'reject',reason:'説明過多',views:0}
  call({op:'feedback',base:2,entry},db)
  const h=call(q,db).items[0].history[0]
  assert.equal(h.reason,'説明過多')
  assert.ok(!('views' in h))
  call({op:'restore',base:3,version:1},db)
  assert.deepEqual(call(q,db).items[0].history,[])
})
test('restricted evidence, receipt and payment checks',t=>{
  const db=pool(t)
  const records=['atlas','buzz','pool'].map((owner,i)=>({id:'r'+i,owner,rev:'1',family:owner,at:'2026-01-01',locator:'p1',rights:'internal',note:'例',basis:'observed'}))
  const pairs=[{id:'p',a:'r1',b:'r2',difference:'順番',limits:'広告不明'}]
  const links=[{market:'r0',pair:'p',tags:['嫉妬'],scene:'食卓',hypothesis:'競争',alternative:'習慣',counter:'一人でも同じ',probe:'人数',decision:'順序',hook:'一人分'}]
  const put=base=>({op:'replace',base,snapshot:{records,pairs,links}})
  call(put(0),db)
  assert.equal(call(q,db).status,'partial')
  records[1].receipt='proof'
  call(put(1),db)
  assert.equal(call(q,db).status,'complete')
  records[1].rights='blocked'
  call(put(2),db)
  assert.equal(call(q,db).status,'empty')
  records[2].metric='revenue'
  call(put(3),db,2)
  assert.equal(call(q,db).version,3)
})
