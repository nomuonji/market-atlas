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