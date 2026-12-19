"""Build untested shots from declared scene details, never infer market demand."""
import json
import re
from hashlib import sha256
from pathlib import Path
from diffusion import select

SPEC=json.loads((Path(__file__).parent/'data/composition.json').read_text())
FIELDS=('topic','scene','prop','line','action')

def compose_input(seed):
    if not isinstance(seed,dict) or set(seed)!=set(FIELDS+('context',)):
        raise ValueError('invalid scene')
    if any(not isinstance(v,str) or not v.strip() or len(v)>160 for v in (seed[k] for k in FIELDS)):
        raise ValueError('invalid scene value')
    context=seed['context']
    if not isinstance(context,list) or not context or not all(k in ('social','give','kept','photo') for k in context):
        raise ValueError('invalid context')
    return dict({k:seed[k].strip() for k in FIELDS},context=sorted(set(context)))

def identifier(seed,pattern):
    seed=compose_input(seed)
    if pattern['requires'] not in seed['context']: return None
    data=json.dumps([SPEC['version'],[seed[k] for k in FIELDS],pattern],sort_keys=True,ensure_ascii=False)
    return 'transfer/generated/'+pattern['key']+'/'+sha256(data.encode()).hexdigest()[:24]

def generate(q,norm,limit,used):
    seed=compose_input(q['compose'])
    refs,_=select(dict(q,goal='全件',purpose='acquisition'),norm,None)
    refs={r['id']:r for r in refs}
    result=[]
    for pattern in SPEC['patterns']:
        ref=refs.get(pattern['source'])
        if not ref: continue
        key=identifier(seed,pattern)
        if not key or key in q.get('exclude',[]): continue
        item={k:re.sub(r'\{(\w+)\}',lambda m:seed[m[1]],text) for k,text in pattern.items()}
        result.append(dict(item,id=key,basis='untested',seed=seed,topics=seed['topic'],
            reference=ref,referenceFit='analogy',production=dict(people=1,face=False,shot=item['shot']),
            action=seed['action'],measure='末尾到達者のうち「'+seed['action']+'」を完了した人数と割合'))
    result.sort(key=lambda x:x['id'] in used)
    return result[:limit]
