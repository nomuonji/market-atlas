"""Replace the authorized source partition in a single snapshot."""
import json
from plan import check, norm

def sync(req, doc):
    imported={}
    def add(key,owner,rev,at,url,note,kind,**extra):
        check(key not in imported and rev and at and url)
        imported[key]=dict(id=key,owner=owner,rev=rev,at=at,locator=url,note=note,
            basis='reported',rights='internal',family=url,feed=kind,**extra)
    for batch in req['batches']:
        for row in batch['rows']:
            kind=('pledge' if 'pledged_usd_approx' in row else
                  'counter' if 'units_before' in row else 'lead')
            url=row.get('source_url') or row.get('url') or batch['path']+'#'+row['id']
            add('ip/'+row['id'],'pool',batch['rev'],req['checkedAt'],url,
                json.dumps(row,ensure_ascii=False),kind)
    for post in req['posts']:
        if not (isinstance(post.get('receiptId'),str) and post['receiptId'].strip()
                and post.get('text','').strip() and post.get('url')): continue
        key='post/'+post['platformPostId']
        add(key,'buzz',post['receiptId'],post['fetchedAt'],post['url'],post['text'],'post',
            receipt=post['receiptId'],displayed=post.get('metrics',{}))
    doc['records']=[x for x in doc['records'] if not x.get('feed')]+list(imported.values())
    return len(imported)

def signals(rows,q):
    goal=norm(q['goal'])
    skip=set(q.get('exclude',[]))
    eligible={k:r for k,r in rows.items() if k not in skip and r.get('feed')
              and r['rights'] in ('internal','cleared') and (r['owner']!='buzz' or r.get('receipt'))}
    picks={}
    for k,r in eligible.items():
        kind=r['feed']
        if kind=='post' and norm(r['note']).startswith(('http','@')): continue
        body=norm(r['note'])
        hits=sum(1 for i in range(len(goal)-1) if goal[i:i+2] in body)
        if norm(k) in goal: hits+=100
        item=dict(id=k,kind=kind,at=r['at'],rev=r['rev'],locator=r['locator'],fit='text' if hits else 'explore')
        priority=0
        if kind=='post':
            item.update(observation=r['note'],metrics=r.get('displayed'),limits='取得時点の発言。動機・反応の原因は未確認。')
        else:
            x=json.loads(r['note'])
            if kind=='pledge':
                control=eligible.get('ip/'+str(x.get('matched_control_id')))
                if x['state']!='failed' or not control: continue
                y=json.loads(control['note'])
                if y['state']!='successful': continue
                fields=('title','state','backers','goal_usd_approx','pledged_usd_approx','deadline')
                item.update(pair=[{f:z[f] for f in fields} for z in (x,y)],control=control['id'],
                    controlLocator=control['locator'],controlRev=control['rev'],limits='未達誓約は未決済。成立も売上未確認。')
                priority=x['backers']-y['backers']
                item['question']='支援者数だけ見て成立側を予想し、後から目標額と誓約額を開く'
            elif kind=='counter':
                priority=abs(x['delta'])
                item.update(title=x['title'],delta=x['delta'],limits='表示カウンターの変化。成約・利益は未確認。')
            else:
                item.update(observation=r['note'],limits='候補資料。自己申告・反例を原典で確認。')
        picks.setdefault(kind,[]).append((hits,priority,item))
    page=q.get('signalPage',0)
    check(type(page)==int and page>=0)
    top=[sorted(group,key=lambda x:x[:2],reverse=True)[page] for group in picks.values() if len(group)>page]
    return [i for _,_,i in sorted(top,key=lambda x:-x[0])]
