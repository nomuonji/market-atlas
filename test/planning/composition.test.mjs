import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const compose={topic:'刺繍',scene:'展示会の片付け',prop:'裏に糸が余ったブローチ',line:'自分で使えれば十分',action:'体験教室の空席を見る',context:['kept','give']}
const q={schema:1,mode:'create',market:'JP',purpose:'acquisition',goal:'刺繍',compose,project:'sew',maxPeople:1,noFace:true}
function call(input,db='',status=0){
 const res=spawnSync(process.execPath,['planning/cli/main.mjs'],{env:{...process.env,PLANNING_DB:db,PLANNING_WRITE:'1',PLANNING_SNAPSHOT:''},input:JSON.stringify(input),encoding:'utf8'})
 assert.equal(res.status,status,res.stderr+res.stdout)
 return JSON.parse(res.stdout)
}
test('a new market uses only compatible mechanisms and eligible sources',()=>{
 const items=call(q).sceneTransfers
 assert.deepEqual(items.map(x=>x.key),['price','trace'])
 for(const x of items){
  assert.ok(x.opening.includes(compose.prop)&&x.measure.includes(compose.action))
  assert.equal(x.referenceFit,'analogy')
  assert.equal(x.basis,'untested')
  assert.equal(x.production.face,false)
 }
 assert.equal(call({...q,exclude:[items[0].reference.sources[0]]}).sceneTransfers.length,1)
 assert.equal(call({...q,verifiedSolo:true}).sceneTransfers.length,0)
 assert.deepEqual(call({...q,compose:{...compose,context:['photo']}}).sceneTransfers.map(x=>x.key),['retake'])
 call({...q,compose:{...compose,scene:' '}},'',2)
})
test('generated shot can be reviewed and measured only with its original context',t=>{
 const dir=mkdtempSync(join(tmpdir(),'new-market-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const db=join(dir,'pool.db')
 const [x]=call(q,db).sceneTransfers
 const draft={case:x.id,opening:x.opening,choice:x.question,payoff:x.payoff,action:x.action,test:x.control+x.measure,change:'値札を手描きする'}
 assert.equal(call({...q,draft},db).audit.status,'structure_only')
 const m={op:'measurement',base:0,trial:x.id,output:'test',project:q.project,metric:x.metric,source:'fixture',events:1,exposures:20,window:'24h',at:'2026-12-20',variant:'A',compose}
 call({...m,compose:{...compose,prop:'別の作品'}},db,2)
 call(m,db)
 const [a,b]=call(q,db).sceneTransfers
 assert.equal(a.measurements.length,1)
 assert.deepEqual(b.measurements,[])
})
