import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read = path => readFileSync(path, 'utf8')
const data = JSON.parse(read('planning/data/jp_expansion_r39.json'))
const concept = data.creative_concepts[0]

test('the two manuscripts exist, differ in presentation and have similar lengths', () => {
  const story = read(concept.artifact)
  const baseline = read(concept.baseline_artifact)
  const size = s => [...s.replace(/\s/g, '')].length
  assert.ok(size(story) >= 200 && size(story) <= 500)
  assert.ok(size(baseline) / size(story) >= 0.8 && size(baseline) / size(story) <= 1.2)
  assert.notEqual(story, baseline)
  for (const text of [story, baseline]) {
    for (const phrase of ['佐伯', '退出', '翌朝']) assert.ok(text.includes(phrase), phrase)
    assert.ok(text.indexOf('退出') < text.indexOf('翌朝'))
  }
  assert.match(story, /「じゃ、せーので」/)
  assert.doesNotMatch(baseline, /せーので/)
})

test('references, audience evidence and unmeasured outcomes stay explicit', () => {
  for (const id of [concept.source_case_id, concept.control_case_id]) {
    const item = data.cases.find(c => c.id === id)
    assert.ok(item && item.media_viewed && item.source_url.startsWith('https://note.com/'))
    assert.equal(item.reaction.count, null)
    assert.equal(item.reaction.denominator, 'UNKNOWN')
  }
  const model = JSON.parse(read('public/data/' + concept.audience.model_file))
  assert.equal(model.id, concept.audience.model_ref)
  assert.equal(model.release, concept.audience.model_version)
  assert.ok(model.activities.some(a => a.id === concept.audience.relation_ref && a.value === 31.6))
  assert.equal(concept.eval_status.live_metrics, '未測定')
  assert.equal(concept.eval_status.owner_eval, '未取得')
})
