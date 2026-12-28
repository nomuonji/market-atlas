// Public evidence and editorial hypotheses. Exact scene selection only.
export function validateRomanceAudience(d) {
  const errors = [];
  if (d?.schemaVersion !== 1 || d?.id !== 'jp-romance-audience' ||
      d?.marketId !== 'jp-romance' || !/^\d+\.\d+\.\d+$/.test(d?.release ?? '')) return ['invalid romance audience schema'];
  for (const k of ['sources','observations','offers','decisions']) {
    if (!Array.isArray(d[k]) || !d[k].length) return ['missing ' + k];
  }
  const ids = xs => new Set(xs.map(x => x.id));
  for (const k of ['sources','observations','offers','decisions']) {
    if (ids(d[k]).size !== d[k].length || d[k].some(x => !x.id)) errors.push('duplicate or missing id: ' + k);
  }
  const sources = new Map(d.sources.map(x => [x.id,x]));
  const observations = ids(d.observations);
  for (const s of d.sources) {
    let url;
    try { url = new URL(s.url); } catch {}
    if (url?.protocol !== 'https:' || url.username || url.password ||
        !['survey','panel_study','publisher_report','price_page'].includes(s.kind) ||
        !s.publisher || !s.period || !s.population || !s.method || !s.limits ||
        (s.sampleN !== null && (!Number.isInteger(s.sampleN) || s.sampleN < 1))) errors.push('source: ' + s.id);
  }
  for (const o of d.observations) {
    const source = sources.get(o.sourceId);
    if (!source || source.kind === 'price_page' ||
        o.kind !== (source.kind === 'publisher_report' ? 'REPORTED' : 'OBSERVED') ||
        !o.locator || !o.label || !o.denominator || !o.limits ||
        (o.n !== null && (!Number.isInteger(o.n) || o.n < 1 || (source.sampleN && o.n > source.sampleN))) ||
        (o.value !== null && (!Number.isFinite(o.value) || o.value < 0 || !o.unit)) ||
        (['%', '%前後'].includes(o.unit) && o.value > 100)) errors.push('observation: ' + o.id);
  }
  for (const o of d.offers) {
    if (sources.get(o.sourceId)?.kind !== 'price_page' || !o.name || !o.terms || !o.payer || !o.limit) errors.push('offer: ' + o.id);
  }
  for (const x of d.decisions) {
    if (x.status !== 'HYPOTHESIS' || !['observe','converse','compare'].includes(x.intent) ||
        !['trigger','question','counter','content','next','limit','evidenceRole','baseline','rejectWhen'].every(k => typeof x[k] === 'string' && x[k].trim()) ||
        !Array.isArray(x.evidenceIds) || x.evidenceIds.some(id => !observations.has(id))) errors.push('decision: ' + x.id);
  }
  if (!d.measurement?.controls || !d.measurement?.conversion || !d.measurement?.profit) errors.push('measurement');
  return errors;
}
export function selectRomanceDecision(data, sceneId, intent) {
  if (validateRomanceAudience(data).length) throw Error('invalid romance audience');
  const scene = data.decisions.find(x => x.id === sceneId);
  return scene && scene.intent === intent ? scene : null;
}
