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
# Explicitly allow only aggregate selection; no vehicle IDs or other record-level columns.
q={'$select':'transaction_type,new_or_used_vehicle,electric_vehicle_type,count(*) as n','$where':"transaction_date >= '2026-01-01T00:00:00' AND transaction_date < '2026-11-01T00:00:00'",'$group':'transaction_type,new_or_used_vehicle,electric_vehicle_type','$order':'n DESC','$limit':'200'}
rows,query_sha=get(HOST+'/resource/'+ID+'.json?'+urllib.parse.urlencode(q))
assert isinstance(rows,list) and 0<len(rows)<200
assert all(set(r)<={'transaction_type','new_or_used_vehicle','electric_vehicle_type','n'} and int(r['n'])>0 for r in rows)
print('WA_EV_SCHEMA='+json.dumps({'dataset':ID,'metadataSHA256':sha,'rowsUpdatedAt':meta.get('rowsUpdatedAt'),'licenseId':license,'query':q,'responseSHA256':query_sha,'groups':rows},ensure_ascii=False,separators=(',',':')))
