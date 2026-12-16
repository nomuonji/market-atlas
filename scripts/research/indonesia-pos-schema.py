import urllib.request,json,hashlib,urllib.parse
BASE='https://data.mendeley.com'
URL=BASE+'/public-api/datasets/kcgf45y24m/files?folder_id=root&version=2'
def get(url,limit=2_000_000):
    req=urllib.request.Request(url,headers={'User-Agent':'Market Atlas aggregate research','Accept':'application/json'})
    with urllib.request.urlopen(req,timeout=30) as r:
        if urllib.parse.urlparse(r.geturl()).hostname!='data.mendeley.com': raise ValueError('unexpected metadata host')
        raw=r.read(limit+1)
    if len(raw)>limit: raise ValueError('response limit')
    return json.loads(raw),hashlib.sha256(raw).hexdigest()
files,sha=get(URL)
if isinstance(files,dict) and isinstance(files.get('error'),int): raise ValueError('metadata API error code '+str(files['error']))
# Metadata only: do not fetch transaction rows, identifiers, or customer data.
# Diagnose envelope shapes without logging values or credentials.
def shape(obj,depth=0):
    if depth>3: return type(obj).__name__
    if isinstance(obj,dict): return {k:shape(v,depth+1) for k,v in list(obj.items())[:30]}
    if isinstance(obj,list): return {'length':len(obj),'first':shape(obj[0],depth+1) if obj else None}
    return type(obj).__name__
print('POS_METADATA_SHAPE='+json.dumps(shape(files),separators=(',',':')))
def locate(obj,depth=0):
    if depth>4:return []
    if isinstance(obj,list):
        if obj and all(isinstance(x,dict) and (x.get('filename') or x.get('name')) for x in obj):return [obj]
        return []
    if isinstance(obj,dict):return [v for x in obj.values() if isinstance(x,(list,dict)) for v in locate(x,depth+1)]
    return []
candidates=locate(files)
if len(candidates)!=1:raise ValueError('no unique file-list envelope')
files=candidates[0]
assert isinstance(files,list) and 0<len(files)<=30,'unexpected files schema'
out=[]
for f in files:
    content=f.get('content_details') or {}
    u=content.get('download_url') or f.get('download_url')
    out.append({'filename':f.get('filename') or f.get('name'),'id':f.get('id'),'bytes':content.get('size') or f.get('size'),'contentType':content.get('content_type'),'downloadURL':u if isinstance(u,str) and urllib.parse.urlparse(u).hostname in {'data.mendeley.com','prod-dcd-datasets-public-files-eu-west-1.s3.eu-west-1.amazonaws.com'} and not urllib.parse.urlparse(u).query else None})
assert all(x['filename'] for x in out),'missing filenames'
print('POS_FILE_SCHEMA='+json.dumps({'source':'10.17632/kcgf45y24m.2','metadataSHA256':sha,'files':out},ensure_ascii=False,separators=(',',':')))
