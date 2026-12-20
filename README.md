# Sample Site

38件のサンプルサイトを、1つのリポジトリで管理します。ブラウザゲームは [sample-game](https://github.com/kenkenta51-max/sample-game) に移しました（一覧：https://kenkenta51-max.github.io/sample-game/ ）。

**公開URL:** https://kenkenta51-max.github.io/SAMPLE-site/

## サイトを更新する

1. `sites/<サイト名>/` のHTML・CSS・JavaScript・画像を編集します。
2. `python3 scripts/build.py` で公開用ファイルを生成します。
3. `python3 scripts/audit.py` で内部リンク・画像などの参照先を検査します。
4. `main` にpushするとGitHub Actionsがビルド・検査・GitHub Pagesへの公開を行います。

Python 3.12以降を推奨します。外部パッケージやnpmのインストールは不要です。

## 構成

- `sites/`: サイト別の制作ファイル。元のREADME・制作資料・設定も保存しています。
- `sites.json`: サイト一覧、移行元リポジトリ、コピー時点のコミット、旧公開URL。
- `web/index.html`: サイト一覧ページのテンプレート。
- `scripts/build.py`: 公開用ファイルの生成。
- `scripts/audit.py`: 公開用HTML・CSSのローカル参照先検査。
- `.github/workflows/pages.yml`: ビルド・検査・公開の自動処理。
- `dist/`: 自動生成される公開用ファイル。Gitには登録しません。

`sites/` 内に残した旧 `.github/workflows/` は資料として保存したもので、自動実行されません。各サイトの旧READMEに記載されたURL・公開手順より、このREADMEを優先してください。

## ローカルプレビュー

```sh
python3 scripts/build.py
python3 scripts/audit.py
mkdir -p .preview
ln -s ../dist .preview/SAMPLE-site
python3 -m http.server 8000 --directory .preview
```

http://localhost:8000/SAMPLE-site/ を開きます。2回目以降、シンボリックリンクの作成は不要です。`.preview/` はGitの対象外です。

## 公開設定

GitHubの Settings → Pages → Build and deployment → Source で **GitHub Actions** を選択します。公開ワークフローを実行すると、一覧ページと全35サイトが1つのPagesサイトとして公開されます。

サイトの公開URLは `https://kenkenta51-max.github.io/SAMPLE-site/sites/<サイト名>/` です。

Amiは `sites/ami-hair-atelier/dist/` を公開対象にし、診断・料金計算・デモ予約を含む完成済みファイルをそのまま使います。

KURAHAUSは既存の公開用ビルドを再利用し、新しいURLに合わせてリンク・canonical・サイトマップを生成します。架空サイトの注記とデモフォームの挙動を保っています。PINK CRATERとVOID DEPT.には、検証で見つかった表示・操作上の不具合を各1か所修正しています。詳細は `MIGRATION.md` を参照してください。

## 移行の範囲

HTML中心の16件を対象とし、Vite製の `hair-shindan`・`monster-trail`、Next.js製の `hokuriku-seimitsu-techno` は含みません。

元リポジトリのファイルをコピーしたスナップショットです。過去のGit履歴・Issue・PRは統合していません。元のリポジトリ・既存公開サイトは変更・削除していません。

元リポジトリ名が `-` のサイトは、管理しやすいよう `sites/ao-works/` に配置しています。`hoshi-catch-game` は移行元がアーカイブ済みですが、読み取り・コピーには問題ありません。

## 新しいサイトを追加する

`sites/` にサイトフォルダを追加し、`sites.json` に情報を追記してください。ルート相対URLや専用ビルドを使うサイトは、公開パスへの対応を先に行ってください。一覧ページの件数表記も更新します。

## 検証

実施結果・残っている制約は `MIGRATION.md` に記載します。

## MIRAI CODE LABの追加

`sites/mirai-code-lab/` に完成版LPを追加しています。FV・01〜09の全セクション、FAQ、動作デモ、体験案内を含みます。予約送信は行いません。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/mirai-code-lab/

04〜09のデザイン案は`designs.html`から確認できます。画像6枚のZIPはビルド時に生成します。

## FLOAT WASHの追加

`sites/float-wash/` に、宇宙をテーマにした架空のコインランドリーの完成版を追加しています。スクロールに連動するFV、タップでの自動演出、洗濯コースのデモ、FAQ、料金の試算を含みます。写真・CSS・JavaScriptを1つのHTMLに内包しています。実際の予約・決済は行いません。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/float-wash/

## Big burger Diner の追加

`sites/big-burger-diner/` に、アメリカンダイナー風のハンバーガー店LPとモバイルオーダーを追加しています。FVはスクロールに合わせて120枚の連番画像（`assets/frames/`）をcanvasで再生し、バーガーが分解・合体します。お店の紹介・味のこだわり・メニュー（サイズ／トッピング／セットのカスタマイズ、カート、注文確認〜完了）・アクセスを含みます。Canvaのメニュー表をもとに制作し、注文・決済はデモ、住所などの店舗情報は仮のものです。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/big-burger-diner/

## MELUA CLINICの追加

`sites/melua-clinic/` に架空の医療脱毛クリニックの完成版LPを追加しました。FVから最終予約CTAまで、料金プラン切り替え・自然な産毛による肌比較スライダー・FAQを含みます。予約はデモ表示です。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/melua-clinic/

## Pantry Matchaの追加

`sites/pantry-matcha/` に、抹茶カフェ「Pantry Matcha」のモバイルオーダーを追加しました。Canvaのメニュー表と店舗写真をもとに制作しています。FVは商品写真が入れ替わるネオンライム×ホットピンクのポスター風デザインで、スワイプで切り替わるギャラリー、サイズ・ミルク・濃さ・甘さ・氷・トッピングのカスタマイズ（選択内容に合わせて商品画像と価格が変化）、カート追加のアニメーション、注文確認〜完了画面を含みます。トッピング画像はCanvaのAI画像生成で作成しました。注文・決済はデモで、価格・店舗情報は仮のものです。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/pantry-matcha/

## 時の雫の追加

`sites/toki-no-shizuku/` に、ゼルダの伝説 時のオカリナの世界観から着想した架空のドリンクショップ「時の雫」を追加しています。ローディングのトライフォース、妖精のカーソル、宝箱のカート演出（空きビン4本まで）、スクロールで変わる昼夜とBGM、オカリナで開く裏メニューを含みます。画像はすべて生成画像で、BGM・効果音はブラウザ内で合成するオリジナルです。実際の注文・決済は行いません。非公式のファン制作です。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/toki-no-shizuku/

## ひだまりベーカリーの追加

`sites/hidamari-bakery/` に、架空のパン屋さん「ひだまりベーカリー」の3Dスクロールサイトを追加しています。Canvaのパンメニュー（黄×グレーのオーニング、テラコッタ色の文字、水彩のパン10種）をもとに、ポップなローポリのミニチュアの町として3Dで作り直しました。スクロールに合わせて、夜明け前の製粉所 → 小麦粉トラックの走行（カメラが追従） → 生地をこねる → オーブンでふくらむ → 焼きたてを並べる → シャッターが上がって開店 → カメラが引いてロゴ表示、と進みます。夜から朝へ空の色と時計も変わります。

React Three Fiber・Three.js・GSAP（ScrollTrigger）で制作しています。ソースは `app/`、公開用のビルド済みファイルは `dist/` です。パンや建物はすべてコードで作った3Dモデルで、メニュー・人気No.1・こだわり・SNS欄の写真は、Codex（ChatGPTログイン）の画像生成で作ったリアルなパン写真です（`app/public/menu/`・`app/public/photos/`）。店舗情報・価格はサンプルです。

ストーリーの後には、メニュー・人気No.1（白熊パンの写真と揺れる木の吊り看板）・焼きあがり時間（3Dの木の看板。今の時刻からつぎの焼きあがりを表示）・こだわり（風車と麦畑と牛の3Dジオラマ＋4項目の写真）・お知らせ（コルクボード）・アクセス（駅からの3D立体マップ）・SNSを続けています。3Dの小さなシーンは画面に入ったときだけ描画し、FVの3Dはストーリーを過ぎると描画を止めます。

再ビルド: `cd sites/hidamari-bakery/app && npm install && npm run build`（`../dist/` に出力）

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/hidamari-bakery/

## 振袖 咲日 — SAKUHI の追加

`sites/sakuhi-furisode/index.html` に架空の振袖アトリエを追加しました。トップ・振袖コレクション・6着の詳細・プラン一覧と3つの詳細・撮影・ブランド・店舗・FAQ・プライバシー・相談予約デモまで、画像・CSS・JavaScriptを1つのHTMLに内包しています。生成画像を使用し、花びら、回転、スクロール連動、背景色切り替えを実装。お気に入り・絞り込み・料金試算も利用できます。実際の送信・予約は行いません。


## ポッケ放課後クラブの追加

`sites/pokke-after-school/index.html` に、架空の児童クラブを追加しました。TOP、クラブ紹介、あそびと一日、施設と安心、入会案内、4件の記事、見学フォーム、プライバシーを含みます。初期表示で全画面を覆う黄色い扉が、スクロール・タップで開いてサイトが現れます。画像・CSS・JavaScriptを1つのHTMLに内包し、スマートフォンと動きの軽減設定に対応しています。実際の募集・予約・データ送信は行いません。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/pokke-after-school/

JavaScript構文・82項目の機能検査・コレクションのビルドとローカル参照監査を実施。ブラウザ環境の接続エラーにより、実機表示の確認は未完了です。


ポッケの制作データ一式： https://kenkenta51-max.github.io/SAMPLE-site/sites/pokke-after-school/download.html
単体HTML・編集用ソース・生成画像の原寸データ・仕様書・再構築ツールをZIPに収録しています。

## ほりほりダイブの追加

`sites/horihori-dive/index.html` に、ブロックの世界を掘って、集めて、クラフトしながら地下300mの「おうさまブロック」を目指す、スマホ向けの3Dゲーム「ほりほりダイブ」を追加しました。小学生でも遊べるよう、文字はひらがな中心で、操作は ◀ ▲ ▼ ▶ の4つのボタンとホットバーのタップだけにしています。

- **掘る：** ボタンを長押しすると腕を振り続け、ヒビが10段階で広がってブロックが割れます。硬いブロックほど時間がかかります。
- **アイテム：** 割ったブロックは回転するアイテムになって落ち、近づくと吸い込まれて画面下のホットバー（9マス）に入ります。
- **クラフト：** 「つくる」から、ツルハシ（木・石・鉄・ダイヤ）、たいまつ、はしご、ごちそうパン、きんのりんごを作れます。道具はそのプレイ限りです。
- **たいまつとはしご：** たいまつは壁に置くと周りを照らし、敵が湧きにくくなります。はしごを置くと ▲ で登れます。
- **明るさ：** マスごとに明るさを計算し、たいまつ・溶岩・光るブロック・キャラのライトの光が広がります。
- **地層：** 深さに応じて、土 → 石 → 氷の洞窟 → キノコの洞窟 → 水晶の洞窟 → 溶岩の層と景色が変わります。
- **古い坑道と宝箱：** ときどき木で組まれた坑道が現れ、宝箱からいろいろなアイテムが出ます。
- **敵（7種類、すべてオリジナルデザイン）：** コウモリン、クモスケ、ホネボーン、ゆきんこ、キノコン、クリスタン、ひのたまん。
- **連鎖崩れ：** 砂・粉雪・灰がまとめて崩れるとボーナスの💎がもらえます。
- **ずかん：** 見つけたブロックと敵が登録されます。
- **ゴール：** 300mのおうさまブロックを掘るとクリアです。そのまま記録への挑戦を続けることもできます。
- **おみせ：** 集めた💎で、ハートの追加、おなかが減りにくくなるアイテム、ライトの強化、スタートセット、見た目違いの仲間キャラ6人を買えます。記録と💎はブラウザに保存されます。

キャラクター・ブロック・敵・地形はすべて、Three.js（`vendor/` に同梱、MITライセンス）を使ってコードで作ったオリジナルです。ドット絵はcanvasで、効果音はWeb Audioで生成しています。PCでは矢印キーで移動、1〜9キーでホットバー、Cキーでクラフトを開けます。

公開URL: https://kenkenta51-max.github.io/sample-game/games/horihori-dive/

## ぷかぷか島のスターしずく（3Dアクション体験版）の追加

`sites/pukapuka-island/` に、空にうかぶ島をジャンプでわたるオリジナルの3Dアクションゲームの体験版を追加しました。React・Three.js・React Three Fiberで作り、PCとスマートフォン（画面上のスティックとボタン）で遊べます。島3つ、2段ジャンプ、動く足場・くずれる足場・バネ・回転床、踏んで倒す敵と避ける敵、チェックポイント、ヒント会話、クリア演出を含みます。

キャラは仮モデルです。Tripoなどで作ったGLBを `models/` に置くと自動で差し替わります。キャラ設定・Tripo用プロンプト・差し替え手順は `sites/pukapuka-island/README.md` にまとめています。

ソースは `sites/pukapuka-island/app/`、公開用ビルドは `sites/pukapuka-island/dist/` です（`cd sites/pukapuka-island/app && npm install && npm run build` で再ビルド）。

公開URL: https://kenkenta51-max.github.io/sample-game/games/pukapuka-island/

## つむぎテラス（3Dショッピングモール フロアガイド）の追加

`sites/tsumugi-terrace/` に、駅前にある架空のショッピングモール「つむぎテラス」の3Dフロアガイドを追加しました。Three.jsで作っています。フロアを選ぶと上の階と屋根が持ち上がって消え、店内が見えます。

- 店舗をクリックすると、写真・営業時間付きのカードが開きます
- 「ベビーカーで行くルート」を押すと、南口からエレベーター経由でお店までの道が光ります（上下の階をまたいで表示）
- セール中・授乳室・多目的トイレ・テナント募集で絞り込めます
- 屋上庭園・駐車場の空き（北口にいちばん近い空き）・ストリートの各ビューがあります

店舗写真32枚は、Geminiの画像生成モデル（Nano Banana Pro）で作ったイメージです。three.jsは `vendor/` に同梱しているため、ビルドは不要です。

3Dの見た目は、無料で使える素材を組み合わせています。

- 車は Khronos glTF Sample Assets のモデル（CC BY 4.0）、歩く人は Quaternius のモデル（CC0）です
- 街灯・ベンチ・植栽、レンガや路面の質感、夜景の環境光は Poly Haven（CC0）です
- 建物の窓には、店舗写真を並べた帯（`img/win/`）を貼っています
- 右上の「ミニチュア」で、画面の上下をぼかしたジオラマ風の表示を切り替えます（最初からオン）
- 「雨」で、雨と濡れた路面の映り込みを切り替えます
- 「夜／昼」で、夜景と昼の表示を切り替えます
- 屋上・駐車場・ストリートのピン（芝生広場、手ぶらBBQ、バス停など）と、授乳室などの設備のピンを押すと、店舗と同じカードが開きます。スポットの内容は `data.js` の `SPOTS` で編集できます
- スマホでは、影・映り込み・人数を減らした軽量設定で動きます

クレジットは `credits.html`（元は `CREDITS.md`）にまとめています。

`?demo=1` を付けると自動デモが流れます（`?demo=short` は15秒版）。`?capture=1` は、1コマずつ書き出す録画用のモードです。店舗データは `data.js` で編集できます。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/tsumugi-terrace/

## TOGI RUNNING の追加

`sites/togi-running/` に、架空のスニーカーブランド「TOGI（トギ）」のブランドサイトを追加しました。添付のプロモーション動画（赤いトレイルランシューズ、赤×白×グレーの斜めバー、「どこまでも走り続けられる快適さ。」「研ぎ澄まされた、その機能美。」「さあ、走り出そう。」）をデザインと原稿のもとにしています。

FVは 21st.dev の `sneaker-product-hero`（`app/src/components/ui/sneaker-product-hero.tsx`）で、色を選ぶと靴が入れ替わり、サイズごとの在庫・レビュー数、ギャラリー、長押しルーペ、カート追加が動きます。続けて、コンセプト、3つの場面（大自然・街でカフェ・夕焼けラン）を写真で見せるシーン、番号をタップして切り替えるテクノロジー解説、性能チャートと仕様表、3色のラインナップ、レビュー、サイズガイド、ブランドストーリー、FAQ、最終CTAを置いています。カートの中身は右上のドロワーで確認できます。

React 19・TypeScript・Tailwind CSS v4・GSAP・lucide-react（shadcn のディレクトリ構成）で制作しています。ソースは `app/`、公開用のビルド済みファイルは `dist/` です。動画の靴は2足組・斜め向きで文字が重なっていたため、同じ意匠の商品写真（3色×2アングル）とイメージ写真をCanvaのAI画像生成で作り直しました。商品・価格・数値・レビューはすべて架空で、注文・決済・メール送信は行いません。

再ビルド: `cd sites/togi-running/app && npm install && npm run build`（`../dist/` に出力）

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/togi-running/

## ファラオの墓荒らし（3Dランゲーム試作）の追加

`sites/hakaarashi/` に、ピラミッドの奥へ走って宝を集め、生きて外へ出た分だけが自分の物になる、スマホ向けの3Dランゲームの試作を追加しました。対象は中高生〜大人です。

- **操作：** 左右スワイプでよける、上でジャンプ、下で前転。曲がり角では曲がる方向へスワイプ。PCは矢印キー。
- **かけひき：** 深い階ほど宝は高価ですが、袋が重いほど呪いが追いつきます。「引き返す」を押して出口まで戻れた分だけ持ち帰れます。
- **障害物と敵：** 人型棺・アヌビス像・カノプス壺・大壺、トゲ、梁、転がる岩、穴、黄金の番兵、霊、スカラベの群れ。
- **道具屋：** 持ち帰った宝で、軽い袋・聖なる松明・守りのスカラベを強化できます。記録はブラウザに保存されます。

Three.js r128（`vendor/` に同梱、MIT）で制作しています。人物と動きは Quaternius の Universal Animation Library（CC0）、金貨・トゲ・松明は KayKit Dungeon Remastered（CC0）です。床・壁・柱の模様と、エジプト風の小物（正面の写真を輪郭どおりの立体に貼ったもの）は、Codexの画像生成で作りました。出どころは `sites/hakaarashi/CREDITS.txt` にあります。

スクリプトは `index.html` に内包しています。PC上の画面で表示と動作を確認しました。スマホ実機での軽さ・操作感は未確認です。

公開URL: https://kenkenta51-max.github.io/sample-game/games/hakaarashi/

## 翠雨 SUIU の追加

`sites/suiu-matcha/` に、架空の抹茶菓子ブランドのサイトを追加しています。Canvaの抹茶ポスターと動画をもとに、FVでは抹茶の粒子が降って「抹茶」の文字になり、スクロールでポスターが組み上がります。構成・原稿・演出の説明は `sites/suiu-matcha/README.md` にあります。写真はAI生成、商品・店舗情報は仮のものです。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/suiu-matcha/

## DOODLE & DOUGH の追加

`sites/doodle-and-dough/` に、子どものクレヨンの落書きから生まれた架空のドーナツ＆ジュース店のサイトを追加しています。落書きが本物のドーナツに変わるFV動画、味の切り替え、トッピングが降るカスタマイズ、ジュースの追加、箱詰めとカート、落書きと本物の比較、デモ注文を含みます。注文・決済・送信は行いません。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/doodle-and-dough/

## 4リポジトリの統合（2026年12月4日）

次のリポジトリの内容を、サイトごとのフォルダとして追加しました。元のリポジトリと公開中のサイトは変更していません。移行元のコミットは `sites.json` に記録しています。

| 移行元 | 追加先 |
|---|---|
| `claude-code-original-WEBsite`（`main`ブランチ） | `sites/marumasu-town/`・`sites/east-christmas/`・`sites/izakaya-rokushoukai/`・`sites/hyrule-market/` |
| `tsumugi-recruit` | `sites/tsumugi-recruit/` |
| `monster-trail` | `sites/monster-trail/`（ソースは `app/`、公開用ビルドは `dist/`） |
| `kurahaus-sample` | 統合済み（`sites/kurahaus-sample/`、最新コミットと同じ内容） |

MONSTER TRAILはViteで制作しています。再ビルド: `cd sites/monster-trail/app && npm ci && npm test && npx vite build --outDir ../dist --emptyOutDir`

公開URL:
- https://kenkenta51-max.github.io/SAMPLE-site/sites/marumasu-town/
- https://kenkenta51-max.github.io/SAMPLE-site/sites/east-christmas/
- https://kenkenta51-max.github.io/SAMPLE-site/sites/izakaya-rokushoukai/
- https://kenkenta51-max.github.io/SAMPLE-site/sites/hyrule-market/
- https://kenkenta51-max.github.io/SAMPLE-site/sites/tsumugi-recruit/
- https://kenkenta51-max.github.io/sample-game/games/monster-trail/

## AURORA SLEIGHの追加

`sites/aurora-sleigh/index.html` に、トナカイのソリで夜空を滑空し、雪の村の煙突にプレゼントを届けるオリジナルの3Dブラウザゲームを追加しました。Three.jsで1つのHTMLに収めています。

- 操作：PCはマウス／矢印キー（WASD）で上下左右、スペース／クリックで投下。スマホはドラッグで操作、タップか🎁ボタンで投下。下を向くと加速、上を向くと減速します。
- 世界：家・煙突・木・雪雲はコードで手続き生成し、無限に続きます。空のオーロラはシェーダーで揺らめかせています。雪雲ゾーンでは霧が濃くなり、オーロラの輪をくぐるとブーストします。
- 演出：着地予測マーカー（煙突に入る位置で緑に変化）、「NICE DROP!」「×3 CHAIN!」、UnrealBloomPassの発光、ブースト時の画角拡大とスピード線、雪のパーティクル。効果音はブラウザ内で合成しています。
- 制限時間は90秒です。ベストスコアはブラウザに保存します。

公開URL: https://kenkenta51-max.github.io/sample-game/games/aurora-sleigh/
## DOODLE & DOUGH の追加

`sites/doodle-and-dough/` に、子どものクレヨンの落書きから生まれた架空のドーナツ＆ジュース店のサイトを追加しています。落書きが本物のドーナツに変わるFV動画、味の切り替え、トッピングが降るカスタマイズ、ジュースの追加、箱詰めとカート、落書きと本物の比較、デモ注文を含みます。注文・決済・送信は行いません。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/doodle-and-dough/

## 4リポジトリの統合（2026年12月4日）

次のリポジトリの内容を、サイトごとのフォルダとして追加しました。元のリポジトリと公開中のサイトは変更していません。移行元のコミットは `sites.json` に記録しています。

| 移行元 | 追加先 |
|---|---|
| `claude-code-original-WEBsite`（`main`ブランチ） | `sites/marumasu-town/`・`sites/east-christmas/`・`sites/izakaya-rokushoukai/`・`sites/hyrule-market/` |
| `tsumugi-recruit` | `sites/tsumugi-recruit/` |
| `monster-trail` | `sites/monster-trail/`（ソースは `app/`、公開用ビルドは `dist/`） |
| `kurahaus-sample` | 統合済み（`sites/kurahaus-sample/`、最新コミットと同じ内容） |

MONSTER TRAILはViteで制作しています。再ビルド: `cd sites/monster-trail/app && npm ci && npm test && npx vite build --outDir ../dist --emptyOutDir`

公開URL:
- https://kenkenta51-max.github.io/SAMPLE-site/sites/marumasu-town/
- https://kenkenta51-max.github.io/SAMPLE-site/sites/east-christmas/
- https://kenkenta51-max.github.io/SAMPLE-site/sites/izakaya-rokushoukai/
- https://kenkenta51-max.github.io/SAMPLE-site/sites/hyrule-market/
- https://kenkenta51-max.github.io/SAMPLE-site/sites/tsumugi-recruit/
- https://kenkenta51-max.github.io/sample-game/games/monster-trail/

## JINGLE ROUTEの追加

`sites/jingle-route/index.html` に、サンタがクリスマスの町を走ってプレゼントを配達するオリジナルの3Dランゲームを追加しました。Three.js（`sites/jingle-route/vendor/three/` に同梱）で作り、イメージ図（`sites/jingle-route/images/`）を見本にしています。

- 操作：PCは←→でレーン移動、↑でジャンプ、↓で急降下、スペースでプレゼントを投げる。スマホはスワイプで移動・ジャンプ、🎁ボタンで投げる。
- ゲーム性：光る配達ゾーンの家の前でプレゼントを投げるとGOOD、ドアの正面ならPERFECT。連続成功でコンボ倍率が上がります。雪だるま・ソリ・雪の山などの障害物はジャンプかレーン移動でよけ、ジャンプ台で大ジャンプ。ハートは3つ、袋の中のプレゼントは道で拾って補充します。
- 町：雪の住宅街 → クリスマスマーケット → お菓子の路地 → 光の大通りと、進むほど町並みが変わり、スピードも上がります。20個配達すると巨大ツリーの広場でフィナーレです。
- 建物：コテージ、塔の家、パン屋、時計台、三階建てタウンハウス、ログハウス、木組みの家、お菓子の家の8タイプをコードで組み立てています。どの家も屋根に厚い雪としずく状の雪、玄関にリースとランプが付きます。壁・屋根・ドアの色、窓の形（アーチ・四角・丸）、電飾の有無はランダムです。マーケットはパン屋が多め、お菓子の路地はお菓子の家だけになります。`?gallery` を付けて開くと、全タイプを1軒ずつ見られます（https://kenkenta51-max.github.io/sample-game/games/jingle-route/?gallery ）。
- 演出：UnrealBloomPassによる窓と電飾の発光、オーロラの空、雪、スピード線、PERFECT!／COMBO!のポップアップ。効果音はブラウザ内で合成しています。制限時間は120秒で、ベストスコアはブラウザに保存します。

公開URL: https://kenkenta51-max.github.io/sample-game/games/jingle-route/

## ブラウザゲームを Sample Game へ移動

ゲーム8作品（お星さまキャッチ、MOSTO はじめての接客、ほりほりダイブ、ぷかぷか島のスターしずく、ファラオの墓荒らし、MONSTER TRAIL、AURORA SLEIGH、JINGLE ROUTE）を、ゲーム専用のリポジトリ [kenkenta51-max/sample-game](https://github.com/kenkenta51-max/sample-game) に移しました。

- 一覧ページ：https://kenkenta51-max.github.io/sample-game/
- 各ゲーム：`https://kenkenta51-max.github.io/sample-game/games/<名前>/`
- このリポジトリの `sites/<名前>/` からは削除しました。上の各節にある `sites/<名前>/` の説明は移動前の記録です。ファイルは sample-game の `games/<名前>/`（ビルドするゲームのソースは `sources/<名前>/`）にあります。
- 旧URL（`/SAMPLE-site/sites/<名前>/`）は、`moved.json` をもとに `scripts/build.py` が転送ページを作り、新しいURLへ自動で移動します。

## SALT & GOLD の追加

`sites/salt-and-gold/` に、揚げたてフライドポテト専門店の架空ブランドサイトを追加しています。油の温度で進むローディング、縦長動画を額縁にしたFV（斜めの帯・見出しドン・動画からこぼれるスパイス）、スクロールで4場面を進む「こだわり」、タップで「サクッ」と鳴る音の章、カット切り替え、味の粉とソースの小皿が回る章、LOADED、メニュー、店舗、注文を含みます。企画書は `sites/salt-and-gold/PLAN.md` です。FVは約5秒のCM風モンタージュ（効果音の文字・画面の揺れ・ワイプ）から始まり、効果音はボタンでONにしたときだけ鳴ります。一部の映像はMixkitの無料素材（商用利用可・クレジット表記不要）です。写真はCodexで生成し、元のPNGは `inputs/`（公開対象外）に置いています。地図・注文・SNSはデモ表示のみです。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/salt-and-gold/

## ぱりり PARIRI の追加

`sites/pariri/` に、日本の味だけで作る架空のポテトチップスブランド「ぱりり」のサイトを追加しました。海外のスナック菓子のブランドサイト（リール動画）の構成を参考に、題材・名前・文章・画像はすべてオリジナルで作っています。

動きは transitions.dev の一覧（3Dの傾きと光の反射、数字のドラム、紙吹雪、文字の立ち上がり、タブのピル、エラーの揺れ、チェックを描く動き、物理つきのドラッグ＆ドロップなど）と 21st.dev・motionsites.ai の考え方を参考に、ライブラリを使わず自前のHTML・CSS・JavaScriptで書いています（コードのコピーはしていません）。

- 読み込み画面（チップスと0〜100のカウント）
- 味のカルーセル：なぞって回せて、離した速さで進む数が変わる。味を変えると背景色と、まわりに浮く素材（塩・のり・梅など）が入れ替わる。袋はカーソルで3Dに傾く
- 流れる帯：スクロールの速さで速くなり、傾く
- 「音まで、おいしい。」：チップスを押すとかじれる。音はブラウザの中で合成（右上のボタンで切れる）
- ものがたり：畑・釜揚げ・味つけの3枚の写真
- 味の一覧、つかんで運べる3袋セット、つまみで形が変わる切り方、お知らせ登録、カート

商品画像・素材・写真はCodexで生成しました。注文・登録はデモ表示のみで、送信はしません。動きを減らす設定（prefers-reduced-motion）にも対応しています。

公開URL: https://kenkenta51-max.github.io/SAMPLE-site/sites/pariri/
