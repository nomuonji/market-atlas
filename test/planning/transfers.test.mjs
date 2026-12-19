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
test('same topic, recut and repost preserve incompatible exposure windows',()=>{
 const r=run('婚活の集客動画',{creativeContrast:'same_topic'})
 const c=r.sceneTransfers.find(x=>x.id==='transfer/pillow')
 assert.deepEqual(c.reference.creativeContrast.posts.map(p=>[p.approx,p.reachApprox]),[[42000,34000],[92000,56000]])
 const cut=run('仕事の集客動画',{creativeContrast:'recut'}).sceneTransfers[0].reference
 assert.equal(cut.derived,undefined)
 assert.equal(cut.creativeContrast.matchedWindow,false)
 assert.match(cut.creativeContrast.posts.at(-1).window,/2時間/)
 assert.deepEqual(run('仕事の集客動画',{exclude:[cut.sources[0]],creativeContrast:'recut'}).sceneTransfers,[])
 assert.equal(run('司法書士の集客動画',{creativeContrast:'repost'}).sceneTransfers[0].reference.creativeContrast.posts[1].approx,1)
})
test('acquisition steps keep denominators local and independent of diffusion',()=>{
 const r=run('全件',{outcome:'journey',limit:20})
 assert.equal(r.individual.length,0)
 const x=r.acquisitionEvidence.find(c=>c.id==='solo/sofa')
 assert.deepEqual(x.journey.map(v=>v.linkClicksPer100Impressions),[undefined,4.96,12.81,undefined,undefined])
 assert.equal(x.outcome.attributable,false)
 const launch=run('英会話の教材',{outcome:'journey'}).sceneTransfers[0]
 assert.deepEqual(launch.reference.journey.map(s=>s.copies),[undefined,39,56])
 assert.equal(run('文具',{outcome:'journey',exclude:[x.sources[0]]}).sceneTransfers.length,0)
 assert.equal(run('読書',{outcome:'journey',verifiedSolo:true}).sceneTransfers.length,0)
})
test('generic acquisition tags never substitute for the requested topic',()=>{
 for(const topic of ['婚活','不倫','漢方','司法書士','文具','英会話','USCPA']){
  const r=run(topic+'の集客動画')
  assert.ok(r.sceneTransfers.some(c=>c.topics.includes(topic)))
  assert.ok(!r.acquisitionEvidence.some(c=>c.matched.join('')==='集客'))
  if(topic==='漢方'){
   assert.deepEqual(r.individual,[])
   assert.equal(r.sceneTransfers[0].referenceFit,'analogy')
  }
 }
 assert.equal(run('登山の集客動画').briefStatus,'no_matching_trial')
})
test('crew constraints apply before limit and affect audit eligibility',()=>{
 const goal='婚活の集客動画'
 const [a,b,c]=run(goal).sceneTransfers
 const only=run(goal+'を一人で顔出しなしで作る')
 assert.deepEqual(only.sceneTransfers.map(x=>x.id),[a.id,b.id])
 assert.deepEqual(run(goal,{noFace:true,exclude:[a.id,b.id]}).sceneTransfers,[])
 assert.deepEqual(run(goal,{maxPeople:1,exclude:[a.id,b.id]}).sceneTransfers,[])
 const draft={case:a.id,opening:a.opening,choice:a.question,payoff:a.payoff,action:a.action,test:a.control+'版と比較し'+a.measure,change:'表情を画面に出さずに指だけで演じる'}
 assert.equal(run(goal,{draft}).audit.status,'structure_only')
 assert.ok(run(goal,{draft:{...draft,case:c.id},maxPeople:1}).audit.missing.includes('case'))
 assert.ok(run(goal,{draft:{...draft,opening:'婚活を解説します'}}).audit.issues.includes('generic_opening'))
 assert.ok(run(goal,{draft:{...draft,test:'頑張って投稿する'}}).audit.issues.includes('missing_metric'))
 assert.ok(run(goal,{draft:{...draft,action:'仮'}}).audit.issues.includes('placeholder'))
})
