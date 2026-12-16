import urllib.request,urllib.parse,json,hashlib,csv,io,collections,re
BASE='https://data.mendeley.com'
URL=BASE+'/public-api/datasets/kcgf45y24m/files?folder_id=root&version=2'
HOSTS={'data.mendeley.com','prod-dcd-datasets-public-files-eu-west-1.s3.eu-west-1.amazonaws.com'}
def get(url,limit,accept):
    if urllib.parse.urlparse(url).scheme!='https' or urllib.parse.urlparse(url).hostname not in HOSTS: raise ValueError('unexpected URL')
    req=urllib.request.Request(url,headers={'User-Agent':'Market Atlas aggregate research','Accept':accept})
    with urllib.request.urlopen(req,timeout=35) as r:
        if urllib.parse.urlparse(r.geturl()).scheme!='https' or urllib.parse.urlparse(r.geturl()).hostname not in HOSTS: raise ValueError('unexpected redirect host')
        raw=r.read(limit+1)
    if len(raw)>limit: raise ValueError('response limit')
    return raw,hashlib.sha256(raw).hexdigest()
meta,meta_sha=get(URL,2_000_000,'application/json')
files=json.loads(meta)
assert isinstance(files,list) and len(files)==2,'unexpected files list'
expected={'Products.csv':('f7bc2906-5c36-4791-b84e-04ad26f7f80d',14976),'Transactions.csv':('37d9b41e-ef66-4e3d-af99-30e14722cc5e',5412042)}
assert {f.get('filename') for f in files}==set(expected),'unexpected filenames'
result={}
for f in files:
    name=f['filename']
    fid,size=expected[name]
    assert f['id']==fid and f['size']==size,'file version changed'
    details=f['content_details']
    digest=details.get('sha256_hash')
    assert isinstance(digest,str) and re.fullmatch('[0-9a-fA-F]{64}',digest),'missing file hash'
    url=BASE+'/public-files/datasets/kcgf45y24m/files/'+fid+'/file_downloaded'
    raw,sha=get(url,size,'text/csv,application/octet-stream')
    assert len(raw)==size and sha.lower()==digest.lower(),'file integrity mismatch'
    reader=csv.reader(io.StringIO(raw.decode('utf-8-sig'),newline=''))
    headers=next(reader)
    assert 0<len(headers)<=40 and len(set(headers))==len(headers),'unexpected columns'
    assert all(re.fullmatch(r'[A-Za-z0-9_ .()/&-]{1,80}',h) for h in headers),'unexpected header format'
    missing=collections.Counter()
    distinct=[set() for _ in headers]
    rows=0
    malformed=0
    for row in reader:
        if len(row)!=len(headers):
            malformed+=1
            continue
        rows+=1
        if rows>200_000: raise ValueError('row limit exceeded')
        for i,val in enumerate(row):
            if not val.strip(): missing[i]+=1
            else: distinct[i].add(val)
    # Output only header names, counts, and source hashes; never individual field values.
    result[name]={'sha256':sha,'bytes':size,'rows':rows,'malformedRows':malformed,'columns':[{'name':h,'blank':missing[i],'distinctNonblank':len(distinct[i])} for i,h in enumerate(headers)]}
    del raw,distinct
print('POS_SCHEMA_DIAGNOSTIC='+json.dumps({'source':'10.17632/kcgf45y24m.2','metadataSHA256':meta_sha,'files':result},ensure_ascii=False,separators=(',',':')))
