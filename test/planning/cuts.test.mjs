import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const run=(q,db='')=>JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{
 env:{...process.env,PLANNING_WRITE:'1',PLANNING_DB:db,PLANNING_SNAPSHOT:''},input:JSON.stringify(q)
}))
const q={schema:1,mode:'create',market:'JP',purpose:'acquisition',goal:'漢方の集客動画',project:'test',noFace:true,maxPeople:1}
test('seven subjects offer distinct scene cuts with evidence and exclusions',()=>{
 const ids=new Set
 for(const topic of ['婚活','漢方','不倫','USCPA','司法書士','文具','英会話']){
  const all=run({...q,goal:topic,cut:'all',limit:20}).sceneTransfers.filter(c=>c.kind)
  assert.equal(all.length,2)
  assert.equal(new Set(all.map(c=>c.source)).size,2)
  for(const c of all){
   assert.ok(c.reference.sources.length && c.measure.includes(c.action))
   assert.equal(c.basis,'untested')
   ids.add(c.id)
  }
 }
 assert.equal(ids.size,14)
 assert.deepEqual(run({...q,cut:'still',exclude:['solo/kotatsu']}).sceneTransfers,[])
 assert.deepEqual(run({...q,cut:'reverse',maxFollowers:100}).sceneTransfers,[])
 assert.deepEqual(run({...q,cut:'all',verifiedSolo:true}).sceneTransfers,[])
})
test('project decisions rotate cuts and measurements do not leak to sibling',t=>{
 const dir=mkdtempSync(join(tmpdir(),'cuts-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const db=join(dir,'db')
 const first=()=>run(q,db).sceneTransfers[0]
 const mark=(base,id)=>run({op:'decision',base,project:q.project,case:id,verdict:'used',reason:'test',output:'fixture'},db)
 const base=first()
 mark(0,base.id)
 const still=first()
 assert.equal(still.kind,'still')
 run({op:'measurement',base:1,trial:still.id,project:q.project,output:'fixture',variant:'A',metric:still.metric,events:1,exposures:3,window:'24h',source:'fixture',at:'2026-12-20'},db)
 assert.equal(first().measurements.length,1)
 mark(2,still.id)
 assert.equal(first().kind,'reverse')
 assert.deepEqual(first().measurements,[])
 assert.equal(run({...q,project:'different'},db).sceneTransfers[0].id,base.id)
})
