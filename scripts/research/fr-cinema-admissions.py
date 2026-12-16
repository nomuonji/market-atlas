import urllib.request,urllib.parse,json,hashlib,zipfile,io,xml.etree.ElementTree as ET
BASE='https://www.data.gouv.fr'
slug='films-ayant-realise-plus-dun-million-dentrees'
rid='8e92a471-00a9-445c-ad41-56fe484605b0'
def get(url,limit):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Market Atlas public aggregate research'}),timeout=30) as r:
        h=urllib.parse.urlparse(r.geturl())
        if h.scheme!='https' or not (h.hostname=='data.gouv.fr' or h.hostname.endswith('.data.gouv.fr') or h.hostname=='cnc.fr' or h.hostname.endswith('.cnc.fr')):raise ValueError('unexpected final host '+str(h.hostname))
        raw=r.read(limit+1)
    if len(raw)>limit:raise ValueError('response bound exceeded')
    return raw,hashlib.sha256(raw).hexdigest()
m,ms=get(BASE+'/api/1/datasets/'+slug+'/',2_000_000)
meta=json.loads(m)
license=meta.get('license')
print('CNC_LICENSE_ID='+json.dumps(license,ensure_ascii=False))
# Dataset's official page links to the original Licence Ouverte, not an assumed v2.
registry_raw,registry_sha=get(BASE+'/api/1/datasets/licenses/',2_000_000)
registry=json.loads(registry_raw)
if isinstance(registry,dict):registry=registry.get('data',[])
assert isinstance(registry,list),'licence registry shape'
matches=[x for x in registry if isinstance(x,dict) and x.get('id')==license]
assert len(matches)==1,'licence not in official registry'
entry=matches[0]
print('CNC_LICENSE_REGISTRY='+json.dumps({'id':entry.get('id'),'title':entry.get('title'),'url':entry.get('url'),'sha256':registry_sha},ensure_ascii=False))
assert license in ('fr-lo','lov2','lo','etalab-2.0','etalab') and 'licence ouverte' in str(entry.get('title','')).lower(),'license requires review'
r=next(r for r in meta['resources'] if r['id']==rid)
assert r.get('format','').lower()=='xlsx','format changed'
raw,sha=get(BASE+'/api/1/datasets/r/'+rid,300_000)
assert sha=='cbc2ecf23d684c89a8c678c908b390c5de7de1799b1802ab7c55deb53c470cd5','workbook changed'
assert len(raw)==109816 and license=='fr-lo'
import datetime,decimal,re,collections
ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
years={}
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    assert sum(x.file_size for x in z.infolist())<=20_000_000,'archive bound'
    shared=[]
    if 'xl/sharedStrings.xml' in z.namelist():
        shared=[''.join(si.itertext()) for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('s:si',ns)]
    for path in sorted(x for x in z.namelist() if x.startswith('xl/worksheets/sheet') and x.endswith('.xml')):
        rows={}
        for row in ET.fromstring(z.read(path)).findall('.//s:sheetData/s:row',ns):
            cells={}
            for c in row.findall('s:c',ns):
                v=c.findtext('s:v',default='',namespaces=ns)
                if c.get('t')=='s' and v:v=shared[int(v)]
                elif c.get('t')=='inlineStr':v=''.join(c.find('s:is',ns).itertext()) if c.find('s:is',ns) is not None else ''
                if v.strip():cells[re.match('[A-Z]+',c.get('r')).group()]=v.strip()
            if cells:rows[int(row.get('r'))]=cells
        y=rows.get(5,{}).get('A','')
        if not re.fullmatch(r'20[0-2][0-9]',y):continue
        y=int(y)
        if y not in (2023,2024,2025):continue
        assert y not in years,'duplicate year'
        assert rows[7].get('B')=='titre' and rows[7].get('C')=='nationalité' and rows[7].get('D')=='sortie' and rows[7].get('E')=='entrées (millions)','unexpected header'
        out=[]
        for rn,c in sorted(rows.items()):
            if rn<8:continue
            assert all(c.get(k) for k in 'ABCDE'),'incomplete row'
            rank=int(c['A'])
            assert rank==len(out)+1,'rank mismatch'
            date=decimal.Decimal(c['D'])
            count=decimal.Decimal(c['E'])
            assert date==int(date) and count==int(count) and count>1000000,'noninteger or below threshold'
            released=(datetime.date(1899,12,30)+datetime.timedelta(days=int(date))).isoformat()
            assert int(released[:4])<=y,'release after observed year'
            out.append({'rank':rank,'title':c['B'],'nationalitySource':c['C'],'releaseDate':released,'admissions':int(count)})
        assert len(out)=={2023:43,2024:36,2025:36}[y]
        assert all(a['admissions']>=b['admissions'] for a,b in zip(out,out[1:])),'rank not descending'
        assert len({(r['title'].casefold(),r['releaseDate']) for r in out})==len(out),'duplicate film/year'
        years[y]=out
assert set(years)=={2023,2024,2025}
summary=[{'year':y,'listedFilms':len(rows),'listedAdmissions':sum(r['admissions'] for r in rows),'priorYearRelease':sum(int(r['releaseDate'][:4])<y for r in rows),'rows':rows} for y,rows in sorted(years.items(),reverse=True)]
print('CNC_RECENT_AGGREGATE='+json.dumps({'dataset':slug,'resource':rid,'license':license,'licenseUrl':entry['url'],'workbookSHA256':sha,'metadataSHA256':ms,'lastModified':r.get('last_modified') if isinstance(r,dict) else None,'years':summary},ensure_ascii=False,separators=(',',':')))
