"""Host supplies authenticated read-only functions. Never log source contents."""
import json
from datetime import datetime, timezone

def refresh(call, submit, repo, base, expected, post_limit=100):
    """call(name, **args) returns decoded connector result. submit uses private CLI."""
    def listing():
        files=call('hf_repo_list_files',repo=repo,recursive=True,limit=1000)
        if files.get('truncated') or files.get('nextCursor') or len(files['items'])>=1000:
            raise ValueError('incomplete listing')
        return {f['path']:f for f in files['items'] if f['path'].endswith('/observations.jsonl')}
    files=listing()
    if not expected or set(files)!=set(expected):
        raise ValueError('review batch inventory')
    batches=[]
    for path,f in files.items():
        offset=0
        chunks=[]
        while True:
            part=call('hf_repo_read_text',uri=f['uri'],offset=offset,maxBytes=78000)
            chunks.append(part['content'])
            nxt=part.get('nextOffset')
            if nxt is None: break
            if nxt<=offset: raise ValueError('invalid cursor')
            offset=nxt
        raw=''.join(chunks)
        rows=[json.loads(line) for line in raw.splitlines() if line.strip()]
        if len(raw.encode())!=f['size'] or len(rows)!=expected[path]:
            raise ValueError('incomplete batch')
        batches.append(dict(path=path,rev=f['oid'],rows=rows))
    if {p:f['oid'] for p,f in files.items()}!={p:f['oid'] for p,f in listing().items()}:
        raise ValueError('sources changed')
    posts=call('get_blind_discovery_work',limit=post_limit,maxAgeDays=90)['items']
    if not posts or any(not str(p.get('receiptId') or '').strip() for p in posts):
        raise ValueError('verify receipt coverage')
    return submit(dict(op='sync',base=base,checkedAt=datetime.now(timezone.utc).isoformat(),batches=batches,posts=posts))
