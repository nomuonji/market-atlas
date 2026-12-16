import urllib.request,json,hashlib,urllib.parse
BASE='https://data.mendeley.com'
URL=BASE+'/public-api/datasets/kcgf45y24m/files?version=2'
def get(url,limit=2_000_000):
    req=urllib.request.Request(url,headers={'User-Agent':'Market Atlas aggregate research','Accept':'application/json'})
    with urllib.request.urlopen(req,timeout=30) as r:
        if urllib.parse.urlparse(r.geturl()).hostname!='data.mendeley.com': raise ValueError('unexpected metadata host')
        raw=r.read(limit+1)
    if len(raw)>limit: raise ValueError('response limit')
    return json.loads(raw),hashlib.sha256(raw).hexdigest()
files,sha=get(URL)
# Metadata only: do not fetch transaction rows, identifiers, or customer data.
if isinstance(files,dict): files=files.get('files',files.get('data',[]))
assert isinstance(files,list) and 0<len(files)<=30,'unexpected files schema'
out=[]
for f in files:
    content=f.get('content_details') or {}
    u=content.get('download_url') or f.get('download_url')
    out.append({'filename':f.get('filename') or f.get('name'),'id':f.get('id'),'bytes':content.get('size') or f.get('size'),'contentType':content.get('content_type'),'downloadURL':u if isinstance(u,str) and urllib.parse.urlparse(u).hostname in {'data.mendeley.com','prod-dcd-datasets-public-files-eu-west-1.s3.eu-west-1.amazonaws.com'} and not urllib.parse.urlparse(u).query else None})
assert all(x['filename'] for x in out),'missing filenames'
print('POS_FILE_SCHEMA='+json.dumps({'source':'10.17632/kcgf45y24m.2','metadataSHA256':sha,'files':out},ensure_ascii=False,separators=(',',':')))
