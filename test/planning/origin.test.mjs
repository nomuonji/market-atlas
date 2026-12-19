import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
function query(goal,extra={}){
 const env={...process.env}
 delete env.PLANNING_DB
 delete env.PLANNING_SNAPSHOT
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{env,input:JSON.stringify({schema:1,mode:'research',market:'JP',goal,...extra})}))
}
test('origin does not certify distribution or convert vague follower counts',()=>{
 const search=(postOrigin,extra={})=>query('全件',{purpose:'diffusion',postOrigin,...extra})
 const a=search('original',{maxFollowers:500})
 assert.ok(a.individual.some(x=>x.id==='solo/wip-expression'))
 assert.ok(a.diffusion.every(x=>x.postOrigin==='original'))
 assert.ok(!search('original',{verifiedSolo:true}).individual.some(x=>x.id==='solo/wip-expression'))
 assert.ok(search('quote').individual.some(x=>x.id==='solo/inheritance-quote'))
 assert.ok(!search('quote',{maxFollowers:500}).individual.some(x=>x.id==='solo/inheritance-quote'))
})
