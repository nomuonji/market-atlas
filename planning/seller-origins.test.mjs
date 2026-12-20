import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cli=fileURLToPath(new URL('./cli/main.mjs',import.meta.url))
const query=(...args)=>JSON.parse(execFileSync(process.execPath,[cli,...args],{encoding:'utf8'})).items
test('seller evidence is distinct from buyer accounts',()=>{
 const all=query('--sellers')
 assert.equal(new Set(all.map(r=>r.name)).size,all.length)
 for(const r of all){
  assert.ok(r.urls.length && r.urls.every(u=>new URL(u).protocol==='https:'))
  assert.ok(r.limit && r.channel && r.outcome && r.locator)
  assert.ok(['inquiry','usage','orders','sales','profit'].includes(r.stage))
 }
 assert.equal(query('--sellers','stage=profit','レンタルなんもしない人').length,0)
 assert.equal(query('--sellers','stage=profit','Bingo')[0].name,'Bingo Card Creator')
 assert.equal(query('--sellers','贈答','ＲＥＤＤＩＴ')[0].name,'Potato Parcel')
 assert.ok(query('--motives','買い直し').some(x=>x.name==='遺影の作り直し'))
})
