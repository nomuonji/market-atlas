import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
test('offline map keeps extra ratings on drafts only and links each draft to evidence',()=>{
 const cwd=mkdtempSync(resolve(tmpdir(),'atlas-lens-'))
 try{
  execFileSync(process.execPath,[resolve('planning/lens.mjs')],{cwd})
  const html=readFileSync(resolve(cwd,'market-atlas-lens.html'),'utf8')
  const data=JSON.parse(html.split('const raw=')[1].split('\n')[0])
  const {records,paths,solo}=data.catalog
  assert.ok(records.length>=619)
  assert.ok(records.some(r=>!r.jp))
  assert.ok(paths.length>=7)
  for(const p of paths){
   const record=records[p.index]
   assert.ok(record.jp&&record.period&&record.base&&record.limitations)
   assert.ok(data.rows.some(r=>r.id===p.model&&!r.source))
   assert.ok(data.rows.some(r=>r.id===p.plan&&r.source))
   assert.equal(p.trial.link,p.l.id)
   assert.equal(p.report.work,p.work.id)
   assert.equal(p.trial.basis,'fiction')
  }
  assert.ok(records[paths.find(p=>p.l.work==='jp/voice').index].names.includes('Facebook'))
  for(const [work,label] of [['jp/letter-memory','読書（マンガ除く）'],['jp/metro-time-gate','マンガ'],['jp/fish-observation','読書（マンガ除く）']]){
   const path=paths.find(p=>p.l.work===work)
   assert.ok(path)
   const record=records[path.index]
   assert.equal(record.base,'全国の10歳以上人口')
   assert.ok(record.names.includes(label))
   assert.equal(path.report.status,'unmeasured')
  }
  assert.equal(solo.find(r=>r.id==='solo/bookfair-return').metrics.newBuyers,0)
  const plans=data.rows.filter(r=>r.source)
  assert.ok(plans.length>=5)
  for(const r of plans){
   assert.equal(r.extra.length,data.lenses.length*3)
   assert.ok(r.extra.every(x=>['low','mid','high'].includes(x.band)&&x.reason))
   assert.ok(r.reference.metrics&&r.anchor.url.startsWith('https://'))
  }
  assert.ok(data.rows.filter(r=>!r.source).every(r=>!r.extra))
 }finally{rmSync(cwd,{recursive:true,force:true})}
})
