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

test('pair search retains contrary reports and separate source locators',()=>{
 const all=query('--pairs')
 assert.equal(new Set(all.map(x=>x.id)).size,all.length)
 for(const r of all){
  assert.ok(r.promise && r.buyer && r.contrast && r.limit && r.locator && r.buyerLocator && r.contrastLocator)
  assert.notEqual(r.buyerLocator,r.contrastLocator)
  assert.ok([r.url,r.reviewUrl].every(u=>new URL(u).protocol==='https:'))
 }
 assert.equal(query('--pairs','匿名','署名')[0].id,'potato')
 assert.equal(query('--pairs','匿名','十三回忌').length,0)
 assert.equal(query('--pairs','体型')[0].id,'shed')
})

test('cover decisions separate spend, intent and returning to DIY',()=>{
 const covers=(...terms)=>query('--cover-decisions',...terms)
 assert.ok(covers('Kindle','decision=diy').some(r=>r.observed.includes('1冊目')))
 assert.ok(covers('decision=intent').some(r=>r.cost===null))
 assert.equal(covers('decision=outsource','未発注').length,0)
 assert.equal(covers('decision=outsource','一括')[0].cost.scope.length,3)
 assert.equal(covers('decision=outsource','紙質')[0].cost,null)
})

test('seasonal demand admits opposite choices and software survives insourcing',()=>{
 const peak=query('--fulfillment','繁忙期')
 assert.ok(peak.some(r=>r.name==='CRIMPiT' && r.decision==='outsource'))
 assert.ok(peak.some(r=>r.name==='KiwiCo' && r.decision==='retain'))
 assert.deepEqual(query('--fulfillment','decision=return','ＷＭＳ').map(r=>r.name),['Prymal'])
 assert.equal(query('--fulfillment','decision=outsource','KiwiCo').length,0)
})
