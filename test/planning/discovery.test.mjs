import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
function query(goal,exclude=[]){
 const env={...process.env}
 delete env.PLANNING_DB
 delete env.PLANNING_SNAPSHOT
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{env,input:JSON.stringify({goal,exclude,market:'JP',mode:'create',schema:1,limit:20})}))
}
test('retrieves evidence and fiction from separate batches without treating ads as individual accounts',()=>{
 const d=query('司法書士の記述式').discovery
 assert.ok(d.scenes.some(x=>x.linkedDecision==='decision/copy'))
 assert.ok(d.promotions.some(x=>x.record.ad_status==='pr_disclosed'))
 assert.ok(d.drafts.some(x=>x.record.formats))
 const e=query('防災').discovery
 assert.ok(e.scenes.some(x=>x.record.is_pr===false))
 assert.ok(e.promotions.some(x=>x.record.is_pr===true))
})
test('subtopic discovery respects excluded records',()=>{
 const d=query('文学フリマ').discovery.scenes
 assert.ok(d.length)
 const id=d[0].record.id
 assert.ok(!query('文学フリマ',[id]).discovery.scenes.some(x=>x.record.id===id))
})
