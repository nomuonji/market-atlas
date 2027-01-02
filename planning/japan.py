"""Read the linked Japanese evidence catalog. Never treat a trial as an observation."""
import json
from pathlib import Path

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent/'public/data'
CATALOG=HERE/'data/japan.json'

def require(ok):
    if not ok: raise ValueError('invalid JP catalog')

def catalog():
    doc=json.loads(CATALOG.read_text(encoding='utf8'))
    require(doc['schema']==1 and doc['market']=='JP')
    def index(table,key='id'):
        rows=doc[table]
        result={r[key]:r for r in rows}
        require(len(rows)==len(result))
        return result
    works=index('works')
    facts=index('evidence','work')
    require(works.keys()==facts.keys())
    links=index('links')
    patterns=index('patterns')
    datasets={}
    for tid,t in index('trials').items():
        link=links[t['link']]
        pattern=patterns[t['pattern']]
        uid=link['work']
        w=works[uid]
        e=facts[uid]
        require(t['basis']=='fiction' and pattern['basis']=='hypothesis' and link['relation']=='analogy')
        require(all(t[k].strip() for k in ('opening','choice','payoff','test','counter','kpi')))
        if e['status']=='reported':
            require(e['metric'] and type(e['value']) is int and e['value']>=0 and e['relation'] in ('gt','gte','reported'))
        else:
            require(e['status']=='unmeasured' and all(e[k] is None for k in ('metric','value','relation')))
        path=link['file']
        require(Path(path).name==path and path.endswith('.json'))
        if path not in datasets:
            datasets[path]=json.loads((ROOT/path).read_text(encoding='utf8'))
        data=datasets[path]
        require(data['release']==link['release'])
        rows=[x for x in data[link['section']] if x['id']==link['rowId']]
        require(len(rows)==1)
        row=rows[0]
        source=data.get('source') or data['sources']
        if isinstance(source,list): source=next((x for x in source if x['id']==row['sourceId']),None)
        elif 'source' in row: source=source[row['source']]
        require(source and source['url'])
        atlas=dict(file=path,release=data['release'],row=row,source=source,
                   context={k:data[k] for k in ('survey','cohorts','limitations','attribution') if k in data})
        yield dict(w,kind=t['kind'],atlas=atlas,result=e['note'],resultSource=e['source'],evidence=e,
                   relation=link['relation'],link=link,pattern=pattern,trial=dict(t,audience=link['rationale']))

def select(q,norm,used):
    goal=norm(q['goal'])
    filters=q.get('jpFilter',{})
    require(isinstance(filters,dict))
    out=[]
    for item in catalog():
        l,p,t=item['link'],item['pattern'],item['trial']
        uid=item['id']
        ids={uid,l['id'],l['rowId'],p['id'],t['id'],item['url']}
        if ids.intersection(q.get('exclude',[])): continue
        if q.get('mediaKind') and item['kind']!=q['mediaKind']: continue
        fields=dict(audience=l['audience'],scene=l['scene'],tension=l['tension'],method=p['method'],
                    cue=p['cue'],kpi=t['kpi'],assets=t['assets'],format=item['format'],
                    status=item['evidence']['status'],metric=item['evidence']['metric'],rowId=l['rowId'])
        require(all(k in fields and isinstance(v,str) and v.strip() for k,v in filters.items()))
        if any(norm(v) not in norm(fields[k] or '') for k,v in filters.items()): continue
        hits=[word for word in l['tags']+list(ids)+[item['title']]+list(fields.values()) if word and norm(word) in goal]
        if not hits and not filters and not q.get('mediaKind'): continue
        out.append(dict(item,matched=sorted(set(hits))))
    return sorted(out,key=lambda x:(x['id'] in used,-len(x['matched'])))[:q.get('limit',3)]

def measurement(req,doc):
    keys=('project','trial','output','variant','metric','events','exposures','window','source','at')
    event={k:req[k] for k in keys}
    require(all(isinstance(event[k],str) and event[k].strip() for k in keys if k not in ('events','exposures')))
    trial=next((x['trial'] for x in catalog() if x['trial']['id']==event['trial']),None)
    if event['trial'].startswith('transfer/'):
        cards=json.loads((Path(__file__).parent/'data/scene-transfers.json').read_text())
        if event['trial'].startswith('transfer/reading/'):
            from readings import SPEC as readings_spec
            require(any(r['id']==event['trial'] for r in readings_spec['subjects']))
        elif event['trial'].startswith('transfer/generated/'):
            from composition import SPEC,identifier
            require(any(identifier(req['compose'],p)==event['trial'] for p in SPEC['patterns']))
        else:
            require(any(t['id']==event['trial'] for c in cards for t in [c,*c.get('cuts',[])]))
        require(event['metric']=='次行動完了' and event['variant'] in ('A','B'))
    elif event['trial'].startswith('decision/'):
        from brief import DATA
        scene=next((x for x in json.loads(DATA.read_text()) if x['id']==event['trial']),None)
        require(scene and event['metric']==scene['metric'] and event['variant'] in ('blind','disclosed'))
    else:
        require(trial and event['metric']==trial['kpi'])
    require(type(event['events']) is int and type(event['exposures']) is int)
    require(0<=event['events']<=event['exposures'] and event['exposures']>0)
    prior=doc.setdefault('measurements',[])
    require(not any(all(e[k]==event[k] for k in ('project','trial','output','variant','metric','window')) for e in prior))
    prior.append(event)
