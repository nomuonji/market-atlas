"""Local, fail-closed market planning. Only trusted hosts provide evidence."""
import json, sys, sqlite3, unicodedata, re, os
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def check(ok):
    if not ok: raise ValueError('invalid')
def norm(s): return unicodedata.normalize('NFKC',s).casefold()
def demo():
    d=json.loads((ROOT.parent/'public/data/jp-human-motives-2024-26-v0.1.json').read_text())
    rows=[]
    for x in d['relations']:
        s=d['sources'][x['source']]
        rows.append(dict(id=x['id'],owner='atlas',rev=d['release'],locator=s['url']+' '+s['locator'],note=x['media']+' '+x['condition']+'。'+x['finding']+' '+s['base']+' '+s['period']+' '+d['attribution']+' '+d['limitations'],at=d['checkedAt'],family=x['source'],rights='cleared',basis='reported'))
    for id,note in [('open','同じ写真を、友人全員に見せる。'),('closed','同じ写真を、自分だけに保存する。')]:
        rows.append(dict(id=id,owner='trial',rev='1',locator='合成試作 '+id,note=note,at=d['checkedAt'],family=id,rights='cleared',basis='hypothesis'))
    doc=dict(records=rows,pairs=[dict(id='visibility',a='open',b='closed',difference='公開相手だけを変えた試作。反応は未測定。',limits='実際のヒット作との比較は未取得')],links=[dict(market='friends-'+m,pair='visibility',tags=['見栄','承認','友人','孤独','発信','人間関係','観客','SNS','体面'],scene='旅行先で撮った写真を投稿する直前',hypothesis='友達がいると周囲に示したい',alternative='一緒にいた人への連絡や写真共有が多い',counter='同行者への限定共有だけで投稿が続くなら、周囲への誇示という読みは弱い',probe='同行者だけに届く場合と、同行しなかった知人にも見える場合で、同じ写真を公開するか比較する',decision='利用時間から発信相手の違いへ焦点を移す',hook='旅行に行かなかった友達にも、集合写真を見せたいのはなぜ？') for m in ['x','ig']],frontier=[dict(topic='友人',revision=1,cursor='friends',next_question='誰が見ているかで投稿先を変えた同一人物の公開記録はあるか',next_source='公開範囲を切り替えた当事者の記録')])
    def contrast(name, markets, tags, scene, a, b, motive, alt, counter, probe, decision, hook):
        for suffix,text in [('1',a),('2',b)]:
            key=name+suffix
            rows.append(dict(id=key,owner='trial',rev='1',locator='合成試作 '+key,note=text,at=d['checkedAt'],family=key,rights='cleared',basis='hypothesis'))
        doc['pairs'].append(dict(id=name,a=name+'1',b=name+'2',difference=a+' ↔ '+b,limits='合成対照。反応未測定'))
        for m in markets:
            doc['links'].append(dict(market=m,pair=name,tags=tags.split(),scene=scene,hypothesis=motive,alternative=alt,counter=counter,probe=probe,decision=decision,hook=hook))
        doc['frontier'].append(dict(topic=tags.split()[0],revision=1,cursor=name,next_question=probe,next_source='条件が違う二つの行動を記した公開の一次資料'))
    contrast('rank',['people-ig','people-fb'],'嫉妬 比較 同級生 結婚 焦り 劣等感 近況 同窓会 友人 SNS Instagram',
        '同級生の結婚報告にお祝いを書いた直後','自分と同じ年に入社した友人の報告','一回り上の先輩の報告',
        '祝福しながら、自分だけが遅れていないか確かめたい','近しい人の式に誰が来たか知りたい',
        '相手の年齢に関係なく、共通の友人の写真にだけ戻るなら人間関係への関心で説明できる',
        '親しさを揃えた架空の二投稿で、年齢と出席者のどちらをもう一度見るか聞く',
        '祝福のコメントで終えず、その後に開き直した箇所を映す',
        '「おめでとう」を送ったあと、私はその子の生まれ年を確認した。')
    contrast('avoid',['leisure-tt','leisure-x','leisure-ig'],'先延ばし 暇つぶし 不安 逃避 TikTok SNS 仕事 失敗',
        '応募結果のメールを開く前に短い動画を見る','件名は「選考結果」','件名は「受付完了」',
        '落ちたと確定するまでの数分だけ、まだ受かった人間でいたい','通知が来る前から動画を流し見していた',
        'どちらの通知でも同じ時間だけ見続ければ結果への恐れという解釈は弱い',
        '同じ動画の途中で件名だけ変え、受信箱を開くまでの時間を同意のある試作で比べる',
        '動画の面白さよりも、画面の上に残った未読一件を見せる',
        '合否メールが届いてから、興味もない排水口の掃除動画を最後まで見た。')
    contrast('room',['news-x'],'世間 ニュース 炎上 正義 同調 孤立 職場 SNS',
        '会議前に話題の事件を検索する','先に元記事を読む','先に同僚の反応を読む',
        '意見を決める前に、ここで何を言うと浮くか知りたい','反応欄から一次資料を探している',
        '発言の機会がなくても出典リンクを同じ順で辿るなら情報収集で説明できる',
        '匿名回答と職場での記名回答で、元記事と周囲の意見のどちらを先に開くかを比べる',
        '事件の説明を後に回し、検索順を見せる',
        '記事を読む前に、部長がどっちに怒っているかを調べた。')
    return doc

def build(doc):
    db=sqlite3.connect(':memory:')
    db.executescript((ROOT/'schema.sql').read_text())
    rows={}; pairs={}; links={}
    with db:
        for r in doc['records']:
            i=r['id']
            check(r['owner'] in ('atlas','pool','buzz','trial','improvement'))
            check(i not in rows and all(isinstance(r[k],str) and r[k].strip() for k in ['id','rev','locator','family','note','at']))
            if 'creative' in r:
                c=r['creative']
                check(isinstance(c,dict) and isinstance(c['tags'],list) and all(isinstance(t,str) and t.strip() for t in c['tags']))
                check(all(isinstance(c[k],str) and c[k].strip() for k in ('title','opening','payoff','move','limits')))
                check(isinstance(c.get('control',''),str))
            rows[i]=r
            db.execute('insert into source values(?,?,?,?,?,?,?)',(i,r['owner'],r.get('key',i),r['rev'],r['locator'],r['family'],r['rights']))
            db.execute('insert into node values(?,?,?,?)',(i,'market' if r['owner']=='atlas' else 'artifact',i,i))
            if r.get('unit') in ('%','rate'): check(type(r.get('denominator')) is int and r['denominator']>0)
            if r.get('metric')=='revenue': check(r.get('payment')=='settled')
            db.execute('insert into observation values(?,?,?,?,?,?,?,?,?,?,?)',(i,i,i,r['at'],r['basis'],r['note'],*[r.get(k) for k in ['metric','value','unit','denominator','window']]))
        for p in doc['pairs']:
            check(p['difference'].strip() and p['limits'].strip())
            pairs[p['id']]=p
            db.execute('insert into comparison values(?,?,?,?,?)',tuple(p[k] for k in ['id','a','b','difference','limits']))
        for j,l in enumerate(doc['links']):
            check(rows[l['market']]['owner']=='atlas')
            for k in ['scene','hypothesis','alternative','counter','probe','decision','hook']: check(isinstance(l[k],str) and l[k].strip())
            check(l['hypothesis']!=l['alternative'])
            links[str(j)]=l
            db.execute("insert into link values(?,?,?,'analogy',NULL,?)",(str(j),l['market'],l['pair'],l['decision']))
        for f in doc.get('frontier',[]):
            db.execute('insert into frontier values(?,?,?,?,?,?)',tuple(f.get(k) for k in ['topic','revision','cursor','next_question','next_source','resume_when']))
    return db,rows,pairs,links
def run(q,doc):
    check(q['schema']==1 and q['mode'] in ['research','create','review'] and isinstance(q['goal'],str) and q['goal'].strip())
    if q['mode']=='review': check(q.get('originalRef'))
    limit=q.get('limit',3); check(type(limit)==int and 1<=limit<=20)
    from diffusion import select as find_diffusion
    solo,background=find_diffusion(q,norm,limit)
    if not q.get('purpose') and q.get('market')=='JP':
        extra,_=find_diffusion(dict(q,purpose='acquisition'),norm,limit)
        solo+= [x for x in extra if x.get('scope')=='acquisition' and x not in solo]
    targeted=norm(q['goal']) not in ('バズ','拡散','全件','個人','小規模','個人のバズ')
    legacy=targeted and not q.get('verifiedSolo') and 'maxFollowers' not in q
    acquisition=[r for r in solo if r.get('scope')=='acquisition']
    solo=[r for r in solo if r.get('scope')!='acquisition']
    diffusion=solo or (background if legacy and not acquisition else [])
    evidence={'acquisitionEvidence':acquisition,'individual':solo,'background':background,
              'individualStatus':'candidate' if solo else 'empty'}
    if q.get('purpose')=='diffusion':
        return dict(schema=1,mode=q['mode'],items=[],diffusion=diffusion,**evidence,
                    status='partial' if diffusion or acquisition else 'empty',
                    instruction='個人候補はindividualのみ。backgroundは補助。通常値がなければ倍率不明。testは未実施。再生数や公募件数を自然拡散率に換算しない。') 
    db,rows,pairs,links=build(doc)
    goal=norm(q['goal']); hits=[]; seen=set()
    def score(words):
        return sum(len(t) for t in set(map(norm,words)) if t and (t in goal or goal in t))
    query="""select l.id,l.market_obs,c.focal,c.control from link l join comparison c on c.id=l.pair"""
    for j,m,a,b in db.execute(query):
        l=links[j]; p=pairs[l['pair']]; refs=[rows[i] for i in [m,a,b]]
        if any(r['rights'] not in ('internal','cleared') or r['id'] in q.get('exclude',[]) for r in refs): continue
        rank=score([l['scene'],p['difference'],*l['tags'],*[r['note'] for r in refs]])
        if goal in map(norm,[m,a,b,p['id']]): rank+=10000
        if '婚活' in goal and '結婚' in l['tags']: rank+=2
        if not rank: continue
        gaps=[]
        if refs[0]['basis']=='counterexample': gaps.append('市場側は反例。支持材料に使わない')
        if any(r['basis'] in ('unknown','hypothesis') or r['owner']=='trial' for r in refs): gaps.append('仮説・試作を含む。現物での検証が必要')
        if rows[a]['family']==rows[b]['family']: gaps.append('同一出典系列。独立した比較は未確認')
        for r in refs:
            if r['owner']=='buzz' and not (isinstance(r.get('receipt'),str) and r['receipt'].strip()): gaps.append('取得証跡なし。ヒット扱い不可')
        if any(r.get('metric') for r in refs[1:]):
            if any(rows[a].get(k)!=rows[b].get(k) for k in ('metric','unit','window')) or any(r.get('value') is None for r in refs[1:]):
                gaps.append('計測条件が異なるか値が不足。倍率比較不可')
        item=dict(**l,refs=refs,comparison=p,gaps=gaps,relation='analogy')
        if q['mode']=='review': item['originalRef']=q['originalRef']
        hits.append((-rank,item))
    out=[]
    for _,item in sorted(hits,key=lambda h:h[0]):
        key=tuple(r['family'] for r in item['refs'])
        if key in seen: continue
        seen.add(key);out.append(item)
        if len(out)==limit: break
    result=dict(schema=1,mode=q['mode'],items=out,status='empty' if not out else 'partial' if any(i['gaps'] for i in out) else 'complete')
    if q['mode']=='research':
        result['resume']=[f for f in doc.get('frontier',[]) if score([f['topic'],f['next_question']])]
        result['candidates']=[r for r in rows.values() if not r.get('feed') and 'creative' not in r and r['rights'] in ('internal','cleared') and r['id'] not in q.get('exclude',[]) and score([r['id'],r['note']])][:limit]
        if not out and (result['resume'] or result['candidates']): result['status']='partial'
    if ('jpFilter' in q or q.get('market')=='JP' or q.get('mediaKind') or q.get('purpose')=='acquisition' or any(t in goal for t in ('集客','動画','投稿','コンテンツ','企画','ショート','バズ','音源','リール','画像','ライブ','gif','配信','音声','サムネ','静止画','ゲーム','街頭','写真'))):
        from creative import ideas, audit, archive
        project=q.get('project',goal)
        check(isinstance(project,str) and project.strip())
        last={e['case']:e for e in doc.get('decisions',[]) if norm(e['project'])==norm(project)}
        blocked={i for i,e in last.items() if e['verdict']=='reject'}
        used={i for i,e in last.items() if e['verdict']=='used'}
        search=dict(q,exclude=list(set(q.get('exclude',[])) | (blocked if q['mode']=='create' else set())))
        saved=archive(search,rows,norm)
        cards=saved+[c for c in ideas(search,norm) if c['id'] not in {x['id'] for x in saved}]
        cards=sorted(cards,key=lambda x:(x['id'] in used,x['fit']!='topic'))[:limit]
        for card in cards:
            if card['id'] in last: card['decision']=last[card['id']]
        result['project']=project
        result['creative']=cards
        from prototypes import select as select_prototypes
        result['prototypes']=select_prototypes(search,norm,used)
        from japan import select as japan_select
        from brief import compose
        local=japan_select(dict(search,limit=1000),norm,used)
        result['decisions']=compose(search,local,norm,used)
        for scene in result['decisions']:
            scene['measurements']=[m for m in doc.get('measurements',[]) if norm(m['project'])==norm(project) and m['trial']==scene['id']]
        if result['decisions']:
            first=result['decisions'][0]['parent']
            local.sort(key=lambda x:x['id']!=first)
        result['japan']=local[:limit]
        for case in result['japan']:
            case['measurements']=[m for m in doc.get('measurements',[]) if norm(m['project'])==norm(project) and m['trial']==case['trial']['id']]
        result['primary']=result['japan'][0]['id'] if result['japan'] else None
        from discovery import find
        discovery=find(search,norm,{x['id'] for x in result['decisions']},used)
        result['discovery']=discovery
        from media import select as select_media
        result['media']=select_media(doc,search,used,norm)
        from media import proposals
        result['adaptations']=proposals(doc,dict(search,allowedWorks=[x['id'] for x in result['japan']]),norm,used)
        from intake import signals
        from behavior import select
        result['behavior']=select(q,norm)
        result['signals']=signals(rows,q)
        result['marketStatus']=result['status']
        if cards or result['signals'] or result['behavior']: result['status']='partial'
        result['instruction']='日本向けはjapanを先に確認。空なら国内根拠不足と表示。海外は類推に限定。対象外の試作は流用せず、moveだけを依頼の場面へ移す。冒頭、予想、回収、参加、検証、元案からの変更と参照IDをdraftで再提出。'
        if any(discovery.values()):
            result['instruction']='discovery.scenesの行動と反例を先に確認。promotionsは広告・公式、draftsは未検証の創作、unclassifiedは要確認。原典確認前に一般化しない。primaryが空なら市場観測との接続は未確認。'
            result['status']='partial'
        if result['decisions']:
            result['instruction']='decisions の場面を優先し、視聴者に選ばせてから条件を変える。変化の理由は断定しない。'+result['instruction']
        result.update(evidence)
        from diffusion import scene_transfers, requirements
        rules=requirements(q,norm)
        if 'compose' in q:
            from composition import generate
            check(q.get('market')=='JP' and q.get('cut','auto')=='auto')
            trials=generate(search,norm,limit,used)
        else:
            trials=scene_transfers(search,norm,limit,used) if q.get('market')=='JP' else []
        from readings import readings, SPEC
        experiments=[]
        if 'compose' in q:
            for trial in trials:
                trial['reading']=SPEC['patterns'][trial['key']]
        elif q.get('market')=='JP' and q.get('cut','auto') in ('auto','all'):
            experiments=readings(search,norm,limit,used)
        result['sceneExperiments']=experiments
        for t in trials+experiments:
            t['measurements']=[m for m in doc.get('measurements',[]) if norm(m['project'])==norm(project) and m['trial']==t['id']]
            t['metric']='次行動完了'
        result['sceneTransfers']=trials
        result['productionFilter']=rules
        result['briefStatus']='candidate' if trials or experiments else 'no_matching_trial'
        if (trials or experiments) and result['status']=='empty': result['status']='partial'
        if 'draft' in q:
            refs=result['decisions']+cards+result['japan']+[x for x in result['media'] if x['basis']!='metadata']
            check(isinstance(q['draft'],dict))
            result['audit']=audit(q['draft'],trials+experiments+([] if any(rules.values()) else refs))
        if acquisition: result['status']='partial'
        result['diffusion']=diffusion
        result['instruction']='制作候補はsceneTransfersとsceneExperiments。後者は創作。choicesを選んでからclueを見せ、counterで別の可能性を確認する。空なら該当試作なし。他の資料は制作条件を未確認。referenceFit=analogyは他分野の類推。sceneTransfersは未検証の創作。referenceの観測と限界を読み、市場側の場面に合わせて改作する。個人の拡散はindividualの通常・突出・再試行を対照。集客はacquisitionEvidenceで初回と再訪、流入経路を確認。未記録は不明。販売数だけで拡散や新規獲得を判定しない。backgroundは補助。試作・体験談は拡散根拠に含めない。'+result['instruction']
    if q.get('market') == 'JP' and ('romanceScene' in q or any(t in goal for t in ('恋愛','恋人','婚活','交際','夫婦'))):
        from romance_audience import select as select_romance
        result['romanceAudience'] = select_romance(q)
    db.close()
    return result
if __name__=='__main__':
    try:
        path=os.getenv('PLANNING_SNAPSHOT')
        doc=json.loads(Path(path).read_text()) if path else demo()
        result=run(json.load(sys.stdin),doc)
        print(json.dumps(dict(result,source='host' if path else 'demo'),ensure_ascii=False))
    except OSError:
        print('{"status":"unavailable"}');sys.exit(3)
    except (ValueError,KeyError,TypeError,AttributeError,sqlite3.Error):
        print('{"status":"invalid"}');sys.exit(2)
