import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {sources,rowsFor,directRelationRows,relationAnchors,relationNeighbors} from '../public/observed-search-model.mjs';
const rows=(await Promise.all(sources.map(async s=>rowsFor(s,JSON.parse(await readFile(new URL('../public/data/'+s.file,import.meta.url),'utf8')))))).flat();
test('single-source direct relations retain the original direction, metric and denominator',()=>{
 assert.equal(directRelationRows(rows,'pokemon').length,16);assert.equal(directRelationRows(rows,'svod').length,10);assert.equal(directRelationRows(rows,'retail').length,12);assert.equal(directRelationRows(rows,'navigation').length,15);
 for(const s of ['coloan','game','media','all','__proto__'])assert.equal(directRelationRows(rows,s).length,0);
 for(const s of ['pokemon','svod','retail','navigation'])for(const a of relationAnchors(rows,s)){const ns=relationNeighbors(rows,s,a);assert.ok(ns.length);for(const n of ns){assert.equal(n.observation.source,s);assert.ok(n.observation.names.includes(a));assert.ok(n.observation.names.includes(n.other));assert.ok(n.observation.base);assert.equal(n.direction,['svod','retail'].includes(s)?'undirected':n.observation.names[0]===a?'outgoing':'incoming');}}
 const edge=rows.find(r=>r.source==='pokemon'&&r.names.length===2);const reverse=relationNeighbors(rows,'pokemon',edge.names[1]).find(n=>n.observation===edge);assert.equal(reverse.direction,'incoming');assert.equal(reverse.observation.value,edge.value);assert.equal(reverse.observation.base,edge.base);
 assert.deepEqual(relationNeighbors(rows,'pokemon','not a real title'),[]);assert.ok(!relationAnchors(rows,'svod').includes('Pokémon GO'));
});
