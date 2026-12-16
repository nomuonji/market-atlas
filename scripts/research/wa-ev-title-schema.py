import urllib.request,urllib.parse,json,hashlib
HOST='https://data.wa.gov'
ID='rpr4-cgyd'
def get(url,limit=2_000_000):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Market Atlas aggregate research','Accept':'application/json'}),timeout=35) as r:
        if not r.geturl().startswith(HOST+'/'): raise ValueError('unexpected host')
        raw=r.read(limit+1)
    if len(raw)>limit: raise ValueError('response bound exceeded')
    return json.loads(raw),hashlib.sha256(raw).hexdigest()
meta,sha=get(HOST+'/api/views/'+ID+'.json')
cols={c.get('fieldName') for c in meta['columns']}
required={'transaction_type','new_or_used_vehicle','electric_vehicle_type','transaction_date','make','model'}
assert required<=cols,'schema changed'
license=meta.get('licenseId') or meta.get('metadata',{}).get('license')
# Server-side aggregate only; no VIN, IDs, personal fields or raw records.
assert license=='ODBL', 'license changed'
where="transaction_date >= '2026-01-01T00:00:00' AND transaction_date < '2026-11-01T00:00:00' AND transaction_type = 'Original Title' AND new_or_used_vehicle = 'New'"
def aggregate(fields,limit):
    q={'$select':','.join(fields)+',count(*) as n','$where':where,'$group':','.join(fields),'$order':'n DESC,'+','.join(fields),'$limit':str(limit)}
    rows,digest=get(HOST+'/resource/'+ID+'.json?'+urllib.parse.urlencode(q))
    assert isinstance(rows,list) and 0<len(rows)<limit, 'empty or truncated'
    assert all(set(r)<=set(fields+['n']) and int(r['n'])>0 for r in rows)
    keys=[tuple(r.get(k) for k in fields) for r in rows]
    assert len(set(keys))==len(keys),'duplicate group'
    return rows,digest,q
tot,ts,tq=aggregate(['electric_vehicle_type'],20)
rows,rs,rq=aggregate(['electric_vehicle_type','make','model'],3000)
expected={r['electric_vehicle_type']:int(r['n']) for r in tot}
actual={k:sum(int(r['n']) for r in rows if r.get('electric_vehicle_type')==k) for k in expected}
assert actual==expected and sum(actual.values())==sum(int(r['n']) for r in rows),'denominator mismatch'
assert expected=={'Battery Electric Vehicle (BEV)':30004,'Plug-in Hybrid Electric Vehicle (PHEV)':4650},'source revised since diagnosis'
missing=sum(int(r['n']) for r in rows if not r.get('make') or not r.get('model'))
# Output only aggregate groups with >=30 transactions, plus explicitly tracked omitted counts.
selected=[r for r in rows if r.get('make') and r.get('model') and int(r['n'])>=30]
omitted={k:expected[k]-sum(int(r['n']) for r in selected if r.get('electric_vehicle_type')==k) for k in expected}
print('WA_EV_MODELS='+json.dumps({'dataset':ID,'metadataSHA256':sha,'rowsUpdatedAt':meta.get('rowsUpdatedAt'),'licenseId':license,'totals':expected,'totalQuery':tq,'totalSHA256':ts,'modelQuery':rq,'modelSHA256':rs,'groupCount':len(rows),'missingMakeModel':missing,'omittedByType':omitted,'groups':selected},ensure_ascii=False,separators=(',',':')))
