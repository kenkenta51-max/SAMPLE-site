# TOGI RUNNING — EDGE TR-1

架空のスニーカーブランド「TOGI（トギ）」のブランドサイトです。商品・価格・数値・レビュー・会社情報はすべてフィクションで、注文・決済・メール送信は行いません。

## 構成

- `app/` … ソース（Vite + React 19 + TypeScript + Tailwind CSS v4、shadcn のディレクトリ構成）
- `dist/` … 公開用のビルド済みファイル（GitHub Pages はここを配信）

```
app/src/
  components/ui/sneaker-product-hero.tsx   FVのヒーロー（21st.dev のコンポーネント）
  components/ui/button.tsx, reveal.tsx     共通UI
  components/sections/site-chrome.tsx      ヘッダー・カート・フッター・見出し・斜めバー
  components/sections/sections-top.tsx     FV・マーキー・コンセプト・シーン・テクノロジー
  components/sections/sections-bottom.tsx  スペック・カラー・レビュー・サイズ・ストーリー・FAQ・CTA
  data/product.ts                          原稿と商品データ（文言の変更はここ）
  index.css                                デザイントークンとブランド用スタイル
app/public/img/                            商品写真・イメージ写真（WebP）
```

## 開発とビルド

```sh
cd sites/togi-running/app
npm install
npm run dev      # 開発サーバー
npm run build    # 型チェック後、../dist/ に出力
```

## ヒーローコンポーネントへの変更点

元の `sneaker-product-hero` から、次の3点だけ変えています。

- `labels` プロパティを追加し、表示文言を日本語にできるようにした（未指定なら英語）
- 価格を桁区切りで表示（`¥17,600`）
- サイズボタンを折り返し可能にし、8サイズを2段で表示

色・書体などブランドに合わせた調整は、コンポーネント本体ではなく `index.css` の `.togi-hero` で上書きしています。

## 画像

添付動画の靴は2足組・斜め向きで文字が重なっており、ヒーローが必要とする「片足・真横・つま先左・透過背景」に使えなかったため、同じ意匠（赤メッシュ、黒のオーバーレイ、シルバーのジグザグケージ、グレーのミッドソール、赤いラグソール）でCanvaのAI画像生成を使って作り直しました。緑背景で生成し、透過処理をしています。
