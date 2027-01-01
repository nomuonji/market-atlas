import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'

const id='concept/coffee/blind-roast-reveal'
const source='jp/package-design/sake-roast-transfer-2025'
const url='https://www.jpda.or.jp/award/7509.html'
function query(exclude=[]) {
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{
  encoding:'utf8',input:JSON.stringify({schema:1,mode:'create',market:'JP',goal:id,exclude,limit:20}),
  env:Object.fromEntries(Object.entries(process.env).filter(([k])=>!['PLANNING_DB','PLANNING_SNAPSHOT'].includes(k)))
 })).discovery
}
test('blind-roast concept retains the observed source and unknown market outcomes',()=>{
 const row=query().drafts.find(x=>x.record.id===id)
 assert.ok(row)
 assert.equal(row.linkedSource.group,'promotions')
 assert.equal(row.linkedSource.record.id,source)
 assert.equal(row.linkedSource.record.source_url,url)
 assert.equal(row.linkedSource.record.media_viewed,true)
 assert.equal(row.linkedSource.record.reaction.votes,null)
 assert.equal(row.record.eval_status.live_metrics,'未測定')
 assert.equal(row.record.audience.profile_ref,'coffee-brew')
 for(const excluded of [source,url]) assert.ok(!query([excluded]).drafts.some(x=>x.record.id===id))
})
test('original and label-first boards reproduce and reveal labels in different order',()=>{
 const script='planning/artifacts/blind-roast-reveal.py'
 for(const [args,path] of [[[], 'planning/artifacts/blind-roast-reveal.svg'],[['--baseline'],'planning/artifacts/roast-label-first.svg']]){
  assert.equal(execFileSync('python3',['-B',script,...args],{encoding:'utf8'}),readFileSync(path,'utf8'))
 }
 execFileSync('python3',['-B','-c',`
import xml.etree.ElementTree as E
n='{http://www.w3.org/2000/svg}'
a=E.parse('planning/artifacts/blind-roast-reveal.svg').getroot().findall(n+'g')[1:]
b=E.parse('planning/artifacts/roast-label-first.svg').getroot().findall(n+'g')[1:]
assert len(a)==len(b)==4
assert '浅煎り' not in ''.join(a[0].itertext())
assert '深煎り' in ''.join(a[2].itertext())
assert '浅煎り' in ''.join(b[0].itertext())
`])
})
