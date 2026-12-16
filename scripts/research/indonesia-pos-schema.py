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
import decimal,itertools
products=tables['Products.csv']
tx=tables['Transactions.csv']
norm=lambda s:' '.join(s.casefold().strip().split())
# Map exact text labels to canonical product names; no fuzzy match or inference of variant.
alias=collections.defaultdict(set)
canonical=collections.defaultdict(set)
for r in products:
    name=r['ProductName'].strip()
    var=r['Variant'].strip()
    key=norm(name)
    canonical[key].add(name)
    alias[key].add(key)
    if var:
        alias[norm(name+' ('+var+')')].add(key)
        alias[norm(name+'('+var+')')].add(key)
assert all(len(v)==1 for v in canonical.values()),'ambiguous normalized canonical names'
labels={k:next(iter(v)) for k,v in canonical.items()}
def resolve(s):
    found=alias.get(norm(s),set())
    return next(iter(found)) if len(found)==1 else None
def parse(s,n):
    if n==1:
        k=resolve(s)
        return [k] if k is not None else None
    if n!=2:return None
    # Test each comma as a potential boundary; accept only unique exact interpretation.
    found=set()
    for i,c in enumerate(s):
        if c!=',':continue
        a,b=resolve(s[:i]),resolve(s[i+1:])
        if a is not None and b is not None:found.add(tuple(sorted([a,b])))
    return list(next(iter(found))) if len(found)==1 else None
assert len({r['ReceiptNumber'] for r in tx})==len(tx),'receipt identifiers not unique'
stats=collections.Counter()
marginals=collections.Counter()
pairs=collections.Counter()
by_n=collections.Counter()
for r in tx:
    a,b,t=(decimal.Decimal(r[k].strip()) for k in ['NetSales','Tax','TotalAmount'])
    assert all(x.is_finite() for x in [a,b,t]) and a+b==t,'amount integrity'
    n=int(r['TotalItem'])
    assert n in (1,2)
    stats['all']+=1
    if not (a>0 and t>0):
        stats['excluded_nonpositive']+=1
        continue
    stats['positive']+=1
    items=parse(r['Items'],n)
    if items is None:
        stats['excluded_unmatched_or_ambiguous']+=1
        by_n['unmatched_'+str(n)]+=1
        continue
    assert len(items)==n
    stats['eligible']+=1
    by_n['eligible_'+str(n)]+=1
    distinct=set(items)
    marginals.update(distinct)
    if n==2 and len(distinct)==1:stats['same_name_twice']+=1
    for p in itertools.combinations(sorted(distinct),2):pairs[p]+=1
assert stats['all']==stats['excluded_nonpositive']+stats['excluded_unmatched_or_ambiguous']+stats['eligible']
assert sum(pairs.values())+stats['same_name_twice']==by_n['eligible_2']
assert sum(marginals.values())==by_n['eligible_1']+2*by_n['eligible_2']-stats['same_name_twice']
assert all(v<=min(marginals[a],marginals[b]) for (a,b),v in pairs.items())
# Only master product labels and aggregates at a minimum frequency of 30 receipts.
N=stats['eligible'];threshold=30
top_m=[{'name':labels[k],'receipts':v} for k,v in sorted(marginals.items(),key=lambda x:(-x[1],x[0])) if v>=threshold]
top_p=[{'a':labels[a],'b':labels[b],'joint':v,'aReceipts':marginals[a],'bReceipts':marginals[b]} for (a,b),v in sorted(pairs.items(),key=lambda x:(-x[1],x[0])) if v>=threshold]
print('POS_BASKET_AGGREGATE='+json.dumps({'source':'10.17632/kcgf45y24m.2','hashes':pinned,'metadataSHA256':meta_sha,'stats':dict(stats),'byItemCount':dict(by_n),'minimumReceipts':threshold,'masterNames':len(labels),'observedNames':len(marginals),'observedPairs':len(pairs),'allDistinctPairReceipts':sum(pairs.values()),'marginals':top_m,'pairs':top_p,'excludedMarginals':len(marginals)-len(top_m),'excludedPairs':len(pairs)-len(top_p)},ensure_ascii=False,separators=(',',':')))
