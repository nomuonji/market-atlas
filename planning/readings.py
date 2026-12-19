"""Pair a fictional action with alternative explanations. No inference about individuals."""
import json
from pathlib import Path
from diffusion import select

ROOT=Path(__file__).parent/'data'
SPEC=json.loads((ROOT/'readings.json').read_text())
SCENES={r['id']:r for r in json.loads((ROOT/'jp_scenes.json').read_text())['scenes']}

def readings(q,norm,limit,used):
    goal=norm(q['goal'])
    excluded=set(q['exclude'])
    refs={r['id']:r for r in select(dict(q,goal='全件'),norm,None)[0]}
    result=[]
    for case in SPEC['subjects']:
        if not any(norm(t) in goal for t in case['topics'].split()): continue
        scene=SCENES[case['sceneId']]
        if excluded.intersection([case['id'],scene['id'],scene['source_url']]): continue
        if case['source'] not in refs: continue
        result.append(dict(case,basis='untested',scene=scene,reference=refs[case['source']],
            referenceFit='analogy',question=' ／ '.join(case['choices']),payoff=case['clue'],
            production=dict(people=1,face=False,shot=case['shot']),
            control='手掛かりを選択の前に出す版と後に出す版を比較',
            measure='末尾到達者のうち次の行動を完了した人数と割合',
            reject=case['counter']))
    result.sort(key=lambda r:r['id'] in used)
    return result[:limit]
