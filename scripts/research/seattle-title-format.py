import json, urllib.request, urllib.parse, hashlib
BASE='https://data.seattle.gov'
def get(path, params=None, maxbytes=2000000):
    url=BASE+path+('?' + urllib.parse.urlencode(params) if params else '')
    req=urllib.request.Request(url,headers={'User-Agent':'Market Atlas aggregate research','Accept':'application/json'})
    with urllib.request.urlopen(req,timeout=35) as r:
        raw=r.read(maxbytes+1)
    assert len(raw)<=maxbytes,'response exceeds size bound'
    return json.loads(raw),hashlib.sha256(raw).hexdigest()
metadata,meta_sha=get('/api/views/tmmm-ytt6')
license=metadata.get('license') or {}
assert isinstance(license,dict) and 'public domain' in str(license.get('name','')).lower(),'official dataset license not verified'
print('SEATTLE_SCHEMA='+json.dumps({'license':license.get('name'),'metadataSHA256':meta_sha,'columns':[{'field':c.get('fieldName'),'name':c.get('name'),'type':c.get('dataTypeName'),'description':str(c.get('description') or '')[:400]} for c in metadata.get('columns',[])]},ensure_ascii=False,separators=(',',':')))
