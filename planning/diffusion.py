"""Evidence only. Do not infer diffusion from reach or synthetic hooks."""
import json, re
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

# A format is useful for browsing, but is not topical evidence for a brief.
FORMAT=set('動画 集客 ショート リール バズ 画像 投稿 導線 フォロー youtube instagram threads'.split())

def requirements(q,norm):
    goal=norm(q['goal'])
    people=q.get('maxPeople')
    if people is not None and (type(people)!=int or people<1):
        raise ValueError('invalid crew')
    if type(q.get('noFace',False))!=bool:
        raise ValueError('invalid face setting')
    if re.search(r'一人|ひとり|1人|ワンオペ',goal):
        people=1
    face=q.get('noFace',False) or bool(re.search('顔出し(なし|無し|不可|ng|しない|不要)|顔を出さず|顔出さず',goal))
    return dict(maxPeople=people,noFace=face)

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
        if q.get('mode')=='create' and goal not in FORMAT:
            keys=[k for k in keys if norm(k) not in FORMAT]
        broad=goal in ('バズ','拡散','全件','個人','小規模','個人のバズ')
        if not outcome and not broad and not keys and norm(row['id']) not in goal: continue
        matches.append(dict(row,matched=keys,tier='individual_candidate'))
    matches.sort(key=lambda r:(not bool(r.get('scope')=='acquisition' and q.get('purpose')=='acquisition'),r['followersBeforeApprox'] is None,-len(r['matched']),r['followersBeforeApprox'] or 0))
    selected=[r for r in matches if r.get('scope')=='acquisition'][:limit]
    selected.extend([r for r in matches if r.get('scope')!='acquisition'][:limit])
    if comparative or outcome or origin or contrast: return selected,[]
    refs=[dict(r,tier='background') for r in background(q,norm,limit)]
    return selected,refs


def scene_transfers(q,norm,limit,used=()):
    goal=norm(q['goal'])
    excluded=set(q.get('exclude',[]))
    cards=json.loads((Path(__file__).parent/'data/scene-transfers.json').read_text())
    cut=q.get('cut','auto')
    if cut not in ('auto','base','still','reverse','all'):
        raise ValueError('invalid cut')
    candidates=[]
    for card in cards:
        alternatives=card.pop('cuts',[])
        if cut in ('auto','base','all'):
            candidates.append(card)
        if cut in ('still','reverse','all') or (cut=='auto' and card['id'] in used):
            candidates.extend(a for a in alternatives if cut in ('auto','all',a['kind']))
    candidates=[c for c in candidates if c['id'] not in excluded and
                any(norm(t) in goal for t in c['topics'].split())]
    if not candidates: return []
    rows,_=select(dict(q,goal='全件',purpose='acquisition'),norm,None)
    sources={r['id']:r for r in rows if r.get('scope')!='acquisition' or r.get('journey')}
    rules=requirements(q,norm)
    matches=[]
    for c in candidates:
        if c['source'] not in sources: continue
        prod=c['production']
        if rules['noFace'] and prod['face']: continue
        if rules['maxPeople'] and prod['people']>rules['maxPeople']: continue
        ref=sources[c['source']]
        tags=[t for t in ref['tags'].split() if norm(t) in goal and norm(t) not in FORMAT]
        matches.append(dict(c,basis='untested',reference=dict(ref,matched=tags),
                            referenceFit='topic' if tags else 'analogy'))
    matches.sort(key=lambda x:x['id'] in used)
    return matches[:limit]
