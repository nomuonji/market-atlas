// 同一期間・同一通貨・同一到達群。金額は総額。実利益の認定には使わない。
function product(value){
 if(typeof value!=='string'||!URL.canParse(value))return null
 const u=new URL(value)
 if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return null
 for(const k of [...u.searchParams.keys()])if(/^utm_/i.test(k))u.searchParams.delete(k)
 u.searchParams.sort()
 return u.href
}
function screen(x){
 const missing=[],stop=[]
 const ref=k=>typeof x[k]==='string'&&x[k].trim()&&!/^(unknown|未確認|不明|なし)$/i.test(x[k].trim())
 for(const k of ['modelId','planId','buyer','hook','cta','offer','edge','channel','period','currency'])if(!ref(k))missing.push(k)
 const rows=(Array.isArray(x.sources)?x.sources:[]).filter(r=>r&&/^https?:\/\/[^/]+\//.test(r.url)&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&typeof r.fact==='string'&&r.fact.trim()&&Number.isFinite(Date.parse(r.date))&&new Date(r.date).toISOString().startsWith(r.date)&&URL.canParse(r.url))
 const paid=rows.filter(r=>r.sameNeed===true&&(['sale','settled'].includes(r.kind)&&Number.isInteger(r.count)&&r.count>0||r.kind==='buyerReview'))
 const target=product(x.offerUrl??x.offer)
 const matched=paid.filter(r=>target&&product(r.productUrl??r.url)===target)
 const evidence=matched.length?'target':paid.length?'adjacent':'none'
 if(x.route==='affiliate'&&!matched.length)missing.push('紹介商品と支払理由が一致する取引根拠')
 if(!paid.length)missing.push('同じ支払理由の取引根拠')
 if(!rows.some(r=>r.role==='competitor'))missing.push('競合実物')
 if(!rows.some(r=>r.role==='alternative'&&rows.some(c=>c.role==='competitor'&&c.url!==r.url)))missing.push('別の代替手段')
 if(rows.some(r=>r.sameOffer===true)&&!ref('advantageEvidence'))stop.push('同等供給あり・優位未立証')
 if(!ref('advantageEvidence'))missing.push('差の実証')
 if(!Number.isInteger(x.reached)||x.reached<=0||!ref('reachSource'))missing.push('自前の実到達')
 // Distribution must identify who brings the buyer and who receives the reward.
 // A channel name or an estimated audience alone cannot establish attribution.
 const d=x.distribution
 const present=v=>typeof v==='string'&&v.trim()&&!/^(unknown|未確認|不明|なし)$/i.test(v.trim())
 for(const k of ['operator','payer','beneficiary','costBearer','permissionSource','attributionSource'])
  if(!d||!present(d[k]))missing.push('流通根拠: '+k)
 if(d&&d.permissionConfirmed!==true)missing.push('掲載・紹介の許可')
 if(d&&d.attributionConfirmed!==true)missing.push('成果の帰属確認')
 const keys=['reward','fees','cost','acquisition','minutes','hourly']
 for(const k of keys)if(!Number.isFinite(x[k])||x[k]<0)missing.push(k)
 if(!ref('basis')||!['direct','affiliate'].includes(x.route))missing.push('商流・収支根拠')
 const net=keys.every(k=>Number.isFinite(x[k])&&x[k]>=0)?x.reward-x.fees-x.cost-x.acquisition-x.minutes*x.hourly/60:null
 if(net!==null&&net<=0)stop.push('時間費用込み赤字または収支ゼロ')
 return {evidence,decision:stop.length?'見送り':missing.length?'保留':'正式審査へ',stop,missing,scenarioSurplus:net}
}
const cases=require('./data/edge.json')
const models=require('./data/real_niche_business_models_2026_12.json').models
module.exports=function evaluate(x){
 if(!x||Array.isArray(x)||typeof x!=='object'||(x.sources!==undefined&&!Array.isArray(x.sources))) throw Error('input')
 const item=cases.find(c=>c.id===x.caseId)
 if(x.caseId&&!item) throw Error('case')
 const model=models.find(m=>m.id===x.modelId)
 const sources=[...(item?.sources||[]),...(x.sources||[])]
 const result=screen({...x,edge:item?.edge||x.edge,sources})
 return {...result,edge:item?.edge||x.edge,model:model?.name||null,sources}
}