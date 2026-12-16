import {validateBrief} from '../brief-model.mjs';
const $=id=>document.getElementById(id);
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
try{const r=await fetch('../data/coffee-dripper-choice-jp-v0.1.json');if(!r.ok)throw Error('unavailable');const d=await r.json();if(validateBrief(d).length)throw Error('invalid brief');$('status').textContent=d.scope+' 確認日：'+d.checkedAt;
const sources=new Map(d.sources.map(s=>[s.id,s]));
for(const e of d.entities){const c=el('article',undefined,'card'),s=sources.get(e.sourceId),a=el('a',s.publisher+' / '+s.locator);a.href=s.url;a.rel='noopener noreferrer';const fs=sources.get(e.filterSourceId),fa=el('a','フィルター規格の根拠');fa.href=fs.url;fa.rel='noopener noreferrer';c.append(el('div','メーカー仕様','tag'),el('h3',e.name),el('p',e.method),el('p',e.capacity.value+' '+e.capacity.unit),el('p','フィルター '+e.filterSize),a,el('p',undefined,'meta'),fa,el('p',s.limit,'meta'));$('products').append(c)}
for(const x of d.decisions){const c=el('article',undefined,'card');c.append(el('div','編集上の選択案・未検証','tag'),el('h3',x.label),el('p',x.next));$('decisions').append(c)}
$('limit').textContent=d.limit;
}catch(e){$('status').textContent='データを読み込めませんでした。';}
