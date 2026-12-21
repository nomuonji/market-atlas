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

## 身近な物を残す企画をゼロから比較する

    echo '{"phase":"explore","input":{"scene":"実家の取り壊し","buyer":"実家を明け渡すきょうだい","prop":"台所の柱","loss":"毎朝そこを通るだけで家族の背の順が分かった感覚"}}' | node planning/cli/main.mjs --invent

場所・遺品・家の記録向け。場面、買い手、物、失う感覚のみ入力。痕跡・二人の記憶・経路の3方向は問いの出発点。価格・形式・訪問数は仮置き。物理的に不可能な案や対象外は除外し、他分野は既存draftを使う。
出力を保存し、後から同じCLIへ {"phase":"select","original":保存した出力,"history":[],"sources":[]} を送る。各資料はcompareと同形式に加えideaにdetail/duet/routeを指定。他案へ証拠を流用しない。forThisOffer:true は同じ提供内容への支払いを確認した場合のみ。historyには過去のideas要素を入れる。同一buyerとmechanismの完全一致を既出とし、言い換えは別途確認。investigateは次の調査対象で、採用順位ではない。nextがあれば市場モデル・企画原典・販売条件・実測を補い--edgeで検査する。

## 実取引から商売の工夫を調べる

需要発掘時は node planning/cli/main.mjs --motives で全件、末尾に「買い直し」「結婚式」「再注文」などを付けて絞り込む。複数語はAND。発明型では原案を保存した後に使う。observed は商品欄と購入者の記述の要約、interpretation は編集仮説。例えば遺影では葬儀直前の作成と法事前の作り直しで、探索時期も買い手の優先順位も変わる。出品者の発案経緯、獲得経路、利益は未確認。転載・同一動機の人数への換算はしない。

## 売り手が需要を発見した経緯

    node planning/cli/main.mjs --sellers
    node planning/cli/main.mjs --sellers 贈答 Reddit
    node planning/cli/main.mjs --sellers stage=profit

stage は inquiry（依頼）、usage（利用）、orders（注文）、sales（販売）、profit（利益）。複数条件はAND。前回の --motives は購入者側のまま。両者は別標本で、同じ客と見なさない。発想後の比較で、誰がどこで商品に出会ったか、開業前に必要だった資産と発見経路を読む。例として枕カバー初日販売は8年間の読者形成が先行している。初日の完売に近い結果だけで新規出店を推奨しない。初回客を特定できないケースで後の報道を初客の流入元に置き換えない。

## 同じ商品の売り文句と購入者の声

    node planning/cli/main.mjs --pairs
    node planning/cli/main.mjs --pairs 匿名
    node planning/cli/main.mjs --pairs 結婚式 原稿

promise は商品側の説明。buyer と contrast は同じ商品・サービスに対する別の声。contrast は不満に限らず別の用途や評価軸を含む。両方の掲載箇所と商品一致を確認し、implication の仮説を変える情報を探す。ランキングや割合の推計に使わない。例：匿名ギフトで送り主が分からない状態は、意図した匿名なら成功、署名の欠落なら失敗。

## 表紙制作で外注に移る条件と自作に戻る条件

    node planning/cli/main.mjs --cover-decisions Kindle
    node planning/cli/main.mjs --cover-decisions decision=outsource 同人

decision は当該制作時点の行動（outsource 外注、diy 自作、intent 意向のみ）。資料ごとの個別観測で、無料ツールの利用・費用ゼロを一律に仮定しない。implication は仮説。cost が null なら金額未確認。依頼予定の予算、制作総額、複数成果物の合算を単品成約額にしない。既刊の再投資と2冊目の自作を両方見て、次の発注が起きない条件も残す。

## 受注後の発送を誰に任せるか

    node planning/cli/main.mjs --fulfillment 繁忙期
    node planning/cli/main.mjs --fulfillment decision=return WMS

outsource は外注移行、retain は内製継続、return は内製復帰。繁忙期の置き場不足と直前受注を守る必要性では結論が逆になる。発送委託の終了後もソフトの供給元として残る場合がある。cost が null の場合は金額不明。国内需要や損益は未検証。
