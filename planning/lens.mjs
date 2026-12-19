import {evidence} from './lens-evidence.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const {axes,profiles}=JSON.parse(read('../public/data/public-taste-space-jp-v0.4.json'))
const refs=JSON.parse(read('data/solo.json'))
const notes={
 'receipt':['消したホテル代','hlmhm','家計簿の場面','専門知識不要','書き換えを読む','費目に皮肉','二人の意図を想像'],
 'drawer':['問診票の余白','hlmmm','アンケート形式','医学知識不要','文字と手の動き','横からの追記','言葉の条件を考える'],
 'except':['消した録音','mlmhh','英語の三択','一語に注目','画面と音声','自分で選ぶ','否定の読み落としを見直す'],
 'sofa':['本番用の百円ペン','hlhmm','文具から始める','専門技能不要','へこみの接写','値段と選択が逆','使い跡から理由を読む'],
 'launch':['月曜の会議招待','mmmhm','短い依頼文を読む','英語と仕事の場面','予定表を照合','選んだ答えが返る','役割を読む'],
 'spotlight':['父の栞','hllmh','古本のシール','専門知識不要','名前と日付を読む','視点を移す','父の意図を考える'],
 'pillow':['前歯の合図','hlhhm','食卓から始まる','専門知識不要','指の動きと鏡','気遣いを発見','手の意味を読み替える'],
 'curtain':['送別会のリボン','hlmhm','拍手で場面を示す','技能不要','文字と手元を見る','隠れた名前の発見','幹事の意図を読む'],
 'reprint':['来年度のカバー','hlmmh','家族の会話で入る','試験知識不要','表紙と音声','付け替えの意外性','合否と家族への嘘を推測'],
 'last-train':['二軒目と終電','hlmhm','初デートの一言から入れる','専門技法は不要','表情と画面の文字を合わせる','誘いと手元が食い違う','行動の意味を読み直す'],
 'second-chair':['断った理由','hllmh','会話だけで始まる','専門知識不要','過去の事情を読む','時系列を巻き戻す','失礼さの判断を組み直す'],
 'missing-half':['当番表の半分','hmlmh','紙を折る日常動作','当番と実負担の区別が要る','表と履歴を読む','重ねると偏りが現れる','公平の基準を問い直す'],
 'mute':['退室後の靴','hlhmm','仕事の終わりを描く','技術不要','通知音と靴の動き','左右の動きが分かれる','退室と終業の差を考える'],
 'one-word':['同じ Sure.','mmhhm','短い英文の理解が必要','依頼と許可の使い分け','同じ声を聞き比べる','役割を当てる遊び','直前の問いと照合する']
}
const plans=JSON.parse(read('data/scene-transfers.json')).flatMap(c=>{
 const note=notes[c.id.split('/')[1]]
 if(!note)throw Error('Missing coordinates '+c.id)
 const [label,bands,...why]=note
 const ref=refs.find(r=>r.id===c.source)
 const positions=Object.fromEntries(axes.map((a,i)=>[a.id,{band:({l:'low',m:'mid',h:'high'})[bands[i]],reason:why[i]}]))
 return [{...c,label,positions,anchor:{name:ref.event,url:ref.sources[0],fact:ref.observed},alternative:ref.limit}]
})
const lenses=[
 ['人間','場面に登場する人物が何を守ろうとするか。本人の性格診断には使わない。','体面|人目は関係しない|他人の反応を意識|本音を隠す','公平感|分担なし|役割に差|負担の偏りが争点','決定権|選択なし|個人で調整|誰が決めるかが争点'],
 ['市場','描かれた利用場面の条件。単価・需要・成約率は未計測。','反復性|節目に一度|機会ごと|日々繰り返す','関係者|個人|二者|複数人の調整','時間制約|期限なし|順番や予定あり|今すぐ判断'],
 ['コンテンツ','受け手がどう情報を読み取るか。反応の予測値ではない。','視覚依存|耳だけで成立|映像が補助|画面の細部が鍵','反転|変化なし|意味を補う|先の判断が覆る','対立|争点なし|意図のずれ|責任が割れる'],
 ['企画','試作を最小構成で撮る場合の制作仮説。','実演人数|声か手元のみ|一人の演技|二人以上','編集負荷|一場面|前後の切替|同期・合成','小道具|不要|一点|複数']
]
const scores={
 'receipt':['hhh hmh hhh lmh','隠したい出費／負担の付け替え／誰が費目を決めるか','毎月／夫婦／記帳時','手書き／知っていた側へ反転／出費の対立','手元／時間差で撮る／帳簿と筆記具'],
 'drawer':['mlm lmm hhm llm','家族の目／負担は争点外／回答を足す','相談の節目／二人／記入中','余白が鍵／条件の追加で意味が変わる／認識差','手元／俯瞰／自作紙面'],
 'except':['hll hlh mhm lml','自信を隠す／分担なし／個人の回答','日々の演習／一人／即答','画面と声／否定の反転／自信と実力の差','録音／下線を追加／画面のみ'],
 'sofa':['llm mlh hml lmh','人目より使い勝手／分担なし／自分で選ぶ','試験ごと／受験者／本番直前','軸の接写／理由を補う／対立なし','手元／接写に切替／筆記具と袋'],
 'launch':['mhh hmh hhh lmm','上司の目／追加業務／担当が曖昧','日常の依頼／上司と本人／週明けの期限','予定表が鍵／発表者に変化／責任の衝突','画面だけ／日付の切替／予定表'],
 'spotlight':['mlm lml hhm lmh','家族の視線／分担なし／本人が売った','遺品整理／親子／期限なし','名前が鍵／本が戻る／親子の思いの差','手元／レシートに切替／本とシールとレシート'],
 'pillow':['hlm mmh hhm hmh','失敗を隠す／分担なし／本人が対処','食事ごと／二人／今伝える必要','口元が鍵／仕草の意味が逆転／意図のずれ','二人／鏡を挟む／海苔と鏡'],
 'curtain':['hml lhh hhm hhm','幹事の体面／役割の違い／選択なし','送別の節目／参加者多数／今隠す','リボンが鍵／祝福の裏に再利用／気まずさ','複数人／前景と背景を同期／花束'],
 'reprint':['hlm lmm hhm mmh','家族に隠す／分担なし／一人で決断','試験の節目／親子／発表後','カバーが鍵／処分から偽装へ／認識差','手元と声／玄関へ切替／複数の本'],
 'last-train':['hlm mmh hhm mmm','笑顔で帰宅の意図を伏せる／分担はない／自分で列車を選ぶ','デートごと／二人／発車までに選ぶ','検索画面が鍵／誘いと逆の行動／意図の差','一人の顔／手元に切替／スマホ'],
 'second-chair':['mhh mhm lhh lmm','失礼に見える／前回の負担／同席の可否','誘う機会ごと／友人を含む／日程調整','会話で成立／断った意味が逆転／支払いを巡る対立','声で再現／回想に切替／伝票'],
 'missing-half':['lhh hhm hhh lhh','人目より分担／偏る夜間対応／当番の交渉','連日の当番／家族と介護対象者／当番の予定','表が鍵／平等が覆る／負担の争い','手元のみ／履歴を重ねる／表と端末'],
 'mute':['mhh hmh hmh hhh','依頼を断りづらい／残務の偏り／退勤を左右される','日常の勤務／依頼する側と受ける側／今日中','靴が鍵／退室の意味を補う／残業の負担','二人の足元／左右同期／靴と端末'],
 'one-word':['llh hmh lhl lml','体面は争点外／負担比較なし／許可の主体が変わる','日々の英会話練習／話者二人／その場で応答','耳だけで成立／役割の逆転／対立なし','音声だけ／問いを後から挿入／道具不要']
}
for(const plan of plans){
 const [bands,...reasons]=scores[plan.id.split('/')[1]]
 const why=reasons.flatMap(s=>s.split('／'))
 plan.extra=Array.from(bands.replaceAll(' ',''),(b,i)=>({band:({l:'low',m:'mid',h:'high'})[b],reason:why[i]}))
 if(plan.extra.length!==12||plan.extra.some(x=>!x.band||!x.reason))throw Error(plan.id)
 const ref=refs.find(r=>r.id===plan.source)
 plan.reference={journey:ref.journey,creativeContrast:ref.creativeContrast,hypothesis:ref.hypothesis,limit:ref.limit,metrics:ref.metrics,repeat:ref.repeat,outcome:ref.outcome}
}
const composition=JSON.parse(read("data/composition.json"))
if(composition.patterns.some(p=>!refs.some(r=>r.id===p.source)))throw Error("missing composition source")
const readings=JSON.parse(read('data/readings.json'))
const accounts=JSON.parse(read('data/jp_scenes.json')).scenes
for(const r of readings.subjects){
 r.scene=accounts.find(a=>a.id===r.sceneId)
 if(!r.scene||!refs.some(x=>x.id===r.source))throw Error(r.id)
}
if(composition.patterns.some(p=>!readings.patterns[p.key]))throw Error('missing alternative')
const data=JSON.stringify({readings,composition,lenses,axes,rows:[...profiles,...plans],catalog:evidence([...profiles,...plans],refs)}).replaceAll('<','\\u003c')
writeFileSync('market-atlas-lens.html',read('lens.html').replace('/*DATA*/',()=>data))
