"""Search public JP research batches, keeping evidence, PR and fiction apart."""
import json,re
from pathlib import Path

ROOT=Path(__file__).parent/'data'

def classify(item):
    status=str(item.get('ad_status') or '')
    if item.get('is_pr') is True or 'pr_' in status or status.startswith('official'):
        return 'promotions'
    if item.get('is_pr') is False or status.startswith('non_ad'):
        return 'scenes'
    return 'unclassified'

def find(q,norm,decisions,used):
    goal=norm(q['goal'])
    blocked=set(q.get('exclude',[]))
    buckets=dict(scenes=[],promotions=[],drafts=[],unclassified=[])
    seen=set()
    sections=[]
    sources={}
    for path in sorted(ROOT.glob('jp_*.json')):
        doc=json.loads(path.read_text(encoding='utf8'))
        if not isinstance(doc,dict) or doc.get('market','JP')!='JP': continue
        for section,items in doc.items():
            fiction='concept' in section
            if not isinstance(items,list) or not (fiction or 'cases' in section or section=='scenes'): continue
            for item in items:
                if not isinstance(item,dict) or not item.get('id'): continue
                entry=dict(file=path.name,section=section,observed=doc.get('observed_date'),record=item)
                sections.append((fiction,entry))
                if not fiction and item.get('source_url'):
                    uid=item['id']
                    # Ambiguous IDs cannot be used as evidence links.
                    sources[uid]=None if uid in sources else dict(entry,group=classify(item))
    for fiction,entry in sections:
        item=entry['record']
        uid=item['id']
        url=item.get('source_url')
        if uid in blocked or url in blocked or (not fiction and not url): continue
        mapped=item.get('maps_to_decision')
        if mapped in blocked: continue
        linked=None
        if fiction and 'source_case_id' in item:
            linked=sources.get(item['source_case_id'])
            if not linked: continue
            source=linked['record']
            if source['id'] in blocked or source['source_url'] in blocked or source.get('maps_to_decision') in blocked:
                continue
        domain=item.get('domain') or item.get('genre') or item.get('brand') or ''
        label=norm(' '.join(str(item.get(k,'')) for k in ('domain','genre','title','campaign','core_scene','concrete_scene','mechanism','opening')))
        hits=[t for t in re.split(r'[・/（）、\s]+',norm(domain)) if len(t)>1 and t in goal]
        overlap=sum(goal[i:i+2] in label for i in range(len(goal)-1) if goal[i:i+2] not in ('動画','企画','集客','ショ','ョー','ート','投稿'))
        direct=norm(uid) in goal
        if not (hits or direct or overlap>=2): continue
        group='drafts' if fiction else classify(item)
        if (group,uid) in seen: continue
        seen.add((group,uid))
        priority=(uid in used,not direct,not bool(hits),mapped not in decisions,-len(hits),-overlap,uid)
        result=dict(entry,linkedDecision=mapped if mapped in decisions else None)
        if linked: result['linkedSource']=linked
        buckets[group].append((priority,result))
    return {k:[item for _,item in sorted(v,key=lambda a:a[0])[:q.get('limit',3)]] for k,v in buckets.items()}
