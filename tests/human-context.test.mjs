import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateHumanContext,groupOptions,groupPanels,marketPanels} from '../public/human-context-model.mjs';
const read=async p=>JSON.parse(await readFile(new URL('../public/data/'+p,import.meta.url),'utf8'));
const d=await read('jp-human-context-2026-v0.1.json'),s=await read('jp-hobby-sns-2026-v0.1.json');
test('published values and distinct samples remain separate',()=>{
 assert.deepEqual(validateHumanContext(d),[]);
 const a=groupPanels(d,s,'hobby:music');assert.equal(a.length,2);
 assert.equal(a[0].source.n,7775);assert.equal(a[1].source.n,7946);
 assert.equal(a[0].rows.find(r=>r.label==='動画配信・共有').value,95);assert.equal(a[1].rows.find(r=>r.label==='X').value,83);
 assert.equal(a[0].rows.find(r=>r.label==='ゲーム').value,null);
 assert.equal(groupOptions(d,s).length,13);
 const b=groupPanels(d,s,'count:none');assert.equal(b.length,1);assert.deepEqual(b[0].rows.map(r=>r.value),[71,72,60,34,24,17]);
 assert.deepEqual(groupPanels(d,s,'missing'),[]);
 const corrupt=structuredClone(s);corrupt.groups[0].label='別の趣味';assert.throws(()=>groupOptions(d,corrupt),/unverified/);
});
test('reverse exploration preserves original group and posting denominators',()=>{
 const a=marketPanels(d,s,'media:YouTube');assert.deepEqual(a.map(p=>p.source.n),[7279,1267,1267]);assert.deepEqual(a.map(p=>p.rows[0].value),[53,72,15]);assert.match(a[2].base,/閲覧者/);
 const b=marketPanels(d,s,'media:X');assert.equal(b.length,4);assert.equal(b[0].rows.find(r=>r.label==='ゲーム').value,77.3);assert.match(b[0].base,/各趣味群/);assert.equal(b[1].rows[0].value,35);assert.equal(b[2].rows[0].value,null);
 const c=marketPanels(d,s,'ict:1');assert.equal(c[0].rows.find(r=>r.label==='趣味なし').value,72);assert.equal(c[1].rows.find(r=>r.label==='ゲーム').value,null);
 assert.deepEqual(marketPanels(d,s,'media:unlisted'),[]);
 const none=marketPanels(d,s,'media:特に該当なし');assert.equal(none.length,1);assert.equal(none[0].rows[0].value,18);assert.match(none[0].title,/該当なし/);
 assert.equal(marketPanels(d,s,'media:書籍・雑誌').length,1);
});
test('reject missing denominator and fabricated missing cells',()=>{
 for(const mutate of [x=>x.sources.info.n=7946,x=>x.hobbies[0].rates[3]=0,x=>x.roles[0].post=101,x=>x.attribution='']){const a=structuredClone(d);mutate(a);assert.ok(validateHumanContext(a).length)}
});
