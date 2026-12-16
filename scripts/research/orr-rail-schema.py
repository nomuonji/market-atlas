import csv, io, json, urllib.request, hashlib
URL="https://dataportal.orr.gov.uk/media/wawd1yvk/table-1595-passenger-journeys-between-local-authorities.csv?cb=feb8b168-85e5-4bfc-a7ee-619ad1b066f9"
request=urllib.request.Request(URL,headers={'User-Agent':'Market Atlas public aggregate research','Accept':'text/csv'})
# Schema inspection only, bounded prefix. No person-level records.
with urllib.request.urlopen(request,timeout=40) as r:
    if not r.geturl().startswith('https://dataportal.orr.gov.uk/'):
        raise ValueError('unexpected host')
    sample=r.read(65536)
    content_type=r.headers.get('Content-Type')
text=sample.decode('utf-8-sig',errors='strict')
if '<html' in text[:500].lower(): raise ValueError('not CSV')
rows=list(csv.reader(io.StringIO(text)))
if len(rows)<4: raise ValueError('too few rows')
print('ORR_SCHEMA='+json.dumps({'url':URL,'contentType':content_type,'prefixSHA256':hashlib.sha256(sample).hexdigest(),'rows':rows[:8]},ensure_ascii=False))
