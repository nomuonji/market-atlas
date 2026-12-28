import {validateRomanceAudience,selectRomanceDecision} from './romance-audience-model.mjs';
const root = document.getElementById('romance-audience');
const el = (tag,text) => {const n=document.createElement(tag); if(text!==undefined)n.textContent=text; return n};
const link = (url,label) => {const a=el('a',label);a.href=url;a.rel='noopener noreferrer';return a};
try {
  const res=await fetch('./data/romance-audience-jp-v0.1.json');
  if (!res.ok) throw Error('fetch');
  const data=await res.json();
  if (validateRomanceAudience(data).length) throw Error('invalid');
  const sources=new Map(data.sources.map(s=>[s.id,s]));
  const obs=new Map(data.observations.map(o=>[o.id,o]));
  root.append(el('p',data.scope),link('./data/romance-audience-jp-v0.1.json','構造化データ '+data.release));
  const list=el('div');list.className='cards';root.append(list);
  for(const o of data.observations) {
    const c=el('article');c.className='card'; const s=sources.get(o.sourceId);
    c.append(el('p',o.kind+' · '+s.period),el('h3',o.label),
      el('p',o.value===null?'数値未確認':o.value+o.unit),
      el('p',s.population+' / '+o.denominator),el('p',o.limits),link(s.url,s.publisher+' / '+o.locator));
    list.append(c);
  }
  root.append(el('h3','場面を選んで編集判断を比較'));
  const sel=el('select');sel.setAttribute('aria-label','恋愛の場面');
  for(const d of data.decisions){const o=el('option',d.trigger);o.value=d.id;sel.append(o)}
  const panel=el('article');panel.className='card';panel.setAttribute('aria-live','polite');root.append(sel,panel);
  const render=()=>{
    const row=data.decisions.find(x=>x.id===sel.value);
    const d=row && selectRomanceDecision(data,row.id,row.intent);
    panel.replaceChildren();if(!d)return;
    panel.append(el('p','HYPOTHESIS · '+d.intent),el('h4',d.question),el('p','編集案 '+d.content),
      el('p','通常案 '+d.baseline),el('p','次の行動 '+d.next),el('p','別の説明 '+d.counter),el('p','採用しない条件 '+d.rejectWhen),el('p',d.limit));
    for(const id of d.evidenceIds){const o=obs.get(id),s=sources.get(o.sourceId);panel.append(link(s.url,'背景 '+o.label),el('br'))}
  };
  sel.addEventListener('change',render);render();
  root.append(el('h3','有料サービスの掲載条件'));
  for(const o of data.offers){const c=el('article');c.className='card';c.append(el('h4',o.name),el('p',o.terms),el('p',o.limit),link(sources.get(o.sourceId).url,'公式掲載'));root.append(c)}
  root.append(el('h3','検証方法'));
  for(const k of ['baseline','informed','controls','cost','reach','conversion','profit','status'])root.append(el('p',data.measurement[k]));
} catch { root.append(el('p','恋愛市場の追加資料を読み込めませんでした。')); }
