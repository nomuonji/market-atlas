import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';

// CSV input is an explicitly selected UCI Online Retail export. No customer IDs are used.
export function* csvRows(text){
 let row=[],field='',quoted=false,closed=false,started=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
  if(c==='"'){if(started||closed)throw Error('invalid CSV quotation');quoted=true;started=true;continue}
  if(c===','||c==='\r'||c==='\n'){
   row.push(field);field='';started=false;closed=false;
   if(c!==','){if(c==='\r'&&text[i+1]==='\n')i++;if(row.length>1||row[0]!=='')yield row;row=[]}continue
  }
  if(closed)throw Error('invalid characters after closing quote');
  field+=c;started=true;
 }
 if(quoted)throw Error('truncated quoted CSV field');
 if(row.length||started||closed){row.push(field);yield row}
}
export function aggregateBaskets(csv,{mode='sample',minPairCount=5,limit=100}={}){
 if(!['sample','complete-export'].includes(mode)||!Number.isSafeInteger(minPairCount)||minPairCount<5||!Number.isSafeInteger(limit)||limit<1||limit>1000)throw Error('invalid extraction options');
 const iterator=csvRows(csv.replace(/^\uFEFF/,''));const header=iterator.next().value??[];
 const columns=['InvoiceNo','StockCode','Description','Quantity','UnitPrice','Country'];const idx=Object.fromEntries(columns.map(x=>[x,header.indexOf(x)]));
 if(columns.some(x=>idx[x]<0)||new Set(header).size!==header.length)throw Error('required unique CSV columns missing');
 const bags=new Map(),labels=new Map();let rows=0,last=null,filtered=0;
 for(const row of iterator){rows++;if(row.length!==header.length)throw Error('CSV field count mismatch at record '+rows);
  const invoice=row[idx.InvoiceNo].trim(),sku=row[idx.StockCode].trim(),label=row[idx.Description].trim();
  const quantity=Number(row[idx.Quantity]),price=Number(row[idx.UnitPrice]);last=invoice;
  if(!/^\d{6}$/.test(invoice)||!/^\d{5}[A-Z]*$/.test(sku)||!label||!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(price)||price<=0||row[idx.Country]!=='United Kingdom'){filtered++;continue}
  let bag=bags.get(invoice);if(!bag){bag=new Map();bags.set(invoice,bag)}
  // Deduplicate repeat lines. Preserve first source label for this SKU within this order.
  if(!bag.has(sku))bag.set(sku,label);
 }
 // A chronological sample may end in the middle of an invoice. Discard both boundary invoices
 // unless the source exporter has independently confirmed completeness of the complete export.
 // The first invoice is captured below from the initial source row rather than map order.
 let dropped=0;if(mode==='sample'){const first=csvRows(csv.replace(/^\uFEFF/,''));
 first.next();const firstInvoice=first.next().value?.[idx.InvoiceNo]?.trim();for(const k of new Set([firstInvoice,last]))if(bags.delete(k))dropped++}
 const itemCounts=new Map(),pairCounts=new Map();
 const inc=(m,k)=>m.set(k,(m.get(k)??0)+1);
 for(const bag of bags.values()){
  const skus=[...bag.keys()].sort();for(const sku of skus){inc(itemCounts,sku);if(!labels.has(sku))labels.set(sku,new Map());inc(labels.get(sku),bag.get(sku))}
  for(let i=0;i<skus.length;i++)for(let j=i+1;j<skus.length;j++)inc(pairCounts,skus[i]+'|'+skus[j]);
 }
 const getLabel=sku=>[...labels.get(sku)].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:a[0]>b[0]?1:0))[0][0];
 const pairs=[...pairCounts].filter(([,n])=>n>=minPairCount).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:a[0]>b[0]?1:0)).slice(0,limit).map(([key,n])=>{
 const [a,b]=key.split('|'),baseA=itemCounts.get(a),baseB=itemCounts.get(b);return {a:{sku:a,label:getLabel(a),orders:baseA},b:{sku:b,label:getLabel(b),orders:baseB},jointOrders:n,conditionalAtoB:n/baseA,conditionalBtoA:n/baseB};
 });
 return {schemaVersion:1,status:'internal_research_only',source:{title:'Online Retail',author:'Daqing Chen (2015)',url:'https://doi.org/10.24432/C5BW33',license:'CC BY 4.0',period:'2010-12-01 to 2011-12-09'},mode,metric:'positive_item_invoice_cooccurrence',filters:{country:'United Kingdom',skuPattern:'five digits and optional uppercase suffix',positiveQuantityAndPrice:true,cancelledInvoicesExcluded:true,netReturnsAdjusted:false,minPairCount,limit},coverage:{inputRows:rows,filteredRows:filtered,boundaryInvoicesDropped:dropped,eligibleInvoices:bags.size,distinctSkus:itemCounts.size,reportedPairs:pairs.length},pairs,limitations:['Invoice counts, not unique buyers, tastes, market shares or net sales.','Historical single retailer, many wholesale buyers.','Missing pairs are not zero.','Completeness of an export must be verified separately.','In sample mode, first and last invoice are conservatively excluded.','No customer or invoice identifiers are included in output.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {values}=parseArgs({options:{input:{type:'string'},output:{type:'string'},mode:{type:'string',default:'sample'},'min-pair-count':{type:'string',default:'5'},limit:{type:'string',default:'100'}}});
 if(!values.input||!values.output)throw Error('Provide --input exported.csv --output private-result.json');
 const report=aggregateBaskets(await readFile(values.input,'utf8'),{mode:values.mode,minPairCount:Number(values['min-pair-count']),limit:Number(values.limit)});
 await writeFile(values.output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}
