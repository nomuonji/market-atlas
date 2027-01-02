import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import vm from 'node:vm'

const html=readFileSync('planning/artifacts/termination-clause.html','utf8')
function browser(search=''){
  function element(dataset={}){
    return {dataset,attrs:{},handlers:{},hidden:false,disabled:false,textContent:'',
      setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.handlers[k]=f},
      click(){if(!this.disabled)this.handlers.click?.()}}
  }
  const ids=Object.fromEntries(['consent','section8','reveal','quiz','check','feedback','reset'].map(k=>[k,element()]))
  const scenarios=['missing','signed'].map(scenario=>element({scenario}))
  const answers=['yes','no'].map(answer=>element({answer}))
  const document={getElementById:k=>ids[k],querySelectorAll:s=>s==='[data-scenario]'?scenarios:answers}
  const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
  assert.ok(script)
  vm.runInNewContext(script,{document,location:{search},URLSearchParams})
  return {ids,scenarios,answers}
}

test('read the referenced clause and distinguish consent from notice',()=>{
  const b=browser()
  assert.equal(b.ids.section8.hidden,true)
  assert.equal(b.ids.check.disabled,true)
  b.answers[0].click()
  b.ids.check.click()
  assert.equal(b.ids.section8.hidden,false)
  assert.match(b.ids.feedback.textContent,/もう一度/)
  b.answers[1].click()
  b.ids.check.click()
  assert.match(b.ids.feedback.textContent,/通知だけでは足りず/)
  b.scenarios[1].click()
  assert.equal(b.ids.section8.hidden,true)
  assert.equal(b.ids.feedback.hidden,true)
  assert.equal(b.ids.check.disabled,true)
  assert.match(b.ids.consent.textContent,/通知前/)
  b.ids.reveal.click()
  assert.equal(b.ids.section8.hidden,false)
  b.answers[0].click()
  b.ids.check.click()
  assert.match(b.ids.feedback.textContent,/判断は合っています/)
  b.ids.reset.click()
  assert.equal(b.scenarios[0].attrs['aria-pressed'],'true')
  assert.equal(b.ids.section8.hidden,true)
})

test('answer-first version has the same facts and changes with the scenario',()=>{
  const b=browser('?mode=baseline')
  assert.equal(b.ids.quiz.hidden,true)
  assert.equal(b.ids.section8.hidden,false)
  assert.match(b.ids.feedback.textContent,/通知だけでは足りず/)
  b.scenarios[1].click()
  assert.match(b.ids.feedback.textContent,/条件を満たします/)
  assert.doesNotMatch(html,/<script[^>]+src=|fetch\(|XMLHttpRequest|sendBeacon|localStorage/)
})

test('catalog exposes the original source, linked audience and unmeasured trial through the CLI',()=>{
  const input={schema:1,mode:'create',market:'JP',purpose:'acquisition',
    goal:'法律英語の英文契約を読む参加型教材',limit:3}
  const r=spawnSync(process.execPath,['planning/cli/main.mjs'],{
    input:JSON.stringify(input),encoding:'utf8',env:{...process.env,PLANNING_DB:'',PLANNING_SNAPSHOT:''}
  })
  assert.equal(r.status,0,r.stderr+r.stdout)
  const item=JSON.parse(r.stdout).japan.find(x=>x.id==='jp/fish-observation')
  assert.ok(item)
  assert.equal(item.atlas.row.id,'reading')
  assert.equal(item.evidence.status,'unmeasured')
  assert.equal(item.evidence.value,null)
  assert.equal(item.trial.artifact,'planning/artifacts/termination-clause.html')
  assert.equal(item.trial.baseline,'?mode=baseline')
})
