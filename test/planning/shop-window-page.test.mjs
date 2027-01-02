import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const html=readFileSync('planning/artifacts/shop-window-page.html','utf8')
const data=JSON.parse(readFileSync('planning/data/jp_expansion_r38.json','utf8'))
function browser(search=''){
 function element(dataset={}) {
  return {dataset,attrs:{},handlers:{},hidden:false,textContent:'',
   setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.handlers[k]=f},click(){this.handlers.click?.()}}
 }
 const ids=Object.fromEntries(['piece','controls','reset','mode-label','feedback','check'].map(k=>[k,element()]))
 const buttons=['A','B','C'].map(window=>element({window}))
 const document={getElementById:k=>ids[k],querySelectorAll:()=>buttons}
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
 assert.ok(script)
 vm.runInNewContext(script,{document,location:{search},URLSearchParams})
 return {ids,buttons}
}
test('visual puzzle moves the paper, checks the choice and resets',()=>{
 const b=browser()
 assert.equal(b.ids.piece.attrs.transform,'translate(120 0)')
 assert.equal(b.ids.feedback.hidden,true)
 b.buttons[2].click()
 assert.equal(b.ids.piece.attrs.transform,'translate(540 0)')
 b.ids.check.click()
 assert.match(b.ids.feedback.textContent,/輪郭が合いません/)
 b.buttons[1].click()
 assert.equal(b.ids.feedback.hidden,true)
 assert.equal(b.buttons[1].attrs['aria-pressed'],'true')
 b.ids.check.click()
 assert.match(b.ids.feedback.textContent,/B です/)
 b.ids.reset.click()
 assert.equal(b.ids.piece.attrs.transform,'translate(120 0)')
 assert.equal(b.ids.feedback.hidden,true)
})
test('baseline shows the same picture and answer immediately',()=>{
 const b=browser('?mode=baseline')
 assert.equal(b.ids.controls.hidden,true)
 assert.equal(b.ids.piece.attrs.transform,'translate(330 0)')
 assert.equal(b.ids.feedback.hidden,false)
 assert.match(b.ids.feedback.textContent,/B です/)
 assert.doesNotMatch(html,/<script[^>]+src=|fetch\(|XMLHttpRequest|sendBeacon|localStorage/)
})
test('research and audience evidence remain separate from results',()=>{
 const concept=data.creative_concepts[0]
 assert.ok(data.cases.some(c=>c.id===concept.source_case_id && c.media_viewed))
 assert.ok(data.cases.some(c=>c.id===concept.control_case_id))
 assert.equal(concept.eval_status.live_metrics,'未測定')
 const model=JSON.parse(readFileSync('public/data/'+concept.audience.model_file,'utf8'))
 assert.equal(model.id,concept.audience.model_ref)
 assert.equal(model.release,concept.audience.model_version)
 assert.ok(model.activities.some(a=>a.id===concept.audience.relation_ref && a.value===36.8))
 assert.match(concept.audience.limits,/共同分布/)
})
