# dragon

> 人もAIも書きやすい記法で、動く図を作れます。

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

dragonは、短い文から、ステップごとに動く図を作るツールです。
箱と線を1行ずつ書くと、配置と線の経路は自動で決まります。
ページでは図の全体を表示し、箱を押すと、つながる線が順に光って説明が開きます。
動画とGIFでは、ステップごとに動きます。

記法とJSONは、どちらからどちらへも変換できます。
同じ図を、ページに表示することも、MP4、GIF、HTML、PNG、SVGに書き出すこともできます。

すべての種類の図の見本と、書くとすぐに図が表示されるエディタは、<https://cardene777.github.io/dragon/> で使えます。

## mermaidとの違い

| | mermaid | dragon |
|---|---|---|
| 出来上がる物 | 静止した1枚の絵 | ステップごとに動く図。線が光り、タグが動き、値が変わる |
| 見た目 | 図ごとに選ぶテーマ | すべての図に共通する色、文字の大きさ、余白 |
| 書き出し | mermaid-cliでSVG、PNG、PDF | `dragon export`でMP4、GIF、HTML、PNG |
| AIで書く時 | 描く時に表示されるエラー | `dragon check`がエラーの行と列を示し、スキルがAIに記法を教える |
| GitHubでの見え方 | `mermaid`のコードブロックがその場で図になる | 書き出した画像で見せる。scriptを1行書けば、どのページでも動かせる |

## 考え方

dragonは、ブロックを組み立てて図を作ります。
決まった形のブロックを組み合わせるので、どの種類の図も同じ見た目になります。

| ブロック | 説明 | 例 |
|---|---|---|
| コアブロック | 複数の種類の図で使うブロック | 箱 (`box`)、ステップ (`step`)、色、アイコン |
| 個別ブロック | 1種類の図だけで使うブロック | シーケンス図の時間の線、構成図のグループ (`group`) |
| 接続ブロック | 2つのブロックを結ぶブロック | 矢印 (`->`)、Gitのブランチ図のマージ |

図の種類は、ブロックの並べ方と、使えるブロックを決めます。
色、文字の大きさ、余白は1か所で管理し、すべてのブロックが同じ値を使います。

ブロックは、自分で追加することもできます。
箱、矢印、アイコンのどれかを元に、形と色を変えたブロックを定義します ([ブロックを追加する](https://github.com/cardene777/dragon/blob/main/packages/dragon/README.ja.md#ブロックを足す))。
図の種類と、元にできるブロックを増やす時は、このリポジトリへプルリクエストを送るか、forkして追加します。

dragonは、手軽に書けることも大切にしています。

- 書く量が少ない。図の種類と`A -> B: 名前`の2行で図になり、矢印に書いた名前が箱になります
- scriptの1行で表示できる。ページにscriptを1行と記法を書くだけで、動く図になります
- AIが書きやすい。AIも人と同じ記法で書き、エラーが示す行と列を見て自分で直せます
- 軽くて速い。ページは、図で使うブロックだけを読み込みます

記法は、mermaidを手本にした独自の形です。mermaidとの互換性はありません。
行の先頭の英単語を見るだけで、何の行かが分かります。

## 入れ方

```sh
npm install @cardenelabs/dragon
```

## AI に図を書かせる

dragonのスキルを使うと、AIがdragon記法で図を書き、`dragon check`で確かめながら正しい記法に直します。
Claude Codeでは、このリポジトリをプラグインの入手先に追加してから、プラグインをインストールします。

```text
/plugin marketplace add cardene777/dragon
/plugin install dragon@dragon
```

プラグインには3つのスキルがあります。

| スキル | できること |
|---|---|
| `dragon` | 頼んだ言葉から、図や、図を並べたページを作る |
| `convert` | MermaidやHTMLや画像の図をdragon記法に直し、dragon記法をHTML、JSON、画像、動画に変える |
| `html` | HTMLのタグだけで図やページを作る |

ほかのAIでは、このリポジトリの`plugins/dragon/skills`にある3つのフォルダを、そのAIがスキルを読み込む場所へコピーします。
AIは`SKILL.md`から読み始め、描く図の種類の説明だけを読みます。
プラグインのバージョンは、npmの`@cardenelabs/dragon`と同じです。スキルは、インストールされたバージョンを`dragon --version`で確かめます。

## 最初の図

```dragon
sequence

ブラウザ -> アプリ: GET /login
アプリ -> ブラウザ: ログインのページを返す
```

図の種類と、箱どうしを`->`で結ぶ行だけで図になります。
矢印に書いた名前が箱になり、矢印1本が1ステップになって、書いた順に光ります。
箱の名前や説明、ステップのタイトルと本文を付ける時は、`box`と`step`の行を書きます。

```dragon
sequence ログインを頼む

box ブラウザ as 利用者のブラウザ [note: 利用者が操作する]
box アプリ [note: ログインを頼む側]

step ログインを押す
  say 利用者がアプリのログインを押す。
  ブラウザ -> アプリ: GET /login
```

カタログのエディタに貼り付けると、すぐに図が表示されます。
自分のページに表示するには、scriptを1行と、記法を入れた`<pre class="dragon">`を書きます ([scriptの1行でページに出す](packages/dragon/README.ja.md#script-の-1-行でページに出す))。
パッケージをimportして描く時は、`parseNotation`の結果を`mountDiagram`に渡します ([ページに置く](packages/dragon/README.ja.md#ページに置く))。

## 描ける図

### 構成

| 種類 | 見どころ |
|---|---|
| [構成図](packages/dragon/examples/quick-start.md#構成図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/architecture-dark.png"><img src="docs/readme/ja/kinds/architecture.png" alt="構成図" width="260"></picture> | システムを構成する要素と、その間を流れるものを表します。 |
| [お金の流れ図](packages/dragon/examples/quick-start.md#お金の流れ図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/pipe-dark.png"><img src="docs/readme/ja/kinds/pipe.png" alt="お金の流れ図" width="260"></picture> | お金やトークンが、どこからどこへいくら動くかを表します。 |
| [レイヤー図](packages/dragon/examples/quick-start.md#レイヤー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/layers-dark.png"><img src="docs/readme/ja/kinds/layers.png" alt="レイヤー図" width="260"></picture> | 上の層を下の層が支える構造を、積み重ねて表します。 |

### 手順

| 種類 | 見どころ |
|---|---|
| [フロー図](packages/dragon/examples/quick-start.md#フロー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/flow-dark.png"><img src="docs/readme/ja/kinds/flow.png" alt="フロー図" width="260"></picture> | 条件で分かれる手順を、問いと答えの分岐で表します。 |
| [シーケンス図](packages/dragon/examples/quick-start.md#シーケンス図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/sequence-dark.png"><img src="docs/readme/ja/kinds/sequence.png" alt="シーケンス図" width="260"></picture> | だれがだれに何を頼み、何が返るかを、上から順に表します。 |
| [状態遷移図](packages/dragon/examples/quick-start.md#状態遷移図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/state-dark.png"><img src="docs/readme/ja/kinds/state.png" alt="状態遷移図" width="260"></picture> | 1つの対象が、どの状態からどの状態へ変わるかを表します。 |
| [ステップ図](packages/dragon/examples/quick-start.md#ステップ図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/steps-dark.png"><img src="docs/readme/ja/kinds/steps.png" alt="ステップ図" width="260"></picture> | 始めから終わりまでの手順を、一本道で表します。 |
| [循環図](packages/dragon/examples/quick-start.md#循環図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/cycle-dark.png"><img src="docs/readme/ja/kinds/cycle.png" alt="循環図" width="260"></picture> | 繰り返す仕事や季節を、輪にして表します。 |
| [Gitのブランチ図](packages/dragon/examples/quick-start.md#gitのブランチ図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/git-dark.png"><img src="docs/readme/ja/kinds/git.png" alt="Gitのブランチ図" width="260"></picture> | ブランチごとのコミットと、マージする順番を表します。 |

### 関係

| 種類 | 見どころ |
|---|---|
| [ER図](packages/dragon/examples/quick-start.md#er図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/er-dark.png"><img src="docs/readme/ja/kinds/er.png" alt="ER図" width="260"></picture> | テーブルどうしが、どの列でつながるかを表します。 |
| [マインドマップ](packages/dragon/examples/quick-start.md#マインドマップ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/mind-dark.png"><img src="docs/readme/ja/kinds/mind.png" alt="マインドマップ" width="260"></picture> | 1つのテーマから、考えを枝分かれさせて広げます。 |
| [ツリー図](packages/dragon/examples/quick-start.md#ツリー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/tree-dark.png"><img src="docs/readme/ja/kinds/tree.png" alt="ツリー図" width="260"></picture> | 親から子へ枝分かれする構造を、上から下へ表します。 |
| [対応図](packages/dragon/examples/quick-start.md#対応図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/match-dark.png"><img src="docs/readme/ja/kinds/match.png" alt="対応図" width="260"></picture> | 左の項目が右のどの項目に対応するかを、線で結びます。 |
| [ネットワーク図](packages/dragon/examples/quick-start.md#ネットワーク図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/net-dark.png"><img src="docs/readme/ja/kinds/net.png" alt="ネットワーク図" width="260"></picture> | 物や人のつながりと、その強さを表します。 |

### 時間と数

| 種類 | 見どころ |
|---|---|
| [グラフ](packages/dragon/examples/quick-start.md#グラフ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/chart-dark.png"><img src="docs/readme/ja/kinds/chart.png" alt="グラフ" width="260"></picture> | 棒、折れ線、円、ファネル、ウォーターフォール、ドットで数値を比べます。 |
| [タイムライン](packages/dragon/examples/quick-start.md#タイムライン)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/time-dark.png"><img src="docs/readme/ja/kinds/time.png" alt="タイムライン" width="260"></picture> | いつ何が起きたかを、時間軸の上に並べます。 |
| [ガントチャート](packages/dragon/examples/quick-start.md#ガントチャート)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/plan-dark.png"><img src="docs/readme/ja/kinds/plan.png" alt="ガントチャート" width="260"></picture> | 作業の開始と終了を、日付に沿った棒で表します。 |
| [サンキー図](packages/dragon/examples/quick-start.md#サンキー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/sankey-dark.png"><img src="docs/readme/ja/kinds/sankey.png" alt="サンキー図" width="260"></picture> | 全体の量が、どこへどれだけ分かれるかを表します。 |
| [計算式の図](packages/dragon/examples/quick-start.md#計算式の図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/sum-dark.png"><img src="docs/readme/ja/kinds/sum.png" alt="計算式の図" width="260"></picture> | 足す数と引く数を並べ、答えまでの計算を表します。 |
| [ゲージ](packages/dragon/examples/quick-start.md#ゲージ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/scale-dark.png"><img src="docs/readme/ja/kinds/scale.png" alt="ゲージ" width="260"></picture> | 今の値が足りないのか、ちょうどよいのかを目盛りで表します。 |
| [ヒートマップ](packages/dragon/examples/quick-start.md#ヒートマップ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/heat-dark.png"><img src="docs/readme/ja/kinds/heat.png" alt="ヒートマップ" width="260"></picture> | 値が大きいほど濃い色で、混む時間や場所を表します。 |
| [数字のカード](packages/dragon/examples/quick-start.md#数字のカード)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/stat-dark.png"><img src="docs/readme/ja/kinds/stat.png" alt="数字のカード" width="260"></picture> | 大事な数字を、カードに大きく表示します。 |

### 比較

| 種類 | 見どころ |
|---|---|
| [判定表](packages/dragon/examples/quick-start.md#判定表)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/judge-dark.png"><img src="docs/readme/ja/kinds/judge.png" alt="判定表" width="260"></picture> | 条件を1つずつ確かめ、通すか断るかを決めます。 |
| [4象限マトリクス](packages/dragon/examples/quick-start.md#4象限マトリクス)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/matrix-dark.png"><img src="docs/readme/ja/kinds/matrix.png" alt="4象限マトリクス" width="260"></picture> | 2つの軸で分類し、どこに入るかを表します。 |
| [ビフォーアフター図](packages/dragon/examples/quick-start.md#ビフォーアフター図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/compare-dark.png"><img src="docs/readme/ja/kinds/compare.png" alt="ビフォーアフター図" width="260"></picture> | 前と後、または2つの案を、項目ごとに比べます。 |
| [比較表](packages/dragon/examples/quick-start.md#比較表)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/table-dark.png"><img src="docs/readme/ja/kinds/table.png" alt="比較表" width="260"></picture> | 複数の候補を列に並べ、項目ごとに比べます。 |
| [ベン図](packages/dragon/examples/quick-start.md#ベン図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/venn-dark.png"><img src="docs/readme/ja/kinds/venn.png" alt="ベン図" width="260"></picture> | 集合の重なりと、重なる数を表します。 |
| [対比図](packages/dragon/examples/quick-start.md#対比図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/pairs-dark.png"><img src="docs/readme/ja/kinds/pairs.png" alt="対比図" width="260"></picture> | 2つの仕組みの要素を、1対1で並べます。 |

### 範囲と担当

| 種類 | 見どころ |
|---|---|
| [担当表](packages/dragon/examples/quick-start.md#担当表)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/lineup-dark.png"><img src="docs/readme/ja/kinds/lineup.png" alt="担当表" width="260"></picture> | だれが何を担当し、どこまで進んだかを列で表します。 |
| [受け渡し図](packages/dragon/examples/quick-start.md#受け渡し図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/cards-dark.png"><img src="docs/readme/ja/kinds/cards.png" alt="受け渡し図" width="260"></picture> | カードやチケットが、だれの手からだれの手へ渡るかを表します。 |
| [入れ子図](packages/dragon/examples/quick-start.md#入れ子図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/nest-dark.png"><img src="docs/readme/ja/kinds/nest.png" alt="入れ子図" width="260"></picture> | 広い範囲の中に、狭い範囲を入れて表します。 |
| [分解図](packages/dragon/examples/quick-start.md#分解図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/parts-dark.png"><img src="docs/readme/ja/kinds/parts.png" alt="分解図" width="260"></picture> | 番号や文を分けて、どの部分が何を表すかを示します。 |
| [割り当て図](packages/dragon/examples/quick-start.md#割り当て図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/stock-dark.png"><img src="docs/readme/ja/kinds/stock.png" alt="割り当て図" width="260"></picture> | 在庫や予算を、だれにどれだけ割り当てるかを表します。 |
| [シミュレーション図](packages/dragon/examples/quick-start.md#シミュレーション図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/try-dark.png"><img src="docs/readme/ja/kinds/try.png" alt="シミュレーション図" width="260"></picture> | 値を入れてボタンを押し、結果がどう変わるかを試せます。 |
| [購入を試す図](packages/dragon/examples/quick-start.md#購入を試す図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/ja/kinds/checkout-dark.png"><img src="docs/readme/ja/kinds/checkout.png" alt="購入を試す図" width="260"></picture> | 数量や配送方法を変えて、支払いの結果まで試せます。 |


## できること

| 項目 | 形 |
|---|---|
| 図のデータ | 図の種類、タイトル、ステップと、ブロックごとの設定 (`blocks`) を持つJSON。バージョンを持ち、古いバージョンは読み込む時に変換する |
| dragon記法 | 行の先頭の英単語で、行の種類が決まる記法 (次の節)。JSONと相互に変換できる。名前と文は日本語でも書ける |
| 表示する部品 | ページに図を表示し、ステップごとに動かす |
| 描ける図 | 35種類。上の一覧から選べる |
| 書き出し | `dragon export`で、MP4、GIF、HTML、PNG、SVGに書き出す |
| HTMLの形 | 記法の1行を、`<dg-sequence>`や`<dg-box>`のような1つの要素にして、HTMLでも書ける。`dragon convert`が、記法とMarkdownのページをHTMLと相互に変換する |

## dragon記法

どの行も、次の4つのルールに従います。

1. 行の種類は、行の先頭の英単語で決まります。矢印の行だけは、箱のIDから始まります
2. 項目と値はコロンで区切り、設定は `[ ]` の中に `,` で並べます
3. 空白を含む名前と文は、行末か `[` の前に書きます。`,` か `]` を含む値と、`[` を含む名前だけを `"` で囲みます
4. 入れ子にできるのは、`group … end` と場面の `scene … end` だけです。ステップは次の `step` まで続き、字下げは読みやすくするためのものです。`say` の続きの行だけは、`say` より深く字下げします

すべての行の書き方と、図の種類ごとの書き方は、[書き方の手引き](packages/dragon/examples/quick-start.md)にあります。
種類ごとの見本は、[`packages/dragon/examples`](packages/dragon/examples)にあります。

### 配置と押した時の説明

配置は自動で決まります。`row`と`gap`で、箱の並びと間隔を指定できます。
`about`と`info`には、箱や矢印を押すと開く説明を書きます。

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

`version`は省略できます。箱と、ステップごとの矢印を書きます。

```json
{
  "kind": "architecture",
  "title": "注文を届ける",
  "boxes": [{"id": "app", "name": "注文画面"}, {"id": "ware", "name": "倉庫"}],
  "steps": [{"title": "注文を渡す", "lines": [{"from": "app", "to": "ware", "text": "注文"}]}]
}
```

## 詳しい書き方

| 文書 | 内容 |
|---|---|
| [`packages/dragon/README.ja.md`](packages/dragon/README.ja.md) | ページへの表示、HTMLでの書き方、ほかのツールへの組み込み、図の種類ごとの読み込み、ブロックの追加、書き出し |
| [書き方の手引き](packages/dragon/examples/quick-start.md) | すべての行の書き方と設定、図の種類ごとの書き方 |
| [`CHANGELOG.ja.md`](CHANGELOG.ja.md) | バージョンごとの変更点と、古い記法の書き直し方 |

## 手伝う

Issueとプルリクエストを歓迎します。
ビルドとテストの方法、変更の送り方は、[`CONTRIBUTING.ja.md`](CONTRIBUTING.ja.md)にあります。

## license

MIT
