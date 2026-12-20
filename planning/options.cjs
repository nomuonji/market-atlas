// Generate different buyer actions before looking at comparable offers.
const text=v=>typeof v==='string'&&v.trim().length>0
function explore(input){
 const keys=['scene','buyer','prop','loss']
 if(!input||Object.keys(input).some(k=>!keys.includes(k))||!keys.every(k=>text(input[k])))throw Error('brief')
 const {scene,buyer,prop,loss}=input
 const make=(id,mechanism,hook,action,offer,price,control,query)=>({
  id,mechanism,buyer,hook,action,offer,priceJPY:price,control,query,
  cta:offer+'の納品例と料金を見る（仮価格'+price+'円）',
  rejectIf:'同じ流入元・価格で各100訪問後、購入ゼロまたは対照の購入率以下なら保留。未達は未判定。'
 })
 return {phase:'explore',input,ideas:[
  make('detail','痕跡の保存',scene+'。'+prop+'の、一番汚れたところだけは消さないでください。',
   '全体写真と使い込んだ部分の拡大を並べ、残したい一点を選ぶ',
   prop+'の写真から作る原寸部分図と持ち主の一言を添えた印刷用ポストカード2面PDF（寸法指定・修正1回）',
   2800,'同じ写真をきれいに補正した絵はがき',prop+' 写真 傷 そのまま 記念 オーダー'),
  make('duet','記憶の食い違い',prop+'の写真を二人に見せた。話に出てきたのは、別々の日だった。',
   '互いの答えを隠して、最後に使った日の記憶を一行ずつ書く',
   prop+'をめぐる二人の証言を左右に並べ、違った箇所だけを透かしで重ねる折本PDF（回答2通、A4一枚）',
   3600,'二人の回答を時系列にまとめた記念文集',prop+' 思い出 家族 聞き書き プレゼント 依頼'),
  make('route','日常の再演',scene+'の前に、目を閉じて'+prop+'まで歩けますか。',
   '入口からたどる順に音・手触り・目印を3つ書き出す',
   prop+'にたどり着くまでの記憶を再生する三つ折り散歩地図PDF（手描き経路1枚から制作）',
   4800,'同じ場所の間取りポスター',prop+' 思い出 間取り イラスト オーダー')
 ],hypothesis:buyer+'が失いたくないものは「'+loss+'」。購入は未確認。'}
}
module.exports=(x,invent)=>{
 if(x.phase==='explore'){
  if(Object.keys(x).some(k=>!['phase','input'].includes(k)))throw Error('blind')
  return explore(x.input)
 }
 const original=explore(x.original?.input)
 if(!require('node:util').isDeepStrictEqual(original,x.original)||!Array.isArray(x.sources))throw Error('invalid original')
 const ids=original.ideas.map(i=>i.id)
 if(x.sources.some(s=>!ids.includes(s?.idea)))throw Error('unknown idea')
 const results=original.ideas.map(i=>{
  const sources=x.sources.filter(s=>s.idea===i.id)
  const seed={...original.input,role:i.buyer,desire:original.input.loss,barrier:original.input.scene,
   hook:i.hook,paidExperience:i.offer,control:i.control,rejectIf:i.rejectIf}
  delete seed.buyer
  delete seed.loss
  const draft=invent({phase:'draft',seed})
  const r=invent({phase:'compare',draft,sources})
  const duplicate=(x.history||[]).some(h=>h.mechanism===i.mechanism&&h.buyer===i.buyer)
  const direct=r.paid.filter(p=>p.forThisOffer===true)
  const decision=duplicate?'既出':r.overlaps.length?'差別化を再検討':!r.paid.length?'支払理由を調査':
   !r.controls.length?'代替を調査':!direct.length?'転用先の支払いを調査':'--edgeで要審査'
  return {idea:i,decision,paid:r.paid,controls:r.controls,overlaps:r.overlaps,ignored:r.ignored,
   next:decision==='--edgeで要審査'?{buyer:i.buyer,hook:i.hook,cta:i.cta,offer:i.offer,edge:i.mechanism,sources}:null}
 })
 const order=['--edgeで要審査','転用先の支払いを調査','代替を調査','支払理由を調査']
 const priority=order.find(d=>results.some(r=>r.decision===d))
 return {results,investigate:results.filter(r=>r.decision===priority).map(r=>r.idea.id)}
}
