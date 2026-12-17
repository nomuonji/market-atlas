const obj=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const str=x=>typeof x==='string'&&x.trim().length>0;
const url=x=>typeof x==='string'&&/^https:\/\//.test(x);
export const bands=['low','mid','high'];
export function validateTaste(d,outcomes){
 const errors=[];
 if(!obj(d,['schemaVersion','release','id','evidence','region','scope','method','limitations','distribution','axes','groups','profiles'])||d.schemaVersion!==1||d.id!=='public-taste-space-jp'||d.evidence!=='editorial_hypothesis'||![d.release,d.scope,d.method,d.limitations].every(str)||!Array.isArray(d.axes)||!Array.isArray(d.profiles)||!d.groups)return ['invalid taste data'];
 const dist=d.distribution;
 if(!obj(dist,['status','n','jointPatterns','marginals','populationShare'])||dist.status!=='UNKNOWN'||dist.n!==null||dist.populationShare!==null||!Array.isArray(dist.jointPatterns)||dist.jointPatterns.length||!Array.isArray(dist.marginals)||dist.marginals.length)errors.push('population distribution unmeasured');
 const expected=['accessibility','specialist_depth','sensory_immediacy','playfulness','intellectual_depth'];
 if(d.axes.length!==expected.length||d.axes.some((a,i)=>!obj(a,['id','label','low','mid','high'])||a.id!==expected[i]||![a.label,a.low,a.mid,a.high].every(str)))errors.push('invalid axes');
 const seen=new Set();
 for(const p of d.profiles){
 if(!obj(p,['id','label','market','status','anchor','positions','hypothesis','alternative','route','campaignId','populationShare','observedPreference'])||![p.id,p.label,p.hypothesis,p.alternative,p.route].every(str)||seen.has(p.id)||!Object.hasOwn(d.groups,p.market)||p.status!=='HYPOTHESIS'||p.populationShare!==null||p.observedPreference!==null){errors.push('invalid model '+p.id);continue}seen.add(p.id);
 const a=p.anchor;if(!obj(a,['name','publisher','url','locator','fact','kind','checkedAt','rights'])||![a.name,a.publisher,a.locator,a.fact,a.rights].every(str)||!url(a.url)||!/^\d{4}-\d{2}-\d{2}$/.test(a.checkedAt)||!['provider_description','interested_company_report'].includes(a.kind))errors.push('invalid anchor '+p.id);
 if(!obj(p.positions,expected)||expected.some(id=>!obj(p.positions[id],['band','reason'])||!(bands.includes(p.positions[id].band)||p.positions[id].band===null)||!str(p.positions[id].reason)))errors.push('invalid position '+p.id);
 if(p.campaignId!==null&&(!str(p.campaignId)||a.kind!=='interested_company_report'||(outcomes&&!outcomes.records.some(r=>r.id===p.campaignId&&r.sourceUrl===a.url))))errors.push('invalid campaign '+p.id);
 if(p.campaignId===null&&a.kind==='interested_company_report')errors.push('campaign missing '+p.id);
 }
 return errors;
}
export function selectProfiles(d,market='all',query=''){const q=query.trim().toLowerCase();return d.profiles.filter(p=>(market==='all'||p.market===market)&&(!q||[p.label,p.anchor.name,p.anchor.publisher,p.hypothesis].join(' ').toLowerCase().includes(q)))}
export function cellFor(p,x,y){const a=p.positions[x]?.band,b=p.positions[y]?.band;return bands.includes(a)&&bands.includes(b)?a+'-'+b:null}

// Independent ordinal feature comparisons. No aggregate distance, ranking or audience overlap.
export function featureFilter(rows,axis,band){if(!axis)return rows;return rows.filter(p=>{const value=p.positions[axis]?.band;return band==='unknown'?!bands.includes(value):value===band})}
export function contrastFeatures(a,b,axes){return axes.map(({id,label})=>{const left=a.positions[id]?.band??null,right=b.positions[id]?.band??null;return {id,label,left,right,status:!bands.includes(left)||!bands.includes(right)?'UNKNOWN':left===right?'SAME':'DIFFERENT'}})}

// Cross-model source topology, not a person graph or a computed preference similarity.
// Merge only exact publisher names and explicit public case IDs, never infer audience links.
export function evidenceTopology(rows,outcomes,hobby,hhkb=null){
 const nodes=[],edges=[],known=new Set();
 const add=n=>{if(!known.has(n.id)){known.add(n.id);nodes.push(n)}};
 for(const p of rows){
  const model='model:'+p.id,anchor='anchor:'+p.id,publisher='publisher:'+p.anchor.publisher;
  add({id:model,type:'model',label:p.label,profileId:p.id,market:p.market});
  add({id:anchor,type:'anchor',label:p.anchor.name,profileId:p.id,market:p.market});
  add({id:publisher,type:'publisher',label:p.anchor.publisher});
  edges.push({from:model,to:anchor,kind:'hypothesis',profileId:p.id},{from:anchor,to:publisher,kind:'source',profileId:p.id});
  const c=outcomes.records.find(r=>r.id===p.campaignId);
  if(c){const id='campaign:'+c.id;add({id,type:'report',label:c.product,reportType:'campaign'});edges.push({from:anchor,to:id,kind:'case_reference',profileId:p.id})}
  if(hhkb?.profileIds.includes(p.id)){const id='evidence:'+hhkb.id;add({id,type:'report',label:'HHKBの公表販売・利用接点',reportType:'hhkb'});edges.push({from:anchor,to:id,kind:'case_reference',profileId:p.id})}
  for(const c of hobby.cases.filter(c=>c.profileIds.includes(p.id))){const id='hobby:'+c.id;add({id,type:'report',label:c.label,reportType:'hobby'});edges.push({from:anchor,to:id,kind:'case_reference',profileId:p.id})}
 }
 return {nodes,edges};
}

const evidenceActions={operates:'運営',publishes_about:'関連情報を発信',supervises_product:'商品監修',commissions_demonstration:'紹介企画',explains_tradeoffs:'短所を含む解説',links_purchase_page_and_coupon:'購入先・クーポン',proposes_ad_reuse:'広告利用を提案'};
export function namedEvidenceIndex(taste,outcomes,hobby,hhkb){
 const rows=[];
 for(const c of outcomes.records){
  const profileIds=taste.profiles.filter(p=>p.campaignId===c.id).map(p=>p.id);
  for(const [i,a] of c.actions.entries())rows.push({id:'campaign:'+c.id+':'+i,caseId:c.id,caseLabel:c.product,profileIds,from:a.actor,to:a.target,action:evidenceActions[a.action]??a.action,status:a.status==='PROPOSED'?'proposed':'reported',sourceUrl:c.sourceUrl,locator:a.locator});
 }
 for(const c of hobby.cases)for(const [i,a] of c.edges.entries()){
  const src=hobby.sources.find(s=>s.id===a.sourceId);
  rows.push({id:'hobby:'+c.id+':'+i,caseId:c.id,caseLabel:c.label,profileIds:c.profileIds,from:c.nodes.find(n=>n.id===a.from).label,to:c.nodes.find(n=>n.id===a.to).label,action:a.action,status:a.status==='CONDITION'?'condition':'reported',sourceUrl:src.url,locator:src.locator});
 }
 for(const [i,a] of hhkb.connections.entries()){
  const src=hhkb.sources.find(s=>s.id===a.sourceId);
  rows.push({id:'hhkb:'+i,caseId:hhkb.id,caseLabel:'HHKBの公表販売・利用接点',profileIds:hhkb.profileIds,from:a.from,to:a.to,action:a.action,status:a.kind==='offering'?'offering':'reported',sourceUrl:src.url,locator:src.locator});
 }
 return rows;
}
export function searchNamedEvidence(rows,query='',status='all'){
 const norm=s=>s.normalize('NFKC').toLowerCase().trim();
 const terms=norm(query).split(/\s+/).filter(Boolean);
 return rows.filter(r=>(status==='all'||r.status===status)&&terms.every(q=>norm([r.from,r.to,r.action,r.caseLabel].join(' ')).includes(q)));
}

// Exact title identity, not a match on publisher, franchise, genre or assumed motivation.
const exactTitle=s=>s.normalize('NFKC').replace(/\s+/g,'').toLowerCase();
export function matchingGameProfiles(profiles,row){
 if(row?.source!=='game'||row.metric!=='プレイ率'||row.names?.length!==1||typeof row.names[0]!=='string'||!row.names[0].trim())return [];
 return profiles.filter(p=>typeof p.anchor?.name==='string'&&exactTitle(p.anchor.name)===exactTitle(row.names[0]));
}
// Share one request between independent public views; no private-model access.
let publicTastePromise;
export function loadPublicTaste(){
 return publicTastePromise??=(async()=>{const r=await fetch('data/public-taste-space-jp-v0.4.json');if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();if(validateTaste(d).length)throw Error('invalid public taste data');return d})();
}
export function sameTitleObservation(profile,gameplay){
 const title=gameplay.titles.find(t=>exactTitle(t.name)===exactTitle(profile.anchor.name));
 if(!title)return null;
 const cohorts=gameplay.cohorts.map(c=>({id:c.id,label:c.label,n:c.n,rate:c.reported.find(r=>r.titleId===title.id)?.rate??null}));
 return {titleId:title.id,title:title.name,cohorts,sourceUrl:gameplay.source.url,observedMotivation:null};
}

// Coverage of evidence attached to the anchor, NOT evidence that validates a consumer type.
export function evidenceCoverage(profiles,outcomes,hobby,hhkb,gameplay){
 return profiles.map(p=>{
  const campaign=outcomes.records.find(r=>r.id===p.campaignId);
  const paths=hobby.cases.filter(c=>c.profileIds.includes(p.id));
  const metrics=hhkb.profileIds.includes(p.id)?hhkb.observations.length:0;
  const title=sameTitleObservation(p,gameplay);
  return {id:p.id,label:p.label,anchor:p.anchor.name,market:p.market,anchorDocumented:Boolean(p.anchor.url),commercialReports:(campaign?1:0)+paths.length+(metrics?1:0),sameTitleRates:title?title.cohorts.filter(c=>c.rate!==null).length:0,missingTitleRates:title?title.cohorts.filter(c=>c.rate===null).length:null,measuredMotivation:null,measuredJointPreference:null,populationShare:null};
 });
}
