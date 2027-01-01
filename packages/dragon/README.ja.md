# @cardenelabs/dragon

人もAIも書きやすい記法で、動く図を作るためのパッケージです。

[English](README.md)

<p>
<a href="https://github.com/cardene777/dragon/blob/main/CHANGELOG.md"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/badges/npm.svg" alt="npm version"></a>
<a href="https://github.com/cardene777/dragon/blob/main/LICENSE"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/badges/license.svg" alt="license MIT"></a>
<a href="https://cardene777.github.io/dragon/"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/badges/catalog.svg" alt="catalog"></a>
</p>

<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/hero-dark.png">
<img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/hero.png" alt="構成図、フロー図、シーケンス図、円グラフ、ツリー図、ガントチャートの見本を3列2行に並べた絵">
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

このパッケージには、次の4つが入っています。

| 名前 | 内容 |
|---|---|
| 記法 | 行の先頭の英単語で、何の行かが決まるdragon記法。名前と文は日本語でも書けます ([書き方](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md)、[英語の書き方](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md)) |
| 原本のJSON | 図の種類、タイトル、ステップと、ブロックごとの欄 (`blocks`) を持つJSON。記法と相互に変換できます。古いバージョンのJSONは、読み込む時に変換します |
| 描画の部品 | 図をページに表示して動かす部品。35種類すべての図を描けます |
| 書き出し | MP4、GIF、HTML、PNG、SVGを書き出すコマンド`dragon export` |

前のバージョンから上げる時に書き直す所は、[`CHANGELOG.ja.md`](https://github.com/cardene777/dragon/blob/main/CHANGELOG.ja.md)にあります。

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
自分のページに表示する方法は、次の節で説明します。

## 描ける図

### 構成

| 種類 | 見どころ |
|---|---|
| [構成図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#構成図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/architecture-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/architecture.png" alt="構成図" width="260"></picture> | システムを構成する要素と、その間を流れるものを表します。 |
| [お金の流れ図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#お金の流れ図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/pipe-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/pipe.png" alt="お金の流れ図" width="260"></picture> | お金やトークンが、どこからどこへいくら動くかを表します。 |
| [レイヤー図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#レイヤー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/layers-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/layers.png" alt="レイヤー図" width="260"></picture> | 上の層を下の層が支える構造を、積み重ねて表します。 |

### 手順

| 種類 | 見どころ |
|---|---|
| [フロー図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#フロー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/flow-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/flow.png" alt="フロー図" width="260"></picture> | 条件で分かれる手順を、問いと答えの分岐で表します。 |
| [シーケンス図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#シーケンス図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/sequence-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/sequence.png" alt="シーケンス図" width="260"></picture> | だれがだれに何を頼み、何が返るかを、上から順に表します。 |
| [状態遷移図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#状態遷移図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/state-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/state.png" alt="状態遷移図" width="260"></picture> | 1つの対象が、どの状態からどの状態へ変わるかを表します。 |
| [ステップ図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#ステップ図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/steps-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/steps.png" alt="ステップ図" width="260"></picture> | 始めから終わりまでの手順を、一本道で表します。 |
| [循環図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#循環図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/cycle-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/cycle.png" alt="循環図" width="260"></picture> | 繰り返す仕事や季節を、輪にして表します。 |
| [Gitのブランチ図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#gitのブランチ図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/git-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/git.png" alt="Gitのブランチ図" width="260"></picture> | ブランチごとのコミットと、マージする順番を表します。 |

### 関係

| 種類 | 見どころ |
|---|---|
| [ER図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#er図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/er-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/er.png" alt="ER図" width="260"></picture> | テーブルどうしが、どの列でつながるかを表します。 |
| [マインドマップ](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#マインドマップ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/mind-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/mind.png" alt="マインドマップ" width="260"></picture> | 1つのテーマから、考えを枝分かれさせて広げます。 |
| [ツリー図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#ツリー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/tree-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/tree.png" alt="ツリー図" width="260"></picture> | 親から子へ枝分かれする構造を、上から下へ表します。 |
| [対応図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#対応図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/match-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/match.png" alt="対応図" width="260"></picture> | 左の項目が右のどの項目に対応するかを、線で結びます。 |
| [ネットワーク図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#ネットワーク図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/net-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/net.png" alt="ネットワーク図" width="260"></picture> | 物や人のつながりと、その強さを表します。 |

### 時間と数

| 種類 | 見どころ |
|---|---|
| [グラフ](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#グラフ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/chart-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/chart.png" alt="グラフ" width="260"></picture> | 棒、折れ線、円、ファネル、ウォーターフォール、ドットで数値を比べます。 |
| [タイムライン](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#タイムライン)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/time-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/time.png" alt="タイムライン" width="260"></picture> | いつ何が起きたかを、時間軸の上に並べます。 |
| [ガントチャート](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#ガントチャート)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/plan-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/plan.png" alt="ガントチャート" width="260"></picture> | 作業の開始と終了を、日付に沿った棒で表します。 |
| [サンキー図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#サンキー図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/sankey-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/sankey.png" alt="サンキー図" width="260"></picture> | 全体の量が、どこへどれだけ分かれるかを表します。 |
| [計算式の図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#計算式の図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/sum-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/sum.png" alt="計算式の図" width="260"></picture> | 足す数と引く数を並べ、答えまでの計算を表します。 |
| [ゲージ](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#ゲージ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/scale-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/scale.png" alt="ゲージ" width="260"></picture> | 今の値が足りないのか、ちょうどよいのかを目盛りで表します。 |
| [ヒートマップ](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#ヒートマップ)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/heat-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/heat.png" alt="ヒートマップ" width="260"></picture> | 値が大きいほど濃い色で、混む時間や場所を表します。 |
| [数字のカード](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#数字のカード)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/stat-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/stat.png" alt="数字のカード" width="260"></picture> | 大事な数字を、カードに大きく表示します。 |

### 比較

| 種類 | 見どころ |
|---|---|
| [判定表](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#判定表)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/judge-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/judge.png" alt="判定表" width="260"></picture> | 条件を1つずつ確かめ、通すか断るかを決めます。 |
| [4象限マトリクス](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#4象限マトリクス)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/matrix-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/matrix.png" alt="4象限マトリクス" width="260"></picture> | 2つの軸で分類し、どこに入るかを表します。 |
| [ビフォーアフター図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#ビフォーアフター図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/compare-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/compare.png" alt="ビフォーアフター図" width="260"></picture> | 前と後、または2つの案を、項目ごとに比べます。 |
| [比較表](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#比較表)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/table-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/table.png" alt="比較表" width="260"></picture> | 複数の候補を列に並べ、項目ごとに比べます。 |
| [ベン図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#ベン図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/venn-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/venn.png" alt="ベン図" width="260"></picture> | 集合の重なりと、重なる数を表します。 |
| [対比図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#対比図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/pairs-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/pairs.png" alt="対比図" width="260"></picture> | 2つの仕組みの要素を、1対1で並べます。 |

### 範囲と担当

| 種類 | 見どころ |
|---|---|
| [担当表](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#担当表)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/lineup-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/lineup.png" alt="担当表" width="260"></picture> | だれが何を担当し、どこまで進んだかを列で表します。 |
| [受け渡し図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#受け渡し図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/cards-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/cards.png" alt="受け渡し図" width="260"></picture> | カードやチケットが、だれの手からだれの手へ渡るかを表します。 |
| [入れ子図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#入れ子図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/nest-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/nest.png" alt="入れ子図" width="260"></picture> | 広い範囲の中に、狭い範囲を入れて表します。 |
| [分解図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#分解図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/parts-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/parts.png" alt="分解図" width="260"></picture> | 番号や文を分けて、どの部分が何を表すかを示します。 |
| [割り当て図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#割り当て図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/stock-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/stock.png" alt="割り当て図" width="260"></picture> | 在庫や予算を、だれにどれだけ割り当てるかを表します。 |
| [シミュレーション図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#シミュレーション図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/try-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/try.png" alt="シミュレーション図" width="260"></picture> | 値を入れてボタンを押し、結果がどう変わるかを試せます。 |
| [購入を試す図](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#購入を試す図)<br><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/checkout-dark.png"><img src="https://raw.githubusercontent.com/cardene777/dragon/main/docs/readme/ja/kinds/checkout.png" alt="購入を試す図" width="260"></picture> | 数量や配送方法を変えて、支払いの結果まで試せます。 |


## script の 1 行でページに出す

HTML のページに script の1行と、記法を書いた `<pre class="dragon">` の要素を置くと、要素が動く図に置き換わります。
インストールもビルドも要りません。

```html
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@0.97/dist/cdn/dragon.js"
></script>

<pre class="dragon">
sequence ログインを頼む

box ブラウザ as 利用者のブラウザ
box アプリ

step ログインを押す
  say 利用者がアプリのログインを押す。
  ブラウザ -> アプリ: GET /login
</pre>
```

script は jsDelivr から、バージョンの真ん中の数まで固定した URL で読みます。
後の直しのバージョンはページを直さずに届き、記法を変えるバージョンは届きません。
最初に読むのは `sequence` の描く部品で、`architecture` を含むほかの種類の部品は、ページの要素がその種類を使う時だけ読みます。
同梱の3つのフォントのCSSをjsDelivr から読む `<link>` を、ページに1度だけ足します。
ページを読み終えた時にある要素を全て描き、後から足した要素は描きません。
読み終えた時に幅を持たない要素 (`display: none` で隠したタブの中など) は、幅を持った時に描きます。
印刷する時は、幅を持たない要素も印刷の前に描きます。
要素の全ての行に共通の字下げは外して読みます。
記法の中の `<` は `&lt;` と書きます。
記法にエラーのある要素は図にせず、要素の場所にエラーの文を行ごとに出します (`<pre class="dragon-error">`)。
図の中の文字とエラーの文は、ページの `lang` が `ja` で始まれば日本語、ほかは英語で出ます。
ページを印刷すると、紙で押せない再生バーと図の上のヘッダーのボタンを出しません。
ステップのある図は全てのステップの静止画をステップの順に並べ、各絵の下にステップの番号とタイトルと`say`の文を置きます。

オフラインで開ける1つのファイルにするには、ページを `dragon embed` に渡します。
script の1行を、全ての図の種類を持つ1つにまとめたscript に置き換え、ページの隣に `page.offline.html` を書きます (`--out <file>` で書くファイルを選ぶ)。
このファイルは外から何も読みません。
手書きのフォントを埋めます。ほかの文字は、同梱のフォントの後に並べた端末のsans-serifのフォントで描きます。
`data-header`の要素のヘッダーのエクスポートは、jsDelivrのページと同じPNG、SVG、HTML、GIF、MP4、dragon記法、JSONの7つを外から読まずに保存します。
保存したHTMLも、埋めたページと同じフォントで描きます。

```sh
dragon embed page.html
```

### 置くだけで描くフォルダ

npmもCDNも通信も使わずに描くには、置くだけで描くフォルダをページの隣に置きます。
npmのpackageの`dist/standalone/`を写すか、GitHub Releaseの`dragon-standalone-<version>.zip`を取得します。
そしてページに次の行を足します。

```html
<script src="standalone/dragon.js"></script>
<script src="standalone/dragon-icons.js"></script>
```

`dragon.js`は全ての図の種類を持ち、フォルダの外から何も読みません。
`dragon.js`は隣の`dragon.css`を1度だけ読み、同梱のフォントを`standalone/fonts/`から使います。
`dragon-icons.js`はTablerのアイコンの表を持つので、`tabler:building-bridge-2`のように名前でアイコンを書くページだけで読みます。
ヘッダーのエクスポートがHTMLを保存できるのはページをHTTPで開いた時だけで、ほかの6つの形式は`file://`で開いたページでも保存できます。

### 止めて置く図

レポートや説明のページのように、図をステップで送らずに最後のステップの形を1枚で見せたい時は、要素に属性 `data-still` を付けます。

```html
<pre class="dragon" data-still>
chart 商品ごとの売り上げ (千円) [shape: bar]

item croissant as クロワッサン
item melon as メロンパン

step 今週
  set croissant: 129
  set melon: 82
</pre>
```

`data-still` を持つ要素は、再生の部品 (ボタン、ステップの番号、ステップのタイトルと本文、進行バー) を置かず、最後のステップの形を描いた SVG (`<div class="dragon-figure dragon-still">`) に置き換わります。
グラフは値まで描き、ステップの名前の所に図のタイトルを出します。
フロー図は、ステップが通った線を全て実線で描きます。
文字は同梱のフォントの後に端末のsans-serifのフォントを持つので、同梱のフォントを読まないページでも明朝体になりません。
色味は既定でページの白い背景に馴染む `clear` を使います。
別の色味で描く時は、`<pre class="dragon" data-still data-palette="paper">` のように `data-palette` に色味の名前を書きます。
色味にない名前は書かない時と同じく `clear` で描き、説明のページ (`layout: guide`) の話題の初めの全体像は、ページの他の図と揃う `paper` を使います。
止めて置く図は、ページの `<html>` が `data-theme="dark"` を持つ時と、`data-theme="light"` でないページで端末が暗い表示の時に、暗い色に変わります。
図の背景をページの色に合わせる時は、図かその親に `--dragon-figure-background` を渡します (例 `.card { --dragon-figure-background: var(--surface); }`)。
図の背景と、線の縁取りとラベルの背景がその色になり、明るいページでも暗いページでもページの枠と同じ色に見えます。
ドーナツは輪の内側に1行で収まらない真ん中の名前を2行に折り、手順の帯 (`cycle` の `[shape: band]`) は手順の名前を山形の中に書きます。
図は自分の幅より広く伸ばさず、枠が狭い時は縦横の比を保って縮めます。

止めて置く要素だけのページを `dragon embed` に渡すと、要素を SVG に描いて置き換え、1つにまとめたscript を入れません。
動く要素が混ざるページでは、止めて置く要素だけを SVG に描き、動く要素のために1つにまとめたscript を入れます。
package から描く時は、`renderDiagram` に `figure: true` を渡すと同じ SVG を返します。

### 決めたステップで止めて置く

図を決めたステップで止めて置く時は、要素に属性 `data-step` を付け、ステップの番号を再生バーの番号と同じく1から数えて書きます。

```html
<pre class="dragon" data-step="2">
sequence 注文

box shop as 店
box bank as 銀行

step 頼む
  shop -> bank: 代金

step 払う
  bank -> shop: 払った

step 締める
  shop -> bank: 締め
</pre>
```

要素は置いた時に流さず、2ステップ目の静止画で止まります。
シーケンス図、構成図、状態遷移図、フロー図は前のステップの線の名前を薄い灰で残すので、読み手はそのステップまでの流れを1枚で読めます。
止めた後も、読み手は再生バーで流したりステップを送ったりできます。
ステップの数より大きい数は最後のステップで止め、1以上の整数でない値は図を描かずにエラーの文にします。
`data-still` と `data-step` を一緒に持つ要素は `data-still` が効きます。

## mdからページを書き出す

`dragon export notes.md` は md のファイルを読み、HTML のページ `notes.html` を1つ md の隣に書きます (`--out <dir>` で書く先のフォルダを選ぶ)。
ページはファイルの文と表と `dragon` の囲みを載せ、見出しをページとタブに分けます。
同じ処理は `@cardenelabs/dragon/node` の `exportPage(file, { outDir, lang })` でも呼べます。

| 見出し | なる物 |
|---|---|
| `#` | ページのタイトル |
| 最初の `##` より前の文 | 入口。ページが最初に見せる所 |
| `##` | 項目をまとめる区切り |
| `###` | 項目。項目ごとにページを持ちます |
| `####` | 入口と項目のページの中のタブ |
| `#####` | タブの中のタブ |

既定の組み立ては、入口に `##` の区切りごとの項目のカードを並べ、カードを押すとページを読み直さずに項目のページへ移ります。
項目のページからは入口と、前と次の項目へ戻れます。
ほかの組み立ては、先頭の `---` の行の間の `layout` の行で選びます。
`layout: sidebar` は左に目次を置き、`layout: tabs` は上に区切りのタブを、その下に区切りの項目のタブを置きます。
`layout: guide`は問いに答える説明のページを作ります ([説明のページ](#説明のページ))。
既定は `layout: entry` になります。

先頭の行には、図のヘッダーのボタンの並び`header-buttons`とヘッダーの色`header-<色の項目>`も1行ずつ書けます。
`header-buttons`は、ボタンの名前 (`code`、`editor`、`copy`、`export`、`expand`) を書いた順に`,`で区切って並べ、書かなかったボタンをヘッダーから外します。
色の項目は`surface`、`background`、`foreground`、`muted`、`border`、`accent`、`hover`の7つで、色の値の`#`は`"`で囲みます。
書き出しはこれらの行をページのヘッダーの設定の要素 (`<script type="application/json" id="dragon-header">`、[scriptの1行でヘッダーを付ける](#scriptの1行でヘッダーを付ける)) にしてページに入れ、ページの全ての図のヘッダーに効かせます。
知らないボタンの名前と、2度書いたボタンと、`;`か`<`を含む色の値と、知らない`header-`の行は、行を示して書き出しを止めます。

`note: pop`の行を書くと、ページの全ての図の箱の説明を押すと出るラベルで見せます ([押すと出るラベル](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#図の中の注釈のラベル))。
1行目に`[note: under]`を書いた図だけは名前の下の文字で見せます。
このページでは、1行目に`note`を書かない図の箱にも`example`を書けます。
`note: under`は行を書かないページと同じで、ほかの値は行を示して書き出しを止めます。

```md
---
layout: tabs
header-buttons: code, export
header-accent: "#c0392b"
note: pop
---
```

図の箱は、リンク先に項目の場所の名前を `[link: #<場所の名前>]` と書くと、押した時にその項目へ移ります。
場所の名前は GitHub が見出しに付ける名前と同じ作り方で見出しの文字から作り、英字を小文字にして記号を外し、空白を `-` にします。
`### 注文を受ける` の場所の名前は `#注文を受ける` になります。
`#<項目>/<タブ>` は項目のタブを開き、ページの URL は開いている項目とタブを残します。
ページにない場所を指すリンク先は、書き出しを止めます。

`![名前](path)` だけを書いた行は、そのファイルをページに載せます。
`.md` のファイルは md として、`.dragon` のファイルは図として、ほかの文字のファイルは `名前` を付けた code の囲みとして載ります。
画像のファイルは画像のまま出ます。
読むのは md のあるフォルダとその下のファイルだけで、外を指す行は書き出しを止めます。

md に書いた HTML は文字のまま出し、動かしません。
ページに足す文字は、md の本文に仮名か漢字があれば日本語、なければ英語になり、`--lang ja` か `--lang en` で選べます。
ページの図は jsDelivr の script の1行で描くので、オフラインで開けるファイルには、書き出したページを `dragon embed` に渡します。
図の記法のエラーと、知らない `layout` と、最初の `##` より前の `###` は、ファイルと行を示して書き出しを止めます。
受ける設定は `--out` と `--lang` だけで、`--fps` などの図の書き出しの設定は受け付けません。

全ての決まりを使った見本は [`examples/page/`](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/page/page.md) にあります。

````md
---
layout: entry
---

# 注文を届けるまで

店が注文を受けてから品物を届けるまでを見る。

#### 全体の図

```dragon
architecture 注文を届けるまで
box 画面 as 注文の画面 [link: #注文を受ける]
box 支払い as 支払いの仕組み [link: #代金を受け取る]
step 払う
  画面 -> 支払い: 注文
```

## 受付

### 注文を受ける

#### 結果

12件の注文を受けた。

#### 出力の全文

![受付の設計書](parts/design.md)

## 支払い

### 代金を受け取る

#### 仕組みの図

![支払いの図](parts/pay.dragon)
````

```sh
dragon export notes.md
dragon embed notes.html
```

### 説明のページ

`layout: guide`のページは、`##`を話題にし、`###`を話題の中の問いの節にします。
節と目次の問いは番号を持ちません。
話題が1つのページは、全ての節を1つのページに続けて積み、左の目次に話題とその問いを並べます。
目次は今読んでいる問いに印を付け、問いを押すとその節へ移ります。
話題が2つ以上のページは、全体像のページと話題ごとのページに分けます。
ページの上のヘッダーは、タイトルと全体像と話題ごとのタブを並べ、ページを送っても画面に留まります。
開いている話題のタブは、太字と下線で示します。
タブがタイトルの横に入らない時は、タブをタイトルの下へ移します。
スマホの幅では、タブを横に送ります。
ヘッダーの右の端には検索欄を置きます。
検索欄に言葉を打つと、タイトルか目次の短い名前か1文の答えにその言葉を含む問いを話題ごとにまとめ、続けて名前か説明にその言葉を含む用語を並べた一覧が検索欄の下に出ます。
大文字と小文字、全角と半角を区別せずに探し、打った言葉の全ての所に印を付けます。
問いを押すとその問いのページを開き、用語を押すと用語の話題のその用語のカードへ移ってカードの枠を青い線にします。
↓と↑で行を選び、Enterで選んだ行を開き、Escか検索欄の外を押すと一覧を閉じます。
見つからない時は、見つからないことを一覧の所に出します。
スマホの幅では、タイトルの右の虫眼鏡のボタンを押すとタイトルの下に検索欄が開きます。
話題が1つで用語を持たないページはヘッダーを持たないので、検索欄を左の目次の上に置きます。
ヘッダーの右の端 (ヘッダーを持たないページは左の目次の上) にはライトとダークの切り替えを置きます。
ページはパソコンの表示がダークでもライトで開き、切り替えを押すとページと図がそろってダークになり、もう一度押すとライトに戻ります。
選んだモードはブラウザが覚え、同じ置き場の説明のページを開き直しても残ります。
ダークを選んでいても、印刷する時はページと図をライトにします。
全体像のページは、最初の`##`より前の文と全体像の図を出します。
全体像の図を持たないページは、全体像のページに話題を書いた順に並べます。
全体像のページは、左の目次を出さずに本文を中央に置きます。
話題のページはまず、問いの短い名前と答えの1文を並べた一覧を出します。
話題の中は問いごとのページに分け、一覧の行か目次の問いを押すと、その問いの節だけが出ます。
全体像の図の箱に`link: #<話題の場所の名前>`を書くと、箱を押してその話題のページへ移れ、その話題のページの初めに、その箱だけに色を残した全体像の静止画が出ます。
ページは全体像、話題ごとの一覧とその話題の問いの順に並び、どのページも終わりに前と次のページへのリンクを持ちます。
ページを切り替えてもファイルを読み直しません。
左の目次は、開いている話題の問いだけを並べ、開いているページの行の下にそのページの`####`の見出しを並べます。
`####`の見出しを持たないページは、見出しの代わりにそのページの図のタイトルを並べます。
見出しを押すとその見出しへ移り、目次は今読んでいる見出しに印を付けます。
目次は開いているページを灰色の背景と太字で示し、番号を出しません。
見出しか図のタイトルを並べるページの行は左に矢印を持ち、開いているページの矢印は下を向き、ほかのページの矢印は右を向きます。
矢印を押すと、ページを移らずにそのページの並びを開け閉めします。
幅860px以下では、左の目次を本文の上の目次のボタンにまとめ、ページを選ぶと閉じます。
書き手は目次を書きません。
`###`のタイトルの終わりに`[menu: 短い名前]`を書くと、目次にはその短い名前が出て、節のタイトルは問いの全文のまま出ます。
名前のない`[menu: ]`は、行を示して書き出しを止めます。
最初の`##`より前に書いた` ```dragon `の図は、ページの初めの全体像になります。
話題が1つのページは、全体像の図の下にその話題へのリンクを出します。
図の前に書いた文は図の上に残り、図の後に書いた文は全体像の中の図の下に出ます。
節のタイトルの直後の引用 (`>`) は、タイトルの下の1文の答えとして出ます。
タイトルの直後でない引用は、今までどおり引用のまま出ます。
`<details>`と`<summary>`の行は確かめる問いになり、答えはボタンを押すまで隠れ、もう一度押すと隠れます。
確かめる問いは左に丸を持ち、答えを開くと緑の丸に白いチェックが入り、答えを閉じても印は残ります。
確かめる問いを持つ節は、話題の初めの問いの一覧の行の右の端に同じ丸を持ち、節の全ての確かめる問いを開くとチェックが入ります。
左の目次の行は、節の全ての確かめる問いを開くまで印を持たず、全て開くと右の端に緑のチェックが入ります。
印はブラウザがそのページごとに覚え、ページを開き直しても残ります。
問いの一覧の下の`印を消す`のボタンは全ての印を消し、印がある間だけ出ます。
印を覚えられないブラウザでもページを閉じるまでは印が付き、印刷の形には印を出しません。
ほかのHTMLは、今までどおり文字のまま出ます。

見出しはレベルごとに形が違います。
ページのタイトル (`#`) は、暗い背景に明るい文字で出ます。
話題が2つ以上のページはヘッダーがタイトルを出すので、このタイトルは印刷した紙にだけ出ます。
話題のタイトル (`##`) は、文字の色の下線を持ちます。
問いのタイトル (`###`) は、左に話題の色の縦線を持ちます。
`####`の見出しは淡い背景を持ち、`#####`の見出しは点線の下線を持ちます。

用語の説明は、用語だけのmdのfile (`glossary.md`など) に書きます。
`###`の見出しが用語、続く段落が説明、その後の引用が例になります。
最初の`##`より前に`![用語](glossary.md)`の行を書くと、そのファイルを読み込み、用語ごとに説明を並べた「用語」の話題をページの終わりに足します。
本文に`[注文](glossary.md#注文)`のようにリンクを書くと、その言葉に下線が付きます。
下線を押すと、すぐ下に用語の名前と説明と灰色の例の帯を持つカードが開きます。
カードは、カードの外か閉じるのアイコンか同じ下線を押すと閉じます。
同じ用語を2度書いた用語のファイルと、用語のファイルにない用語へのリンクは、ファイルと行を示して書き出しを止めます。
印刷の形では、ヘッダーと目次を出さずに全ての話題の節を書いた順に並べ、2つ目からの話題を新しい紙から始めて、紙の上に話題の名前を出します。
用語のカードと確かめる問いの答えを全て開き、図の箱のラベルは図に重ねず図の下に箱の名前と並べます。

`dragon export guide.md guide.en.md`のように日本語と英語の説明のページのmdを1組で渡すと、2つの言葉で読めるページを1つ書きます。
ページの名前は先に渡したファイルから付けます。
検索欄の右の地球の印のボタンは今の言葉を示し、押すと`日本語`と`English`の一覧が開きます。
言葉を選ぶと、開いていた話題、問い、`####`の見出し、図、用語のカードのまま言葉が替わり、ページを読み直しません。
ページを開くと、リンクが指す節の言葉、前に選んだ言葉、ブラウザの言葉の順に言葉を決めます。
片方の言葉で開いた確かめる問いには、もう一方の言葉でも印が付き、`印を消す`は両方の印を消します。
スマホの幅ではボタンが地球の印だけになり、ヘッダーのないページは目次の検索欄の右にボタンを置きます。
2つのファイルは、話題、問いの節、節ごとの`####`の見出しと確かめる問い、用語の数を揃えて書きます。
数が違うと、違う所ごとにファイルと行を示して書き出しを止めます。
検索欄と印刷の形は、今の言葉だけを出します。
見本は [`examples/guide/`](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/guide/guide.md) にあります。

```md
---
layout: guide
note: pop
---

# 注文を届けるまでの手引き

![用語](glossary.md)

## 注文を受ける

### 店はどの注文を受けるのか

> 在庫の在る品物だけの[注文](glossary.md#注文)を受ける。

<details>
<summary>在庫の無い品物を1つ含む注文はどうなるか</summary>

断られる。

</details>
```

```md
### 注文

利用者が選んだ品物と届け先の組。

> りんごを3つ、東京の家へ
```

## HTMLで書く

1枚のHTMLで書く資料では、図もHTMLで書けます。
記法の1行が1つの要素になり、`<pre class="dragon">`の要素と同じscriptの1行が、置いた所に同じ再生バーとステップの図を描きます。

`diagramToHtml(diagram, { page: true })`は、`<!doctype html>`から`</html>`までの、そのまま開けるページを返します。
エディタのHTMLのタブとカタログのコード欄も、同じページを出します。

| 記法の行 | HTMLの要素 |
|---|---|
| 1行目 (`sequence 注文を受ける`) | `<dg-`と図の種類の名前の要素。`<dg-sequence title="注文を受ける">`が図の全体を包みます |
| 宣言の行 (`box shop as 店`) | ブロックの名前の要素。`<dg-box id="shop">店</dg-box>` |
| `step 注文を出す` | `<dg-step title="注文を出す">`。ステップの行を中に持ちます |
| `say` | `<dg-body>` |
| ステップの中の行 (`shop -> api: 注文を送る`) | `<dg-edge from="shop" to="api">注文を送る</dg-edge>` |

要素と属性の名前は、JSONの項目の名前から作ります。
単語と数は属性に、箱の名前と線のIDは要素の文字に書きます。
小さな組を1つ持つ項目は`-`でつないだ属性 (`carry-kind="coin"`) にし、大文字を含む項目の名前は`-`でつないだ小文字の属性 (`labelSide`は`label-side`) にします。
記法に単語が増えると次のバージョンで要素も増えるので、どの図のHTMLの形も`dragon convert diagram.dragon`で出せます。
HTMLは`<dg-box/>`を閉じないので、全ての要素を終わりのタグで閉じます。

```html
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@0.97/dist/cdn/dragon.js"
></script>

<dg-sequence title="注文を受ける">
  <dg-box id="shop">店</dg-box>
  <dg-box id="api">注文のAPI</dg-box>

  <dg-step title="注文を出す">
    <dg-body>店が注文をAPIへ送る。</dg-body>
    <dg-edge from="shop" to="api">注文を送る</dg-edge>
  </dg-step>
</dg-sequence>
```

同じページの`<pre class="dragon">`の要素も、今までどおり描けます。
図の要素の`class`と`style`と`data-`で始まる属性はページが使う物なので、図には読み込みません。

`dragon export`で書き出すmdのページは、`<dragon-page>`で包む1枚のHTMLのページに変えられます。
先頭の行は属性に、`##`と`###`は見出しを持つ`<section>`に、引用は`<blockquote>`に、`<details>`は`<details>`のまま、用語のリンクは`<a>`に、`dragon`の囲みは図のHTMLの形になります。
説明のページ (`layout: guide`) も変えられます。
問いを1つ持つ説明のページは、次の形になります。

```html
<dragon-page layout="guide">
  <h1>注文を届けるまでの手引き</h1>
  <section>
    <h2>注文を受ける</h2>
    <section>
      <h3>店はどの注文を受けるのか</h3>
      <blockquote>
        <p>店は、品物が全て在庫に在る時だけ<a href="glossary.md#注文">注文</a>を受ける。</p>
      </blockquote>
      <details>
        <summary>品物が1つ在庫に無い注文はどうなるか</summary>
        <p>店は断る。</p>
      </details>
    </section>
  </section>
</dragon-page>
```

| コマンド | すること |
|---|---|
| `dragon convert diagram.dragon` | 図のHTMLの形を出します |
| `dragon convert page.md` | `<dragon-page>`のHTMLのページを出します |
| `dragon convert page.html` | 最初の`<dg-...>`の図の記法か、`<dragon-page>`のmdのページを出します |
| `dragon check page.html` | 全ての`<dg-...>`の図と`<pre class="dragon">`の要素を確かめ、エラーをHTMLの行と要素の名前で出します。`--layout`も使えます |

`--out <file>`を付けると、出す物をファイルに書きます。
記法へ書き戻すとJSONが同じになる整えた記法になり、空行と字下げは残りません。
codeからは、`@cardenelabs/dragon`の`notationToHtml`、`htmlToNotation`、`htmlToDiagram`、`diagramToHtml`、`markdownToHtml`、`htmlToMarkdown`が同じことをします。

## ページに置く

ページで1度だけフォントの入口 `@cardenelabs/dragon/fonts` を import し、記法を読んだJSONを `mountDiagram` に渡します。

`mountDiagram`は技術のロゴを読み込み次第表示します。`renderDiagram`で最初からロゴを出す時は、先に`loadInfoLogos(diagram)`を待ちます。

```ts
import "@cardenelabs/dragon/fonts";
import { mountDiagram, parseNotation } from "@cardenelabs/dragon";

const source = await (await fetch("login.dragon")).text();
const parsed = parseNotation(source);
if (!parsed.ok) throw new Error(parsed.errors.map((e) => `${e.line}: ${e.message}`).join("\n"));

const host = document.getElementById("figure");
if (host === null) throw new Error("#figure not found");
const player = mountDiagram(host, parsed.diagram);
```

フォントの入口は、同梱の3つのフォント (Yusei Magic、Noto Sans JP、JetBrains Mono) のCSSを読み込むだけで、何も出しません。
図は同梱のフォントで測った文字の幅で組みます。
読み込まないと同梱のフォントの後に並べた端末のsans-serifのフォントで描かれ、文字の幅が測った幅より数px広くなることがあります。
CSS とフォントのファイルは、ビルドツール (Vite など) がページへ運びます。
この入口は Node の組み込みの module を読まないため、Next.js の Turbopack のようにビルドツールでもそのまま読めます。
再生の部品が出す文字 (ボタンの読み上げの名前、全体図のラベル) は英語で出ます。
日本語で出すには、`mountDiagram` の3つ目の引数に `{ lang: "ja" }` を渡し、エラーの文を日本語にするには `parseNotation` にも渡します。
JSONのファイルを今のバージョンへ移す `migrateFile` は、Node でだけ動く入口 `@cardenelabs/dragon/node` から引きます。

`mountDiagram` が返す `player` でステップを動かします (`next`、`prev`、`play`、`pause`、`destroy`)。
3つめの引数には色味やステップが替わった時に呼ぶ関数などの設定 (`PlayerOptions`) を渡します。
`controls`に`HTMLElement`を渡すと再生のボタンとステップの番号をその要素へ置き、渡さなければ図の下へ置きます。
置いた時に流さず決めたステップの静止画で止めて置くには `pausedAt` にステップの番号 (0から) を、1度だけ流して最後のステップで止めるには `playOnce: true` を渡します。
`still: true` を渡すと、最後のステップの静止画に全てのステップの線の名前と箱の中の処理を最後のステップと同じ濃さで出し、動かさない読者にも流れ全体を1枚で見せます。
`still` は `renderDiagram` にも渡せます。
どれも渡さなければ、置いた時から全てのステップを繰り返し流します。

流す速さを変えるには、`speed` に倍率を渡すか (`speed: 2` なら半分の秒でステップが進む)、置いた後に `player` の `setSpeed` を呼びます。
図の動きとステップのラベルと `onStep` は同じ速さで進み、流している途中で変えても今の位置から続きます。
`speed` と `setSpeed` は0より大きい有限の数を受け、それ以外は `RangeError` を投げます。

600pxより狭い枠に置いたお金の流れ図は、図の中の一番小さい文字を画面で10.5px以上に保ち、全体が収まらなければ横に送ります。
`zoom: "readable"`を渡すと、一番小さい文字が画面で10.5px以上になる倍率に寄せて始め、枠を寄せた図の高さまで伸ばして横に送ります。
ステップを進めると、図はそのステップに関わる関係者の所へ送られ、縮小のボタンを押すと全体を収める形に戻ります。
この設定は 600px より狭い枠のお金の流れ図にだけ効き、600px 以上の枠とお金の流れ図でない図では今までどおりに描きます。

色味は名前 (`palette`) で選び、`colors` に色の変数の名前と値を渡すと、渡した色だけを描くモード (`theme`) の色として上書きします。
鍵は色味が持つ名前 (`bg`、`surf`、`ink`、`line`、`c-green`、`t-green` など。型は `ColorName`) で、渡さない色は名前で選んだ色味の値のまま残ります。
置いた図、寄って追う時の全体図、ボタンとステップのバーのどれも同じ色で塗ります。`renderDiagram` も同じ `colors` を受けます。

```ts
mountDiagram(host, parsed.diagram, {
  palette: "night",
  colors: { bg: "#0a0f0a", surf: "#101810", ink: "#39ff14", line: "#1f9a0b", "c-green": "#39ff14" },
});
```

色味にない名前と、`;`、`"`、`<` などを含む色として読めない値を渡すと、その名前を示すエラーになり、図を描きません。

既定は手で引いたように揺れる線です (`line: "pen"`)。
アイコンと文字と図の背景の枠はそのまま描き、線の端と折れ目と尖った角は元の位置に残します。
同じ図は何度描いても同じ形に揺れます。
まっすぐに描く時は `mountDiagram`、`renderDiagram`、`captureHtml` に `line: "ruler"` を渡します。従来の見た目は `design: "classic"` で選びます。

お金の流れ図をページに合わせた言葉で描くには、`words.pipe` を渡します。
`tags` はタンクの下の数に添える言葉 (`provisional` が暫定、`final` が確定、`rolled` が取り消し)、`io` は始めた人と受け取った人のタンクのラベル (`in` と `out`)、`fold` と `open` と `foldTitle` は内側のステップをまとめた枠の文と「押すと開く」の言葉とまとめたステップのタイトルを替えます。
`fold` の `{steps}` と `{parties}` には内側のステップと関係者の数が、`foldTitle` の `{name}` には呼ばれた関係者の名前が入ります。
一部の言葉だけを渡せ、渡さない言葉は `lang` の言葉で描きます。`renderDiagram` も同じ `words` を受けます。

```ts
mountDiagram(host, parsed.diagram, {
  words: { pipe: { tags: { final: "成功", rolled: "リバート" }, fold: "内側の{steps}ステップ" } },
});
```

## 他のツールに組み込む

外のツールやサービスは、ヘッダー (コード、エディタ、コピー、エクスポート、拡大) を持つ図を4つの置き方でページに置けます。
4つとも同じ記法から同じ図を描き、再生と前後の操作はヘッダーの下段に置きます。
ホームページの組み込みの見本のページは、4つの置き方で同じ図を並べて見せます。

### scriptの1行でヘッダーを付ける

`<pre class="dragon">` の要素に属性 `data-header` を付けると、scriptの1行の入口はその要素にヘッダーを付けます。
属性を持たない要素はヘッダーのない図のままです。
入口は`data-header`の要素があるページでだけ、記法が使う部品と同時にヘッダーの部品を読み、ヘッダーの内側に図を1度だけ描きます。
ヘッダーの部品が届くまで要素は記法のまま残り、ヘッダーのない図を描いてから描き直すことはしません。
`data-header`のないページはヘッダーの部品を読まないので、最初に読む量は増えません。

ヘッダーのボタンの並びと見た目は、ページに置くヘッダーの設定の要素`<script type="application/json" id="dragon-header">`に書きます。
鍵はSDKの`mountDragon`と同じ`buttons`と`look`で、ページの全ての`data-header`の要素のヘッダーに効きます。
例えば要素の中身を`{ "buttons": ["code", "export"], "look": { "colors": { "accent": "#c0392b" } } }`にすると、ヘッダーはコードとエクスポートの2つのボタンを並べ、アクセントの色を赤にします。
`buttons`に書けるのは初めからある5つのボタンの名前だけで、押した時の関数が要る独自のボタンは書けません。
設定をJSONとして読めない時と、知らないボタンの名前を書いた時は、`data-header`の要素をそのエラーの文に置き換えます。

```html
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@0.97/dist/cdn/dragon.js"
></script>

<pre class="dragon" data-header>
sequence Take an order
box shop as Shop
box api as Order API
step Place the order
  shop -> api: Send the order
</pre>
```

### 押した箱を見分ける

描いた箱と囲みは、記法のidを`data-node`に持ちます。
例えば`box api as API server`は`data-node="api"`を持つ要素になります。
箱を押した時に何かを出すには、押された要素から`closest('[data-node]')`でidを読みます。
囲みの中の箱を押すと囲みでなく箱が返り、線とラベルはidを持ちません。

```html
<script>
  document.addEventListener("click", (event) => {
    const node = event.target.closest("[data-node]");
    if (node) showNote(node.getAttribute("data-node"));
  });
</script>
```

### SDKの関数

`@cardenelabs/dragon/embed` の `mountDragon(host, source, options)` は、要素にヘッダー付きの図を置き、置いた図を返します。

```ts
import { mountDragon } from "@cardenelabs/dragon/embed";

const source = await (await fetch("order.dragon")).text();
const host = document.getElementById("figure");
if (host === null) throw new Error("#figure not found");
const embed = mountDragon(host, source, {
  lang: "en",
  look: { colors: { accent: "#2563eb" }, radius: "6px", frame: { border: "1px solid #e5e7eb" } },
  buttons: [
    "code",
    "copy",
    "export",
    { id: "log", label: "Log", onClick: (placed) => console.log(placed.source) },
  ],
});
host.addEventListener("dragon-export", (event) => console.log(event.detail.format));
```

`look` は、ヘッダーの色 (`colors`)、ヘッダーのフォント (`font`)、文字の大きさ (`fontSize`)、ボタンの角 (`radius`)、高さ (`height`) と、図を囲む枠の線と背景 (`frame`) をページに合わせます。
`buttons` はヘッダーのボタンを並べる順に書き、書かなかった初めからのボタンは外れ、オブジェクトを書くと独自のボタンを足します。足したボタンの `onClick` は置いた図を受け取ります。
`header`を`false`にするとヘッダーを出さずに図だけを置き、返した物でエクスポート (`export`)、エディタで開く (`openEditor`)、コピー (`copy`) を呼べます。
`lang` はヘッダーの言葉 (`ja` か `en`) を決め、書かない時は要素から上で最も近い `lang` 属性に従い、それもない時は英語にします。
記法のエラーの文もヘッダーと同じ言葉で出し、`<html lang="ja">`のページでは日本語になります。
`nonce` は、`adoptedStyleSheets` を持たないブラウザで作る style要素に付けます。
置いた要素は、描けたか描けなかったか (`dragon-render`)、ステップが変わったこと (`dragon-step`)、エクスポートしたこと (`dragon-export`)、エディタで開いたかコピーしたこと (`dragon-share`) の4つを `bubbles` と `composed` で知らせます。

### Web Component

`defineDragonElement()` は要素 `<dragon-diagram>` を登録します。
要素は中の文字を記法として読み、shadow rootにヘッダー付きの図を置きます。
属性 `header="false"` でヘッダーを外し、属性 `nonce` は同じ名前の設定として渡し、ヘッダーの言葉は要素から上で最も近い `lang` 属性に従います。
属性と中の文字が変わると置き直し、ページから外されると図を取り除き、4つのイベントは要素の外のページで受けられます。
Reactなどの部品からも、要素をそのまま使えます。

<!-- prettier-ignore -->
```html
<script type="module">
  import { defineDragonElement } from "@cardenelabs/dragon/embed";
  defineDragonElement();
</script>

<dragon-diagram>
  sequence Take an order
  box shop as Shop
  box api as Order API
  step Place the order
    shop -> api: Send the order
</dragon-diagram>
```

### iframe

ページで packageを動かせない置き先では、ホームページの埋め込みのページを iframeで開きます。
`embedUrl(source, { lang })` は、ブラウザがサーバーへ送らない `#` の後ろに記法を詰めた埋め込みのページの URLを返します。
埋め込みのページは同じ4つのイベントを、`{ source: "dragon", type, detail }` の形で置いたページへ `postMessage` で送ります。
iframeの中でコピーのボタンを使えるよう、`clipboard-write` を許します。

```html
<iframe
  id="figure"
  title="Take an order"
  allow="clipboard-write"
  style="width: 100%; height: 560px; border: 0"
></iframe>

<script type="module">
  import { embedUrl } from "@cardenelabs/dragon";

  const source = await (await fetch("order.dragon")).text();
  const frame = document.getElementById("figure");
  frame.src = await embedUrl(source, { lang: "en" });
  addEventListener("message", (event) => {
    if (event.source !== frame.contentWindow || event.data?.source !== "dragon") return;
    console.log(event.data.type, event.data.detail);
  });
</script>
```

## 図の種類の部品を後から読む

ページが最初に読む量を抑えたい時は、`@cardenelabs/dragon/light` から読みます。
既定の入口と同じ部品を出しますが、`chart`、`cycle`、`er`、`flow`、`git`、`lineup`、`matrix`、`mind`、`pipe`、`state`、`time`、`tree`、`try`、`venn`、`sankey`、`cards` の描く部品と、その種類だけが使うブロックの読み方を持ちません。
これから読む記法か JSON を渡して `loadFor` を待つと、その図の種類の描く部品と、その図が使うブロックの読み方だけを読みます。
`parseNotation` で記法から読んだ図は描く時にJSONの形の検査を省くので、記法の図を描くページは検査を読みません。JSON を渡した時は `loadFor` がJSONの形の検査も読み、読む前に JSON を読むか描くと `loadFor` を待つよう示すエラーで止まります。
読んだ後は既定の入口と同じ関数で、待たずに同じ図を読み、描き、書き戻します。

```ts
import { loadFor, mountDiagram, parseNotation } from "@cardenelabs/dragon/light";

await loadFor(text);
const parsed = parseNotation(text);
if (parsed.ok) mountDiagram(host, parsed.diagram);
```

種類を先に読んでおく時は、種類の名前を渡して `loadKind` を待ちます。
その種類の描く部品と、その種類の全てのブロックの読み方と、JSONの形の検査を読みます。
描かずに図のタイトルと種類だけを引く時は `loadReadings` を待ちます。ブロックの読み方だけを読み、描く部品は読みません。
`diagramKind` は、読む前の記法か JSON の図の種類を返します。`definesBlocks` は記法が足すブロックの定義を持つかを返し、持つ記法は `loadReadings` か `loadFor` を待ってから読みます。
読んでいない種類を描くと種類の名前を含むエラーで、読んでいないブロックの行を読むとブロックの名前を含むエラーで止まります。
読み込みが落ちると `loadFor` と `loadKind` が拒否され、次に呼ぶと読み直します。
`sequence` と `architecture` は描く部品とブロックの読み方を初めから持つので、記法の図は何も待たずに読んで描けます。
ただしシーケンス図の配管の見た目 (`[shape: pipe]`) は `loadFor` が読みます。先に読む時は `loadLook("pipe")` を待ちます。読む前に描くと、`loadLook` を待つよう告げるエラーで止まります。
1つのページで既定の入口と混ぜると、全ての種類の部品がページに入ります。

軽い入口のページでヘッダー付きの図を置く時は、`@cardenelabs/dragon/frame`の代わりに`@cardenelabs/dragon/light/frame`から読みます。
`@cardenelabs/dragon/frame`と同じ名前 (`mountFramedDiagram`、`createDragonFrame`、`createFigureHeader`、`diagramEditorUrl`) を出し、記法を読む処理と図の再生の部品は軽い入口から読むので、既定の入口をページに入れません。
`loadFor`を待った後に、待たずにヘッダー付きの図を置きます。
読んでいない種類の記法を置くと、種類の名前を挙げて`loadFor`を待つよう告げるエラーで止まり、置き先にヘッダーを残しません。

```ts
import { loadFor } from "@cardenelabs/dragon/light";
import { mountFramedDiagram } from "@cardenelabs/dragon/light/frame";

await loadFor(text);
mountFramedDiagram(host, text);
```

## ブロックを足す

今の箱と線と印のどれかを元にして、形と色の役を替えたブロックを、自分の手元で足せます。
置き場所と動きと置ける図の種類は元のブロックのままで、色は色味の表から読むので、足したブロックも他のブロックと同じ見た目に揃います。

定義は `blocks 1` の行の後に、`block +<名前>` から `end` までで書きます。
名前は `+` で始めます。
後で dragon が同じ名前のブロックを足しても、書いた図の意味は変わりません。

```text
architecture ブリッジを渡る

blocks 1
block +bridge
  base box
  shape path "M 0 70 Q 50 0 100 70 Z"
  color violet
end
block +wire
  base edge
  shape dashed
  color amber
end

box eth as Ethereum
+bridge cc as CCIP
box base as Base

step 送る
  say トークンをブリッジへ送る。
  eth -> cc: 送る

step 渡す
  say ブリッジがトークンを渡す。
  cc +wire base: 渡す
```

| 元 (`base`) | 記法の書き方 | 形 (`shape`) | 色 (`color`) |
|---|---|---|---|
| `box` | 箱の行の `box` の代わりに `+<名前>` を書きます | `round` / `circle` / `cylinder` / `diamond` / `hexagon` か、形を囲む四角を箱の枠いっぱいに伸ばす `path "…"` | 色の役 |
| `edge` | 線の行の `->` の代わりに `+<名前>` を書きます | `solid` / `dashed` / `dotted` | 色の役 |
| `icon` | 箱の行に `[icon: +<名前>]` を書きます | 中心を (0, 0) に置いて20四方に描く `path "…"` | 載せた箱の色 |

`box` を元にした定義は、`icon key` や `icon tabler:building-bridge-2` の行で箱のアイコンも持てます。
書ける名前は箱の行の `icon:` と同じで、箱の行に書いたアイコンが定義のアイコンに勝ちます。

`icon` を元にした定義は、1色の `path` の代わりに、元の色を持つ形を `paint <色> "<path>"` の行で何本も書けます。
元の SVG の表示の枠 (`viewBox`) を `view <x> <y> <幅> <高さ>` の行で書くと、描く時にアイコンの20四方へ縮め、形ごとに書いた色で塗ります。
色は `#` と16進の3桁か6桁で書き、偶奇の決まりで塗る形は色の後に `evenodd` を書きます。
色付きのアイコンは、アイコンを置けるどの図の箱にも置けます。

```text
blocks 1
block +phone
  base icon
  view 0 0 24 24
  paint #1E3A8A "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-16a2 2 0 0 1 2 -2z"
  paint #BFDBFE "M7 5h10v12h-10z"
end
```

手元の色付きの SVG は、`dragon icon <file.svg>` でこの形の定義の行に変えられます。
`--name +<名前>` で定義の名前を決め、渡さない時はファイルの名前から付けます。
1色で塗っていない形 (グラデーション、模様、埋め込んだ画像、文字) と、変形 (`transform`) と線 (`stroke`) を持つ要素は、要素の名前を示すエラーになります。
クラウドの事業者のアイコンを使う時は、配る元の最新の物を変えて使います。

定義はデータだけで、path に書けるのは path の文法の文字 (コマンドの文字と数と区切り) だけです。
URL と code と SVG の要素は書けないので、他の人が書いた定義を読んでも何も実行されません。
バージョンの行 (`blocks 1`) を書かない定義と、知らないバージョンの定義は受け付けません。

定義は3つの入口で読みます。

- 図の先頭に書くと、その図だけで使えます
- 定義を1つのファイルに置き、ページの `<link rel="dragon-blocks" href="bridge.dragon">` で読むと、ページの全ての記法の要素で使えます
- code では `readBlocks` で読み、`parseNotation` と `renderDiagram` の引数 `blocks` に渡します

```ts
import { parseNotation, readBlocks, renderDiagram } from "@cardenelabs/dragon";

// 記法の字か、{ "format": 1, "blocks": [...] } の JSON を渡す
const read = readBlocks(definition);
if (read.ok) {
  const parsed = parseNotation(notation, { blocks: read.blocks });
  if (parsed.ok) renderDiagram(parsed.diagram, { blocks: read.blocks });
}
```

図の種類と、元にできるブロックを増やす時は、この repo への pull request か fork で足します。

## dragon記法

どの行も、次の4つのルールに従います。

1. 行の種類は、行の先頭の英単語で決まります。矢印の行だけは、箱のIDから始まります
2. 項目と値はコロンで区切り、設定は `[ ]` の中に `,` で並べます
3. 空白を含む名前と文は、行末か `[` の前に書きます。`,` か `]` を含む値と、`[` を含む名前だけを `"` で囲みます
4. 入れ子にできるのは、`group … end` と場面の `scene … end` だけです。ステップは次の `step` まで続き、字下げは読みやすくするためのものです。`say` の続きの行だけは、`say` より深く字下げします

行の先頭の単語は `sequence` `architecture` `state` `git` `time` `tree` `flow` `cycle` `mind` `er` `matrix` `venn` `sankey` `cards` `group` `end` `box` `choice` `branch` `scale` `period` `row` `task` `point` `zoom` `strip` `step` `say` `code` `source` `commit` `delete` `mark` `span` `leaf` `node` `idea` `table` `field` `axis` `pick` `act` `note` `set` `refuse` `scene` `stop` で、線の行は `ID -> ID` と書きます。
シーケンス図と構成図と状態遷移図は、1行目のタイトルと、箱の宣言と、ステップと、ステップの本文を省けます。
`box` の行を書かない図は線に出た名前を出た順に箱にし、1文字だけ違う名前の箱を、図を描いたまま知らせます。
`step` の行を書かない図は線1本を1ステップにし、`say` を書かないステップは線の名前を本文にします。
線の名前のラベルは、言葉を並べた文なら本文のフォントで描き、コードの印 (`()`、`_`、`/`、`0x`、単語の中の大文字) を持つラベルと数で始まるラベルは等幅のフォントで描きます。印のないコマンドを等幅で描く時は、ラベル全体をbacktickで囲みます (`` `git rebase main` ``)。囲みのbacktickは描きません。
図の下の値の一覧 (`strip`) に`set`で書く値も同じ決まりでフォントを選びます。英字と数字が混ざる単語 (hashの`8b04f71`)、`…`で途中を切った値、`v`で始まるバージョン (`v2.4.0`)、`m/44'/60'`のような道も等幅で描き、ブランチの名前のような印のない値は、値全体をbacktickで囲みます (`` set HEAD: `main` ``)。
箱の行の属性 `link` にリンク先を書くと、描いた図でその箱がリンク先へのリンクになります。
ステップの中の `source <名前> [url: <URL>]` の行はステップの出典になり、1つのステップに何行でも書け、読み上げのステップの一覧に名前のリンクで出ます。
リンク先と出典の URL には、`/` で始まる path か、`http://` か `https://` で始まる URL か、`#` で始まるページの中の場所だけを書けます。
部品の行の代わりに `choose` と `press` と `group` と `box` と `answer` の行を書いたシミュレーション図は舞台になります。
読み手が値を選んでボタンを押すと、選んだ値で `[when: ]` が成り立つ行だけがステップとして流れ、最後に答えの一文が出ます。
全ての行の書き方と見本は[記法の手引き](https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md#シミュレーション図の舞台)にあります。

```dragon
architecture 注文を倉庫へ回す

group 店側 as 店 [note: 注文を受ける側, color: blue, icon: cart]
  box 受付 [note: 注文を受ける, icon: app]
end

group 倉庫側 as 倉庫 [note: 品物を送る側, color: green, icon: box]
  box 出荷 [note: 品物を送る, icon: truck]
end

step 出荷に回す
  say
    受付が注文の番号を 2 つまとめて出荷に回す。
    出荷は届いた番号の順に品物を送る。
  受付 -> 出荷: 送ってよい [tag: "#42, #43"]
```

`parseNotation` は記法をJSON に、`printNotation` はJSON を記法に直します。
`printNotation` は宣言とステップを省ける図を省いて書き、`{ short: false }` を渡すと省かずに書きます。
エラーの文の言葉は `parseNotation(text, { lang: "ja" })` のように渡した言葉で決まり、渡さなければ英語になります。
前の形の記法 (`シーケンス図` か `構成図` で始まる形) は読まず、その行の新しい形を示すエラーで止まります。
前の形と新しい形の対応表は [`CHANGELOG.ja.md`](https://github.com/cardene777/dragon/blob/main/CHANGELOG.ja.md) にあります。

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
  "boxes": [
    { "id": "app", "name": "注文画面" },
    { "id": "ware", "name": "倉庫" }
  ],
  "steps": [{ "title": "注文を渡す", "lines": [{ "from": "app", "to": "ware", "text": "注文" }] }]
}
```

## JSONの形

JSON は、バージョン (`version`)、図の種類 (`kind`)、タイトル (`title`)、ステップ (`steps`) の骨組みを持ち、図に置くブロックをブロックの名前ごとの項目 (`blocks`) に並べます。
箱は `blocks.box`、グループは `blocks.group`、値の一覧は `blocks.strip` に書きます。
Gitのブランチ図のブランチは `blocks.branch`、状態遷移図の通らない道は `blocks.path`、担当表のカードは `blocks.item`、役は `blocks.role` に書きます。
タイムラインの目盛りと区切りと印の列と作業と節目と拡大の範囲は、`blocks.scale`、`blocks.period`、`blocks.row`、`blocks.task`、`blocks.point`、`blocks.zoom` に書きます。
フロー図の判断は `blocks.choice`、通らない道は `blocks.path` に書きます。
ER図の表と項目は `blocks.table` に書きます。
ベン図の集まりは `blocks.circle` に書きます。
サンキー図の出どころと行き先は `blocks.box` に書き、帯はステップの `events` の線で、量を線の名前に書きます。ステップごとの帯の見た目は根の `sankey` の項目に `{ "shape": "rows" }` を書きます。
受け渡し図の持ち主の列は`blocks.box`に、初めからあるカードは`blocks.card`に書きます。
ステップの中で起きること (線や箱の中の処理) は、ステップごとの `events` に書きます。

```json
{
  "version": 2,
  "kind": "sequence",
  "title": "送って受ける",
  "blocks": {
    "box": [
      { "id": "a", "name": "送る側" },
      { "id": "b", "name": "受ける側" }
    ]
  },
  "steps": [
    {
      "title": "送る",
      "body": "送る側が受ける側へ送る。",
      "events": [{ "type": "edge", "from": "a", "to": "b", "carry": { "kind": "envelope" } }]
    }
  ]
}
```

バージョン1のJSON (`boxes` や `regions` を根に持つ形) も読めます。
`readDiagram` はバージョン1のJSONをバージョン2の形に移して返し、移したことを `warnings` に書きます。
JSONのファイルそのものを書き換えるには、`@cardenelabs/dragon/node` の `migrateFile` を使います。
バージョン1とバージョン2の項目の対応は [`CHANGELOG.ja.md`](https://github.com/cardene777/dragon/blob/main/CHANGELOG.ja.md) にあります。

## 書き出し

`dragon redraw out/login.html --out refreshed`で、書き出したHTMLの図を今のバージョンで描き直せます。
図はHTMLに入っているJSONから描きます。`--out`を指定すると元のファイルを残します。
CDNを読むページではスクリプトのURLにあるバージョンだけを替えます。
書き足した内容のある単体HTMLは、その内容を守るために書き戻しません。

書き出しは画面なしの Chromium で、ページと同じ描画を時刻を止めて1コマずつ撮ります。
撮ったコマは同じ Chromium の中で mp4 と GIF に詰めるので、ffmpeg は要りません。
Chromium を動かす `playwright-core` は、書き出しを使う時だけ入れます。

```sh
pnpm add -D playwright-core
pnpm exec playwright-core install chromium
```

JSON (`.json`) か記法 (`.dragon`) を渡すと、同じ名前の4つのファイルを書き出します。

```sh
dragon export ccip.json --out out
```

| 設定 | 意味 |
|---|---|
| `--out <dir>` | 書き出す先。なければ作ります (既定は今のフォルダ) |
| `--width <px>` | 枠の幅。見せ方 (全体を止める / 寄って追う) を選び、寄って追う窓の幅になります。お金の流れ図は幅に依らず全体を止めます |
| `--palette <名前>` | 色味 (`handwritten` / `clear` / `paper` / `night` / `arcade` / `sea`)。`arcade` は箱の右上と左下の角を落とします。従来の見た目の色味は `paper`、お金の流れ図では `sea` が既定。 |
| `--design <名前>` | `handwritten`（既定）か `classic`。 |
| `--line <名前>` | 線の描き方。既定の `pen` は手描き風。まっすぐな線には `ruler` を渡します |
| `--theme <明暗>` | `light` か `dark` |
| `--lang <言葉>` | 図の中の文字 (dragonが図に足す文字、全体図のラベル、HTML の読み上げの名前) と、コマンドが出す文 (使い方の文とエラーの文) の言葉 (`ja` か `en`)。なければ、図の中の文字は図のタイトルか `say` に仮名か漢字があれば `ja`、なければ `en` で、コマンドが出す文は `en`。記法のファイルでもJSONのファイルでも同じ |
| `--fps <数>` | mp4 の1秒のコマの数 (既定 30) |
| `--gif-fps <数>` | GIF の1秒のコマの数 (既定 10) |
| `--format <形>` | 書き出す形 (`mp4`、`gif`、`html`、`png`、`svg`) を `,` で区切ります (既定 `mp4,gif,html,png`)。`svg` は最後のステップの静止画を、フォントを埋めて書きます |
| `--blocks <file>` | 足したブロックの定義のファイル。その定義で図を描き、HTML にも定義を入れます。先頭に定義を書かずに足したブロックを使う図も書き出せます |

PNG は最後のステップの静止画を、全体を止めた見せ方で撮ります。
図の中で文字が重なるステップがある時は、書き出したうえで重なりをステップと文で1件1行ずつ標準エラーに出します (例 `ステップ 5: ステップの番号1とステップの番号5が重なる`)。終わり方は0のまま変えません。
HTML は図で描く文字だけに絞ったフォントのファイルを埋めた1つのファイルで、外へ何も取りに行きません。
node から呼ぶ時は `@cardenelabs/dragon/export` の `exportDiagram` を使います。

### ブラウザで書き出す

ページに描いた図は、読み手のブラウザの中で GIF と mp4 と PNG と SVG にできます。
入口 `@cardenelabs/dragon/capture` は書き出すボタンを押した時に読み、描くだけのページには載せません。
ページに描いた SVG の要素を渡すと、`captureGif` と `captureMp4` と `capturePng` は Blob を、`captureSvg` は文字列を返します。
GIF と mp4 は図の動きを1周撮り、コマの数と縦横は同じ図を `dragon export` で書き出した物と同じになります。
PNG は今の時刻の静止画で、縦横は SVG の2倍になります。
PNG と SVG は dragon の図でない SVG も受けます。
フォントはページが読み込んだ `@font-face` から、描いた文字の範囲に当たるフォントのファイルだけを丸ごと埋めます。
フォントのファイルを読めない時は、読めないフォントの名前と範囲を示すエラーになります。
mp4 は WebCodecs の H.264 で作るので、作れないブラウザでは `canCaptureMp4` が `false` を返します。

```ts
import {
  canCaptureMp4,
  captureGif,
  captureMp4,
  capturePng,
  captureSvg,
} from "@cardenelabs/dragon/capture";

const svg = document.querySelector('svg[data-dragon="figure"]') as SVGSVGElement;
const png = await capturePng(svg);
const svgText = await captureSvg(svg);
const gif = await captureGif(svg);
const mp4 = (await canCaptureMp4()) ? await captureMp4(svg) : undefined;
```

GIF と mp4 に `renderDiagram` が返す `timeline` を渡すと (`captureGif(svg, { timeline })`)、GIF の色の表を `dragon export` と同じ絵から作ります。

`captureHtml` は SVG の代わりに記法を受け、`dragon export --format html` と同じく外を読まずに開ける1つのHTMLのファイルを返します。
ページは `dragon export` と同じ処理で組むので、フォントの `@font-face` のほかは同じ文字列になります。
フォントはページが読み込んだ `@font-face` から、ページと再生バーで描かれうる文字の範囲に当たるフォントのファイルを丸ごと埋め、フォントのファイルを読めない時は読めないフォントの名前と範囲を示すエラーになります。
再生の script (`player.global.js`、1MB を超える) は入口の隣に置き、初めて呼んだ時にだけ読みます。
`palette` と `theme` で色を選び、`line` で線の描き方を選び、`lang` で図の中の文字とエラーの文の言葉を選びます。

```ts
import { captureHtml } from "@cardenelabs/dragon/capture";

const html = await captureHtml(source, { lang: "ja", palette: "paper", theme: "light" });
const file = new Blob([html], { type: "text/html" });
```

記法をエディタで開く URL は、描く入口の `editorUrl` が作ります。
記法を URL の `#n=` の後ろに詰めるので、記法はページを配るサーバーに送られません。

```ts
import { editorUrl } from "@cardenelabs/dragon";

const url = editorUrl(source); // https://cardene777.github.io/dragon/editor#n=...
const local = editorUrl(source, { base: "http://localhost:5173/" });
```

## license

MIT

## 購入を試す図

`checkout`は、読む人が条件を変えられる購入の図です。
関係者、注文の流れ、商品、配送、予算、承認、支払い、注文、場面を、それぞれ記法のブロックで書きます。
ほかの図と同じ関数で読み込んで描けます。
記事のコードの表示と操作欄を含めて書き出す時は、`@cardenelabs/dragon/frame`の`mountFramedDiagram`を使います。
使い方は`src/frame/README.md`と`examples/checkout/acp-purchase.dragon`にあります。
