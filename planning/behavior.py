"""Public research findings. Scenarios are original hypotheses."""
STUDIES=[
 dict(id='relative-pay',tags='職場 会社 給料 収入 同僚 同期 比較 序列 嫉妬 転職 退職 仕事 評価',
      source='https://www.nber.org/programs-projects/projects-and-centers/7206-relative-pay-comparisons-workplace-field-evidence-effort-and-labor-supply',
      locator='Project Outcomes Statement, pay comparisons',
      observation='製造労働者を対象にした約1か月の実験。仲間より低賃金の職場を避けるために手放す収入の推定値は約9%。',
      limits='研究者による推定。日本の転職者への一般化や嫉妬という動機の確定はできない。',
      scene='転職先を二択で選ぶ。月32万と月30万。選んだ後で隣の同期の給料だけを開く。順に40万と28万。選び直せるなら？',
      alternative='差が不当と感じた可能性。仕事内容と勤続年数の違いを明かして再投票する。'),
 dict(id='door',tags='断れない 営業 友人 人間関係 依頼 体面 結婚 誘い 気まずい',
      source='https://www.nber.org/papers/w15629',locator='abstract, flyer treatments',
      observation='戸別募金の訪問時刻を事前に知らせると応答する世帯割合が10〜25%低下。拒否欄付きでは寄付が30%減少。',
      limits='米国の訪問募金での結果。友人からの誘いで同じ差が出るとは限らない。',
      scene='欠席ボタンを押すと幹事に電話がつながる同窓会の出欠フォーム。締切まであと十秒。どうする？',
      alternative='単に通話が面倒かもしれない。出席だけ電話になる版も試す。'),
 dict(id='entrance',tags='店舗 買い物 集客 接客 募金 声掛け 避ける 視線',
      source='https://www.nber.org/papers/w17648',locator='abstract, verbal solicitation',
      observation='スーパーで募金を口頭で頼むと寄付が増えた一方、呼び掛けを避ける行動が26.2〜32.6%。無言の条件では回避はわずか。',
      limits='募金実験での回避。一般店舗の購買率を示さない。',
      scene='売場の一番成績がいい店員を映す。カメラを引くと、店員に会わないよう遠回りする人の列が見える。',
      alternative='レジ混雑でも動線は変わる。左右を入れ替えて撮る。演出は再現と明記する。')]
def select(q,norm):
    goal=norm(q['goal'])
    candidates=[dict(s,matched=[t for t in s['tags'].split() if t in goal],sceneBasis='fiction',checked='2026-12-19')
                for s in STUDIES if s['id'] not in q.get('exclude',[])]
    return sorted(candidates,key=lambda x:-len(x['matched']))[:q.get('limit',3)]
