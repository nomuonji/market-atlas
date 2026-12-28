import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const python=(code)=>spawnSync('python3',['-B','-c',code],{cwd:root,encoding:'utf8',env:{...process.env,PYTHONPATH:'planning'}})
test('reviewed sources stay linked to a matching scene and intent',()=>{
 const p=python("import json; from romance_audience import select; print(json.dumps([select({'romanceScene':'schedule-reply-cost','romanceIntent':'observe'}),select({'romanceScene':'schedule-reply-cost','romanceIntent':'compare'})],ensure_ascii=False))")
 assert.equal(p.status,0,p.stderr)
 const [yes,no]=JSON.parse(p.stdout)
 assert.equal(yes.status,'HYPOTHESIS')
 assert.equal(yes.reviewedSources.evidence.length,4)
 assert.equal(yes.marketReference.scene,'date-scheduling')
 assert.equal(yes.marketReference.relation,'analogy')
 assert.equal(no.status,'UNKNOWN')
 assert.equal(no.reviewedSources,undefined)
})
test('feed candidates are unreviewed, deduplicated and failures remain visible',()=>{
 const p=python(`import json
from romance_sources import watch
rss='<rss><channel><item><title>デートの予定</title><link>https://example.org/a</link></item><item><title>園芸</title><link>https://example.org/b</link></item></channel></rss>'.encode()
calls=[]
def fetch(url):
    calls.append(url)
    if len(calls)==2: raise OSError()
    return rss
print(json.dumps(watch(fetch,lambda _:None)))`)
 assert.equal(p.status,0,p.stderr)
 const r=JSON.parse(p.stdout)
 assert.equal(r.status,'partial')
 assert.equal(r.candidates.length,1)
 assert.equal(r.candidates[0].status,'unreviewed')
})
test('feed parsing rejects entities and unsafe links',()=>{
 const p=python(`from romance_sources import parse_feed
try: parse_feed(b'<!DOCTYPE x [<!ENTITY y "z">]><x/>','test')
except ValueError: pass
else: raise Exception('DTD accepted')
assert not parse_feed('<rss><item><title>恋愛</title><link>file:///etc/passwd</link></item></rss>'.encode(),'test')`)
 assert.equal(p.status,0,p.stderr)
})
