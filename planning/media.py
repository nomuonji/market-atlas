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
