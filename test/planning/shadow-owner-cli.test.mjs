import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'

test('Japanese participation briefs return source-backed candidates with explicit evidence limits',()=>{
 const request={schema:1,mode:'create',purpose:'acquisition',market:'JP',mediaKind:'participation',
  project:'shadow-owner',goal:'美術館 展示 参加型ゲーム',limit:3}
 const run=spawnSync(process.execPath,['planning/cli/main.mjs'],{
  input:JSON.stringify(request),encoding:'utf8',timeout:60000,maxBuffer:12*1024*1024
 })
 assert.equal(run.status,0,run.stderr||run.stdout||String(run.error))
 const result=JSON.parse(run.stdout)
 assert.equal(result.schema,1)
 assert.equal(result.mode,'create')
 assert.ok(result.japan.length>0)
 assert.equal(result.primary,result.japan[0].id)
 for(const item of result.japan){
  assert.equal(item.kind,'participation')
  assert.equal(item.trial.basis,'fiction')
  assert.ok(item.url.startsWith('https://'))
  assert.ok(item.evidence.status==='reported'||item.evidence.status==='unmeasured')
 }
 console.log('Participation catalog:',JSON.stringify(result.japan.map(x=>({
  id:x.id,url:x.url,evidence:x.evidence.status,trial:x.trial.id
 }))))
})
