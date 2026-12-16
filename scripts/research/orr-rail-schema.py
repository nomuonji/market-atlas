import csv, io, json, urllib.request, hashlib, re, collections
URL='https://dataportal.orr.gov.uk/media/wawd1yvk/table-1595-passenger-journeys-between-local-authorities.csv?cb=feb8b168-85e5-4bfc-a7ee-619ad1b066f9'
PERIOD='Apr 2025 to Mar 2026'
req=urllib.request.Request(URL,headers={'User-Agent':'Market Atlas public aggregate research','Accept':'text/csv'})
with urllib.request.urlopen(req,timeout=60) as r:
    assert r.geturl().startswith('https://dataportal.orr.gov.uk/'),'unexpected host'
    raw=r.read(80_000_001)
assert len(raw)<=80_000_000,'size bound exceeded'
reader=csv.DictReader(io.StringIO(raw.decode('utf-8-sig')))
fields=['time_period','local_authority_flow','journeys','local_authority_county_or_unitary_1','local_authority_county_or_unitary_code_1','local_authority_county_or_unitary_2','local_authority_county_or_unitary_code_2']
assert reader.fieldnames==fields,'schema changed'
periods=collections.Counter(); unknown=collections.Counter(); seen=set(); rows=[]; within=[]; names={}
for row in reader:
    assert None not in row and None not in row.values(),'malformed CSV'
    periods[row['time_period']]+=1
    if row['time_period']!=PERIOD: continue
    a,b=row[fields[3]],row[fields[5]]
    ac,bc=row[fields[4]],row[fields[6]]
    assert a and b and ac and bc,'missing authority'
    assert row['local_authority_flow']==a+' to or from '+b,'unexpected flow label'
    key=tuple(sorted((ac,bc)))
    assert key not in seen,'duplicate unordered pair '+str(key)
    seen.add(key)
    for code,name in [(ac,a),(bc,b)]:
        assert names.setdefault(code,name)==name,'inconsistent name'
    value=row['journeys'].strip()
    if not re.fullmatch(r'(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)',value):
        unknown[value]+=1
        continue
    n=int(value.replace(',',''))
    record={'a':a,'aCode':ac,'b':b,'bCode':bc,'journeys':n}
    (within if ac==bc else rows).append(record)
assert periods[PERIOD]>0 and rows,'requested period missing'
rows.sort(key=lambda r:(-r['journeys'],r['aCode'],r['bCode']))
anchors=['Birmingham','Manchester','Leeds','Glasgow City','City of Edinburgh','Cardiff','Bristol, City of','Liverpool']
by_anchor={}
for a in anchors:
    matching=[r for r in rows if a in (r['a'],r['b'])]
    by_anchor[a]={'observedPairs':len(matching),'top5':matching[:5]}
print('ORR_FLOW='+json.dumps({'source':URL,'period':PERIOD,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'periodRows':dict(periods),'unknown':dict(unknown),'crossAuthorityRows':len(rows),'withinAuthorityRows':len(within),'top25':rows[:25],'anchors':by_anchor,'limitations':'Undirected journey estimates, not people or ticket purchases. No direction inference, no suppressed value imputation, no complete market share from selected links. Within-authority rows excluded from top lists.'},ensure_ascii=False,separators=(',',':')))
