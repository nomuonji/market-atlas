import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const path='planning/artifacts/shared-gaze-reading.html'
const html=readFileSync(path,'utf8')
function query(exclude=[]) {
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{
  encoding:'utf8',
  input:JSON.stringify({schema:1,mode:'create',purpose:'acquisition',market:'JP',
   project:'MY-70',goal:'会計英語 金曜 入金 共読 concept/learning/shared-gaze-accounting',exclude,limit:20}),
  env:Object.fromEntries(Object.entries(process.env).filter(([k])=>!['PLANNING_DB','PLANNING_SNAPSHOT'].includes(k)))
 })).discovery
}
test('shared reading links the source and a qualified audience observation',()=>{
 const row=query().drafts.find(x=>x.record.id==='concept/learning/shared-gaze-accounting')
 assert.ok(row)
 assert.equal(row.linkedSource.group,'promotions')
 assert.equal(row.linkedSource.record.id,'jp/live/mangalogue-hinotori-2026')
 assert.equal(row.linkedSource.record.media_viewed,true)
 assert.equal(row.linkedSource.record.reaction.votes,null)
 assert.equal(row.record.eval_status.live_metrics,'未測定')
 const model=JSON.parse(readFileSync('public/data/jp-human-motives-2024-26-v0.1.json','utf8'))
 assert.equal(row.record.audience.model_ref,model.id)
 assert.equal(row.record.audience.model_version,model.release)
 assert.ok(model.relations.some(r=>r.id===row.record.audience.relation_ref && r.media==='X'))
 for(const excluded of [row.record.id,row.linkedSource.record.id,row.linkedSource.record.source_url]){
  assert.ok(!query([excluded]).drafts.some(x=>x.record.id===row.record.id))
 }
})

function browser(search) {
 function element(value='') {
  return {value,hidden:true,checked:false,textContent:'',handlers:{},focus(){this.focused=true},
   addEventListener(type,fn){this.handlers[type]=fn},fire(type){this.handlers[type]?.()}}
 }
 const ids=Object.fromEntries(['interactive','mode-label','second','question','reveal','restart','feedback'].map(id=>[id,element()]))
 const choices=['work','cash','both'].map(value=>element(value))
 const document={getElementById:id=>ids[id],querySelectorAll:()=>choices}
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
 assert.ok(script)
 vm.runInNewContext(script,{document,location:{search},URLSearchParams})
 return {ids,choices}
}

test('guided and full text modes disclose the same answer and reset correctly',()=>{
 for(const [search,secondHidden] of [['',true],['?mode=baseline',false]]){
  const {ids,choices}=browser(search)
  assert.equal(ids.interactive.hidden,false)
  assert.equal(ids.second.hidden,secondHidden)
  assert.equal(ids.question.hidden,true)
  ids.reveal.fire('click')
  assert.equal(ids.second.hidden,false)
  assert.equal(ids.question.hidden,false)
  choices[1].checked=true
  choices[1].fire('change')
  assert.match(ids.feedback.textContent,/これからの支払い/)
  choices[1].checked=false
  choices[0].checked=true
  choices[0].fire('change')
  assert.match(ids.feedback.textContent,/finished と will pay/)
  ids.restart.fire('click')
  assert.equal(ids.second.hidden,secondHidden)
  assert.equal(ids.question.hidden,true)
  assert.equal(ids.feedback.hidden,true)
  assert.ok(choices.every(c=>!c.checked))
 }
})
test('artifact contains original bilingual facts and no remote execution or tracking',()=>{
 assert.match(html,/We finished the job on Friday\./)
 assert.match(html,/The client will pay on Monday\./)
 assert.doesNotMatch(html,/<script[^>]+src=|fetch\(|XMLHttpRequest|localStorage|sessionStorage|sendBeacon/)
})
