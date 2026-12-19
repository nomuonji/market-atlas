"""Japanese acquisition briefs. Source observations and fictional executions stay separate."""
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent/'public/data'
H='jp-hobby-sns-2026'
M='jp-human-motives-2024-26'
S='jp-short-video-purchase-routes-2026'
P='https://prtimes.jp/main/html/rd/p/'
CASES=[
('cafe','婚活 恋愛 マッチング 初対面 結婚 デート','short','romance-jp','observations','nfs17-online-meeting',
 '友達がやってるカフェ',P+'000000001.000120766.html','店員が来店者を昔からの友達として迎える。','関連タグ動画3530万再生超との取材記事。単独作品の数値ではない。','https://www.fashionsnap.com/article/myoen-interview/',
 'ネットで知り合い、会う前にメッセージを交わした二人。親密さを対面でも演じられるか。',
 '改札で二人が同時に「初めまして」と深くお辞儀。画面には昨夜の「じゃ明日ね、おやすみ」。',
 'どちらが先に敬語をやめる？','注文を取りに来た店員だけが「いつもの？」。二人は同時に「初めてです」。',
 '同じ場面で昨夜のチャットを最後に出す版と完視聴率を比較。','普段から敬語でやり取りする二人なら落差がない。'),
('kind','会社 仕事 職場 退職 上司 気遣い いい人 マナー','image',M,'relations','friends-x',
 'いい人すぎるよ展',P+'000000017.000120766.html','日常に潜む親切を展示の主役にした。','主催者発表で累計80万人。個別展示の反応は不明。','',
 '仕事帰りの集合写真を投稿する人。写らない役を誰が引き受けるかに注目。',
 '送別会の集合写真を三枚並べる。全員いるはずなのに、毎年同じ人がいない。',
 '欠けている人を探してもらう。','最後の一枚は鏡越し。花束を抱えた送別される本人が今年も撮っている。',
 '一枚目で花束を見せる版と最終画像への到達を比較。','本人が写りたくない場合もある。犠牲や人望と決めつけない。'),
('keys','HHKB タイピング キーボード ガジェット 配列 デスク','participation','hhkb-choice-evidence-jp','observations','jis-share',
 '寿司打','https://sushida.net/','皿が通過するまでに文字を入力し、食べた分を金額で返す。','公式の遊び方。再生・利用規模は未確認。','',
 '日本語配列と英語配列で迷う購入者。英文の速さより、仕事中の記号入力を試す。',
 '画面に会社の架空メールアドレス。送信まで5秒。手元は映すがキーの刻印は隠す。',
 'どちらの配列で最初に＠が打てる？','実際の入力結果を出してから配列と普段使う機種を開示。勝敗は固定しない。',
 '同じ人で順番を逆にして誤入力数を併記。スペックだけの冒頭と離脱を比較。','慣れと配列の効果は分離できない。'),
('voice','英語 英会話 発音 面接 声優 音声 会話 職場 恋愛','sound',H,'groups','instrument',
 '演技力じゃがりこ面接','https://nana-music.com/sounds/008054f0','感情や話し相手のお題だけを変え、同じ言葉を演じる参加音源。','投稿ページのお題を確認。音声の実聴・拡散数は未確認。','',
 '歌や声の演技を楽しむ英語学習者。訳語を見せる前に音で関係性を当ててもらう。',
 '真っ暗な画面で同じ人が英語で「Fine.」と三回。','どれが「もう話したくない」？',
 '同じ三音を、歯医者の受付、残業を頼む上司、元恋人からの着信画面に重ねて再生。',
 '字幕先出し版とリプレイ率を比較。音は自作。','声だけで意味は一意に決まらない。回答の割れを残す。'),
('loop','音楽 音源 ループ 受験 勉強 暗記 資格 司法書士 法律','sound',M,'relations','leisure-tt',
 'しかのこのこのここしたんたん',P+'000000913.000064643.html','短い反復を1時間耐久の動画に展開。','ABEMA発表のTikTok音源使用動画20億再生超。耐久動画単体の実績ではない。','',
 '休憩中の受験生。毎晩聞き慣れた勉強音を、異変を探す遊びにする。',
 '六法をめくる、ペンを置く、タイマーを押す。三拍を三周。四周目に一音だけ消える。',
 '勉強をやめたのは何周目？','引きの画で、本人は机に伏して寝ている。ページをめくっていたのは扇風機。',
 '無音でも分かる手元版と自作の音先行版で再視聴率を比較。','学習成果や合格率とは別。音なし視聴には視覚の手掛かりが要る。'),
('name','推し 推し活 友達 菓子 プレゼント 家族 コンビニ 婚活','short',H,'groups','shopping',
 '名前入りコアラのマーチ','https://www.lotte.co.jp/info/pdf/20241125134858.pdf','500種の名前から自分や身近な人を探す商品企画を再実施。','ロッテ発表。再実施は売上や拡散規模の証明ではない。','',
 '友人と買い物をする人。誰の名前を最初に取り分けるかで関係が見える。',
 '架空の名前札を二人で仕分ける。二人が同じ一枚を同時に押さえる。',
 '共通の推し？ それとも同じ人が好き？','二人のスマホに同時に「母」から着信。実は姉妹で、母の誕生日の飾りを作っていた。',
 '姉妹と先に明かす版と、答え直前の残存率を比較。','母と娘の関係が映像で伝わらなければ回収できない。'),
('nori','料理 グルメ 地方 土産 漫画 食品 コーヒー 商品紹介','short',S,'motives','use',
 '佐賀海苔主役祭り',P+'000000274.000018574.html','海苔を配役の中心に置いたマンガ動画を8作品公開。','佐賀県の公開本数。視聴効果は未確認。','',
 '商品を使う瞬間が気になる視聴者。脇役の側から撮って、使われなかった朝を描く。',
 '弁当箱の中から撮る。毎朝入ってくる卵焼きが、今日は目の前を素通りする。',
 '弁当を作るのをやめた？','カメラを引くと卒業式の朝。卵焼きは二人分、食卓でまだ湯気を立てている。',
 '商品全景で始める版と、同じ尺で保存率を比較。','卒業の手掛かりが必要。保存は購入と区別。')]
def select(q,norm,used):
    goal=norm(q['goal'])
    out=[]
    for key,tags,kind,file,section,ref,title,url,observed,result,proof,who,opening,choice,payoff,test,limit in CASES:
        uid='jp/'+key
        if {uid,ref}.intersection(q.get('exclude',[])): continue
        if q.get('mediaKind') and kind!=q['mediaKind']: continue
        hits=[t for t in tags.split() if norm(t) in goal]
        if not hits and norm(title) not in goal and uid not in goal and not q.get('mediaKind'): continue
        path=file+'-v0.1.json'
        data=json.loads((ROOT/path).read_text())
        row=next((x for x in data[section] if x['id']==ref),None)
        if not row: continue
        source=data.get('source') or data['sources']
        if isinstance(source,list): source=next(x for x in source if x['id']==row['sourceId'])
        elif file==M: source=source[row['source']]
        atlas=dict(file=path,release=data['release'],row=row,source=source,
                   context={k:data[k] for k in ('survey','cohorts','limitations','attribution') if k in data})
        out.append(dict(id=uid,kind=kind,matched=hits,atlas=atlas,title=title,url=url,observed=observed,
                        result=result,resultSource=proof or url,checked='2026-12-19',relation='analogy',
                        trial=dict(basis='fiction',audience=who,opening=opening,choice=choice,payoff=payoff,test=test,counter=limit)))
    return sorted(out,key=lambda x:(x['id'] in used,-len(x['matched'])))[:q.get('limit',3)]
