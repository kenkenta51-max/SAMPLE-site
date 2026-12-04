# 素材の発注書（ChatGPT / Codex 用）

下の表の素材（落書き4枚・FVのクレヨン背景2枚・地図）は、Codex の画像生成で作って差し替え済みです。
落書きと地図は、生成した画像から紙の地色を抜いて背景透過にしています。
ロゴ（`wm-lines.webp` / `wm-full.webp`）と OGP だけは `crayon.js` の描画エンジンで描いたものです。
作り直すときは、下のプロンプトで画像を作り、**同じファイル名・同じサイズ**で置き換えます。

共通の指定（毎回プロンプトの先頭に付ける）:

> 5歳の子どもがクレヨンで描いた絵。線はふるえ、塗りはぐしゃぐしゃで、紙の白が透けて見える。
> 上手に描かない。文字・サイン・枠は入れない。写真ではなく、紙を真上からスキャンしたような見た目。

| 置き換えるファイル | サイズ | 参考に添付する画像 | プロンプト |
|---|---|---|---|
| `assets/crayon/doodle-strawberry.webp` | 480×480・背景透過 | `assets/story/doodle-donut-crop.webp` | ピンクのフロスティングのドーナツ。茶色のふちどり、ピンクの斜めの塗り、短いカラフルな線が6本。背景は透明。 |
| `assets/crayon/doodle-cocoa.webp` | 480×480・背景透過 | 同上＋`assets/builder/donut-cocoa.webp` | 同じ構図で、塗りをこげ茶に。 |
| `assets/crayon/doodle-lemon.webp` | 480×480・背景透過 | 同上＋`assets/builder/donut-lemon.webp` | 同じ構図で、塗りを黄色に。 |
| `assets/crayon/doodle-ube.webp` | 480×480・背景透過 | 同上＋`assets/builder/donut-ube.webp` | 同じ構図で、塗りを紫に。 |
| `assets/fv/bg/bg-crayon.webp` | 1536×864 | `assets/fv/bg/bg-real.webp` | 添付画像と**同じ位置・同じ形**のピンクのたれを、黄色い画用紙にピンクのクレヨンで塗ったもの。ほかは黄色い紙のまま。 |
| `assets/fv/bg/bg-crayon-sp.webp` | 864×1536 | `assets/fv/bg/bg-real-sp.webp` | 同上（縦長）。 |
| `assets/crayon/map.webp` | 1080×720・背景透過 | 現在の `map.webp` | 駅（左下）から灰色の道が右へ進み、赤いポストの角で上に曲がり、右上のドーナツ屋（屋根の上にピンクのドーナツ）に着く地図。木・太陽・花・緑の電車。文字は入れない。配置は添付と同じ。 |

注意:

- `bg-crayon` は、動画の途中で `bg-real`（本物のフロスティング）に切り替わります。たれの位置がずれると切り替えが不自然になります。
- 地図の上の文字（「えき」「ここ まがる」など）はHTMLで重ねています。絵の配置を変えた場合は `index.html` の `.ml` の `--x` `--y` を直してください。
- ロゴ（`wm-lines.webp` / `wm-full.webp`）は2枚がぴったり重なる必要があるため、差し替えはおすすめしません。
