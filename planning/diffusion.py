"""Evidence only. Do not infer diffusion from reach or synthetic hooks."""
import json
from pathlib import Path

def search(q,norm,limit):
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
