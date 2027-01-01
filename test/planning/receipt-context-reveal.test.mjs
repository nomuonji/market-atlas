import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'

const id='concept/relationship/receipt-context-reveal'
const source='jp/design/demold-alumi-forest-2026'
const url='https://pro.fujioh.com/demold/good-design-award2026/'
function query(exclude=[]) {
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{
  encoding:'utf8',
  input:JSON.stringify({schema:1,mode:'create',purpose:'acquisition',market:'JP',
   project:'MY-70',goal:'恋愛 会計の変更を扱う短い集客4コマ '+id,exclude,limit:20}),
  env:Object.fromEntries(Object.entries(process.env).filter(([k])=>!['PLANNING_DB','PLANNING_SNAPSHOT'].includes(k)))
 })).discovery
}

test('receipt concept links the official observation and the matching audience decision',()=>{
 const row=query().drafts.find(x=>x.record.id===id)
 assert.ok(row)
 assert.equal(row.linkedSource.group,'promotions')
 assert.equal(row.linkedSource.record.id,source)
 assert.equal(row.linkedSource.record.source_url,url)
 assert.equal(row.linkedSource.record.media_viewed,true)
 assert.equal(row.linkedSource.record.reaction.votes,null)
 assert.equal(row.record.eval_status.live_metrics,'未測定')
 const model=JSON.parse(readFileSync('public/data/romance-audience-jp-v0.1.json','utf8'))
 assert.equal(row.record.audience.model_ref,model.id)
 assert.equal(row.record.audience.model_version,model.release)
 assert.ok(model.decisions.some(d=>d.id===row.record.audience.decision_ref && d.status==='HYPOTHESIS'))
 for(const excluded of [source,url,id]) assert.ok(!query([excluded]).drafts.some(x=>x.record.id===id))
})

test('original and explanation boards reproduce and retain the same facts',()=>{
 const script='planning/artifacts/receipt-context-reveal.mjs'
 for(const [args,path] of [[[],'planning/artifacts/receipt-context-reveal.svg'],[['--baseline'],'planning/artifacts/receipt-context-reveal-baseline.svg']]){
  assert.equal(execFileSync(process.execPath,[script,...args],{encoding:'utf8'}),readFileSync(path,'utf8'))
 }
 execFileSync('python3',['-B','-c',`
import xml.etree.ElementTree as E
n='{http://www.w3.org/2000/svg}'
a=E.parse('planning/artifacts/receipt-context-reveal.svg').getroot()
b=E.parse('planning/artifacts/receipt-context-reveal-baseline.svg').getroot()
assert a.attrib['viewBox']==b.attrib['viewBox']=='0 0 1080 772'
for root in [a,b]:
    cards=root.findall(n+'g')
    assert len(cards)==4
    words=''.join(root.itertext())
    assert all(x in words for x in ['6,000円','3,000円','家賃の更新','予算'])
assert '札をずらす' in ''.join(a.itertext())
assert '変更の事情を最初に説明' in ''.join(b.itertext())
`])
})
