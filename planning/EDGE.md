# 市場企画から競合を比較する

    echo '{"caseId":"wedding"}' | node planning/cli/main.mjs --edge

mystery / wedding / fiction は公開商品ページの2026-12-20確認時の表示。date は閲覧日。キャッシュの遅れあり。ココナラは商品別販売実績欄、他は商品説明・FAQ。0件から需要の有無は判断できない。通常の企画で得た planId と市場モデルの modelId を渡す。既存のニッチ事業30例のIDなら名称も返す。IDと記述の真偽は原典で別途確認する。

独自案ではcaseIdを省きedgeを入力。buyer, hook, cta, offer, channel, period, currency, advantageEvidence, reachSource, basis と到達人数reached、route (affiliate/direct) を指定。sources は data/edge.json 形式で追加。sameNeed は同じ購入理由を確認した場合だけ true。sameOffer は同等の成果と提供方法。sale/settled の正数か buyerReview を取引根拠とする。

同一期間・通貨の reward（帰属報酬か直販売上）, fees, cost, acquisition, minutes, hourly を指定。未知は省略。見送りと保留の理由を確認し、正式審査へ進んでも実利益や公開承認を意味しない。例として結婚新聞の販売だけを見ると卓別編集の需要を過大評価する。汎用カードとの比較後も卓別の追加支払は未知。

## 紹介先と購買根拠の照合

affiliate は offerUrl（省略時は offer）に商品直URLを指定。sources[].url は原典。レビュー別ページは対象型番を原典で確認した場合だけ productUrl に商品直URLを記録。計測リンクは使わない。utm_ 以外のクエリとフラグメントは保持する。evidence は同じ支払理由の取引が紹介先にもあれば target、別商品だけなら adjacent、なければ none。affiliate では target が必要。直接販売の仮説には隣接事例も利用できる。URL照合は原典の内容や入力者の判断の真偽を保証しない。

## 需要発明型（従来の需要発掘型は --edge のまま）

競合検索やASP閲覧より先に、場面・役割・小道具・言いにくい欲望・制約・冒頭・有料体験・対照・棄却条件を自分の言葉で作る。下の例は架空。初期の販売実績は不要。

    echo '{"phase":"draft","seed":{"scene":"倒産した秘密結社の再就職面接","role":"元戦闘員","prop":"職務経歴書","desire":"負け続けた年月を誰かに正当に評価してほしい","barrier":"敗北は実績欄に書けない","hook":"世界征服は未達ですが、部下の生還率は去年も100％でした。","paidExperience":"履歴書の裏に残る元部下の推薦状と、面接官が採用理由を書き直した赤字原稿を読む","control":"悪の組織の面白い求人票だけを読む","rejectIf":"同じ価格・流入条件で、推薦状を含む版の購入率が求人票版を上回らない"}}' | node planning/cli/main.mjs --invent

出力を既存研究記録に保存してから、3つの問いで派生案を考え、競合と購入者の声を調べる。再度 --invent に {"phase":"compare","draft":前段の出力,"sources":[]} を渡す。sources は上記仕様。購入者と共通する動機の根拠を bridge に記載。同等供給は sameOffer:true。比較結果は探索用に限る。保存時刻・根拠・原案の改変の有無は運用者が確認。以降は独立して --edge の全条件を適用し、隣接商品を自分の販売実績としない。
