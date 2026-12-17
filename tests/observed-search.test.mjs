import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {sources,rowsFor,searchRows,observationAgeBand,ageMarketMatrix,validateNpsVisits,validateHobbySns,relationNeighbors,encodeObservedIndex,decodeObservedIndex} from '../public/observed-search-model.mjs';
import {matchingGameProfiles} from '../public/taste-model.mjs';
const rows=(await Promise.all(sources.map(async s=>rowsFor(s,JSON.parse(await readFile(new URL('../public/data/'+s.file,import.meta.url),'utf8')))))).flat();
test('index preserves distinct observed denominators and never joins independent studies',()=>{assert.equal(rows.filter(r=>r.source==='pokemon').length,16);assert.equal(rows.filter(r=>r.source==='retail').length,12);assert.equal(rows.filter(r=>r.source==='svod').length,20);assert.ok(searchRows(rows,'youtube').some(r=>r.source==='pokemon'));assert.ok(searchRows(rows,'youtube').some(r=>r.source==='media'));assert.ok(searchRows(rows,'YouTube Premium','video').every(r=>r.source==='svod'));assert.equal(searchRows(rows,'pokémon netflix').length,0);assert.equal(searchRows(rows,'not-a-real-product').length,0);assert.ok(rows.every(r=>r.base&&r.sourceUrl&&r.limitations));const retail=searchRows(rows,'GREEN REGENCY TEACUP','retail');assert.ok(retail.some(r=>r.extra.includes('932注文')));});

test('developer rows preserve survey-specific denominators, attribution and direct relationships',()=>{const tech=rows.filter(r=>r.source==='developer');assert.equal(tech.length,60);assert.ok(tech.every(r=>r.attribution&&r.licenseUrl&&r.contentsLicenseUrl&&r.datasetFile));const hit=searchRows(rows,'Vercel Next.js','developer');assert.equal(hit.length,1);assert.equal(hit[0].value,'778人');assert.match(hit[0].base,/8136人/);assert.match(hit[0].extra,/72\.0%（1080人）/);assert.match(hit[0].extra,/41\.8%（1862人）/);assert.equal(searchRows(rows,'Vercel Astro','developer').length,0);assert.ok(relationNeighbors(rows,'developer','Cloudflare').some(n=>n.other==='PostgreSQL'&&n.direction==='undirected'&&n.observation.value==='1852人'));assert.ok(relationNeighbors(rows,'developer','Next.js').some(n=>n.other==='Vercel'&&n.direction==='undirected'));assert.equal(relationNeighbors(rows,'developer','Astro').length,0);});

test('rail and reading retain different observation units and never infer a co-preference edge',()=>{assert.equal(rows.filter(r=>r.source==='rail').length,56);assert.equal(rows.filter(r=>r.source==='reading').length,24);const hit=searchRows(rows,'Manchester Stockport','mobility');assert.equal(hit.length,1);assert.equal(hit[0].value,'4873148回');assert.ok(hit[0].licenseUrl.includes('open-government-licence'));assert.ok(relationNeighbors(rows,'rail','Manchester').some(n=>n.other==='Stockport'&&n.direction==='undirected'));assert.equal(relationNeighbors(rows,'rail','Cardiff').length,0);const books=searchRows(rows,'Convenience Store Woman デジタル音声','books');assert.equal(books.length,1);assert.equal(books[0].value,'54.3%');assert.match(books[0].base,/1414回/);assert.match(books[0].extra,/768回/);assert.equal(relationNeighbors(rows,'reading','Sayaka Murata').length,0);assert.equal(searchRows(rows,'Manchester Sayaka Murata').length,0)});

test('EV observations keep fixed denominators and do not create co-purchase edges',()=>{assert.equal(rows.filter(r=>r.source==='ev').length,77);assert.equal(rows.length,614);const y=searchRows(rows,'Tesla Model Y BEV','automotive');assert.equal(y.length,1);assert.equal(y[0].value,'11265件');assert.match(y[0].base,/30004件/);assert.match(y[0].extra,/37\.5%/);assert.equal(y[0].names.length,1);assert.ok(y[0].attribution&&y[0].licenseUrl&&y[0].datasetFile);const rav=searchRows(rows,'Toyota RAV4 PHEV','automotive');assert.equal(rav.length,1);assert.equal(rav[0].value,'1054件');assert.match(rav[0].base,/4650件/);assert.equal(searchRows(rows,'Tesla Toyota','automotive').length,0);assert.deepEqual(relationNeighbors(rows,'ev','TESLA Model Y'),[]);assert.equal(searchRows(rows,'Tesla Model Y','mobility').length,0)});

test('POS index includes only published pairs and keeps license, denominators and low lift',()=>{const pos=rows.filter(r=>r.source==='pos');assert.equal(pos.length,70);assert.equal(pos.filter(r=>r.names.length===1).length,68);assert.ok(pos.every(r=>r.licenseLabel==='CC BY 4.0'&&r.licenseUrl==='https://creativecommons.org/licenses/by/4.0/'&&r.attribution&&r.datasetFile&&r.base.includes('52087')));const hit=searchRows(rows,'Americano Basic Latte','food-beverage');assert.equal(hit.length,1);assert.equal(hit[0].value,'36件');assert.match(hit[0].extra,/1\.36%（2656件）/);assert.match(hit[0].extra,/lift 0\.29/);assert.equal(relationNeighbors(rows,'pos','Americano').length,2);assert.ok(relationNeighbors(rows,'pos','Basic Latte').some(n=>n.other==='Americano'&&n.direction==='undirected'));assert.equal(relationNeighbors(rows,'pos','Cappuccino').length,0);assert.equal(searchRows(rows,'Basic Latte Friendly Coffee','food-beverage').length,0);assert.equal(searchRows(rows,'Americano Tesla','all').length,0)});

test('cinema observations preserve film-year identity, fixed denominator, licensing and no inferred edges',()=>{const films=rows.filter(r=>r.source==='cinema');assert.equal(films.length,115);assert.equal(sources.length,14);assert.ok(films.every(r=>r.names.length===1&&r.attribution&&r.licenseLabel==='Licence Ouverte / Open Licence'&&r.licenseUrl==='https://www.etalab.gouv.fr/wp-content/uploads/2014/05/Licence_Ouverte.pdf'&&r.datasetFile));const z=searchRows(rows,'zootopie 2 2025','cinema');assert.equal(z.length,1);assert.equal(z[0].value,'6549396回');assert.match(z[0].base,/71268508回/);assert.match(z[0].extra,/9\.2%/);assert.equal(z[0].period,'2025');const a=searchRows(rows,"avatar la voie de l'eau 2023",'cinema');assert.equal(a.length,1);assert.equal(a[0].value,'5219000回');assert.match(a[0].base,/95578833回/);assert.match(a[0].extra,/公開日 2022-12-14/);assert.equal(searchRows(rows,"avatar la voie de l'eau 2022",'cinema').length,0);assert.equal(searchRows(rows,'Zootopie Avatar','cinema').length,0);assert.equal(searchRows(rows,'Zootopie','game').length,0);assert.equal(relationNeighbors(rows,'cinema','ZOOTOPIE 2').length,0);assert.equal(searchRows(rows,'cendres 2025','cinema').length,1);});

test('compact public index preserves every observed row, exact searches and direct relationships',()=>{
 const index=encodeObservedIndex(rows),decoded=decodeObservedIndex(JSON.parse(JSON.stringify(index)));
 assert.deepEqual(decoded,rows);assert.equal(index.groups.length,15);assert.equal(index.observationCount,614);
 for(const [q,market] of [['youtube','all'],['zootopie 2 2025','cinema'],['Americano Basic Latte','food-beverage'],['Vercel Next.js','developer'],['not-a-real-product','all']])assert.deepEqual(searchRows(decoded,q,market),searchRows(rows,q,market));
 assert.deepEqual(relationNeighbors(decoded,'pos','Americano'),relationNeighbors(rows,'pos','Americano'));
 assert.deepEqual(relationNeighbors(decoded,'cinema','ZOOTOPIE 2'),[]);
 const truncated=structuredClone(index);truncated.groups[0].rows.pop();assert.throws(()=>decodeObservedIndex(truncated),/count mismatch/);
 const duplicate=structuredClone(index);duplicate.groups[1]=duplicate.groups[0];assert.throws(()=>decodeObservedIndex(duplicate),/source group/);
 const bad=structuredClone(index);bad.groups[0].columns.push('privateBody');assert.throws(()=>decodeObservedIndex(bad),/columns/);
});

test('adult age filter keeps independent populations and original observation values',()=>{
 const twenty=searchRows(rows,'','all','20');
 assert.equal(twenty.length,13);
 assert.equal(twenty.filter(r=>r.source==='media').length,7);
 assert.equal(twenty.filter(r=>r.source==='game').length,6);
 const youtube=searchRows(rows,'YouTube','all','20');
 assert.equal(youtube.length,1);
 assert.equal(youtube[0].value,'97.2%');
 assert.match(youtube[0].base,/20代 218人/);
 const ac=searchRows(rows,'あつまれ どうぶつの森','game','20');
 assert.equal(ac.length,1);
 assert.equal(ac[0].value,'29.0%');
 assert.match(ac[0].base,/女性20代 100人/);
 assert.equal(searchRows(rows,'','all','60').length,15);
 assert.equal(searchRows(rows,'','all','70').length,7);
 assert.equal(searchRows(rows,'','game','70').length,0);
 assert.equal(searchRows(rows,'','all','15').length,0);
 assert.equal(searchRows(rows,'','developer','20').length,0);
 assert.equal(observationAgeBand({source:'retail',base:'20代 218人'}),null);
 assert.deepEqual(searchRows(rows,'','all','all'),rows);
 assert.deepEqual(searchRows(decodeObservedIndex(encodeObservedIndex(rows)),'','all','20'),twenty);
});

test('age-market matrix retains separate media and game cohorts and all 75 adult observations',()=>{
 const matrix=ageMarketMatrix(rows);
 assert.deepEqual(matrix.map(r=>[r.age,...r.cells.map(c=>c.observations.length)]),[['20',7,3,3],['30',7,3,3],['40',7,3,3],['50',7,4,3],['60',7,4,4],['70',7,0,0]]);
 const actual=matrix.flatMap(r=>r.cells.flatMap(c=>c.observations));
 assert.equal(actual.length,75);assert.equal(new Set(actual).size,75);
 const expected=rows.filter(r=>observationAgeBand(r)!==null);
 assert.equal(expected.length,75);assert.ok(expected.every(r=>actual.includes(r)));
 assert.ok(matrix.every(r=>r.cells.every(c=>c.observations.every(o=>o.source===(c.id==='media'?'media':'game')&&(c.id==='media'||o.base.startsWith((c.id==='game-men'?'男性':'女性')+r.age+'代 '))))));
 assert.ok(matrix[0].cells[0].observations.some(r=>r.names[0]==='YouTube'&&r.value==='97.2%'&&r.base==='20代 218人'));
 assert.ok(matrix[0].cells[2].observations.some(r=>r.names[0]==='あつまれ どうぶつの森'&&r.value==='29.0%'&&r.base.includes('女性20代 100人')));
 assert.deepEqual(matrix[5].cells.slice(1).map(c=>c.status),['outside-scope','outside-scope']);
 assert.ok(ageMarketMatrix(rows.filter(r=>r.source!=='game'),'20')[0].cells.slice(1).every(c=>c.status==='unknown'&&c.observations.length===0));
 assert.deepEqual(ageMarketMatrix([{source:'retail',base:'20代 218人'}],'20')[0].cells.map(c=>c.status),['unknown','unknown','unknown']);
 assert.deepEqual(ageMarketMatrix(rows,'15'),[]);
 assert.deepEqual(ageMarketMatrix(decodeObservedIndex(encodeObservedIndex(rows))),matrix);
});

test('NPS preserves the two published rank bases and does not infer co-visits or demographics',()=>{
 const nps=rows.filter(r=>r.source==='nps');assert.equal(nps.length,19);assert.equal(rows.filter(r=>r.source!=='nps').length,595);
 assert.equal(nps.reduce((n,r)=>n+Number.parseInt(r.value,10),0),131134664);
 const hit=searchRows(rows,'Great Smoky Mountains','outdoor-visits');assert.equal(hit.length,1);assert.equal(hit[0].value,'11527939回');assert.match(hit[0].base,/323014305回/);assert.match(hit[0].extra,/全管理単位順位 3／National Park指定順位 1/);
 const z=searchRows(rows,'Yellowstone','outdoor-visits');assert.equal(z[0].value,'4762988回');assert.match(z[0].extra,/全管理単位順位 未掲載／National Park指定順位 3/);
 assert.ok(nps.every(r=>r.attribution.includes('No claim to original U.S. Government works.')&&r.licenseUrl==='https://home.nps.gov/aboutus/disclaimer.htm'&&r.names.length===1&&observationAgeBand(r)===null));
 assert.deepEqual(relationNeighbors(rows,'nps','Yellowstone NP'),[]);assert.equal(searchRows(rows,'Yellowstone Zion','outdoor-visits').length,0);assert.equal(searchRows(rows,'Yellowstone','all','20').length,0);
});
test('NPS validation rejects duplicate ranks, altered totals and missing attribution',async()=>{
 const d=JSON.parse(await readFile(new URL('../public/data/us-nps-visits-2025-v0.1.json',import.meta.url),'utf8'));assert.deepEqual(validateNpsVisits(d),[]);
 for(const mutate of [x=>x.rows[1].allRank=1,x=>x.rows[0].visits++,x=>x.source.attribution='',x=>x.rows[1].name=x.rows[0].name,x=>x.rows[0].npRank=0]){const bad=structuredClone(d);mutate(bad);assert.ok(validateNpsVisits(bad).length);}
});


test('game observation bridge is exact-title only and preserves the original observation',async()=>{
 const taste=JSON.parse(await readFile(new URL('../public/data/public-taste-space-jp-v0.4.json',import.meta.url),'utf8'));
 const matches=rows.flatMap(r=>matchingGameProfiles(taste.profiles,r).map(p=>({r,p})));
 assert.equal(matches.length,8);
 assert.ok(matches.every(({r,p})=>r.source==='game'&&p.id==='island-design'&&r.names[0]==='あつまれ どうぶつの森'&&r.base&&r.sourceUrl));
 const example=matches.find(({r})=>r.base.includes('女性20代 100人'));
 assert.equal(example.r.value,'29.0%');
 assert.deepEqual(matchingGameProfiles(taste.profiles,{...example.r,names:['ゼルダの伝説 ブレス オブ ザ ワイルド']}),[]);
 assert.deepEqual(matchingGameProfiles(taste.profiles,{...example.r,source:'navigation'}),[]);
 assert.deepEqual(matchingGameProfiles(taste.profiles,{...example.r,names:['あつまれ どうぶつの森','別作品']}),[]);
 assert.deepEqual(matchingGameProfiles(taste.profiles,{...example.r,names:['どうぶつの森']}),[]);
 assert.equal(matchingGameProfiles(taste.profiles,{...example.r,names:['あつまれ　どうぶつの森']})[0].id,'island-design');
});

test('hobby SNS source preserves all 12 conditional rates and 3 overall rates, with no inferred reverse percentage',async()=>{
 const d=JSON.parse(await readFile(new URL('../public/data/jp-hobby-sns-2026-v0.1.json',import.meta.url),'utf8'));assert.deepEqual(validateHobbySns(d),[]);
 const local=rows.filter(r=>r.source==='hobby-sns');assert.equal(local.length,15);assert.equal(local.filter(r=>r.names.length===2).length,12);
 const hits=relationNeighbors(rows,'hobby-sns','音楽・コンサート・ライブ鑑賞');assert.equal(hits.length,3);
 assert.deepEqual(hits.map(r=>[r.other,r.direction,r.observation.value]),[['X','outgoing','83.0%'],['Instagram','outgoing','82.6%'],['TikTok','outgoing','53.5%']]);
 const back=relationNeighbors(rows,'hobby-sns','Instagram');assert.equal(back.length,3);assert.ok(back.every(r=>r.direction==='incoming'&&r.observation.base.includes('人数不明')));
 assert.ok(back.some(r=>r.other==='音楽・コンサート・ライブ鑑賞'&&r.observation.value==='82.6%'));
 assert.equal(searchRows(rows,'料理 TikTok','hobby-media').length,0);
 assert.equal(searchRows(rows,'','hobby-media','20').length,0);
 for(const mutate of [x=>x.groups[0].rates.Facebook=0,x=>x.survey.groupN=7946,x=>x.source.attribution='',x=>x.groups[0].rates.X=101]){const bad=structuredClone(d);mutate(bad);assert.ok(validateHobbySns(bad).length)}
});
