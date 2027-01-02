"""Public case references and original, untested executions."""
CASES = [
 dict(id='sketches', title='Dove / Real Beauty Sketches',
      url='https://www.guinnessworldrecords.com/world-records/most-viewed-online-video-advertisement',
      observed='同じ人について本人と他人の説明から別々に肖像を描いた。',
      outcome='2013-11-02時点で124,875,719再生。Guinness掲載のUnruly集計。',
      move='同じ対象を二人に別々に作らせ、誰がどれを作ったかを後まで隠す。',
      tags=['婚活','恋愛','プロフィール','自己紹介','就活','美容','自己評価','面接'],
      trial=dict(opening='婚活用の自己紹介を二枚出す。「どっちの人と会いたい？」',
                 choice='A「休日はカフェ巡り」 B「閉店する喫茶店の椅子を店主に頼んで一脚もらった」',
                 payoff='二枚を裏返すと同じ顔。Aは本人、Bは引っ越しを手伝った友達が書いた。最後に本人がその椅子に座っている。',
                 action='友達に「うちにある一番変な物は？」と聞き、答えを一行の紹介文にしてみる。',
                 test='同一人物だと最初に明かす版と、椅子が映るまでの到達率を比べる。')),
 dict(id='detour',title='Burger King / The Whopper Detour',
      url='https://www.oneclub.org/awards/theoneshow/-award/33060/the-whopper-detour/',
      observed='競合店から600フィート以内で1セントの注文を解禁し、自社店へ案内。',
      outcome='One Show 2019 応募側報告で9日間にアプリ150万DL超。大幅値引きあり。',
      move='普通なら離脱とみなす行動を、企画に参加できる条件へ反転する。',
      tags=['買い物','節約','価格','キーボード','高額','物販','購入','通販','ガジェット'],
      trial=dict(opening='レジに「買わずに帰った人だけ、明日の試打会に入れます」。',
                 choice='高級キーボードを諦めた三人が、普段使いの一台を持参。目隠しで自分の一台を当てられるか。',
                 payoff='全員の選択を固定してから覆いを外す。誰が何を選んでもそのまま映す。',
                 action='次回の持ち込み対決に、今使っている機種で応募してもらう。',
                 test='通常の試打会告知と、同じ表示数あたりの有効応募を比較。企画協力店が必要。')),
 dict(id='number',title='Swedish Tourist Association / The Swedish Number',
      url='https://www.oneclub.org/awards/theoneshow/-award/45242/the-swedish-number/',
      observed='外国から国の電話番号にかけると無作為に現地の参加者につながる。',
      outcome='One Show 2017 応募側報告で電話の受け手に34,000人超が登録。渡航者数とは別。',
      move='公式説明を、誰が出るかわからない当事者への一問に置き換える。',
      tags=['資格','司法書士','試験','英語','勉強','転職','仕事','進路','学校'],
      trial=dict(opening='「合格したらこの仕事を辞めますか？」受験生が、合格後の誰かにつながる電話を取る。',
                 choice='同意済みの合格者から一人を抽選。受験生は答えを紙に予想して伏せる。',
                 payoff='返事のあとで紙を開く。さらに合格翌日の予定表を本人に読み上げてもらう。結果は収録まで未定。',
                 action='次に合格者へ聞きたい一問を募集し、次回はその質問から始める。',
                 test='講師が同じ問いに答える版と、千再生あたりの質問投稿者数を比べる。'))
]

def ideas(q, norm):
    goal=norm(q['goal'])
    excluded=set(q.get('exclude',[]))
    out=[]
    for c in CASES:
        if c['id'] in excluded: continue
        keys=[t for t in c['tags']+[c['id'],c['title']] if norm(t) in goal]
        out.append(dict(c,matched=keys,fit='topic' if keys else 'analogy',
                        caution='公開記録の要約。通常作との比較なし。転用案は未実施。'))
    return sorted(out,key=lambda x:-len(x["matched"]))

def audit(draft, cards):
    missing=[k for k in ('opening','choice','payoff','action','test','change')
             if not isinstance(draft.get(k),str) or not draft[k].strip()]
    card=next((c for c in cards if c['id']==draft.get('case')),None)
    if not card: missing.append('case')
    issues=[]
    if not missing:
        values=[draft[k].strip() for k in ('opening','choice','payoff','action','test','change')]
        if any(v in ('仮','未定','なし','TODO','...','後で','テスト') for v in values):
            issues.append('placeholder')
        if len(set(values))!=len(values): issues.append('duplicate_fields')
        if values[0].endswith(('解説します','比較します','まとめました','を整理します')):
            issues.append('generic_opening')
        if card.get('trial',{}).get('id','').startswith('trial/'):
            if not any(x in values[4] for x in ('読了','回答','人数','件数','率','クリック','再生','視聴','到達','保存','完了')):
                issues.append('missing_metric')
            if not any(x in values[4] for x in ('比較','比べ','対照','対比','A/B')):
                issues.append('missing_control')
        if card.get('id','').startswith('transfer/'):
            if not any(x in values[4] for x in ('率','人数','件数','回数','クリック','再生','遷移','到達','完了','完視聴')):
                issues.append('missing_metric')
            if not any(x in values[4] for x in ('比較','比べ','対照','版','変え','変更','前後','差','対比')):
                issues.append('missing_control')
    return dict(status='revise' if missing or issues else 'structure_only',missing=missing,issues=issues)

def archive(q, rows, norm):
    """Only host-approved observations. No inference of organic reach."""
    goal=norm(q['goal'])
    excluded=set(q.get('exclude',[]))
    found=[]
    def eligible(r):
        return (r and r['id'] not in excluded and r['rights'] in ('cleared','internal')
                and r['owner'] in ('buzz','pool') and r['basis'] in ('observed','reported')
                and (r['owner']!='buzz' or (isinstance(r.get('receipt'),str) and r['receipt'].strip())))
    for r in rows.values():
        if not eligible(r) or not r.get('creative'): continue
        c=r['creative']
        tags=[t for t in c['tags'] if norm(t) in goal]
        item=dict(id=r['id'],title=c['title'],matched=tags,fit='topic' if tags else 'analogy',
                  observed=r['note'],move=c['move'],opening=c['opening'],payoff=c['payoff'],
                  locator=r['locator'],rev=r['rev'],family=r['family'],at=r['at'],limits=c['limits'],
                  comparison='unverified')
        b=rows.get(c.get('control'))
        if eligible(b) and b is not r and b['family']!=r['family'] and all(
                r.get(k) and r[k]==b.get(k) for k in ('metric','window','unit','creator','format','platform','basis')
                ) and all(type(x.get('value')) in (int,float) and x['value']>=0 for x in (r,b)):
            item.update(comparison='paired',control=b['id'],controlLocator=b['locator'],
                        controlRev=b['rev'],controlNote=b['note'],value=r['value'],baseline=b['value'],
                        metric=r['metric'],unit=r['unit'],window=r['window'],sourceBasis=r['basis'],
                        controlBasis=b['basis'],controlAt=b['at'],
                        comparisonLimit='単一対照比。広告・露出・因果の一致はこの比較では確認しない')
            if r['unit'] in ('%','rate'):
                item.update(denominator=r['denominator'],controlDenominator=b['denominator'])
            if b['value']>0: item['ratio']=round(r['value']/b['value'],2)
        found.append(item)
    used=set()
    result=[]
    for x in sorted(found,key=lambda x:(-len(x['matched']),x['comparison']!='paired',x['id'])):
        if x['family'] in used: continue
        used.add(x['family'])
        result.append(x)
    return result

CASES.extend([
    dict(id='mold',title='Burger King / Moldy Whopper',
         url='https://www.oneclub.org/awards/theoneshow/-award/36776/moldy-whopper/',
         observed='35日間でバーガーが傷む様子を早送りで見せた。',
         outcome='One Show 2020 応募資料で84億インプレッション。広告露出の内訳は未確認。',
         move='売る側が普段隠す劣化を定点撮影し、何を使ったか痕跡から当ててもらう。',
         tags=['文房具','消耗','経年','食品','習慣','継続','勉強法']),
    dict(id='book',title='The Female Company / The Tampon Book',
         url='https://www.oneclub.org/awards/theoneshow/-award/37594/the-tampon-book-a-book-against-tax-discrimination/',
         observed='ドイツの当時の品目別税率差を、タンポンを書籍に収める企画にした。',
         outcome='One Show 2020 Gold Pencil。視聴実績未確認。',
         move='制度上の分類のずれを、開封すると中身が予想と違う物体にする。',
         tags=['制度','税金','法律','出版','本屋','マナー','社会風刺']),
    dict(id='girl',title='State Street / Fearless Girl',
         url='https://www.oneclub.org/awards/theoneshow/-award/34050/fearless-girl/',
         observed='ウォール街の雄牛像に向かい合う位置に小さな少女像を置いた。',
         outcome='One Show 2019 Gold Pencil。集客数未確認。',
         move='権威の象徴を先に見せ、カメラを引いてその正面に立つ意外な相手を明かす。',
         tags=['権威','上司','会社','権力','格差','序列','反抗'])
])
