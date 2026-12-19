"""Route a concrete situation to a testable audience decision."""
import json
from pathlib import Path

DATA=Path(__file__).parent/'data/decisions.json'

def compose(q,cases,norm,used):
    goal=norm(q['goal'])
    options=json.loads(DATA.read_text(encoding='utf8'))
    output=[]
    for case in cases:
        for d in options:
            if d['parent']!=case['id'] or d['id'] in q['exclude']: continue
            matches=[term for term in d['when'] if norm(term) in goal]
            if not matches: continue
            trial=dict(d,matched=matches,basis='fiction',marketRow=case['atlas']['row']['id'],
                       evidenceLimit='対象への転用仮説。市場観測から動機や効果は確定できない。')
            trial['variants']=[
                dict(id='blind',beats=[d['opening'],d['ask'],d['reveal'],d['next']]),
                dict(id='disclosed',beats=[d['opening'],d['reveal'],d['ask'],d['next']])]
            output.append(trial)
    return sorted(output,key=lambda x:(x['id'] in used or x['parent'] in used,-len(x['matched']),-max(map(len,x['matched']))))[:q.get('limit',3)]
