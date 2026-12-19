import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
function run(goal,exclude=[],purpose='diffusion'){
 const env={...process.env}
 delete env.PLANNING_DB
 delete env.PLANNING_SNAPSHOT
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{env,input:JSON.stringify({schema:1,mode:'research',purpose,goal,exclude})}))
}
test('engaging fiction cannot fill an evidence gap',()=>{
 const x=run('司法書士の転記ミス')
 assert.equal(x.status,'empty')
 assert.deepEqual(x.diffusion,[])
 assert.equal(x.creative,undefined)
 assert.equal(run('伯方の塩').diffusion[0].comparison,null)
})
test('measures keep units and links to exclusions',()=>{
 const r=run('モニタリング').diffusion[0]
 assert.equal(r.comparison.commonCount,2)
 assert.equal(run('モニタリング',[r.sources[0]]).diffusion.length,0)
 assert.equal(run('被引用').diffusion[0].comparison.groups[0].mean,2.077)
 assert.ok(run('動画',[],'acquisition').diffusion.length)
})
