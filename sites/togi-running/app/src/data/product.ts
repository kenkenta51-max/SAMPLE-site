import type { SneakerLabels, SneakerSize, SneakerVariant, SneakerView } from "@/components/ui/sneaker-product-hero"

/** Public assets resolve against the deployed sub-path (base is "./"). */
export const img = (name: string) => `${import.meta.env.BASE_URL}img/${name}`

export const brand = {
  name: "TOGI",
  kana: "トギ",
  full: "TOGI RUNNING",
  model: "EDGE TR-1",
  price: 17600,
}

// Two real angles per colourway, then close-ups framed from the side shot.
const gallery = (side: string, front: string): SneakerView[] => [
  { src: side, label: "サイド" },
  { src: front, label: "フロント 3/4" },
  { src: side, label: "インサイド（反転）", mirror: true },
  { src: side, label: "ヒール", focus: [0.86, 0.42], zoom: 1.8 },
  { src: side, label: "ケージ & シューレース", focus: [0.42, 0.4], zoom: 1.8 },
  { src: side, label: "ミッドソール", focus: [0.5, 0.72], zoom: 1.7 },
  { src: side, label: "トゥ", focus: [0.14, 0.62], zoom: 1.8 },
]

export const variants: SneakerVariant[] = [
  {
    name: "Crimson",
    swatch: "#c8232c",
    tint: "#e0343c",
    src: img("crimson-side.webp"),
    gallery: gallery(img("crimson-side.webp"), img("crimson-34.webp")),
    stock: { "26.5": 3 },
  },
  {
    name: "Onyx",
    swatch: "#1f1d1e",
    tint: "#7d8590",
    src: img("onyx-side.webp"),
    gallery: gallery(img("onyx-side.webp"), img("onyx-34.webp")),
    stock: { "27.0": 2 },
    soldOut: ["25.0"],
  },
  {
    name: "Cloud",
    swatch: "#e6e2dd",
    tint: "#f0a37c",
    src: img("cloud-side.webp"),
    gallery: gallery(img("cloud-side.webp"), img("cloud-34.webp")),
    soldOut: ["27.5"],
  },
]

export const colourInfo = [
  { jp: "紅", name: "CRIMSON", code: "TG-E1-CR", note: "ブランドを象徴する紅。濡れた路面でも足元が映える、発売記念のファーストカラー。" },
  { jp: "墨", name: "ONYX", code: "TG-E1-OX", note: "アッパーからソールまで墨一色。かかとの赤いラグ3本だけが、TOGIの印です。" },
  { jp: "雲", name: "CLOUD", code: "TG-E1-CL", note: "汚れの目立ちにくいストーングレー。白いミッドソールで、街履きにもなじみます。" },
]

// One price across sizes; rating, review count and stock differ.
export const sizes: SneakerSize[] = [
  { label: "24.5", rating: 4.5, reviews: 38, stock: 9 },
  { label: "25.0", rating: 4.6, reviews: 71, stock: 14 },
  { label: "25.5", rating: 4.7, reviews: 96, stock: 11 },
  { label: "26.0", rating: 4.8, reviews: 142, stock: 18 },
  { label: "26.5", rating: 4.7, reviews: 128, stock: 12 },
  { label: "27.0", rating: 4.6, reviews: 104, stock: 7 },
  { label: "27.5", rating: 4.5, reviews: 57, stock: 5 },
  { label: "28.0", soldOut: true },
]

export const heroLabels: Partial<SneakerLabels> = {
  size: "SIZE (cm)",
  reviews: "REVIEWS",
  price: "PRICE（税込）",
  colour: "COLOUR",
  addToCart: "カートに入れる",
  soldOut: "SOLD OUT",
  added: "追加しました",
  inStock: "在庫あり・最短翌日発送",
  soldOutInColour: "このカラーは完売しました",
  onlyLeft: (n, size) => `${size}cm は残り${n}足`,
  toastNote: (colour, size) => `${colour.toUpperCase()} / ${size}cm`,
  saved: "お気に入りに追加",
  removed: "お気に入りから削除",
  saveToFavourites: "お気に入りに追加",
  holdToZoom: "長押しで拡大",
  tapToView: "タップで写真を見る",
  photos: "写真",
  closePhotos: "写真を閉じる",
  previousPhoto: "前の写真",
  nextPhoto: "次の写真",
  sizeSoldOut: (size) => `${size}cm（完売）`,
  viewAll: (n) => `写真${n}枚をすべて見る`,
}

export const stats = [
  { value: 268, unit: "g", label: "片足重量", sub: "26.5cm" },
  { value: 6, unit: "mm", label: "ドロップ", sub: "かかと32 / つま先26" },
  { value: 4.5, unit: "mm", label: "ラグ高", sub: "FANG GRIP", decimals: 1 },
  { value: 800, unit: "km", label: "想定走行距離", sub: "社内耐摩耗試験より" },
]

export type Scene = {
  id: string
  no: string
  en: string
  title: string
  lead: string
  body: string
  tags: string[]
  /** Index into `variants`: the colourway worn in the photo. */
  colour: number
  src: string
  alt: string
  /** object-position for the photo, so the shoes stay in frame when cropped. */
  focus: string
}

export const scenes: Scene[] = [
  {
    id: "nature",
    no: "01",
    en: "Into the wild",
    title: "大自然へ。",
    lead: "稜線の先まで、迷わず踏み出す。",
    body: "濡れた岩、浮いた砂利、木の根。4.5mmのラグが地面をつかみ、ロックプレートが突き上げを受け止めます。景色に見とれる余裕は、足元から生まれます。",
    tags: ["FANG GRIP 4.5mmラグ", "ロックプレート内蔵", "濡れても乾きやすいメッシュ"],
    colour: 0,
    src: img("scene-nature.webp"),
    alt: "山の稜線の岩の上に立ち、雲海の谷を見下ろすランナーの足元。赤い EDGE TR-1 を履いている",
    focus: "42% 70%",
  },
  {
    id: "city",
    no: "02",
    en: "In the city",
    title: "街へ、友達とカフェへ。",
    lead: "走らない日にも、履きたくなる。",
    body: "細身のシルエットと片足268gの軽さは、デニムにもチノにも合います。石畳を一日歩いても疲れにくく、帰り道にそのまま走り出すこともできます。",
    tags: ["片足268gの軽さ", "TOGI FOAM のクッション", "汚れが目立ちにくい CLOUD"],
    colour: 2,
    src: img("scene-city.webp"),
    alt: "カフェのテラス席で友人と過ごす3人の足元。中央の人がライトグレーの EDGE TR-1 を履いている",
    focus: "56% 70%",
  },
  {
    id: "sunset",
    no: "03",
    en: "Into the sunset",
    title: "夕焼けのランニングへ。",
    lead: "一日の終わりを、いちばん好きな時間に。",
    body: "仕事帰りの河川敷を、沈む夕日と同じペースで。日が落ちたあとも、4か所のリフレクターが後ろからのライトに応えます。",
    tags: ["360°リフレクター", "反発弾性68%のミッドソール", "舗装路で減りにくいラバー"],
    colour: 1,
    src: img("scene-sunset.webp"),
    alt: "夕焼けの川沿いを走るランナーのシルエット。黒い EDGE TR-1 を履いている",
    focus: "46% 60%",
  },
]

export type Tech = {
  id: string
  no: string
  name: string
  jp: string
  body: string
  facts: string[]
  /** Hotspot position on the side-profile photo, in %. */
  at: [number, number]
}

export const techs: Tech[] = [
  {
    id: "cage",
    no: "01",
    name: "KIRE CAGE",
    jp: "足を面でなく「線」で支える、ジグザグケージ。",
    body: "中足部を斜めに走る幅3mmのTPUライン。シューレースを締めると5本の線が同時に引き込まれ、土踏まずを下から包み上げます。面で覆わないぶん軽く、下りでも足が前へ滑りません。",
    facts: ["TPUライン 幅3mm × 5本", "アイレット直結の一体構造", "従来の補強パネル比 −22g"],
    at: [41, 52],
  },
  {
    id: "mesh",
    no: "02",
    name: "AIRWEAVE MESH",
    jp: "風は通す。砂は通さない。二層エアメッシュ。",
    body: "表は耐摩耗性の高い太番手、裏は目の細かい細番手。編み分けた二層構造が、蒸れを逃がしながら砂や小石の侵入を抑えます。水に浸かっても、約30分のランで乾きはじめます。",
    facts: ["通気度 従来比 +35%", "リサイクルポリエステル 52%", "つま先・かかとは人工皮革で補強"],
    at: [63, 43],
  },
  {
    id: "foam",
    no: "03",
    name: "TOGI FOAM",
    jp: "30km地点でも、沈まない。窒素発泡ミッドソール。",
    body: "超臨界窒素発泡のEVAブレンドを、かかと32mm・つま先26mmで成形。側面の波形は飾りではなく、着地で縦に潰れ、蹴り出しで横に逃げないための「溝」です。",
    facts: ["反発弾性 68%", "スタック 32mm / 26mm", "500km走行後のへたり −6%"],
    at: [55, 77],
  },
  {
    id: "grip",
    no: "04",
    name: "FANG GRIP",
    jp: "濡れた岩も、乾いた舗装も噛む。4.5mmラグ。",
    body: "前足部は進行方向に、かかとは逆向きに刃を立てた多方向ラグ。登りで掻き、下りで止めます。舗装路で減りにくい配合のラバーを選び、駅からトレイルヘッドまでの道も気になりません。",
    facts: ["ラグ高 4.5mm / 全38本", "ウェットグリップ 従来比 +18%", "中足部にロックプレート内蔵"],
    at: [30, 86],
  },
  {
    id: "heel",
    no: "05",
    name: "HEEL LOCK",
    jp: "かかとが浮かない。赤いTPUヒールクリップ。",
    body: "ミッドソールから立ち上がる赤いクリップが、かかとの骨を左右から挟みます。上端のリフレクターは、後方からのライトに約120m手前で反応。夜明け前の道でも存在を知らせます。",
    facts: ["外付けTPUクリップ", "360°リフレクター 4か所", "プルループ付き"],
    at: [89, 66],
  },
]

export const performance = [
  { label: "クッション", en: "CUSHION", v: 0.8 },
  { label: "反発", en: "RESPONSE", v: 0.7 },
  { label: "グリップ", en: "GRIP", v: 0.9 },
  { label: "軽さ", en: "LIGHTNESS", v: 0.75 },
  { label: "安定性", en: "STABILITY", v: 0.85 },
  { label: "通気性", en: "BREATHABILITY", v: 0.8 },
]

export const specs: [string, string][] = [
  ["品名 / 品番", "TOGI EDGE TR-1 / TG-E1"],
  ["カテゴリー", "ロード＆トレイル兼用（ドア・トゥ・トレイル）"],
  ["重量", "約268g（26.5cm 片足）"],
  ["スタックハイト", "かかと 32mm / つま先 26mm（ドロップ 6mm）"],
  ["アッパー", "二層エアメッシュ（再生ポリエステル52%）・人工皮革・TPU"],
  ["ミッドソール", "TOGI FOAM（窒素発泡EVAブレンド）＋ TPUヒールクリップ"],
  ["アウトソール", "FANG GRIP ラバー（ラグ高 4.5mm）"],
  ["足幅", "2E相当（標準）"],
  ["サイズ", "24.5〜28.0cm（0.5cm刻み）"],
  ["カラー", "CRIMSON / ONYX / CLOUD"],
  ["価格", "17,600円（税込）"],
  ["生産国", "ベトナム（企画・設計：日本）"],
]

export const voices = [
  {
    name: "K.M. さん",
    meta: "38歳・ラン歴9年 / フルマラソン 3:18",
    size: "26.5cm・CRIMSON",
    rating: 5,
    title: "家から山頂まで、履き替えなしで行ける。",
    body: "自宅から登山口まで舗装路を6km走り、そのまま里山を一周するのが週末の定番です。以前はロードで底が減るのが気になっていましたが、これは200km走ってもラグの角が残っています。下りで足が前に詰まらないのも助かります。",
  },
  {
    name: "S.A. さん",
    meta: "29歳・ラン歴2年 / 10kmレース中心",
    size: "24.5cm・CLOUD",
    rating: 5,
    title: "トレイル用なのに、ゴツく見えない。",
    body: "はじめてのトレイルシューズです。普段のジョグにも使いたかったので見た目で選びましたが、雨上がりの公園の土でも滑らず、びっくりしました。サイズは普段どおりでぴったり。甲は少しゆとりがあります。",
  },
  {
    name: "T.Y. さん",
    meta: "46歳・ラン歴15年 / 100kmウルトラ完走",
    size: "27.0cm・ONYX",
    rating: 4,
    title: "40kmを過ぎてからの「沈まなさ」が違う。",
    body: "後半にミッドソールが潰れて足裏が痛くなるのが悩みでしたが、50kmの練習でも底つき感がありませんでした。もう少しつま先の補強が厚ければ、岩場でも満点です。次のモデルにも期待しています。",
  },
]

export const ratingBreakdown = [
  { stars: 5, pct: 72 },
  { stars: 4, pct: 21 },
  { stars: 3, pct: 5 },
  { stars: 2, pct: 1 },
  { stars: 1, pct: 1 },
]

export const sizeTable = [
  ["24.5", "6.5", "39", "〜24.2"],
  ["25.0", "7", "40", "〜24.7"],
  ["25.5", "7.5", "40.5", "〜25.2"],
  ["26.0", "8", "41", "〜25.7"],
  ["26.5", "8.5", "42", "〜26.2"],
  ["27.0", "9", "42.5", "〜26.7"],
  ["27.5", "9.5", "43", "〜27.2"],
  ["28.0", "10", "44", "〜27.7"],
]

export const faqs = [
  {
    q: "ロードとトレイル、どちらに向いていますか？",
    a: "どちらも走れる「ドア・トゥ・トレイル」設計です。舗装路と未舗装路がおよそ半々のコース、里山や河川敷、整備された登山道を想定しています。岩場の続く高山や、ぬかるみの深いコースには、より深いラグの専用モデルをおすすめします。",
  },
  {
    q: "サイズはどう選べばよいですか？",
    a: "ふだんのランニングシューズと同じサイズをお選びください。足幅は2E相当の標準幅です。下りの多いコースを走る方、厚手のソックスを履く方、足幅が広い方は0.5cm大きめがおすすめです。届いてから30日間は、室内試着のみであればサイズ交換を無料で承ります。",
  },
  {
    q: "防水ですか？",
    a: "防水ではありません。EDGE TR-1は「濡れないこと」より「早く乾くこと」を優先し、通気性の高い二層メッシュを採用しています。雨の日や渡渉で濡れても水が抜けやすく、走りながら乾いていきます。",
  },
  {
    q: "どのくらいの距離で買い替えになりますか？",
    a: "社内の耐摩耗試験では約800kmを目安としています。体重や路面、走り方で前後しますが、ラグの高さが半分以下になった、ミッドソール側面に深いシワが入った、といった状態が買い替えのサインです。",
  },
  {
    q: "お手入れの方法を教えてください。",
    a: "泥は乾いてからブラシで落とし、汚れが気になる部分は中性洗剤を薄めたぬるま湯で手洗いしてください。インソールを外し、風通しのよい日陰で乾かします。洗濯機・乾燥機・直射日光・ドライヤーは、接着や発泡素材を傷めるため避けてください。",
  },
  {
    q: "送料と返品について教えてください。",
    a: "全国送料無料です。平日14時までのご注文は当日出荷、最短で翌日にお届けします。未使用品に限り、到着から30日以内の返品・サイズ交換を無料で承ります（往復送料も当社負担）。",
  },
]

export const story = [
  { year: "2019", text: "新潟・燕三条の刃物問屋に勤めていた創業者が、趣味のトレイルランで「研ぎの考え方は靴にも使える」と気づく。" },
  { year: "2021", text: "東京・蔵前の倉庫を改装し、3人でTOGIを設立。試作ラスト（木型）は2年間で41本。" },
  { year: "2024", text: "プロトタイプ「EDGE 0」を100足限定で配布。延べ6万kmの走行データを回収。" },
  { year: "2026", text: "初の量産モデル EDGE TR-1 を発売。" },
]

export const nav = [
  { href: "#concept", label: "CONCEPT", jp: "コンセプト" },
  { href: "#scene", label: "SCENE", jp: "シーン" },
  { href: "#technology", label: "TECHNOLOGY", jp: "テクノロジー" },
  { href: "#spec", label: "SPEC", jp: "スペック" },
  { href: "#colour", label: "COLOUR", jp: "カラー" },
  { href: "#voice", label: "VOICE", jp: "レビュー" },
  { href: "#story", label: "STORY", jp: "ブランド" },
  { href: "#faq", label: "FAQ", jp: "よくある質問" },
]
