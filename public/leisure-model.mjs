export function validateLeisure(d){
 if(!d||d.id!=='jp-leisure-participation'||d.schemaVersion!==1||d.evidence!=='official_survey_summary'||!d.source?.url||!d.source?.termsUrl||!d.scope||!d.limitations||!Array.isArray(d.activities)||!d.activities.length||!d.groups)return ['invalid leisure dataset'];
 const errors=[],ids=new Set(),finiteRate=v=>Number.isFinite(v)&&v>=0&&v<=100;
 if(!d.unknown||Object.keys(d.unknown).sort().join(',')!=='jointParticipation,purchaseDistribution,tasteClusters'||Object.values(d.unknown).some(v=>v!==null))errors.push('unknown must remain null');
 for(const a of d.activities){if(!a.id||ids.has(a.id)||!a.label||!Object.hasOwn(d.groups,a.group)||!finiteRate(a.value)||!Object.keys(a).every(k=>['id','label','group','value','previous','change','comparisonNote'].includes(k)))errors.push('invalid activity '+a.id);
 if(a.previous===null){if(a.change!==null||!a.comparisonNote)errors.push('missing comparison '+a.id)}else if(!finiteRate(a.previous)||a.change!==Math.round((a.value-a.previous)*10)/10||a.comparisonNote!==null)errors.push('invalid change '+a.id);ids.add(a.id);}
 return errors;
}
export function plotActivities(d,group='all'){return d.activities.filter(a=>(group==='all'||a.group===group)&&a.change!==null)}
