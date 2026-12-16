import csv, hashlib, itertools, json, os
from pathlib import Path
from collections import Counter
root=Path(os.environ['RUNNER_TEMP'])/'so2026'
# Prespecified exact names, no demographic, compensation, identifier, or free-text output.
groups={
'language':(['LanguagesHaveWorkedWith'],['Python','JavaScript','TypeScript','Go','Rust','PHP']),
'web':(['WebFrameworkHaveWorkedWith'],['React','Next.js','Vue.js','Astro','Django','FastAPI','Hono','WordPress']),
'database':(['DatabasesHaveWorkedWith'],['PostgreSQL','SQLite','MySQL','Redis','MongoDB']),
'cloud':(['CloudPlatHaveWorkedWith'],['Amazon Web Services (AWS)','Microsoft Azure','Google Cloud','Cloudflare','Vercel','Netlify'])
}
def choose(headers, candidates):
    found=[x for x in candidates if x in headers]
    return found[0] if len(found)==1 else None
with (root/'results.csv').open(encoding='utf-8-sig',newline='') as f:
    reader=csv.DictReader(f)
    fields=reader.fieldnames or []
    assert len(set(fields))==len(fields)
    selected={g:(choose(fields,cols),names) for g,(cols,names) in groups.items()}
    selected={g:(col,names) for g,(col,names) in selected.items() if col}
    assert len(selected)==4,'missing verified 2026 question'
    valid=choose(fields,['valid_response','ValidResponse'])
    # Published methodology describes a validity indicator; require it if present, do not guess its values.
    def tokens(s):
        if not s or s.strip() in ('NA','N/A','None'): return None
        return {x.strip() for x in s.split(';') if x.strip()}
    rows=accepted=0
    pairgroups=list(itertools.combinations(sorted(selected),2))
    bases=Counter(); counts=Counter(); joints=Counter(); matched={g:set() for g in selected}
    validity=Counter(); nonmissing=Counter()
    for row in reader:
        rows+=1
        if valid:
            v=(row.get(valid) or '').strip()
            if v not in ('0','1'): raise ValueError('unexpected validity indicator')
            validity[v]+=1
            if v!='1': continue
        accepted+=1
        vals={g:tokens(row[col]) for g,(col,names) in selected.items()}
        for g,values in vals.items():
            if values is not None: nonmissing[g]+=1
        for g,values in vals.items():
            if values is not None: matched[g].update(values.intersection(selected[g][1]))
        for a,b in pairgroups:
            if vals[a] is None or vals[b] is None: continue
            bases[a,b]+=1
            aa=vals[a].intersection(selected[a][1]); bb=vals[b].intersection(selected[b][1])
            for s in aa: counts[a,b,'a',s]+=1
            for t in bb: counts[a,b,'b',t]+=1
            for s,t in itertools.product(aa,bb): joints[a,b,s,t]+=1
    assert rows>10000 and accepted>10000
    expected={'language':13924,'database':11852,'cloud':10759,'web':9957}
    assert dict(nonmissing)==expected, f'nonmissing mismatch: {dict(nonmissing)}'
    assert len([g for g,x in matched.items() if x])>=2
    report=[]
    for a,b in pairgroups:
        n=bases[a,b]
        candidates=[]
        for (ga,gb,s,t),joint in joints.items():
            if (ga,gb)!=(a,b) or joint<30: continue
            ca=counts[a,b,'a',s]; cb=counts[a,b,'b',t]
            assert joint<=min(ca,cb)<=n and ca+cb-joint<=n
            candidates.append({'a':s,'b':t,'joint':joint,'aCount':ca,'bCount':cb,'n':n})
        candidates.sort(key=lambda r:(-r['joint'],r['a'],r['b']))
        report.append({'groupA':a,'groupB':b,'bothAnswered':n,'qualifyingPairs':len(candidates),'top10':candidates[:10]})
    assert any(g['top10'] for g in report),'no qualifying relations'
    out={'source':'Stack Overflow Developer Survey 2026, Stack Exchange Inc.','sourceCommit':'9dd5c163b7ec09ce5503f711c37a99dbd80ff3c7','license':'ODbL 1.0 / DbCL 1.0','rows':rows,'accepted':accepted,'validityColumn':valid,'validityCounts':dict(validity),'nonmissing':dict(nonmissing),'columns':{g:c for g,(c,_) in selected.items()},'matchedNames':{g:sorted(x) for g,x in matched.items()},'groups':report,'limitations':'Self-reported past-year use; both-question respondents only; selected names; same respondent does not imply same project, purchase, taste, population share, or adoption causality. Unknown names and nonreported pairs not zero.'}
    print('SO2026_OVERLAP='+json.dumps(out,ensure_ascii=False,separators=(',',':')))
