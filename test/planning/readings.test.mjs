import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
function query(goal,options={}){
 const env={...process.env}
 delete env.PLANNING_DB
 delete env.PLANNING_SNAPSHOT
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{env,input:JSON.stringify({goal,...options,market:'JP',mode:'create',schema:1,limit:20})}))
}
test('alternatives are fictional and respect source exclusion and verified crew filters',()=>{
 const goal='婚活の集客動画'
 const [trial]=query(goal).sceneExperiments
 assert.equal(trial.basis,'untested')
 assert.equal(new Set(trial.choices).size,2)
 assert.ok(trial.clue && trial.counter && trial.scene.source_url)
 assert.deepEqual(query(goal,{exclude:[trial.scene.source_url]}).sceneExperiments,[])
 assert.deepEqual(query(goal,{verifiedSolo:true}).sceneExperiments,[])
 assert.deepEqual(query('無関係な題材').sceneExperiments,[])
})
