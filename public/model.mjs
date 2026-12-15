export function selectObservations(data,{axis='',status='',query=''}={}) {
  const q=query.trim().toLowerCase();
  return data.observations.filter(o=>(!axis||o.axis===axis)&&(!status||o.status===status)&&(!q||[o.label,o.population,o.limit,o.id].join(' ').toLowerCase().includes(q)));
}
export function getObservation(data,id){return data.observations.find(o=>o.id===id)??null;}
export function validate(data){
  const errors=[],ids=new Set(),axes=new Set(data.axes.map(a=>a.id)),sources=new Set(data.sources.map(s=>s.id));
  if(data.schemaVersion!==1||!data.release||!data.market.id)errors.push('schema/release');
  if(axes.size!==data.axes.length||sources.size!==data.sources.length)errors.push('duplicate axis/source');
  for(const s of data.sources)if(!s.url?.startsWith('https://')||!s.publisher||!s.rights||!s.limitations||!s.termsUrl)errors.push('source metadata: '+s.id);
  for(const o of data.observations){
    if(ids.has(o.id))errors.push('duplicate: '+o.id);ids.add(o.id);
    if(!axes.has(o.axis)||!o.limit||!o.population)errors.push('observation metadata: '+o.id);
    if(o.status==='UNKNOWN'){if(o.value!==null||o.n!==null||o.sourceId!==null||o.period!==null)errors.push('invented unknown: '+o.id);}
    else if(o.status==='OBSERVED'){
      if(!sources.has(o.sourceId)||!o.period||!o.locator||!Number.isFinite(o.value))errors.push('invalid observed: '+o.id);
      if(o.unit==='%'&&(o.value<0||o.value>100||('previousValue' in o&&(!Number.isFinite(o.previousValue)||o.previousValue<0||o.previousValue>100))))errors.push('invalid percent: '+o.id);
    }else errors.push('invalid status: '+o.id);
    if(o.n!==null&&(!Number.isInteger(o.n)||o.n<1))errors.push('invalid denominator: '+o.id);
  }
  for(const a of data.applications){if(ids.has(a.id))errors.push('duplicate: '+a.id);ids.add(a.id);
    if(a.status!=='HYPOTHESIS'||!a.route||!a.payer||!a.limits||!a.metrics?.length||!Array.isArray(a.evidenceIds)||a.evidenceIds.some(id=>!data.observations.some(o=>o.id===id&&o.status==='OBSERVED')))errors.push('invalid application: '+a.id);
  }
  return errors;
}