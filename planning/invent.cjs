// Idea generation has no dependency on the market or competitive catalog.
const fields=['scene','role','prop','desire','barrier','hook','paidExperience','control','rejectIf']
function draft(seed){
 if(!seed || Object.keys(seed).some(k=>!fields.includes(k))) throw Error('unexpected seed')
 const clean={}
 for(const key of fields){
  if(typeof seed[key]!=='string'||!seed[key].trim()) throw Error(key)
  clean[key]=seed[key].trim()
 }
 const {scene,role,prop,desire,barrier}=clean
 return {seed:clean,variants:[
  {axis:'不在',scene:scene+'の翌日。'+role+'が消えた。'+prop+'のどこに、いなくなった人の価値が残る？'},
  {axis:'逆転',scene:scene+'で、'+role+'が審査される側になる。'+prop+'に何を書けば「'+desire+'」が漏れる？'},
  {axis:'代償',scene:scene+'で「'+barrier+'」が解消した。代わりに'+prop+'から何が失われると、取り戻すために払う？'}
 ]}
}
module.exports=function invent(x){
 if(!x||Array.isArray(x))throw Error('input')
 if(['explore','select'].includes(x.phase))return require('./options.cjs')(x,module.exports)
 if(x.phase==='draft'){
  if(Object.keys(x).some(k=>!['phase','seed'].includes(k)))throw Error('blind phase')
  return {phase:'draft',decision:'発想のみ',...draft(x.seed)}
 }
 if(x.phase!=='compare'||x.draft?.phase!=='draft'||!Array.isArray(x.sources))throw Error('phase')
 const original=draft(x.draft.seed)
 if(JSON.stringify(original.variants)!==JSON.stringify(x.draft.variants))throw Error('variant mismatch')
 const usable=x.sources.filter(s=>s&&typeof s.fact==='string'&&s.fact.trim()&&
  typeof s.url==='string'&&/^https?:\/\//.test(s.url)&&URL.canParse(s.url)&&
  /^\d{4}-\d{2}-\d{2}$/.test(s.date)&&Number.isFinite(Date.parse(s.date))&&new Date(s.date).toISOString().startsWith(s.date))
 const paid=usable.filter(s=>s.sameNeed===true&&typeof s.bridge==='string'&&s.bridge.trim()&&
  (s.kind==='buyerReview'||(['sale','settled'].includes(s.kind)&&Number.isInteger(s.count)&&s.count>0)))
 const overlaps=usable.filter(s=>s.sameOffer===true)
 const controls=usable.filter(s=>s.role==='alternative'&&!paid.includes(s)&&paid.some(p=>p.url!==s.url))
 const decision=overlaps.length?'差別化を再検討':!paid.length?'支払理由を調査':!controls.length?'代替を調査':'--edgeで要審査'
 return {phase:'compare',original,decision,paid,overlaps,controls,ignored:x.sources.length-usable.length}
}
