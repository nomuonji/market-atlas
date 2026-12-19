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
 const r=get({maxFollowers:1500,limit:20})
 assert.deepEqual(r.individual.map(x=>x.id),['solo/kotatsu','solo/wip-expression','solo/piano','solo/wash'])
 assert.ok(r.individual.find(x=>x.id==='solo/wash').repeat.includes('なかった'))
 assert.deepEqual(get({maxFollowers:1000}).individual.map(x=>x.id),['solo/kotatsu','solo/wip-expression','solo/piano'])
 assert.deepEqual(get({exclude:['solo/wash'],maxFollowers:1500}).individual.map(x=>x.id),['solo/kotatsu','solo/wip-expression','solo/piano'])
})

test('separate same-author response intensity from downstream results',()=>{
 const r=get({outcome:'netFollowers'}).individual[0]
 assert.equal(r.derived.reportedRatio,40)
 assert.equal(r.derived.rateRatio,32.28)
 assert.equal(r.outcome.value,0)
 assert.equal(r.outcome.attributable,false)
 assert.equal(get({outcome:'projects',maxFollowers:500}).status,'empty')
 const v=get({outcome:'projects'}).individual[0]
 assert.equal(v.derived.reportedRatio,162.5)
 assert.equal(v.comparison.matchedWindow,false)
 assert.equal(get({goal:'伯方の塩',comparisonOnly:true}).status,'empty')
})

test('series use viewers not plays, keep missing follow counts missing',()=>{
 const a=get({outcome:'follows'}).individual[0]
 assert.deepEqual(a.derived.followsPer1000Viewers,[0.15,0.722,0.584])
 const b=get({outcome:'subscribers'}).individual[0]
 assert.equal(b.derived.vsFirst.length,7)
 assert.ok(b.derived.followsPer1000Viewers.every(x=>x===null))
})

