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
  const data=JSON.parse(html.split('const {lenses,axes:base,rows}=')[1].split('\n')[0])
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
