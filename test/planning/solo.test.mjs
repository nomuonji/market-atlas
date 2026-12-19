import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
function get(opts={}){
 const env={...process.env}
 delete env.PLANNING_DB
 delete env.PLANNING_SNAPSHOT
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{
 env,input:JSON.stringify({schema:1,mode:'research',purpose:'diffusion',goal:'拡散',...opts})}))
}
test('macro evidence never fills a broad individual query or a verified solo gap',()=>{
 const r=get()
 assert.ok(r.background.length)
 assert.ok(r.diffusion.length && r.diffusion.every(x=>x.tier==='individual_candidate'))
 assert.equal(get({verifiedSolo:true}).status,'empty')
 assert.equal(get({goal:'伯方の塩'}).individualStatus,'empty')
})
test('unknown audience is not zero, and follow-up failure is retained',()=>{
 const r=get({maxFollowers:1500})
 assert.deepEqual(r.individual.map(x=>x.id),['solo/wash'])
 assert.ok(r.individual[0].repeat.includes('なかった'))
 assert.equal(get({maxFollowers:1000}).individual.length,0)
 assert.equal(get({exclude:['solo/wash'],maxFollowers:1500}).individual.length,0)
})
