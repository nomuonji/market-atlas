import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
function query(goal,exclude=[]){
 const env={...process.env}
 delete env.PLANNING_DB
 delete env.PLANNING_SNAPSHOT
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{env,input:JSON.stringify({goal,exclude,market:'JP',mode:'create',schema:1,limit:20})}))
}
test('retrieves evidence and fiction from separate batches without treating ads as individual accounts',()=>{
 const d=query('司法書士の記述式').discovery
 assert.ok(d.scenes.some(x=>x.linkedDecision==='decision/copy'))
 assert.ok(d.promotions.some(x=>x.record.ad_status==='pr_disclosed'))
 assert.ok(d.drafts.some(x=>x.record.formats))
 const e=query('防災').discovery
 assert.ok(e.scenes.some(x=>x.record.is_pr===false))
 assert.ok(e.promotions.some(x=>x.record.is_pr===true))
})
test('subtopic discovery respects excluded records',()=>{
 const d=query('文学フリマ').discovery.scenes
 assert.ok(d.length)
 const id=d[0].record.id
 assert.ok(!query('文学フリマ',[id]).discovery.scenes.some(x=>x.record.id===id))
})
test('linked creative concepts retain source provenance and honor source exclusions',()=>{
 const id='concept/doujin-fair/hands-crossing'
 const source='jp/doujin-fair/table-layout'
 const url='https://note.com/khalo_mmm/n/n4a80b68d40cc'
 const d=query(id).discovery.drafts.find(x=>x.record.id===id)
 assert.ok(d)
 assert.equal(d.linkedSource.group,'scenes')
 assert.equal(d.linkedSource.record.id,source)
 assert.equal(d.linkedSource.record.source_url,url)
 assert.equal(d.record.eval_status.live_metrics,'未測定')
 for (const excluded of [source,url]) {
   assert.ok(!query(id,[excluded]).discovery.drafts.some(x=>x.record.id===id))
 }
})

test('visual stationery study links to the official diagrams and preserves unknown outcomes',()=>{
 const id='concept/stationery/tomorrow-handoff'
 const source='jp/stationery-competition/visual-reveal-2026'
 const d=query(id).discovery.drafts.find(x=>x.record.id===id)
 assert.ok(d)
 assert.equal(d.linkedSource.group,'promotions')
 assert.equal(d.linkedSource.record.id,source)
 assert.equal(d.linkedSource.record.media_viewed,true)
 assert.equal(d.linkedSource.record.media_sources.length,3)
 assert.equal(d.linkedSource.record.reaction.votes,null)
 assert.equal(d.record.eval_status.live_metrics,'未測定')
 assert.ok(!query(id,[source]).discovery.drafts.some(x=>x.record.id===id))
})

test('original storyboard matches its generator and has four distinct scenes',()=>{
 const generated=execFileSync('python3',['-B','-c',
  "import runpy; m=runpy.run_path('planning/artifacts/tomorrow-handoff.py'); print(m['board'](),end='')"
 ],{encoding:'utf8'})
 assert.equal(generated,readFileSync('planning/artifacts/tomorrow-handoff.svg','utf8'))
 assert.match(generated,/月曜の一枚/)
 assert.match(generated,/火曜が満員/)
 // Parse the SVG as XML, including nested shapes and attribute escaping.
 execFileSync('python3',['-B','-c',
  "import xml.etree.ElementTree as E; r=E.parse('planning/artifacts/tomorrow-handoff.svg').getroot(); assert len(r.findall('{http://www.w3.org/2000/svg}g'))==4"
 ])
})

test('the comparison has a reproducible baseline under the same four-panel format',()=>{
 const generated=execFileSync('python3',['-B','-c',
  "import runpy; m=runpy.run_path('planning/artifacts/tomorrow-handoff.py'); print(m['baseline_board'](),end='')"
 ],{encoding:'utf8'})
 assert.equal(generated,readFileSync('planning/artifacts/tomorrow-baseline.svg','utf8'))
 assert.match(generated,/優先順位を確認/)
 const study=query('concept/stationery/tomorrow-handoff').discovery.drafts.find(x=>x.record.id==='concept/stationery/tomorrow-handoff')
 assert.equal(study.record.baseline_artifact,'planning/artifacts/tomorrow-baseline.svg')
 assert.match(study.record.evaluation.comparison_type,/未検証/)
})

test('rounds 26–30 connect each draft to its own source and respect exclusions',()=>{
 const pairs=[
  ['concept-12-5chars-morning','jp-childcare-morning-5chars-2026','scenes'],
  ['concept-13-low-energy-3tier','jp-cooking-decision-fatigue-pr-2026','promotions'],
  ['concept-14-lost-baggage-filter','jp-travel-lost-baggage-2026','scenes']
 ]
 const script=`
import json,sys
sys.path.insert(0,'planning')
from discovery import find
from plan import norm
pairs=json.load(sys.stdin)
out=[]
for uid,source,group in pairs:
 q=dict(goal=uid,limit=20)
 rows=find(q,norm,set(),set())['drafts']
 row=next((r for r in rows if r['record']['id']==uid),None)
 assert row and row.get('linkedSource'),uid
 linked=row['linkedSource']
 url=linked['record']['source_url']
 assert linked['record']['id']==source and linked['group']==group,uid
 assert linked['record']['source_check']['status'] in ('read','unavailable'),uid
 assert linked['record']['source_check']['scope'],uid
 assert row['record']['eval_status']=='owner_eval_and_live_metrics_unmeasured',uid
 for excluded in (source,url):
  rows=find(dict(q,exclude=[excluded]),norm,set(),set())['drafts']
  assert not any(r['record']['id']==uid for r in rows),(uid,excluded)
 out.append(uid)
print(json.dumps(out))
`
 const checked=JSON.parse(execFileSync('python3',['-B','-c',script],{input:JSON.stringify(pairs),encoding:'utf8'}))
 assert.deepEqual(checked,pairs.map(([id])=>id))
 const published=query(pairs[2][0]).discovery.drafts.find(x=>x.record.id===pairs[2][0])
 assert.equal(published.linkedSource.record.id,pairs[2][1])
})
