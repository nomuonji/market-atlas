"""Generate an offline preview from the public demo only."""
from plan import demo,run
from html import escape
print("""<!doctype html><html lang=ja><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>市場企画 | Market Atlas</title>
<style>
body{max-width:960px;margin:5vh auto;padding:0 5%;color:#213530;background:#f6f5ef;font:16px/1.75 system-ui;overflow-wrap:anywhere}
header,b,small{color:#126658}h1{font: bold 32px serif}input{width:100%;box-sizing:border-box;padding:14px;font:inherit;border:1px solid #889b94;border-radius:8px}
article{background:white;padding:5%;margin:20px 0;border-radius:12px}summary{cursor:pointer;font-size:19px;font-weight:bold}
p{margin:14px 0}aside{background:#eef4ef;padding:16px}button{font:inherit;padding:6px 18px}small{display:block}
</style><header>MARKET ATLAS　/　市場企画　・　試作</header><h1>言葉と行動のずれを探る</h1>
<p>冒頭はすべて創作。調査でわかったことは各案の末尾に表示します。</p>
<input type=search aria-label="事例を絞り込む" placeholder="嫉妬、仕事、友人、媒体名など"><p role=status></p>""")
doc=demo()
seen=set()
for l in doc['links']:
    if l['pair'] in seen: continue
    seen.add(l['pair'])
    r=run(dict(schema=1,goal=l['pair'],mode='create'),doc)['items'][0]
    print('<article><small>',escape(' ・ '.join(l['tags'][:4])),'</small><details><summary>',escape(l['hook']),'</summary>')
    for k,label in [('scene','場面'),('hypothesis','内心の仮説'),('alternative','別の説明'),('counter','この読みが外れる場合'),('probe','確かめ方'),('decision','演出')]:
        print('<p><b>'+label+'</b><br>'+escape(l[k])+'</p>')
    print('<aside>試作 A / B')
    for x in r['refs'][1:]: print('<p>'+escape(x['note'])+'</p>')
    print('</aside><h3>公開調査の観測と限界</h3>')
    for other in doc['links']:
        if other['pair']!=l['pair']: continue
        x=next(y for y in doc['records'] if y['id']==other['market'])
        print('<p>'+escape(x['note'])+'</p><small>'+escape(x['locator'])+'</small>')
    print('<button>一覧に戻る</button></details></article>')
print("""<script>
const field=document.querySelector('input')
const cards=[...document.querySelectorAll('article')]
field.oninput=()=>{
 let n=0
 for(const card of cards){
 card.hidden=!card.textContent.toLowerCase().includes(field.value.trim().toLowerCase())
 if(!card.hidden)n++
 }
 document.querySelector('[role=status]').textContent=n+' 件'
}
field.oninput()
for(const b of document.querySelectorAll('button')) b.onclick=()=>{
 const d=b.closest('details')
 d.open=false
 d.querySelector('summary').focus()
}
</script></html>""")
