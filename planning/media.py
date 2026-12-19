"""Reference index only. No media downloads or cross-platform scores."""
import re

EXAMPLES=[
 ('image','写真 静止画 サムネ 記録','World Record Egg','https://www.guinnessworldrecords.com/news/2019/1/egg-photo-breaks-kylie-jenners-record-for-most-liked-image-on-instagram-554801','2019年Instagram写真のいいね記録更新','卵一個の写真。豪華さを競う場所で最も平凡な物を担ぎ上げる。'),
 ('gif','ループ GIF スタンプ アニメ','Love Gnome','https://giphy.medium.com/giphys-top-25-gifs-of-2017-d92748e0eccd','GIPHY 2017年集計3.4億表示','感情を代理する短い動作。返信として使いたくなる瞬間だけを残す。'),
 ('live','ライブ 実況 ゲーム 配信','Twitch Plays Pokémon','https://www.guinnessworldrecords.com/world-records/most-participants-on-a-single-player-online-videogame','入力参加者1,165,140人','一人用の操作を大勢で奪い合う。味方同士の衝突も展開になる。'),
 ('participation','参加 合作 イラスト 絵','r/place','https://redditinc.com/news/april-fools-on-reddit-is-no-joke-bringing-back-r-place','2017年約1600万タイル','同じ画面の小さな一部分だけを変えられる。完成までの攻防を見せる。'),
 ('physical','街頭 屋外 看板 広告','Magic of Flying','https://www.oneclub.org/awards/theoneshow/-award/21540/magic-of-flying/','One Show 掲載。反応数未確認','頭上の飛行機と看板の便名が連動。画面の外に答えがある。'),
 ('challenge','チャレンジ 真似 リレー','Ice Bucket Challenge','https://www.als.org/ibc-how-it-started','ALS協会報告1700万本','一目でルールの分かる行動を次の人に渡す。安全に再現できる動作へ変える。'),
 ('share','カード 診断 シェア 音楽','Spotify Wrapped','https://newsroom.spotify.com/2024-02-06/spotify-reports-fourth-quarter-2023-earnings/','2023年参加MAU 2.25億超。共有数ではない','自分だけの履歴を一枚の意外な結果にして、他人の結果も知りたくさせる。')]
FORMATS={
 'short':('ショート Shorts 短尺','https://www.youtube.com/shorts/',r'[\w-]{11}'),
 'long':('長尺 YouTube','https://www.youtube.com/watch?v=',r'[\w-]{11}'),
 'sound':('音源 音声 BGM 楽曲','https://www.tiktok.com/music/x-',r'\d+'),
 'instagram':('Instagram リール Reels','https://www.instagram.com/',r'reel/[\w-]+/?'),
 'tiktok':('TikTok 縦動画','https://www.tiktok.com/',r'@[\w.-]+/video/\d+/?')}
def parse(rows,at):
    out={}
    for kind,key,a,b,c,*notes in rows:
        if len(notes)>1 or not all(isinstance(n,str) for n in notes): raise ValueError()
        tags,prefix,pattern=FORMATS[kind]
        if not re.fullmatch(pattern,key) or not at: raise ValueError()
        uid=kind+'/'+key
        if uid in out: raise ValueError()
        if kind=='sound': metrics=dict(videosPerDay=a,viewsPerHour=b,growth=c)
        elif kind in ('short','long'): metrics=dict(views=a,viewsPerHour=b,seconds=c)
        else: metrics=dict(views=a,relativeToCreatorMedian=b,median=c)
        out[uid]=dict(id=uid,kind=kind,url=prefix+key,at=at,metrics=metrics,
                      basis="metadata",hint=notes[0] if notes else "",tags=tags,source='vidIQ')
    return list(out.values())

def select(doc,q,used,norm):
    cards=list(doc.get('media',[]))
    for kind,tags,title,url,result,move in EXAMPLES:
        cards.append(dict(id='example/'+kind,kind=kind,tags=tags,title=title,url=url,
                          result=result,move=move,basis='source_report',at='2026-12-19'))
    groups={}
    goal=norm(q['goal']+' '+q.get('medium',''))
    for x in cards:
        if x['id'] in q.get('exclude',[]): continue
        if q.get('mediaKind') and x['kind']!=q['mediaKind']: continue
        groups.setdefault(x['kind'],[]).append(x)
    page=q.get('mediaPage',0)
    if type(page)!=int or page<0: raise ValueError()
    hits=[]
    for group in groups.values():
        def score(x):
            hint=norm(x.get('hint',''))
            return sum(goal[i:i+2] in hint for i in range(len(goal)-1))
        group.sort(key=lambda x:(x['id'] in used,-score(x)))
        if page>=len(group): continue
        item=group[page]
        match=any(norm(t) in goal for t in item['tags'].split())
        hits.append(dict(item,formatMatch=match,hintOverlap=score(item)))
    return sorted(hits,key=lambda x:(x['id'] in used,not x['formatMatch'],-x['hintOverlap']))

def annotate(cards, research):
    """Join by native ID, never by position or title. Reject partial snapshots."""
    from japan import catalog, require
    require(research['schema']==1)
    targets={x['id'] for x in catalog()}
    index={x['id'].split('/')[-1]:x for x in cards}
    require(len(index)==len(cards))
    def take(key,kinds):
        x=index.pop(key)
        require(x['kind'] in kinds)
        x['domesticEvidence']='unknown'
        return x
    for key,target,method,scene in research['ideas']:
        x=take(key,('instagram','tiktok'))
        uid='jp/'+target
        require(uid in targets and method.strip() and scene.strip())
        x.update(stage='concept',observationBasis='provider_summary',position='0–3s',
                 adaptation=dict(work=uid,method=method,scene=scene,basis='fiction'),
                 verify='原典で冒頭の画と音を照合し、転換時刻と実際の結末を記録')
    for key,question in research['checks']:
        x=take(key,('long','short'))
        require(question.strip())
        x.update(stage='pending',observationBasis='title_fragment',verify=question,
                 position='冒頭・転換・回収' if x['kind']=='short' else '導入・最初の実演・結末')
    for key in research['sounds']:
        x=take(key,('sound',))
        x.update(stage='pending',observationBasis='chart',position='使用開始・最初の強拍・ループ境界',
                 verify='同一音源の異なる投稿を二本開き、使い始める秒数、音と動作の同期、国内利用例、利用条件を確認')
    require(not index)

def proposals(doc,q,norm,used):
    from japan import catalog
    excluded=set(q.get('exclude',[]))
    goal=norm(q['goal'])
    works={w['id']:w for w in catalog()}
    matches=[]
    for x in doc.get('media',[]):
        a=x.get('adaptation')
        if not a or x['id'] in excluded: continue
        if q.get('mediaKind') and q['mediaKind']!=x['kind']: continue
        w=works.get(a['work'])
        if not w or {w['id'],w['link']['rowId'],w['trial']['id'],w['pattern']['id'],w['link']['id']} & excluded: continue
        if q.get('jpFilter') and w['id'] not in q.get('allowedWorks',[]): continue
        terms=[t for t in w['link']['tags'] if norm(t) in goal]
        phrase=norm(a['method']+a['scene']+x['hint'])
        overlap=sum(goal[i:i+2] in phrase for i in range(len(goal)-1))
        if not terms and not overlap and x['id'] not in goal: continue
        matches.append((x['id'] in used or w['id'] in used,-len(terms),-overlap,
                        dict(reference=x,marketLink=w['link'],atlas=w['atlas'],control=w['title'],
                             candidateKpi=w['trial']['kpi'],status='unverified_concept')))
    return [m[-1] for m in sorted(matches,key=lambda m:m[:3])[:q.get('limit',3)]]

def record_review(doc,req):
    from japan import require
    item=next((x for x in doc.get('media',[]) if x['id']==req['id']),None)
    require(item and item['url']==req['url'])
    keys=('at','receipt','modality','startMs','endMs','observed','alternative')
    review={k:req[k] for k in keys}
    require(all(isinstance(review[k],str) and review[k].strip() for k in keys if k not in ('startMs','endMs')))
    start,end=review['startMs'],review['endMs']
    require(type(start)==type(end)==int and 0<=start<end)
    require(review['modality'] in (('audio',) if item['kind']=='sound' else ('audio','visual','both')))
    if 'seconds' in item['metrics']: require(end<=1000*float(item['metrics']['seconds']))
    reviews=item.setdefault('reviews',[])
    require(review not in reviews)
    reviews.append(review)
    item['stage']='segment_reviewed'
