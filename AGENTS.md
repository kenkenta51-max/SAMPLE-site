# SAMPLE-site の作業ルール（Codex 用・2026-12-20 引っ越し）

サンプルサイトを1つのリポジトリで管理し、GitHub Pages で公開する場所。手順の詳しい説明は `README.md`。
`CLAUDE.md`・`.claude/` は Claude 時代の原本（参考用。書きかえない）。全体の決まりは `~/.codex/AGENTS.md`。

## API クレジットの使い方（最優先）
- API クレジットを使う API（Gemini API: generativelanguage.googleapis.com、OpenAI API: api.openai.com など）は、**音声生成（TTS・ナレーション）のときだけ**使う。
- 画像生成・文章生成・翻訳・要約など、音声以外では使わない。使える状態でも呼ばない。
- `.codex/hooks.json` の見張り（`.codex/hooks/guard-paid-api.py`）が、音声以外の呼び出しを止める。止められたら回避せず、ユーザーに確認する。

## 画像生成
- 画像は **Codex 自身の画像生成機能**（ChatGPT のプランの枠）で作る。OpenAI の API キーは不要。ユーザーに登録させない・求めない。
- gpt-image などの OpenAI API や、Gemini API（Nano Banana など）を直接呼んで画像を作らない。
- 画像生成が使えないときは、ほかの有料 API に切りかえず、ユーザーに確認する。

## 「サンプルサイトへ登録・公開して」と言われたら
1. このフォルダで `git pull`
2. `sites/<slug>/` に `index.html` と使うファイルだけを入れる
3. `sites.json` の最後に登録する（source_repository は SAMPLE-site、source_commit と original_url は null、public_directory は "."）
4. `python scripts/build.py` と `python scripts/audit.py`（この PC では `python3` ではなく `python`）
5. 変更の一覧をユーザーに見せ、OK をもらってから main に push。GitHub Actions が2分ほどで公開する
- 公開 URL：https://kenkenta51-max.github.io/SAMPLE-site/sites/<slug>/（一覧は /SAMPLE-site/）
- この PC に gh はない。git の名前とメールはこのリポジトリだけに設定済み（`kenkenta51-max`／noreply のアドレス）。本物のメールアドレスを出さない
- ゲームやファンサイトは別の公開先（`claude-code-original-WEBsite`、ブラウザゲームは `sample-game`）

## サイトの仕上げ
- 公開前に `impeccable`・`ui-ux-pro-max`・`frontend-design` で粗を直す。AI っぽい見た目を直すときは `unslop`（Codex に入っていなければ、`unslop/` フォルダの過去の例を参考にする）
- 架空のお店のデモは「架空のお店のデモです」と書く。実在のお店の名前・ロゴ・写真は許可をとってから
- 紹介動画を作るときは `C:\Users\kenke\Documents\インスタ運用\AI作業部屋`（TOGI型）で作る
