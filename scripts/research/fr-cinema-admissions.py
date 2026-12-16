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
ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    assert sum(x.file_size for x in z.infolist())<=20_000_000,'archive bound'
    workbook=ET.fromstring(z.read('xl/workbook.xml'))
    shared=[]
    if 'xl/sharedStrings.xml' in z.namelist():
        shared=[''.join(si.itertext()) for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('s:si',ns)]
    result=[]
    for path in sorted(x for x in z.namelist() if x.startswith('xl/worksheets/sheet') and x.endswith('.xml')):
        rows=[]
        for row in ET.fromstring(z.read(path)).findall('.//s:sheetData/s:row',ns):
            cells=[]
            for c in row.findall('s:c',ns):
                v=c.findtext('s:v',default='',namespaces=ns)
                if c.get('t')=='s' and v:v=shared[int(v)]
                elif c.get('t')=='inlineStr':v=''.join(c.find('s:is',ns).itertext()) if c.find('s:is',ns) is not None else ''
                if v.strip():cells.append([c.get('r'),v[:200]])
            if cells:rows.append(cells)
        result.append({'path':path,'nonemptyRows':len(rows),'firstRows':rows[:8],'lastRows':rows[-3:]})
print('CNC_FILM_SCHEMA='+json.dumps({'dataset':slug,'resource':rid,'license':meta['license'],'metadataSHA256':ms,'workbookSHA256':sha,'bytes':len(raw),'lastModified':r.get('last_modified'),'sheets':result},ensure_ascii=False,separators=(',',':')))
