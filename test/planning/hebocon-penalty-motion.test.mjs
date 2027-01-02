import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const html=readFileSync('planning/artifacts/hebocon-penalty-motion.html','utf8')
const study=JSON.parse(readFileSync('planning/data/hebocon-motion-study.json','utf8'))
function browser(){
 const elements={}
 function el(id){
  if(!elements[id])elements[id]={textContent:'',value:'',hidden:false,handlers:{},attrs:{},
   setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.handlers[k]=f},
   fire(k){this.handlers[k]?.()}}
  return elements[id]
 }
 el('variant').value='visual'
 const frames=[]
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
 assert.ok(script)
 vm.runInNewContext(script,{document:{getElementById:el},requestAnimationFrame:f=>frames.push(f)})
 return {el,frames,frame:t=>frames.shift()?.(t)}
}
test('visual scenes preserve the two score cases and control uses the same facts',()=>{
 const b=browser()
 assert.match(b.el('score').textContent,/10/)
 b.el('seek').value='7';b.el('seek').fire('input')
 assert.equal(b.el('score').textContent,'+10')
 b.el('seek').value='13';b.el('seek').fire('input')
 assert.equal(b.el('score').textContent,'10 − 6 = 4')
 b.el('seek').value='19';b.el('seek').fire('input')
 assert.equal(b.el('score').textContent,'10 − 0 = 10')
 b.el('variant').value='control';b.el('variant').fire('change')
 assert.equal(b.el('visual').hidden,true)
 assert.equal(b.el('control-card').hidden,false)
 assert.equal(b.el('control-score').textContent,b.el('score').textContent)
 assert.equal(b.el('control-text').textContent,b.el('body').textContent)
})
test('play, pause, seek, end and restart keep the timeline bounded',()=>{
 const b=browser()
 b.el('play').fire('click');b.frame(1000);b.frame(14000)
 assert.match(b.el('title').textContent,/自動操縦/)
 b.el('play').fire('click')
 assert.equal(b.el('play').textContent,'再生')
 b.el('seek').value='24';b.el('seek').fire('input')
 assert.equal(b.el('play').textContent,'もう一度')
 b.el('play').fire('click')
 b.frame(15000) // A callback from before the pause must be ignored.
 assert.notEqual(b.el('clock').textContent,'24 / 24秒')
 b.frame(16000);b.frame(41000)
 assert.equal(b.el('clock').textContent,'24 / 24秒')
 b.el('restart').fire('click')
 assert.equal(b.el('clock').textContent,'0 / 24秒')
})
test('study identifies sources, missing observations and comparison limits',()=>{
 assert.equal(study.artifact,'planning/artifacts/hebocon-penalty-motion.html')
 assert.equal(study.sources.length,2)
 assert.equal(study.measurement.status,'unmeasured')
 assert.equal(study.measurement.reach,null)
 assert.equal(study.measurement.conversion,null)
 assert.ok(study.comparison.judgments.length>=5)
 for(const s of study.sources)assert.ok(html.includes(s.url))
})
