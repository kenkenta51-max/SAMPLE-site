# このリポジトリでの作業ルール

## 画像生成

- 画像生成は **Codex（ChatGPTログイン）の画像生成** を使う。
- Google の Gemini API（generativelanguage.googleapis.com / Nano Banana など）は、APIクレジットを消費するため**画像生成に使わない**。環境で使える状態でも呼ばない。
- Codex CLI が入っていなければ `npm i -g @openai/codex` で入れ、未ログインなら `codex login --device-auth` で表示されるURLとコードをユーザーに伝えてログインしてもらう。
- 生成例: `codex exec --skip-git-repo-check "画像生成ツールで〇〇の写真を作り、<保存先パス> に保存して"`
- Codex が使えない（ログインできない等）ときは、勝手に他の有料APIへ切り替えず、ユーザーに確認する。
