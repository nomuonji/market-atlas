import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'

const id='concept/local/forgotten-objects-series'
const source='jp/newspaper/fgo-regional-series-2025'
const url='https://www.pressnet.or.jp/adarc/pri/2026.html'
function query(exclude=[]) {
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{
  encoding:'utf8',input:JSON.stringify({schema:1,mode:'create',market:'JP',goal:id,exclude,limit:20}),
  env:Object.fromEntries(Object.entries(process.env).filter(([k])=>!['PLANNING_DB','PLANNING_SNAPSHOT'].includes(k)))
 })).discovery
}
test('regional concept links to observed print evidence and respects exclusions',()=>{
 const row=query().drafts.find(x=>x.record.id===id)
 assert.ok(row)
 assert.equal(row.linkedSource.group,'promotions')
 assert.equal(row.linkedSource.record.id,source)
 assert.equal(row.linkedSource.record.source_url,url)
 assert.equal(row.linkedSource.record.media_viewed,true)
 assert.equal(row.linkedSource.record.reaction.votes,null)
 assert.equal(row.record.eval_status.live_metrics,'未測定')
 for(const excluded of [source,url]) assert.ok(!query([excluded]).drafts.some(x=>x.record.id===id))
})
test('regional and common boards reproduce with different reveal order',()=>{
 const script='planning/artifacts/regional-forgotten-objects.mjs'
 for(const [args,path] of [[[],'planning/artifacts/regional-forgotten-objects.svg'],[['--baseline'],'planning/artifacts/regional-forgotten-objects-baseline.svg']]){
  assert.equal(execFileSync(process.execPath,[script,...args],{encoding:'utf8'}),readFileSync(path,'utf8'))
 }
 execFileSync('python3',['-B','-c',`
import xml.etree.ElementTree as E
n='{http://www.w3.org/2000/svg}'
a=E.parse('planning/artifacts/regional-forgotten-objects.svg').getroot()
b=E.parse('planning/artifacts/regional-forgotten-objects-baseline.svg').getroot()
assert a.attrib['viewBox']==b.attrib['viewBox']=='0 0 1080 750'
groups=a.find(n+'g').findall(n+'g')
assert len(groups)==4
assert '三角修理室' not in ''.join(groups[0].itertext())
assert '三角修理室' in ''.join(groups[3].itertext())
assert '三角修理室' in ''.join(b.find(n+'g').findall(n+'g')[0].itertext())
`])
})
