import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const python = code => spawnSync('python3', ['-B', '-c', code], {
  cwd: root, encoding: 'utf8', env: {...process.env, PYTHONPATH: 'planning'}
})

test('each reviewed route returns the matching market scene and source evidence', () => {
  const p = python(`import json
from romance_audience import select
cases = [
  ("schedule-reply-cost", "observe", "date-scheduling", 4),
  ("payment-framing", "observe", "payment-framing", 3),
  ("planned-labor", "converse", "planned-labor", 1),
  ("partner-phone-privacy-and-consent", "converse", "partner-phone-privacy-and-consent", 1),
]
for scene, intent, market, count in cases:
    result = select({"romanceScene": scene, "romanceIntent": intent})
    assert result["status"] == "HYPOTHESIS", scene
    assert result["marketReference"]["scene"] == market, scene
    assert result["marketReference"]["relation"] == "analogy", scene
    evidence = result["reviewedSources"]["evidence"]
    assert len(evidence) == count, scene
    assert all(e["observation"]["url"].startswith("https://") for e in evidence)
    wrong_intent = "converse" if intent == "observe" else "observe"
    assert select({"romanceScene": scene, "romanceIntent": wrong_intent})["status"] == "UNKNOWN"
assert select({"romanceScene": "missing", "romanceIntent": "observe"})["status"] == "UNKNOWN"
print("ok")
`)
  assert.equal(p.status, 0, p.stderr)
  assert.equal(p.stdout.trim(), 'ok')
})

test('the retired feed option exits without fetching', () => {
  const p = spawnSync('node', ['planning/cli/main.mjs', '--romance-watch'], {
    cwd: root, encoding: 'utf8', timeout: 5000
  })
  assert.equal(p.status, 2, p.stderr)
  assert.match(p.stderr, /自動取得は廃止/)
})
