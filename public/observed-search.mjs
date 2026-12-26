import {sources,rowsFor,searchRows,ageBands,ageMarketMatrix,relationKinds,relationAnchors,relationNeighbors,observedIndexPath,decodeObservedIndex} from './observed-search-model.mjs';
import {loadPublicTaste,matchingGameProfiles} from './taste-model.mjs';
const $=id=>document.getElementById(id),E=(tag,t,cls)=>{const el=document.createElement(tag);if(t!==undefined)el.textContent=t;if(cls)el.className=cls;return el};
function appendAttribution(detail,r){if(!r.attribution)return;detail.append(E('p',r.attribution,'digital-note'));for(const [label,url] of [[r.licenseLabel??(r.source==='rail'?'OGL 3.0':'ODbL 1.0'),r.licenseUrl],['DbCL 1.0',r.contentsLicenseUrl],['独立集計JSON',r.datasetFile?'data/'+r.datasetFile:null]].filter(([,url])=>url)){const a=E('a',label);a.href=url;const line=E('p');line.append(a);detail.append(line)}}
let rows,fail=[];const tasteProjection=loadPublicTaste().catch(()=>null);
try{const res=await fetch(observedIndexPath);if(!res.ok)throw Error('HTTP '+res.status);rows=decodeObservedIndex(await res.json());}catch{const result=await Promise.allSettled(sources.map(async s=>{const r=await fetch('data/'+s.file);if(!r.ok)throw Error('HTTP '+r.status);return rowsFor(s,await r.json())}));rows=result.flatMap(r=>r.status==='fulfilled'?r.value:[]);fail=result.flatMap((r,i)=>r.status==='rejected'?[sources[i].label]:[]);}

const profiles=(await tasteProjection)?.profiles??[];
const q=$('observed-search-query'),market=$('observed-search-market'),host=$('observed-search-results');
const ageLabel=E('label','年代（公表区分）'),age=E('select'),ageNote=E('p',undefined,'digital-note');
age.id='observed-search-age';ageNote.id='observed-age-note';ageNote.setAttribute('aria-live','polite');
for(const value of ['all',...ageBands]){const o=E('option',value==='all'?'指定なし':value+'代');o.value=value;age.append(o)}
ageLabel.append(age);market.parentElement.parentElement.append(ageLabel);
$('observed-search-count').after(ageNote);
const pageSize=40;let page=0;
const pager=E('div',undefined,'digital-controls'),previous=E('button','前の40件'),next=E('button','次の40件'),pageNote=E('span',undefined,'digital-note');
pager.id='observed-search-pagination';previous.id='observed-search-prev';next.id='observed-search-next';pageNote.id='observed-search-page';
previous.type=next.type='button';pager.append(previous,pageNote,next);host.after(pager);
const matrixPanel=E('section',undefined,'observed-relation-panel'),matrixHost=E('div',undefined,'digital-matrix-scroll'),matrixNote=E('p',undefined,'digital-note');
matrixPanel.id='observed-age-matrix';matrixHost.id='observed-age-matrix-content';matrixNote.id='observed-age-matrix-note';
matrixPanel.append(E('h3','年代 × 市場：実名の観測一覧'),E('p','年代を共通の表示軸とし、別々の調査を並べます。同一人物の利用・共同選好ではありません。実名検索や市場指定とは独立し、年代指定だけを反映します。','digital-note'),matrixNote,matrixHost);
pager.after(matrixPanel);
function renderAgeMatrix(){
 const table=E('table',undefined,'digital-matrix'),thead=E('thead'),head=E('tr'),tbody=E('tbody');
 table.setAttribute('aria-label','年代別の実名媒体・ゲーム観測（独立調査）');
 for(const label of ['年代','媒体利用（2024年）','ゲーム・男性（2026年）','ゲーム・女性（2026年）']){const th=E('th',label);th.scope='col';head.append(th)}thead.append(head);table.append(thead,tbody);
 for(const row of ageMarketMatrix(rows,age.value)){
  const tr=E('tr'),th=E('th',row.age+'代');th.scope='row';tr.dataset.age=row.age;tr.append(th);
  for(const cell of row.cells){
   const td=E('td');td.dataset.cohort=cell.id;td.dataset.status=cell.status;td.style.verticalAlign='top';td.style.minWidth='180px';
   if(cell.status!=='observed'){td.append(E('p',cell.status==='outside-scope'?'調査対象外':'未掲載・取得不能（不明）','digital-note'));}
   else{
    const first=cell.observations[0];td.append(E('p',first.base,'digital-note'));
    for(const r of cell.observations){
     const item=E('div');item.dataset.observation=r.names[0];item.style.marginBottom='0.6rem';
     item.append(E('span',r.names.join(' × ')),E('strong',' '+r.value));
     const meter=E('meter');meter.min=0;meter.max=100;meter.value=Number.parseFloat(r.value);meter.setAttribute('aria-label',r.names.join(' × ')+' '+r.metric+' '+r.value);meter.style.display='block';meter.style.width='100%';item.append(meter);td.append(item);
    }
    const link=E('a','元の比較画面へ');link.href='#'+first.section;const detail=E('details');detail.append(E('summary','原典・限界'),E('p',first.limitations));const src=E('a','原典');src.href=first.sourceUrl;detail.append(src);appendAttribution(detail,first);td.append(link,detail);
   }tr.append(td);
  }tbody.append(tr);
 }
 matrixNote.textContent='媒体は年代別の利用率、ゲームは月1回以上家庭用ゲームを遊ぶ男女別回答者の公表上位作品のみ。未掲載作品は0%ではありません。棒はセル内の各公表率で、別調査の割合を合算・比較して人口比を推定しません。';
 matrixHost.replaceChildren(table);
}

// Keep only references to the loaded public rows. No storage or network writes.
const picked=new Set(),board=E('section',undefined,'observed-relation-panel');
board.id='decision-board';
const status=E('p',undefined,'digital-note'),cards=E('div'),editor=E('details');editor.id='decision-editor';
status.setAttribute('role','status');
cards.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:12px;overflow-wrap:anywhere';
const fields=['判断したいこと','通常案','観測を見て変えた点・見送る条件','次に測る指標・期間'];
editor.append(E('summary','企画メモを書く・保存する（Markdown / JSON）'));
const inputs=fields.map((title,i)=>{
 const label=E('label',title),input=E('textarea');
 input.rows=2;input.style.cssText='display:block;box-sizing:border-box;width:100%;font:inherit;padding:8px;margin:5px 0 14px';
 input.placeholder=['例：初回の告知を出す媒体は？','観測を見る前の候補と理由','候補を変えない場合も理由を残す','例：公開後7日間の申込数と訪問者数'][i];
 label.append(input);editor.append(label);return input;
});
const save=E('button','出典付きメモを保存（Markdown）');
save.type='button';editor.append(save,E('p','入力と選択はこのページ内だけに保持します。後日再開する場合はJSONで保存してください。','digital-note'));
board.append(E('h3','観測を比較して企画に使う'),status,cards,editor);
ageNote.after(board);
// Presentation routes over observed-search rows. These are task prompts, not inferred personas.
export function audienceRoutes(rows) {
  const definitions = [
    ['趣味の話題をSNSで探す', '最も熱中する趣味ごとのSNS利用率。趣味群が分母で、投稿率やSNS利用者の趣味構成は分からない。', r => r.source === 'hobby-sns' && r.metric === '最も熱中する趣味別SNS利用率'],
    ['普段使う媒体を確認する', '調査の年代別媒体利用率を参照する。個人の併用や媒体間の移動は分からない。', r => r.source === 'media'],
    ['ゲームを遊ぶ作品を調べる', '対象ゲーム利用者の作品別プレイ率を参照する。未掲載の作品・群は不明で、購入率ではない。', r => r.source === 'game'],
    ['ゲームから別の作品・媒体へ関心を広げる', '指定作品の利用者を起点にした併用率を参照する。逆方向の率や移行の因果は分からない。', r => r.source === 'pokemon'],
    ['動画サービスの組合せを検討する', '有料動画サービスの利用種類数別に公表された組合せを参照する。異なる種類数の分母は別。', r => r.source === 'svod'],
    ['本を読む媒体を選ぶ', '選定書籍の紙・電子・音声の貸出構成を参照する。貸出回数であり利用者数ではない。', r => r.source === 'reading'],
    ['図書館で次の本を探す', '公表された貸出クラスタ・著者表の所属を参照する。個々の併貸関係や人数は不明。', r => r.source === 'coloan'],
    ['作品から関連する文化をたどる', '公表された方向付き閲覧遷移を参照する。閲覧回数は好みや同一人物の購買を示さない。', r => r.source === 'navigation'],
    ['映画館で作品を選ぶ', 'フランスの掲載作品の年別入場回数を参照する。入場回数は鑑賞者数や全市場シェアとは異なる。', r => r.source === 'cinema'],
    ['飲食店で注文を組み合わせる', 'インドネシアの対象店舗のレシートを参照する。個人の好みや推薦の効果は分からない。', r => r.source === 'pos' && r.metric === '同一レシート内併買'],
    ['買い物かごの商品を組み合わせる', '英国小売の同一注文内の併買を参照する。顧客の恒常的な好みは推定しない。', r => r.source === 'retail'],
    ['開発環境の技術を組み合わせる', '両設問に回答した人の過去1年の利用を参照する。技術の推奨や採用因果は分からない。', r => r.source === 'developer'],
    ['鉄道で地域間を移動する', '地域間の両方向合計の移動推計を参照する。旅行目的や個人の移動方向は分からない。', r => r.source === 'rail'],
    ['公園や文化施設を訪れる', '米国NPSの施設別来訪回数を参照する。同一人物の再訪や訪問先の組合せは不明。', r => r.source === 'nps'],
    ['新車の電動車種を比較する', '米国ワシントン州の初回名義取引を参照する。個人の購入意向や販売台数とは異なる。', r => r.source === 'ev']
  ];
  if (!Array.isArray(rows)) return [];
  return definitions.map(([title, context, matches]) => ({
    title, context, rows: rows.filter(r => r && matches(r))
  })).filter(route => route.rows.length);
}

/** Public observation to a proposed, unvalidated comparison. No I/O or inferred purchases. */
function originalPlan(r) {
  if (!r || !Array.isArray(r.names) || !r.names.length || !r.names.every(n => typeof n === 'string' && n.trim()) ||
      typeof r.metric !== 'string' || typeof r.base !== 'string') throw new TypeError('観測行が必要です');
  const [a, b] = r.names;
  if(r.source==='hobby-sns'&&b)return {
    scene:a+'を最も熱中する趣味とした層での'+b+'利用率は'+r.value+'。発信頻度は不明。',
    action:b+'で「'+a+'を始めてから最初に買い直したもの」をテーマに、買う前の確認表へ案内する。',
    control:'同じ媒体と確認表で「'+a+'の初心者向け持ち物一覧」を入口にする。',
    stop:'確認表の保存率が上がらなければ、買い直しを切り口にした連載は保留。',
    metric:'確認表を保存した人数／案内ページを訪れた人数'
  };
  const bySource = {
    'hobby-sns': () => [
      `${a}の利用を想定した共有画面で、記録の公開範囲を選ぶ場面を作る。`,
      `架空の記録を${a}向け画面に表示し、公開範囲を選んでもらう。`,
      '同じ記録を汎用共有画面で表示し、同じ公開範囲を選んでもらう。',
      '媒体向け画面で正答率が改善せず、誤公開が増えたら採用しない。',
      '公開範囲の正答人数／各版の課題表示人数'
    ],
    nps: () => [
      `${a}を訪れる想定で、現地の案内を見て立ち寄り先を決める場面を作る。`,
      '架空の訪問条件を提示し、案内図から指定の立ち寄り先を探してもらう。',
      '同じ条件・案内先で、地図に目印を付けない版を使う。',
      '目印ありで正しく到達する割合が改善せず、誤案内が増えたら見送る。',
      '指定地点を正しく選んだ人数／各版の案内表示人数'
    ],
    cinema: () => [
      `${a}（${r.period}年のフランス上映実績）を題材に、上映作品を探す場面を作る。`,
      '同じ作品情報を使い、上映年と公開日を区別して目的の年の記録を選んでもらう。',
      '同じ作品情報を公開日順にだけ並べ、同じ年の記録を選んでもらう。',
      '年を明示した版で年の誤選択が減らなければ採用を保留する。',
      '指定年の記録を正しく選んだ人数／各版の課題表示人数'
    ],
    pos: () => b ? [
      `${a}と${b}を含む注文例を題材に、追加注文の選択画面を試作する。`,
      '架空の注文に商品を一つ追加する課題を出し、候補を並べて選んでもらう。',
      `同じ候補を同じ価格で表示し、${b}を先頭に固定しない版と比較する。`,
      '併買候補を先に出しても指定商品の選択完了率が改善しない、または誤選択が増えたら見送る。',
      '指定商品を正しく追加した人数／各版の課題表示人数'
    ] : [
      `${a}を注文する架空の客向けに、商品を探す画面を作る。`,
      '同じ商品候補を表示し、指定商品を追加する課題を出す。',
      '同じ候補を商品名だけで表示し、商品説明を付ける版と比較する。',
      '説明を付けても正答率が改善せず、選択時間が延びたら採用しない。',
      '指定商品を正しく追加した人数／各版の課題表示人数'
    ],
    ev: () => [
      `${a}の${r.metric}を調べる人向けに、車種と動力方式を照合する場面を作る。`,
      '架空の比較表で車種と動力方式を別欄に表示し、指定条件に合う行を選んでもらう。',
      '同じ車種・方式の情報を一行の説明文にまとめた版と比較する。',
      '別欄表示で条件の取り違えが減らなければ採用を保留する。',
      '車種と方式を正しく照合した人数／各版の課題表示人数'
    ],
    rail: () => [
      `${a}と${b}の間を移動する想定で、行き先を確認する案内を作る。`,
      '架空の出発地と目的地を提示し、両地点を地図上で選んでもらう。',
      '同じ地名・条件を文章だけで提示し、同じ二地点を選んでもらう。',
      '地図版で地点の取り違えが減らなければ採用しない。方向別需要は判定しない。',
      '二地点を正しく選んだ人数／各版の課題表示人数'
    ],
    reading: () => [
      `${a}（${b}）を借りる場面で、${r.metric}の区分を確認する画面を作る。`,
      '同じ書誌の紙・電子・音声の選択肢を示し、指定媒体を選んでもらう。',
      '同じ選択肢を媒体名の説明なしで並べた版と比較する。',
      '媒体説明を付けても誤選択が減らなければ採用を保留する。',
      '指定媒体を正しく選んだ人数／各版の課題表示人数'
    ],
    developer: () => [
      `${a}と${b}が同一回答に現れた。連携経験や需要は未確認。`,
      `${a}と${b}を併用するときの構成例と切り分け手順を記事冒頭に置く。`,
      `同じ記事で各技術の単独説明から始める。`,
      `構成例の保存率が増えなければ併用記事の追加を見送る。`,
      `構成例を保存した人数／記事閲覧者数`
    ],
    coloan: () => [
      `${a}が掲載された公表リストを題材に、図書館の探索画面を作る。`,
      '公表リストの区分を示し、架空の探索課題で該当する区分を選んでもらう。',
      '同じ著者名を区分なしの一覧で提示し、同じ探索課題を出す。',
      '区分表示で探索正答率が改善しなければ採用しない。直接の併貸は推定しない。',
      '該当区分を正しく選んだ人数／各版の課題表示人数'
    ],
    navigation: () => [
      `${a}から${b}への遷移を手がかりに、次に読む記事を選ぶ。`,
      `${a}の記事末に、${b}との関係を説明した関連記事リンクを置く。`,
      `同じ位置に同じリンクを記事名だけで表示する。`,
      `遷移先の読了率が上がらなければ説明文の展開を止める。`,
      `遷移先まで読み終えた人数／リンクを表示した人数`
    ],
    pokemon: () => [
      `${a}の利用者を想定し、${b}との併用を紹介する画面を試作する。`,
      '架空の案内で二つの媒体・作品の違いを示し、指定の案内先を選んでもらう。',
      '同じ案内先を並べ、起点の作品との関係説明を省いた版と比較する。',
      '関係説明で案内先の正答率が改善しなければ採用を保留する。逆方向の利用率は推定しない。',
      '指定案内先を正しく選んだ人数／各版の課題表示人数'
    ],
    svod: () => b ? [
      `${a}と${b}を利用する想定で、動画サービスの利用先を整理する画面を作る。`,
      '架空の視聴予定を示し、指定作品の案内先を選んでもらう。',
      '同じ案内先をサービス別に分けず一覧表示する版と比較する。',
      'サービス別表示で案内先の正答率が改善しなければ採用しない。',
      '指定案内先を正しく選んだ人数／各版の課題表示人数'
    ] : [
      `${a}のみ利用する想定で、動画サービスの案内画面を作る。`,
      '架空の視聴予定を示し、指定サービスの案内先を選んでもらう。',
      '同じ案内先をサービス名の見出しなしで表示する版と比較する。',
      '見出しありで案内先の正答率が改善しなければ採用を保留する。',
      '指定案内先を正しく選んだ人数／各版の課題表示人数'
    ],
    retail: () => [
      `${a}と${b}の同一注文記録を題材に、商品候補の見せ方を試す。`,
      '架空の買い物課題で、関連候補をまとめて表示し、指定商品を選んでもらう。',
      '同じ商品候補を通常の一覧で表示し、同じ課題を出す。',
      'まとめ表示で指定商品の選択完了率が改善せず、誤選択が増えたら見送る。',
      '指定商品を正しく選んだ人数／各版の課題表示人数'
    ],
    game: () => [
      `${r.base}で${a}の${r.metric}は${r.value}。ゲーム紹介の題材候補。`,
      `${a}を久しぶりに遊ぶ人向けに「再開した最初の10分」を紹介する。`,
      `普段の紹介作品で同じ長さ・構成の再開ガイドを作り、同じ掲載枠で分ける。`,
      `読了率が伸びない場合はプレイ率だけで連載を決めない。`,
      `記事を最後まで読んだ人数／記事を開いた人数`
    ],
    media: () => [
      `${r.base}の媒体利用調査で${a}は${r.value}。告知先の候補にする。`,
      `${a}で同じ説明会の短い告知を出し、専用リンクから申込完了まで追う。`,
      `従来媒体で同じ素材・予算・期間・申込ページを使う。`,
      `申込単価が下がらなければ配分を増やさない。申込ゼロは保留。`,
      `申込完了者数／告知経由の訪問者数。費用と申込単価は判断欄に記録`
    ]
  };
  if (!Object.hasOwn(bySource, r.source)) throw new RangeError('未対応の出典');
  const [scene, action, control, stop, metric] = bySource[r.source]();
  return {scene, action, control, stop, metric};
}

// A route is a view of the original observations, never a synthetic person.
// Reuse the original plan on restore. New plans add an explicit evidence gate.
function propose(r){
 const [a,b]=r.names,p=originalPlan(r);
 const plan=(action,control,metric,stop)=>Object.assign(p,{action,control,metric,stop});
 const pair=r.names.join(' × ');
 const headline=(action,control,goal='記事を最後まで読んだ人数／記事を開いた人数')=>
  plan(action,control,goal,'掲載位置と期間をそろえ、達成率が通常案以下なら横展開しない。母数不足なら保留。');
 switch(r.source){
  case 'pos': if(b){
   const lift=Number(/lift ([0-9.]+)/.exec(r.extra)?.[1]);
   const weak=!Number.isFinite(lift)||lift<=1;
   p.scene=pair+' は同時注文 '+r.value+'。'+(Number.isFinite(lift)?'独立に選ばれる場合の期待件数に対して '+lift+' 倍。':'独立時との比は不明。');
   return plan(weak?'セット推薦は見送り。'+a+'と'+b+'を別々に載せたまま、時間帯・店舗別の併買を確認する。':a+'の注文時だけ'+b+'を同じ価格で追加候補に出す。','通常の単品メニューを維持。値引きはしない。',a+'と'+b+'の両方を含む注文数／'+a+'を含む注文数','独立時の期待件数を上回る傾向が別期間でも確認できるまで推薦枠を使わない。');
  }
  return headline(a+'の注文がある時間帯に、商品説明を一行添えたメニューを試す。',a+'の価格と位置を固定し、名前だけを表示。','対象商品を含む注文数／メニュー提示後の全注文数');
  case 'retail':return plan(a+'の詳細ページに、関連商品として'+b+'を1点だけ表示する。','同じ価格・在庫条件で関連枠を表示しない。','両商品を注文した訪問者数／最初の商品を閲覧した訪問者数','両方を買う割合が上がっても、訪問者あたり粗利が落ちれば見送り。');
  case 'reading':return headline(a+'の予約画面で「'+r.metric.replace('の貸出構成比','')+'」を先頭に試す。','同じ蔵書で現在の表示順を保つ。すでに先頭なら変更を見送る。','予約を完了した人数／予約画面を開いた人数');
  case 'coloan':return headline(a+'の著者ページから「'+r.value+'」の一覧に案内する。個別の併読推薦は保留。','同じ位置から著者の五十音順一覧へ案内する。','次の著者を開いた人数／著者ページ訪問者数');
  case 'nps':return headline(a+'の訪問案内で、滞在可能な時間から回り方を選ぶ目次を先に置く。','同じ情報を地点名順に並べる。','行程を保存した人数／案内ページの訪問者数');
  case 'cinema':return headline(a+'の紹介記事を「フランスでの年内入場 '+r.value+'」から始め、集計年と公開日も併記する。','同じ作品の記事をあらすじから始める。数値は後段に置く。');
  case 'rail':return headline(a+'と'+b+'の間の乗換案内で、両方向を切り替えるボタンを冒頭に置く。','同じ案内で出発地・到着地を毎回選ぶ。','経路を表示した人数／案内を開いた人数');
  case 'ev':return headline(a+'の比較表で充電環境ごとの確認事項を価格より先に置く。','同じ項目を価格から掲載する。','比較表を保存した人数／比較表を開いた人数');
  case 'svod':return headline(pair+'の視聴予定を作品ごとに並べ、次の更新前に見たい作品を選ぶ表を提供する。','同じ作品をサービス名順に並べた一覧を提供する。','視聴予定を保存した人数／一覧を開いた人数');
  case 'pokemon':return headline(a+'の紹介記事から「'+b+'も使う人向け」の関連ガイドへ案内する。','同じ位置に同じガイドへの題名だけのリンクを置く。','ガイドを読了した人数／リンクを表示した人数');
  case 'hobby-sns':if(!b)return headline(a+'向けの告知から、体験会の日程表へ直接案内する。','同じ告知から団体のトップページへ案内する。','予約完了者数／告知から訪問した人数');break;
 }
 return p;
}
function choiceNote(list){
 if(!list.length)return '';
 if(list.some(r=>r.source==='pos'&&r.names.length===2&&Number(/lift ([0-9.]+)/.exec(r.extra)?.[1])<=1))
  return 'セット推薦は保留。注文数だけで選ぶと、単品の人気を組合せの強さと取り違えます。';
 const [r]=list;
 if(list.length<2)return '企画案を開くと、比較対象・評価指標・見送り条件を確認できます。';
 if(list.some(x=>['source','base','period','sourceUrl'].some(k=>x[k]!==r[k])))return '比較は保留。調査・分母・期間をそろえて選び直してください。';
 if(r.source==='reading'&&list.every(x=>x.names.join()===r.names.join())){
  const ordered=list.slice().sort((x,y)=>parseFloat(y.value)-parseFloat(x.value));
  return r.names[0]+'の選択した媒体の内訳：'+ordered.map(x=>x.metric+' '+x.value).join('、')+'。貸出構成から予約画面の初期順を試し、予約完了率で検証します。';
 }
 if(list.some(x=>x.metric!==r.metric))return '指標が異なるので順位は付けません。';
 if(r.source==='coloan')return '同じ分類でも、この著者同士を一緒に借りた人数は不明。個別推薦の根拠には使いません。';
 if(!['media','game','hobby-sns','pokemon'].includes(r.source))return '件数は掲載規模の参考です。反応率や購入率の優劣は判定できません。';
 const sorted=list.slice().sort((x,y)=>parseFloat(y.value)-parseFloat(x.value));
 const [x,y]=sorted,gap=parseFloat(x.value)-parseFloat(y.value);
 const name=t=>t.names.at(-1);
 return '選択内の上位2件：'+name(x)+' '+x.value+'、'+name(y)+' '+y.value+'。差は'+gap.toFixed(1)+'ポイント。'+(gap===0?'同率のため両方を試す。':'利用実績を優先する場合の試験候補は'+name(x)+'。')+' 統計的な差・広告効果は未確認。';
}

const routes=audienceRoutes(rows),route=E('select'),routeHelp=E('p',undefined,'digital-note');
route.id='audience-route';
const routeLabel=E('label','行動から探す'),routeLine=E('div',undefined,'digital-controls');
route.append(new Option('すべての場面',''),...routes.map((x,i)=>new Option(x.title+'（'+x.rows.length+'件）',String(i))));
routeLabel.append(route);routeLine.append(routeLabel);
q.closest('.digital-controls').before(routeLine,routeHelp);
route.onchange=()=>{
 q.value='';market.value='all';age.value='all';
 routeHelp.textContent=routes[route.value]?.context||'';market.disabled=route.value!=='';age.disabled=route.value!==''&&!['media','game'].includes(routes[route.value]?.rows[0]?.source);
 resetSearch();renderAgeMatrix();
};
const draftArea=E('div'),reviews=new Map();
draftArea.id='experiment-plans';
board.insertBefore(draftArea,editor);
function stateFor(r){
 if(!reviews.has(r))reviews.set(r,{plan:propose(r),values:['','','',''],open:false,period:'',notes:''});
 return reviews.get(r);
}
function verdict(state){
 const raw=state.values;
 if(raw.every(x=>x===''))return '未測定';
 if(raw.some(x=>x===''))return '入力途中。両案の対象数と達成数が必要です。';
 const [a,b,c,d]=raw.map(Number);
 if(raw.some(x=>!/^\d+$/.test(x)||!Number.isSafeInteger(Number(x)))||!a||!c||b>a||d>c)return '入力エラー。対象数は正の整数、達成数は対象数以下の非負整数で入力してください。';
 const delta=(d/c-b/a)*100;
 const fmt=x=>x.toFixed(2);
 return '通常案 '+fmt(100*b/a)+'% ／ 提案 '+fmt(100*d/c)+'% ／ 差 '+(delta>0?'+':'')+fmt(delta)+'ポイント。'+(Math.abs(delta)<.005?'表示精度では同率。':delta>0?'提案が上回りました。':'提案の改善は見られません。')+' 観測差のみ。因果・有意差は未判定。'+(state.period?.trim()?'':' 期間・達成条件が未入力のため採否は保留。');
}
const headings={scene:'想定場面',control:'通常案',action:'試す案',metric:'評価指標',stop:'見送り条件'};
const countNames=['通常案の対象数','通常案の達成数','提案の対象数','提案の達成数'];
function costResult(s){
 if(!s.costs?.some(Boolean))return '申込単価は未測定';
 if(s.costs.some(x=>!/^\d+$/.test(x)||!Number.isSafeInteger(Number(x)))||s.values.some(x=>x==='')||verdict(s).includes('入力エラー'))return '費用と両案の有効な実績が必要です。';
 const [n,m]=[Number(s.values[1]),Number(s.values[3])];
 if(!n||!m)return '申込ゼロのため単価比較は保留。';
 const a=s.costs[0]/n,b=s.costs[1]/m;
 return '申込単価：通常案 '+a.toFixed(2)+'円 ／ 提案 '+b.toFixed(2)+'円。'+(b>=a?'単価は下がらず、配分増は見送り。':'単価は低下。条件をそろえて再検証。');
}
function planLines(r){
 const s=stateFor(r);
 return [...Object.entries(headings).map(([k,h])=>h+'：'+s.plan[k]),'測定期間・達成条件：'+(s.period||'未設定'),...s.values.map((x,i)=>countNames[i]+'：'+(x||'未入力')),verdict(s),...(r.source==='media'?['費用（通常案／提案）：'+(s.costs||[]).join('／'),costResult(s)]:[]),'判断と理由：'+(s.notes||'保留')];
}
function showPlan(r){
 const s=stateFor(r),box=E('details');
 box.style.cssText='padding:14px 0;border-bottom:1px solid #b8c9c4;overflow-wrap:anywhere';
 box.open=s.open;box.ontoggle=()=>{if(box.isConnected)s.open=box.open};
 const summary=E('summary','企画案と検証 ｜ '+r.names.join(' × ')+' · '+r.value+' ｜ '+r.metric+' · '+r.base);
 summary.style.cssText='cursor:pointer;font-weight:bold';
 box.append(summary,E('p','以下は観測から作った仮説です。効果や需要は未確認です。','digital-note'));
 if(s.plan.action!==propose(r).action)box.append(E('p','旧版の保存案です。現在の判断：'+propose(r).action));
 for(const [k,h] of Object.entries(headings)){
  const line=E('p');line.append(E('strong',h+'　'),document.createTextNode(s.plan[k]));box.append(line);
 }
 const result=E('p',verdict(s));result.setAttribute('role','status');
 const grid=E('div');grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px';
 function field(parent,name,value,update,numeric=false){
  const label=E('label',name),el=E('input');el.value=value;
  el.style.cssText='display:block;width:100%;box-sizing:border-box;padding:9px;margin:5px 0 10px;font:inherit;min-width:0';
  if(numeric)el.inputMode='numeric';
  el.oninput=()=>{update(el.value);result.textContent=verdict(s)};
  label.append(el);parent.append(label);
 }
 box.append(E('h4','実施後の比較'),E('p','同じ期間・条件で、対象ごとに達成を1回まで数えます。割合で測れない指標は判断欄に記録してください。','digital-note'));
 field(box,'測定期間・何を達成とするか',s.period,v=>{s.period=v});
 countNames.forEach((name,i)=>field(grid,name,s.values[i],v=>{s.values[i]=v},true));
 box.append(grid,result);if(r.source==='media'){
  const costBox=E('div'),cpa=E('p');cpa.setAttribute('role','status');
  const costs=s.costs??=['',''];
  ['通常案の費用（円）','提案の費用（円）'].forEach((label,i)=>field(costBox,label,costs[i],v=>{costs[i]=v},true));
  const refresh=()=>{cpa.textContent=costResult(s)};
  box.addEventListener('input',refresh);refresh();box.append(costBox,cpa);
 }
 field(box,'採用・保留・見送りと理由',s.notes,v=>{s.notes=v});
 draftArea.append(box);
}
const exportJson=E('button','企画と実績をJSONで保存');
exportJson.type='button';editor.append(exportJson);
exportJson.onclick=()=>{
 const data={schema:'market-atlas/decision-v1',createdAt:new Date().toISOString(),brief:briefNow(),funnel:funnelNow(),nextSteps:nextMove(briefNow(),funnelNow()),costsByChannel:capture(),profitComparison:profitText(briefNow(),capture()),adjustments:repair(briefNow()),economics:economics(briefNow()),offers:offers(briefNow()),memo:Object.fromEntries(fields.map((f,i)=>[f,inputs[i].value])),warning:warning(),comparison:choiceNote([...picked]),items:[...picked].map(r=>{
  const s=stateFor(r);
  return {observation:r,hypothesis:s.plan,measurement:{costs:s.costs,periodAndEvent:s.period,counts:Object.fromEntries(countNames.map((k,i)=>[k,s.values[i]||null])),result:verdict(s),decision:s.notes}};
 })};
 const a=E('a');a.download='market-atlas.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
const examples=E('div',undefined,'digital-controls');
const exampleNote=E('p',undefined,'digital-note'),recommend=E('p');recommend.id='choice-note';board.insertBefore(recommend,status);
board.insertBefore(examples,status);board.insertBefore(exampleNote,status);
for(const [title,subset,note] of [
 ['コーヒーのセット販売',rows.filter(r=>r.source==='pos'&&r.names.length===2&&r.names[0]==='Americano'),'同時注文数と、単品の注文頻度から期待される件数を比較します。'],
 ['50代への動画告知',rows.filter(r=>r.source==='media'&&r.base==='50代 330人'&&['YouTube','Instagram','TikTok'].includes(r.names[0])),'利用率ではYouTubeが先行。まず従来の告知先と同予算・同期間の申込単価を比較します。'],
 ['20代女性のゲーム紹介',rows.filter(r=>r.source==='game'&&r.base==='女性20代 100人（対象ゲーム利用者）'),'掲載された作品のプレイ率を比較。同じ構成の紹介記事で読了率を測ります。未掲載作品は不明です。']
]){
 if(subset.length<2||subset.length>4)continue;
 const b=E('button','比較例 ｜ '+title);b.type='button';
 b.onclick=()=>{
  if(picked.size)return;
  subset.forEach(r=>picked.add(r));exampleNote.textContent=note;
  repaint();
 };
 examples.append(b);
}
const resetPicks=E('button','選択を解除');resetPicks.type='button';
resetPicks.onclick=()=>{picked.clear();repaint()};
board.insertBefore(resetPicks,cards);

const resume=E('input'),resumeLabel=E('label','保存した企画を再開（JSON）　'),resumeNote=E('p','','digital-note');
resume.type='file';resume.accept='.json,application/json';resume.id='decision-resume';resume.style.maxWidth='100%';
resumeNote.setAttribute('role','status');resumeLabel.append(resume);
board.insertBefore(resumeLabel,examples);board.insertBefore(resumeNote,examples);
/** Draft content and an offer test from a public observation and a user brief. */
function offerIdeas(r, brief) {
  if (!r || !Array.isArray(r.names) || !r.names.length ||
      !r.names.every(n => typeof n === 'string' && n.trim())) throw new TypeError('観測行が必要です');
  if (!brief || !['audience','problem','product','price','channel'].every(k => typeof brief[k] === 'string'))
    throw new TypeError('企画条件が必要です');
  const [a,b] = r.names;
  const audience=brief.audience.trim()||'対象者', problem=brief.problem.trim()||'選び方に迷うこと';
  const product=brief.product.trim()||'詳しい手順書', price=brief.price.trim()||'価格未定', channel=brief.channel.trim()||'指定媒体';
  const scenes = {
    'hobby-sns': b
      ? [`${a}の記録を${b}で共有するとき、誰に見せる？`, `架空の${a}の記録を使い、公開先を「自分だけ／仲間／全体」から選ぶ例を${b}向けに示す。趣味別の利用率は個人の投稿意向を示さない。`, '公開範囲の説明だけの版と、選択例付きの版で案内への反応を比べる。']
      : [`${a}に記録を載せる前に、公開先を一度確認しよう。`, `${a}を想定した架空の記録を示し、公開範囲を選ぶ手順を一画面ずつ見せる。全体利用率から対象者の行動は決めない。`, '媒体名を出さない同じ手順と比較する。'],
    nps: [`${a}に行くなら、立ち寄り先をどう決める？`, `${a}を題材に、架空の訪問時間を置いて案内図から立ち寄り先を選ぶ例を示す。来訪回数は実人数ではないと添える。`, '目印付きの案内図と文章だけの案内で、同じ立ち寄り先の選択を比べる。'],
    cinema: [`${r.period}のフランス上映記録で、${a}をどう探す？`, `作品名、公開日、入場を集計した年をカードに分け、指定年の記録を選ぶ例を示す。入場回数は人数や好みを示さない。`, '公開日順だけの一覧と、集計年を明示した一覧を比べる。'],
    pos: b
      ? [`${a}と${b}を注文するとき、追加候補をどう見せる？`, `同一レシートの観測を紹介し、架空の注文画面で${b}を候補に出す例を見せる。併買は推薦の効果を示さない。`, '候補を先頭に出す版と通常の順序の版を比べる。']
      : [`${a}を探す注文画面、商品名だけで選べる？`, `${a}の注文頻度を観測範囲とともに紹介し、架空のメニューで商品説明を開いて選ぶ例を示す。`, '説明付きと商品名だけのメニューを比べる。'],
    ev: [`${a}を調べるとき、${r.metric}の条件を確認できている？`, `車種と動力方式を別欄に置き、ワシントン州の初回名義取引の対象期間を表示する。販売や個人の好みには換算しない。`, '同じ情報を文章だけで示す版と、照合表で示す版を比べる。'],
    rail: [`${a}と${b}の移動案内で、両地点をすぐ確認できる？`, '両地点を地図に置き、両方向合計の推計という条件を示す。架空の移動課題で出発地と目的地を選ぶ例を出す。', '同じ地名を文章だけで示す版と地図版を比べる。'],
    reading: [`${a}を借りるなら、どの媒体を選ぶ？`, `${b}の書誌を示し、紙・電子・音声の貸出構成を同じ書籍の記録で見せる。貸出回数を読者数や購入数に変換しない。`, '媒体名だけの一覧と、媒体別の説明を添えた一覧を比べる。'],
    developer: [`${a}と${b}の役割を、構成図で確認できる？`, `両設問への回答内での利用記録を示し、架空の構成図に${a}と${b}の役割を置く。同一案件での利用を断定しない。`, '同じ役割を文章一覧で示す版と構成図版を比べる。'],
    coloan: [`${a}を手がかりに、図書館の公表リストを辿れる？`, `${a}の掲載区分を原資料で確認する手順を見せる。クラスタ掲載を直接の併貸や読者の好みと扱わない。`, '区分付きの索引と著者名だけの索引を比べる。'],
    navigation: [`${a}から${b}へ、関連情報はどこから辿れる？`, `${a}から${b}への公開リンク遷移を紹介し、架空の解説ページで関連リンクを辿る例を示す。遷移を嗜好とみなさない。`, '本文内リンクと索引だけの案内で、指定ページへの到達を比べる。'],
    pokemon: [`${a}の利用者から見た${b}の併用記録、方向を確認できる？`, `${a}を起点とした公表率を示し、逆向きの率とは区別する。二つの作品・媒体を混同しない案内例を出す。`, '起点を明記した図と文章だけの説明を比べる。'],
    svod: b
      ? [`${a}と${b}の組合せを確認するとき、利用数の条件は？`, 'ちょうど2種類利用する回答者の組合せとして紹介し、架空の視聴予定からサービスを整理する例を示す。個人の契約料金は推定しない。', 'サービス別の整理と通常の一覧を比べる。']
      : [`${a}の単独利用構成は、どの回答者が基準？`, 'ちょうど1種類利用する回答者の構成として図示し、架空の予定を整理する例を示す。', '回答条件を見出しに示す版と本文に示す版を比べる。'],
    retail: [`${a}と${b}のどちらを先に選ぶ？`, '過去の英国小売注文の併買例を示し、二商品の候補表示を架空画面で比較する。現在の需要や推薦効果は未確認とする。', '関連候補のまとめ表示と通常の一覧を比べる。'],
    game: [`${a}のプレイ率を見る前に、回答者の条件を確認しよう。`, `${r.base}の公表値を示し、作品名と対象条件をカードで照合する。未掲載作品や購買・併遊は推定しない。`, '条件付きカードと作品名だけの一覧で、対象条件の正答を比べる。'],
    media: [`${a}の利用率を、どの年代の回答として読む？`, `${r.base}の自己申告値と調査時点を示し、媒体選びの架空例を一つ出す。併用や購買は推定しない。`, '年代と時点を明示したカードと文章だけの説明を比べる。']
  };
  if (!Object.hasOwn(scenes,r.source)) throw new RangeError('未対応の出典');
  const [hook,content,comparison]=scenes[r.source];
  const amount=/^\d+$/.test(price)?Number(price).toLocaleString('ja-JP')+'円':'価格未定';
  const cta='「'+product+'」の中身と提供条件を見る（'+amount+'）';
  if(r.source==='reading'&&/洋書|英語|対訳/.test(audience+product+problem)&&!/代名詞|指示語/.test(problem)){
   return {hook:problem+'。辞書を開く前に、次の一文を読んでみる。',
    free:channel+'の試し読み用の例文。「The ferry had left. Mina folded the ticket and walked back to the hotel.」\nferry を調べずに、ミナは乗れたかを考える。切符を畳んでホテルに戻る動作から、出発に間に合わなかったと読める。次に対訳を開いて答え合わせする。貸出資料は試し読みの形式選びにだけ使う。',
    cta,alternative:'同じ英文で、対訳を先に見せる版と推測してから開く版を比較。7日間、各版の閲覧者あたりの購入数と粗利を記録する。'};
  }
  return {
    hook:problem+'。'+hook,
    free:channel+'で'+audience+'に向けて、最初の1例を無料で公開。'+content+' 最後に「'+product+'」の見本を見せ、無料でできる部分と購入後に使える部分を分ける。',
    cta,
    alternative:comparison+' 同じ期間・配信枠・価格で、閲覧者あたりの購入件数と粗利を比較する。'
  };
}

// User-controlled assumptions stay in this tab and the explicit exports.
const studio=E('section',undefined,'observed-relation-panel');
studio.id='offer-studio';studio.style.overflowWrap='anywhere';
const formGrid=E('div'),results=E('div'),preview=E('div'),toolsLine=E('div',undefined,'digital-controls');
formGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px';
studio.append(E('p','MARKET ATLAS / PLAN','eyebrow'),E('h3','商品から集客案と採算を組み立てる'),E('p','商品名と困りごとから資料を探し、関連する観測だけを集客案に使います。入力内容は外部に送信しません。','digital-note'),toolsLine,formGrid,results,preview);
routeLine.before(studio);
const specs=[
 ['audience','届けたい人','初めて洋書を読む人'],['problem','どこで困るか','知らない単語のたびに話を見失う'],['product','売るもの・納品物','短編の対訳と読み方の解説'],['channel','集客する場所','読書ブログ、動画など'],
 ['price','販売単価（円）','980'],['unit','1件ごとの費用（円）','手数料・原価・対応工数'],['fixed','共通固定費（円）','制作工数など。配信費は別途'],['visits','見込訪問者数','500'],['orders','見込販売件数','8']
];
const entry={};
for(const [k,title,hint] of specs){
 const label=E('label',title),el=E('input');el.placeholder=hint;el.id='offer-'+k;
 el.style.cssText='display:block;width:100%;padding:10px;box-sizing:border-box;min-width:0;background:white;color:var(--ink);border:1px solid #a8bcb2;border-radius:6px;font:inherit';
 el.maxLength=180;if(specs.findIndex(x=>x[0]===k)>=4)el.inputMode='numeric';
 el.oninput=drawOffer;entry[k]=el;label.append(el);formGrid.append(label);
}
const briefNow=()=>Object.fromEntries(specs.map(([k])=>[k,entry[k].value.trim()]));
function economics(b){
 const raw=[b.price,b.unit,b.fixed,b.visits,b.orders];
 if(raw.slice(0,3).some(v=>!v))return '単価・費用を入力すると必要販売数が出ます。費用なしは0を入力。';
 if(raw.some(x=>x!==''&&(!/^\d+$/.test(x)||Number(x)>1e9)))return '金額・件数は0〜10億の整数で入力してください。';
 const [price,unit,fixed,visits,orders]=raw.map(Number),margin=price-unit;
 if(margin<=0)return '販売は見送り。1件あたりの差額は'+margin+'円。単価または原価を見直してください。';
 const need=Math.floor(fixed/margin)+1;
 let note='1件あたり '+margin.toLocaleString('ja-JP')+'円 ｜ 黒字化まで '+need.toLocaleString('ja-JP')+'件';
 if(b.visits!==''){
  if(!visits||need>visits)note+=' ｜ 1人1件では訪問者数が不足';
  else note+=' ｜ 必要購入率 '+(100*need/visits).toLocaleString('ja-JP',{maximumFractionDigits:4,roundingMode:'ceil'})+'%';
 }
 if(b.orders!==''){
  if(b.visits!==''&&orders>visits)return note+' ｜ 見込販売件数が訪問者数を超えています。';
  const profit=BigInt(margin)*BigInt(orders)-BigInt(fixed);
  note+=' ｜ 見込損益 '+profit.toLocaleString('ja-JP')+'円'+(profit<=0n?'。現条件では黒字になりません。':'');
 }
 return note;
}
/** Match only a topic expressed in the product or problem. Channel alone never qualifies. */
/** Match only a topic expressed in the product or problem. Channel alone never qualifies. */
function matchOffer(rows,b) {
  if (!Array.isArray(rows) || !b || !['audience','problem','product','channel'].every(k=>typeof b[k]==='string'))
    throw new TypeError('検索条件が必要です');
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  const query=norm(b.product+' '+b.problem);
  if (!query) return [];
  const specialist=/法律英語|法務英語|契約英語|契約書|司法書士|登記演習|uscpa|米国公認会計士|医療英語|医学英語/.test(query);
  const domestic=/北海道|日本国内|国内旅行|日本の|日本全国|沖縄|東京都|大阪府|都道府県|日本市場/.test(query);
  const gameDev=/ゲーム開発|ゲーム制作|ゲームプログラミング/.test(query);
  const generic=new Set(['x','line','youtube','instagram','tiktok','facebook','twitter','pixiv','netflix',
    'amazon prime video','hulu','disney+','da zn','その他','black','white','jasmine','chocolate',
    'redis','react','python','amazon prime video','u-next・paravi（原典表記）','hulu','dazn','youtube premium','dアニメストア','disney+','abemaプレミアム','wowowオンデマンド','j:comオンデマンド','line（旧twitter）','x（旧twitter）']); // Common words and channels require a domain context.
  const rules={
    'hobby-sns':{cue:/趣味.{0,12}(投稿|共有|sns|媒体|発信)|(?:投稿|共有|発信).{0,12}趣味|hobby.{0,12}(post|share)/, label:'趣味の投稿先と利用状況', note:'趣味別利用率は個人の投稿意向を示さない'},
    nps:{cue:/国立公園|米国.{0,8}公園|アメリカ.{0,8}公園|national parks?/,label:'米国公園の来訪記録',note:'来訪は延べ回数'},
    cinema:{cue:/映画館|映画鑑賞|映画興行|映画作品|映画選び|映画の上映|cinema|box office/,label:'フランス映画館の上映年別入場記録',note:'入場回数は人数や購入意向ではない'},
    pos:{cue:/コーヒー|珈琲|エスプレッソ|カフェラテ|カフェの注文|coffee|espresso|latte/,row:/coffee|espresso|latte|americano|cappuccino|moca|shakencano|コーヒー/,label:'飲食店POSの商品注文',note:'注文記録は推薦効果を示さない'},
    ev:{cue:/電気自動車|プラグインハイブリッド|ev車|bev|phev|電動車|electric vehicle/,label:'米国州別の新車名義取引',note:'取引件数は購買意向ではない'},
    rail:{cue:/英国.{0,10}鉄道|イギリス.{0,10}鉄道|鉄道.{0,10}(移動|路線)|地域間鉄道|rail journeys/,label:'英国の地域間鉄道移動',note:'両方向合計で目的・方向は不明'},
    reading:{cue:/洋書|英語の本|英文読書|英語読書|対訳|翻訳書|書籍|読書|電子書籍|オーディオブック|audiobook|ebook|novel/,label:'書籍の媒体別貸出',note:'貸出は読者数・購入・翻訳需要を示さない'},
    developer:{cue:/開発|プログラミング|データベース|クラウド構成|ソフトウェア|技術スタック|developer|programming|database|cloud|(?:python|react|redis|javascript|typescript).{0,10}(入門|教材|学習|コード|実装)/,label:'開発技術の同一回答内利用',note:'同一案件での利用とは限らない'},
    coloan:{cue:/図書館.{0,10}(貸出|小説|著者|書籍)|洋書|英語の本|翻訳書|小説|読書|library books/,label:'図書館研究の公表クラスタ',note:'個別の直接併貸・翻訳需要は不明'},
    navigation:{cue:/文化記事.{0,10}(回遊|リンク)|文化作品.{0,10}関連|文化横断|作家.{0,10}関連情報|作品間リンク/,label:'文化記事間の公開リンク遷移',note:'遷移は嗜好を示さない'},
    pokemon:{cue:/ポケモン|pok[eé]mon|モンスターストライク|パズル＆ドラゴンズ|ツムツム/,label:'作品利用者を起点とする媒体併用',note:'逆方向の率は不明'},
    svod:{cue:/動画配信|定額動画|動画サブスク|配信サービスの契約|svod|ストリーミング.{0,8}契約/,label:'有料動画サービスの利用構成',note:'作品嗜好や契約料金は不明'},
    retail:{cue:/小売.{0,8}(併買|注文)|通販.{0,8}(併買|注文)|商品.{0,8}併買|買い物かご|バスケット分析|market basket/,label:'英国小売の同一注文内併買',note:'過去の注文から現在の需要は推定できない'},
    game:{cue:/ゲーム|ポケモン|マインクラフト|スプラトゥーン|ゼルダ|マリオカート|minecraft|gaming|video games?/,label:'対象ゲーム利用者の作品別プレイ率',note:'併遊や購入は不明'},
    media:{cue:/年代別.{0,8}媒体利用|媒体利用率|年代別.{0,8}メディア利用|メディア利用率|media usage by age/,label:'年代別の媒体利用率',note:'自己申告の利用率で併用や成約は不明'}
  };
  const namedAliases={
    'minecraft':['マインクラフト'],'the midnight library':['ミッドナイト・ライブラリー'],
    'norwegian wood':['ノルウェイの森'],'convenience store woman':['コンビニ人間'],
    'amazon web services (aws)':['aws'],'postgresql':['ポスグレ'],
    'tesla model y':['テスラ モデルy','モデルy'],'pokémon go':['ポケモンgo','ポケモン go']
  };
  const explicit=(name)=>{
    const n=norm(name);
    if(n.length<4||generic.has(n)||/^(x|line|instagram|youtube|tiktok|facebook|twitter|pixiv|netflix)([（(:：]|$)/.test(n))return null;
    const terms=[n,...(namedAliases[n]||[])];
    return terms.find(t=>{
      t=norm(t);
      if(/^[a-z0-9 .()+-]+$/.test(t)){
        const escaped=t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
        return new RegExp('(^|[^a-z0-9])'+escaped+'($|[^a-z0-9])','i').test(query);
      }
      return query.includes(t);
    })||null;
  };
  const results=[];
  for(const r of rows){
    if(!r||!Array.isArray(r.names)||!Object.hasOwn(rules,r.source))continue;
    if(specialist&&['reading','coloan'].includes(r.source))continue;
    if(domestic&&['nps','rail','ev','cinema','pos','retail'].includes(r.source))continue;
    if(gameDev&&['game','pokemon'].includes(r.source))continue;
    const rule=rules[r.source];
    let named=r.names.map(explicit).find(Boolean);
    const context=rule.cue.test(query)&&(!rule.row||rule.row.test(norm(r.names.join(' '))));
    // A common technology word needs explicit development context.
    const tech= r.source==='developer' && rule.cue.test(query) && r.names.find(n=>query.includes(norm(n)));
    if(!named && tech) named=norm(tech);
    if(!named&&r.source==='developer'&&!/開発技術の併用|技術スタック|開発環境の組合せ/.test(query))continue;
    if(!named&&!context)continue;
    const reason=named
      ? `商品・悩みの「${named}」が観測対象「${r.names.join(' / ')}」と一致。 ${rule.label}。 ${rule.note}。`
      : `商品・悩みの分野が「${rule.label}」に対応。対象は「${r.names.join(' / ')}」。 ${rule.note}。`;
    results.push({r,reason,score:named?2:1});
  }
  // When a specific target is named, avoid filling that source with other
  // records from the same broad domain.
  const namedSources=new Set(results.filter(x=>x.score===2).map(x=>x.r.source));
  return results.filter(x=>x.score===2 || !namedSources.has(x.r.source))
    .sort((a,b)=>b.score-a.score).map(({r,reason})=>({r,reason}));
}
const rollup=E('details'),profitSummary=E('summary','通常案と提案の損益を比較する'),profitFields=E('div'),profitOutput=E('p');
rollup.id='profit-compare';rollup.style.cssText='background:white;padding:14px;border-radius:9px;margin:12px 0';
profitSummary.style.cssText='cursor:pointer;font-weight:bold';
profitFields.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px';
rollup.append(profitSummary,E('p','同じ商品・同じ期間でどちらか一方を実施した場合を比べます。上の固定費には共通の制作費だけを入れ、配信費は下で別に計上してください。','digital-note'),profitFields,profitOutput);
studio.insertBefore(rollup,preview);
const actual={};
for(const [key,name] of [['kind','数字の区分'],['period','比較期間'],['a','通常案の媒体'],['b','提案の媒体'],['av','通常案の訪問者数'],['bv','提案の訪問者数'],['an','通常案の販売件数'],['bn','提案の販売件数'],['ac','通常案の配信費（円）'],['bc','提案の配信費（円）']]){
 const label=E('label',name),el=E(key==='kind'?'select':'input');
 el.id='profit-'+key;el.style.cssText='display:block;width:100%;min-width:0;box-sizing:border-box;padding:9px;font:inherit;border:1px solid #a8bcb2;border-radius:6px';
 if(key==='kind')el.append(new Option('予測','予測'),new Option('実測','実測'));
 else if(key.length===2)el.inputMode='numeric';
 label.append(el);label.style.minWidth='0';profitFields.append(label);actual[key]=el;
 el.oninput=()=>{profitOutput.textContent=profitText(briefNow(),capture())};
}
function capture(){return Object.fromEntries(Object.entries(actual).map(([k,v])=>[k,v.value.trim()]))}
function money(n){return n.toLocaleString('ja-JP')+'円'}
function validNum(v){return /^\d+$/.test(v)&&Number(v)<=1e9}
function profitText(b,x){
 const all=[b.price,b.unit,b.fixed,x.av,x.bv,x.an,x.bn,x.ac,x.bc];
 if(!all.every(validNum)||!x.period||!x.a||!x.b)return '比較は保留。期間・媒体・単価・費用・両案の件数を入力してください。';
 if(+x.an>+x.av||+x.bn>+x.bv)return '訪問者数を販売件数が超えています。';
 const margin=BigInt(b.price)-BigInt(b.unit);
 const pa=margin*BigInt(x.an)-BigInt(b.fixed)-BigInt(x.ac);
 const pb=margin*BigInt(x.bn)-BigInt(b.fixed)-BigInt(x.bc);
 const delta=pb-pa;
 return x.kind+' ｜ '+x.a+' '+money(pa)+' ／ '+x.b+' '+money(pb)+' ｜ 提案の差額 '+(delta>0n?'+':'')+money(delta)+'。'+
 (x.kind!=='実測'?'予測だけで配分は変えません。':pb<=0n?'提案は黒字にならないため拡大は保留。':delta<=0n?'提案への切替は見送り。':'提案が黒字かつ通常案を上回りました。流入条件の違いも確認してください。');
}
function repair(b){
 if(![b.price,b.unit,b.fixed,b.orders].every(validNum))return '';
 const n=+b.orders,u=+b.unit,p=+b.price,f=+b.fixed;
 if(b.visits!==''&&(!validNum(b.visits)||n>+b.visits))return '';
 if(!n)return '販売ゼロでは固定費を回収できません。先に1件の購入を確かめてください。';
 const minPrice=u+Math.floor(f/n)+1;
 if(p<minPrice){
  const extra=p>u?Math.floor(f/(p-u))+1-n:null;
  return '黒字化の選択肢 ｜ '+n+'件のままなら最低単価 '+money(minPrice)+'（あと'+money(minPrice-p)+'）。'+(extra?'単価を維持するならあと'+extra+'件。固定費だけを変えるなら上限 '+money(BigInt(p-u)*BigInt(n)-1n)+'。':'単価が原価以下なので販売数だけでは改善しません。');
 }
 return '追加費用の上限 ｜ '+n+'件で黒字を保てる追加予算は '+money(BigInt(p-u)*BigInt(n)-BigInt(f)-1n)+'。';
}
const suggestions=E('div');suggestions.id='offer-suggestions';studio.insertBefore(suggestions,preview);
function recommendRows(b,matches){
 suggestions.replaceChildren();
 if(!b.product)return;
 if(!matches.length){
  suggestions.append(E('p','商品に結びつく観測がありません。市場の裏付けは保留し、先に「'+b.product+'」を検討した人が、代わりに何を選んだかを確認してください。'));return;
 }
 suggestions.append(E('h4','商品と接点のある観測'),E('p','語句の一致から候補を選びました。購入実績を示すものではありません。','digital-note'));
 const available=matches.filter(x=>!picked.has(x.r));
 if(picked.size>=4)suggestions.append(E('p','4件選択中。別の候補に切り替えるには、下の比較欄から選択を解除してください。'));
 for(const {r,reason} of [...matches.filter(x=>picked.has(x.r)),...available].slice(0,4)){
  const line=E('div'),btn=E('button',picked.has(r)?'外す':'案に使う');
  line.style.cssText='padding:10px 0;border-top:1px solid #b7cec5;overflow-wrap:anywhere';
  btn.type='button';btn.disabled=!picked.has(r)&&picked.size>=4;
  btn.onclick=()=>{if(picked.has(r))picked.delete(r);else if(picked.size<4)picked.add(r);exampleNote.textContent='';repaint()};
  const link=E('a','原典');link.href=r.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';
  line.append(E('strong',r.names.join(' × ')+'　'+r.value),E('p',reason+' ｜ '+r.metric+' · '+r.base,'digital-note'),btn,E('span','　'),link);
  suggestions.append(line);
 }
}

// Only visitor input is used here. A missing downstream event is never imputed.
const flow=E('details'),flowBody=E('div'),flowResult=E('div'),flowFields={};
flow.id='offer-funnel';flow.style.cssText='background:white;border-radius:10px;padding:14px;margin:12px 0';
const flowTitle=E('summary','手元の実績から次の施策を決める');
flowTitle.style.cssText='cursor:pointer;font-weight:bold';
flowBody.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr));gap:10px';
flow.append(flowTitle,E('p','同じ集計期間・同じ経路の件数を入力します。空欄は未計測。ページ表示と注文を人数ベースの購入率に変換しません。','digital-note'),flowBody);
studio.insertBefore(flow,results);studio.insertBefore(flowResult,results);
for(const [k,title] of [['source','集計元・ページ'],['period','集計期間'],['views','入口の表示回数'],['next','商品詳細への直接遷移'],['sales','経路を確認できた注文数']]){
 const el=E('input'),label=E('label',title);el.id='flow-'+k;
 el.style.cssText='display:block;width:100%;padding:9px;box-sizing:border-box;font:inherit;border:1px solid #a8bcb2;border-radius:6px';
 if(!['source','period'].includes(k))el.inputMode='numeric';
 el.oninput=drawOffer;flowFields[k]=el;label.append(el);flowBody.append(label);
}
function funnelNow(){return Object.fromEntries(Object.entries(flowFields).map(([k,el])=>[k,el.value.trim()]))}
function nextMove(b,f){
 if(!b.product||!b.problem||!b.audience)return [];
 if(validNum(b.price)&&validNum(b.unit)&&+b.price<=+b.unit)return ['商品単価が原価以下のため販売案は保留。費用か価格を先に修正してください。'];
 const q=b.product+' '+b.problem;
 const action=['自分の商材で試す案（仮説）',b.audience+' ｜ '+b.product+' ｜ '+(b.channel||'掲載先未指定')];
 if(Object.values(f).some(Boolean)){
  if(!f.source||!f.period||!validNum(f.views)||[f.next,f.sales].some(x=>x!==''&&!validNum(x)))return ['集計元・期間・入口の表示回数を確認してください。件数は非負整数で入力します。'];
  if((f.next!==''&&+f.next>+f.views)||(f.sales!==''&&f.next!==''&&+f.sales>+f.next))return ['件数の順序が逆です。再読込や別経路の混在を確認するまで比較は保留します。'];
  action.push(f.source+' ｜ '+f.period+' ｜ 表示 '+f.views+'回 → 詳細 '+(f.next===''?'未計測':f.next+'回')+' → 注文 '+(f.sales===''?'未計測':f.sales+'件'));
  if(!+f.views)return action.concat('入口の表示がありません。集計設定と掲載場所を確認し、商品や価格の良否は保留します。');
  if(f.next==='')return action.concat('商品詳細への遷移を計測できるよう、入口別のリンクを用意してください。現状では離脱箇所を特定できません。');
  if(+f.next===0)action.push('直接遷移の記録なし。まずリンクと計測を確認し、値下げの前に入口で見せる無料例を変えます。注文の有無は推定できません。');
  else if(f.sales==='')action.push('詳細への移動は確認済み。購入の計測ができるまで広告費の増額は保留します。');
  else if(!+f.sales)action.push('詳細には到達し、記録された注文はゼロ。購入前に内容と価格の両方が分かる見本を詳細ページの先頭で試します。');
  else action.push('経路別の注文を確認。販路別の費用と一緒に下の損益欄で比較してください。');
 }
 const law=/法律英語|契約英語|法務英語|契約書/.test(q), cpa=/uscpa|米国公認会計士/i.test(q);
 let hook,free,cta;
 if(law){
  hook='「事前に知らせる」は、どこまでの話？';
  free='架空の例文：Give notice before sharing the draft unless the recipient is on the review team. まず原則を囲み、unless の後を隠す。次に「審査チームの一員に渡す場合」を戻して、誰が例外かを選んでもらう。';
  cta='例外の範囲をもう一問練習する';
 }else if(cpa){
  hook='選択肢を読む前に、設問の最後の一語を確認。';
  free='練習例：All of the following are included in the report EXCEPT… 先に「含まれるもの／含まれないもの」を選び、EXCEPT が正答の向きを反転させる箇所を色で示す。';
  cta='設問で迷う英語の例をもう一問見る';
 }else if(/司法書士|登記演習/.test(q)){
  hook='書けなかった欄より先に、見落とした一行を探す。';
  free='練習問題から一欄を空けた答案と短い事例を見せる。自力で埋めた後、根拠になった事例文の一行と誤答の理由を開けるようにする。';
  cta='解説付きの演習見本を開く';
 }else if(/洋書|英文読書|対訳/.test(q)){
  hook=b.problem+'。一文だけで試す。';
  free=/代名詞|指示語/.test(q)?'Mina put the ticket in her bag. It was already torn. 「破れていたもの」を選び、前後の文がないと断定できない理由を説明する。':'The last train had left. Mina called a taxi. 何に乗れなかったかを選んでから対訳を開く。';
  cta='別の段落で読み方を試す';
 }else{
  hook=b.problem+'。購入前に、まず一例を確認。';
  free='「'+b.product+'」から、'+b.audience+'が「'+b.problem+'」と感じる場面の見本を1つ公開。迷う箇所と判断後の違いを並べ、購入しなくても一度試せるようにする。';
  cta='見本と提供範囲を見る';
 }
 const metric=+f.next>0&&f.sales!==''?'経路別の注文数と配信費を引いた利益':'入口の表示回数と詳細への直接遷移件数';
 return action.concat('入口 ｜ '+hook,'無料例 ｜ '+free,'案内 ｜ '+cta+' → '+b.product+(validNum(b.price)?'（'+money(+b.price)+'）':''),'比較 ｜ 同じ商品・同じ価格で「商品名だけの案内」と「無料例の直後の案内」を同じ期間で比較。確認項目は'+metric+'。');
}

function offers(b,matches=matchOffer(rows,b)){
 if(!b.audience||!b.problem||!b.product)return [];
 return [...picked].map(r=>{
  const label=r.names.join(' × ')+' ｜ '+r.metric+' '+r.value+' ｜ '+r.base;
  if(r.source==='pos'&&r.names.length===2&&!(Number(/lift ([0-9.]+)/.exec(r.extra)?.[1])>1))return {label,hold:propose(r).action};
  const hit=matches.find(x=>x.r===r);
  if(!hit)return {label,hold:'商品との接点を確認できません。この資料を販売の根拠から除外します。'};
  if(validNum(b.price)&&validNum(b.unit)&&+b.price<=+b.unit)return {label,hold:'単価が原価以下です。条件を見直すまで購入案内を保留します。'};
  if(hit.reason.startsWith('商品・悩みの分野')&&r.source!=='reading')return {label,reason:hit.reason,hold:'分野のみの一致です。特定の商品や作品の反応を、今回の購買根拠には使いません。'};
  return {label,reason:hit.reason,...offerIdeas(r,b)};
 });
}
const offerNames={reason:'接点',label:'参照した観測',hook:'入口',free:'無料で見せる内容',cta:'購入への案内',alternative:'比較する案',hold:'見送り'};
function offerSummary(){
 const b=briefNow();
 if(!Object.values(b).some(Boolean))return '';
 return ['## 集客案と採算（仮説）',...specs.map(([k,name])=>name+'：'+(b[k]||'未入力')),economics(b),repair(b),profitText(b,capture()),...nextMove(b,funnelNow()),...offers(b).map(x=>Object.entries(x).map(([k,v])=>offerNames[k]+'：'+v).join('\n'))].join('\n');
}
function drawOffer(){
 const b=briefNow(),matches=matchOffer(rows,b),ideas=offers(b,matches);
 const lines=nextMove(b,funnelNow());
 flowResult.replaceChildren(...lines.map((line,i)=>E(i?'p':'h4',line)));
 flowResult.style.cssText=lines.length?'padding:12px 16px;background:white;border-left:4px solid var(--accent);margin:12px 0':'';
 
 recommendRows(b,matches);
 profitOutput.textContent=profitText(b,capture());
 const canSave=picked.size||b.product;
 jumpSave.disabled=save.disabled=exportJson.disabled=!canSave;
 results.replaceChildren(E('h4',economics(b)),E('p',repair(b)),E('p','入力した費用のみを引いた試算です。販売は1人1件を想定。観測の利用率を購入率に換算していません。','digital-note'));
 preview.replaceChildren();
 if(!picked.size||!ideas.length){
  preview.append(E('p',!picked.size?(matches.length?'候補の「案に使う」で選択できます。':b.product?'手元の実績を入力すると、次の施策を絞り込めます。':'商品名と困りごとを入力して資料を探してください。'):'届けたい人・困りごと・売るものを入力すると集客案が出ます。'));return;
 }
 preview.append(E('p','以下は企画の仮説です。選んだ集団と想定顧客が一致するか、配信前に確認してください。','digital-note'));
 for(const x of ideas){
  const block=E('details');block.open=ideas.length===1;
  const summary=E('summary',x.label);summary.style.cssText='font-weight:bold;cursor:pointer;padding:10px 0';block.append(summary);
  for(const [k,v] of Object.entries(x)){
   if(k==='label')continue;
   const line=E('p');line.append(E('strong',offerNames[k]+'　'),document.createTextNode(v));block.append(line);
  }
  preview.append(block);
 }
}
const demoButton=E('button','入力例を試す ｜ 読書教材'),jumpSave=E('button','企画を保存する');
toolsLine.append(demoButton,jumpSave);
jumpSave.onclick=()=>{editor.open=true;editor.scrollIntoView({block:'center'})};
demoButton.onclick=()=>{
 if((picked.size||Object.values(briefNow()).some(Boolean)||Object.values(funnelNow()).some(Boolean)||Object.entries(capture()).some(([k,v])=>k!=='kind'&&v))&&!confirm('商品の入力欄と比較対象を教材の例に切り替えますか？'))return;
 for(const [k,el] of Object.entries(actual))el.value=k==='kind'?'予測':'';
 for(const el of Object.values(flowFields))el.value='';
 const sample=['洋書の最初の章で挫折する人','単語を調べるたびに筋を忘れる','短編1作の対訳と段落別の読解メモ','読書ブログ','980','180','4800','500','8'];
 specs.forEach(([k],i)=>{entry[k].value=sample[i]});
 picked.clear();exampleNote.textContent='';
 const match=matchOffer(rows,briefNow()).find(x=>x.r.source==='reading')?.r;
 if(match)picked.add(match);repaint();
};

function decodeReview(doc){
 if(doc?.schema!=='market-atlas/decision-v1'||!Array.isArray(doc.items)||(!doc.items.length&&!doc.brief?.product)||doc.items.length>4)throw Error();
 const string=x=>{if(typeof x!=='string')throw Error();return x};
 const memo=fields.map(f=>string(doc.memo[f])),states=new Map();
 for(const item of doc.items){
  // Never inject a URL or a claim supplied by the imported document.
  const r=rows.find(row=>JSON.stringify(row)===JSON.stringify(item.observation));
  if(!r||states.has(r))throw Error();
  const m=item.measurement;
  const plan=[propose(r),originalPlan(r)].find(p=>Object.keys(p).every(k=>p[k]===item.hypothesis[k]));
  if(!plan)throw Error();
  const values=countNames.map(k=>m.counts[k]===null?'':string(m.counts[k]));
  const costs=m.costs===undefined?undefined:[string(m.costs[0]),string(m.costs[1])];
  states.set(r,{plan,values,costs,period:string(m.periodAndEvent),notes:string(m.decision),open:true});
 }
 const brief=Object.fromEntries(specs.map(([k])=>[k,doc.brief===undefined?'':string(doc.brief[k])]));
 const costsByChannel=Object.fromEntries(Object.keys(actual).map(k=>[k,doc.costsByChannel?string(doc.costsByChannel[k]):k==='kind'?'予測':'']));
 if(!['予測','実測'].includes(costsByChannel.kind))throw Error();
 const funnel=Object.fromEntries(Object.keys(flowFields).map(k=>[k,doc.funnel?string(doc.funnel[k]):'']));
 return {memo,states,brief,costsByChannel,funnel};
}
resume.onchange=async()=>{
 const file=resume.files[0];if(!file)return;
 try{
  if(file.size>2000000)throw Error();
  const {memo,states,brief,costsByChannel,funnel}=decodeReview(JSON.parse(await file.text()));
  if((picked.size||inputs.some(el=>el.value)||reviews.size||Object.values(briefNow()).some(Boolean)||Object.values(funnelNow()).some(Boolean)||Object.entries(capture()).some(([k,v])=>k!=='kind'&&v))&&!confirm('選択と入力を保存ファイルの内容に置き換えますか？'))return;
  for(const [k,v] of Object.entries(brief))entry[k].value=v;
  for(const [k,v] of Object.entries(funnel))flowFields[k].value=v;
  flow.open=Object.values(funnel).some(Boolean);
  for(const [k,v] of Object.entries(costsByChannel))actual[k].value=v;
  rollup.open=!!costsByChannel.period;
  picked.clear();reviews.clear();exampleNote.textContent='';
  for(const [r,s] of states){picked.add(r);reviews.set(r,s)}
  inputs.forEach((el,i)=>{el.value=memo[i]});editor.open=true;repaint();
  resumeNote.textContent=states.size+'件を再開しました。実績の差は入力値から再計算しました。';
 }catch{resumeNote.textContent='読み込めません。現在の観測・企画と一致する保存用JSON（2MB以内）を選んでください。'}
 finally{resume.value=''}
};

function warning(){
 const a=[...picked];
 if(!a.length&&entry.product.value.trim())return '商品条件だけでも保存できます。市場根拠は未選択です。';
 if(a.length<2)return a.length?'別の検索結果からも追加できます。':'検索結果から最大4件を選べます。検索を変えても選択は残ります。';
 const diff=[['source','資料'],['period','時期'],['base','分母'],['metric','指標']].filter(([k])=>new Set(a.map(r=>r[k])).size>1).map(x=>x[1]);
 return (diff.length?diff.join('・')+'が異なります。数値の単純比較はできません。':'表示上の調査条件は共通です。')+' 同じ人の行動や購入意向は推定できません。';
}
function evidence(r){
 return [r.names.join(' × '),r.metric+' '+r.value,r.sourceLabel+' · '+r.period,'分母：'+r.base,r.extra,r.limitations,r.attribution].filter(Boolean);
}
save.onclick=()=>{
 const sections=[offerSummary(),fields.map((f,i)=>f+'：'+(inputs[i].value.trim()||'未記入')).join('\n'),warning(),choiceNote([...picked]),
 ...[...picked].map((r,i)=>['## '+(i+1)+'  '+evidence(r).join('\n'),...planLines(r),r.sourceUrl,r.licenseUrl,r.contentsLicenseUrl,r.datasetFile&&new URL('data/'+r.datasetFile,location.href).href].filter(Boolean).join('\n'))];
 const a=E('a');a.href=URL.createObjectURL(new Blob([sections.join('\n\n')],{type:'text/markdown;charset=utf-8'}));
 a.download='market-atlas.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
function repaint(){
 drawOffer();
 recommend.textContent=choiceNote([...picked]);status.textContent=picked.size+' / 4　'+warning();cards.replaceChildren();
 draftArea.replaceChildren();
 resetPicks.hidden=!picked.size;examples.hidden=!!picked.size;examples.style.display=picked.size?'none':'';
 if(!picked.size)exampleNote.textContent='';
 for(const r of picked){
  const card=E('article',undefined,'topology-panel'),remove=E('button','外す'),link=E('a','原典を開く');
  link.href=r.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';
  remove.type='button';remove.onclick=()=>{exampleNote.textContent='';picked.delete(r);repaint()};
  card.append(...evidence(r).map((line,i)=>E(i===0?'h4':i===1?'strong':'p',line,i>1?'digital-note':undefined)),link,E('span','　'),remove);
  appendAttribution(card,r);cards.append(card);showPlan(r);
 }
 for(const b of host.querySelectorAll('[data-pick]')){
  const active=picked.has(rows[Number(b.dataset.pick)]);
  b.nextElementSibling.href=entry.product.value.trim()?'#offer-studio':'#decision-board';b.nextElementSibling.hidden=!active;b.disabled=!active&&picked.size>=4;b.textContent=active?'比較から外す':'比較に追加';b.setAttribute('aria-pressed',String(active));
 }
}

function render(){
 const found=searchRows(routes[route.value]?.rows??rows,q.value,market.value,age.value),pages=Math.max(1,Math.ceil(found.length/pageSize));
 page=Math.max(0,Math.min(page,pages-1));const start=page*pageSize,shown=found.slice(start,start+pageSize);
 host.replaceChildren();
 ageNote.textContent=age.value==='all'?'年代の指定は、年代別の公表値がある媒体利用（2024年）とゲーム作品（2026年）を対象にします。':age.value+'代：媒体利用 '+found.filter(r=>r.source==='media').length+'観測／ゲーム作品 '+found.filter(r=>r.source==='game').length+'観測。媒体は年代別調査、ゲームは月1回以上プレイする男女別の上位作品。別年・別標本のため共同選好や同一人物の行動ではありません。70代のゲームは対象外です。';
 $('observed-search-count').textContent=found.length+'観測'+(found.length?'／'+(start+1)+'–'+(start+shown.length)+'件を表示':'／一致なし（未掲載はゼロではありません）')+(fail.length?'／読み込み失敗：'+fail.join('、'):'');
 previous.disabled=page===0;next.disabled=page>=pages-1;pageNote.textContent=(page+1)+' / '+pages+' ページ';pager.hidden=pages===1;pager.style.display=pages===1?'none':'';
 for(const r of shown){
  const item=E('article',undefined,'topology-panel');item.append(E('p',r.sourceLabel+' · '+r.period+' · '+r.metric,'digital-note'),E('h3',r.names.join(' × ')),E('strong',r.value),E('p','分母：'+r.base,'digital-note'));if(r.extra)item.append(E('p',r.extra,'digital-note'));
  const link=E('a','元の比較画面へ');link.href='#'+r.section;
  const detail=E('details');detail.append(E('summary','出典・限界'),E('p',r.limitations));const src=E('a','原典');src.href=r.sourceUrl;detail.append(src);appendAttribution(detail,r);item.append(link);
  if(Object.hasOwn(relationKinds,r.source)&&r.names.length===2&&r.names[0]!==r.names[1]){
   const jump=E('button','関係図で見る');jump.type='button';jump.dataset.relationSource=r.source;
   jump.addEventListener('click',()=>{relationSource.value=r.source;resetRelations(r.names[0]);relationAnchor.focus();});item.append(jump);
  }
  for(const profile of matchingGameProfiles(profiles,r)){
   const jump=E('button','同じ作品の選択仮説を見る');jump.type='button';jump.dataset.tasteProfile=profile.id;
   jump.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('atlas:open-taste-profile',{detail:{id:profile.id}})));
   item.append(jump,E('p','同一作品名の接続のみ。利用理由・共同選好の証明ではありません。','digital-note'));
  }
  const pick=E('button');pick.type='button';pick.dataset.pick=rows.indexOf(r);
  pick.onclick=()=>{exampleNote.textContent='';if(picked.has(r))picked.delete(r);else if(picked.size<4)picked.add(r);repaint()};
  const view=E('a','企画案を見る');view.href=entry.product.value.trim()?'#offer-studio':'#decision-board';view.hidden=!picked.has(r);
  item.append(detail,pick,view);host.append(item);
 }
 repaint();
}
function resetSearch(){page=0;render()}
function renderHobbyMatrix(){
 const host=$('hobby-sns-matrix'),note=$('hobby-sns-note');if(!host)return;
 const groupRows=rows.filter(r=>r.source==='hobby-sns'&&r.names.length===2),services=['X','Instagram','TikTok','Facebook'];
 if(!groupRows.length){note.textContent='データを取得できませんでした。';return}
 const groups=[...new Set(groupRows.map(r=>r.names[0]))],table=E('table',undefined,'digital-matrix'),head=E('tr'),thead=E('thead'),body=E('tbody');
 const first=E('th','最も熱中する趣味');first.scope='col';head.append(first);
 function openAnchor(name){relationSource.value='hobby-sns';resetRelations(name);relationAnchor.focus();$('observed-relation-graph').scrollIntoView({block:'start'})}
 for(const service of services){const th=E('th'),button=E('button',service);button.type='button';button.dataset.hobbyService=service;button.addEventListener('click',()=>openAnchor(service));th.append(button);head.append(th)}thead.append(head);table.append(thead);
 for(const group of groups){const tr=E('tr'),th=E('th'),b=E('button',group);th.scope='row';b.type='button';b.dataset.hobbyGroup=group;b.addEventListener('click',()=>openAnchor(group));th.append(b);tr.append(th);
  for(const service of services){const td=E('td'),r=groupRows.find(r=>r.names[0]===group&&r.names[1]===service);td.dataset.hobby=group;td.dataset.service=service;td.dataset.status=r?'observed':'unknown';if(r){const value=Number.parseFloat(r.value);td.append(E('strong',r.value));const meter=E('meter');meter.min=0;meter.max=100;meter.value=value;meter.style.width='100%';meter.setAttribute('aria-label',group+' '+service+' '+r.value);td.append(meter)}else td.append(E('span','不明','digital-note'));tr.append(td)}body.append(tr)}
 table.append(body);host.replaceChildren(table);
 note.textContent=groupRows.length+'条件率／'+(groups.length*services.length-groupRows.length)+'未取得セル。行・列のボタンで同じ観測を逆方向から探せますが、分母は常に趣味の回答者。全体7946人は各行の分母ではありません。';
}
$('nps-search-button')?.addEventListener('click',()=>{route.value='';market.disabled=age.disabled=false;routeHelp.textContent='';q.value='';market.value='outdoor-visits';age.value='all';resetSearch();renderAgeMatrix();q.focus();$('observed-search').scrollIntoView({block:'start'});});
previous.addEventListener('click',()=>{page--;render()});next.addEventListener('click',()=>{page++;render()});
q.addEventListener('input',resetSearch);market.addEventListener('change',resetSearch);age.addEventListener('change',()=>{resetSearch();renderAgeMatrix()});

const relationSource=$('observed-relation-source'),relationAnchor=$('observed-relation-anchor'),relationHost=$('observed-relation-graph'),relationNote=$('observed-relation-note');
const option=(value,label)=>{const o=E('option',label);o.value=value;return o};
for(const s of sources.filter(s=>Object.hasOwn(relationKinds,s.key)))relationSource.append(option(s.key,s.label+' · '+s.period));
relationSource.value='pokemon';
function renderRelations(){
 const source=relationSource.value,anchor=relationAnchor.value,neighbors=relationNeighbors(rows,source,anchor);
 relationHost.replaceChildren();
 if(!anchor||!neighbors.length){relationNote.textContent=fail.includes(sources.find(s=>s.key===source)?.label)?'このデータ源を読み込めませんでした。':'掲載された直接関係がありません。未掲載はゼロを意味しません。';return;}
 relationNote.textContent=neighbors.length+'件の直接観測。選択したデータ源内のみ。矢印は報告された方向、両側線は組合せを示し、距離・面積・線幅に数値的意味はありません。';
 const graph=E('div',undefined,'observed-relation-map'),hub=E('div',undefined,'observed-relation-hub');
 hub.append(E('small','選択中の実名'),E('strong',anchor));
 const branches=E('div',undefined,'observed-relation-branches');
 for(const n of neighbors){
  const r=n.observation,line=E('article',undefined,'observed-relation-line'),edge=E('div',undefined,'observed-relation-edge'),target=E('div',undefined,'observed-relation-target');
  edge.append(E('span',n.direction==='incoming'?'←':n.direction==='outgoing'?'→':'↔','observed-relation-arrow'),E('strong',r.value),E('small',r.metric));
  const pick=E('button',n.other);pick.type='button';pick.addEventListener('click',()=>{relationAnchor.value=n.other;renderRelations();relationAnchor.focus()});
  target.append(pick,E('p','分母：'+r.base,'digital-note'));if(r.extra)target.append(E('p',r.extra,'digital-note'));
  const detail=E('details');detail.append(E('summary','原典・限界'),E('p',r.limitations));const a=E('a','原典');a.href=r.sourceUrl;detail.append(a);appendAttribution(detail,r);target.append(detail);
  line.append(edge,target);branches.append(line);
 }
 graph.append(hub,branches);relationHost.append(graph);
}
function resetRelations(anchor){const names=relationAnchors(rows,relationSource.value);relationAnchor.replaceChildren(...names.map(n=>option(n,n)));relationAnchor.disabled=!names.length;if(names.includes(anchor))relationAnchor.value=anchor;else if(relationSource.value==='pokemon'&&names.includes('Pokémon GO'))relationAnchor.value='Pokémon GO';renderRelations()}
relationSource.addEventListener('change',()=>resetRelations());relationAnchor.addEventListener('change',renderRelations);resetRelations();render();renderAgeMatrix();renderHobbyMatrix();
