import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
function run(goal,extra={}){
 const env={...process.env}
 delete env.PLANNING_DB
 delete env.PLANNING_SNAPSHOT
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{env,input:JSON.stringify({schema:1,mode:'create',market:'JP',purpose:'acquisition',goal,...extra})}))
}
test('a wedding brief can discover a drawing without treating it as wedding evidence',()=>{
 const goal='婚活の集客動画'
 const r=run(goal,{limit:1})
 const [c]=r.sceneTransfers
 assert.equal(c.reference.id,'solo/wip-expression')
 assert.equal(c.basis,'untested')
 assert.ok(!r.individual.some(x=>x.id===c.source))
 for(const id of [c.id,c.source,c.reference.sources[0]]){
   assert.equal(run(goal,{limit:1,exclude:[id]}).sceneTransfers[0].source,'solo/thread-replies')
 }
 assert.deepEqual(run(goal,{verifiedSolo:true}).sceneTransfers,[])
 assert.deepEqual(run(goal,{maxFollowers:329}).sceneTransfers,[])
 assert.deepEqual(run('登山の集客動画').sceneTransfers,[])
})
test('other markets keep their own scenes',()=>{
 for(const [goal,id] of [['相続','missing-half'],['職場','mute'],['英語','one-word']]){
  assert.equal(run(goal+'の集客動画').sceneTransfers[0].id,'transfer/'+id)
 }
})
