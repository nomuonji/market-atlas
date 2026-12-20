# 市場企画から競合を比較する

    echo '{"caseId":"wedding"}' | node planning/cli/main.mjs --edge

mystery / wedding / fiction は公開商品ページの2026-12-20確認時の表示。date は閲覧日。キャッシュの遅れあり。ココナラは商品別販売実績欄、他は商品説明・FAQ。0件から需要の有無は判断できない。通常の企画で得た planId と市場モデルの modelId を渡す。既存のニッチ事業30例のIDなら名称も返す。IDと記述の真偽は原典で別途確認する。

独自案ではcaseIdを省きedgeを入力。buyer, hook, cta, offer, channel, period, currency, advantageEvidence, reachSource, basis と到達人数reached、route (affiliate/direct) を指定。sources は data/edge.json 形式で追加。sameNeed は同じ購入理由を確認した場合だけ true。sameOffer は同等の成果と提供方法。sale/settled の正数か buyerReview を取引根拠とする。

同一期間・通貨の reward（帰属報酬か直販売上）, fees, cost, acquisition, minutes, hourly を指定。未知は省略。見送りと保留の理由を確認し、正式審査へ進んでも実利益や公開承認を意味しない。例として結婚新聞の販売だけを見ると卓別編集の需要を過大評価する。汎用カードとの比較後も卓別の追加支払は未知。