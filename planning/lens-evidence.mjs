import {readFileSync} from 'node:fs'
import {sources,rowsFor} from '../public/observed-search-model.mjs'
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'))
const publicData=file=>read('../public/data/'+file)
const routes={
 'jp/one-bowl-dinner':['cooking-demo','missing-half','同じ夕食の調理時間と洗い物を並べ、見えにくい片付け負担を選択後に確認する。'],
 'jp/cafe':['social-wordplay','last-train','メッセージと対面、笑顔と手元。二つの合図が食い違う瞬間を見せる。'],
 'jp/kind':['design-observer','mute','写真を撮る人と議事録を書く人。参加者の記録から、記録係自身が消える。'],
 'jp/keys':['desk-layout','one-word','刻印や一語だけで答えを決めさせ、配列や直前の問いで判断を変える。'],
 'jp/voice':['guitar-practice','one-word','声色だけを変える試作と、声色を固定し会話を変える試作を対比する。'],
 'jp/loop':['suika-puzzle','mute','反復が途切れる一拍に注目させる。仕事の終わりを崩す一音に移す。'],
 'jp/name':['social-wordplay','second-chair','一つの席や名前を誰に渡すか。先に決めたルールを後から明かす。'],
 'jp/nori':['cooking-demo','missing-half','日々の作業が消えた瞬間から、普段は数えない負担へ目を移す。'],
 'jp/letter-memory':['social-wordplay','mute','会釈の繰り返しを、退室後にも続く仕事の身振りへ移す。'],
 'jp/metro-time-gate':['design-observer','missing-half','紙片を重ねる操作を、当番表と実負担を照合する場面へ移す。'],
 'jp/fish-observation':['desk-layout','one-word','短い英文だけで判断した後に参照条文を開き、同意書の有無で結果を変える。']
}
export function evidence(rows,solo){
 const jp=read('data/japan.json')
 const records=sources.flatMap(s=>rowsFor(s,publicData(s.file)).map(x=>({...x,jp:s.file.startsWith('jp-')})))
 const ids=new Set(rows.map(x=>x.id))
 const paths=jp.links.map(l=>{
  const d=publicData(l.file),o=d[l.section].find(x=>x.id===l.rowId)
  if(!o||d.release!==l.release)throw Error(l.id)
  const src=d.source??(Array.isArray(d.sources)?d.sources.find(x=>x.id===o.sourceId):d.sources[o.source])
  const cohort=d.cohorts?.find(x=>x.id===o.base)
  const work=jp.works.find(x=>x.id===l.work),report=jp.evidence.find(x=>x.work===l.work)
  const trial=jp.trials.find(x=>x.link===l.id)
  const pattern=jp.patterns.find(x=>x.id===trial.pattern)
  const route=routes[l.work]
  if(!route)throw Error('Missing lens route: '+l.work)
  const [model,to,why]=route,plan='transfer/'+to
  if(!ids.has(model)||!ids.has(plan)||!src.url||!work||!report||!pattern)throw Error(l.work)
  let index=records.findIndex(x=>x.sourceUrl===src.url&&o.rates&&x.names[0]===o.label&&o.rates[x.names[1]]!=null)
  if(index<0){
   if(o.rates)throw Error(l.rowId)
   const base=cohort?cohort.label+' '+cohort.n+'人':o.population||o.scope||src.population||src.scope
   index=records.push({source:'route-'+l.section,sourceLabel:o.condition?'人と媒体':'市場の観測',jp:true,
    names:[o.label||o.condition,o.media].filter(Boolean),metric:o.condition?'利用傾向':o.label,
    value:o.finding??String(o.value??o.rate)+(o.unit??'%'),base,period:o.period||src.period||src.surveyDate,
    sourceUrl:src.url,limitations:o.limit||d.limitations,attribution:d.attribution||src.publisher})-1
  }
  return {l,work,report,trial,pattern,model,plan,why,index}
 })
 return {records,paths,solo,sourceCount:sources.length}
}
