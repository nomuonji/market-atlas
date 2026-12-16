import {test} from 'node:test';
import assert from 'node:assert/strict';
import {aggregateBaskets,csvRows} from '../scripts/research/basket-cooccurrence.mjs';
const header='InvoiceNo,StockCode,Description,Quantity,UnitPrice,Country,CustomerID\n';
const row=(id,sku,label,qty=1,price=2,country='United Kingdom')=>[id,sku,label,qty,price,country,'PRIVATE-ID'].join(',');
const source=header+[...Array.from({length:7},(_,i)=>[row(100001+i,'12345','A'),row(100001+i,'23456','B'),row(100001+i,'12345','A')]).flat(),row(100009,'12345','A'),row(100009,'34567','C'),row(100009,'23456','B',-1),row(100009,'POST','Postage'),row('C100009','23456','B'),row(100010,'23456','B',1,0),row(100010,'12345','A',1,2,'France')].join('\n');
test('count unique positive invoice pairs, ignore duplicates, cancellations, fees, other country and non-positive lines',()=>{
 const d=aggregateBaskets(source,{mode:'complete-export'});assert.equal(d.coverage.eligibleInvoices,8);assert.equal(d.pairs.length,1);
 const p=d.pairs[0];assert.equal(p.jointOrders,7);assert.equal(p.a.orders,8);assert.equal(p.b.orders,7);assert.equal(p.conditionalAtoB,7/8);assert.equal(p.conditionalBtoA,1);assert.ok(!JSON.stringify(d).includes('PRIVATE-ID'));assert.ok(!JSON.stringify(d).includes('100001'));assert.equal(d.status,'internal_research_only');
});
test('sample boundaries and disclosure threshold remain conservative',()=>{const d=aggregateBaskets(source);assert.equal(d.coverage.boundaryInvoicesDropped,1);assert.equal(d.pairs[0].jointOrders,6);assert.throws(()=>aggregateBaskets(source,{minPairCount:1}));assert.throws(()=>aggregateBaskets(source,{mode:'unknown'}));const truncated=header+[row(100001,'12345','A'),row(100002,'12345','A'),row(100002,'23456','B')].join('\n');assert.equal(aggregateBaskets(truncated).coverage.eligibleInvoices,0);});
test('CSV parser handles quoted commas, CRLF, embedded newlines and rejects broken data',()=>{assert.deepEqual([...csvRows('a,b\r\n"x,y","z""q"\r\n"m\nn",p')],[['a','b'],['x,y','z"q'],['m\nn','p']]);assert.throws(()=>[...csvRows('a,"broken')]);assert.throws(()=>aggregateBaskets('bad,header\n1,2'));assert.throws(()=>aggregateBaskets(header+'1,2'));});
