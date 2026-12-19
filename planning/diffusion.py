"""Evidence only. Do not infer diffusion from reach or synthetic hooks."""
import json
from pathlib import Path

def background(q,norm,limit):
    goal=norm(q['goal'])
    skip=set(q.get('exclude',[]))
    rows=json.loads((Path(__file__).parent/'data/diffusion.json').read_text())
    found=[]
    for row in rows:
        if row['id'] in skip or skip.intersection(row['sources']): continue
        matched=[w for w in row['tags'].split() if norm(w) in goal]
        if not matched and goal not in ('バズ','拡散','全件') and norm(row['id'])!=goal: continue
        comp=row['comparison']
        if comp and comp['unit']=='top10_overlap':
            comp['commonCount']=len(comp['common'])
        if comp and comp['unit']=='inlinks_per_creator':
            for group in comp['groups']:
                group['mean']=round(group['links']/group['creators'],3)
        found.append(dict(row,matched=matched))
    return sorted(found,key=lambda x:-len(x['matched']))[:limit]

def select(q,norm,limit):
    goal=norm(q['goal'])
    excluded=set(q.get('exclude',[]))
    ceiling=q.get('maxFollowers')
    if ceiling is not None and (type(ceiling) is not int or ceiling<0):
        raise ValueError('invalid follower limit')
    rows=json.loads((Path(__file__).parent/'data/solo.json').read_text())
    matches=[]
    for row in rows:
        if row['id'] in excluded or excluded.intersection(row['sources']): continue
        followers=row['followersBeforeApprox']
        if ceiling is not None and (followers is None or followers>ceiling): continue
        if q.get('verifiedSolo') and not (row['staff']==1 and row['paidReach'] is False): continue
        keys=[w for w in row['tags'].split() if norm(w) in goal]
        broad=goal in ('バズ','拡散','全件','個人','小規模','個人のバズ')
        if not broad and not keys and norm(row['id']) not in goal: continue
        matches.append(dict(row,matched=keys,tier='individual_candidate'))
    matches.sort(key=lambda r:(r['followersBeforeApprox'] is None,-len(r['matched']),r['followersBeforeApprox'] or 0))
    refs=[dict(r,tier='background') for r in background(q,norm,limit)]
    return matches[:limit],refs
