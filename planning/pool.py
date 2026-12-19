"""Private, versioned snapshots. Run outside the repository via a trusted host."""
import os, sys, json, sqlite3
from pathlib import Path
from plan import ROOT, build, check, demo, run

def main():
    os.umask(0o077)
    path=Path(os.environ['PLANNING_DB']).resolve()
    check(ROOT.parent not in path.parents)
    db=sqlite3.connect(path, isolation_level=None)
    db.execute('create table if not exists snapshots(version integer primary key, body text not null)')
    req=json.load(sys.stdin)
    db.execute('begin immediate')
    v=db.execute('select coalesce(max(version),0) from snapshots').fetchone()[0]
    def read(n):
        row=db.execute('select body from snapshots where version=?',(n,)).fetchone()
        check(row)
        return json.loads(row[0])
    if req.get('mode'):
        if not v: return dict(run(req,dict(records=[],pairs=[],links=[])),version=0,source='pool')
        doc=read(v)
        result=run(req,doc)
        for item in result['items']:
            item['history']=[h for h in doc.get('history',[]) if h['pair']==item['pair'] and h['market']==item['market']]
        return dict(result,version=v,source='pool')
    check(os.getenv('PLANNING_WRITE')=='1')
    check(req['base']==v)
    doc=read(v) if v else dict(records=[],pairs=[],links=[],frontier=[])
    op=req['op']
    if op=='measurement':
        from japan import measurement
        measurement(req,doc)
    elif op=='mediaReview':
        from media import record_review
        record_review(doc,req)
    elif op=='media':
        from media import parse
        prior={x['id']:x for x in doc.get('media',[]) if x.get('reviews')}
        doc['media']=parse(req['rows'],req['at'])
        if 'research' in req:
            from media import annotate
            annotate(doc['media'],req['research'])
        for item in doc['media']:
            old=prior.get(item['id'])
            if old and item['url']==old['url'] and old['metrics'].get('seconds')==item['metrics'].get('seconds'):
                item.update(reviews=old['reviews'],stage='segment_reviewed')
    elif op=='sync':
        from intake import sync
        total=sync(req,doc)
    elif op=='restore': doc=read(req['version'])
    elif op=='seed':
        check(not v)
        doc=demo()
    elif op=='replace': doc=req['snapshot']
    elif op=='append':
        for k in ['records','pairs','links']:
            doc[k].extend(req.get(k,[]))
        f={x['topic']:x for x in doc.get('frontier',[])}
        for x in req.get('frontier',[]):
            check(x['revision']==f.get(x['topic'],{}).get('revision',0)+1)
            f[x['topic']]=x
        doc['frontier']=list(f.values())
    elif op=='decision':
        event={k:req[k] for k in ('project','case','verdict','reason','output')}
        check(all(isinstance(x,str) and x.strip() for x in event.values()))
        check(event['verdict'] in ('reject','used','reset'))
        doc.setdefault('decisions',[]).append(event)
    elif op=='feedback':
        h=req['entry']
        check(any(l['pair']==h['pair'] and l['market']==h['market'] for l in doc['links']))
        check(h['verdict'] in ('reject','keep','revise') and h['reason'].strip())
        check(all(h.get(k) for k in ['output','version']))
        history=doc.setdefault('history',[])
        check(not any(all(old[k]==h[k] for k in ('output','version','market','pair')) for old in history))
        history.append({k:h[k] for k in ('output','version','market','pair','verdict','reason')})
    else: raise ValueError()
    build(doc)[0].close()
    db.execute('insert into snapshots values(?,?)',(v+1,json.dumps(doc,ensure_ascii=False)))
    db.commit()
    return dict(status='saved',version=v+1,imported=total) if op=='sync' else dict(status='saved',version=v+1)
if __name__=='__main__':
    try: print(json.dumps(main(),ensure_ascii=False))
    except (KeyError,ValueError,TypeError,AttributeError,sqlite3.IntegrityError):
        print('{"status":"invalid_or_conflict"}');sys.exit(2)
    except (OSError,sqlite3.Error):
        print('{"status":"unavailable"}');sys.exit(3)
