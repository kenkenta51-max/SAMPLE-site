# -*- coding: utf-8 -*-
"""リニューアル診断レポート(index.html)を生成する。python3 build_report.py"""
import html, json
CATS=[("デザイン完成度",20),("FV・演出",20),("独自性・脱AI",20),("構成・ボリューム",15),("原稿・コピー",15),("スマホ・品質",10)]
S=[]
def site(**k): S.append(k)

site(slug="koetomori",name="コエトモリ",genre="知育玩具ブランドサイト",origin="たべっ子どうぶつ のパッケージ",
 scores=[15,12,11,9,10,8],
 verdict="キャラクターと配色の統一感は高い。ただ「パッケージを元にした」と言える要素が色とドット背景だけで、見出し＋3カードの繰り返しがテンプレート感を強めている。",
 good=["4体のキャラクターが同じ線・同じ形の言語で描けていて、ブランドとして成立している","波形の区切りと色面の切り替えにリズムがあり、子ども向けの楽しさは出ている"],
 ai=["全セクションに「VOICE × STORY × TALK」など英字ピル＋中央揃え和文見出しが並ぶ","「きく・まねる・はなす」「3つのしかけ」と、3枚カードが2回続く","FV見出しが「しゃべりだ／す。」で行末が泣き別れ（PC）。見出しの改行を意図して組んでいない","パッケージ由来のモチーフ（ビスケット・英単語の型押し・箱の窓）が使われていない"],
 fv=("ことばのビスケット箱","画面そのものを、ピンクのお菓子箱の正面にする。中央のアーチ窓から、ビスケットになった4体が見える。たべっ子の「英単語の型押し」を「ガオー」「なんで？」などの声のことばに置き換え、押すとその声が鳴り、吹き出しが出る。左端は箱の側面ストライプ。",
     ["読み込み時：箱のフタが上に抜け、ビスケットが1枚ずつ窓に落ちて止まる（0.8秒）","ホバー／タップ：ビスケットが少し跳ね、型押しの文字の声が鳴る。吹き出しで台詞を表示","スクロール：箱が奥へ下がり、次の「なかま紹介」へビスケットがそのまま移動する"],
     [("ギンビス たべっ子どうぶつ 公式","https://www.ginbis.co.jp/"),("ボーネルンド","https://www.bornelund.co.jp/"),("Playdate","https://play.date/")]),
 fixes={
  "構成":["「3つのしかけ」と「きく・まねる・はなす」は内容が重なるので統合する","不足：遊んでいる親子のシーン／音声サンプル／安全性・素材・電池／対象年齢ごとの遊び方／よくある質問／レビュー","購入導線をヘッダー固定ボタンと価格セクションの2か所に絞る"],
  "原稿":["英字ピル見出しをやめ、子どもの台詞から始める（例：「ねえ、なんでキリンはしゃべるの？」）","機能説明（3モード・音量・自動電源オフ）は保護者向けの言葉で1か所にまとめる"],
  "デザイン":["Mochiy Pop One などの丸く太いWebフォントで見出しの個性を出す（現在はシステムフォント）","ビスケットの質感（焼き色・穴のドット）をキャラ紹介や価格カードにも使い回し、箱の世界観を最後まで通す"],
  "トンマナ":["ピンク×クリーム×黒の3色を主役にし、青・紫・緑は各キャラの差し色に留める（現状は色面が多すぎて散る）"],
  "余白":["セクション上下の余白が一律。キャラ紹介は詰め、購入セクションは広く取るなど、強弱をつける"],
  "演出":["スクロールで箱→ビスケットが移動する、ひとつながりの演出にする。フェードインの多用はやめる"],
  "ボリューム":["現在6セクション。8〜9セクションが目安。音声を実際に鳴らせる体験を1つ入れると、玩具サイトとして説得力が増す"],
  "スマホ":["見出し→箱の窓→ボタンの順。ビスケットは2×2で1画面に収める（イメージ図参照）"]},
 sections=["FV：ことばのビスケット箱","なかまの声をきく（4体を押して鳴らす）","親子のある日（朝・帰り道・寝る前の3シーン）","年齢で変わる遊び方（3〜4歳／5〜6歳／7〜8歳）","からだと家にやさしい設計（素材・音量・電池）","6色の箱をえらぶ","価格と同梱物","よくある質問","おうちに迎える（購入）"])

site(slug="pink-crater",name="PINK CRATER",genre="シェイク専門店ブランドサイト",origin="アポロ のパッケージ",
 scores=[16,16,13,9,8,7],
 verdict="FVの写真とタイポの迫力は11サイト中で上位。一方、アポロ由来の要素は円すいの小物だけで、英語コピーが多く日本語の伝わる力が弱い。セクション間の空白も目立つ。",
 good=["実写のシェイクと巨大タイポの重なりに迫力がある","配合スライダーで1杯をつくる「CRATER LAB」は体験として独自性がある"],
 ai=["DROP IT. / MAKE A CRATER. / EVERY IMPACT CHANGES THE MOON. と英語スローガンが続く","紺の宇宙背景＋ネオン黄緑＋浮遊する球体は、AIで生成されがちな配色と構図","CRATER LABの見出し・説明が紺地に暗い赤茶でほぼ読めない","ティッカー帯の直後や03セクション前後に、何もない大きな空白がある"],
 fv=("いちごの月に、チョコが落ちた。","アポロの「上がいちご、下がチョコ、境目がギザギザ」をそのまま画面の分割にする。上半分はいちごピンク、下半分はチョコブラウン、境界は円すいの稜線のようなギザギザ。そこにシェイクが落ちて、境目にクレーターの波紋が広がる。",
     ["読み込み時：シェイクが上から落ち、ギザギザの境界に着地した瞬間に波紋が3重に広がる","マウス移動：シェイクがわずかに傾き、境界線が液体のように揺れる","01/02/03の切り替えで、上下の色（いちご／カカオ／ベリー）と写真が入れ替わる"],
     [("明治 アポロ 商品ページ","https://www.meiji.co.jp/"),("Oatly","https://www.oatly.com/"),("Liquid Death","https://liquiddeath.com/")]),
 fixes={
  "構成":["商品3種 → LAB → 世界観 → ストアの順だが、商品カードとストア一覧が同じ内容の繰り返し。ストアはLABの結果から買う流れにまとめる","不足：店舗情報（場所・営業時間）／トッピング一覧／季節限定／SNS投稿の導線"],
  "原稿":["英語は名前とラベルだけにして、見出しは日本語に（例：「ひと口ごとに、境目の味が変わる」）","「おいしい衝突を、デザインしよう」は抽象的。味・食感・温度の具体語を入れる"],
  "デザイン":["紺の宇宙をやめ、いちごピンク×チョコブラウン×クリームの3色に絞る。アポロの配色そのもの","円すい形を、ボタンの角・区切り線・ローディングなど細部のパーツにする"],
  "トンマナ":["「宇宙」より「お菓子売り場のポップさ」寄りに。写真の明るさを1段上げる"],
  "余白":["ティッカー直後とSTORY前の200〜400pxの空白を詰める。余白は情報の区切りにだけ使う"],
  "演出":["LABの「DROP HERE」は、落とした瞬間に境界のギザギザが揺れる演出をFVと共通にすると世界観がつながる"],
  "ボリューム":["現在6セクション。店舗・限定・FAQを足して8〜9に"],
  "スマホ":["LABはスライダーが縦に長い。完成カップを画面上部に固定し、下で操作する形に"]},
 sections=["FV：いちごの月に、チョコが落ちた","3つの軌道（定番3種・味の違いを断面図で）","CRATER LAB（配合→トッピング→名前）","境目のはなし（二層にする理由・製法）","季節限定・コラボ","お店（場所・営業時間・混雑の目安）","よくある質問","軌道に乗せる（注文）"])

site(slug="pokorhythm",name="ぽこりずむ",genre="木製楽器玩具ブランドサイト",origin="じゃがりこ のパッケージ",
 scores=[14,12,9,6,9,8],
 verdict="木の楽器の写真と配色は温かいが、全5セクションと内容が薄い。同じ木琴の写真が最初の3画面で3回使われ、パッケージ由来の発想（縦長カップ・飛び出す棒）は見当たらない。",
 good=["深緑×黄×赤の配色が、じゃがりこの温かさと木の素材感に合っている","実際に音が鳴るプレイエリアがあり、遊べるサイトになっている"],
 ai=["FV・OUR STORY・PLAYGROUNDの3か所で、同じ木琴写真を大きく使い回している","左に見出し・右に丸背景＋商品写真の構成は、AI生成LPで最もよく見る型","「ちがう音が、いっしょに笑う。」など抽象的で似たリズムのコピーが続く"],
 fv=("カップから飛び出す音の棒","じゃがりこの縦長カップと、そこから飛び出すスティックをそのまま楽器にする。画面下に深緑のカップ、上へ伸びる8本の木の板（ド〜ド）。カップのラベル部分に見出しを置く。棒を押すと音が鳴って跳ね上がり、「ぽこっ」と擬音が出る。",
     ["読み込み時：棒が低い音から順にカップから飛び出し、ドレミファ…と短く鳴る（音はオン時のみ）","タップ／キーボード（A〜K）：押した棒が跳ね、擬音が色ごとに変わる","右下の「もっきん／たいこ／シェイカー」で、棒が太鼓やシェイカーのパーツに入れ替わる"],
     [("カルビー じゃがりこ","https://www.calbee.co.jp/"),("ボーネルンド","https://www.bornelund.co.jp/"),("Playdate","https://play.date/")]),
 fixes={
  "構成":["5セクションでは「ブランドサイト」として薄い。商品ごとの詳細、対象年齢、素材と安全、つくり手、購入の5要素を追加","「3つの音、3つのあそび」のカードから、各楽器の詳細ページ（または展開エリア）へつなぐ"],
  "原稿":["「どんな音？」を擬音で書き分ける（ぽこ・とん・しゃか）。保護者向けの安心情報は別の言葉の調子で書く"],
  "デザイン":["写真の使い回しをやめ、楽器ごとに「手で持っている」「子どもが叩いている」など別カットにする","丸ゴシックはシステムフォントのまま。M PLUS Rounded 1c や Rampart One で見出しの個性を出す"],
  "トンマナ":["カップの深緑＋ラベルのクリーム＋板の5色、という配色ルールを決めて全ページに通す"],
  "余白":["OUR STORYの左右の余白が広すぎて間延びしている。写真を大きく、文章は短く"],
  "演出":["スクロールでカップが傾き、棒が1本ずつ次のセクションへ「刺さる」ように並ぶとつながりが出る"],
  "ボリューム":["5 → 9セクションを目安に。今が最も薄いサイトなので、追加の効果が一番大きい"],
  "スマホ":["棒の数を8本のまま細くし、親指で押せる幅（44px以上）を確保"]},
 sections=["FV：カップから飛び出す音の棒","さわって鳴らす（3つの楽器を切り替え）","もっきん／たいこ／シェイカー 各詳細","何歳から？（月齢別の遊び方）","木と塗料のはなし（素材・安全基準）","つくり手の工房","ギフト包装・名入れ","よくある質問","お店・購入"])

site(slug="melto-frozen-yogurt",name="MELTO",genre="フローズンヨーグルト店ブランドサイト",origin="お菓子のパッケージ（元ネタ不明）",
 scores=[16,14,11,10,9,7],
 verdict="商品写真の質と配色の勢いは十分。英語見出しの多さと、FV右下で操作ヒントの文字が重なる不具合が惜しい。配合ミキサーや比較スライダーなど体験は多いが、店舗サイトとしての情報が足りない。",
 good=["緑・赤・黄の3色が商品と完全に一致していて、ブランドの記憶に残りやすい","MIXスライダー・左右比較・おまかせボタンと、触れる要素が多い"],
 ai=["MIX IT. MELT IT. / GOOD MOODS. GREAT FLAVORS. / LET'S PLAY WITH COLOR. と英語見出しが続く","FV右下で「DRAG TO SWIRL / CLICK TO POP」と「SCROLL TO MELT」が重なって表示される（1440px幅）","放射状の光線＋円＋「NEW!」バッジは、AI生成のバナーで定番の組み合わせ"],
 fv=("まぜたら、きょうの色。","画面を緑・赤・黄の3本の縦帯に分け、中央でその3色が渦を巻いてカップに吸い込まれる。右には「きょうの配合」のミニカード（キウイ50・いちご30・マンゴー20）。数字を変えると渦の比率と言葉（「すっきり、ときどき甘い。」）が変わる。",
     ["読み込み時：3本の帯が中央へねじれて渦になり、カップに収まる","ドラッグ：渦を指でかき混ぜられる。比率が変わると右のカードの数字が追従","1日1回、日付ごとに「きょうの配合」が変わる"],
     [("Van Leeuwen Ice Cream","https://vanleeuwenicecream.com/"),("Salt & Straw","https://saltandstraw.com/"),("Oatly","https://www.oatly.com/")]),
 fixes={
  "構成":["不足：店舗（場所・営業時間・席数）／サイズと価格表／トッピング／アレルギー表示／テイクアウト","「SLIDE INTO YOUR MOOD」の比較と「LET'S PLAY」のおまかせは、どちらも“選ぶ”体験なので1つに統合"],
  "原稿":["見出しは日本語を主役に、英語は飾りの1行まで。「気分を、まぜよう。」は良いのでこの路線で統一"],
  "デザイン":["Arial Blackのシステム表示をやめ、太いグロテスク体のWebフォントで「MELTO」のロゴの書体とそろえる","FVの重なりバグを修正（操作ヒントは1つに）"],
  "トンマナ":["緑の地を基本にして、赤と黄は「帯」と「差し色」に限定。全セクションが原色になって目が疲れるのを防ぐ"],
  "余白":["フレーバーカード内の文字が詰まっている。カードの内側余白を1.5倍に"],
  "演出":["スクロールでカップの中身が減り、最後のセクションで空カップ→「また来てね」になる、などの一貫したストーリーを"],
  "ボリューム":["6 → 9セクション。店舗情報とメニュー表が入れば店舗サイトとして完成する"],
  "スマホ":["縦書き見出しは背景の黄色に埋もれるので、スマホは横書き＋濃い縁取りに（イメージ図参照）"]},
 sections=["FV：まぜたら、きょうの色","3つのフルーツ（産地・味の特徴）","まぜてみる（配合ミキサー）","メニューと価格（S/M/L・トッピング）","お店の中（カラーバーの写真）","アレルギー・原材料","お店の場所と営業時間","SNS・きょうのMIX投稿"])

site(slug="playriot",name="PLAYRIOT",genre="インディーゲームショップ",origin="オリジナル（自分のイメージ）",
 scores=[15,14,10,10,9,8],
 verdict="世界観の作り込みは強いが、「黒×ネオン黄×ピンク＋サイバー都市」はAI生成画像で最も見かける組み合わせ。パッケージ画像にPS5のロゴが入っており、ポートフォリオとして公開するには商標面の差し替えが必要。",
 good=["ゲーム画面とパッケージをセットで見せる商品カードは、ゲームショップとして分かりやすい","1UP・WAVE・LIVESなどゲーム風UIの遊び心がある"],
 ai=["黒背景×ネオン黄×ネオンピンク×グリッド床のサイバー表現が、AIで量産される見た目そのもの","「PRESS PLAY.」「SMALL PIXELS. BIG FEELINGS.」など英語2語のスローガン","ランキングが、上の商品一覧と同じ3本の言い直しになっている","パッケージ画像に実在ブランド（PS5）のロゴが入っている → 架空ブランド用に差し替え必須"],
 fv=("退屈は、棚に戻せ。","街の小さなゲーム屋の「背表紙が並ぶ棚」をFVにする。架空タイトルの背表紙が並び、1本だけ棚から引き抜かれて、プレイ画面が見えている。背表紙にカーソルを合わせると少し飛び出し、クリックで抜けて試遊画面に変わる。",
     ["読み込み時：棚の背表紙が左から順に差し込まれ、最後に「今週のスタッフおすすめ」が1本抜け出す","ホバー：背表紙が数ミリ飛び出し、タイトルとジャンルが読める","SPACEキー：ランダムに1本引き抜く（「今夜の1本」）"],
     [("Devolver Digital","https://www.devolverdigital.com/"),("Annapurna Interactive","https://annapurnainteractive.com/"),("Playdate","https://play.date/")]),
 fixes={
  "構成":["ランキングは「一覧の言い直し」ではなく、スタッフ別おすすめや「30分で遊べる」など別の切り口に","不足：入荷予定／店舗イベント（試遊会）／スタッフの推しコメント／レビュー"],
  "原稿":["英語スローガンを減らし、店員の口調で書く（「全部遊んでから並べてます」）"],
  "デザイン":["PS5ロゴ入りの画像を、架空のプラットフォーム表記に差し替える","ネオンの発光とグロー効果を減らし、黒・オフホワイト・黄1色に。ピンクと水色はジャンル色だけにする"],
  "トンマナ":["「サイバー都市」から「夜遅くまで開いている街のゲーム屋」へ。手書きPOPや値札など、店らしさの部品を足す"],
  "余白":["商品カード内の右側（説明・価格）の余白が大きく、情報が少なく見える。カードの高さを詰める"],
  "演出":["スクロールで棚が横に流れる（横スクロールの棚）にすると、一覧とFVがつながる"],
  "ボリューム":["現状量は適正。同じ3本の繰り返しを減らし、タイトル数を6〜8本に増やす"],
  "スマホ":["背表紙を細くして画面上部に並べ、引き抜いた1本を大きく見せる（イメージ図参照）"]},
 sections=["FV：退屈は、棚に戻せ","今週の棚（新着・横スクロール）","スタッフの推し（人ごとに3本）","ジャンルから探す","試遊会・イベント","買い方（3ステップ）","お店について","入荷のお知らせを受け取る"])

site(slug="ami-hair-atelier",name="Ami",genre="美容室サイト",origin="—",
 scores=[15,11,10,11,10,8],
 verdict="上品にまとまっているが、写真の上に見出しを置くFV・ポラロイド風の斜め写真・英語筆記体は美容室サイトの定番の組み合わせ。カラー診断や料金計算など機能は充実しているのに、FVからは伝わらない。",
 good=["カラー診断・メニュー選択と料金計算など、予約前の不安を減らす機能がある","オリーブ×リネンの配色が落ち着いていて、ターゲットに合っている"],
 ai=["「Find your new mood.」「A little change. A new you.」「Just the way you are.」と英語の決まり文句が続く","斜めに傾けたポラロイド写真の重ね置きが、全セクションで繰り返される","スタイル写真のモデルが、AI生成特有の似た顔立ち・同じ光で並ぶ"],
 fv=("鏡の前の、なりたい気分","サロンの「アーチ型の鏡」をFVの中心に置く。鏡の中に施術中の写真、右には髪色のスウォッチ（色見本）。スウォッチを選ぶと、鏡の中の髪色がその色に変わる。縦書きの明朝で「髪から、わたしらしく。」",
     ["読み込み時：鏡の表面に光がすっと走り、中の写真がはっきりする","スウォッチ選択：鏡の中の髪色が0.6秒かけて変わり、色名と似合う印象が表示される","スクロール：鏡がそのまま「スタイル」セクションの額縁になる"],
     [("Aesop","https://www.aesop.com/"),("MUUUUU.ORG（美容室カテゴリ）","https://muuuuu.org/"),("SANKOU!（美容室）","https://sankoudesign.com/")]),
 fixes={
  "構成":["不足：アクセス地図／初めての方へ（予約〜当日の流れ）／料金表の全体／口コミ／スタッフ個別ページ","カラー診断をFVの直下に上げる（現在はスクロール3画面目）"],
  "原稿":["英語の決まり文句をやめ、日本語の具体的な言葉に（「伸びてきても、形がくずれにくい」など）"],
  "デザイン":["ポラロイド風の傾き写真は1か所だけにする","スタイル写真は顔より髪を主役にしたトリミングにそろえる"],
  "トンマナ":["オリーブ×リネン×真鍮色（鏡の枠）の3色に。現在の淡いピンク・ベージュの模様は減らす"],
  "余白":["背景の葉や波線の装飾が多く、余白が「空き」ではなく「模様」になっている。装飾は半分に"],
  "演出":["鏡の中の髪色が変わる演出を、カラー診断の結果表示にも使い、FVと機能をつなぐ"],
  "ボリューム":["7セクションで量は適正。足りないのは情報の種類（アクセス・流れ・口コミ）"],
  "スマホ":["縦書き見出しと鏡を横に並べ、色見本は鏡の下に3つ並べる（イメージ図参照）"]},
 sections=["FV：鏡の前の、なりたい気分","似合う色を3問で診断","スタイル（髪の長さ別）","メニューと料金（計算つき）","初めての方へ（予約〜仕上がりまで）","スタッフ","お客さまの声","アクセス・営業時間","予約"])

site(slug="mirai-code-lab",name="MIRAI CODE LAB",genre="子ども向けプログラミング教室LP",origin="—",
 scores=[13,10,8,12,11,7],
 verdict="LPに必要な情報（コース・流れ・講師・料金・FAQ）はそろっている。ただPCで見ると幅680pxの細い列の左右が真っ青な余白になり、レイアウトがスマホのまま。人物写真がすべて同じ雰囲気のAI生成で、教室の実在感が出ていない。",
 good=["学年別コース、月4回の流れ、料金と時間割まで、保護者が知りたい情報が網羅されている","黄×青の配色は子ども向けとして明るく、文字も読みやすい"],
 ai=["PCでも幅680pxの1列。画面の半分以上が青い無地","講師・生徒・教室の写真がすべて同じ光と構図のAI生成。講師の顔が別セクションの写真と似ている","「〇〇から、〇〇へ。」型の見出しが続く","Q&A・特徴・流れが全部「番号つきカード」で同じ見た目"],
 fv=("見出しが、コードブロックでできている","Scratchのようなブロックを積み重ねて、見出しそのものを組む。「▶がクリックされたとき → ひらめいた！ → つくってみよう → をずっとくりかえす」。右はゲームの実行画面の窓。ブロックをクリックすると、右の画面でキャラが迷路を進む。",
     ["読み込み時：ブロックが上からカチッ、カチッとはまり、最後に旗が立つ","ブロックをクリック：右の画面でロボットが点線の道をゴールまで進む","スクロール：ブロックが1つずつ外れて、次の「つくれる作品」の見出しになる"],
     [("LITALICOワンダー","https://wonder.litalico.jp/"),("Scratch","https://scratch.mit.edu/"),("81-web（スクール・教室）","https://81-web.com/")]),
 fixes={
  "構成":["PCは2カラムで組み直す。スマホ版の縦1列をそのまま広げない","「作品」を最初に見せる順番は良い。子どもの作品を実際に遊べる埋め込みにする","不足：体験当日の流れ（時間割）／保護者の声／教室の場所"],
  "原稿":["「〇〇から、〇〇へ。」型を減らし、子どもと保護者で語り口を分ける"],
  "デザイン":["人物写真は「手元」「画面」「作品」中心に。顔のアップを減らすとAI感が薄れる","ブロック型UIの形（凸凹）を、ボタン・見出し・カードの形として共通部品にする"],
  "トンマナ":["黄×青に、Scratchのブロック色（オレンジ・紫・緑）を「機能の色」として足す"],
  "余白":["PCの左右の無地を解消。各セクションに写真か作品を横に置き、幅を使い切る"],
  "演出":["フェードインをやめ、ブロックがはまる「カチッ」を共通の動きにする"],
  "ボリューム":["10セクションで量は十分。PC表示の作り直しが最優先"],
  "スマホ":["ブロック見出し→実行画面→体験ボタン（下部固定）の順で1画面に収める（イメージ図参照）"]},
 sections=["FV：見出しが、コードブロック","つくれる作品（遊べる埋め込み）","学年別コース","1回の授業の流れ","講師","教室と設備","料金・時間割","保護者の声","よくある質問","無料体験（日程を選ぶ）"])

site(slug="melua-clinic",name="MELUA CLINIC",genre="医療脱毛LP",origin="—",
 scores=[11,9,6,9,10,7],
 verdict="情報は丁寧だが、全セクションに同じ「水しぶき＋太陽」の背景が敷かれ、どこを読んでいるか分からなくなる。料金ブロックが上部と後半で2回出てくる。FVは美容LPの定番（笑顔の女性＋太字キャッチ）で、他院と見分けがつかない。",
 good=["追加料金・キャンセル条件・有効期限まで先に見せる誠実な構成","比較スライダーや照射範囲図など、判断材料を視覚化している"],
 ai=["全10セクションの背景が同じ水しぶき画像で、メリハリがない","FVの人物の顔の後ろに「SMOOTH」の透かし文字が重なる","料金プランが「01」と「07」で2回、ほぼ同じ内容で出る","笑顔の女性・白衣の医師・施術シーンがすべて同じ顔立ちのAI生成"],
 fv=("剃らない夏を、医師とはじめる。","水しぶきをやめて、清潔な白と淡いアクアの「診察室の光」に。右半分に人物写真、左に明朝体の見出しと総額（79,800円・1回あたり15,960円）をFVで見せる。写真の上には医師のカルテのような小さな注記を置く。",
     ["読み込み時：写真の光が窓から差すように左から明るくなる","注記カード：数秒おきに「照射前の確認」「プラン」「有効期限」が入れ替わる","料金欄：部位を切り替えると総額と1回あたりの金額が変わる"],
     [("The Ordinary","https://theordinary.com/"),("I/O 3000（美容・医療LP）","https://io3000.com/"),("SANKOU!（クリニック）","https://sankoudesign.com/")]),
 fixes={
  "構成":["料金は1か所に統合（FVで総額→後半で詳細と条件）","不足：医師紹介（顔と経歴）／痛みの目安／肌トラブル時の対応／院内写真","「自己処理の悩み」は3項目で十分。共感セクションを短く"],
  "原稿":["「つるすべ肌」などの表現は薬機法・医療広告ガイドライン上も注意が必要。効果を断定しない言い回しに統一","CTAの文言を「相談だけでもOK」「当日契約はおすすめしません」と安心材料つきに"],
  "デザイン":["背景を白とアクアの2色にし、写真はセクションごとに役割（人物・医師・院内・肌）を分ける","見出しを明朝体にして、医療の落ち着きを出す"],
  "トンマナ":["「夏・海」より「清潔・正直」を軸に。サーモンピンクのボタンは1色に統一"],
  "余白":["PCはスマホ幅480pxの1列。PC用に2カラムで組み直し、左右の水色の無地をなくす"],
  "演出":["派手な水しぶきはやめ、比較スライダーと料金切り替えだけを動きのポイントにする"],
  "ボリューム":["17セクションは多い。10セクションに整理し、同じ話の繰り返しを削る"],
  "スマホ":["写真→見出し→総額→予約ボタンの順で、総額まで1画面に入れる（イメージ図参照）"]},
 sections=["FV：剃らない夏を、医師とはじめる（総額つき）","自己処理の3つの悩み","医療脱毛のしくみと痛みの目安","照射範囲と料金（切り替え式）","追加費用・条件（表）","医師と院内","施術の流れ（5ステップ）","よくある質問","無料カウンセリング予約"])

site(slug="pokke-after-school",name="pokke.",genre="放課後クラブ（学童）サイト",origin="—",
 scores=[14,13,12,8,10,6],
 verdict="扉を開けるFVは発想として独自性がある。ただ扉の取っ手が見出しに重なって読みにくく、開けるまで中身が見えない。施設紹介として、料金・入会・対象学年などの基本情報が抜けている。",
 good=["黄×青×赤の配色と、丸みのある写真の切り抜きが「子どもの場所」らしい","「おかえりから、またあしたまで。」の1日の時間割は、保護者に伝わる構成"],
 ai=["扉の取っ手（青い2本の棒）が「なにしてあそぶ？」の文字の上に重なる","扉を開けるまで何のサイトか分からず、最初の1画面が情報ゼロ","3枚の丸写真カード＋矢印アイコンは定番の並べ方"],
 fv=("名前のついた、靴箱","昇降口の靴箱（ロッカー）の格子をFVにする。名前札のついたマスの中に、遊んでいる子どもたちの写真やランドセル。中央の大きなマスに見出しと「14:30 いま、ただいまの時間。」。時刻は実際の時間に合わせて変わる。",
     ["読み込み時：マスに写真やランドセルが1つずつ入る","時刻表示：見ている時間に合わせて「おやつの時間」「外あそび中」などの札が変わる","「あいてるよ」のマスをクリックで見学予約へ"],
     [("キッズベースキャンプ","https://www.kidsbasecamp.co.jp/"),("ボーネルンド","https://www.bornelund.co.jp/"),("MUUUUU.ORG（保育・教育）","https://muuuuu.org/")]),
 fixes={
  "構成":["不足：対象学年・定員／料金（月額・延長・おやつ代）／入会の流れ／送迎／連絡アプリ／1日の時間割（詳細）","扉の演出は「スキップ」ではなく、最初から中身が見える形にする"],
  "原稿":["「ただいま」「おかえり」の言葉は良いので、このトーンで全体を統一","保護者向けの情報（料金・安全）は、子ども目線のコピーと分けて落ち着いた文体に"],
  "デザイン":["扉の取っ手と見出しの重なりを修正","写真の角丸・アーチ型が複数の形で混在している。1種類にそろえる"],
  "トンマナ":["黄×青を主に、赤はアクセントだけ。ピンクのお知らせ帯は浮いているので黄の淡色へ"],
  "余白":["「安心」セクションの3項目が小さく、下に余白が多い。写真と組み合わせて情報量を増やす"],
  "演出":["靴箱のマスの開閉を、ページ内の目次（あそび・一日・安心・料金）に使う"],
  "ボリューム":["実質8セクション。料金・入会・送迎・FAQを足して11〜12が目安"],
  "スマホ":["靴箱を3列にし、中央のマスに見出し。1画面に見出しと写真4枚が入る（イメージ図参照）"]},
 sections=["FV：名前のついた、靴箱","ポッケってどんなところ","あそびのメニュー（つくる・うごく・のんびり）","おかえりから、またあしたまで（時間割）","安心の仕組み（入退室・連絡・送迎）","スタッフ","料金と入会の流れ","ポッケだより","よくある質問","見学を予約"])

site(slug="izakaya-rokushoukai",name="居酒屋 緑青海",genre="居酒屋の〆ラーメンLP",origin="—",
 scores=[17,16,12,12,12,7],
 verdict="11サイト中で最も完成度が高い。トッピングの注釈つきFV、悩み→解決→理由→食べ方→予約の流れ、和の書体選びまで筋が通っている。90点に届かない理由は、情報を詰め込みすぎたFVと、「選ばれる3つの理由」の間延びした空白。",
 good=["丼の具材に注釈を付けるFVは、ラーメンLPとして独自性がある","「いつもの〆／緑青海の〆」の比較スライダーで、店の価値が一目で伝わる","Yuji Boku・Shippori Minchoなど、和の書体を目的に合わせて使い分けている"],
 ai=["各セクションの背景に大きな漢字の透かし（迷・解・理・味・声）が毎回入る","FVの注釈タグが7個あり、写真より情報が目立つ","「選ばれる3つの理由」でスクロールしても変化が少なく、紺の無地が長く続く","「お悩みチェックリスト」は広告LPの定型"],
 fv=("のれんを、くぐる","店の入口の「のれん」をFVの上半分に。紺と朱ののれんに「緑・青・海・麺」の染め抜き文字。のれんの隙間から湯気の立つ丼が見える。スクロールするとのれんが左右に分かれ、丼に近づいていく。",
     ["読み込み時：のれんが風で少し揺れ、提灯がふっと灯る","スクロール：のれんが左右に割れて、丼の写真がせり上がる","丼が全部見えたところで、トッピングの注釈が3つだけ順に出る"],
     [("AFURI","https://afuri.com/"),("一風堂 IPPUDO","https://www.ippudo.com/"),("SANKOU!（飲食店）","https://sankoudesign.com/")]),
 fixes={
  "構成":["「選ばれる3つの理由」を、写真を固定したまま文章だけ入れ替わる形から、3枚の写真＋短文の横並びに。間延びを解消","「お悩みチェックリスト」は削るか1行に。居酒屋の客層に広告LPの口調は合わない"],
  "原稿":["「〆」の多用（本文で約40回）を半分以下に。言葉の効き目が落ちている"],
  "デザイン":["漢字の透かしは「解」「味」の2か所だけに","FVの注釈タグは7個 → 3個（チャーシュー・明太子・味玉）に絞る"],
  "トンマナ":["紺×朱×生成りの3色で統一できている。金色の使用箇所だけ減らす"],
  "余白":["料金カード下や予約フォーム周りはやや詰まり気味。上下に余白を足す"],
  "演出":["のれんをくぐる演出で「店に入る」体験をFVに入れる（イメージ図参照）"],
  "ボリューム":["11セクションで適正。削る方向で調整"],
  "スマホ":["スマホは注釈を出さず、縦書きの見出しと価格・予約ボタンに集中"]},
 sections=["FV：のれんを、くぐる","二軒目に行かなくていい理由（比較スライダー）","18時間のスープ／全部のせ／半個室（3つの理由）","一杯で三度おいしい（食べ方）","お品書き（ラーメン・飲み放題コース）","来店した人の声","店舗情報・アクセス","今夜の席を予約"])

site(slug="tsumugi-recruit",name="税理士法人 つむぎ相続",genre="採用サイト（税理士法人）",origin="—",
 scores=[12,9,7,7,10,6],
 verdict="上品でまとまってはいるが、採用サイトとして必要な情報（数字・働き方・キャリア・複数の社員の声）がほぼない。ナビゲーションや一覧に「工事中」が残っていて、ポートフォリオに出すには未完成に見える。FVはスーツの人物写真が横に並ぶ、最も定番の形。",
 good=["「家族の思いを、数字でつなぐ仕事。」は仕事内容を言い当てた良いコピー","色数を絞った紺×白の配色に、士業らしい信頼感がある"],
 ai=["ナビ・一覧に「工事中」のラベルが5か所残っている","FV・会社紹介・仕事紹介のどれも、スーツで笑顔の人物写真（AI生成風）の横並び","背景に薄い英字（Company／Work／Recruit）の透かしが各セクションに入る","社員インタビューが1名のみ。採用サイトとして薄い"],
 fv=("相続図の線で、人をつなぐ","相続の現場で実際に描く「相続関係図（家系図）」をFVの絵にする。細い藍色の線で被相続人・配偶者・子が結ばれ、そのうち1つの丸が社員の写真になっている。線が「つむぐ糸」として伸び、もう1人の社員（申告担当）へつながる。",
     ["読み込み時：家系図の線が上から1本ずつ描かれ、最後に社員の写真の丸が開く","ホバー：丸にカーソルを合わせると、その立場の家族に向き合う社員の一言が出る","スクロール：糸の線がそのまま下のセクションの区切り線になって続く"],
     [("メルカン（メルカリ）","https://mercan.mercari.com/"),("ほぼ日 採用","https://www.1101.com/"),("I/O 3000（採用サイト）","https://io3000.com/")]),
 fixes={
  "構成":["「工事中」をすべて解消（ページを作るか、リンクを外す）","不足：数字で見る（申告件数・平均残業・有資格者数・女性比率）／1日の流れ／キャリアパス／研修制度／社員3〜4名の声／選考フロー／募集要項の詳細"],
  "原稿":["良いコピーが1本あるので、その下の説明を具体的に（年間の申告件数、1件に何人が関わるか、何年で主担当になるか）"],
  "デザイン":["同じ構図の人物写真を減らし、書類・家系図・面談の手元など「仕事のもの」を写す","採用サイトらしい数字の大きな見せ方を1セクション入れる"],
  "トンマナ":["紺×生成り×藍の糸1色。現在の紫のグラデーション（インタビュー帯）は世界観から浮いているので削除"],
  "余白":["会社紹介・仕事紹介のセクションは余白が大きすぎて情報が少なく見える。1.5倍の情報量を入れる"],
  "演出":["糸の線がページ全体を縫うように続く演出で、「つむぎ」という名前と仕事内容を結ぶ"],
  "ボリューム":["現在7セクション＋工事中ページ。採用サイトとして12〜14セクション相当が目安"],
  "スマホ":["家系図を上に小さく、見出しと職種リンクを1画面に収める（イメージ図参照）"]},
 sections=["FV：相続図の線で、人をつなぐ","相続の仕事とは（申告までの流れ）","数字で見るつむぎ相続","2つの職種（税理士／税理士補助）","社員インタビュー（3〜4名）","1日の流れ","研修とキャリアパス","働く環境（制度・オフィス）","よくある質問","選考フロー","募集要項・エントリー"])

COMMON=[
 ("英字の小見出し＋和文見出し＋中央揃え","「01 / ABOUT」「MEET THE FRIENDS」などの英字小見出しを、ほぼ全サイトの全セクションで使っています。AIで作ったLPの最も分かりやすい特徴です。英字は飾りとして1サイト2〜3か所までにします。"),
 ("横に流れるテキスト帯","7サイトでFV直下に流れる文字帯があります。サイトごとの必然性がない限り外します。"),
 ("3枚カードの横並び","特徴・遊び方・理由・ステップがすべて「3枚カード」。内容に合わせて、表・時間軸・地図・比較・図解など形を変えます。"),
 ("英語の決まり文句","DROP IT. / MIX IT. / PRESS PLAY. / A little change. など。日本語の具体的な言葉を主役にします。"),
 ("背景の大きな透かし文字","CRATER・Ami・Company・迷/解/理・SMOOTHなど。使うなら1サイト1か所に。"),
 ("整いすぎたAI人物写真","同じ光、同じ笑顔の人物写真が多用されています。手元・道具・作品・場所の写真を増やし、顔は主役のカットだけにします。"),
 ("書体の個性がない","7サイトがArial・ヒラギノなどのシステムフォントだけで組まれています。サイトごとにGoogle Fontsから見出し用の書体を1つ決めます。"),
 ("パッケージ由来の要素が弱い","お菓子のパッケージから作った4サイトでは、色は借りているものの「形」（ビスケット・二層の円すい・縦長カップ）が使われていません。今回のFV案は、この形を主役にしています。"),
]
PRIORITY=[("tsumugi-recruit","工事中の解消と情報追加。採用サイトはクライアントワークとして評価されやすいジャンル"),("melua-clinic","PC版の作り直しと背景の整理。医療LPは案件が多く、見せ方の差が出る"),("pokorhythm","最も薄いサイト。ボリュームを足すだけで点数が大きく上がる"),("mirai-code-lab","PCの1列レイアウトを2カラムに"),("pokke-after-school","FVの重なり修正と基本情報の追加"),("koetomori","パッケージの形（ビスケット箱）を軸に組み直し"),("ami-hair-atelier","FVと機能（カラー診断）をつなぐ"),("playriot","商標入り画像の差し替えとトンマナ調整"),("melto-frozen-yogurt","英語見出しの整理と店舗情報の追加"),("pink-crater","空白の解消と日本語コピー"),("izakaya-rokushoukai","FVの情報整理と間延びの解消（最も90点に近い）")]

def esc(s): return html.escape(s)
def total(s): return sum(s["scores"])
SD={s["slug"]:s for s in S}

rows="".join(f'<a class="bar" href="#{s["slug"]}"><span class="bn">{esc(s["name"])}</span><span class="bt"><i style="width:{total(s)}%"></i><b style="left:90%"></b></span><span class="bv">{total(s)}</span></a>' for s in sorted(S,key=total,reverse=True))
avg=round(sum(total(s) for s in S)/len(S))
nav="".join(f'<a href="#{s["slug"]}">{esc(s["name"])}</a>' for s in S)
common="".join(f'<li><b>{esc(a)}</b><span>{esc(b)}</span></li>' for a,b in COMMON)
prio="".join(f'<li><a href="#{k}">{esc(SD[k]["name"])}</a>　{total(SD[k])}点 ― {esc(v)}</li>' for k,v in PRIORITY)

def card(s):
    sc="".join(f'<tr><td>{esc(c)}</td><td class="n">{v} / {m}</td><td><span class="mini"><i style="width:{v/m*100:.0f}%"></i></span></td></tr>' for (c,m),v in zip(CATS,s["scores"]))
    good="".join(f"<li>{esc(x)}</li>" for x in s["good"])
    ai="".join(f"<li>{esc(x)}</li>" for x in s["ai"])
    t,desc,mot,refs=s["fv"]
    mot="".join(f"<li>{esc(x)}</li>" for x in mot)
    refs="".join(f'<li><a href="{esc(u)}">{esc(n)}</a></li>' for n,u in refs)
    fx="".join(f'<div class="fx"><h4>{esc(k)}</h4><ul>'+"".join(f"<li>{esc(x)}</li>" for x in v)+'</ul></div>' for k,v in s["fixes"].items())
    secs="".join(f"<li>{esc(x)}</li>" for x in s["sections"])
    url=f'https://kenkenta51-max.github.io/SAMPLE-site/sites/{s["slug"]}/'
    return f'''<section class="site band" id="{s["slug"]}">
<header class="sh"><div><p class="gen">{esc(s["genre"])}・元にしたもの：{esc(s["origin"])}</p><h2>{esc(s["name"])}</h2><p class="vd">{esc(s["verdict"])}</p><a class="url" href="{url}">現在のサイトを開く</a></div>
<div class="score"><b>{total(s)}</b><span>/ 100点</span><small>目標 90点まで +{90-total(s)}</small></div></header>
<div class="cols"><table class="sc">{sc}</table><div><h3>良いところ</h3><ul>{good}</ul><h3>AIっぽさ・気になる点</h3><ul class="neg">{ai}</ul></div></div>
<h3>FVの比較（左：現在／右：リニューアル案）</h3>
<div class="ba"><figure><img src="images/current/{s["slug"]}-pc-fv.jpg" alt="{esc(s["name"])} 現在のFV（PC）" loading="lazy"><figcaption>現在（PC）</figcaption></figure><figure class="new"><img src="images/{s["slug"]}-fv-pc.jpg" alt="{esc(s["name"])} リニューアル案のFV（PC）" loading="lazy"><figcaption>リニューアル案（PC）</figcaption></figure></div>
<div class="spr"><figure><img src="images/current/{s["slug"]}-sp-fv.jpg" alt="" loading="lazy"><figcaption>現在（スマホ）</figcaption></figure><figure class="new"><img src="images/{s["slug"]}-fv-sp.jpg" alt="" loading="lazy"><figcaption>リニューアル案（スマホ）</figcaption></figure>
<div class="fvtxt"><h3>FV案「{esc(t)}」</h3><p>{esc(desc)}</p><h4>動きの設計</h4><ol>{mot}</ol><h4>方向性の参考</h4><ul class="refs">{refs}</ul></div></div>
<h3>改善点（目標90点）</h3><div class="fxs">{fx}</div>
<h3>リニューアル後のセクション構成（{len(s["sections"])}セクション）</h3><ol class="secs">{secs}</ol>
</section>'''

body="".join(card(s) for s in S)
data_note="点数は2026年12月8日時点の公開ページ（PC 1440px／スマホ 390px）を見て付けたものです。リニューアル案の画像は、既存サイトの写真素材を使ってHTMLで組んだデザインカンプです。"
page=f'''<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>サンプルサイト リニューアル診断</title>
<meta name="claude:search" content="ポートフォリオ用サンプルサイト11件のデザイン診断レポート。各サイトの点数（100点満点）、AIっぽさと独自性の分析、目標90点に向けた改善点、リニューアル後のセクション構成を掲載。ファーストビューの現在とリニューアル案をPC・スマホで並べて比較できる。">
<link href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap" rel="stylesheet">
<style>
/* VOICE  work: a design review document, sober and scannable
   IDEA   a print shop's proof sheet: each site gets a proof with marks and a score
   PICTURE the score chart (current vs. the 90-point line) heads the page; before/after FV proofs per site
   COLOUR white paper, ink, one proof-mark red for what matters
   TYPE   Zen Kaku Gothic New throughout, weights for hierarchy
   LAYOUT finding + chart first; then common issues, priority, then one band per site */
:root{{color-scheme:light dark;--bg:light-dark(#ffffff,#121212);--ink:light-dark(#151515,#ececec);--sub:light-dark(#5c5c5c,#a8a8a8);--line:light-dark(#dedede,#333);--soft:light-dark(#f5f4f1,#1c1c1c);--red:light-dark(#d93a26,#ff6a55);--bar:light-dark(#151515,#e6e6e6)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}
html{{scroll-padding-top:64px}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.75 "Zen Kaku Gothic New",system-ui,sans-serif;overflow-x:clip}}
a{{color:inherit}}
img{{max-width:100%;display:block}}
.band{{padding-block:clamp(28px,4vw,64px);padding-inline:max(5vw,16px)}}
.wrap{{max-width:1240px;margin:0 auto}}
.top{{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:48px;align-items:start}}
h1{{font-size:clamp(32px,4vw,46px);line-height:1.2;margin:0 0 18px;letter-spacing:-.01em}}
.lead{{font-size:17px;margin:0 0 14px}}
.note{{font-size:13px;color:var(--sub)}}
.big{{display:flex;gap:28px;margin:22px 0 0;flex-wrap:wrap}}
.big div{{border-top:3px solid var(--ink);padding-top:8px}}
.big b{{font-size:44px;line-height:1;display:block}}
.big span{{font-size:13px;color:var(--sub)}}
.big .r{{border-color:var(--red)}}.big .r b{{color:var(--red)}}
.chart h2{{font-size:17px;margin:0 0 12px}}
.bar{{display:grid;grid-template-columns:9.5em minmax(0,1fr) 2.6em;gap:12px;align-items:center;padding:6px 0;text-decoration:none;border-bottom:1px solid var(--line)}}
.bar:hover .bn{{text-decoration:underline}}
.bn{{font-size:14px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.bt{{position:relative;height:16px;background:var(--soft)}}
.bt i{{position:absolute;left:0;top:0;bottom:0;background:var(--bar)}}
.bt b{{position:absolute;top:-5px;bottom:-5px;width:2px;background:var(--red)}}
.bv{{font-weight:700;text-align:right;font-variant-numeric:tabular-nums}}
.legend{{font-size:13px;color:var(--sub);margin-top:10px}}.legend i{{display:inline-block;width:2px;height:12px;background:var(--red);margin:0 6px -1px 0}}
.toc{{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line);display:flex;gap:22px;overflow-x:auto;padding:12px max(5vw,16px);font-size:14px;white-space:nowrap}}
.toc a{{text-decoration:none;flex:none}}.toc a:hover{{color:var(--red)}}
@media(max-width:900px){{.toc{{position:static}}}}
.sec h2{{font-size:28px;margin:0 0 18px}}
.common{{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 40px}}
.common li{{border-top:1px solid var(--line);padding:14px 0}}
.common b{{display:block;font-size:16px}}.common span{{font-size:15px;color:var(--sub)}}
.prio{{margin:0;padding-left:1.4em}}.prio li{{padding:4px 0}}
.site{{border-top:6px solid var(--ink)}}
.sh{{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:32px;align-items:start}}
.gen{{font-size:13px;color:var(--sub);margin:0}}
.sh h2{{font-size:clamp(30px,3.6vw,44px);line-height:1.15;margin:4px 0 12px}}
.vd{{font-size:17px;max-width:62em;margin:0 0 10px}}
.url{{font-size:14px}}
.score{{text-align:right;white-space:nowrap}}
.score b{{font-size:72px;line-height:1;display:block}}
.score span{{font-size:14px;color:var(--sub)}}
.score small{{display:block;color:var(--red);font-weight:700;font-size:14px;margin-top:4px}}
.cols{{display:grid;grid-template-columns:minmax(0,22em) minmax(0,1fr);gap:40px;margin-top:22px}}
.sc{{border-collapse:collapse;width:100%;font-size:14px;align-self:start}}
.sc td{{border-bottom:1px solid var(--line);padding:8px 4px}}
.sc .n{{white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums;font-weight:700}}
.mini{{display:block;width:72px;height:6px;background:var(--soft)}}.mini i{{display:block;height:100%;background:var(--bar)}}
h3{{font-size:19px;margin:26px 0 10px}}
h4{{font-size:15px;margin:16px 0 6px}}
ul,ol{{margin:0;padding-left:1.3em}}li{{margin:3px 0}}
.neg li::marker{{color:var(--red)}}
.ba{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}}
figure{{margin:0}}
figure img{{border:1px solid var(--line);width:100%}}
figcaption{{font-size:13px;color:var(--sub);margin-top:6px}}
.new figcaption{{color:var(--red);font-weight:700}}
.spr{{display:grid;grid-template-columns:minmax(0,180px) minmax(0,180px) minmax(0,1fr);gap:16px;margin-top:16px;align-items:start}}
.fvtxt{{background:var(--soft);padding:18px 22px}}
.fvtxt h3{{margin-top:0}}
.refs{{font-size:15px}}
.fxs{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 40px}}
.fx{{border-top:1px solid var(--line);padding:8px 0 12px}}
.fx h4{{margin:4px 0 4px;color:var(--red)}}
.fx li{{font-size:15px}}
.secs{{columns:2;column-gap:40px;font-size:15px}}
.secs li{{break-inside:avoid}}
footer{{border-top:1px solid var(--line);font-size:13px;color:var(--sub)}}
@media(max-width:900px){{.top,.cols{{grid-template-columns:minmax(0,1fr)}}.spr{{grid-template-columns:repeat(2,minmax(0,1fr))}}.fvtxt{{grid-column:1/-1}}}}
@media(max-width:600px){{.common,.fxs,.ba{{grid-template-columns:minmax(0,1fr)}}.secs{{columns:1}}.sh{{grid-template-columns:minmax(0,1fr)}}.score{{text-align:left}}.score b{{font-size:56px}}.bar{{grid-template-columns:7.5em minmax(0,1fr) 2.4em}}}}
</style></head><body>
<div class="band"><div class="wrap top">
<div><h1>サンプルサイト11件の<br>リニューアル診断</h1>
<p class="lead">平均は{avg}点です。デザインの質そのものより、「どのサイトにも同じ型が出てくる」ことが点数を下げています。一番の近道は、FVをサイトごとの“もの”（お菓子箱、のれん、靴箱、家系図）から作り直すことです。</p>
<p class="note">{esc(data_note)}</p>
<div class="big"><div><b>{avg}</b><span>平均点</span></div><div><b>{max(total(s) for s in S)}</b><span>最高（緑青海）</span></div><div><b>{min(total(s) for s in S)}</b><span>最低（つむぎ相続）</span></div><div class="r"><b>90</b><span>目標</span></div></div></div>
<div class="chart"><h2>現在の点数（赤線が目標の90点）</h2>{rows}<p class="legend"><i></i>目標 90点　配点：デザイン20／FV・演出20／独自性・脱AI 20／構成・ボリューム15／原稿15／スマホ・品質10</p></div>
</div></div>
<nav class="toc">{nav}</nav>
<div class="band sec"><div class="wrap"><h2>全サイトに共通する「AIっぽさ」</h2><ul class="common">{common}</ul>
<h2 style="margin-top:40px">リニューアルの優先順位</h2><ol class="prio">{prio}</ol>
<p class="note" style="margin-top:14px">確認したいこと：ぽっけ（pokke.）は保育園ではなく放課後クラブ（学童）、つむぎ相続は法律事務所ではなく税理士法人の採用サイト、緑青海は居酒屋の〆ラーメンLPとして作られています。この前提で診断しました。</p></div></div>
<div class="wrap">{body}</div>
<footer class="band"><div class="wrap">参考サイトは演出の考え方を参考にするもので、デザインを写すものではありません。現在のデザインはリンク先で確認してください。リニューアル案の元ファイルはリポジトリの renewal-plan/mockups/ にあります。</div></footer>
</body></html>'''
open("index.html","w",encoding="utf-8").write(page)
print("ok", len(page), "avg", avg)
