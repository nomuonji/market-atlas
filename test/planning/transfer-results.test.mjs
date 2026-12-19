import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('trial results persist by project, reject duplicate windows and unknown trials',t=>{
 const dir=mkdtempSync(join(tmpdir(),'trial-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const env={...process.env,PLANNING_DB:join(dir,'db'),PLANNING_WRITE:'1'}
 const call=(req,code=0)=>{
  const result=spawnSync(process.execPath,['planning/cli/main.mjs'],{input:JSON.stringify(req),env,encoding:'utf8'})
  assert.equal(result.status,code,result.stderr+result.stdout)
  return JSON.parse(result.stdout)
 }
 const query={schema:1,market:'JP',mode:'create',goal:'USCPAの集客動画',project:'lesson'}
 const trial=call(query).sceneTransfers[0]
 const event={op:'measurement',base:0,trial:trial.id,output:'test-1',variant:'A',project:'lesson',metric:trial.metric,window:'24h',at:'2026-12-20',events:0,exposures:10,source:'fixture'}
 call({...event,trial:'transfer/unknown'},2)
 call(event)
 call({...event,base:1},2)
 call({...event,base:1,events:2,variant:'B'})
 assert.deepEqual(call(query).sceneTransfers[0].measurements.map(m=>m.events),[0,2])
 assert.deepEqual(call({...query,project:'other'}).sceneTransfers[0].measurements,[])
})
