import {validateHumanContext,groupOptions,marketOptions,groupPanels,marketPanels} from './human-context-model.mjs';
import {validateHobbySns} from './observed-search-model.mjs';
const $=id=>document.getElementById(id),E=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
(async()=>{try{
 const [d,sns]=await Promise.all(['data/jp-human-context-2026-v0.1.json','data/jp-hobby-sns-2026-v0.1.json'].map(async p=>{const r=await fetch(p);if(!r.ok)throw Error('HTTP '+r.status);return r.json()}));
 if(validateHumanContext(d).length||validateHobbySns(sns).length)throw Error('invalid data');
 const kind=$('human-direction'),choice=$('human-choice'),host=$('human-results');
 function render(){
  const panels=kind.value==='group'?groupPanels(d,sns,choice.value):marketPanels(d,sns,choice.value);
  host.replaceChildren();
  for(const p of panels){const section=E('article',undefined,'topology-panel');section.dataset.humanPanel=p.title;section.append(E('h3',p.title),E('p',p.base,'digital-note'),E('p',p.source.period+'｜'+p.source.scope,'digital-note'));
   const table=E('table',undefined,'human-rate-table'),body=E('tbody');
   for(const r of p.rows){const tr=E('tr'),label=E('th',r.label),td=E('td');label.scope='row';td.dataset.status=r.value===null?'unknown':'observed';
    td.append(E('strong',r.value===null?'不明':r.value.toFixed(1)+'%'));if(r.value!==null){const meter=E('meter');meter.min=0;meter.max=100;meter.value=r.value;meter.setAttribute('aria-label',r.label+' '+r.value+'%');td.append(meter)}tr.append(label,td);body.append(tr)}
   table.append(body);section.append(table);if(p.connection)section.append(E('p','原典の定性的説明：'+p.connection,'digital-note'));
   const link=E('a','原典・調査方法');link.href=p.source.url;section.append(link);host.append(section)
  }
  $('human-status').textContent='条件別の観測を '+panels.length+' 区分で表示。割合は結合せず、各分母のまま比較します。';
 }
 function populate(){const opts=kind.value==='group'?groupOptions(d,sns):marketOptions(d,sns);choice.replaceChildren(...opts.map(v=>{const o=E('option',v.label);o.value=v.id;return o}));if(kind.value==='group')choice.value='hobby:music';render()}
 kind.addEventListener('change',populate);choice.addEventListener('change',render);populate();
 }catch(e){$('human-status').textContent='資料を取得できませんでした。未測定として扱います。';console.error(e)}})();
