# Big burger Diner

Canvaのメニュー表「茶色 モダン ハンバーガー レストラン メニュー（A4）」をもとにした、ハンバーガー店のLP兼モバイルオーダーのデモです。

## v2（グリル・ダイナー版）
- トンマナ: Coal #141110 / Ember #FF5A1F / Mustard #F2B33D / Cream #F4EBDD、Anton + Zen Kaku Gothic New。
- FV: AI生成動画（vidIQ / MiniMax H3、4シーン）をffmpegで11秒ループに編集。
  - PC `assets/video/fv-pc.mp4`（1280×720・約1.9MB）／スマホ `fv-sp.mp4`（540×960・約1.2MB）。
  - 先にポスター画像を表示。reduced-motion時は自動再生しない。一時停止ボタンあり。画面外では停止。
  - コピー・CTAは動画に焼き込まずHTMLで重ねる。本日の営業状況を表示。
- 構成: FV / STORY / CRAFT（動画のコマを使った4工程）/ RANKING / MOBILE ORDER / VOICES + Instagram / TAKEOUT（支払い・アレルギー）/ ACCESS（地図）
- カスタマイズ → カート → 注文確認 → 送信演出 → 完了チケット（デモ。実際の注文・決済は行いません）
- 旧FVの連番フレーム（12MB）は削除。

レビュー・ランキング・アレルギー表・住所・電話番号・Instagramはデモ用の仮情報です。
