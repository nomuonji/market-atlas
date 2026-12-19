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
    origin=q.get('postOrigin')
    if origin not in (None,'original','quote'):
        raise ValueError('invalid postOrigin')
    outcome=q.get('outcome')
    contrast=q.get('creativeContrast')
    if contrast not in (None,'all','same_topic','recut','repost'):
        raise ValueError('invalid creative contrast')
    comparative=q.get('comparisonOnly',False)
    if outcome not in (None,'netFollowers','projects','follows','subscribers','copies','downloads','journey') or type(comparative)!=bool:
        raise ValueError('invalid outcome filter')
    for row in rows:
        if origin and row.get('postOrigin')!=origin: continue
        if row.get('scope')=='acquisition' and q.get('purpose')!='acquisition' and not outcome: continue
        if row['id'] in excluded or excluded.intersection(row['sources']): continue
        if outcome and row.get('outcome',{}).get('kind')!=outcome: continue
        pair=row.get('creativeContrast')
        if contrast and (not pair or contrast not in ('all',pair['kind'])): continue
        if row.get('journey'):
            for step in row['journey']:
                if step.get('impressions',0)>0 and step.get('linkClicks') is not None:
                    step['linkClicksPer100Impressions']=round(100*step['linkClicks']/step['impressions'],2)
        c=row.get('comparison')
        if comparative and not c: continue
        if c:
            derived={'metric':c['metric'],'descriptiveOnly':True}
            if c['baseline']>0:
                derived['reportedRatio']=round(c['peak']/c['baseline'],2)
            if c['kind']=='pair' and min(c['baseViews'],c['peakViews'])>0:
                derived['per10000Views']=[round(10000*n/d,3) for n,d in
                    [(c['baseline'],c['baseViews']),(c['peak'],c['peakViews'])]]
                if c['baseline']>0:
                    derived['rateRatio']=round(c['peak']*c['baseViews']/(c['baseline']*c['peakViews']),2)
            if c['kind']=='series':
                derived['vsFirst']=[round(x['views']/c['baseline'],3) if c['baseline'] else None for x in row['series']]
                derived['followsPer1000Viewers']=[round(x['follows']*1000/x['viewers'],3)
                    if x.get('viewers') and 'follows' in x else None for x in row['series']]
            if c['kind']=='install_pair':
                derived['downloadsPer10000ImpressionsApprox']=[
                    round(10000*x['downloads']/x['impressions'],2) if x['impressions'] else None
                    for x in row['series']]
            row['derived']=derived
        followers=row['followersBeforeApprox']
        if ceiling is not None and (followers is None or followers>ceiling): continue
        if q.get('verifiedSolo') and not (row['staff']==1 and row['paidReach'] is False): continue
        keys=[w for w in row['tags'].split() if norm(w) in goal]
        broad=goal in ('バズ','拡散','全件','個人','小規模','個人のバズ')
        if not outcome and not broad and not keys and norm(row['id']) not in goal: continue
        matches.append(dict(row,matched=keys,tier='individual_candidate'))
    matches.sort(key=lambda r:(not bool(r.get('scope')=='acquisition' and q.get('purpose')=='acquisition'),r['followersBeforeApprox'] is None,-len(r['matched']),r['followersBeforeApprox'] or 0))
    selected=[r for r in matches if r.get('scope')=='acquisition'][:limit]
    selected.extend([r for r in matches if r.get('scope')!='acquisition'][:limit])
    if comparative or outcome or origin or contrast: return selected,[]
    refs=[dict(r,tier='background') for r in background(q,norm,limit)]
    return selected,refs


def scene_transfers(q,norm,limit):
    goal=norm(q['goal'])
    excluded=set(q.get('exclude',[]))
    cards=json.loads((Path(__file__).parent/'data/scene-transfers.json').read_text())
    candidates=[c for c in cards if c['id'] not in excluded and
                any(norm(t) in goal for t in c['topics'].split())]
    if not candidates: return []
    rows,_=select(dict(q,goal='全件',purpose='acquisition'),norm,None)
    sources={r['id']:r for r in rows if r.get('scope')!='acquisition' or r.get('journey')}
    return [dict(c,basis='untested',reference=sources[c['source']])
            for c in candidates if c['source'] in sources][:limit]
