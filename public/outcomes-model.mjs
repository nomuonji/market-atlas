const keys=(o,allowed)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>allowed.includes(k));
const fields=['id','creator','product','organization','campaignType','start','end','metric','comparison','value','unit','sourceUrl','sourceLocator','sourceKind','limit','conversionRate','incrementalSales'];
const definitions={shipment_units:{unit:'本',kind:'interested_company_announcement',type:'creator_supervised_product',url:'https://p2cstudio.com/news/1167/'},reported_sales_units:{unit:'個',kind:'interested_company_interview',type:'sponsored_demonstration',url:'https://kamuitracker.com/casestudy/nttplala-kyocera'}};
export function validateOutcomes(d){
 const errors=[];
 if(!keys(d,['schemaVersion','release','id','region','checkedAt','scope','records','reuse','decision'])||d.schemaVersion!==1||d.id!=='creator-commercial-outcomes-jp'||!Array.isArray(d.records)||!d.records.length||!d.scope||!d.decision||!keys(d.reuse,['basis','guidanceUrl','limit'])||d.reuse.basis!=='fact_only_independent_structure'||!d.reuse.limit||!d.reuse.guidanceUrl)return ['invalid dataset'];
 const ids=new Set();
 for(const r of d.records){
  const m=definitions[r.metric];
  if(!keys(r,fields)||!r.id||ids.has(r.id)||!r.creator||!r.product||!r.organization||!m||r.unit!==m.unit||r.sourceKind!==m.kind||r.campaignType!==m.type||r.sourceUrl!==m.url||r.comparison!=='greater_than'||!Number.isInteger(r.value)||r.value<=0||!r.sourceLocator||!r.limit||r.conversionRate!==null||r.incrementalSales!==null||(r.start!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(r.start))||(r.end!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(r.end)))errors.push('invalid reported outcome '+r.id);
  ids.add(r.id);
 }
 return errors;
}
