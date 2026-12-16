const keys=(o,allowed)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>allowed.includes(k));
const fields=['id','creator','product','organization','campaignType','start','end','metric','comparison','value','unit','sourceUrl','sourceLocator','sourceKind','limit','conversionRate','incrementalSales','actions','viewBenchmark'];
const definitions={shipment_units:{unit:'本',kind:'interested_company_announcement',type:'creator_supervised_product',url:'https://p2cstudio.com/news/1167/'},reported_sales_units:{unit:'個',kind:'interested_company_interview',type:'sponsored_demonstration',url:'https://kamuitracker.com/casestudy/nttplala-kyocera'}};
const actionStatuses={operates:'COMPANY_REPORTED',publishes_about:'COMPANY_REPORTED',supervises_product:'COMPANY_REPORTED',commissions_demonstration:'COMPANY_REPORTED',explains_tradeoffs:'COMPANY_REPORTED',links_purchase_page_and_coupon:'COMPANY_REPORTED',proposes_ad_reuse:'PROPOSED'};
const nonempty=s=>typeof s==='string'&&s.trim().length>0;
function validActions(r){
 if(!Array.isArray(r.actions)||!r.actions.length||r.actions.length>10)return false;
 const seen=new Set();
 for(const a of r.actions){
  if(!keys(a,['actor','action','target','status','locator'])||!nonempty(a.actor)||!nonempty(a.target)||!nonempty(a.locator)||!Object.hasOwn(actionStatuses,a.action)||a.status!==actionStatuses[a.action])return false;
  const k=JSON.stringify([a.actor,a.action,a.target]);if(seen.has(k))return false;seen.add(k);
 }
 return true;
}
function validBenchmark(r){
 if(r.viewBenchmark===null)return r.metric==='shipment_units';
 const b=r.viewBenchmark;
 return r.metric==='reported_sales_units'&&keys(b,['value','unit','daysAfterPosting','denominator','sourceLocator','limit'])&&Number.isFinite(b.value)&&b.value>0&&b.unit==='ratio'&&Number.isInteger(b.daysAfterPosting)&&b.daysAfterPosting>0&&b.denominator==='tool_estimated_views_at_posting'&&nonempty(b.sourceLocator)&&nonempty(b.limit);
}
export function validateOutcomes(d){
 const errors=[];
 if(!keys(d,['schemaVersion','release','id','region','checkedAt','scope','records','reuse','decision'])||d.schemaVersion!==1||d.release!=='0.2.0'||d.id!=='creator-commercial-outcomes-jp'||!Array.isArray(d.records)||!d.records.length||!d.scope||!d.decision||!keys(d.reuse,['basis','guidanceUrl','limit'])||d.reuse.basis!=='fact_only_independent_structure'||!d.reuse.limit||!d.reuse.guidanceUrl)return ['invalid dataset'];
 const ids=new Set();
 for(const r of d.records){
  const m=definitions[r.metric];
  if(!keys(r,fields)||!r.id||ids.has(r.id)||!r.creator||!r.product||!r.organization||!m||r.unit!==m.unit||r.sourceKind!==m.kind||r.campaignType!==m.type||r.sourceUrl!==m.url||r.comparison!=='greater_than'||!Number.isInteger(r.value)||r.value<=0||!r.sourceLocator||!r.limit||r.conversionRate!==null||r.incrementalSales!==null||!validActions(r)||!validBenchmark(r)||(r.start!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(r.start))||(r.end!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(r.end)))errors.push('invalid reported outcome '+r.id);
  ids.add(r.id);
 }
 return errors;
}
