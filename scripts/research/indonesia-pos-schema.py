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
pinned={'Products.csv':'09e3d91530797fb0c2c5a214f5660a6e2235521b1cf332382343c75e7708d047','Transactions.csv':'36f2412969f8241e72b5f3eb395e5af13a7ba042de1e6ecdbe32bee23723ef90'}
tables={}
for f in files:
    name=f['filename']
    fid,size=expected[name]
    assert f['id']==fid and f['size']==size,'file version changed'
    assert f['content_details']['sha256_hash'].lower()==pinned[name],'metadata hash changed'
    raw,sha=get(BASE+'/public-files/datasets/kcgf45y24m/files/'+fid+'/file_downloaded',size,'text/csv,application/octet-stream')
    assert len(raw)==size and sha==pinned[name],'file integrity mismatch'
    reader=csv.DictReader(io.StringIO(raw.decode('utf-8-sig'),newline=''))
    rows=list(reader)
    assert len(rows)==(96 if name=='Products.csv' else 53820)
    assert all(None not in row and all(v is not None for v in row.values()) for row in rows)
    tables[name]=rows
    del raw
import ast,decimal,itertools
products=tables['Products.csv']
tx=tables['Transactions.csv']
# Inspect only structural patterns, never receipt IDs, outlet names, dates/times or raw Items values.
def parse(s):
    for kind,fn in [('json',json.loads),('literal',ast.literal_eval)]:
        try:
            v=fn(s)
            if isinstance(v,(dict,list,tuple)):return kind,v
        except (ValueError,SyntaxError,TypeError,RecursionError):pass
    return 'text',s
def signature(v,depth=0):
    if depth>=3:return type(v).__name__
    if isinstance(v,dict):return {str(k) if isinstance(k,str) and k in {'id','name','productId','productName','ProductId','ProductName','variant','Variant','quantity','qty','price','Quantity','Price','product_id','product_name','item','items','Item','ItemName','count'} else '<other-key>':signature(x,depth+1) for k,x in list(v.items())[:20]}
    if isinstance(v,(list,tuple)):return {'length':len(v),'first':signature(v[0],depth+1) if v else None}
    return type(v).__name__
norm=lambda s:' '.join(s.casefold().strip().split())
ids={norm(r['ProductId']) for r in products}
names={norm(r['ProductName']) for r in products}
namevar={norm(r['ProductName']+' '+r['Variant']) for r in products}
formats=collections.Counter()
signatures=collections.Counter()
delims=collections.Counter()
total_items=collections.Counter()
positive=collections.Counter()
exact=collections.Counter()
candidates=collections.Counter()
def strings(v):
    if isinstance(v,str):yield v
    elif isinstance(v,dict):
        for k,x in v.items():
            if isinstance(k,str):yield k
            yield from strings(x)
    elif isinstance(v,(list,tuple)):
        for x in v:yield from strings(x)
def amount(v):
    try:return decimal.Decimal(v.strip())
    except decimal.InvalidOperation:return None
for r in tx:
    s=r['Items'];kind,val=parse(s)
    formats[kind]+=1
    signatures[json.dumps(signature(val),sort_keys=True)]+=1
    for delim in [',',';', '|','\n',' + ',' / ', ' x ', 'X','(',')','[',']',':','{','}']:
        if delim in s:delims[repr(delim)]+=1
    ti=amount(r['TotalItem'])
    total_items[str(ti) if ti in (0,1,2,3,4,5,6,7,8,9,10) else 'other']+=1
    a,b,t=(amount(r[k]) for k in ['NetSales','Tax','TotalAmount'])
    if all(x is not None and x.is_finite() for x in (a,b,t)):
        positive['parseable']+=1
        if a>0 and t>0:positive['positive_net_and_total']+=1
        if a+b==t:positive['net_plus_tax_equals_total']+=1
    for key,known in [('id',ids),('name',names),('name_variant_space',namevar)]:
        if norm(s) in known:exact[key]+=1
        if kind!='text' and any(norm(x) in known for x in strings(val)):exact['structured_'+key]+=1
        for delim in [',',';', '|','\n',' + ',' / ']:
            parts=[norm(x) for x in s.split(delim)]
            if len(parts)>1 and all(x in known for x in parts):candidates[key+' split '+repr(delim)]+=1
print('POS_ITEM_DIAGNOSTIC='+json.dumps({'source':'10.17632/kcgf45y24m.2','hashes':pinned,'receipts':len(tx),'uniqueReceipts':len({r['ReceiptNumber'] for r in tx}),'formats':dict(formats),'structuralSignatures':signatures.most_common(10),'delimiterPresence':dict(delims),'totalItemCounts':dict(total_items),'numericChecks':dict(positive),'exactMatches':dict(exact),'candidateSplitMatches':dict(candidates),'distinctProductNames':len(names)},ensure_ascii=False,separators=(',',':')))
