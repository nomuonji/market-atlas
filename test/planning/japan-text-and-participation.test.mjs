import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'

function query(extra={}) {
  const input={schema:1,mode:'create',market:'JP',purpose:'acquisition',
    goal:'オンライン会議の掌編小説',limit:3,...extra}
  const r=spawnSync(process.execPath,['planning/cli/main.mjs'],{
    input:JSON.stringify(input),encoding:'utf8',
    env:{...process.env,PLANNING_DB:'',PLANNING_SNAPSHOT:''}
  })
  assert.equal(r.status,0,r.stderr+r.stdout)
  return JSON.parse(r.stdout)
}

test('Japanese text and participatory cases are returned through the real CLI', () => {
  const natural=query()
  assert.equal(natural.primary,'jp/letter-memory')
  for (const [id,rowId,kind,artifact] of [
    ['jp/letter-memory','reading','text','planning/artifacts/last-to-leave-call.md'],
    ['jp/metro-time-gate','manga','participation','planning/artifacts/shop-window-page.html']
  ]) {
    const result=query({jpFilter:{rowId}})
    const item=result.japan.find(x=>x.id===id)
    assert.ok(item,id)
    assert.equal(item.kind,kind)
    assert.equal(item.atlas.row.id,rowId)
    assert.equal(item.atlas.release,'0.1.0')
    assert.equal(item.evidence.status,'unmeasured')
    assert.equal(item.evidence.value,null)
    assert.equal(item.trial.basis,'fiction')
    assert.equal(item.trial.artifact,artifact)
    assert.ok(readFileSync(artifact,'utf8').length>100)
    assert.ok(item.contrast.url.startsWith('https://'))
    assert.equal(item.measurements.length,0)
    const excluded=query({jpFilter:{rowId},exclude:[id]})
    assert.ok(!excluded.japan.some(x=>x.id===id))
  }
})

test('Japanese drafts need a measurable comparison and respect source URL exclusions', () => {
  const draft={case:'jp/letter-memory',opening:'二人が交互に頭を下げる',
    choice:'どちらが先に退出するか',payoff:'翌朝も互いに先を譲る',
    action:'同僚に会議の退出を話す',test:'読了人数を通常案と比較する',
    change:'画面の会釈を交互に描く'}
  const valid=query({draft})
  assert.equal(valid.audit.status,'structure_only')
  const noMetric=query({draft:{...draft,test:'通常案と比較する'}})
  assert.equal(noMetric.audit.status,'revise')
  assert.ok(noMetric.audit.issues.includes('missing_metric'))
  const noControl=query({draft:{...draft,test:'読了人数を確認する'}})
  assert.equal(noControl.audit.status,'revise')
  assert.ok(noControl.audit.issues.includes('missing_control'))
  const excluded=query({exclude:['https://note.com/kijitora50storm/n/n16c022b657e7']})
  assert.ok(!excluded.japan.some(x=>x.id==='jp/letter-memory'))
})
