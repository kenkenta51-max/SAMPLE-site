# このリポジトリでの作業ルール

## APIクレジットの使い方（最優先ルール）

- APIクレジットを消費するAPI（Gemini API: generativelanguage.googleapis.com、OpenAI API: api.openai.com など）は、**音声生成（TTS・ナレーションなど）のときだけ**使う。
- 画像生成・文章生成・翻訳・要約など、音声以外の用途では使わない。環境で使える状態でも呼ばない。
- `.claude/hooks/guard-paid-api.py` が、音声生成以外での呼び出しを自動でブロックする。ブロックされたら回避策を探さず、Codex を使うか、ユーザーに確認する。

## 画像生成

- 画像生成は **Codex（ChatGPTログイン）の画像生成** を使う。ChatGPT のサブスクリプション枠で動くため、**OpenAI の APIキーは不要**。
- **OpenAI の APIキー（api.openai.com 用）をユーザーに登録させない・求めない。** gpt-image などの OpenAI API を直接呼んで画像を作るのは禁止（APIクレジットを消費するため）。必ず `codex exec` 経由で生成する。
- Google の Gemini API（generativelanguage.googleapis.com / Nano Banana など）は、APIクレジットを消費するため**画像生成に使わない**。環境で使える状態でも呼ばない。
- Codex CLI が入っていなければ `npm i -g @openai/codex` で入れ、未ログインなら `codex login --device-auth` で表示されるURLとコードをユーザーに伝えてログインしてもらう。
- 生成例（動作確認済み）: `codex exec --skip-git-repo-check --sandbox workspace-write "画像生成ツールで〇〇の写真を作り、このフォルダに xxx.png として保存して"`（保存したいフォルダで実行する。1枚に数分かかることがある）
- ログイン状態は `codex login status` で確認できる（`Logged in using ChatGPT` ならOK）。
- Codex が使えない（ログインできない等）ときは、勝手に他の有料APIへ切り替えず、ユーザーに確認する。
