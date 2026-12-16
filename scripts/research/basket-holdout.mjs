import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {csvRows} from './basket-cooccurrence.mjs';
const inc=(m,k)=>m.set(k,(m.get(k)??0)+1);
const order=(a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]);
const key=(a,b)=>a<b?a+'|'+b:b+'|'+a;
// Exporter must preserve source dates as ISO YYYY-MM-DD or YYYY-MM-DD HH:MM:SS.
function date(value){const m=/^(\d{4})-(\d{2})-(\d{2})(?:[ T]\d{2}:\d{2}(?::\d{2})?)?$/.exec(value.trim());if(!m)throw Error('InvoiceDate must be ISO');const s=m.slice(1,4).join('-');if(new Date(s+'T00:00:00Z').toISOString().slice(0,10)!==s)throw Error('invalid date');return s}
export function evaluateHoldout(csv,{cutoff='2011-10-01',k=5,minJoint=5}={}){
 cutoff=date(cutoff);if(!Number.isInteger(k)||k<1||k>20||!Number.isInteger(minJoint)||minJoint<1)throw Error('invalid options');
 const iter=csvRows(csv.replace(/^\uFEFF/,''));const header=iter.next().value??[],cols=['InvoiceNo','StockCode','Description','Quantity','UnitPrice','Country','InvoiceDate'];const idx=Object.fromEntries(cols.map(x=>[x,header.indexOf(x)]));if(cols.some(x=>idx[x]<0)||new Set(header).size!==header.length)throw Error('missing columns');
 const bags=new Map();let inputRows=0,filteredRows=0;
 for(const row of iter){inputRows++;if(row.length!==header.length)throw Error('field count');const inv=row[idx.InvoiceNo].trim(),sku=row[idx.StockCode].trim(),q=Number(row[idx.Quantity]),p=Number(row[idx.UnitPrice]);if(!/^\d{6}$/.test(inv)||!/^\d{5}[A-Z]*$/.test(sku)||!row[idx.Description].trim()||!Number.isFinite(q)||q<=0||!Number.isFinite(p)||p<=0||row[idx.Country]!=='United Kingdom'){filteredRows++;continue}
 const day=date(row[idx.InvoiceDate]);if(!bags.has(inv))bags.set(inv,{day,items:new Set()});const bag=bags.get(inv);if(bag.day!==day)throw Error('inconsistent invoice date');bag.items.add(sku);}
 const train=new Map(),pairs=new Map(),test=[];let trainOrders=0;
 for(const {day,items} of bags.values()){if(day>=cutoff){test.push(items);continue}trainOrders++;const a=[...items].sort();for(const s of a)inc(train,s);for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)inc(pairs,key(a[i],a[j]));}
 if(!trainOrders||!test.length)throw Error('empty temporal partition');
 const popular=[...train].sort(order).map(x=>x[0]),neighbors=new Map();
 for(const [p,n] of pairs){if(n<minJoint)continue;const [a,b]=p.split('|');for(const [s,t] of [[a,b],[b,a]]){if(!neighbors.has(s))neighbors.set(s,[]);neighbors.get(s).push([t,n]);}}
 for(const ns of neighbors.values())ns.sort(order);
 // One lexicographically selected known anchor per eligible order. All other
 // train-known items are targets; unknown items are counted, not recommended.
 const metrics={popularity:{hits:0,recalled:0,precisionSum:0,recallSum:0},coPurchase:{hits:0,recalled:0,precisionSum:0,recallSum:0}};let eligible=0,noKnownAnchor=0,noKnownTarget=0,unknownItems=0,totalTargets=0,fallbackOrders=0;
 for(const bag of test){const known=[...bag].filter(s=>train.has(s)).sort();unknownItems+=bag.size-known.length;if(!known.length){noKnownAnchor++;continue}if(known.length<2){noKnownTarget++;continue}eligible++;const [anchor,...rest]=known,targets=new Set(rest);totalTargets+=targets.size;
 const baseline=popular.filter(s=>s!==anchor).slice(0,k),related=(neighbors.get(anchor)??[]).map(x=>x[0]);const chosen=related.slice(0,k);if(chosen.length<k)fallbackOrders++;for(const s of baseline){if(chosen.length>=k)break;if(!chosen.includes(s))chosen.push(s)}
 for(const [name,list] of [['popularity',baseline],['coPurchase',chosen]]){const n=list.filter(s=>targets.has(s)).length,m=metrics[name];m.hits+=Number(n>0);m.recalled+=n;m.precisionSum+=n/list.length;m.recallSum+=n/targets.size;}
 }
 if(!eligible)throw Error('no eligible evaluation orders');
 const results=Object.fromEntries(Object.entries(metrics).map(([name,m])=>[name,{hitRate:m.hits/eligible,macroPrecision:m.precisionSum/eligible,macroRecall:m.recallSum/eligible,microRecall:m.recalled/totalTargets,hitOrders:m.hits,recalledItems:m.recalled}]));
 return {schemaVersion:1,status:'internal_research_only',source:'UCI Online Retail / CC BY 4.0 / https://doi.org/10.24432/C5BW33',cutoff,k,minJoint,coverage:{inputRows,filteredRows,trainOrders,testOrders:test.length,trainSkus:train.size,eligible,noKnownAnchor,noKnownTarget,unknownItems,totalTargets,fallbackOrders},results,limitations:['Historical single retailer; wholesale and same-series effects, not consumers or conversion.','One deterministic SKU anchor, not a real first-click sequence.','Train-known targets only; unknown targets separately counted.','Complete export and ISO date conversion must be independently verified.','No customer or invoice IDs in output.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('usage: node basket-holdout.mjs complete-iso.csv report.json');await writeFile(output,JSON.stringify(evaluateHoldout(await readFile(input,'utf8')),null,2)+'\n',{flag:'wx'});}
