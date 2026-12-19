import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
function query(goal,extra={}){
 const env={...process.env}
 delete env.PLANNING_DB
 delete env.PLANNING_SNAPSHOT
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{env,input:JSON.stringify({schema:1,mode:'research',market:'JP',goal,...extra})}))
}
test('same product volume and exposure efficiency move in opposite directions',()=>{
 const r=query('個人開発アプリ',{purpose:'acquisition'})
 const x=r.acquisitionEvidence.find(x=>x.id==='solo/kuu')
 assert.equal(x.derived.reportedRatio,10.26)
 assert.deepEqual(x.derived.downloadsPer10000ImpressionsApprox,[39,13.33])
 assert.equal(x.outcome.attributable,false)
 assert.ok(!r.diffusion.some(d=>d.id===x.id))
})
test('new buyers zero differs from unknown, and sales do not certify virality',()=>{
 const r=query('文学フリマ').acquisitionEvidence
 assert.equal(r.length,2)
 assert.equal(r.find(x=>x.metrics.copies===10).metrics.newBuyers,0)
 assert.equal(r.find(x=>x.metrics.copies===17).metrics.newBuyers,undefined)
 assert.equal(query('文学フリマ',{purpose:'diffusion'}).acquisitionEvidence.length,0)
 assert.equal(query('文学フリマ',{maxFollowers:100}).acquisitionEvidence.length,0)
})
