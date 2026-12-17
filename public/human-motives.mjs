import {validateMotives,motiveOptions,motiveMatches} from './human-motives-model.mjs';
const $=id=>document.getElementById(id),E=(tag,t)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e};
(async()=>{try{const r=await fetch('data/jp-human-motives-2024-26-v0.1.json');if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();if(validateMotives(d).length)throw Error('invalid motives');
const dir=$('motives-direction'),choice=$('motives-choice'),host=$('motives-results');
function render(){host.replaceChildren();const rows=motiveMatches(d,dir.value,choice.value);for(const row of rows){const a=E('article');a.className='topology-panel';a.append(E('h3',row.condition+' × '+row.media),E('p',row.finding));const s=d.sources[row.source],p=E('p',s.period+'｜'+s.base);p.className='digital-note';a.append(p);const link=E('a','原典・調査方法');link.href=s.url;a.append(link);host.append(a);}if(!rows.length)host.append(E('p','該当観測なし（未測定）'));}
function populate(){choice.replaceChildren(...motiveOptions(d,dir.value).map(v=>{const o=E('option',v);o.value=v;return o}));render()}
dir.addEventListener('change',populate);choice.addEventListener('change',render);populate();
const tb=$('motives-entry');for(const row of d.entry){const tr=E('tr');const th=E('th',row.label);th.scope='row';tr.append(th,E('td',row.start.toFixed(1)+'%'),E('td',row.solo===null?'不明':row.solo.toFixed(1)+'%'));tb.append(tr)}
$('motives-status').textContent='定性的な観測 '+d.relations.length+' 件。条件別の割合や購入率ではありません。';
}catch(e){$('motives-status').textContent='資料を取得できませんでした。';console.error(e)}})();
