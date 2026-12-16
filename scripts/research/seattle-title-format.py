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
fields={c.get('fieldName') for c in metadata.get('columns',[])}
assert {'checkoutyear','checkoutmonth','materialtype','usageclass','title','creator','checkouts'}<=fields,'schema mismatch'
# Preselected title/author substrings; retain exact returned labels, no fuzzy identity merge.
titles=[('Pride and Prejudice','Austen'),('The Great Gatsby','Fitzgerald'),('1984','Orwell'),('The Hobbit','Tolkien'),('The Lord of the Rings','Tolkien'),('The Hunger Games','Collins'),('Dune','Herbert'),('The Handmaid','Atwood'),('The Midnight Library','Haig'),('The Seven Husbands of Evelyn Hugo','Reid'),('Tomorrow, and Tomorrow, and Tomorrow','Zevin'),('The House in the Cerulean Sea','Klune'),('The Women','Hannah'),('The Vegetarian','Han'),('Norwegian Wood','Murakami'),('Convenience Store Woman','Murata')]
def lit(s):return "'"+s.lower().replace("'","''")+"'"
where="checkoutyear=2025 AND ("+" OR ".join("(lower(title) like "+lit(t+'%')+" AND lower(creator) like "+lit('%'+a+'%')+")" for t,a in titles)+")"
params={'$select':'title,creator,usageclass,materialtype,sum(checkouts) as n','$where':where,'$group':'title,creator,usageclass,materialtype','$order':'n DESC,title,creator,usageclass,materialtype','$limit':'1000'}
rows,sha=get('/resource/tmmm-ytt6.json',params)
assert isinstance(rows,list) and 0<len(rows)<1000,'empty or truncated'
for row in rows:
    assert set(row)=={'title','creator','usageclass','materialtype','n'} and int(row['n'])>=0
# Exact labels only; no patron IDs, no unique-reader inference.
print('SEATTLE_FORMAT='+json.dumps({'source':'Seattle Public Library Checkouts by Title','dataset':'tmmm-ytt6','year':2025,'license':license.get('name'),'metadataSHA256':meta_sha,'responseSHA256':sha,'rows':rows,'limitations':'Title-prefix and creator-substring candidates; editions/series/abridgments require review before aggregating. Checkout events, not unique readers, purchases, or joint borrowing. Only observed formats; no zero imputation.'},ensure_ascii=False,separators=(',',':')))
