import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const html=readFileSync('planning/artifacts/shadow-owner.html','utf8')
const code=html.match(/<script id="game-code">([\s\S]*?)<\/script>/)?.[1]
assert.ok(code)
const study=JSON.parse(readFileSync('planning/data/shadow-owner-study.json','utf8'))
function boot(search=''){
 const el={innerHTML:'',focused:false,querySelector(){return {setAttribute(){},focus:()=>{this.focused=true}}},addEventListener(_type,fn){this.click=fn}}
 const api=runInNewContext(code+'\n;({pieces,rounds,match,newState,step})',
  {document:{getElementById(){return el}},location:{search},URLSearchParams})
 return {api,el}
}
function click(el,type,id,mode){
 el.click({target:{closest(){return {dataset:{action:type,id,mode}}}}})
}
test('each pair of views identifies exactly one exhibit; either view alone is ambiguous',()=>{
 const {api}=boot()
 assert.equal(api.rounds.length,4)
 assert.equal(new Set(api.rounds.map(r=>api.match(r)[0].id)).size,4)
 for(const r of api.rounds){
  assert.equal(api.match(r).length,1)
  assert.equal(api.pieces.filter(p=>p.front===r.front).length,2)
  assert.equal(api.pieces.filter(p=>p.top===r.top).length,2)
 }
})
test('handoff hides the catalog and only an actual choice reveals the solution',()=>{
 const {el}=boot()
 click(el,'start')
 assert.match(el.innerHTML,/案内係だけが読む/)
 assert.equal(el.focused,true)
 click(el,'pass')
 assert.match(el.innerHTML,/一覧は隠れています/)
 assert.doesNotMatch(el.innerHTML,/立方体/)
 click(el,'ready')
 assert.match(el.innerHTML,/観測係の影/)
 assert.doesNotMatch(el.innerHTML,/正解は/)
 click(el,'choose','Z')
 assert.match(el.innerHTML,/観測係の影/)
 click(el,'choose','A')
 assert.match(el.innerHTML,/影が違います/)
 click(el,'next')
 assert.match(el.innerHTML,/第 2 \/ 4 問/)
})
test('all correct choices finish and reset; baseline exposes the answer up front',()=>{
 const {el}=boot()
 click(el,'start')
 for(const id of ['B','C','A','D']){
  click(el,'pass');click(el,'ready');click(el,'choose',id);click(el,'next')
 }
 assert.match(el.innerHTML,/もう一つ考える/)
 click(el,'transfer','no')
 assert.match(el.innerHTML,/4 \/ 4 問が一致/)
 assert.match(el.innerHTML,/最後の問題は正解/)
 click(el,'reset')
 assert.match(el.innerHTML,/準備/)
 const baseline=boot('?mode=baseline').el
 click(baseline,'start')
 assert.match(baseline.innerHTML,/答えを先に確認/)
 assert.match(baseline.innerHTML,/B　立方体/)
})
test('the study distinguishes observation, hypotheses and unmeasured effects',()=>{
 assert.equal(study.effect,'unmeasured')
 assert.equal(study.references.length,3)
 assert.ok(study.references.some(r=>r.role==='ordinary_reference'&&r.limits))
 assert.ok(study.test.includes('分母')&&study.test.includes('未測定'))
 assert.doesNotMatch(html,/https?:\/\//)
})
