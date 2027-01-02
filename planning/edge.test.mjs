import test from 'node:test'
import assert from 'node:assert/strict'
import evaluate from './edge.cjs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
test('CLI: adjacent purchases do not validate the target',()=>{
 for(const caseId of ['wedding','fiction','mystery']){
  const p=spawnSync(process.execPath,[fileURLToPath(new URL('./cli/main.mjs',import.meta.url)),'--edge'],{input:JSON.stringify({caseId})})
  assert.equal(p.status,0)
  const r=JSON.parse(p.stdout)
  assert.equal(r.sources.length,4)
  assert.ok(r.missing.includes('同じ支払理由の取引根拠'))
  assert.equal(r.decision,caseId==='mystery'?'見送り':'保留')
  assert.equal(r.scenarioSurplus,null)
 }
})
test('reject unknown cases and distinguish sales from listing counts',()=>{
 assert.throws(()=>evaluate({caseId:'typo'}))
 const x={url:'https://example.org/a',role:'competitor',fact:'test',date:'2026-12-20',sameNeed:true,count:8}
 for(const kind of ['sale','sellerTotal','listing']){
  const r=evaluate({sources:[{...x,kind}]})
  assert.equal(r.missing.includes('同じ支払理由の取引根拠'),kind!=='sale')
 }
 assert.equal(evaluate({reward:100,fees:0,cost:0,acquisition:0,minutes:60,hourly:100}).decision,'見送り')
})
test('affiliate: a related purchase cannot qualify another SKU',()=>{
 const offer='https://shop.test/ring?sku=1'
 const review={url:'https://shop.test/ring?sku=2',kind:'buyerReview',sameNeed:true,date:'2026-12-21',fact:'buyer chose a temporary ring',role:'competitor'}
 const distribution={operator:'test channel',payer:'test buyer',beneficiary:'test publisher',
  costBearer:'test publisher',permissionSource:'test terms',attributionSource:'test contract',
  permissionConfirmed:true,attributionConfirmed:true}
 const x={distribution,offer,route:'affiliate',reward:90,fees:0,cost:0,acquisition:0,minutes:1,hourly:600,reached:5}
 for(const key of 'buyer modelId planId hook cta edge channel period currency advantageEvidence reachSource basis'.split(' '))x[key]=key
 const run=r=>evaluate({...x,sources:[r,{...review,url:'https://other.test/item',role:'alternative',sameNeed:false}]})
 assert.equal(run(review).evidence,'adjacent')
 assert.equal(run(review).decision,'保留')
 assert.equal(run({...review,url:offer+'&utm_source=test'}).decision,'正式審査へ')
 assert.equal(run({...review,productUrl:offer,sameNeed:false}).evidence,'none')
 assert.equal(run({...review,productUrl:offer}).evidence,'target')
 assert.equal(evaluate({...x,offer:'bad',sources:[review]}).decision,'保留')
})
