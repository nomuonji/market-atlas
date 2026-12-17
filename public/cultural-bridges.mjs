import {validateBridges,bridgeOptions,bridgeMatches,evidenceLabels} from './cultural-bridges-model.mjs';
const $=id=>document.getElementById(id),E=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
(async()=>{try{const res=await fetch('data/jp-public-cultural-bridges-v0.1.json');if(!res.ok)throw Error('HTTP '+res.status);const d=await res.json();if(validateBridges(d).length)throw Error('invalid data');
const mode=$('bridges-direction'),choice=$('bridges-choice'),kind=$('bridges-evidence'),host=$('bridges-results');
function render(){host.replaceChildren();const rows=bridgeMatches(d,mode.value,choice.value,kind.value);for(const r of rows){const a=E('article');a.className='topology-panel';a.append(E('p',r.purpose+'｜'+evidenceLabels[r.kind]));const line=E('h3',r.from+' → '+r.to);line.style.overflowWrap='anywhere';a.append(line,E('p',r.note));const s=d.sources[r.source];a.append(E('p',s.period+'｜現在の提供・来場・購入：未確認'));const l=E('a','文化庁原典');l.href=s.url;a.append(l);host.append(a)}if(!rows.length)host.append(E('p','該当する証拠なし（未確認）'));$('bridges-status').textContent=rows.length+'件の公表関係。矢印は原典にある関係であり、人物の移動や消費ではありません。'}
function populate(){choice.replaceChildren(...bridgeOptions(d,mode.value).map(v=>{const o=E('option',v);o.value=v;return o}));render()}
mode.addEventListener('change',populate);choice.addEventListener('change',render);kind.addEventListener('change',render);populate();
}catch(e){$('bridges-status').textContent='資料を取得できませんでした。';console.error(e)}})();
