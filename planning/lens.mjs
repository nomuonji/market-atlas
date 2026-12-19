import {readFileSync,writeFileSync} from 'node:fs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const {axes,profiles}=JSON.parse(read('../public/data/public-taste-space-jp-v0.4.json'))
const refs=JSON.parse(read('data/solo.json'))
const notes={
 'last-train':['二軒目と終電','hlmhm','初デートの一言から入れる','専門技法は不要','表情と画面の文字を合わせる','誘いと手元が食い違う','行動の意味を読み直す'],
 'second-chair':['断った理由','hllmh','会話だけで始まる','専門知識不要','過去の事情を読む','時系列を巻き戻す','失礼さの判断を組み直す'],
 'missing-half':['当番表の半分','hmlmh','紙を折る日常動作','当番と実負担の区別が要る','表と履歴を読む','重ねると偏りが現れる','公平の基準を問い直す'],
 'mute':['退室後の靴','hlhmm','仕事の終わりを描く','技術不要','通知音と靴の動き','左右の動きが分かれる','退室と終業の差を考える'],
 'one-word':['同じ Sure.','mmhhm','短い英文の理解が必要','依頼と許可の使い分け','同じ声を聞き比べる','役割を当てる遊び','直前の問いと照合する']
}
const plans=JSON.parse(read('data/scene-transfers.json')).flatMap(c=>{
 const note=notes[c.id.split('/')[1]]
 if(!note)return []
 const [label,bands,...why]=note
 const ref=refs.find(r=>r.id===c.source)
 const positions=Object.fromEntries(axes.map((a,i)=>[a.id,{band:({l:'low',m:'mid',h:'high'})[bands[i]],reason:why[i]}]))
 return [{...c,label,positions,anchor:{name:ref.event,url:ref.sources[0],fact:ref.observed},alternative:ref.limit}]
})
const data=JSON.stringify({axes,rows:[...profiles,...plans]}).replaceAll('<','\\u003c')
writeFileSync('market-atlas-lens.html',read('lens.html').replace('/*DATA*/',()=>data))
