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
