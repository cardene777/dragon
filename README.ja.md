# dragon

> 動く図を、人も AI も書きやすい記法で書く。

[English](README.md)

<p>
<a href="CHANGELOG.md"><img src="docs/readme/badges/npm.svg" alt="npm version"></a>
<a href="LICENSE"><img src="docs/readme/badges/license.svg" alt="license MIT"></a>
<a href="https://cardene777.github.io/dragon/"><img src="docs/readme/badges/catalog.svg" alt="catalog"></a>
</p>

<picture>
<source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/hero-dark.png">
<img src="docs/readme/ja/hero.png" alt="構成図、フロー図、シーケンス図、円グラフ、ツリー図、ガントチャートの見本を3列2行に並べた絵">
</picture>

ページでは止まった図で開き、押した所の流れが順に光る。
動画と`GIF`では段ごとに動く。
ツリー図は組織図、サイトのページ、Merkle木のように、親から子へ枝分かれする物を描く。

dragon は、短い文の file から段ごとに動く図を描く。
箱と、箱をつなぐ線と、線の上を運ばれる物を描き、段を送るごとに話が進む。
人も AI も同じ dragon記法で図を書き、記法は原本の JSON と行き来できる。
同じ原本をページに置いて動かし、mp4、GIF、HTML、PNG、SVG にも書き出せる。

見本帳 (全ての種類の図と、書くとその場で動く編集画面) は <https://cardene777.github.io/dragon/> にある。

## mermaidとの違い

| | mermaid | dragon |
|---|---|---|
| 出来上がる物 | 止まった1枚の絵 | 段ごとに動く図。線が光り、札が運ばれ、値が変わる |
| 見た目 | 図ごとに選ぶテーマ | 全ての種類が読む、色と字の大きさと余白の1つの表 |
| 書き出し | mermaid-cliでSVG、PNG、PDF | `dragon export`でMP4、GIF、HTML、PNG |
| AIで書く時 | 描く時に出る読めない所の誤り | `dragon check`が誤りの行と列を示し、skillがAIに記法を教える |
| GitHubでの見え方 | `mermaid`の塊をその場で描く | 書き出した絵で見せる。scriptの1行で、どのページでも動かせる |

## 考え方

dragon は、ブロックを組み立てて図を作る道具である。
レゴのように、決まった形のブロックを組み合わせて、どの種類の図も同じ見た目で組み立てる。

| ブロック | 何か | 例 |
|---|---|---|
| コアブロック | 2 つ以上の種類の図で使い回すブロック | 箱 (`box`)、段 (`step`)、色、絵柄 |
| 個別ブロック | 1 つの種類の図だけで使うブロック | シーケンス図の生存線、構成図の区画 (`group`) |
| 接続ブロック | 2 つのブロックを結ぶブロック | 線 (`->`)、Gitのブランチ図の merge |

図は、ブロックを組み立てたものである。
図の種類は、ブロックの並べ方と、受け付ける付け方だけを決める。
どの図でどのブロックを使えるかは、ブロックの付け方から決まる。
色と字の大きさと余白は 1 つの表が持ち、全てのブロックがそこから読むので、どの図も同じ見た目に揃う。

ブロックは、使う人が自分の手元でも足せる。
今の箱と線と印のどれかを元にして形と色の役を替えたブロックを、データだけの定義で書く ([ブロックを足す](https://github.com/cardene777/dragon/blob/main/packages/dragon/README.ja.md#ブロックを足す))。
図の種類と、元にできるブロックを増やす時は、この repo への pull request か fork で足す。

もう 1 つの軸は、mermaid と同じ手軽さで書けて、そのまま表示まで出ることである。

- 書く字が短い。図の種類の語と `A -> B: 名前` の 2 行で図になり、線に出た名前が箱になる
- script の 1 行で出る。ページに script の 1 行と記法の塊を置くだけで、動く図になる
- AI が速く書ける。AI も人と同じ記法で書き、読む処理の誤りの文が示す行と列を直す。JSON は原本として残り、記法と行き来できる
- 軽くて速い。ページは、書いた図が使うブロックだけを読む

記法は mermaid を手本にした独自の形で、mermaid とは互換にしない。
`-->|文|` のような読みにくい形を持たず、行の頭の英語の語だけで何の行かが分かる形を選んだ。

## 入れ方

```sh
npm install @cardenelabs/dragon
```

## AI に図を書かせる

dragon の skill は、AI に dragon記法で図を書かせ、`dragon check` で確かめて読めるまで直させる。
Claude Code では、この repo をプラグインの置き場に足してから、プラグインを入れる。

```text
/plugin marketplace add cardene777/dragon
/plugin install dragon@dragon
```

ほかの AI では、この repo の skill のフォルダー (`plugins/dragon/skills/dragon`) を、その AI が skill を読む場所へ写す。
AI は `SKILL.md` から読み始め、描く図の種類の参照の file だけを読む。
プラグインの版は npm の `@cardenelabs/dragon` の版と同じで、skill は入れた版を `dragon --version` で確かめる。

## 最初の図

```dragon
sequence

ブラウザ -> アプリ: GET /login
アプリ -> ブラウザ: ログインのページを返す
```

図の種類の語と、箱どうしを `->` で結ぶ行だけで図になる。
線に出た名前が箱になり、線 1 本が 1 段になって書いた順に光る。
箱に見せる名前や添え書きを付け、段に題と本文を付ける時は、`box` と `step` の行を書く。

```dragon
sequence ログインを頼む

box ブラウザ as 利用者のブラウザ [note: 利用者が操作する]
box アプリ [note: ログインを頼む側]

step ログインを押す
  say 利用者がアプリのログインを押す。
  ブラウザ -> アプリ: GET /login
```

見本帳の編集画面に貼ると、その場で動く。
自分のページに出す時は、ページに script の 1 行と、記法を書いた `<pre class="dragon">` の塊を置くと、塊が動く図になる ([script の 1 行でページに出す](packages/dragon/README.ja.md#script-の-1-行でページに出す))。
package を import して描く時は、`parseNotation` で読んだ結果を `mountDiagram` に渡す ([ページに置く](packages/dragon/README.ja.md#ページに置く))。

## 描ける図

### つくり

| 種類 | 見どころ |
|---|---|
| [構成図](packages/dragon/examples/quick-start.md#構成図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/architecture-dark.png"><img src="docs/readme/ja/kinds/architecture.png" alt="構成図" width="260"></picture> | 仕組みを作る部品と、その間を何が流れるかを見せる。 |
| [お金の流れ図](packages/dragon/examples/quick-start.md#お金の流れ図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/pipe-dark.png"><img src="docs/readme/ja/kinds/pipe.png" alt="お金の流れ図" width="260"></picture> | お金やトークンが、どこからどこへいくら動くかを見せる。 |
| [レイヤー図](packages/dragon/examples/quick-start.md#レイヤー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/layers-dark.png"><img src="docs/readme/ja/kinds/layers.png" alt="レイヤー図" width="260"></picture> | 上の層を下の層が支える作りを、積んで見せる。 |

### 手順

| 種類 | 見どころ |
|---|---|
| [フロー図](packages/dragon/examples/quick-start.md#フロー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/flow-dark.png"><img src="docs/readme/ja/kinds/flow.png" alt="フロー図" width="260"></picture> | 条件で分かれる手順を、問いと答えの道で見せる。 |
| [シーケンス図](packages/dragon/examples/quick-start.md#シーケンス図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/sequence-dark.png"><img src="docs/readme/ja/kinds/sequence.png" alt="シーケンス図" width="260"></picture> | だれがだれに何を頼み、何が返るかを、上から順に見せる。 |
| [状態遷移図](packages/dragon/examples/quick-start.md#状態遷移図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/state-dark.png"><img src="docs/readme/ja/kinds/state.png" alt="状態遷移図" width="260"></picture> | 1つの物が、どの状態からどの状態へ変わるかを見せる。 |
| [ステップ図](packages/dragon/examples/quick-start.md#ステップ図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/steps-dark.png"><img src="docs/readme/ja/kinds/steps.png" alt="ステップ図" width="260"></picture> | 始めから終わりまでの手順を、1本の道で見せる。 |
| [循環図](packages/dragon/examples/quick-start.md#循環図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/cycle-dark.png"><img src="docs/readme/ja/kinds/cycle.png" alt="循環図" width="260"></picture> | くり返す仕事や季節を、輪にして見せる。 |
| [Gitのブランチ図](packages/dragon/examples/quick-start.md#gitのブランチ図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/git-dark.png"><img src="docs/readme/ja/kinds/git.png" alt="Gitのブランチ図" width="260"></picture> | 枝ごとのコミットと、取り込む順番を見せる。 |

### つながり

| 種類 | 見どころ |
|---|---|
| [ER図](packages/dragon/examples/quick-start.md#er図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/er-dark.png"><img src="docs/readme/ja/kinds/er.png" alt="ER図" width="260"></picture> | 表と表が、どの列でつながるかを見せる。 |
| [マインドマップ](packages/dragon/examples/quick-start.md#マインドマップ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/mind-dark.png"><img src="docs/readme/ja/kinds/mind.png" alt="マインドマップ" width="260"></picture> | 1つの言葉から、考えを枝に広げる。 |
| [ツリー図](packages/dragon/examples/quick-start.md#ツリー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/tree-dark.png"><img src="docs/readme/ja/kinds/tree.png" alt="ツリー図" width="260"></picture> | 親から子へ枝分かれする物を、上から下へ見せる。 |
| [対応図](packages/dragon/examples/quick-start.md#対応図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/match-dark.png"><img src="docs/readme/ja/kinds/match.png" alt="対応図" width="260"></picture> | 左の物が、右のどれに当たるかを線で結ぶ。 |
| [ネットワーク図](packages/dragon/examples/quick-start.md#ネットワーク図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/net-dark.png"><img src="docs/readme/ja/kinds/net.png" alt="ネットワーク図" width="260"></picture> | 物どうしのつながりと、その強さを見せる。 |

### 時間と数

| 種類 | 見どころ |
|---|---|
| [グラフ](packages/dragon/examples/quick-start.md#グラフ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/chart-dark.png"><img src="docs/readme/ja/kinds/chart.png" alt="グラフ" width="260"></picture> | 棒、折れ線、円、ファネル、ウォーターフォール、ドットで数を比べる。 |
| [タイムライン](packages/dragon/examples/quick-start.md#タイムライン)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/time-dark.png"><img src="docs/readme/ja/kinds/time.png" alt="タイムライン" width="260"></picture> | いつ何が起きたかを、時刻の線の上に並べる。 |
| [ガントチャート](packages/dragon/examples/quick-start.md#ガントチャート)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/plan-dark.png"><img src="docs/readme/ja/kinds/plan.png" alt="ガントチャート" width="260"></picture> | 作業の始まりと終わりを、日付の上に帯で並べる。 |
| [サンキー図](packages/dragon/examples/quick-start.md#サンキー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/sankey-dark.png"><img src="docs/readme/ja/kinds/sankey.png" alt="サンキー図" width="260"></picture> | 全体が、どこへいくつ分かれるかを見せる。 |
| [計算式の図](packages/dragon/examples/quick-start.md#計算式の図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/sum-dark.png"><img src="docs/readme/ja/kinds/sum.png" alt="計算式の図" width="260"></picture> | 足す物と引く物を並べ、答えまでの計算を見せる。 |
| [ゲージ](packages/dragon/examples/quick-start.md#ゲージ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/scale-dark.png"><img src="docs/readme/ja/kinds/scale.png" alt="ゲージ" width="260"></picture> | 今の値が足りないか、ちょうどよいかを目盛りで見せる。 |
| [ヒートマップ](packages/dragon/examples/quick-start.md#ヒートマップ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/heat-dark.png"><img src="docs/readme/ja/kinds/heat.png" alt="ヒートマップ" width="260"></picture> | 多い所ほど濃い色で、混む時間や場所を見せる。 |
| [数字のカード](packages/dragon/examples/quick-start.md#数字のカード)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/stat-dark.png"><img src="docs/readme/ja/kinds/stat.png" alt="数字のカード" width="260"></picture> | 大事な数字を、カードに大きく出す。 |

### 比べる

| 種類 | 見どころ |
|---|---|
| [判定表](packages/dragon/examples/quick-start.md#判定表)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/judge-dark.png"><img src="docs/readme/ja/kinds/judge.png" alt="判定表" width="260"></picture> | 条件を1つずつ見て、通すか断るかを決める。 |
| [4象限マトリクス](packages/dragon/examples/quick-start.md#4象限マトリクス)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/matrix-dark.png"><img src="docs/readme/ja/kinds/matrix.png" alt="4象限マトリクス" width="260"></picture> | 2つの軸で物を分け、どこに入るかを見せる。 |
| [ビフォーアフター図](packages/dragon/examples/quick-start.md#ビフォーアフター図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/compare-dark.png"><img src="docs/readme/ja/kinds/compare.png" alt="ビフォーアフター図" width="260"></picture> | 前と後、または2つの案を、行ごとに比べる。 |
| [比較表](packages/dragon/examples/quick-start.md#比較表)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/table-dark.png"><img src="docs/readme/ja/kinds/table.png" alt="比較表" width="260"></picture> | いくつもの候補を列に並べ、行ごとに比べる。 |
| [ベン図](packages/dragon/examples/quick-start.md#ベン図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/venn-dark.png"><img src="docs/readme/ja/kinds/venn.png" alt="ベン図" width="260"></picture> | 集まりどうしの重なりと、重なる数を見せる。 |
| [対比図](packages/dragon/examples/quick-start.md#対比図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/pairs-dark.png"><img src="docs/readme/ja/kinds/pairs.png" alt="対比図" width="260"></picture> | 2つの仕組みの部品を、1対1で並べる。 |

### 部分と持ち場

| 種類 | 見どころ |
|---|---|
| [担当表](packages/dragon/examples/quick-start.md#担当表)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/lineup-dark.png"><img src="docs/readme/ja/kinds/lineup.png" alt="担当表" width="260"></picture> | だれが何を受け持ち、どこまで進んだかを列で見せる。 |
| [受け渡し図](packages/dragon/examples/quick-start.md#受け渡し図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/cards-dark.png"><img src="docs/readme/ja/kinds/cards.png" alt="受け渡し図" width="260"></picture> | カードや券が、だれの手からだれの手へ移るかを見せる。 |
| [入れ子図](packages/dragon/examples/quick-start.md#入れ子図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/nest-dark.png"><img src="docs/readme/ja/kinds/nest.png" alt="入れ子図" width="260"></picture> | 広い範囲の中に、狭い範囲を入れて見せる。 |
| [分解図](packages/dragon/examples/quick-start.md#分解図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/parts-dark.png"><img src="docs/readme/ja/kinds/parts.png" alt="分解図" width="260"></picture> | 番号や文を部分に分け、どこが何を表すかを見せる。 |
| [割り当て図](packages/dragon/examples/quick-start.md#割り当て図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/stock-dark.png"><img src="docs/readme/ja/kinds/stock.png" alt="割り当て図" width="260"></picture> | 在る物を、だれにどれだけ割り当てるかを見せる。 |
| [シミュレーション図](packages/dragon/examples/quick-start.md#シミュレーション図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/try-dark.png"><img src="docs/readme/ja/kinds/try.png" alt="シミュレーション図" width="260"></picture> | 値を入れてボタンを押し、結果がどう変わるかを試す。 |
| [購入を試す図](packages/dragon/examples/quick-start.md#購入を試す図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/checkout-dark.png"><img src="docs/readme/ja/kinds/checkout.png" alt="購入を試す図" width="260"></picture> | 数量や配送を変えて、支払いの結果まで試す。 |


## できること

| 項目 | 形 |
|---|---|
| 原本 | 図の種類と題と段の骨組みに、ブロックの名前ごとの欄 (`blocks`) を持つ JSON。バージョンを持ち、古いバージョンは読む時に変換する |
| 人が書く記法 | 行の頭の英語の語で行の種類が決まる dragon記法 (下の節)。JSON と行き来でき、書き戻す時は整えた形で出す。名前と文は日本語でも書ける |
| 描く部品 | 原本をページに描き、段ごとに動かす |
| 描ける図 | 35種類。上の一覧から選べます。 |
| 書き出し | 同じ原本から mp4、GIF、HTML、PNG、SVG を書き出す命令 `dragon export` |
| HTMLの形 | 図は、記法の1行を`<dg-sequence>`や`<dg-box>`のような1つの要素にしたHTMLでも書ける。命令`dragon convert`が記法とmdのページをHTMLに変え、HTMLを記法とmdに戻す |

## dragon記法

人は dragon記法で図を書く。
どの行も次の決まり 4 つに従う。

1. 行の種類は行の頭の英語の語で決まる。矢印の行だけは箱の名札から始まる
2. 鍵と値はコロンで区切り、属性は `[ ]` の中に `,` で並べる
3. 空白を含む名前と文は、行末か `[` の前に置く。`,` か `]` を含む値と、`[` を含む名前だけを `"` で囲む
4. 入れ子は `group … end` と場面の `scene … end` だけ。段は次の `step` までで、字下げは読みやすさのために付ける。`say` の続きの行だけは `say` より深く字下げする

全ての行の形と、図の種類ごとの書き方は[書き方の手引き](packages/dragon/examples/quick-start.md)にある。
種類ごとの見本の全文は[`packages/dragon/examples`](packages/dragon/examples)にある。

### 配置と押した時の説明

配置は自動で決まります。`row` と `gap` で箱の並びと間隔を指定できます。
`about` と `info` は、図の項目を押すと開く説明を書きます。

```dragon
architecture 注文を届ける
box app as 注文画面
box ware as 倉庫
row app, ware
gap across 110
about ware: 注文に合わせて品物を用意する。
info ware 技術: PostgreSQL
step 注文を渡す
  app -> ware: 注文
```

### 書きやすいJSON

`version` を省き、箱と段の線を書きます。

```json
{
  "kind": "architecture",
  "title": "注文を届ける",
  "boxes": [{"id": "app", "name": "注文画面"}, {"id": "ware", "name": "倉庫"}],
  "steps": [{"title": "注文を渡す", "lines": [{"from": "app", "to": "ware", "text": "注文"}]}]
}
```


## 詳しい書き方

| 読む物 | 何が書いてあるか |
|---|---|
| [`packages/dragon/README.ja.md`](packages/dragon/README.ja.md) | ページに置く書き方、HTMLで書く書き方、他のツールへの組み込み、図の種類の部品を後から読む書き方、ブロックを足す書き方、書き出し |
| [書き方の手引き](packages/dragon/examples/quick-start.md) | 全ての行の形と属性と、図の種類ごとの書き方 |
| [`CHANGELOG.ja.md`](CHANGELOG.ja.md) | 版ごとの変更と、前の形の記法を書き直す対応表 |

## 手伝う

Issue と pull request を歓迎する。
build と検査の回し方と、直しの送り方は [`CONTRIBUTING.ja.md`](CONTRIBUTING.ja.md) にある。

## license

MIT
