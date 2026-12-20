import test from 'node:test'
import assert from 'node:assert/strict'
import invent from './invent.cjs'
const seed={scene:'送別会',role:'幹事',prop:'座席表',desire:'惜しまれたい',barrier:'本人には聞けない',hook:'空席が一つ',paidExperience:'翌日の会議録',control:'送別の寄せ書き',rejectIf:'再訪なし'}
const draft=invent({phase:'draft',seed})
const review={fact:'buyer explanation',bridge:'missing role',date:'2026-12-21',url:'https://example.org/item',kind:'buyerReview',sameNeed:true}
const alt={...review,kind:'listing',url:'https://example.org/free',role:'alternative'}
const run=(...sources)=>invent({phase:'compare',draft,sources})
test('blind phase rejects catalog inputs, accepts no sales',()=>{
 assert.equal(draft.variants.length,3)
 assert.throws(()=>invent({phase:'draft',seed,sources:[]}))
 assert.throws(()=>invent({phase:'draft',seed:{...seed,price:1}}))
})
test('adjacency never approves a business',()=>{
 for(const change of [{kind:'listing'},{kind:'sale',count:0},{bridge:''},{sameNeed:false},{date:'2026-02-31'}])
  assert.equal(run({...review,...change},alt).paid.length,0)
 assert.equal(run(review).decision,'代替を調査')
 assert.equal(run(review,alt).decision,'--edgeで要審査')
 assert.equal(run(review,{...alt,sameOffer:true}).decision,'差別化を再検討')
 assert.deepEqual(run(review).original.seed,seed)
})

test('specific options keep history and evidence separate',()=>{
 const input={scene:'引越し',buyer:'家族',prop:'柱',loss:'成長の跡'}
 const original=invent({phase:'explore',input})
 assert.throws(()=>invent({phase:'explore',input,sources:[]}))
 const choose=(e,history=[])=>invent({phase:'select',original,history,sources:[{...review,idea:'detail',...e},{...alt,idea:'detail'}]})
 const t=choose({})
 assert.equal(t.results[0].decision,'転用先の支払いを調査')
 assert.equal(t.results[1].paid.length,0)
 assert.equal(t.results[0].next,null)
 assert.equal(choose({forThisOffer:true}).results[0].next.offer,original.ideas[0].offer)
 assert.equal(choose({sameOffer:true}).investigate.includes('detail'),false)
 assert.equal(choose({},[original.ideas[0]]).results[0].decision,'既出')
 assert.throws(()=>invent({phase:'select',sources:[],original:{...original,ideas:[]}}))
})
