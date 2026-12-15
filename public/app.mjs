import { selectObservations,validate,getObservation } from './model.mjs';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const link=(url,label)=>{const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
try{
const response=await fetch('./data/romance-jp-v0.1.json');if(!response.ok)throw Error('data unavailable');const data=await response.json();if(validate(data).length)throw Error('invalid dataset');
const sources=new Map(data.sources.map(s=>[s.id,s]));
for(const a of data.axes){const o=el('option',a.label);o.value=a.id;$('axis').append(o)}
function render(){const rows=selectObservations(data,{axis:$('axis').value,status:$('status').value,query:$('query').value});$('observations').replaceChildren();$('count').textContent=rows.length+' 件 / 観測 '+rows.filter(o=>o.status==='OBSERVED').length+' 件';
for(const o of rows){const c=el('article',undefined,'card');c.id=o.id;c.append(el('div',o.status==='OBSERVED'?'OBSERVED / 観測':'UNKNOWN / 未測定','tag '+(o.status==='UNKNOWN'?'unknown':'')),el('h3',o.label),el('div',o.value===null?'未測定':o.value+o.unit,'value'));
if(o.value!==null&&o.unit==='%'){const b=el('div',undefined,'bar');b.setAttribute('aria-hidden','true');const i=el('div');i.style.width=o.value+'%';b.append(i);c.append(b)}
if(o.previousValue!==undefined)c.append(el('p','前回 '+o.previousPeriod+': '+o.previousValue+'%','meta'));
c.append(el('p',o.population+' · '+(o.period??'未観測')+' · 分母 '+(o.n??'未確認'),'meta'),el('p',o.limit,'limit'));
if(o.sourceId){const s=sources.get(o.sourceId);c.append(link(s.url,s.publisher+' / '+o.locator))}$('observations').append(c)}}
for(const id of ['axis','status','query'])$(id).addEventListener(id==='query'?'input':'change',render);render();
for(const a of data.applications){const c=el('article',undefined,'card');c.append(el('div','HYPOTHESIS / 検証候補','tag'),el('h3',a.title),el('p',a.audience,'meta'),el('p',a.content),el('p',a.route,'route'),el('p','支払者候補：'+a.payer),el('p','検証：'+a.metrics.join(' / '),'meta'),el('p',a.limits,'limit'));if(a.evidenceIds.length)c.append(el('p','背景資料：'+a.evidenceIds.map(id=>getObservation(data,id)?.label).join(' / '),'meta'));$('applications').append(c)}
for(const s of data.sources){const c=el('article',undefined,'card');c.append(link(s.url,s.publisher+' / '+s.title),el('p',s.surveyPeriod+'調査 / '+s.publishedAt+' 公表','meta'),el('p',s.method),el('p',s.limitations,'limit'),link(s.tablesUrl,'集計表'),el('p',s.rights,'meta'),link(s.termsUrl,'利用条件'));$('sources').append(c)}
}catch(e){$('count').textContent='データを取得できません。HTTPサーバーで開いてください。';console.error(e)}