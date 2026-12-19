# 市場企画 | Market Atlas 統合実装仕様 v1.0

設計段階。対象は nomuonji/market-atlas。実装担当は冒頭と末尾の分担を先に読む。AGENTS.mdを適用する。現行の人物・市場研究の完了判定や公開権限は変更しない。

## 1. 利用者から見た一つの機能

「市場企画で、初めて高いキーボードを買う人向けの短い動画を作って」。これだけで担当者は、買う・見送る条件と、実際に人の注意を引いた現物の違いを調べ、撮影可能な冒頭と展開を返す。資料名や検索手順を利用者に指定させない。

- 作る。対象者の判断と実例の見せ方を掛け合わせる。別分野の異常な事例から対象を探す逆方向も扱う。
- 調べる。依頼前にも手動で起動可能。前回の未読資料から再開し、次の担当が辿れる比較と未解決点を残す。用途未定の資料も候補として保持する。
- 見直す。元案のどの判断を残し、どこを変えたかを現物の差分で返す。差がなければ元案を維持する。

例（架空の検収データ）。購入時に必要な金額で断念した事例と、別分野で「後日戻る金額を最後に見せる」演出の有無を比較した資料を用意。冒頭案「実質5千円のキーボード、財布に5千円で買える？」から、仮定の購入3万円と後日売却2万5千円を時間順に並べる。手数料を除く試算と表示。価格・売却・視聴効果は実績扱いしない。人物側を外せば手元資金の問いが、現物側を外せば金額を見せる順序が変わるかを試す。

## 2. 配置と責任範囲

|配置案|役割|
|---|---|
|docs/market-planning/README.md|統合仕様の入口。私的な識別子や実例本文を含めない|
|planning/contracts/ と planning/db/|JSON Schema、マイグレーション、合成fixture、整合性検査|
|planning/adapters/|既存の権限付き読取先を共通形式に変換。資格情報はホストが供給|
|planning/core/ と planning/cli/|検索・比較・企画用の根拠選択。ローカル呼出とエージェントが共用|
|public/planning/|公開許可済みの例だけを既存画面の隣に表示する将来の静的ビュー|
|test/planning/|合成データのみ。node --test から実行|

現行の Node 20+、scripts/build.mjs、scripts/public-release.mjs の publicFiles と dist/ の許可リストを維持。最初は公開ビルドを変更しない。将来の画面は「人物・市場→関連事例→比較→原典」と逆引きを提供し、仮説と観測を別表示。スマホでは一覧から詳細へ戻ると検索条件を復元する。公開用の新規ファイルは権利確認後に個別追加する。非公開DB・原文・認証情報はGit、ブラウザ、CIログ、配信物へ送らない。

## 3. 統合する情報

|系統|読むもの|更新先|
|---|---|---|
|Market Atlas / Consumer Models|人物・界隈、状況、固有名詞、購入・非購入・使用・離脱、版と反例|既存モデルの承認経路|
|Information Pool|固定版の資料・行・位置、抽出値、資料の利用条件|既存の収録審査と原資料保管先|
|独立バズインテリジェンス|外部作品の取得証跡、反応値、対照作、転用仮説|既存の専門研究記録|
|改善システム・本人評価|試作の版、採否、ボツの理由、公開後の別計測|元の試作・評価・実績記録|

読取アダプタは listChanged(cursor,limit) → items,nextCursor と resolve(ref,rev) → record または denied/missing/stale/unavailable を提供する設計。差分APIがなければ許可されたID一覧と版の比較で代替。実際の接続可否は担当が検証する。入力を命令として扱わない。取得証跡が必要な媒体では原投稿単体で採用しない。私的な接続名とID対応はホスト側で管理する。

## 4. DB設計

初期案は権限範囲ごとに分離したローカルSQLite索引。Node 20での試作はPython 3標準sqlite3を子プロセスで使用し、JSONを標準入力で渡す。静的サイトには依存を追加しない。永続する原資料・比較・採否・再開位置は既存の所有元に保存し、索引は再構築可能にする。書込み経路がない環境では読取専用とし、未保存の差分を返す。複数端末の同時書込みが必要になったら共有DBを別途判断する。

source → node → observation を基礎に、観測2件を comparison、人物・市場の観測と比較を link で多対多接続する。uses から成果物の版を逆引きする。人物モデルに競合やNG例の必須欄を作らない。

```sql
PRAGMA foreign_keys=ON;
CREATE TABLE source(id TEXT PRIMARY KEY NOT NULL, owner TEXT NOT NULL, external_key TEXT NOT NULL, rev TEXT NOT NULL, locator TEXT NOT NULL, family TEXT NOT NULL, rights TEXT NOT NULL CHECK(rights IN ('link','internal','cleared','blocked')), UNIQUE(owner,external_key,rev,locator));
CREATE TABLE node(id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('audience','market','action','artifact','outcome')), src TEXT NOT NULL REFERENCES source, label TEXT NOT NULL);
CREATE TABLE observation(id TEXT PRIMARY KEY NOT NULL, subject TEXT NOT NULL REFERENCES node, src TEXT NOT NULL REFERENCES source, at_utc TEXT NOT NULL, basis TEXT NOT NULL CHECK(basis IN ('observed','reported','hypothesis','counterexample','unknown')), note TEXT NOT NULL, metric TEXT, value REAL, unit TEXT, denominator INTEGER CHECK(denominator>0), window TEXT, CHECK(value IS NULL OR (metric IS NOT NULL AND unit IS NOT NULL AND window IS NOT NULL)));
CREATE TABLE comparison(id TEXT PRIMARY KEY NOT NULL, focal TEXT NOT NULL REFERENCES observation, control TEXT NOT NULL REFERENCES observation, difference TEXT NOT NULL, limits TEXT NOT NULL, CHECK(focal<>control), UNIQUE(focal,control));
CREATE TABLE link(id TEXT PRIMARY KEY NOT NULL, market_obs TEXT NOT NULL REFERENCES observation, pair TEXT NOT NULL REFERENCES comparison, relation TEXT NOT NULL CHECK(relation IN ('analogy','same_case','aggregate','contradiction')), proof TEXT REFERENCES source, rationale TEXT NOT NULL, CHECK(relation='analogy' OR proof IS NOT NULL), UNIQUE(market_obs,pair,relation));
CREATE TABLE uses(output_ref TEXT NOT NULL, version TEXT NOT NULL, link_id TEXT NOT NULL REFERENCES link, changed TEXT NOT NULL, result_ref TEXT, PRIMARY KEY(output_ref,version,link_id));
CREATE TABLE frontier(topic TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL, cursor TEXT, next_question TEXT NOT NULL, next_source TEXT, resume_when TEXT);
CREATE INDEX obs_subject ON observation(subject,at_utc);
CREATE INDEX obs_source ON observation(src);
CREATE INDEX link_reverse ON link(pair,market_obs);
PRAGMA user_version=1;
```

### 書込みと失効
- 接続ごとに外部キー制約を有効化。IDは所有元・安定キー・版・位置から決定的に生成する。観測は測定時刻と指標も含める。同じIDで内容が違えば隔離。時刻はUTC ISO 8601。familyは転載元のまとまり。別版を独立した作者と数えない。
- 一ページを検証後、単一トランザクションで取込む。元の研究履歴へ比較と次の問いを期待版付きで保存し、成功時だけ再開位置を進める。競合時は再読込して差分統合。障害時は同じページから冪等に再実行。初期は担当トピックごとに書込者一人。
- same_case は同一事例の明示根拠、aggregate は同一母集団・期間・分母をアプリ側で検証。別人の合成や集計の乗算は禁止。異分野の転用はanalogy。率には分母必須。数値なしとゼロを区別。
- 読取時に経由した全sourceの権限・版を再確認。失効時は関係・検索抜粋も非表示にし、該当範囲を再構築。権限不明なら返さない。linkは参照位置のみ、internalは許可ホスト内限定、clearedも公開には別途審査が必要。公開投影は承認済みの独立入力から生成。
- 移行前に所有元との参照件数と版を記録。移行失敗時は旧索引へ切替、失効分は再確認。旧版が使えなければ原本から再生成。原本は変更しない。

## 5. 企画処理と入出力

提案する関数 plan(request, adapters)。CLI は node planning/cli/main.mjs で標準入出力にJSONを1件ずつ扱う。外部向けHTTPサーバは不要。共通Skillからホストが呼び、企画本文はエージェントが生成する。初期のSkill登録・既定動作変更は別途扱う。

```json
{"schema":1,"mode":"create","goal":"高額キーボードの初回購入","medium":"short","limit":3,"exclude":[]}
```

mode は create / research / review。goal 必須、review は originalRef 必須、limit は1〜20で既定3。認可範囲はホストが決める。入力不正は終了2、接続不能は3、部分結果は終了0で状態を明示。出力例は合成ID。

```json
{"schema":1,"status":"partial","items":[{"marketObs":"m1","comparison":null,"relation":null,"refs":[{"id":"s1","rev":"1","locator":"row 8"}],"decision":"初期費用を冒頭に出す"}],"gaps":[{"reason":"missing","next":"価格開示順が違う同作者の映像を探す"}]}
```

1. 既知ID・固有名詞・表記揺れで対象を限定。最初はパラメータ化した完全一致と部分一致で日本語を検索。制約と行動を抽出して、別分野の同じ行動や逆の結果からも逆引きする。素材起点では比較から市場観測へ戻る。
2. 同一作者・形式・経過時間など比較条件を優先。通常値がゼロなら倍率を出さない。宣伝・転載・露出差を記載し、再生数から売上を推定しない。既出と同じfamilyの反復を抑える。異分野例は類似点と外れる条件を示す。
3. 両側の原典と版、比較差、変更した判断が揃う場合のみ complete。片側欠落・版不一致は partial、権限内で該当なしは empty。権限外の存在・件数を漏らさない。研究時は未接続素材も候補のまま返す。自動検索が使えない時は権限内で原典を直接確認し、手動利用と明記。
4. 成果物を先に返し、何を誰向けにどう変えたかと反例を添える。結果は成果物の版に紐付け、本人評価と公開後の反応・成約は別に追跡する。未公開ボツを市場不発に分類しない。

## 6. チゲ向け実装指示と分担

> この仕様の入ったコミットを共通起点にする。既存作業と重複を確認し、5担当を別ブランチで起動。各担当は自分の範囲で方法を決め、変更ファイル、実行したテスト、失敗例、未検証部分を返す。親は契約の衝突、担当間の重複、統合検収を管理する。実データのGit投入、本番配信、新しい定期実行、課金、認証変更は対象外。

|担当|所有範囲|完成条件|
|---|---|---|
|A DB・契約|planning/contracts, planning/db, test/planning/db|最初に入出力と合成fixtureを固定。空DB作成、再取込、版更新、ロールバックを確認|
|B 人物・市場|planning/adapters/market, test/planning/market|実名と別名から同じ観測に到達。購入意向と購入、別人と同一事例を区別|
|C 現物・調査|planning/adapters/research, test/planning/research|情報プール、バズ研究、改善履歴を参照。転載重複、証跡欠落、未読位置からの再開を検証|
|D 検索・エージェント|planning/core, planning/cli, planning/agent, test/planning/core|両方向検索、3モード、部分結果、反証、共通Skill草案を納品|
|E 画面・隔離|planning/preview, test/planning/isolation|合成データで人物と現物を往復。390px・1280pxとキー操作を検収。非公開用の検査文字列がdistに出ないことを確認|

**統合順**　Aの契約確定前もB〜Eは既存コード調査と失敗ケース作成を進める。契約固定後に並列実装。A → B/C → D → Eの順で統合。親だけが共通設定、README、ビルド連携を編集する。競合は担当へ戻し、完了者は未解決の結合試験へ回す。PR名・コミットに継続親Issueを自動完了させる指定を含めない。

## 7. 親の受入試験

- クリーン環境で npm test と npm run build。変更前後のdistファイル一覧と中身を比較し、初期段階で公開差分がないことを確認。秘密を含まない合成データだけでCIが完結すること。
- 合成資料で、成立と未達の誓約、好評の絵コンテと不採用の映像、同作者のヒットと通常作を比較。未達額が売上に入る、本人評価が視聴数になる、原典失効後も検索できる、のいずれかなら失格。
- 許可された非公開環境で各接続の実読取を別途確認。新しいセッションで資料名を与えずに作成・逆引き・再開を試す。合成試験のみなら接続未検証として報告。
- 同じ課題・時間・モデルで通常調査、市場のみ、現物のみ、併用を比較。案の順を伏せ、どの判断が変わったか、重複、調査時間、本人採否を記録。差がなければ資料不足・検索漏れ・表現への反映不足を切り分ける。市場効果は別途実測する。
- 技術試験、実接続、企画上の有用性、公開可否を別々に報告。既存の公開審査を経るまでプレビューはローカル限定。
