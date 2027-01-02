import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'

function query(goal, extra={}) {
  const env={...process.env}
  delete env.PLANNING_DB
  delete env.PLANNING_SNAPSHOT
  return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{
    env,input:JSON.stringify({schema:1,mode:'create',market:'JP',goal,...extra}),
    maxBuffer:12*1024*1024,timeout:60000
  }))
}

test('the normal brief exposes linked prototypes without promoting them to evidence',()=>{
  const r=query('音声の謎解き',{mediaKind:'sound'})
  assert.deepEqual(r.prototypes.map(x=>x.id),['jp/letter-after-close'])
  const p=r.prototypes[0]
  assert.equal(p.basis,'fiction')
  assert.equal(p.effect,'unmeasured')
  assert.ok(p.artifacts.includes('planning/artifacts/letter-after-close.html'))
  assert.ok(p.references.every(x=>x.url.startsWith('https://')&&x.limits))
  assert.ok(p.baseline&&p.test)
  assert.notEqual(r.primary,p.id,'prototype must not replace a source-backed primary')
})

test('kind and exclusion filters prevent unrelated or rejected prototypes',()=>{
  assert.deepEqual(query('影の持ち主',{mediaKind:'sound'}).prototypes,[])
  assert.deepEqual(query('展示の参加型ゲーム',{mediaKind:'participation',
    exclude:['jp/shadow-owner']}).prototypes,[])
  const p=query('展示の参加型ゲーム',{mediaKind:'participation'}).prototypes[0]
  assert.equal(p.id,'jp/shadow-owner')
  assert.equal(p.effect,'unmeasured')
  assert.deepEqual(query('音声の配信設定',{mediaKind:'sound'}).prototypes,[])
})
