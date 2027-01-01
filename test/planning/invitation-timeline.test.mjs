import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const html=readFileSync('planning/artifacts/which-invitation-first.html','utf8')
const data=JSON.parse(readFileSync('planning/data/jp_expansion_r37.json','utf8'))
function query(exclude=[]) {
 return JSON.parse(execFileSync(process.execPath,['planning/cli/main.mjs'],{
  encoding:'utf8',input:JSON.stringify({schema:1,mode:'create',purpose:'acquisition',market:'JP',
   project:'MY-70',goal:'恋愛メッセージ 空けといた concept/romance/invitation-timeline',exclude,limit:20}),
  env:Object.fromEntries(Object.entries(process.env).filter(([k])=>!['PLANNING_DB','PLANNING_SNAPSHOT'].includes(k)))
 })).discovery
}
test('invitation scene is linked to a text-only source and qualified survey',()=>{
 const row=query().drafts.find(x=>x.record.id==='concept/romance/invitation-timeline')
 assert.ok(row)
 assert.equal(row.linkedSource.record.id,'jp/editorial/reverse-video-quiz')
 assert.equal(row.linkedSource.group,'unclassified')
 assert.equal(row.linkedSource.record.media_viewed,false)
 assert.equal(row.linkedSource.record.reaction.votes,null)
 assert.equal(row.record.eval_status.live_metrics,'未測定')
 const audience=row.record.audience
 const model=JSON.parse(readFileSync('public/data/'+audience.model_file,'utf8'))
 assert.equal(audience.model_ref,model.id)
 assert.equal(audience.model_version,model.release)
 const evidence=model.observations.find(x=>x.id===audience.relation_ref)
 assert.equal(evidence.sourceId,'pileup-2026')
 assert.equal(evidence.value,24.8)
 assert.match(evidence.limits,/自己申告/)
 for(const excluded of [row.record.id,row.linkedSource.record.id,row.linkedSource.record.source_url]){
  assert.ok(!query([excluded]).drafts.some(x=>x.record.id===row.record.id))
 }
})

function browser(search) {
 function element(dataset={}) {
  return {dataset,hidden:false,disabled:false,textContent:'',attrs:{},handlers:{},
   setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.handlers[k]=f},
   click(){if(!this.disabled)this.handlers.click?.()}}
 }
 const ids=Object.fromEntries(['play','next','rewind','feedback','controls','mode-label','clock'].map(x=>[x,element()]))
 const events=[1,2,3,1,2,3].map(step=>element({step:String(step)}))
 const answers=['A','B'].map(answer=>element({answer}))
 const document={getElementById:id=>ids[id],querySelectorAll:s=>s==='[data-step]'?events:answers}
 let interval=null
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
 assert.ok(script)
 vm.runInNewContext(script,{document,location:{search},URLSearchParams,
  setInterval:fn=>{interval=fn;return 1},clearInterval:()=>{interval=null}})
 return {ids,events,answers,tick:()=>interval?.(),isPlaying:()=>interval!==null}
}
test('guided mode reveals in order, pauses, answers and resets',()=>{
 const b=browser('')
 assert.ok(b.events.every(e=>e.hidden))
 assert.ok(b.answers.every(a=>a.disabled))
 b.ids.play.click()
 assert.ok(b.isPlaying())
 b.tick()
 assert.equal(b.events.filter(e=>!e.hidden).length,2)
 b.ids.play.click()
 assert.equal(b.isPlaying(),false)
 b.ids.next.click()
 assert.equal(b.events.filter(e=>!e.hidden).length,4)
 b.ids.next.click()
 assert.ok(b.events.every(e=>!e.hidden))
 assert.ok(b.answers.every(a=>!a.disabled))
 b.answers[1].click()
 assert.match(b.ids.feedback.textContent,/予定変更が先|予定を動かし/)
 assert.equal(b.answers[1].attrs['aria-pressed'],'true')
 b.answers[0].click()
 assert.match(b.ids.feedback.textContent,/A です/)
 b.ids.rewind.click()
 assert.ok(b.events.every(e=>e.hidden))
 assert.equal(b.ids.feedback.hidden,true)
 b.ids.play.click()
 b.tick();b.tick();b.tick()
 assert.equal(b.isPlaying(),false)
 assert.ok(b.events.every(e=>!e.hidden))
})
test('full-text control reveals the same events and answer immediately',()=>{
 const b=browser('?mode=baseline')
 assert.equal(b.ids.controls.hidden,true)
 assert.ok(b.events.every(e=>!e.hidden))
 assert.ok(b.answers.every(a=>!a.disabled))
 b.answers[0].click()
 assert.match(b.ids.feedback.textContent,/19:00.*19:02/)
 assert.match(html,/誘いが届いてから予定を動かしたのは/)
 assert.equal((html.match(/data-step="/g)||[]).length,6)
 assert.doesNotMatch(html,/<script[^>]+src=|fetch\(|XMLHttpRequest|sendBeacon|localStorage/)
 assert.equal(data.creative_concepts[0].baseline_mode,'?mode=baseline')
})
