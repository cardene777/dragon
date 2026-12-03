# 物の集まりの図 (`stock`) と部品の対応の図 (`pairs`) の記法と描いた結果 (#4178)

課題 [#4178](https://github.com/cardene777/dragon/issues/4178) で足す 2 つの種類の、検査が求める形を決めた記録である。
記法は MasteryOS の UTXO の教材の図の工程が書いた案 (課題の本文の要件) を土台にし、決める段 (step 2) の決めたことに合わせた。
検査は `packages/dragon/test/stock-diagram.test.ts` と `packages/dragon/test/pairs-diagram.test.ts` で、記法の例は `packages/dragon/test/stock-pairs-support.ts` が持つ。
実装はこの記録と検査を読んで作る。

## 決めたことから引いた点

物の集まりの図の頭の語は `stock`、部品の対応の図の頭の語は `pairs` にする。
入れ物の行の語は、要件の部品の表のとおり `pool` のまま残す。
頭の語だけを替えたのは、`pool` が 0.96.0 の絵柄の名前と `lineup` の説明の語に在り、図の種類の名前として紛れるためで、入れ物の行の語は図の中でしか読まれない。
別の見え方を選ぶ指定は、頭の行の `[look: zones]` (物の集まりの図) と `[look: middle]` (部品の対応の図) にする (受入条件の見直し、step 5)。
`look` は今の頭の行の欄 (`view`、`shape`、`unit` など) に無い新しい欄である。

## `stock` の記法

### 頭の行

| 書き方 | 意味 |
|---|---|
| `stock <題>` | 既定の見え方。口に門を立てた入れ物と、門の下の受け皿 (案A) |
| `stock <題> [look: zones]` | 未使用と使用済みの 2 つの区画と、境に架かる橋 (案B) |
| `stock <題> [shape: chain]` | 出来事の連なり。出来事を点に、物を作った出来事から使った出来事へ入る線にする |

### 段より前の行

段より前の行は、種類ごとに次の表の順で書き戻す。
同じ種類の行は書いた順に書き戻す。
検査の記法は全てこの順で書いてあり、空の行と注釈の行を除いた行が読んで書き戻した行と同じになることを確かめる。

| 順 | 行 | 意味 |
|---|---|---|
| 1 | `queue <名札> as <名前>` | 順番の帯。1 つの図に 0 か 1 つ |
| 2 | `table <名札> as <名前> [key: <鍵の列の名前>, value: <値の列の名前>]` | 2 列の表。1 つの図に 0 か 1 つ |
| 2 | `  row <名札> as <名前>: <値>` | 表の行。`table` の行の下に字下げして書く |
| 3 | `pool <名札> as <名前> [note: <説明>]` | 入れ物。1 つの図に 0 か 1 つ。`note` は書かなくてよい |
| 4 | `rule <名札> as <名前>` | 規則。書いた順に 1 から番号を付ける |
| 5 | `item <名札> as <名前> in <入れ物> [amount: <数> <単位>, lock: <使える条件>, note: <説明>]` | 物。`in` は入れ物の外の物では書かない。欄はこの順に書き戻し、どれも書かなくてよい |
| 6 | `event <名札> as <名前> [note: <説明>, from: earlier]` | 出来事。`from: earlier` はそれより前の履歴を省いた出来事 |

### 段の行

段は `step <題>` と `  say <文>` で始め、続く行を字下げして書く。
段の中の行は書いた順に書き戻す。

| 行 | 段で起きること |
|---|---|
| `input <名札> of <出来事> -> <物> [proof: <証明>]` | 入力が出来事の中に現れ、指す物へ参照の線が伸びる |
| `point <出来事>: <物>, <物>` | 出来事から物へ参照の線だけが伸び、何も変わらない。線は後の段にも残る |
| `unlock <入力>` | 入力の証明と、指す物の使える条件を✓の線で結ぶ |
| `use <出来事>: <物>, <物>` | 物が門へ滑り、入れ物から出て受け皿に残る |
| `make <出来事>: <名札> as <名前> [amount: <数> <単位>, lock: <使える条件>]` | 新しい物が門から現れて入れ物に入る。入れ物の無い図では出来事の枠の右半分に入る |
| `check <出来事>` | 門が規則を上から確かめる。続く `fail` の無い規則は✓ |
| `fail <規則>: <外れた値> [stop]` | `check` の後に書き、その規則を✕にする。`[stop]` の後の規則は「—」 (`judge` と同じ書き方) |
| `refuse <出来事>: <理由>` | 出来事に断りの札が付き、入れ物は変わらない。出来事の参照の線が受け皿の物を指していれば赤に変わる |
| `line <順番の帯>: <出来事>, <出来事>` | 順番の帯の出来事を並べ直す |
| `pick <物か表の行>, <物か表の行> [sum: <名前>]` | 印を付けて他の物を薄くし、`sum` が在れば印を付けた物の金額の合計の札を出す。表の行にも印を付けられ、合計には物だけを足す |
| `pick unused [sum: <名前>]` | 今使われていない全ての物に印を付ける |
| `diff <出来事>: <名前>` | 入力が指す物の金額の合計から、作った物の金額の合計を引いた式の札を出す |
| `set <表の行>: <値> [by: <出来事>]` | 表の行の値をその場で書き換え、その段では前の値を取り消し線で並べる。`by` が在れば出来事から行へ細い線を引く |
| `note <入れ物か表>: <文>` | 入れ物か表の下の説明を書き換える |

1 つの段に同じ語の行を何度書いてもよい (`pick alice` と `pick o1, o2 [sum: ...]` を同じ段に書ける)。
金額の足し引きは小数の桁で正しく数え、`0.6 BTC` と `0.19 BTC` の合計は `0.79 BTC` と書く。
差の札は `0.8 − 0.79 = 0.01 BTC` の形 (引く印は U+2212) で、単位は最後にだけ書く。

### 断る記法

読む時に行と列と理由を名指す誤りの文を、日本語の頁では日本語で、英語の頁では英語で返し、図を作らない。
`dragon check` も同じ行を誤りで返す。
英語の文には、記法に書いた日本語の名前を引かない。

| 記法 | 断る行と列 | 誤りの文 |
|---|---|---|
| 前の段か同じ段で使った物をもう一度 `use` する | その `use` の行と、2 度目の物の名札の列 | 物の名札と、先にその物を使った `use` の行の番号を挙げる。同じ行の中の 2 度目も同じ |
| 宣言していない物を `use`、`input`、`point`、`pick` が指す | その行と、名札の列 | 物の名札を挙げる。同じ名札の 2 度目の `use` の文とは違う文にする |

## `pairs` の記法

### 頭の行

| 書き方 | 意味 |
|---|---|
| `pairs <題>` | 既定の見え方。2 つの列を、両端に丸の印の付いた矢印の無い線で結ぶ (案D) |
| `pairs <題> [look: middle]` | 対の中身を真ん中の列の札に置く (案E) |

### 段より前の行

| 順 | 行 | 意味 |
|---|---|---|
| 1 | `side <名札> as <名前>` | 列。ちょうど 2 つ書き、1 つ目が左、2 つ目が右 |
| 2 | `part <名札> as <名前> in <列> [note: <説明>]` | 部品。列ごとに書いた順に上から並ぶ |

### 段の行

| 行 | 段で起きること |
|---|---|
| `pair <左の部品> = <右の部品>: <文>` | 2 つの部品が濃くなり、対の線と中身の札が現れる |
| `example <部品>: <前> -> <後>` | 部品の横に例の札の組が現れ、前の札に取り消し線が引かれ、後の札が現れる |
| `differ <名前> [left: <文>, right: <文>, of: <左の部品>]` | 違う所の帯が対の行の下に現れ、関わる対の線が薄く光る |

### 断る記法

| 記法 | 断る行と列 | 誤りの文 |
|---|---|---|
| `side` の行が 1 つ以下 | 頭の行 (1 行目) | `side` の語を挙げる |
| `side` の行が 3 つ以上 | 3 つ目の `side` の行 | `side` の語を挙げる |
| 宣言していない部品を `pair`、`example`、`differ` の `of` が指す | その行と、名札の列 | 部品の名札を挙げる |

## 原本の JSON

`kind` は `stock` か `pairs` で、束ねた原本の形 (`src/schemas/diagram.schema.json`) の種類の列挙に足す。
段は今の図と同じく `steps` の配列の `events` に持つ。
部品の対応の図の 2 つの列は、`id` を持つ物の配列として持つ (置く欄の名前は実装が決める)。
形の検査 (`validateDiagram`) は、段の中で宣言していない物を指す原本を、`/steps/` で始まる場所を指して断り、列を 3 つ持つ原本を断る。

## 描いた結果の並べた所 (`layout`)

`renderDiagram` が返す `layout` に次の欄を持つ。
四角は今の図と同じく `x`、`y`、`w`、`h` を持つ。
段の番号は 0 から数える。

### 物の集まりの図

| 欄 | 中身 |
|---|---|
| `kind` | `stock` |
| `look` | `gate` (既定)、`zones`、`chain` |
| `width` | 描いた図の幅。枠の幅に 390 を渡した時は 390 以下 |
| `container` | 入れ物の四角。既定の見え方では左の縁の口 (`mouth`、四角) を持つ。入れ物を宣言しない図と区画の見え方は持たない |
| `tray` | 受け皿の四角。既定の見え方で入れ物を持つ図だけが持つ。入れ物に重ならず、門の下に在る |
| `zones` | 区画の見え方の、未使用の区画 (`unused`) と使用済みの区画 (`used`) の四角。未使用を上に置く |
| `table` | 表の四角と、行の四角 (`rows`、`id` を持つ) |
| `queue` | 順番の帯の四角 |
| `events` | 出来事ごとの四角と `id` と形 (`form`)。形は `gate` (口に立つ門)、`frame` (入れ物の無い図の枠)、`bridge` (区画の境に架かる橋)、`dot` (連なりの点)。`[from: earlier]` の出来事は左の切れ端 (`stub`、四角) を持つ |
| `rules` | 規則ごとの四角と `id` と番号 (`no`)。書いた順 |
| `items` | 段ごとの物の居場所。`id`、`step`、居場所 (`place`)、四角を持つ。居場所は `container`、`tray`、`unused`、`used`、`frame`、`loose` (入れ物の外)。その段で動いた物は動き始める所 (`from`、四角) を持ち、使った物は前の段の居場所、作った物は作った出来事の上 |
| `lines` | 連なりの形の段ごとの物の線。`item`、`step`、作った出来事 (`from`)、使った出来事 (`to`、使われていない線は持たない)、点の並び (`points`) |
| `tags` | 札の四角。種類 (`kind` は `sum`、`diff`、`refusal`)、`step`、出来事 (`event`、差の札と断りの札) を持つ |

物は作られた段から全ての段で `items` に居場所を持ち、使われた後も受け皿か使用済みの区画に居場所を持つ (連なりの形では入れ物の中の物だけが持てばよい)。
使われない物はどの段でも同じ四角に在り、作った物は使った物が空けた四角に入る。

### 部品の対応の図

| 欄 | 中身 |
|---|---|
| `kind` | `pairs` |
| `look` | `lines` (既定)、`middle` |
| `width` | 描いた図の幅。枠の幅に 390 を渡した時は 390 以下 |
| `sides` | 列ごとの四角と `id` と見出しの四角 (`head`)。書いた順。枠の幅に 390 を渡した時は 1 つ目を上、2 つ目を下に重ねる |
| `parts` | 部品ごとの四角と `id` と列 (`side`)。対になる 2 つの部品は同じ高さに揃う |
| `pairs` | 対ごとの `left`、`right`、結ぶ段 (`step`)、線の点の並び (`points`、最初が左の部品、最後が右の部品)、中身の札の四角 (`label`)。既定の見え方の線は横で、札は線の中ほどに在る。枠の幅に 390 を渡した時の線は縦 |
| `middle` | 真ん中の列の四角。`[look: middle]` の時だけ持ち、対の中身の札はこの中で対の部品と同じ高さに在る |
| `examples` | 例の札の組ごとの部品 (`part`)、`step`、前の札 (`before`) と後の札 (`after`) の四角。部品の横に置く |
| `differs` | 違う所ごとの帯の四角と、名前 (`name`)、`step`、関わる対の左の部品 (`of`)、関わる対の線へ引く線の点の並び (`link`、最後の点が対の線の上)。帯は対の行の下で、左右の列に跨る |

## 描いた SVG の印

段ごとに変わる部品は、持ち主ごとのカードの図 (#3846) と同じく、段ごとの組 (`data-dg-only` に段の番号) に描く。
検査は、ほかの段の組の中の要素を、その段では見えない物と数える。
1 つの段に見える同じ印の要素は、部品ごとに 1 つにする。
薄い姿は、部品の要素か上の要素の `opacity` の属性、style、keyframes のどれかで 0.9 より薄くする (class だけの CSS では検査が読めない)。
点線は `stroke-dasharray` を、属性、style、SVG の `<style>` の class の規則のどれかで書く。
赤は色の変数 `c-rose` で塗る。
SVG の根は `data-diagram="stock"` か `data-diagram="pairs"` を持つ (持ち主ごとのカードの図の `data-diagram="cards"` と同じ)。

### 物の集まりの図

| 印 | 部品 |
|---|---|
| `data-stock-container` | 入れ物の枠 |
| `data-stock-mouth` | 入れ物の口 |
| `data-stock-tray` | 受け皿 |
| `data-stock-zone` | 区画。値は `unused` か `used` |
| `data-stock-event` | 出来事。値は名札で、`data-form` に `layout.events` の形を持つ |
| `data-stock-item` | 物のカード。値は名札。名前と金額と使える条件の字を持つ。`data-state` は `kept` (前から在る)、`made` (その段で作った)、`used` (使われた)。`pick` の段では `data-pick` に `on` か `off` を持つ。作った段は動く (`animation-name` を持つ) |
| `data-stock-strike` | 取り消し線。使われた物のカード、表の前の値の中に置く |
| `data-stock-rule` | 規則の行。値は名札で、番号と名前の字を持つ |
| `data-stock-mark` | 規則の印。`data-rule` に規則の名札、`data-mark` に `pass` (字は✓)、`fail` (字は✕と外れた値)、`skip` (字は「—」)。確かめる段だけに描く |
| `data-stock-refusal` | 断りの札。値は出来事の名札で、理由の字を持つ |
| `data-stock-ref` | 出来事から物への参照の線。値は出来事の名札で、`data-item` に物の名札。断った段で受け皿の物を指す線は `data-state="refused"` で赤 |
| `data-stock-sum` | 合計の札。名前と合計の字を持つ。物のカードと入れ物の枠の外に置く |
| `data-stock-diff` | 差の札。値は出来事の名札で、名前と式の字を持つ |
| `data-stock-table` | 表。名前と鍵の列と値の列の名前の字を持つ |
| `data-stock-row` | 表の行。値は名札で、行の名前と今の値の字を持つ |
| `data-stock-old` | 表の行の前の値。`set` の段だけに描き、取り消し線を持つ |
| `data-stock-by` | `set` の `by` の線。値は出来事の名札で、`data-row` に行の名札 |
| `data-stock-line` | 連なりの形の物の線。値は物の名札で、物の名前と金額の字を持つ。`data-state` は `open` (点線でない) か `used` (点線)。`pick` の段では `data-pick` を持つ |
| `data-stock-link` | `pick unused` の段の、開いた端の線と入れ物の中の同じ物を結ぶ点線。値は物の名札 |
| `data-stock-earlier` | `[from: earlier]` の出来事の切れ端。値は出来事の名札 |

### 部品の対応の図

| 印 | 部品 |
|---|---|
| `data-pairs-side` | 列の見出し。値は名札で、列の名前の字を持つ |
| `data-pairs-part` | 部品の札。値は名札。`data-state` は `waiting` (まだ対になっていない、薄い) か `paired` (濃い) |
| `data-pairs-line` | 対の線。値は左の部品の名札。両端の丸の印を `circle` で 2 つ持ち、`marker-start` と `marker-end` を持たない。`data-state` は `joined` か、違う所の段で関わる線の `lit` |
| `data-pairs-label` | 対の中身の札。値は左の部品の名札で、中身の文の字だけを持つ |
| `data-pairs-example` | 例の札の組。値は部品の名札で、「例」(英語の頁は `Example`) の見出しを持つ |
| `data-pairs-before` | 例の前の札。前の字だけを持ち、取り消し線 (`data-pairs-strike`) を持って薄い |
| `data-pairs-after` | 例の後の札。後の字だけを持つ |
| `data-pairs-differ` | 違う所の帯。値は違う所の名前で、左の文と「≠」と右の文の字を持つ |

## 検査の名前と確かめる記法

| 検査 | 使う記法 |
|---|---|
| `schema-accepts-stock-and-pairs` | 図 0 から 5 と 2 つの別の見え方 |
| `stock-roundtrip-keeps-notation-and-json` | 図 0 から 4 と区画の見え方。全ての行の語を使う |
| `stock-refuses-second-use-and-unknown-item` | 図 1、2、4 に間違った行を足した記法 |
| `stock-default-draws-container-gate-and-tray` | 図 2 |
| `stock-zones-look-draws-two-areas` | 図 2 の `[look: zones]` |
| `stock-keeps-unchanged-items-in-place` | 図 2 と、その `[look: zones]` |
| `stock-checks-rules-and-refuses` | 図 4 |
| `stock-sums-and-diffs-amounts` | 図 0、図 1、図 2 と、図 2 に `pick unused [sum: ...]` の段を足した記法 |
| `stock-table-rewrites-in-place` | 図 0 |
| `stock-chain-shape-leaves-open-ends` | 図 3 |
| `stock-fits-phone-width` | 図 0、2、3、4 を幅 390 で描く |
| `stock-and-pairs-examples-pass-layout` | `packages/dragon/examples` の、頭の語が `stock` か `pairs` の見本と、同じ名前の `.en.dragon` |
| `stock-and-pairs-documented-for-skill` | `plugins/dragon/skills/dragon/references/kinds/stock.md` と `pairs.md`、早見表、`SKILL.md`、`musubi.json` |
| `player-global-draws-stock-and-pairs` | 図 2 と図 5 を、組み立てた `dist/player.global.js` で置く |
| `light-entry-draws-stock-and-pairs` | 図 2 と図 5 を、軽い入口で `loadFor` の後に描く |
| `pairs-roundtrip-and-refusals` | 図 5、その `[look: middle]`、SQL と NoSQL の用語の 3 段の図と、それらに間違った行を足した記法 |
| `pairs-default-draws-joined-columns` | 図 5 |
| `pairs-middle-look-draws-center-column` | 図 5 の `[look: middle]` |
| `pairs-steps-join-examples-and-differences` | 図 5 |
| `pairs-fits-phone-width` | 図 5 を幅 390 で描く |

## 決めていない事

- `[look: zones]` と `[shape: chain]` を同じ頭の行に書いた時の扱い (検査は確かめない)
- 入れ物を宣言した図で `in` を書かない物の置き方 (検査は確かめない)
- `pair` に同じ列の 2 つの部品を書いた時と、左右を逆に書いた時の扱い (検査は確かめない)
