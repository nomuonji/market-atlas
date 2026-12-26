"""Generate an offline, demo-only planning review and Markdown export page."""
from html import escape
import json
from plan import demo


def collect_cards(doc):
    """Build one review card per distinct comparison, retaining its evidence."""
    cards = []
    records = {r['id']: r for r in doc.get('records', [])}
    pairs = {p['id']: p for p in doc.get('pairs', [])}
    seen = set()
    for link in doc.get('links', []):
        pair_id = link['pair']
        if pair_id in seen:
            continue
        seen.add(pair_id)
        pair = pairs.get(pair_id)
        if pair is None:
            continue
        market_refs = []
        market_seen = set()
        for related in doc.get('links', []):
            if related['pair'] != pair_id or related['market'] in market_seen:
                continue
            market_seen.add(related['market'])
            ref = records.get(related['market'])
            if ref:
                market_refs.append({k: ref.get(k) for k in ('id', 'rev', 'locator', 'note', 'basis', 'owner')})
        trial_refs = [{k: records[rid].get(k) for k in ('id', 'rev', 'locator', 'note', 'basis', 'owner')} for rid in (pair['a'], pair['b']) if rid in records]
        cards.append({
            'id': pair_id,
            'hook': link['hook'],
            'scene': link['scene'],
            'hypothesis': link['hypothesis'],
            'alternative': link['alternative'],
            'counter': link['counter'],
            'probe': link['probe'],
            'decision': link['decision'],
            'tags': link['tags'],
            'comparison': pair,
            'refs': market_refs + trial_refs,
            'gaps': ['合成試作。市場観測と因果・効果の関係は未検証'],
            'relation': 'analogy',
        })
    return cards


def render(cards):
    payload = json.dumps(cards, ensure_ascii=False).replace('</', '<\\/')
    print('''<!doctype html>
<html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>市場企画レビュー | Market Atlas</title>
<style>
:root{color-scheme:light;--ink:#213530;--muted:#52635d;--line:#ccd7d1;--accent:#126658;--paper:#f6f5ef}*{box-sizing:border-box}
body{max-width:1040px;margin:32px auto;padding:0 18px;color:var(--ink);background:var(--paper);font:16px/1.65 system-ui,sans-serif}
header{color:var(--accent);font-size:13px;letter-spacing:.05em}h1{font:700 32px/1.2 Georgia,serif;margin:.4em 0}h2{font-size:19px;margin:0 0 8px}
.note{background:#eaf1eb;padding:12px 14px;border-radius:8px}.controls,.card{background:white;border:1px solid var(--line);border-radius:12px;padding:18px;margin:16px 0}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.field{display:flex;flex-direction:column;gap:4px}label{font-weight:650}input,select,textarea,button{font:inherit;color:inherit}input,select,textarea{width:100%;padding:9px;border:1px solid #98aaa1;border-radius:7px;background:white}textarea{min-height:76px;resize:vertical}button{border:0;border-radius:7px;padding:10px 16px;background:var(--accent);color:white;cursor:pointer}button.secondary{background:#e7eee9;color:var(--ink)}.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.card[hidden]{display:none}.card-head{display:flex;gap:10px;align-items:flex-start}.card-head input{width:auto;margin-top:6px}.tag{color:var(--accent);font-size:13px}.decision-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px}details{margin-top:12px;border-top:1px solid var(--line);padding-top:10px}summary{cursor:pointer;font-weight:650}article p{margin:8px 0}.evidence{background:#f2f5f2;padding:10px 12px;border-radius:8px;margin-top:8px;font-size:14px;overflow-wrap:anywhere}.evidence a{color:var(--accent)}.status{min-height:1.5em;color:var(--muted)}.warning{color:#7c4c00}.count{font-size:14px;color:var(--muted)}
@media(max-width:650px){body{margin:16px auto}.grid,.decision-fields{grid-template-columns:1fr}h1{font-size:27px}.controls,.card{padding:14px}}
</style>
<header>MARKET ATLAS / 市場企画 / オフライン試作</header>
<h1>企画案を比べて、判断を持ち出す</h1>
<p class="note">この画面はリポジトリ内のデモ資料だけを使います。選択、採否、理由、評価指標はこのブラウザー内でMarkdownに書き出します。保存先への送信や実績の自動記録は行いません。</p>
<section class="controls" aria-label="企画の記録">
 <div class="field"><label for="search">企画案を絞り込む</label><input id="search" type="search" placeholder="嫉妬、仕事、友人、媒体名など"></div>
 <div class="grid">
  <div class="field"><label for="purpose">企画の目的・対象</label><input id="purpose" placeholder="例：友人向けの短い動画で、初対面の緊張を描く"></div>
  <div class="field"><label for="metric">共通の評価指標</label><input id="metric" placeholder="例：冒頭10秒の視聴完了率"></div>
 </div>
 <p class="count" id="count" role="status"></p>
 <div class="actions"><button id="export">選択案をMarkdownで書き出す</button><button class="secondary" id="select-all">表示中をすべて選択</button><button class="secondary" id="clear">選択を解除</button></div>
 <p class="status" id="message" role="status" aria-live="polite"></p>
</section>
<main id="cards"></main>
<script>
const cards = __PAYLOAD__;
const root = document.querySelector('#cards');
const esc = s => String(s ?? '').replace(/[&<>\"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[ch]));
const inline = (s) => esc(s).replaceAll('\\n',' ');
const linkify = (s) => esc(s).replace(/https?:\\/\\/[^\\s)]+/g, u => `<a href="${u}" target="_blank" rel="noreferrer">${u}</a>`);
for (const [i,c] of cards.entries()) {
 const article=document.createElement('article'); article.className='card'; article.dataset.id=c.id;
 const refs=c.refs.map(r=>`<div class="evidence"><b>${esc(r.id)}</b> · ${esc(r.owner)} / ${esc(r.basis)} · rev ${esc(r.rev)}<br>${linkify(r.locator)}<br>${esc(r.note)}</div>`).join('');
 const gaps=c.gaps.length?`<p class="warning"><b>確認事項</b> ${esc(c.gaps.join('。'))}</p>`:'<p>形式上の不足はありません。因果や効果が実証されたことを意味しません。</p>';
 article.innerHTML=`<div class="card-head"><input class="chosen" type="checkbox" aria-label="${esc(c.id)}をMarkdownに含める"><div><div class="tag">${esc(c.tags.join(' · '))}</div><h2>${esc(c.hook)}</h2><div class="count">比較ID ${esc(c.id)} · 関係 ${esc(c.relation)}</div></div></div>
 <details><summary>案と根拠を確認</summary><p><b>場面</b> ${esc(c.scene)}</p><p><b>仮説</b> ${esc(c.hypothesis)}</p><p><b>別の説明</b> ${esc(c.alternative)}</p><p><b>反証条件</b> ${esc(c.counter)}</p><p><b>確かめ方</b> ${esc(c.probe)}</p><p><b>提案された演出</b> ${esc(c.decision)}</p><p><b>試作の差</b> ${esc(c.comparison.difference)}</p><p><b>比較の限界</b> ${esc(c.comparison.limits)}</p>${gaps}${refs}<div class="actions"><button type="button" class="secondary back">一覧に戻る</button></div></details>
 <div class="decision-fields"><div class="field"><label>採否</label><select class="verdict"><option value="未判断">未判断</option><option value="採用">採用</option><option value="要修正">要修正</option><option value="保留">保留</option><option value="不採用">不採用</option></select></div><div class="field"><label>評価指標</label><input class="metric" placeholder="例：次の動画への遷移率"></div><div class="field" style="grid-column:1/-1"><label>判断理由・変更点</label><textarea class="reason" placeholder="採否の理由、残す点、変える点"></textarea></div></div>`;
 root.append(article);
}
const selected = () => [...document.querySelectorAll('.card')].filter(x=>x.querySelector('.chosen').checked);
const message=document.querySelector('#message');
function filterCards(){const q=document.querySelector('#search').value.trim().toLocaleLowerCase();for(const card of document.querySelectorAll('.card'))card.hidden=!!q&&!card.textContent.toLocaleLowerCase().includes(q);updateCount()}
function updateCount(){const visible=[...document.querySelectorAll('.card')].filter(x=>!x.hidden).length;document.querySelector('#count').textContent=`表示 ${visible} / ${cards.length} 件 · 選択 ${selected().length} 件`;}
document.addEventListener('change',updateCount);document.querySelector('#search').addEventListener('input',filterCards);updateCount();
document.addEventListener('click',e=>{if(e.target.matches('.back')){const details=e.target.closest('details');details.open=false;details.querySelector('summary').focus()}});
document.querySelector('#select-all').onclick=()=>{document.querySelectorAll('.card:not([hidden]) .chosen').forEach(x=>x.checked=true);updateCount()};
document.querySelector('#clear').onclick=()=>{document.querySelectorAll('.chosen').forEach(x=>x.checked=false);updateCount()};
function md(s){return String(s??'').replaceAll('\\r','').trim()}
document.querySelector('#export').onclick=()=>{
 const chosen=selected();
 if(!chosen.length){message.textContent='Markdownに含める案を選んでください。';return}
 const purpose=md(document.querySelector('#purpose').value)||'（未入力）';
 const shared=md(document.querySelector('#metric').value);
 const out=[`# 市場企画レビュー`,``,`- 目的・対象：${purpose}`,`- 作成：${new Date().toISOString()}`,`- データ：ローカルデモ。実績・因果の検証ではありません`,``,`選択案ごとに採否と理由を記録しています。評価指標は将来の検証候補です。`,``];
 for(const [i,a] of chosen.entries()){
  const c=cards.find(x=>x.id===a.dataset.id), verdict=a.querySelector('.verdict').value, reason=md(a.querySelector('.reason').value), metric=md(a.querySelector('.metric').value)||shared||'（未設定）';
  out.push(`## ${i+1}. ${c.hook}`,``,`- 案ID：${c.id}`,`- 採否：${verdict}`,`- 判断理由・変更点：${reason||'（未入力）'}`,`- 評価指標：${metric}`,``,`### 場面と企画`,``,`- 場面：${c.scene}`,`- 仮説：${c.hypothesis}`,`- 別の説明：${c.alternative}`,`- 反証条件：${c.counter}`,`- 確かめ方：${c.probe}`,`- 演出：${c.decision}`,`- 比較：${c.comparison.difference}`,`- 比較の限界：${c.comparison.limits}`);
  if(c.gaps.length) out.push(`- 未解決：${c.gaps.join('。')}`);
  out.push('', '### 根拠', '');
  for(const r of c.refs){out.push(`- **${r.id}**（${r.owner}, ${r.basis}, rev ${r.rev}）`, `  - 参照先：${r.locator}`, `  - 記録：${r.note}`)}
  out.push('');
 }
 out.push('## 注意事項','','このMarkdownはローカルデモ資料から作成した検討記録です。採否・理由・評価指標は利用者が入力した値で、システムには保存されません。資料の記録や仮説は市場全体、視聴者の動機、成果を証明しません。');
 const blob=new Blob([out.join('\\n')+'\\n'],{type:'text/markdown;charset=utf-8'}), url=URL.createObjectURL(blob), a=document.createElement('a');
 a.href=url; a.download='market-planning-review.md'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); message.textContent=`${chosen.length}案をMarkdownに書き出しました。`;
};
</script></html>'''.replace('__PAYLOAD__', payload))


if __name__ == '__main__':
    render(collect_cards(demo()))
