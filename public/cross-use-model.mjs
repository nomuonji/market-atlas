const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const pct=x=>Number.isFinite(x)&&x>=0&&x<=100;
export function validateCrossUse(d){
 if(!exact(d,['schemaVersion','release','id','evidence','source','metric','cohorts','targets','observations','limitations','unknown'])||d.schemaVersion!==1||d.id!=='jp-pokemon-cross-use-2021'||d.evidence!=='interested_company_report'||d.metric!=='reference_title_user_conditional_app_co_use_percent'||!d.source?.url||!d.source.rights||!d.limitations||!Array.isArray(d.cohorts)||!Array.isArray(d.targets)||!Array.isArray(d.observations))return ['invalid cross-use dataset'];
 const errors=[],bases=new Set(d.cohorts.map(x=>x.id)),targets=new Set(d.targets.map(x=>x.id)),pairs=new Set();
 if(bases.size!==d.cohorts.length||targets.size!==d.targets.length||d.cohorts.some(x=>!exact(x,['id','label','n'])||!x.id||!x.label||x.n!==null)||d.targets.some(x=>!exact(x,['id','label','kind'])||!x.id||!x.label||!['game','media'].includes(x.kind)))errors.push('invalid cohort or target');
 for(const o of d.observations){const key=o.base+'|'+o.target;if(!exact(o,['base','target','rate'])||!bases.has(o.base)||!targets.has(o.target)||o.base===o.target||pairs.has(key)||!pct(o.rate))errors.push('invalid directed observation '+key);pairs.add(key)}
 if(!exact(d.unknown,['cohortSampleSize','jointPopulationShare','reverseConditionalRate','purchaseRate','tasteDistribution','observationWindow'])||Object.values(d.unknown).some(x=>x!==null))errors.push('unknown must stay null');
 return errors;
}
export function crossUseRate(d,base,target){return d.observations.find(x=>x.base===base&&x.target===target)?.rate??null}
export function crossUseRows(d,base,kind){return d.targets.filter(t=>t.kind===kind).map(t=>({...t,rate:crossUseRate(d,base,t.id)})).filter(t=>t.id!==base).sort((a,b)=>(b.rate??-1)-(a.rate??-1))}
