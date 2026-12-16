export function validateBrief(d){
 const errors=[]; const unique=(xs)=>new Set(xs.map(x=>x.id)).size===xs.length;
 if(d.schemaVersion!==1||!d.release||d.evidenceKind!=='manufacturer_specification'||!/^\d{4}-\d{2}-\d{2}$/.test(d.checkedAt)||!d.scope||!d.limit)errors.push('invalid metadata');
 const keys=(o,allowed)=>Object.keys(o).every(k=>allowed.includes(k));
 if(!keys(d,['schemaVersion','release','id','region','checkedAt','evidenceKind','scope','sources','entities','decisions','unknown','limit']))errors.push('unexpected top-level data');
 if(!unique(d.sources)||!unique(d.entities)||!unique(d.decisions))errors.push('duplicate IDs');
 const sources=new Set(d.sources.map(s=>s.id)),entities=new Set(d.entities.map(e=>e.id));
 for(const s of d.sources)if(!keys(s,['id','publisher','url','locator','reuse','limit'])||!s.url?.startsWith('https://shop.hariocorp.co.jp/products/')||!s.publisher||!s.locator||!s.reuse||!s.limit)errors.push('invalid source '+s.id);
 for(const e of d.entities)if(!keys(e,['id','name','type','sourceId','method','capacity','material','filterSize','filterSourceId'])||!sources.has(e.sourceId)||e.type!=='product'||!e.name||!e.method||!e.capacity?.unit||!['number','string'].includes(typeof e.capacity.value)||!e.filterSize||!sources.has(e.filterSourceId)||!keys(e.capacity,['value','unit']))errors.push('invalid entity '+e.id);
 for(const x of d.decisions)if(!keys(x,['id','label','optionIds','next','status'])||x.status!=='HYPOTHESIS'||!x.label||!x.next||!Array.isArray(x.optionIds)||x.optionIds.some(id=>!entities.has(id)))errors.push('invalid decision '+x.id);
 const required=['purchaseRate','preferenceDistribution','sourceToPurchaseConversion','independentTasteRanking'];
 if(!keys(d.unknown,required)||required.some(k=>d.unknown[k]!==null))errors.push('unknown must be null');
 return errors;
}
