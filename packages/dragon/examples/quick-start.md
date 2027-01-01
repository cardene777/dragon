# dragon記法の書き方

dragon の図は、人も AI も dragon記法で書き、ツールは JSON で持ちます。
行の種類は行の先頭の英単語で決まり、ステップの `step` の行の下に、そのステップで起きることを起きる順に並べます。
書き方の全部を使った例は、同じフォルダの `oauth.dragon` (シーケンス図) と `ccip.dragon` (構成図) と `order.dragon` (状態遷移図) と `rebase.dragon` (Gitのブランチ図) にあります。

記法で使う単語は英語だけで、箱の名前やステップの本文は日本語で書けます。
英語の書き方は同じフォルダの `quick-start.en.md` にあります。

## 最小の図

```dragon
sequence

ブラウザ -> アプリ: GET /login
```

最初の行の図の種類を表す単語と、箱どうしを `->` で結ぶ行だけで図になります。
シーケンス図と構成図と状態遷移図は、1行目のタイトルと、箱の宣言と、ステップを省けます。
`box` の行を書かない図は、線に出た名前を出た順に箱にします。
1文字だけ違う名前の箱が出ると、書き間違いかもしれないと、図を描いたまま知らせます。
`step` の行を書かない図は、線1本を1ステップにして書いた順に光らせます。
`say` を書かないステップは線の名前をステップの本文にし、名前のない線は箱の名前を「→」で結んだ文字を本文にします。
ステップを書いた図のステップの外の線と、`box` を1つでも書いた図の宣言のない名前は、エラーになります。

箱に見せる名前や説明や色を付け、ステップにタイトルと本文を付ける時は、宣言とステップを書きます。

```dragon
sequence ログインを頼む

box ブラウザ as 利用者のブラウザ [note: 利用者が操作する, color: slate]
box アプリ [note: ログインを頼む側, color: blue]

step ログインを押す
  say 利用者がアプリのログインを押す。
  ブラウザ -> アプリ: GET /login
```

## 決まり

どの行も、次の4つのルールに従います。

1. 行の種類は、行の先頭の英単語で決まります。矢印の行だけは、箱のIDから始まります
2. 項目と値はコロンで区切り、設定は `[ ]` の中に `,` で並べます
3. 空白を含む名前と文は、行末か `[` の前に書きます。`,` か `]` を含む値と、`[` を含む名前だけを `"` で囲みます
4. 入れ子にできるのは、`group … end` と場面の `scene … end` だけです。ステップは次の `step` まで続き、字下げは読みやすくするためのものです。`say` の続きの行だけは、`say` より深く字下げします

## 行の形

最初の `step` の行より前に、図の種類とタイトル、グループ、箱、値の一覧を宣言します。

| 行 | 書き方 | 例 |
|---|---|---|
| 図の種類とタイトル | `sequence <タイトル>`、`architecture <タイトル>`、`state <タイトル>`、`git <タイトル>`、`time <タイトル>`、`tree <タイトル>`、`pipe <タイトル>`、`flow <タイトル>`、`cycle <タイトル>` (時計の文字盤に置く見た目は `[shape: clock]`、左から右への帯に並べる見た目は `[shape: band]`)、`mind <タイトル>`、`er <タイトル>`、`matrix <タイトル>` (点数で点を打つ見た目は `[shape: scatter]`)、`venn <タイトル>`、`sankey <タイトル>` (ステップごとに帯を積む見た目は `[shape: rows]`、全量の四角を面積で割る見た目は `[shape: treemap]`)、`chart <タイトル> [shape: donut]` (か `[shape: bar]` か `[shape: funnel]` か `[shape: dots]` か `[shape: line]`) のどれか。見せ方は行の終わりに `[view: fixed]` か `[view: follow]` を足して選びます | `architecture CCIP でトークンを送る [view: follow]` |
| グループ | `group <ID> as <名前> [note: <説明>]` の行で開き、`end` の行で閉じます。間に書いた `box` の行の箱がグループの中に置かれます | `group 送信元 as 送信元チェーン [note: 例 Ethereum, color: blue]` |
| 箱 | `box <ID> as <名前> [note: <下の小さな文字>]`。`as <名前>` を省くとIDが名前になります | `box OnRamp [note: 確かめて送り出す]` |
| 判断 | `choice <ID> as <問い>`。問いを中に書いたひし形になり、出る線の名前が答えになります。フロー図だけで書けます | `choice ok as 書けている？` |
| 値の一覧 | `strip <タイトル>: <項目>, <項目>`。タイムラインでは項目の名前の後ろに `[meter: <割合>]` を付けると物差しになります | `strip メッセージ: ID, 宛先, 状態` |
| 量の目盛り | `gauge <ID> as <名前> [on: <箱>, limit: <上限>, unit: <単位>, over: <文字>]`。上限のある量を横の棒で見せます。フロー図と担当表だけで書けます ([量の目盛り](#量の目盛り)) | `gauge budget as 1日の予算 [on: vi, limit: 100, unit: USDC]` |
| ブランチ | `branch <ブランチ> [note: <説明>]`。Gitのブランチ図だけで書け、宣言した順に上から帯が並びます | `branch feature [note: 作業のブランチ]` |
| 目盛り | `scale <単位> <長さ> <数> [from: <最初の番号>]`。長さは数と単位 (`ms`、`s`、`min`、`h`、`d`) の組で書き、その数の目盛りが軸に等間隔で並びます。タイムラインだけで書けます | `scale slot 12s 64` |
| 区切り | `period <名前> <目盛りの数> [from: <最初の番号>]`。境ごとに名前と番号を置きます | `period epoch 32` |
| 印の列 | `row <ID> [color: <色>, empty: <目盛り>]`。目盛りごとに印が並び、`empty` に書いた目盛りは空きの印になります | `row ブロック [color: blue, empty: 5]` |
| 作業の棒 | `task <ID> as <名前> <範囲> [color: <色>]`。作業ごとに行を持ち、範囲の目盛りの上に続いた太い棒を引きます。棒の中に `1〜3日` のように始まりと終わりの目盛りの名前で期間が出て (1つの目盛りは `14日`)、針が通った分を濃く塗ります。作業を持つ図は `row` を書かなくてよいです | `task build as 実装 3-8 [color: violet]` |
| 節目 | `point <ID> at <目盛り>`。軸の下に旗の丸とIDを置きます | `point C0 at 0` |
| 拡大の帯 | `zoom <範囲>`。その目盛りごとに上の帯へ列を作り、宣言した箱を列ごとに同じ並びで置きます | `zoom 0-1` |

ステップの中には、次の行を起きる順に字下げして並べます。

| 行 | 書き方 | 例 |
|---|---|---|
| ステップのタイトル | `step <タイトル>`。ステップは次の `step` かファイルの終わりまで続きます | `step トークンを預ける` |
| ステップの本文 | `say <本文>`。2行以上に分ける時は、`say` だけの行の下にさらに深く字下げして続けます | `say OnRamp が Token Pool を呼ぶ。` |
| ステップで実行するコマンド | `code <コマンド>`。1つのステップに1行まで | `code lockOrBurn()` |
| ステップの出典 | `source <名前> [url: <URL>]`。1つのステップに何行でも書け、読み上げのステップの一覧に名前の link で出ます | `source CCIP の仕組み [url: /diagrams/ccip]` |
| 線 | `<ID> -> <ID>: <線の名前>`。名前は省けます | `OnRamp -> 送信元Pool: lockOrBurn() [carry: coin]` |
| 箱の中の処理 | `act <ID>: <処理の名前>` | `act OnRamp: 中身を確かめる` |
| 箱の下の文字の書き換え | `note <ID>: <文字>` | `note 送信元Pool: −100 USDC` |
| 値の一覧の値 | `set <項目>: <値>` か `set <項目> [tag: <ラベル>]` | `set 状態: SUCCESS` |
| 量の目盛りの値 | `set <目盛り>: <総量>`。値はそのステップの総量で、書かないステップは前のステップの値を保ちます | `set budget: 40` |
| commit | `commit <ID> on <ブランチ> [hash: <hash>, note: <一言>]`。`copy <元>` で当て直しの commit、`merge <ブランチ>` で merge commit になります。Gitのブランチ図だけで書けます | `commit M on main merge fix [hash: 7d3a5e2]` |
| ブランチを切ります | `<ブランチ> from <commit>`。HEAD がそのブランチへ移ります | `feature from A` |
| ラベルを動かします | `<ブランチか HEAD> -> <commit>`。Gitのブランチ図では commit を作らずにラベルだけを動かします | `HEAD -> M` |
| ブランチを消します | `delete <ブランチ>`。消したステップから後はそのブランチのラベルが図から消えます。HEAD が指しているブランチは消せません。Gitのブランチ図だけで書けます | `delete feature` |
| 針を進めます | `now -> <目盛り>`。針が決まった速さでその目盛りまで進み、過ぎた目盛りの印がその時に出ます。タイムラインだけで書けます | `now -> 31` |
| 印の色 | `mark <列> <範囲> [color: <色>]`。その列の範囲の印の色を変えます | `mark ブロック 0-31 [color: green]` |
| 範囲 | `span <範囲>: <文字>`。軸の下に範囲の括弧を出し、`[shape: box]` を付けると印の列を囲む枠になります | `span 0-31: 1 epoch = 6.4 分` |
| 拡大の帯の線 | `<ID> -> <ID> [at: <目盛り>, into: <目盛り>]`。`at` の列の箱から出て、`into` の列の箱が受けます | `提案者 -> ブロック [at: 0]` |
| 葉 | `leaf <ID> [hash: <値>]`。書いた順に左から並び、値を書くと箱に値を、葉の下のラベルにIDを出します。ツリー図だけで書けます | `leaf 取引1 [hash: 3fa0]` |
| 親 | `node <ID> of <子>, <子> [hash: <値>]`。子の真ん中の上に置かれ、どの親にも組まれなかった箱が根になります。ツリー図だけで書けます | `node 根 of 1と2, 3と4 [hash: e71c]` |
| 考え | `idea <ID> as <名前> of <親> [color: <色>]`。ステップの中に書き、`of` のない考えが真ん中のタイトルになります。タイトルに繋げると枝、枝に繋げると葉で、3階層まで書けます。マインドマップだけで書けます | `idea input as 入力 of app` |
| 軸 | `axis <名前> [from: <小さい側>, to: <大きい側>]`。最初の `step` より前に横の軸、縦の軸の順にちょうど2行書きます。4象限マトリクスだけで書けます | `axis 手間 [from: 小さい, to: 大きい]` |
| 置く課題 | `item <ID> as <名前>`。最初の `step` より前に書き、マスの左の置く前の一覧に書いた順に並びます。4象限マトリクスだけで書けます | `item login as ログインを速く` |
| マスへ置きます | `line <マス>: <課題>, <課題>`。ステップの中に書き、課題のカードを一覧からマスへ滑らせます。4象限マトリクスだけで書けます | `line now: login` |

`fixed` は全体を止めて中だけ動かし、`follow` は今動いている所へ寄って動かし、隅の全体図で今どこかを示します。
見せ方を書かない時は、全体を枠に収めた文字が 10.5px 以上なら `fixed`、下回るなら `follow` になります。

読み上げるステップの本文は `say` で書きます。比較表 (`table`) のような静止した図では `say` と `step` を省けます。使える行は図の種類ごとの説明に載せています。
読み上げソフトは、ステップのタイトルと本文と出典をステップの順に読みます。

同じグループの箱が離れて並ぶ時は、同じ `group <ID>` をもう一度開いて続きの箱を書きます。
2度目はIDだけを書き、名前と設定は最初の1度だけ書きます。

状態遷移図 (`state <タイトル>`) では、箱が状態になり、線は状態から状態への移り変わりになります。
線の送る側に `start` を書くと始まりの印から出る線に、受ける側に `finish` を書くと終わりの印へ入る線になります。
最初の `step` の行より前に書いた線は、移れるが今回は通らない道として点線で引きます。

```dragon
state 注文が届くまでの状態

box 支払い待ち [note: 入金を待つ, color: amber, icon: clock]
box 発送済み [note: 業者が運ぶ, color: violet, icon: truck]
box 配達完了 [note: 受け取られた, color: blue, icon: check]
box キャンセル [note: 払った分は返す, color: rose, icon: x]

支払い待ち -> キャンセル: 取り消す
キャンセル -> finish

step 注文する
  say 注文を確定すると、支払い待ちから始まる。
  start -> 支払い待ち: 注文を確定 [tag: #1042]

step 発送する
  say 入金を確かめて品物を送り、発送済みに移る。
  支払い待ち -> 発送済み: 発送 [tag: #1042]

step 届く
  say 品物が届いて配達完了に移り、注文を閉じる。
  発送済み -> 配達完了: 受け取り [tag: #1042]
  配達完了 -> finish: 注文を閉じる [tag: #1042]
```

Gitのブランチ図 (`git <タイトル>`) では、`branch` の行で宣言したブランチごとに帯が並び、ステップの中で commit を積みます。箱はなくてもよいです。
`copy <元>` を付けた commit は元の commit を写した当て直しの commit になり、ブランチのラベルを動かしません。`merge <ブランチ>` を付けた commit は、取り込む先とそのブランチの先端の2つを親に持ちます。
ラベルを動かす線は commit を作らず、`HEAD` を動かすとブランチから離れます。どのラベルからもたどれなくなった commit は点線の丸に変わります。

```dragon
git fix は merge commit で、feature は当て直して取り込む

branch main [note: 取り込む先]
branch feature [note: 作業の枝]
branch fix [note: 直しの枝]

step 枝を切る
  say main の A から fix と feature を切り、それぞれに commit を積む。
  commit A on main [hash: 3fa0c19, note: 最初の形]
  fix from A
  commit F on fix [hash: 9b2e4d1, note: 誤字を直す]
  feature from A
  commit C on feature [hash: c41d0e5, note: 検索を足す]

step merge commit で取り込む
  say fix を merge commit M で main へ取り込む。M は A と F の 2 つを親に持つ。
  commit M on main merge fix [hash: 7d3a5e2, note: fix を取り込む]

step 当て直す
  say HEAD を M へ動かして枝から離し、C を M の先へ写して C' を作る。
  HEAD -> M
  commit C' on main copy C [hash: a90c6b4, note: 検索を足す]

step 早送りする
  say feature を C' へ動かし、main も C' まで進める。元の C はどの枝からも辿れなくなる。
  feature -> C'
  main -> C'
```

タイムライン (`time <タイトル>`) では、`scale` で宣言した目盛りが軸に等間隔で並び、ステップの中の `now` で針を進めます。
針は目盛り1つを決まった速さで進むので、秒数は書きません。`zoom` で選んだ目盛りは上の帯に列として並び、線は `[at: <目盛り>]` で列を選びます。
値の一覧の項目に `[meter: <割合>]` を付けると、`set` で書いた割合まで針と一緒に満ちる物差しになります。

```dragon
time ブロックが確定して戻せなくなるまで

scale slot 12s 64
period epoch 32
row ブロック [color: blue, empty: 5]
point C0 at 0
point C1 at 32
zoom 0-1

box 提案者 [color: blue, icon: user]
box ブロック [color: blue, icon: box]

strip 確定の進み: 経過, 今の epoch の票 [meter: 2/3]

step ブロックを出す
  say slot ごとに提案者が 1 人選ばれ、ブロックを 1 つ出す。上の帯は最初の 2 slot を拡大した所。
  提案者 -> ブロック [at: 0]
  提案者 -> ブロック [at: 1]
  now -> 1
  set 経過: 24 秒

step 1 epoch 分の票を集める
  say 32 slot で 1 epoch。針が過ぎた slot にブロックの印が出て、提案者が応答しなかった slot は空きの印になる。
  note C0: 提案済み [color: blue]
  span 0-31: 1 epoch = 6.4 分 [color: slate]
  now -> 31
  set 経過: 6 分 24 秒
  set 今の epoch の票: 97%

step 次の epoch へ進む
  say C0 への票が全体の 2/3 を超えたので、C0 は正当化される。次の epoch では C1 へ票が集まる。
  note C0: 正当化 [color: violet]
  note C1: 提案済み [color: blue]
  now -> 63
  set 経過: 12 分 48 秒
  set 今の epoch の票: 97%

step C0 が確定する
  say C1 も正当化されると、続けて正当化された 2 つのうち前の C0 が確定する。確定したブロックは戻せない。
  C0 -> C1: 2/3 を超えた [carry: none]
  note C1: 正当化 [color: violet]
  note C0: 確定 [color: green]
  mark ブロック 0-31 [color: green]
  span 0-31: 確定して戻せない [shape: box, color: rose]
```

ツリー図 (`tree <タイトル>`) では、ステップの中の `leaf` で葉を、`node` で親を書き、書いたステップで箱が現れます。
葉は書いた順に左から並び、親は子の真ん中の上に置かれ、どの親にも組まれなかった箱が根になります。
親子の箱どうしの線の運ぶ物は木の線の上を走り、通った木の線はその色で残ります。

```dragon
tree 取引が含まれることを確かめる

step 取引ごとに値を出す
  say 4件の取引それぞれから値を出す。この値が木の葉になる。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  leaf 取引3 [hash: c41d]
  leaf 取引4 [hash: e5f8]

step 2つずつ組む
  say 隣どうしの値を2つずつつないで、もう1度値を出す。親が2つできる。
  node 1と2 of 取引1, 取引2 [hash: 7a21]
  node 3と4 of 取引3, 取引4 [hash: b9e4]

step 根ができる
  say 残った2つを組むと、全ての取引の値をまとめた根が1つできる。
  node 根 of 1と2, 3と4 [hash: e71c]

step 取引3から根まで上る
  say 隣の値を受け取りながら親へ上る。取引1と取引2を読まなくても、根の値が出る。
  取引3 -> 3と4 [tag: c41d]
  取引4 -> 3と4 [tag: e5f8]
  3と4 -> 根 [tag: b9e4]
  1と2 -> 根 [tag: 7a21]
```

シミュレーション図 (`try <タイトル>`) では、最初のステップより前に部品の行を上から並べ、読み手が値を打ち込んでボタンを押せる図にします。
`route` はネットワーク、`queue` は待ち行列、`chain` はブロックの列、`ask` は入力欄、`press` はボタンで、カードは `item <ID> [<項目>: <値>]` で書きます。
ステップの中の `line` で並びを書き、`ask` と `press` と `item` で書き手の例のステップを書きます。再生の部品は最初のステップで止まり、読み手が押すたびにステップを1つ足します。

```dragon
try ブロックに入るまで

route 網: あなた - node-1 - 作る人 [from: あなた, to: 作る人]
queue メモリプール [order: 手数料]
chain 鎖 [edit: 量]
ask 送り手, 量, 手数料 [into: メモリプール, via: 網]
press 作る [from: メモリプール, into: 鎖, take: 2]

item 他1 [量: 3, 手数料: 7]
item 他2 [量: 5, 手数料: 5]

step 並んで待つ
  say メモリプールに手数料の高い順に並ぶ。
  line メモリプール: 他1, 他2

step ブロックを作る
  say 手数料の高い順に2件がブロック1に入る。
  press 作る
```

お金の流れ図 (`pipe <タイトル>`) では、最初のステップより前に `hold <持ち主>: <量> <トークン>, ...` で残高を、`hold <持つ Contract>: <名前> <値>` で残高でない値を宣言します。
`<呼ぶ者> -> <呼ばれる者>: <文字>` の行は呼び出しで、`[value: <量> ETH]` で ETH を添え、`[call: delegate]` か `[call: static]` で呼び出しの種類を決め、`[fold]` で内側のステップを1つの箱に畳みます。
ステップの中の `move <トークンの Contract>: <量> <送り手> -> <受け手>` は残高を移し、`write <者>: <名前> <値>` は値を書き換え、`check <者>: <左> <比べ方> <右>` は確かめ (数でない確認は `[fail]` を書いた時だけ落ちる)、`emit <者>: <名前>(<引数>, ...)` はイベントを出し、`calc <者>: <入る値> -> <出る値>` は換算します。
`return <戻る者>: <値>` はいちばん内側で開いている呼び出しを閉じ、`revert <者>: <理由>` はその呼び出しを落とします。変更は一番外の呼び出しが戻るまで暫定のままです。
お金の流れ図はステップの本文を図の下に出さないので、ステップの要点は `gist <要点>` で1つのステップに1行まで書きます。要点はステップの矢印の後ろのラベルに出ます。

```dragon
pipe 1 ETHをUSDCに替える

box alice as Alice
box ex as Exchange
box old as OldPool
box pool as Pool
box usdc as USDC

hold alice: 1 ETH, 0 USDC
hold ex: 0 ETH
hold pool: 5000 USDC
hold ex: "swaps[alice]" 0

step AliceがExchangeに1 ETHを添えて頼む
  say 呼び出しに添えたETHは、呼んだ所で相手の槽へ移る。
  alice -> ex: swap [value: 1 ETH]

step 古いPoolは閉じている
  say 確かめた所で落ち、そこまでの変更が元へ戻る。
  ex -> old: swap
  check old: open == true [fail]
  revert old: 閉じている

step Poolの価格を読む
  say 書き込めない呼び出しで価格だけを読む。
  ex -> pool: price [call: static]
  return pool: 3200

step Poolに交換を任せる
  say 内側のステップは1つの箱にまとまり、押すと開く。
  ex -> pool: swap [fold]

step 払う量を計算する
  say 1 ETHが今の価格でいくらのUSDCになるかを計算する。
  calc pool: 1 ETH -> 3200 USDC

step USDCがAliceへ移る
  say USDCがPoolの残高を減らしてAliceに足す。
  pool -> usdc: transfer
  move usdc: 3200 pool -> alice
  emit usdc: Transfer(pool, alice, 3200)
  return usdc: true

step Poolが払った量を返す
  say 内側の呼び出しが戻っても、変更は暫定のまま。
  return pool: 3200 USDC

step 交換が終わる
  say Exchangeが記録を書いて戻り、ここで全ての変更が確定する。
  gist 一番外の呼び出しが戻った時に、全ての変更が確定する
  write ex: "swaps[alice]" 1
  emit ex: Swapped(alice, 3200)
  return ex: 3200 USDC
```

グラフ (`chart <タイトル> [shape: donut]` か `chart <タイトル> [shape: bar]`) は、項目どうしの大きさをステップごとに比べます。ドーナツは項目ごとの割合を弧の角度で、横棒は項目ごとの量を棒の長さで描きます。
最初のステップより前に `item <ID> as <名前> [color: <色>]` で比べる項目を1つ以上、8個まで宣言します。
ステップの中の `set <ID>: <値>` は項目の値で、0以上の数を単位を付けずに書きます。`set` を書かない項目は前のステップの値を保ち、弧と棒は前のステップの値から新しい値へ動きます。

```dragon
chart スマホのOSの割合 [shape: donut]

item ios as iOS [color: blue]
item android as Android [color: green]
item other as その他 [color: slate]

step 2018年
  say iOSが7割を占める。
  set ios: 70
  set android: 29
  set other: 1

step 2024年
  say Androidが4割近くまで伸びる。
  set ios: 60
  set android: 39
```

`chart <タイトル> [shape: funnel]` は段階ごとに数が減る様子をファネル図で描きます。段階を上から `item` で宣言し、段階ごとの数を `set` で書きます。
段階の棒は値を書いたステップで現れ、前の段階との差は薄い棒で残して去った数を書き、最後のステップで最初の段階から最後の段階まで残った割合を出します。
前の段階より大きい値は記法を読む時にエラーになります。

```dragon
chart 店で買うまでの人数 [shape: funnel]

item visit as 店を訪れた [color: blue]
item view as 商品を見た [color: violet]
item buy as 買った [color: green]

step 訪れる
  say 店のサイトを10,000人が訪れた。
  set visit: 10000

step 商品を見る
  say 商品の頁まで進んだのは4,200人だった。
  set view: 4200

step 買う
  say 買ったのは380人だった。
  set buy: 380
```

`chart <タイトル> [shape: dots]` は件数を点の数で数えて見せます。
最初のステップの前から全体の箱に空の点を並べ、項目に件数を書いたステップで、その件数の分の点が箱から項目の群れへ寄ります。
1点が何件かは、点が100個ほどになる数 (1か2か5に10の累乗を掛けた数) を図が選び、箱の上に全体の件数と並べて出します。
最初の行を `chart <タイトル> [shape: dots, unit: <数>]` と書くと1点の件数を決められ、1つのステップで点が200個を超える値は記法を読む時にエラーになります。
ドーナツと横棒と点で数える見た目は、ステップの中の `set none: <数>` でどの項目にも入らない数を書けます。
点で数える見た目ではその点が灰色のまま箱に残り、ドーナツと横棒では項目の後ろに灰色の弧か棒で描きます。ファネル図と折れ線は `set none` を受け付けません。

```dragon
chart 1,000人に聞いた端末 [shape: dots]

item i as iPhone
item a as Android
item w as Windows
item m as Mac

step iPhone
  say いちばんよく使う端末がiPhoneの人は412人で、点41個になる。
  set i: 412

step Android
  say Androidの人は287人で、iPhoneの次に多い。
  set a: 287

step Windows
  say Windowsのパソコンの人は158人だった。
  set w: 158

step Mac
  say Macの人は93人で、点9個になる。
  set m: 93

step どれも使わない
  say どれも使わない50人は、点が灰色のまま全体の箱に残る。
  set none: 50
```

`chart <タイトル> [shape: line]` は時間につれて量がどう変わったかを折れ線で描きます。
`item` の行が1本の線になり、`step` の行が時間の軸の点の1つになって、ステップのタイトルが横の軸の名前になります。
ステップを送ると線が前のステップの点から新しいステップの点へ伸び、そのステップの値が点の右に出ます。`set` を書かないステップは前のステップの値を保ちます。
ステップが1つだけの図と、どのステップにも値を書かない項目と、`set none` は記法を読む時にエラーになります。

```dragon
chart ベーカリーの1週間の売り上げ (円) [shape: line]

item shop as 店頭 [color: amber]
item online as 通販 [color: blue]

step 月
  say 週の初めは、店頭が42,000円、通販が12,000円だった。
  set shop: 42000
  set online: 12000

step 火
  say 雨の火曜は、店頭が38,000円に減り、通販が15,000円に増えた。
  set shop: 38000
  set online: 15000

step 水
  say 水曜は、店頭が45,000円に戻った。
  set shop: 45000
```

担当表 (`lineup <タイトル>`) は既定でボードの見た目になり、箱を書いた順に左から淡い色の縦の帯として並べ、帯の中にカードを上から積みます。
帯の見出しには名前とカードの数が並びます。箱に `[limit: <数>]` を書くと、カードの数を `2/3` の形で出し、見出しの下に上限の数の目盛りを並べてカードの数だけ塗ります。
ステップの中の `line` でカードが前の帯へ戻ると差し戻しになり、戻りの線と「差し戻し」のラベルを引き、元の帯に抜けた跡を点線で残します。`:` の後ろに何も書かない `line <列>:` は、その列を空にします。
最初の行に `[shape: stations]` を足すと流れの線の見た目になり、箱を1本の線の上の駅として並べ、カードを駅の下に積みます。上限を書いた駅は、空いた席を点線の受け口で示します。
流れの線は `seal` と `open` と `pick` と `stamp` を描かないので、書くとエラーになります。スマホの幅では、ボードは帯を上から積み、流れの線は線を縦に引きます。

```dragon
lineup 変更を本番へ出す流れ [shape: stations]

box 開発
box レビュー [color: violet]
box ステージング [color: amber, limit: 2]
box 本番 [color: green, order: none]

item ログイン, 検索

step レビューに出す
  say 2件の変更をレビューに出す。
  line レビュー: ログイン, 検索

step ステージングで確かめる
  say レビューを通した2件をステージングに載せる。ステージングは2件で埋まる。
  line ステージング: ログイン, 検索
  line レビュー:

step 問題が出たら差し戻す
  say 検索に問題が出たので開発へ差し戻し、ログインだけを本番へ出す。
  line 開発: 検索
  line 本番: ログイン
  line ステージング:
```

担当表 (`lineup <タイトル>`) の最初の行に `[shape: layers]` を足すと、箱を書いた順に上から横の帯として重ね、1件の頼みや取引が層を下りていく流れを描きます。
帯の左には層の名前と `note` の説明と層の番号が並び、層の間に矢印は描きません。層は8つまで書けます。
ステップの中の `line <層>: <カード>` はカードのいる層で、カードのいる帯を最も濃く、通った帯を薄く光らせます。`note <層>: <文字>` はその層の印で、層でした事や掛かった時間を書きます。
層の見た目は `[order: none]` と `role` と `seal` と `open` と `pick` と `stamp` を描かないので、書くとエラーになります。

```dragon
lineup 保存の頼みが置き場に届くまで [shape: layers]

box browser as 画面 [note: 押した保存を頼みにして送る, color: blue]
box api as サーバー [note: ログインと中身を確かめる, color: amber]
box db as データの置き場 [note: 行を書いて控える, color: green]

item 頼み [color: blue, note: POST /notes]

step 画面で保存を押す
  say 保存を押すと、ブラウザが中身を頼みにして送る。
  line browser: 頼み
  note browser: 頼みを作った

step 置き場に書く
  say 頼みはサーバーで確かめられ、データの置き場へ下りて書かれる。
  line db: 頼み
  note db: 30ミリ秒で書いた
```

代わりに `[shape: stairs]` を足すと、層を下の層ほど同じ幅だけ右へずらした階段に置きます。
全ての箱の行に `box encode as 変換する [time: 3min]` のように `[time: <長さ>]` を書くと、階段の右に経った時間の目盛りを置きます。時間の掛からない層は `0s` と書けます。
目盛りの針はステップごとに、カードが下りた層までに経った時間の所へ進み、`1分3秒` のようなラベルを添えます。スマホの幅では目盛りを図の下に置きます。

```dragon
lineup 動画が見られるようになるまで [shape: stairs]

box upload as 送る [color: violet, time: 40s]
box encode as 変換する [color: amber, time: 3min]
box viewer as 見る人の端末 [color: green, time: 3s]

item 動画 [color: blue]

step 送る
  say 動画を端末から置き場へ送る。
  line upload: 動画

step 変換する
  say 置き場が動画を4つの画質に作り直す。
  line encode: 動画

step 再生する
  say 見る人の端末が再生を始める。
  line viewer: 動画
```

フロー図 (`flow <タイトル>`) では、手順を `box`、判断を `choice <ID> as <問い>` で書きます。
ステップが通る箱と判断は、線が初めてたどり着く順に上から下へ1列に並び、判断がほかへ送る道は判断の右へ出ます。
判断から出る線には答えを名前に書き、1つの判断から出る道は2つまでです。
状態遷移図と同じく、`start` と `finish` で始まりと終わりの印を結び、最初の `step` の行より前に書いた線は今回は通らない道として点線で残ります。
ステップの線が1本もたどり着かない箱は縁が点線になり、名前も薄い色で書きます。
ステップで動く線は青く引かれ、その上を点が走ります。
`carry` と `tag` を書かない線では、手紙の代わりにこの点が走ります。
長い問いは助詞か空白の後で2行に折ります。

```dragon
flow 申し込みの受け付け

box form as 申し込みを受ける
choice ok as 書けている？
box send as 受け付ける [color: blue]
box back as 書き直してもらう [color: rose]

ok -> back: いいえ

step 受ける
  say 申し込みが届いて手順が始まる。
  start -> form

step 確かめる
  say 書けているかを判断する。「いいえ」の道は点線で判断の右へ出る。
  form -> ok: 調べる

step 受け付ける
  say 書けていたので、「はい」の道を下へ進んで受け付ける。
  ok -> send: はい
  send -> finish
```

循環図 (`cycle <タイトル>`) では、輪の上の手順を最初の `step` の行より前に `box` で書きます。
手順は書いた順に輪の真上から右回りに並び、隣どうしを弧の矢印で結びます。手順は2つから8つまで書けます。
ステップの中の `<ID> -> <ID> [tag: <文字>]` は輪の次の手順への線で、ラベルがそのステップで弧に沿って走り、走った弧は光ったまま残ります。
最後の手順から最初の手順への線で次の回に入ります。1つ飛ばす線、逆回りの線と、名前を持つ線は書けません。
`strip <タイトル>: <項目>, <項目>` は図の下でなく輪の真ん中に出て、ステップの中の `set <項目>: <値>` で値が入れ替わります。項目の名前は出さず、最初の項目の値を大きく出します。

```dragon
cycle 週の振り返り

box plan as 決める [note: 週の初め, color: blue]
box work as 進める [note: 毎日, color: green]
box look as 振り返る [note: 週の終わり, color: amber]

strip 週: 回, 曜日

step 決める
  say 週の初めに、その週にやることを決める。
  set 回: 第1週
  set 曜日: 月曜

step 進める
  say 決めたことを毎日進める。
  plan -> work [tag: やること]
  set 曜日: 火曜から木曜

step 振り返る
  say 週の終わりに、進んだことと残ったことを振り返る。
  work -> look [tag: 進み]
  set 曜日: 金曜

step 次の週へ
  say 残ったことを持って、次の週の決めることへ戻る。
  look -> plan [tag: 残り]
  set 回: 第2週
  set 曜日: 月曜
```

図の種類の行を `cycle <タイトル> [shape: clock]` と書くと、手順を時計の文字盤に置きます。
手順の `box` には `[time: 25min]` の形で手順の長さ (0でない数と `ms`、`s`、`min`、`h`、`d` の単位) を書き、手順は12時から長さに合わせた弧で並びます。
針はステップごとにそのステップの手順の弧の始まりを指し、ラベルは針の先に乗って走ります。`[shape: clock, turn: left]` で左回りになります。

```dragon
cycle 集中と休みの時間割 [shape: clock]

box focus as 集中する [time: 25min, color: blue]
box short as 短く休む [time: 5min, color: green]
box review as 振り返る [time: 10min, color: amber]
box long as 長く休む [time: 20min, color: rose]

strip 時間割: 回, 集中した時間

step 集中を始める
  say 通知を切り、手元の作業に25分集中する。
  set 回: 1回目
  set 集中した時間: 0分

step 短く休む
  say 25分たったら手を止め、5分だけ立って体を伸ばす。
  focus -> short [tag: 25分]
  set 集中した時間: 25分

step 振り返る
  say 休みを終えたら、進んだ所と詰まった所を10分で書き出す。
  short -> review

step 長く休む
  say 書き出したら、20分しっかり休んで頭を空ける。
  review -> long [tag: メモ]

step 次の回へ
  say 休みを終えて、2回目の集中を始める。
  long -> focus
  set 回: 2回目
```

図の種類の行を `cycle <タイトル> [shape: band]` と書くと、回ごとの帯に手順を左から右へ並べます。
どの手順の `box` にも `[time: <長さ>]` を書くと、帯の上に手順の始まる時刻の目盛りが出ます。長さはどの手順にも書くか、どの手順にも書きません。
線のラベルは山形から次の山形へ走り、最後の手順から最初の手順への線は下の回の帯へ戻る矢印をたどります。

```dragon
cycle 畑の1年 [shape: band]

box sow as 種をまく [time: 60d, color: green]
box grow as 育てる [time: 120d, color: blue]
box harvest as 収穫する [time: 60d, color: amber]
box rest as 土を休める [time: 120d, color: slate]

strip 畑: 年, 季節

step 種をまく
  say 春に土を耕し、畑へ種をまく。
  set 年: 1年目
  set 季節: 春

step 育てる
  say 芽が出たら、夏の間は水をやって苗を育てる。
  sow -> grow [tag: 苗]
  set 季節: 夏

step 収穫する
  say 秋に実った作物を収穫する。
  grow -> harvest [tag: 実]
  set 季節: 秋

step 土を休める
  say 収穫を終えた畑に堆肥をまき、冬の間は土を休める。
  harvest -> rest [tag: 堆肥]
  set 季節: 冬

step 2年目へ
  say 春が来たら、休めた土にまた種をまく。
  rest -> sow [tag: 種]
  set 年: 2年目
  set 季節: 春

step 2年目も育てる
  say 2年目も、芽が出た苗を夏の間に育てる。
  sow -> grow [tag: 苗]
  set 季節: 夏
```

マインドマップ (`mind <タイトル>`) では、ステップの中の `idea` の行で考えを書き、書いたステップで考えが濃くなって親からの線が引かれます。
`of` のない考えが真ん中のタイトルで、1つだけ書けます。`idea <ID> as <名前> of <親>` でタイトルに繋げると枝、枝に繋げると葉になり、4階層目は書けません。
枝は書いた順に左上から右回りに伸び (4つなら左上、右上、右下、左下)、葉は枝の外側に縦に並びます。
枝に `[color: <色>]` を書くと線と葉がその色を引き継ぎます。`box` と `strip` と箱どうしの線は書けません。

```dragon
mind 家計簿のアプリの機能

step 題を置く
  say 毎月のお金の出入りを続けて付けられる、家計簿のアプリを真ん中に置く。
  idea app as 家計簿のアプリ

step 入力の枝
  say 付ける手間を減らす機能を考える。
  idea input as 入力 of app [color: blue]
  idea receipt as レシートを撮って読む of input
  idea bank as 口座の明細を取り込む of input

step 通知の枝
  say 使いすぎに気付ける知らせを考える。
  idea alert as 通知 of app
  idea over as 予算を超えそうな時 of alert
  idea payday as 引き落としの前の日 of alert
```

ER図 (`er <タイトル>`) では、表を最初の `step` の行より前に `table <ID> as <名前>` で書き、その下に `field <名前>: <値>` の行で項目を書きます。
表は書いた順に左から右へ横1列に並びます。表は1つから6つまで書けます。
`[key]` は鍵の印 (PK) で、`field <名前>: <値> [ref: <表>.<項目>]` は別の表の項目への結び (FK) になり、結びを書いた項目から指した項目へ線を引きます。
ステップの中の `pick <表>.<項目>` は行と表を光らせ、`<表>.<項目> -> <表>.<項目> [tag: <値>]` は結んだ項目どうしの線に沿って値のラベルを走らせます。結んでいない項目どうしの線は書けません。
`set <表>.<項目>: <値>` は項目の値を書き換え、`note <表>.<項目>: <文>` は表の下に式のラベルを出します。

```dragon
er 注文から客を引く

table users as 客
  field id: U-7 [key]
  field 名前: 田中
  field 注文の数: 2

table orders as 注文
  field id: O-41 [key]
  field 客id: U-7 [ref: users.id]
  field 金額: 1200円

step 注文を引く
  say 注文O-41の行を引く。
  pick orders.id

step 客を辿る
  say 注文の客idを結びに沿って辿り、客U-7の田中さんの行を引く。
  orders.客id -> users.id [tag: U-7]
  pick users.id

step 数を増やす
  say 田中さんの注文の数を1つ増やす。
  note users.注文の数: 2 + 1 = 3
  set users.注文の数: 3
  pick users.注文の数
```

4象限マトリクス (`matrix <タイトル>`) では、最初の `step` の行より前に `axis <名前> [from: <小さい側>, to: <大きい側>]` を横の軸、縦の軸の順に2行書きます。
横の軸はマスの下を左から右へ、縦の軸はマスの左を下から上へ矢印で引き、軸の名前と両端の文字を軸の外に出します。
マスは `box <ID> as <名前>` でちょうど4つ書き、書いた順に左上、右上、左下、右下に並びます。分ける課題は `item <ID> as <名前>` で書き、マスの左の置く前の一覧に書いた順に並びます。
ステップの中の `line <マス>: <課題>, <課題>` で課題をマスへ置くと、カードが一覧からマスへ滑り、マスが光ります。置いたカードは後のステップで別のマスへ置き直すまで残ります。
軸が2本でない図、マスが4つでない図、ないマスか課題を示す `line` はエラーで止まります。箱どうしの線と `strip` は書けません。
課題の行に `[x: <横>, y: <縦>]` で0から10の点数を書くと、ステップの中の `line: <課題>` でマスを書かずに点数から決まるマスへ置けます。軸ごとに5以上を大きい側に数え、軸の行に `reverse: yes` を足すとその軸は大きい値を左か下に置きます。
最初の行を `matrix <タイトル> [shape: scatter]` にすると、課題を点数どおりの所の点で打ち、左に課題と点数の表を並べます。表は `[shape: scatter, table: none]` で消せます。

```dragon
matrix 仕事を手間と効き目で分ける

axis 手間 [from: 小さい, to: 大きい]
axis 効き目 [from: 小さい, to: 大きい]

box now as 今やる
box plan as 計画する
box spare as 手が空いたら
box drop as やらない

item login as ログインを速く
item pay as 決済を足す
item word as 文言の直し

step 並べる
  say 仕事を左に並べる。

step 今やる
  say 手間が小さく効き目の大きい仕事を先にやる。
  line now: login

step 残りを分ける
  say 残りを手間と効き目で分ける。
  line plan: pay
  line spare: word
```

```dragon
matrix 仕事を点数で打つ [shape: scatter]

axis 手間 [from: 小さい, to: 大きい]
axis 効き目 [from: 小さい, to: 大きい]

box now as 今やる
box plan as 計画する
box spare as 手が空いたら
box drop as やらない

item login as ログインを速く [x: 2, y: 8]
item pay as 決済を足す [x: 8, y: 7.5]
item word as 文言の直し [x: 3, y: 3]

step 並べる
  say 仕事と点数を左の表に並べる。

step ログイン
  say 手間が小さく効き目の大きい仕事を打つ。
  line: login

step 決済
  say 効き目も手間も大きい仕事を打つ。
  line: pay

step 文言
  say 手間も効き目も小さい仕事を打つ。
  line: word
```

ベン図 (`venn <タイトル>`) は、最初の `step` の行より前に `item <ID> as <名前>` で集まりを2つか3つ書きます。
ステップの中の `set <ID>: <数>` で集まりの全体の数を書くと、そのステップで円が現れ、円の外に名前と全体の数が出ます。
`set <ID> & <ID>: <数>` で重なりの数を書くと、そのステップで重なりの部分が光ります。部分の中には、全体と重なりの数から出したそれぞれだけの数が出ます。
`set none: <数>` は、どれにも入らない数を円の外の枠に出します。重なりの数が重なる集まりのどれかの数より大きい図はエラーで止まります。
最初の行に `[shape: dots]` を足すと、円の代わりに点で数える見た目になります。集まりごとの群れと重なりの群れへ点が寄り、2つ以上に入る点は入る集まりの色の扇形で塗ります。`[shape: dots, unit: <数>]` と書くと1点の件数を決められます。

```dragon
venn 朝と夜に走る人

item morning as 朝に走る
item night as 夜に走る

step 朝
  say 朝に走る人は30人いる。
  set morning: 30

step 夜と両方
  say 夜に走る人は20人で、そのうち5人は朝も走る。
  set night: 20
  set morning & night: 5

step どちらでもない
  say どちらにも走らない人は12人いる。
  set none: 12
```

サンキー図 (`sankey <タイトル>`) は、最初の `step` の行より前に `box <ID> as <名前>` で出どころと行き先を書きます。
ステップの中の `<出どころ> -> <行き先>: <量>` で、そのステップで出どころの棒から行き先の棒へ帯が伸び、量のラベルが帯を渡ります。
線の名前の初めの数が量で、`40%` は 40、`1,200円` は1200と読み、帯の幅は出どころの棒のうちその量が占める割合の分になります。
数で始まらない名前、流れをたどると元の箱へ戻る線、入る量より出る量の和が大きい箱はエラーで止まります。

```dragon
sankey お小遣いの使い道

box pay as お小遣い1万円 [color: slate]
box food as 食べる [color: amber]
box save as 貯める [color: green]
box fun as 遊ぶ [color: rose]

step 受け取る
  say 1か月のお小遣いは1万円。

step 食べる分
  say 半分の5,000円を食べる分に回す。
  pay -> food: 5,000円

step 残り
  say 3,000円を貯めて、2,000円で遊ぶ。
  pay -> save: 3,000円
  pay -> fun: 2,000円
```

図の種類の行に `[shape: rows]` を足すと、ステップごとに図の幅いっぱいの帯を1行ずつ上から積みます。
各行はそのステップまでの線で分かれた四角に分かれ、そのステップで新しく分かれた四角と最後の行の四角に名前と量が出ます。
出どころのない箱のまだ分けていない残りは灰色の帯に `残り16時間` の形で出て、名前が四角に入らない四角は名前を帯の下に並べます。

```dragon
sankey 1日の使い方 [shape: rows]

box day as 1日 [color: slate]
box sleep as 寝る [color: blue]
box awake as 起きている [color: amber]
box work as 仕事 [color: violet]
box free as 自由な時間 [color: rose]

step 1日
  say 1日は24時間。

step 寝る
  say 8時間を寝る。
  day -> sleep: 8時間

step 起きている
  say 残りの16時間は起きている。
  day -> awake: 16時間

step 分ける
  say 起きている時間を仕事と自由な時間に分ける。
  awake -> work: 10時間
  awake -> free: 6時間
```

図の種類の行に `[shape: treemap]` を足すと、全量を1つの四角にし、ステップごとに切る線を引いて量の面積に割ります。
まだ分けていない残りは長い辺を量の割合で切り、同じステップに同じ出どころから書いた線は1つの帯を切り出して帯の中を書いた順に分けます。
行き先の四角をさらに分けると四角の枠と名前のラベルが残り、出どころのない箱のまだ分けていない残りは灰色の四角に `残り48GB` の形で出ます。

```dragon
sankey スマホの保存領域 [shape: treemap]

box all as 保存領域 [color: slate]
box photo as 写真 [color: blue]
box app as アプリ [color: green]
box game as 遊び [color: rose]
box work as 仕事 [color: blue]

step 保存領域
  say 保存領域は128GB。

step 写真とアプリ
  say 写真が48GB、アプリが32GBを使う。
  all -> photo: 48GB
  all -> app: 32GB

step アプリの内訳
  say アプリの32GBを遊びと仕事に分ける。
  app -> game: 20GB
  app -> work: 12GB
```

受け渡し図 (`cards <タイトル>`) は、最初の`step`の行より前に`box <ID> as <名前>`で持ち主の列を、`item <ID> as <名前> in <列>, <列>`でカードを書きます。
カードは`in`に書いた全ての列に写しが1枚ずつ載ります。ステップの中の`item`はそのステップでカードを作り、あるカードの`item <ID> in <列>`はカードをその列へ動かします。
`delete <カード>`はカードを消し線で残し、`refuse <カードか列>: <理由>`は何も変えずに断られたラベルを出します。

```dragon
cards 商品券で払う

box aki as Aki [note: 客]
box shop as 店 [mark: 受け取り]

item g1 as 商品券#1 in aki [amount: 500円, mark: shop]
item g2 as 商品券#2 in aki [amount: 500円, mark: shop]
item c1 as 割引券 in aki [amount: 100円, total: none]

step 払う
  say Akiが商品券#1で払う。券は店の列へ動き、店の印が付く。
  aki -> g1: 払う
  item g1 in shop

step 断られる
  say 割引券は期限が切れているので使えない。
  aki -> c1: 使う
  refuse c1: 期限切れ

step 捨てる
  say 期限の切れた割引券を捨てる。合計に足さない券なので、合計は変わらない。
  delete c1
```

## 配置

何も書かなければ、置き場所はdragonが決めます。動かしたい所だけを書き足します。

| 書く内容 | 図に出る物 |
| --- | --- |
| `row app, desk, ware` | 1行分の並び。`-`は空きになります。 |
| `gap across 130, down 90` | 箱と箱の間の広さ。 |
| `[size: 200x110]` | 箱の幅と高さ。 |
| `desk -> card: 代金を頼む [out: bottom, in: right]` | 線が出る辺と入る辺。 |
| `[move: down 60]` | その箱だけを下へ60動かします。`up` `left` `right`も書けます。 |
| `[pad: 40]` | グループの内側の余白。`group`の行に書きます。 |
| `[via: left ware]` | 線が、示した箱の左を通ります。 |
| `[side: above]` | 線の名前を置く側。 |
| `[along: 20%]` | 線の名前を、始まりから20%の所に置きます。 |

`row`の隣どうしのマスに同じIDを書くと、箱がその幅に広がります (`row api, api, api`)。

```dragon
architecture 靴の注文を受ける

box app as 注文の画面 [icon: smartphone]
box desk as 注文の受付 [main, icon: server, size: 200x110]
box ware as 倉庫 [icon: package]
box card as カード会社 [icon: credit-card]
box home as お客さんの家 [icon: map]

row app, desk, ware
row card, -, home
gap across 130, down 90

step 頼む
  say 注文の画面から、受付へ注文が届く。
  app -> desk: 注文する
step 払う
  say 受付がカード会社に代金を頼む。
  desk -> card: 代金を頼む [out: bottom, in: right]
step 送る
  say 倉庫が靴を箱に詰めて送る。
  desk -> ware: 靴を頼む
  ware -> home: 靴を送る
```

## 押すと出る説明

箱や線を押した時に開く説明を書きます。図の上には出ないので、長くてもよいです。

| 書く内容 | 図に出る物 |
| --- | --- |
| `about app: 靴を選んで、注文のボタンを押す画面。` | 押した時に、役割として出る文。 |
| `info app 技術: Next.js, React` | 名前を付けた項目を足します。値を`,`で区切るとラベルが並びます。 |
| `about app->ware: 注文の番号と、靴の大きさを渡す。` | 線の説明。IDを`->`でつないで書きます。 |
| `menu: below` | 図の下に開きます。 |
| `menu: right` | 図の外の右に出します。 |
| `menu: inside` | 図の中に重ねて出します。 |
| `menu: auto` | 枠に入れば右、入らなければ下に開きます。省略時も同じ。 |

```dragon
architecture 注文が倉庫へ届くまで

box app as 注文の画面 [main, icon: smartphone]
box ware as 倉庫 [icon: package]
box home as お客さんの家 [icon: tabler:home]

about app: 靴を選んで、注文のボタンを押す画面。
info app 技術: Next.js, React
info app 停止時: 新しい注文を止めて、案内の頁を出す。
about ware: 靴を箱に詰めて、その日のうちに送る。
about app->ware: 注文の番号と、靴の大きさを渡す。
menu: below

step 知らせる
  app -> ware: 注文が入った
step 届ける
  ware -> home: 靴を送る
```

## 設定

行の終わりの `[ ]` の中に `<鍵>: <値>` を `,` で区切って並べ、見た目と運ぶ物を指定します。

| 付ける行 | 鍵 | 意味 |
|---|---|---|
| 図の種類とタイトル | `view` | 見せ方。`fixed` か `follow` |
| 図の種類とタイトル | `shape` | グラフの見た目。`donut` か `bar`。グラフだけが持ち、必ず書きます |
| 図の種類とタイトル | `note` | 箱の説明の見せ方。`pop` は押すと出るラベルで見せ、`under` は名前の下の文字で見せます ([押すと出るラベル](#図の中の注釈のラベル)) |
| 図の種類とタイトル | `scenes` | 場面の見せ方。`stack` は場面を縦に並べて同時に送り、`pick` は場面の名前のボタンで選んだ場面を追います ([場面](#場面)) |
| グループと箱 | `note` | グループの説明か、箱の下の小さな文字 |
| グループと箱 | `color` | 色の役。`blue` / `amber` / `green` / `violet` / `rose` / `slate` / `coin` のどれか |
| グループと箱 | `icon` | 名前の横に置く印 |
| 考え | `color` | マインドマップの考えの色。書ける色はグループと箱と同じ。枝に書くと線と葉が引き継ぎ、色を書かない枝には、ほかの枝が使っていない色が付きます |
| 軸 | `from`、`to` | 4象限マトリクスの軸の両端の文字。`from` が小さい側 (横の軸は左、縦の軸は下)、`to` が大きい側。省くと端の文字を出しません |
| 箱 | `example` | 箱のラベルの下に出す例。ラベルで見せる図の、`note`を持つ箱だけが書けます |
| 箱 | `link` | リンク先。描いた図で箱がリンク先へのリンクになります。`/` で始まる path か、`http://` か `https://` で始まる URL か、`#` で始まるページの中の場所 |
| ステップの出典 | `url` | 出典のあり処。書ける形は `link` と同じ |
| 線 | `carry` | 線の上を走る物。`coin` か `none`。書かなければ手紙が走ります |
| 線と帯の値 | `tag` | 線の上を走るラベルの文字か、帯の項目に付けるラベル |
| 線 | `side` | 線の名前を置く側。`above` / `below` / `left` / `right`。自動で決めた置き場所が崩れた時だけ書きます |
| 量の目盛り | `on` | 目盛りを置く箱のID。書かない目盛りは図の上の帯に置きます |
| 量の目盛り | `limit` | 上限。0より大きい数。書かない目盛りは棒を描かず、値と単位だけを出します |
| 量の目盛り | `unit` | 値の後ろに出す単位 |
| 量の目盛り | `over` | 上限を超えたステップに目盛りの下に出すラベルの文字。書かなければ「上限を超えた」。`limit` を書いた目盛りだけが書けます |

`,` か `]` を含む値は `"` で囲み、囲みの中の `"` と `\` は `\"` と `\\` と書きます。
`//` で始まる行と空行は読みません。

## 図の中の注釈のラベル

シーケンス図、構成図、状態遷移図、Gitのブランチ図、タイムライン、ツリー図、フロー図は、1行目に`[note: pop]`を書くと、箱の`note`を名前の下に描かずラベルで見せます。
`note`を持つ箱だけが右上に丸いiの印を持ち、長い説明を書いても箱は広がりません。
箱を押すと、そのすぐ下に箱の名前と`note`の全文を持つラベルが出ます。
ラベルはラベルの外か閉じるのアイコンを押すと閉じ、ステップを送っても閉じます。
ラベルで見せる図の箱には`example: <例>`も書け、ラベルの下に灰色の帯で例が出ます。
`[note: under]`は名前の下の文字で見せ、書かない図と同じになります。
`note`のほかの値と、`note`を持たない箱か`[note: pop]`を書かない図の箱の`example`は、その行を示すエラーになります。
ページを印刷すると、全てのラベルが開き、図に重ならずに図の下に箱の名前と並びます。
Markdownのページでは、上の行に`note: pop`を書くと、ページの全ての図がラベルで見せます。
担当表も1行目に`[note: pop]`を書けますが、列の名前の下の値のラベルとステップごとの値のラベルとカードの凡例は今のまま描き、目盛りだけが押すと出る内訳のラベルを持ちます。

```dragon
sequence 注文を受ける [note: pop]

box 店 [note: 注文を受けて在庫を確かめ、倉庫に出荷を頼む, example: 3個の注文を受けた日に倉庫へまとめて頼む]
box 倉庫 [note: 品物を預かって送る]

step 頼む
  say 店が倉庫に出荷を頼む。
  店 -> 倉庫: 出荷
```

## 場面

フロー図と担当表は、1つの図に場面を3つまで持てます。
箱と全ての場面に共通のステップは1回だけ書き、その後ろに`scene <名前>`と`end`の間に、分かれる所から先のその場面だけのステップを書きます。
場面が止まるステップの中に`stop <理由>`を書くと、場面はそのステップで止まって理由の文を出します。
見せ方は1行目の`[scenes: stack]`か`[scenes: pick]`で選び、書かなければ`stack`になります。
`stack`は場面を縦に並べ、同じ箱を全ての場面で同じ横の位置に描き、ステップを送ると全ての場面が同時に進みます。
共通のステップの線は灰色、場面のステップの線は場面の色で描き、場面が分かれる箱か帯の上の縁に、場面の色で「ここから分かれる」のラベルを付けます。
`pick`は場面の名前のボタンを出し、押した場面の1ステップ目に戻って、その場面のステップだけを進めます。
1行目に`[note: pop]`も書くと、ラベルは押した場面の箱のすぐ下に開きます。
ページを印刷すると、どちらの見せ方でも全ての場面を縦に並べ、場面ごとに全てのステップの静止画をステップの番号と`say`の文と共に順に並べます。
4つ目の`scene`、`stack`と`pick`の外の`scenes`の値、ほかの図の種類の`scene`、`scene`の外のステップの`stop`、`end`で閉じない`scene`は、その行を示すエラーになります。

```dragon
flow 送金の2つの場面 [scenes: stack]

box ask as 送金を頼む
box look as 宛先を確かめる
box send as 送る
box back as 差し戻す

step 頼む
  say 利用者が送金を頼む。ここまではどの場面も同じ段を通る。
  start -> ask

step 確かめる
  say 宛先が登録されているかを確かめる。ここから場面が分かれる。
  ask -> look: 宛先

scene 通る送金
  step 送る
    say 宛先が正しいので送る。
    look -> send: 正しい
end

scene 宛先が違う送金
  step 差し戻す
    say 宛先が違うので差し戻す。この場面はここで止まる。
    look -> back: 違う
    stop 宛先が登録されていない
end
```

## 量の目盛り

フロー図と担当表は、最初の`step`より前に`gauge <ID> as <名前> [on: <箱>, limit: <上限>, unit: <単位>]`を書くと、上限のある量を横の棒で見せます。
ステップの中の`set <目盛り>: <総量>`で棒がその値まで動き、棒の上に「40 / 100 USDC」の文字が出ます。
値はそのステップの総量で、値を書く前のステップは0、書かないステップは前のステップの値を保ち、前より小さい値を書くと棒が縮みます。
値が変わったステップは、棒の右に増えた量(`+40`)か減った量(`−20`)のラベルが出ます。
目盛りは`on`の箱のすぐ下に置き、同じ箱を指す目盛りは宣言した順に縦に積みます。`on`を書かない目盛りは図の上の帯に置きます。
上限を超えたステップは、上限の位置の点線から超えた分を赤で伸ばし、値の文字を赤にして、目盛りの下に「上限を超えた」のラベルを出します。ラベルの文字は`[over: <文字>]`で替えられます。
`limit`を書かない目盛りは棒を描かず、値と単位だけを出します。
宣言していない箱を指す`on`、宣言していない目盛りへの`set`、0より小さい値か数でない値の`set`は、その行を示すエラーになります。

```dragon
flow 1日の予算で送金を止める

box agent as AIエージェント
box vi as VeriIntent
box signer as 署名

gauge budget as 1日の予算 [on: vi, limit: 100, unit: USDC, over: 上限を超えたので止める]

step 1件目を送る
  say 40 USDCを送り、予算の4割を使う。
  agent -> vi: 40 USDC
  vi -> signer: 署名を頼む
  set budget: 40

step 2件目で止める
  say 合計の120 USDCは上限を超えるので、署名を頼まずに止める。
  agent -> vi: 80 USDC
  set budget: 120
```

予約した量と確定した量を分ける題材では、`set <目盛り>: <確定> [hold: <予約>]`と書くと、確定した量を濃い色、続けて予約した量を同じ色の淡い塗りで同じ棒に塗ります。
予約を持つステップは、棒の下に色の四角を添えて「確定 40」「予約 30」の内訳を出します。値の文字は確定と予約の合計で、合計で上限と比べます。
`hold`を書かない`set`は予約を0に戻すので、予約を確定に移すステップは`set budget: 70`のように合計だけを書き、取り消すステップは確定の量だけを書きます。
予約は`limit`を書いた目盛りにだけ書け、`limit`のない目盛りへの`hold`と、0より小さい量か数でない`hold`は、その行を示すエラーになります。

```dragon
flow 予約してから送る

box agent as AIエージェント
box vi as VeriIntent
box signer as 署名

gauge budget as 1日の予算 [on: vi, limit: 100, unit: USDC]

step 1件目を予約する
  say 送る前に、40 USDCを予約で押さえる。
  agent -> vi: 40 USDC
  set budget: 0 [hold: 40]

step 1件目が確定し、2件目を予約する
  say 1件目の40 USDCが確定し、2件目の30 USDCを予約で押さえる。
  vi -> signer: 署名を頼む
  agent -> vi: 30 USDC
  set budget: 40 [hold: 30]

step 2件目を取り消す
  say 2件目を取り消し、予約した30 USDCを返す。
  agent -> vi: 取り消す
  set budget: 40
```

1行目に`[note: pop]`を書いたフロー図と担当表では、値を1度でも書いた目盛りの名前のすぐ右に丸いiの印が付き、目盛りを押すとすぐ下に内訳のラベルが開きます。
ラベルは目盛りの名前と上限を見出しにし、値を書いたステップごとに、ステップの番号と名前、そのステップの終わりの目盛りを描いた小さな棒、増えた量、その時の値を並べます。
ラベルは今見ているステップまでの行だけを出し、印刷の形では全てのステップの行を出します。
予約を持つステップの行には確定と予約の内訳が付き、上限を超えたステップの値は赤で描きます。

## エラーの文

読めない行は、行と列を示したエラーで止まります。
エラーの文の言葉は呼ぶ側が渡し (`parseNotation(text, { lang: "ja" })` や `dragon export --lang ja`)、渡さなければ英語で出します。
AI に書かせた記法も、エラーの文をそのまま AI に渡すと、示した行を直させられます。
箱を宣言しない図の似た名前はエラーにせず、図を描いたまま知らせます。知らせは `parseNotation` の結果の `notices` にエラーと同じ形で入り、書き出しのコマンドは標準エラーに出します。
前の形の行 (`シーケンス図` や `#` で始まる行) は、その行の新しい形を示すエラーで止まります。
前の形と新しい形の対応表は repo の `CHANGELOG.ja.md` にあります。

## 文書に埋め込む

README や記事の中では、言語を `dragon` にした囲みに書きます。
1つの文書に何枚でも埋め込めます。

````markdown
```dragon
sequence ログインを頼む
...
```
````

## HTMLで書く

1枚のHTMLで書く資料では、記法の1行を1つの要素にしたHTMLの形でも書けます。
図は`<dg-`と図の種類の名前の要素で包み、宣言の行はブロックの名前の要素に、`step`は`<dg-step>`に、`say`は`<dg-body>`に、ステップの中の線は`<dg-edge>`になります。

```html
<dg-sequence title="注文を受ける">
  <dg-box id="shop">店</dg-box>
  <dg-box id="api">注文のAPI</dg-box>

  <dg-step title="注文を出す">
    <dg-body>店が注文をAPIへ送る。</dg-body>
    <dg-edge from="shop" to="api">注文を送る</dg-edge>
  </dg-step>
</dg-sequence>
```

`dragon convert diagram.dragon`は記法からHTMLの形を出し、`dragon convert diagram.html`はHTMLの形から記法を出します。
要素と属性の名前の決まりと、mdのページをHTMLのページに変える書き方は、[`packages/dragon/README.ja.md`](../README.ja.md)の「HTMLで書く」の節にあります。

## JSON との行き来

記法と JSON は行き来できます。
JSON から記法へ書き戻す時は決まった並べ方に整えるので、書き手の行の並べ方と注釈の行は残りません。
JSON の形は `src/schemas/diagram.schema.json` が持ち、`version` の項目に形式のバージョンを書きます。

### 書きやすいJSON

AIには、この短いJSONを書かせます。物とつながりだけを書けば、置き方はdragonが決めます。

| 書く内容 | 図に出る物 |
| --- | --- |
| `"kind": "architecture"` | 図の種類。記法の最初の単語と同じ。 |
| `"title": "靴の注文が届くまで"` | 図のタイトル。 |
| `"boxes": [` | 登場する物。中に1つずつ書きます。 |
| `{ "id": "app", "name": "注文の画面", "icon": "smartphone", "main": true }` | 箱のIDと名前と絵。 |
| `"steps": [` | ステップ。中に線を書きます。 |
| `{ "from": "app", "to": "ware", "text": "注文が入った" }` | どこからどこへ、何が動くか。 |
| `"rows": [["phone", "store"]]` | 置き場所を決めたい時だけ書きます。 |

`version`は書きません。`dragon schema <種類>`を打つと、その種類の図に書ける項目が全部出ます。

```json
{
  "kind": "architecture",
  "title": "靴の注文が届くまで",
  "boxes": [
    { "id": "app", "name": "注文の画面", "icon": "smartphone", "main": true },
    { "id": "ware", "name": "倉庫", "icon": "package" },
    { "id": "home", "name": "お客さんの家", "icon": "tabler:home" }
  ],
  "steps": [
    { "title": "知らせる", "lines": [{ "from": "app", "to": "ware", "text": "注文が入った" }] },
    { "title": "届ける", "lines": [{ "from": "ware", "to": "home", "text": "靴を送る" }] }
  ]
}
```

## 図の種類

図の種類ごとに、上の行の形に足す行があります。節は README の図の種類の一覧と同じ順に並びます。

### シーケンス図

`sequence <タイトル>` で始めるとシーケンス図になります。箱はそれぞれ縦の線を持つ相手で、ステップごとに相手の間でやり取りを順に送ります。

- `box <ID> as <名前> [note: <説明>]` は相手です。`box` の行のない図は、線に出る名前ごとに相手を作ります
- `<送る側> -> <受ける側>: <名前>` はやり取りです。線の上を運ぶ物は設定の `carry` と `tag` で書きます
- `step` の行のない図は、線を1本ずつステップにします

#### シーケンス図の配管の見た目

シーケンス図の最初の行に `[shape: pipe]` を足すと、お金の流れ図の部品で描きます。生存線は管になり、箱は管の上に載ります。
この見た目では、最初のステップより前の `hold <持ち主>: <量> <トークン>` の行で、箱の下に持ち主の残高を置けます。`[shape: pipe]` を書かないシーケンス図は `hold` を受け付けません。
見た目を書かないシーケンス図は今の見た目のまま描きます。
`@cardenelabs/dragon/light` では `loadFor` がこの見た目を別のファイルとして読むので、今の見た目だけを描くページが読む量は増えません。

シーケンス図の線の行は、どちらの見た目でも `[op: <番号>]` で線を起こした操作の番号を持てます。描いた線は `data-op` にステップと番号を `0/3` の形で持ち、図を置いたページが線と記録やコードの行を結ぶのに使えます。ほかの種類の図の線には書けません。

```dragon
sequence USDCを送る [shape: pipe]

box alice as Alice
box usdc as USDC
box bob as Bob

hold alice: 100 USDC
hold bob: 0 USDC

step Aliceがtransferを呼ぶ
  say AliceがUSDCのtransferを呼び、Bobへ10を送る。
  alice -> usdc: transfer(to: bob, amount: 10) [carry: none, op: 3]
  alice -> bob: 10 USDC [carry: coin, op: 4]

step USDCが戻る
  say USDCがtrueを返す。
  usdc -> alice: true [carry: none, op: 5]
```

### 構成図

`architecture <タイトル>` で始めると構成図になります。箱は仕組みの部品で、グループが箱をまとめ、ステップごとに箱の間の線に沿って物を運びます。

- `group <ID> as <名前> [note: <説明>]` でグループを開き、`end` で閉じます。間に書いた `box` の行の箱をグループの中に置きます
- `box <ID> as <名前> [note: <説明>, icon: <アイコン>]` は部品
- `<送る側> -> <受ける側>: <名前> [tag: <文字>]` は、そのステップで線に沿ってラベルを動かします

### 状態遷移図

`state <タイトル>` で始めると、1つの物が状態を移る様子をステップごとに追う状態遷移図になります。箱が状態で、線は状態から状態への移り変わりです。
線の送る側に `start` を書くと始まりの印から出る線に、受ける側に `finish` を書くと終わりの印へ入る線になります。
最初の `step` より前に書いた線は、移れるが今回は通らない道として点線で引きます。

```dragon
state 注文が届くまでの状態

box 支払い待ち [note: 入金を待つ, color: amber, icon: clock]
box 発送済み [note: 業者が運ぶ, color: violet, icon: truck]
box 配達完了 [note: 受け取られた, color: blue, icon: check]
box キャンセル [note: 払った分は返す, color: rose, icon: x]

支払い待ち -> キャンセル: 取り消す
キャンセル -> finish

step 注文する
  say 注文を確定すると、支払い待ちから始まる。
  start -> 支払い待ち: 注文を確定 [tag: #1042]

step 発送する
  say 入金を確かめて品物を送り、発送済みに移る。
  支払い待ち -> 発送済み: 発送 [tag: #1042]

step 届く
  say 品物が届いて配達完了に移り、注文を閉じる。
  発送済み -> 配達完了: 受け取り [tag: #1042]
  配達完了 -> finish: 注文を閉じる [tag: #1042]
```

### Gitのブランチ図

`git <タイトル>` で始めると、git のブランチに commit を積み、取り込むまでをステップごとに追うGitのブランチ図になります。ブランチは `branch <ブランチ>` の行で上から順に宣言し、ブランチごとに帯が並びます。
ステップの中では `commit <ID> on <ブランチ>` でブランチの先に commit を積み、`copy <元>` で当て直しの commit を、`merge <ブランチ>` で merge commit を作ります。`hash` と `note` で丸の外に hash と一言を添えます。
`<ブランチ> from <commit>` で `from` の後ろの commit からブランチを切り、`HEAD` はそのブランチへ移ります。`<ブランチ> -> <commit>` か `HEAD -> <commit>` で、commit を作らずにブランチのラベルか `HEAD` を動かします。どのラベルからもたどれなくなった commit は点線の丸に変わります。
`delete <ブランチ>` でブランチを消します。消したステップから後はそのブランチのラベルが図から消え、帯は残ります。`HEAD` が指しているブランチは消せないので、先に `HEAD` を別のブランチへ移します。

```dragon
git fix は merge commit で、feature は当て直して取り込む

branch main [note: 取り込む先]
branch feature [note: 作業の枝]
branch fix [note: 直しの枝]

step 枝を切る
  say main の A から fix と feature を切り、それぞれに commit を積む。
  commit A on main [hash: 3fa0c19, note: 最初の形]
  fix from A
  commit F on fix [hash: 9b2e4d1, note: 誤字を直す]
  feature from A
  commit C on feature [hash: c41d0e5, note: 検索を足す]

step merge commit で取り込む
  say fix を merge commit M で main へ取り込む。M は A と F の 2 つを親に持つ。
  commit M on main merge fix [hash: 7d3a5e2, note: fix を取り込む]

step 当て直す
  say HEAD を M へ動かして枝から離し、C を M の先へ写して C' を作る。
  HEAD -> M
  commit C' on main copy C [hash: a90c6b4, note: 検索を足す]

step 早送りする
  say feature を C' へ動かし、main も C' まで進める。元の C はどの枝からも辿れなくなる。
  feature -> C'
  main -> C'
```

### タイムライン

`time <タイトル>` で始めると、決まった間隔で進む時間の上で、出来事がどの目盛りで起きたかをステップごとに追うタイムラインになります。`scale <単位> <長さ> <数>` で目盛りを宣言し、`period <名前> <目盛りの数>` で区切りを、`row <ID>` で印の列を、`point <ID> at <目盛り>` で軸の下の節目を、`zoom <範囲>` で上の帯に拡大する目盛りを宣言します。
ステップの中では `now -> <目盛り>` で針を進めます。針は目盛り1つを決まった速さで進み、過ぎた目盛りの印がその時に出ます。`mark <列> <範囲>` で印の色を変え、`span <範囲>: <文字>` で軸の下に範囲の括弧か、印の列を囲む枠を出します。
値の一覧の項目に `[meter: <割合>]` を付けると物差しになり、`set` で書いた割合まで針と一緒に満ちます。

```dragon
time ブロックが確定して戻せなくなるまで

scale slot 12s 64
period epoch 32
row ブロック [color: blue, empty: 5]
point C0 at 0
point C1 at 32
zoom 0-1

box 提案者 [color: blue, icon: user]
box ブロック [color: blue, icon: box]

strip 確定の進み: 経過, 今の epoch の票 [meter: 2/3]

step ブロックを出す
  say slot ごとに提案者が 1 人選ばれ、ブロックを 1 つ出す。上の帯は最初の 2 slot を拡大した所。
  提案者 -> ブロック [at: 0]
  提案者 -> ブロック [at: 1]
  now -> 1
  set 経過: 24 秒

step 1 epoch 分の票を集める
  say 32 slot で 1 epoch。針が過ぎた slot にブロックの印が出て、提案者が応答しなかった slot は空きの印になる。
  note C0: 提案済み [color: blue]
  span 0-31: 1 epoch = 6.4 分 [color: slate]
  now -> 31
  set 経過: 6 分 24 秒
  set 今の epoch の票: 97%

step 次の epoch へ進む
  say C0 への票が全体の 2/3 を超えたので、C0 は正当化される。次の epoch では C1 へ票が集まる。
  note C0: 正当化 [color: violet]
  note C1: 提案済み [color: blue]
  now -> 63
  set 経過: 12 分 48 秒
  set 今の epoch の票: 97%

step C0 が確定する
  say C1 も正当化されると、続けて正当化された 2 つのうち前の C0 が確定する。確定したブロックは戻せない。
  C0 -> C1: 2/3 を超えた [carry: none]
  note C1: 正当化 [color: violet]
  note C0: 確定 [color: green]
  mark ブロック 0-31 [color: green]
  span 0-31: 確定して戻せない [shape: box, color: rose]
```

工程表のように作業の期間を見せる時は、最初の `step` より前に `task <ID> as <名前> <範囲> [color: <色>]` を書きます。
作業は1つずつ自分の行を持ち、範囲の目盛りの上に続いた太い棒で描かれます。範囲は `mark` と同じく0から数える目盛りで、`0-2` か `13` と書きます。
行の左に作業の名前、棒の中に `1〜3日` のように始まりと終わりの目盛りの名前で期間が出て、針が通った分の棒が濃く塗られます。
作業を持つ図は `row` を書かなくてよく、`row` と並べる時は宣言した順に上から並びます。

```dragon
time リリースまでの工程

scale 日 1d 14 [from: 1]

task design as 設計 0-2 [color: blue]
task build as 実装 3-8 [color: violet]
task test as テスト 7-10 [color: amber]
task ship as リリース 13 [color: green]

step 実装とテスト
  say 4日目から実装し、8日目からテストを重ねて進める。
  now -> 10
```

### ツリー図

`tree <タイトル>` で始めると、葉の値を親へ畳み上げて1つの根にまとめる構造をステップごとに追うツリー図になります。ステップの中の `leaf <ID> [hash: <値>]` で葉を、`node <ID> of <子>, <子> [hash: <値>]` で親を書くと、書いたステップで箱が現れます。
葉は書いた順に左から並び、親は子の真ん中の上に置かれ、どの親にも組まれなかった箱が根になります。
親子の箱どうしの線の運ぶ物は木の線の上を走り、通った木の線はその色で残ります。木の線を運ぶ物が通ったステップから後は、運ぶ物を送るか受けた箱だけを濃く出します。

```dragon
tree 取引が含まれることを確かめる

step 取引ごとに値を出す
  say 4件の取引それぞれから値を出す。この値が木の葉になる。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  leaf 取引3 [hash: c41d]
  leaf 取引4 [hash: e5f8]

step 2つずつ組む
  say 隣どうしの値を2つずつつないで、もう1度値を出す。親が2つできる。
  node 1と2 of 取引1, 取引2 [hash: 7a21]
  node 3と4 of 取引3, 取引4 [hash: b9e4]

step 根ができる
  say 残った2つを組むと、全ての取引の値をまとめた根が1つできる。
  node 根 of 1と2, 3と4 [hash: e71c]

step 取引3から根まで上る
  say 隣の値を受け取りながら親へ上る。取引1と取引2を読まなくても、根の値が出る。
  取引3 -> 3と4 [tag: c41d]
  取引4 -> 3と4 [tag: e5f8]
  3と4 -> 根 [tag: b9e4]
  1と2 -> 根 [tag: 7a21]
```

### 担当表

`lineup <タイトル>` で始めると担当表になり、列の中のカードをステップごとに追います。1行目の設定の `shape` で、次の見た目のどれかを選びます。

#### 担当表のボードと流れの線の見た目

`lineup <タイトル>` で始めると、列に並ぶカードをステップごとに追う担当表になります。
既定はボードの見た目で、最初の行に `[shape: stations]` を足すと流れの線の見た目になります。

- ボードは箱を書いた順に左から淡い色の縦の帯として並べ、帯の中にカードを上から積みます。帯の見出しには名前とカードの数が並びます
- 箱に `[limit: <数>]` を書くと、カードの数を `2/3` の形で出します。ボードは見出しの下に上限の数の目盛りを並べてカードの数だけ塗り、流れの線は空いた席を点線の受け口で示します
- `[order: none]` の箱は名前の下に「順番なし」のラベルを出し、カードに番号を付けません。ステップの中の `note <列>: <文字>` は名前の下に値のラベルを出し、同じ列の次の `note` まで残ります
- `line` でカードが前の列へ戻ると差し戻しになります。戻りの線と「差し戻し」のラベルを引き、カードに戻る印を付け、元の列に抜けた跡を点線で残します
- `:` の後ろに何も書かない `line <列>:` は、その列を空にします
- 流れの線は箱を1本の線の上の駅として並べ、カードを駅の下に積みます。`seal` と `open` と `pick` と `stamp` を描かないので、書くとエラーになります

スマホの幅では、ボードは帯を上から積んでカードを1行に2枚ずつ並べ、流れの線は線を図の左に縦に引きます。

```dragon
lineup 変更を本番へ出す流れ [shape: stations]

box 開発
box レビュー [color: violet]
box ステージング [color: amber, limit: 2]
box 本番 [color: green, order: none]

item ログイン, 検索

step レビューに出す
  say 2件の変更をレビューに出す。
  line レビュー: ログイン, 検索

step ステージングで確かめる
  say レビューを通した2件をステージングに載せる。ステージングは2件で埋まる。
  line ステージング: ログイン, 検索
  line レビュー:

step 問題が出たら差し戻す
  say 検索に問題が出たので開発へ差し戻し、ログインだけを本番へ出す。
  line 開発: 検索
  line 本番: ログイン
  line ステージング:
```

#### 担当表の層の見た目

`lineup <タイトル>` で始めると、列に並ぶカードをステップごとに追う担当表になります。
最初の行に `[shape: layers]` を足すと、箱を横の層として重ね、1件の頼みや取引が層を下りていく流れを描きます。

- 箱は書いた順に上から重なります。帯の左に層の名前と `note` の説明と層の番号が並びます。層は8つまで書け、層の間に矢印は描きません
- ステップの中の `line <層>: <カード>` はカードのいる層です。カードのいる帯を最も濃く描き、通った帯は光ったまま残ります
- `note <層>: <文字>` はその層の印で、層でした事や掛かった時間を書きます。同じ層の次の `note` まで残ります
- `note` を持つカードは、ラベルの2行目にその文字を出します
- 層の見た目は `[order: none]` と `role` と `seal` と `open` と `pick` と `stamp` を描かないので、書くとエラーになります

幅の狭い枠では、印とラベルを層の名前と説明の下に置きます。

```dragon
lineup L2の取引が確定するまで [shape: layers]

box wallet as ウォレット [note: 鍵で署名する, color: violet]
box l2 as L2 (ロールアップ) [note: 取引をまとめて縮める, color: amber]
box l1 as L1 (Ethereum) [note: 戻せなくなるまで待つ, color: green]

item 取引 [color: blue, note: 100 USDCを替える]

step ウォレットが署名する
  say 取引を持ち主の鍵で署名する。
  line wallet: 取引
  note wallet: 1秒で署名した

step L2がまとめる
  say L2がほかの取引とまとめ、数秒で結果を返す。
  line l2: 取引
  note l2: 2秒でまとめた

step L1で確定する
  say L1のブロックが確定すると、取引はもう戻せない。
  line l1: 取引
  note l1: 13分で確定した
```

#### 担当表の階段の見た目

最初の行に `[shape: stairs]` を足すと、層の見た目の層を、下の層ほど同じ幅だけ右へずらした階段に置きます。
層の見た目と同じ `box` と `item` と `line` と `note` の行で書き、層の見た目と同じ行を受け付けません。

- `box <ID> as <名前> [time: <長さ>]` はその層で掛かった時間で、数と単位 (`ms`、`s`、`min`、`h`、`d`) の組で書きます。`time` は全ての箱に書くか、どの箱にも書きません。時間の掛からない層は `0s` と書けます
- `time` を書いた図は、階段の右に経った時間の目盛りを置きます。数字は0から切りのよい間隔 (1、2、5に10の累乗を掛けた数) で、単位は箱に書いた中で一番大きい単位
- 目盛りの針はステップごとに、カードが下りた層までに経った時間 (その層の時間を含む) の所へ進み、`1分3秒` のようなラベルを添えます
- 層と層の間に、カードが歩く線は描きません

スマホの幅では、階段を幅いっぱいに描き、目盛りを図の下に横向きで置きます。

```dragon
lineup 動画が見られるようになるまで [shape: stairs]

box upload as 送る [note: 動画を置き場へ送る, color: violet, time: 40s]
box encode as 変換する [note: 画質ごとの動画に作り直す, color: amber, time: 3min]
box viewer as 見る人の端末 [note: 動画を再生する, color: green, time: 3s]

item 動画 [color: blue, note: 旅行の動画]

step 送る
  say 動画を端末から置き場へ送る。
  line upload: 動画

step 変換する
  say 置き場が動画を4つの画質に作り直す。
  line encode: 動画

step 再生する
  say 見る人の端末が再生を始める。
  line viewer: 動画
```

### シミュレーション図

`try <タイトル>` で始めると、読み手が値を打ち込み、ボタンを押して動かせるシミュレーション図になります。部品の行を最初のステップより前に上から並べて書くと、その順に上から積んで描きます。

- `route <ID>: <ノード> - <ノード> - ..., ... [from: <ノード>, to: <ノード>]` はネットワークです。送ったカードを `from` から `to` まで最短の道で運びます
- `queue <ID> [order: <項目>, accept: <名前>]` は待ち行列です。`order` の項目の値の高い順に上から並べます。`accept` を書くと、入力欄はその名前のカードだけをこの待ち行列へ送れ、ほかの名前では送るボタンを押せません。名前を2つ以上書く時は `accept: "<名前>, <名前>"` と囲みます。最初の項目に `choose` の行を書いた時は、`accept` の名前をその選択肢から選びます
- `chain <ID> [edit: <項目>]` はブロックの列です。ブロックは1つ前のブロックの `hash` を `prev` に持ち、`edit` を書くと読み手がブロックの中のカードのその項目を書き換えられます
- `log <ID> [all: <項目> = <値>, yes: <印>, no: <印>]` は記録の列です。ボタンがまとめたカードを番号の付いた記録に並べ、ブロックの列と違って `prev` と `hash` を持ちません。`all` を書くと、記録の中のカードのその項目が全てその値なら `yes` の印を、1つでも違えば `no` の印を記録に出します
- `ask <項目>, <項目>, ... [into: <待ち行列か項目>, via: <ネットワーク>]` は入力欄です。最初の項目の値がカードの名前になります。`into` に項目を書くと、送ったカードはその項目の値と同じIDの待ち行列へ入ります。その項目には `choose` の行を書き、`choose` の値ごとに同じIDの待ち行列を置きます
- `choose <項目>: <値>, <値>, ...` はその項目の選択肢です。読み手は値を打たずに、書いた順に並ぶ選択肢から選びます。最初の項目にも書け、ブロックの中のカードを書き換える項目も同じ選択肢から選びます
- `press <ID> [from: <待ち行列>, into: <ブロックの列か記録の列>, take: <件数>, at: <部品>]` はボタンです。待ち行列の上から `take` 件を新しいブロックか新しい記録へ移します。`from: "<待ち行列>, <待ち行列>"` と2つ以上の待ち行列を書くと、書いた順にそれぞれの上から `take` 件ずつを1つのブロックか記録にまとめ、どれかの待ち行列が `take` 件に満たない間は押せません。`take: "1, 2"` と待ち行列ごとの件数を `from` と同じ順に並べると、それぞれの待ち行列からその件数を取り出し、どれかがその件数に満たない間は押せません。`at` を書くとその部品の所に置き、書かなければ入力欄に置きます
- `side <部品>, <部品>, ...` は、枠が広い時にネットワークと待ち行列とブロックの列と記録の列のうち書いた部品を、書いた順に左から1つの行に並べます。待ち行列はカードが入る幅だけを取り、残りの幅をネットワークとブロックの列と記録の列に渡します。横に並べると文字が読める大きさより小さくなる枠では、この行がない時と同じく上から積みます
- `check <ノード>: <項目> <比べ方> <値> [no: <エラーの名前>, retry, into: <記録の列>]` はネットワークのノードのチェックです。ノードは `ask` の `via` のネットワークの最短の道のノードで、送ったカードは着いたノードのチェックを書いた順に確かめ、条件が成り立たない最初のチェックでそのノードに止まります。止まったカードはどの待ち行列にも入らず、`all` を持たない `into` の記録の列に、カードと止まったノードと `no` のエラーの名前と再試行できるかを持つ記録が1件増えます。比べ方は `>=`、`<=`、`>`、`<`、`==`、`!=`。値が数なら項目の値も数として比べ、数でない項目の値は通りません。数でない値は `==` と `!=` で文字として比べます。`retry` を書いたチェックの記録には「再試行できる」の印が、書かないチェックの記録には「直して送り直す」の印が付きます

カードは `item <ID> [<項目>: <値>]` で書きます。ステップの中の `line` で待ち行列の並びとブロックを書き、`ask <値>, ...` と `press <ID>` と `item <ID> [<項目>: <値>]` で書き手の例 (送る、作る、書き換える) を書きます。
再生の部品は最初のステップで止まって読み手を待ち、送るか押すか書き換えるたびにステップを1つ足して流します。画像と動画と印刷には書き手の例のステップを描きます。

```dragon
try トランザクションがブロックに入るまで

route ノードの網: あなた - node-1 - 作る人, あなた - node-2 - node-3 - 作る人 [from: あなた, to: 作る人]
queue メモリプール [order: 手数料]
chain 機械の列 [edit: 量]
ask 送り手, 宛先, 量, 手数料 [into: メモリプール, via: ノードの網]
choose 宛先: Bob, Carol, Dave, Erin
press ブロックを作る [from: メモリプール, into: 機械の列, take: 2]

item 他1 [宛先: Carol, 量: 3, 手数料: 7]
item 他2 [宛先: Dave, 量: 5, 手数料: 5]
item 他3 [宛先: Erin, 量: 2, 手数料: 4]

step トランザクションが並んで待つ
  say メモリプールのトランザクションは手数料の高い順に並ぶ。
  line 機械の列: 他1
  line メモリプール: 他2, 他3

step あなたが送る
  say あなたのトランザクションが網を伝わって作る人に届く。
  ask あなた, Bob, 5, 12

step ブロックを作る
  say 手数料の高い順に2件がブロック2に入り、prevにブロック1のhashを持つ。
  press ブロックを作る
```

#### 選べる図の場面の見た目

最初の行を `try <タイトル> [shape: scenes]` にすると、読み手が選んで送った場面のやり取りだけを書いた順に引き、最後にその場面の答えを出す図になります。
広い枠ではシーケンス図と同じ箱と矢印で描き、狭い枠では物のラベルとやり取りのラベルを縦に積んで描きます。

- `route` は1本の道を書きます。道のノード (2つから4つ) がやり取りする物になり、道の順に左から並びます
- `ask` の項目はID、場面、送り手、受け手、中身の5つをこの順に書き、場面の項目に `choose` の行を書きます
- やり取りごとに `item` を1つ書きます。送り手と受け手が同じ `item` はその物の注記になります
- 送り手と受け手を書かない `item` がその場面の答えになります。中身の最初の「。」までが答えの一文、残りが理由
- ステップの `ask` はやり取りの `item` の値をそのまま書きます。画像と印刷には最後のステップの場面を描きます

```dragon
try 返し方を比べる [shape: scenes]

route 頼む: 画面 - サーバ - 処理の係 [from: 画面, to: 処理の係]
queue やり取り
ask ID, 返し方, 送り手, 受け手, 中身 [into: やり取り, via: 頼む]
choose 返し方: その場で返す, 後で知らせる

item 返す1 [返し方: その場で返す, 送り手: 画面, 受け手: サーバ, 中身: 処理を頼む]
item 返す2 [返し方: その場で返す, 送り手: サーバ, 受け手: 画面, 中身: 結果を返す]
item 返すの答え [返し方: その場で返す, 中身: 画面は待つ。サーバが処理を終えてから返すためです。]
item 知らせる1 [返し方: 後で知らせる, 送り手: 画面, 受け手: サーバ, 中身: 処理を頼む]
item 知らせる2 [返し方: 後で知らせる, 送り手: 処理の係, 受け手: 画面, 中身: 終わったと知らせる]
item 知らせるの答え [返し方: 後で知らせる, 中身: 画面はすぐ進む。結果は後で届くためです。]

step 後で知らせると画面はすぐ進む
  say 処理の係が終わった時に知らせる。
  ask 知らせる2, 後で知らせる, 処理の係, 画面, 終わったと知らせる
```

#### シミュレーション図の舞台

舞台は、読み手が値を選んでボタンを押すと、選んだ値で成り立つ行だけがステップとして流れ、最後に答えの一文が出るシミュレーション図です。
部品の行を書かずに、`try` の後に `group` と `box` と `answer` の行を書くと舞台になります。

- `choose <項目>: <値> as <見せる文字>, <値> [not: <項目>, start: <値>]` は選ぶ項目です。`as` を書いた値は、選ぶ項目と読み替えた文字にその文字を出します。`not` に書いた項目と同じ値は選べず、同じ値を選ぶともう一方の項目が別の値に替わります。`start` は初めに選んでおく値
- `press <ボタンの文字> [keep]` は押すボタンです。`keep` を書くと押すたびに台帳の行を積み、「やり直す」のボタンで押す前に戻ります。書かなければ、値を選び直すと押す前に戻ります
- `wait <案内>` は、押す前に答えの項目に出す案内
- `group <帯の名前>` から `end` までの間の `box <ID> as <名前> [over: <上の文字>, note: <一言>, for: <値>, rows: <行の数>]` は帯に横に並べる箱です。`over` は名前の上の小さな文字、`note` は名前の下の一言、`for` はこの箱が受け持つ選ぶ値、`rows` は台帳に出す行の数で、古い行は「ほか n 行」に畳みます
- `name <ID>: <名前>` は箱の名前を替える行
- `step <ステップのタイトル>` の下には、ラベルが走る線 `<ID> -> <ID>, <ID>: <ラベルの文字>` と、台帳に行を足す `row <ID>, <ID>: <台帳の行>` と、状態の文字と色を替える `note <ID>, <ID>: <状態の文字> [color: <色>]` を書きます
- `answer <答えの一文> [tone: warn]` は最後のステップの終わりに出す答えで、字下げした `say` の行に理由を書きます。`tone: warn` の答えは黄で出します

どの行にも `[when: <項目> = <値> | <値>, <項目> != <値>]` を付けられ、全ての条件が成り立つ時だけ流れます。
文字の所の `{項目}` は選んだ値の文字に、IDの所の `{項目}` はその値を `for` に持つ箱に読み替わります。`{ほか}` は、`for` に書いた値のうちどの項目でも選ばれなかった値に読み替わり、IDの所ではその値を `for` に持つ箱になります。

```dragon
try 送金の中身は誰に見えるのか

choose 仕組み: canton as Canton Network, eth as Ethereum
choose 送り手: Alice, Bob, Carol
choose 送り先: Bob, Carol, Alice [not: 送り手, start: Carol]
press 送る [keep]
wait 値を選んで「送る」を押します

group ノード
  box A as Node A [for: Alice, rows: 4]
  box B as Node B [for: Bob, rows: 4]
  box C as Node C [for: Carol, rows: 4]
end
group Global Synchronizer
  box Sequencer [over: 運ぶ人, note: 順序を付けて運ぶ, rows: 4]
end

name Sequencer: ブロックの提案者 [when: 仕組み = eth]

step 送り手のノードが送る
  say {仕組み} で {送り手} が送る。
  {送り手} -> Sequencer: 暗号文 [when: 仕組み = canton]
  {送り手} -> Sequencer: 送金 [when: 仕組み = eth]

step 中身が届くノードの台帳に行が増える
  Sequencer -> {送り先}: View [when: 仕組み = canton]
  Sequencer -> A, B, C: 中身 [when: 仕組み = eth]
  row {送り手}, {送り先}: {送り手}→{送り先} 100 ドル [when: 仕組み = canton]
  row A, B, C: {送り手}→{送り先} 100 ドル [when: 仕組み = eth]
  note {ほか}: 何も届かない [color: slate, when: 仕組み = canton]

answer {送り手}→{送り先} の送金は {ほか} のノードに届きません [when: 仕組み = canton]
  say {送り手} と {送り先} のノードだけが中身を読みます。
answer {送り手}→{送り先} の送金は全てのノードが読めます [tone: warn, when: 仕組み = eth]
```

検査の場面は、届いた物を箱が開け、検査を書いた順に走らせ、どれかで落ちると応答が変わる舞台です。`group` と `step` の行を書かずに、帯の外に `box` の行を書き、`inspect` から `end` までに `test` の行を書きます。

- `inspect <ID>: <物> [from: <ID>, to: <ID>, key: <鍵の文字>, ok: <通った応答>, ng: <落ちた応答>, look: <見た目>]` は検査する箱と届く物です。`from` は物を送る箱、`to` は応答を受ける箱、`key` は物を開ける鍵の文字で、書くと開ける動きが入ります。`ok` と `ng` は全て通った時と1つでも落ちた時に返す応答の文字
- 字下げした `test <名前>: <説明> [fail: <項目> = <値>, why: <落ちた理由>]` は検査1つです。`fail` の条件が成り立つ時に落ち、`why` を読み出しと応答に出します
- `look` は見た目で、`circuit` (回路と信号)、`paper` (書類と判)、`iso` (立体の検査場) のどれか。書かなければ `circuit` で描きます。読み手は図の下の「回路」「書類」「立体」のボタンでも切り替えられます

```dragon
try どの検査が何を見つけるのか

choose 問題: none as 問題が無い, used as 入力のコントラクトが消費済み [start: used]
press 検査する

box Sequencer [note: 暗号のまま運ぶ]
box B as Node B [note: Bob を host する]
box Mediator [note: 応答を集める]

inspect B: View [from: Sequencer, to: Mediator, key: B の秘密鍵, ok: Approve, ng: Reject, look: paper]
  test conformance: Daml のロジックを再実行して結果を比べる
  test consistency: 入力のコントラクトがまだ active かを確かめる [fail: 問題 = used, why: 入力のコントラクトが消費済み]
end

answer 全ての検査が通り、ノードは Approve を返します [when: 問題 = none]
answer consistency の検査で落ち、ノードは Reject を返します [tone: warn, when: 問題 = used]
  say 消費済みのコントラクトは再び使えません。
```

### お金の流れ図

`pipe <タイトル>` で始めると、1つのトランザクションの中で、Contract の呼び出しと残高と記録の値がステップごとにどう動くかを追うお金の流れ図になります。
関係者は `box` で宣言します。送り手、Contract、トークンの Contract、口座のどれかは行から決まるので書きません。

- `hold <持ち主>: <量> <トークン>, <量> <トークン>` は最初のステップより前に書く残高で、`hold <持つ Contract>: <名前> <値>` は残高でない値です。トークンは `box usdc as USDC` のように宣言した関係者の名前で書き、ETH は宣言せずに書けます。量として読める名前と `[` を含む名前は `"` で囲みます
- `<呼ぶ者> -> <呼ばれる者>: <文字>` は呼び出し。`[value: <量> ETH]` で ETH を添えて送り、`[call: delegate]` で呼ばれた側の処理を借りて呼んだ側の値に書き、`[call: static]` は書き込めない呼び出しになります。`[fold]` を付けると内側のステップを1つの箱に畳み、押すと開きます
- `return <戻る者>: <値>` はいちばん内側で開いている呼び出しを閉じ、`revert <者>: <理由>` はその呼び出しを落として内側の変更だけを元へ戻します
- `move <トークンの Contract>: <量> <送り手> -> <受け手>` はトークンの管を通して残高を移し、`write <者>: <名前> <値>` は値のラベルを書き換えます
- `mint <トークンの Contract>: <量> -> <受け手>` は発行で受け手のタンクだけを増やし、`burn <トークンの Contract>: <量> <持ち主>` は焼却で持ち主のタンクだけを減らします。ゼロのアドレスを関係者として描きません
- NFT と ERC-1155は `#` の後をトークンの番号、前を数にして、`move art: #1 alice -> bob`、`move items: 2 #1 alice -> bob`、`mint art: #3 -> alice`、`hold alice: 5 #1 ITEMS` のように書きます。数を省くと1つで、番号ごとにタンクを持ちます。`#` の後に番号のない行はエラーとして止まります
- `check <者>: <左> <比べ方> <右>` は確認で、比べ方は `>=`、`<=`、`==`、`!=`、`>`、`<`。両側が数なら dragon が比べ、数でない確認は `[fail]` を書いた時だけ落ちます
- `emit <者>: <名前>(<引数>, ...)` はイベントで、`calc <者>: <入る値> -> <出る値>` は換算
- 最初のステップより前の `layout <形>` は、トークンの箱とタンクの置き方を選びます。`top` と `bottom` はトークンの箱を人の列の上か下に置き、`ledger`、`mesh`、`bus` はタンクをトークンごとの行に並べ、`auto` はトークンの箱が4つまでの図で `top` と `bottom` と箱の並びを試し、線の交わりが最も少ない形を選びます。置き場所は `box` と `hold` の行だけで決まるので、呼ぶ人や引数を替えても箱とタンクは動かず、呼び出しに関わらない人と箱は薄く描きます。トークンの箱がない図は人の上に箱とウォレットの高さを空けないので、呼び出しのラベルが出る図ではラベルの高さの分だけ人とタンクが下に来ます
- `gist <要点>` はそのステップの要点で、図の下のステップの矢印の後ろに要点のラベルを出します。お金の流れ図はステップの本文を図の下に出さないので、本文だけで伝えていた要点はここに書きます。1つのステップに1行まで書け、お金の流れ図でない図には書けません
- `box <トークン> as <名前> [note: <文字>]` は、トークンの箱の名前の下に出す文字です。書かない箱は `balanceOf` を描きます。`hold` の行で量の単位に名前を書いた箱にだけ書け、人の箱と契約の箱に書くとエラーで止まります

タンクの水位はトークンごとに量に比例して描きます。変更は一番外の呼び出しが戻るまで斜線の暫定で描き、戻ったステップで全て確定の緑に替わります。`revert` で戻した変更には赤の取り消しの印が付きます。

```dragon
pipe 1 ETHをUSDCに替える

box alice as Alice
box ex as Exchange
box old as OldPool
box pool as Pool
box usdc as USDC

hold alice: 1 ETH, 0 USDC
hold ex: 0 ETH
hold pool: 5000 USDC
hold ex: "swaps[alice]" 0

step AliceがExchangeに1 ETHを添えて頼む
  say 呼び出しに添えたETHは、呼んだ所で相手の槽へ移る。
  alice -> ex: swap [value: 1 ETH]

step 古いPoolは閉じている
  say 確かめた所で落ち、そこまでの変更が元へ戻る。
  ex -> old: swap
  check old: open == true [fail]
  revert old: 閉じている

step Poolの価格を読む
  say 書き込めない呼び出しで価格だけを読む。
  ex -> pool: price [call: static]
  return pool: 3200

step Poolに交換を任せる
  say 内側のステップは1つの箱にまとまり、押すと開く。
  ex -> pool: swap [fold]

step 払う量を計算する
  say 1 ETHが今の価格でいくらのUSDCになるかを計算する。
  calc pool: 1 ETH -> 3200 USDC

step USDCがAliceへ移る
  say USDCがPoolの残高を減らしてAliceに足す。
  pool -> usdc: transfer
  move usdc: 3200 pool -> alice
  emit usdc: Transfer(pool, alice, 3200)
  return usdc: true

step Poolが払った量を返す
  say 内側の呼び出しが戻っても、変更は暫定のまま。
  return pool: 3200 USDC

step 交換が終わる
  say Exchangeが記録を書いて戻り、ここで全ての変更が確定する。
  gist 一番外の呼び出しが戻った時に、全ての変更が確定する
  write ex: "swaps[alice]" 1
  emit ex: Swapped(alice, 3200)
  return ex: 3200 USDC
```

### グラフ

`chart <タイトル>` で始めると、項目どうしの大きさをステップごとに比べるグラフになります。見た目は最初の行に書きます。
`chart <タイトル> [shape: donut]` は項目ごとの割合をドーナツの弧の角度で描き、`chart <タイトル> [shape: bar]` は項目ごとの量を横棒の長さで描きます。

- `item <ID> as <名前> [color: <色>]` は最初のステップより前に書く比べる項目です。ドーナツは宣言した順に12時の向きから時計回りに弧を並べ、凡例に名前と整数に丸めた割合を出します。横棒は上から棒を並べ、棒の左に名前を出します。`color` を書かない項目には宣言した順に色を配り、項目は1つ以上、8個まで書けます
- `set <ID>: <値>` はステップの中に書く項目の値で、0以上の数を単位を付けずに書きます。`set` を書かない項目は前のステップの値を保ち、まだ値のない項目は弧も棒も出しません

ステップを送ると、弧と棒は前のステップの値から新しい値へ動きます。横棒は全てのステップで一番大きい値の棒を一番長くし、棒の端に値を出します。
見た目はステップごとに替えず、グラフには `box` と `group` と `strip` と線を書けません。

`chart <タイトル> [shape: funnel]` は段階ごとに数が減る様子をファネル図で描きます。段階を上から `item` で宣言し、段階ごとの数を `set` で書きます。
段階の棒は値を書いたステップで現れ、左端を揃えて、長さを最初の段階の値に比べて決めます。前の段階との差は薄い棒で残して去った数を書き、段階の数の右に前の段階に対する割合を出します。
最後のステップでは、最初の段階から最後の段階まで残った割合の行を足します。前の段階より大きい値と、どのステップにも値を書かない段階は、記法を読む時にエラーになります。

```dragon
chart 店で買うまでの人数 [shape: funnel]

item visit as 店を訪れた [color: blue]
item view as 商品を見た [color: violet]
item buy as 買った [color: green]

step 訪れる
  say 店のサイトを10,000人が訪れた。
  set visit: 10000

step 商品を見る
  say 商品の頁まで進んだのは4,200人だった。
  set view: 4200

step 買う
  say 買ったのは380人だった。
  set buy: 380
```

`chart <タイトル> [shape: dots]` は件数を点の数で数えて見せます。
最初のステップの前から全体の箱に空の点を並べ、項目に件数を書いたステップで、その件数の分の点が箱から項目の群れへ寄ります。
1点が何件かは、点が100個ほどになる数 (1か2か5に10の累乗を掛けた数) を図が選び、箱の上に全体の件数と並べて出します。
最初の行を `chart <タイトル> [shape: dots, unit: <数>]` と書くと1点の件数を決められ、1つのステップで点が200個を超える値は記法を読む時にエラーになります。
ドーナツと横棒と点で数える見た目は、ステップの中の `set none: <数>` でどの項目にも入らない数を書けます。
点で数える見た目ではその点が灰色のまま箱に残り、ドーナツと横棒では項目の後ろに灰色の弧か棒で描きます。ファネル図と折れ線は `set none` を受け付けません。

```dragon
chart 1,000人に聞いた端末 [shape: dots]

item i as iPhone
item a as Android
item w as Windows
item m as Mac

step iPhone
  say いちばんよく使う端末がiPhoneの人は412人で、点41個になる。
  set i: 412

step Android
  say Androidの人は287人で、iPhoneの次に多い。
  set a: 287

step Windows
  say Windowsのパソコンの人は158人だった。
  set w: 158

step Mac
  say Macの人は93人で、点9個になる。
  set m: 93

step どれも使わない
  say どれも使わない50人は、点が灰色のまま全体の箱に残る。
  set none: 50
```

`chart <タイトル> [shape: line]` は時間につれて量がどう変わったかを折れ線で描きます。
`item` の行が色の違う1本の線になって図の上の凡例に名前が出て、`step` の行が時間の軸の点の1つになり、ステップのタイトルが横の軸の名前になります。
`set <ID>: <値>` はそのステップの項目の値で、`set` を書かないステップは前のステップの値を保ちます。
縦の軸は0から、一番大きい値を1か2か2.5か5に10の累乗を掛けた刻みで切り上げた上端までにします。
ステップを送ると、線が前のステップの点から新しいステップの点へ伸び、そのステップの値が点の近くの線に掛からない所に出ます。
ステップは2つ以上書き、どのステップにも値を書かない項目と `set none` は記法を読む時にエラーになります。

```dragon
chart ベーカリーの1週間の売り上げ (円) [shape: line]

item shop as 店頭 [color: amber]
item online as 通販 [color: blue]

step 月
  say 週の初めは、店頭が42,000円、通販が12,000円だった。
  set shop: 42000
  set online: 12000

step 火
  say 雨の火曜は、店頭が38,000円に減り、通販が15,000円に増えた。
  set shop: 38000
  set online: 15000

step 水
  say 水曜は、店頭が45,000円に戻った。
  set shop: 45000
```

```dragon
chart 窓口ごとの問い合わせの件数 [shape: bar]

item mail as メール [color: blue]
item chat as チャット [color: green]
item phone as 電話 [color: amber]

step 4月
  say 問い合わせの多くはメールで来る。
  set mail: 120
  set phone: 64

step 5月
  say チャットの窓口を開き、電話が減る。
  set mail: 104
  set chat: 38
  set phone: 58
```

### フロー図

`flow <タイトル>` で始めると、手順を上から下へ追い、判断で道が分かれるフロー図になります。
ステップが通る箱と判断は、線が初めてたどり着く順に上から下へ1列に並び、判断がほかへ送る道は判断の右へ出ます。

- `box <ID> as <名前>` は手順の1つ
- `choice <ID> as <問い>` は判断で、問いを中に書いたひし形になります。長い問いは助詞か空白の後で2行に折ります。判断から出る線の名前が答えになり、出る道は2つまで
- 始まりの印から出る線は送る側に `start`、終わりの印へ入る線は受ける側に `finish` と書きます
- 最初の `step` より前に書いた線は今回は通らない道で、点線で残ります。ステップの線が1本もたどり着かない箱は縁が点線になり、名前も薄い色で書きます
- ステップで動く線は青く引かれ、その上を点が走って着くと消えます。通り終えた線は濃い色で残り、点が着いた判断は琥珀の薄い色で塗られます。`carry` と `tag` を書かない線では、手紙の代わりにこの点が走ります

```dragon
flow ログインの判断

box input as 入力
choice pw as パスワードは正しい？
choice otp as 2FAは正しい？
box done as ログイン [color: blue]
box err as エラーを出す [color: rose]

pw -> err: いいえ
otp -> err: いいえ

step 入力する
  say 利用者がIDとパスワードを入れる。
  start -> input

step パスワードを確かめる
  say サーバーがパスワードを照らし合わせる。
  input -> pw: 送る

step 2FAを確かめる
  say パスワードが合ったので、2FAのコードを確かめる。
  pw -> otp: はい

step ログインする
  say コードも合い、ログインが済む。「いいえ」の道は点線のまま残る。
  otp -> done: はい
  done -> finish
```

### 循環図

`cycle <タイトル>` で始めると、同じ手順を何度も回る流れをステップごとに追う循環図になります。
手順は書いた順に輪の真上から右回りに並び、隣どうしを弧の矢印で結びます。

- `box <ID> as <名前>` は輪の上の手順で、最初の `step` より前に書きます。手順は2つから8つまで書けます
- ステップの中の `<ID> -> <ID> [tag: <文字>]` は輪の次の手順への線です。そのステップでラベルが弧に沿って次の手順へ走り、走った弧と矢じりは受ける側の手順の色で光ったまま残ります
- 最後の手順から最初の手順への線も次の手順への線で、そこから次の回に入ります。1つ飛ばす線、逆回りの線、同じ手順へ戻る線と、`: <名前>` を付けた線はエラーで止まります。`act` と `group` の行も書けません
- ステップの番号は、そのステップでラベルが着いた手順の箱の横に出ます。線のないステップは、前のステップの手順の箱の横に出ます
- `strip <タイトル>: <項目>, <項目>` を書くと、輪の真ん中に帯のタイトルと項目の値が出ます。ステップの中の `set <項目>: <値>` で値が入れ替わります。最初の項目の値は大きく、2つ目からの項目の値は小さく出て、項目の名前は出ません。最初に書いた後で変わった値は、変わったステップの間だけそのステップの手順の色で出ます

```dragon
cycle 週の振り返り

box plan as 決める [note: 週の初め, color: blue]
box work as 進める [note: 毎日, color: green]
box look as 振り返る [note: 週の終わり, color: amber]

strip 週: 回, 曜日

step 決める
  say 週の初めに、その週にやることを決める。
  set 回: 第1週
  set 曜日: 月曜

step 進める
  say 決めたことを毎日進める。
  plan -> work [tag: やること]
  set 曜日: 火曜から木曜

step 振り返る
  say 週の終わりに、進んだことと残ったことを振り返る。
  work -> look [tag: 進み]
  set 曜日: 金曜

step 次の週へ
  say 残ったことを持って、次の週の決めることへ戻る。
  look -> plan [tag: 残り]
  set 回: 第2週
  set 曜日: 月曜
```

`cycle <タイトル> [shape: clock]` と書くと、手順を輪の代わりに時計の文字盤に置きます。

- 手順の `box` には `[time: 25min]` の形で手順の長さを書きます。長さは0でない数と単位 (`ms`、`s`、`min`、`h`、`d`) の組で、どの手順にも書きます。手順は12時から右回りに、長さに合わせた弧で並びます
- 文字盤の外の目盛りには、書いた中で一番大きい単位で0から切りのよい間隔の数字が出ます。針は1本で、ステップごとにそのステップの手順の弧の始まりを指し、線のラベルは針の先に乗って走ります
- その回 (針が12時を越えるまで) に入った手順の弧は、手順の色で光ったまま残ります
- `[shape: clock, turn: left]` と書くと文字盤が左回りになります。`turn` は `[shape: clock]` の図にだけ書けます
- スマホの幅では、文字盤の外に手順の名前の代わりに手順の番号が出て、番号と名前と長さの一覧が文字盤の下に並びます

```dragon
cycle 集中と休みの時間割 [shape: clock]

box focus as 集中する [time: 25min, color: blue]
box short as 短く休む [time: 5min, color: green]
box review as 振り返る [time: 10min, color: amber]
box long as 長く休む [time: 20min, color: rose]

strip 時間割: 回, 集中した時間

step 集中を始める
  say 通知を切り、手元の作業に25分集中する。
  set 回: 1回目
  set 集中した時間: 0分

step 短く休む
  say 25分たったら手を止め、5分だけ立って体を伸ばす。
  focus -> short [tag: 25分]
  set 集中した時間: 25分

step 振り返る
  say 休みを終えたら、進んだ所と詰まった所を10分で書き出す。
  short -> review

step 長く休む
  say 書き出したら、20分しっかり休んで頭を空ける。
  review -> long [tag: メモ]

step 次の回へ
  say 休みを終えて、2回目の集中を始める。
  long -> focus
  set 回: 2回目
```

`cycle <タイトル> [shape: band]` と書くと、輪を開いた帯に手順を左から右へ並べます。

- 手順は書いた順に等しい幅の山形で並びます。名前は山形の下に、ステップの番号は山形の上に出ます
- どの `box` にも `[time: <長さ>]` を書くと、帯の上に手順の始まる時刻の目盛りが0から出ます。目盛りの文字は、どの時刻も整数か小数1桁で書ける一番大きい単位で書きます。長さはどの手順にも書くか、どの手順にも書きません
- 回ごとに帯が1本ずつ上から下へ積まれ、まだ来ていない回の帯は薄く出ます。帯の頭には値の一覧のタイトルと、その回の項目の値が出ます
- 線のラベルは帯の真ん中を山形から次の山形へ走り、着いた山形は光ったまま残ります。最後の手順から最初の手順への線のラベルは、右の端から下の回の帯の左の端へ戻る矢印をたどります
- `turn` は `[shape: band]` の図には書けません
- スマホの幅では山形が縮んで中に手順の番号が出て、番号と名前と長さの一覧が帯の下に並びます

```dragon
cycle 畑の1年 [shape: band]

box sow as 種をまく [time: 60d, color: green]
box grow as 育てる [time: 120d, color: blue]
box harvest as 収穫する [time: 60d, color: amber]
box rest as 土を休める [time: 120d, color: slate]

strip 畑: 年, 季節

step 種をまく
  say 春に土を耕し、畑へ種をまく。
  set 年: 1年目
  set 季節: 春

step 育てる
  say 芽が出たら、夏の間は水をやって苗を育てる。
  sow -> grow [tag: 苗]
  set 季節: 夏

step 収穫する
  say 秋に実った作物を収穫する。
  grow -> harvest [tag: 実]
  set 季節: 秋

step 土を休める
  say 収穫を終えた畑に堆肥をまき、冬の間は土を休める。
  harvest -> rest [tag: 堆肥]
  set 季節: 冬

step 2年目へ
  say 春が来たら、休めた土にまた種をまく。
  rest -> sow [tag: 種]
  set 年: 2年目
  set 季節: 春

step 2年目も育てる
  say 2年目も、芽が出た苗を夏の間に育てる。
  sow -> grow [tag: 苗]
  set 季節: 夏
```

### マインドマップ

`mind <タイトル>` で始めると、真ん中のタイトルから枝を広げて考えを書き出していくマインドマップになります。
枝は書いた順に左上から右回りに伸び (4つなら左上、右上、右下、左下)、枝の葉は枝の外側に縦に並びます。

- ステップの中の `idea <ID> as <名前>` は真ん中のタイトルです。`of` のない考えは1つだけ書け、2つ目を書いた時と1つも書かない時はエラーで止まります
- ステップの中の `idea <ID> as <名前> of <親>` は親に繋がる考えです。タイトルに繋げると枝、枝に繋げると葉になります。考えはタイトル、枝、葉の3階層まで書け、4階層目と、まだ書いていない親はエラーで止まります
- `as <名前>` は省け、省くとIDが名前として出ます。単語の `of` を含む名前は `"` で囲みます
- `[color: <色>]` で考えの色を決めます。色を書かない枝には、ほかの枝が使っていない色が書いた順に付き、葉は枝の色を引き継ぎます
- 考えと線は初めから薄く出ていて、書いたステップで濃くなります。親からの線はそのステップで親の側から引かれ、ステップの番号はそのステップの最初の考えの横に出ます
- `box`、`strip`、箱どうしの線、`act` の行は書けません

```dragon
mind 勉強会の準備

step 題を置く
  say 準備することを真ん中に置く。
  idea meetup as 勉強会

step 話の枝
  say 話す中身を枝に出し、話の組み立てを葉に書き出す。
  idea talk as 話すこと of meetup [color: blue]
  idea intro as はじめの5分 of talk
  idea demo as 動かして見せる of talk

step 場所の枝
  say 場所も同じく枝と葉にする。
  idea room as 場所 of meetup
  idea seats as 席の数 of room
  idea screen as 映す画面 of room
```

### ER図

`er <タイトル>` で始めると、1つの値がどの表のどの行をたどるかをステップごとに追うER図になります。
表は書いた順に左から右へ横1列に並び、結びを書いた項目の行から、指した項目の行へ線を引きます。

- `table <ID> as <名前>` は表で、最初の `step` より前に書きます。次の `table` の行までの `field <名前>: <値>` の行がその表の項目になります。表は1つから6つまで書け、`[color: <色>]` で表の色を決めます
- 項目の `[key]` は鍵の印 (PK) で、`field <名前>: <値> [ref: <表>.<項目>]` は別の表の項目への結び (FK) になります。結びを書いた項目が何件もの側で線の端に三つ叉が付き、指した項目が1件の側で縦の棒が付きます。ない表かない項目を指すとエラーで止まります
- ステップの中の `pick <表>.<項目>` はそのステップで行と表の枠を光らせ、表の枠は後のステップでも細く色を残します
- `<表>.<項目> -> <表>.<項目> [tag: <値>]` は結んだ項目どうしの線に沿って値のラベルを走らせ、ラベルは線の真ん中で止まります。結んでいない項目どうしの線と、`: <名前>` を付けた線はエラーで止まります
- `set <表>.<項目>: <値>` はそのステップから項目の値を書き換えます。`note <表>.<項目>: <文>` はそのステップから表の下に式のラベルを出し、同じ表のラベルは下へ積みます
- ステップの番号は、そのステップで行を選んだ表の見出しの右に出ます

```dragon
er 注文から客を引く

table users as 客
  field id: U-7 [key]
  field 名前: 田中
  field 注文の数: 2

table orders as 注文
  field id: O-41 [key]
  field 客id: U-7 [ref: users.id]
  field 金額: 1200円

step 注文を引く
  say 注文O-41の行を引く。
  pick orders.id

step 客を辿る
  say 注文の客idを結びに沿って辿り、客U-7の田中さんの行を引く。
  orders.客id -> users.id [tag: U-7]
  pick users.id

step 数を増やす
  say 田中さんの注文の数を1つ増やす。
  note users.注文の数: 2 + 1 = 3
  set users.注文の数: 3
  pick users.注文の数
```

### 4象限マトリクス

`matrix <タイトル>` で始めると、2つの物差しで課題を4つのマスにステップごとに分ける4象限マトリクスになります。
横の軸はマスの下を左から右へ、縦の軸はマスの左を下から上へ引き、課題はステップで置かれるまでマスの左の一覧に並びます。

- `axis <名前> [from: <小さい側>, to: <大きい側>]` は軸で、最初の `step` より前に横の軸、縦の軸の順に書きます。軸の名前と両端の文字は矢印の外に出ます。軸が2本でない図はエラーで止まります
- `box <ID> as <名前>` はマスで、ちょうど4つ書きます。書いた順に左上、右上、左下、右下に並び、名前はマスの左上に出ます。マスが4つでない図はエラーで止まります
- `item <ID> as <名前>` は分ける課題で、最初の `step` より前に書きます。課題は「まだ置いていない」の一覧に書いた順に並びます
- ステップの中の `line <マス>: <課題>, <課題>` は課題をマスへ置きます。そのステップでカードが一覧からマスへ滑り、マスが光ります。置いたカードは後のステップで別のマスへ置き直すまで残ります。ないマスか課題と、1行に同じ課題を2度書いた行はエラーで止まります
- `as <名前>` を省くとIDがそのまま名前になります。箱どうしの線と `strip` の行は書けません
- `item <ID> as <名前> [x: <横>, y: <縦>]` は課題に0から10の点数を小数1桁まで書きます。ステップの中の `line: <課題>` はマスを書かずに、点数から決まるマスへ課題を置き、軸ごとに5以上を大きい側に数えます。点数を持つ課題を `line <マス>: <課題>` で置く行は、点数のマスと同じ時だけ読みます。0から10の外の点数と、片方だけの点数はエラーで止まります
- 軸の行に `reverse: yes` を足して `axis <名前> [from: <小さい側>, to: <大きい側>, reverse: yes]` と書くと、その軸は大きい値を左か下に置き、矢印の先も左か下になります
- 最初の行を `matrix <タイトル> [shape: scatter]` にすると、カードを動かす代わりに課題を点数どおりの所の点で打ちます。0から10の目盛りの軸の左に課題と点数の表が並び、課題を打ったステップに両方の軸から点まで線を引いて点数を出し、点が入ったマスを光らせます。同じ点数の課題は1つの点にまとめます。`[shape: scatter, table: none]` で表を出さず、狭い枠では表を上に、点の図を下に積みます
- 打ったステップの軸の点数のラベルが、その時に見える点の名前に触れる時は、そのステップだけ縦の軸のラベルを軸の左へ、横の軸のラベルを軸の下へ出し、端を軸の線に付けます。点の名前は動かさず、ラベルの大きさも変えません

```dragon
matrix 仕事を手間と効き目で分ける

axis 手間 [from: 小さい, to: 大きい]
axis 効き目 [from: 小さい, to: 大きい]

box now as 今やる
box plan as 計画する
box spare as 手が空いたら
box drop as やらない

item login as ログインを速く
item pay as 決済を足す
item word as 文言の直し

step 並べる
  say 仕事を左に並べる。

step 今やる
  say 手間が小さく効き目の大きい仕事を先にやる。
  line now: login

step 残りを分ける
  say 残りを手間と効き目で分ける。
  line plan: pay
  line spare: word
```

```dragon
matrix 仕事を点数で打つ [shape: scatter]

axis 手間 [from: 小さい, to: 大きい]
axis 効き目 [from: 小さい, to: 大きい]

box now as 今やる
box plan as 計画する
box spare as 手が空いたら
box drop as やらない

item login as ログインを速く [x: 2, y: 8]
item pay as 決済を足す [x: 8, y: 7.5]
item word as 文言の直し [x: 3, y: 3]

step 並べる
  say 仕事と点数を左の表に並べる。

step ログイン
  say 手間が小さく効き目の大きい仕事を打つ。
  line: login

step 決済
  say 効き目も手間も大きい仕事を打つ。
  line: pay

step 文言
  say 手間も効き目も小さい仕事を打つ。
  line: word
```

### ベン図

`venn <タイトル>` で始めると、2つか3つの集まりを円で重ね、どの部分に何件入るかをステップごとに数えるベン図になります。
集まりが2つなら左右に、3つなら左上と右上と下に円を置きます。

- `item <ID> as <名前>` は集まりで、最初の `step` より前に書きます。集まりは2つか3つ書け、`[color: <色>]` で円の色を決めます
- ステップの中の `set <ID>: <数>` は集まりの全体の数を書きます。円は初めて数を書いたステップで現れ、円の外に名前と全体の数を出します
- `set <ID> & <ID>: <数>` は重なりの数を書き、そのステップで重なりの部分を光らせて数のラベルを出します。重なりの数が重なる集まりのどれかの数より大きいとエラーで止まります
- 部分の中には、全体と重なりの数から出したそれぞれだけの数が出ます。要る数が揃うまで、その部分には数を出しません
- `set none: <数>` はどれにも入らない数を書き、そのステップから円を囲む枠の中に出します。ほかの種類の図では `none` を今までどおり箱のIDとして読みます
- 最初の行に `[shape: dots]` を足すと、円の代わりに点で数える見た目になります。集まりごとの群れと重なりの群れへ点が寄り、2つ以上に入る点は入る集まりの色の扇形で塗ります。`[shape: dots, unit: <数>]` と書くと1点の件数を決められます。
- ステップの番号は、そのステップで現れた円の名前の隣か、そのステップで光らせた部分の数の下に出ます

```dragon
venn 朝と夜に走る人

item morning as 朝に走る
item night as 夜に走る

step 朝
  say 朝に走る人は30人いる。
  set morning: 30

step 夜と両方
  say 夜に走る人は20人で、そのうち5人は朝も走る。
  set night: 20
  set morning & night: 5

step どちらでもない
  say どちらにも走らない人は12人いる。
  set none: 12
```

### サンキー図

`sankey <タイトル>` で始めると、1つの量がどこへどれだけ分かれるかを、量に比べた幅の帯でステップごとに追うサンキー図になります。
入る線のない箱が左の列に並び、行き先は出どころの右の列に並びます。

- `box <ID> as <名前>` は出どころか行き先で、最初の `step` より前に書きます。`[color: <色>]` は棒と、その箱へ入る帯の色になり、箱に `note` と `icon` と `link` は書けません
- ステップの中の `<出どころ> -> <行き先>: <量>` は、そのステップで出どころの棒から行き先の棒へ帯を伸ばし、量のラベルを帯に渡らせます。線の名前の初めの数が量で、`40%` は 40、`1,200円` は1200と読みます
- 帯の幅は出どころの棒のうちその量が占める割合の分で、出どころの棒の上から書いた順に積みます。行き先の棒は、帯が着くたびにその分だけ伸びます
- 出どころのない箱の量は出る量の和で、行き先の量は入る量の和になります。1つの図の量は同じ単位で書きます
- 線の名前が数で始まらない線、流れをたどると元の箱へ戻る線、入る量より出る量の和が大きい箱はエラーで止まります
- 量のラベルは線の名前を出すので、線に `tag` と `carry` と `side` は書けません。`group` と `strip` と `act` と `note` と `set` の行も書けません
- ステップの番号は、そのステップで帯が着いた最初の行き先の右に出ます

```dragon
sankey お小遣いの使い道

box pay as お小遣い1万円 [color: slate]
box food as 食べる [color: amber]
box save as 貯める [color: green]
box fun as 遊ぶ [color: rose]

step 受け取る
  say 1か月のお小遣いは1万円。

step 食べる分
  say 半分の5,000円を食べる分に回す。
  pay -> food: 5,000円

step 残り
  say 3,000円を貯めて、2,000円で遊ぶ。
  pay -> save: 3,000円
  pay -> fun: 2,000円
```

`sankey <タイトル> [shape: rows]` と書くと、ステップごとに図の幅いっぱいの帯を1行ずつ上から積むステップごとの帯の見た目になります。

- 箱とステップと線の書き方は帯の図と同じで、行はステップの数だけ上から積まれます。各行はそのステップまでの線で分かれた四角に分かれ、四角の幅は出どころのない箱の量の和に比べた量になります
- 線を読むたびに、出どころの四角の幅の内の左から、行き先の四角を書いた順に切り出します。出どころのない箱のまだ分けていない残りは、灰色の帯に `残り16時間` の形で出ます
- そのステップで新しく分かれた四角と最後の行の四角に名前と量が出て、前のステップから続いている四角は文字を出さない薄い帯になります
- 上の行から下りる帯と量のラベルは、そのステップで新しく分かれた四角にだけ引きます
- 同じステップの量のラベルがスマホの幅のように狭い枠で重なる時は、後のラベルを1段上で止め、そのステップの上の下りる帯の間をラベル1段分伸ばします。ラベルの大きさは変えず、ラベルは自分の四角の真上に残ります
- 名前が四角に入らない時は四角に量だけを書き、その行の帯の下に色の印と名前が並びます。スマホの幅でも帯は幅いっぱいのまま

```dragon
sankey 1日の使い方 [shape: rows]

box day as 1日 [color: slate]
box sleep as 寝る [color: blue]
box awake as 起きている [color: amber]
box work as 仕事 [color: violet]
box free as 自由な時間 [color: rose]

step 1日
  say 1日は24時間。

step 寝る
  say 8時間を寝る。
  day -> sleep: 8時間

step 起きている
  say 残りの16時間は起きている。
  day -> awake: 16時間

step 分ける
  say 起きている時間を仕事と自由な時間に分ける。
  awake -> work: 10時間
  awake -> free: 6時間
```

`sankey <タイトル> [shape: treemap]` と書くと、全量を1つの四角にしてステップごとに量の面積に割る、面積で割る四角の見た目になります。

- 箱とステップと線の書き方は帯の図と同じです。出どころのない箱が全量の四角になり、ステップごとに切る線を引いて行き先の四角を切り出します。四角の面積は出どころのない箱の量の和に比べた量になります
- まだ分けていない残りは長い辺を量の割合で切ります。同じステップに同じ出どころから書いた線は、線の量の和の帯を1つ切り出し、帯の中を線を書いた順に分けます
- 出どころのない箱のまだ分けていない残りは、灰色の四角に `残り48GB` の形で出ます
- 行き先の四角をさらに分けると、四角の枠と名前のラベルが残り、ラベルの下の内側が子の四角に分かれます
- 四角には名前と量が出て、量のラベルは出ません。名前が四角に入らない時は四角に量だけを書き、図の四角の下に色の印と名前が並びます

```dragon
sankey スマホの保存領域 [shape: treemap]

box all as 保存領域 [color: slate]
box photo as 写真 [color: blue]
box app as アプリ [color: green]
box game as 遊び [color: rose]
box work as 仕事 [color: blue]

step 保存領域
  say 保存領域は128GB。

step 写真とアプリ
  say 写真が48GB、アプリが32GBを使う。
  all -> photo: 48GB
  all -> app: 32GB

step アプリの内訳
  say アプリの32GBを遊びと仕事に分ける。
  app -> game: 20GB
  app -> work: 12GB
```

### 受け渡し図

`cards <タイトル>`で始めると、持ち主ごとの縦の列にカードを積み、ステップでカードができ、消え、動き、断られる様子を追う受け渡し図になります。
列は`box`を書いた順に左から並び、列の中はカードを作った順に上から積みます。

- `box <ID> as <名前>`は持ち主の列で、最初の`step`より前に書きます。`[note: <説明>]`は名前の脇の説明、`[mark: <印の言葉>]`はその列で出す印の言葉になります。箱に`color`と`icon`と`link`は書けません
- `item <ID> as <名前> in <列>, <列> [amount: <量>]`はカードで、`in`に書いた全ての列に写しが1枚ずつ載ります。量は`1000 USDC`のように数と単位で書き、`,`を含む量は`"`で囲みます
- `[total: none]`のカードは量をカードに出しますが、列の合計に足しません。合計に足すカードがない図は、列の下の合計の帯を描きません。`[mark: <列>]`は印を出す列を選び、選ぶ列は`mark`の言葉を持ちます。`mark`はカードの行でだけ繰り返せます
- 最初の`step`より前のカードは初めからあります。ステップの中の`item`はそのステップでカードを作り、緑の縁と「できた」のラベルを出します
- ステップの中であるカードの`item <ID> in <列>`を書くと、カードがその列へ動きます。動かす行に名前と設定は書けません
- `delete <カード>`はカードを消し線で残し、列の合計から外します。消したカードは後のステップでも消し線のまま残ります
- `refuse <カードか列>: <理由>`は何も変えずに、断られたラベルと理由のラベルを出します。ラベルは、カードを呼んだ列 (呼び出しがなければカードが載る最初の列) か、断られた列のカードの下に出ます
- `<列> -> <カード>: <名前>`の線は、列の見出しからカードへの呼び出しになります。線に`tag`と`carry`と`side`は書けません。`group`と`strip`と`act`と`note`と`set`の行も書けません
- 列の下の帯に、列ごとの合計が単位ごとに出ます。ステップで変わった合計は、前の量を消し線で添えます

```dragon
cards 証書で100 USDCを送る

box alice as Alice [note: 送る人]
box bob as Bob [note: 受け取る人]
box usdc as USDCの台帳 [mark: 署名]

item n1 as 証書#1 in alice, usdc [amount: 1000 USDC, mark: usdc]
item n2 as 証書#2 in bob, usdc [amount: 200 USDC, mark: usdc]

step AliceがBobへ100を送る
  say 証書#1を使い切り、新しい証書2枚に替わる。
  alice -> n1: 100を送る
  delete n1
  item n3 as 証書#3 in alice, usdc [amount: 900 USDC, mark: usdc]
  item n4 as 証書#4 in bob, usdc [amount: 100 USDC, mark: usdc]

step Bobが500を送ろうとする
  say 証書の額が足りないので、何も変わらない。
  bob -> n2: 500を送る
  refuse n2: 残高が足りない
```

### 割り当て図

`stock <タイトル>`で始めると、割り当て図になります。
出来事が集まりの中の物を使い切り、新しい物を作る様子をステップごとに描きます。

- `pool <ID> as <名前>`は集まりで、最初の`step`より前に書きます
- `item <ID> as <名前> in <集まり> [amount: <数> <単位>]`は集まりに入る物
- `event <ID> as <名前>`は出来事
- ステップの中の`use <出来事>: <物>, <物>`は物を使い切ります
- ステップの中の`make <出来事>: <ID> as <名前> [amount: <数> <単位>]`は物を作ります

```dragon
stock 取引でUTXOの集合が変わる

pool utxo as UTXOの集合

item a as a1f3:0 in utxo [amount: 0.5 BTC]
item b as c9d2:1 in utxo [amount: 0.3 BTC]

event tx as 取引b7c2

step 使って作る
  say 取引が2つの出力を使い、新しい出力を作る。
  use tx: a, b
  make tx: c as b7c2:0 [amount: 0.8 BTC]
```

### 対比図

`pairs <タイトル>`で始めると、対比図になります。
2つの仕組みの部品を列に並べ、同じ役を持つ部品を線で結びます。

- `side <ID> as <名前>`は列で、最初の`step`より前に2つ書きます
- `part <ID> as <名前> in <列>`は列に置く部品
- ステップの中の`pair <左の部品> = <右の部品>: <共通点>`は2つの部品を結びます
- ステップの中の`differ <名前> [left: <文>, right: <文>, of: <左の部品>]`は2つの仕組みの違いを示します

```dragon
pairs SQLとNoSQLの用語

side sql as SQL
side nosql as NoSQL

part table as テーブル in sql
part collection as コレクション in nosql

step テーブルとコレクション
  say どちらも同じ種類のレコードを集める。
  pair table = collection: 同じ種類のレコードの集まり
```

### 購入を試す図

`checkout <タイトル>` で始めると購入を試す図になります。読む人が条件を変えられる購入の模型で、関係者、注文の流れ、商品、配送、予算、承認、支払い、注文、場面のブロックは [`src/checkout/README.md`](https://github.com/cardene777/dragon/blob/main/packages/dragon/src/checkout/README.md) に書いてあります。見本は `examples/purchase-*.dragon` のファイルです。

### 判定表

`judge <タイトル>`で始めると、例を行に、規則を列に並べ、規則を左から1列ずつ照らして✓と✕を出してから、行ごとに判定を出す判定表になります。
表は文字を縮めないHTMLの表で描き、枠の幅に収まらない時は表を横に送れて、例の列が左に留まります。

- `rule <ID> as <名前> [value: <値>, note: <説明>]`は列の規則で、最初の`case`より前に書きます。見出しに番号と名前と値が出ます。`note`は見出しに出ず、表の下に番号と名前と一緒に並びます
- `case <名前> [note: <説明>]`は行の例で、書いた順に上から並びます。`note`の文字は例の名前の下に出ます
- 例の下の`fail <規則>: <外れた値>`は、その例が外れる規則を書きます。書いた規則のセルだけが✕と外れた値になり、書かない規則のセルは✓になります。dragonは値を比べません
- 外れる規則を持つ例の判定は「止める」、外れる規則を持たない例の判定は「通す」になります。どの規則で止まったかは✕のセルで読みます
- `fail`の行に`[stop]`を書くと、その例の後の列のセルは照らさず「—」になります
- 1行目に`[note: pop]`を書くと、規則と例の`note`を表に描かず、押すと出るラベルで見せます。`note`を持つ規則の見出しと例の名前のすぐ右に丸いiの印が付き、そのセルを押すとすぐ下に`note`の全文のラベルが開きます。`note`を持つ規則と例の行には`[example: <例>]`も書け、ラベルの下の灰色の帯になります。ラベルはラベルの外か閉じるのアイコンを押すか、ステップを送るか、表を横に送ると閉じ、印刷すると表の下に全てのラベルが並びます
- 1行目に`[pass: <言葉>, block: <言葉>]`を書くと判定の言葉が替わります。書かない時は「通す」と「止める」で、英語のページでは`pass`と`block`になります
- 説明のページ (`layout: guide`) では、例の行に`[scene: <場面の名前>]`を書くと、名前のセルより右を押した時に、同じ問い (`###`) の節の場面の図がその場面を1ステップ目から止まるステップまで1ステップずつ追って止まり、止まる理由を出します。押した行には印が付き、場面の図が画面の外にある時は図まで移ります。並べる見せ方の場面の図では、ほかの場面を薄くして全ての場面を同じステップまで進めます。示した場面が同じ問いの節の場面の図にない時と、2つ以上の図にある時は、`dragon check`と書き出しがその行を示すエラーになります
- 再生すると、ステップの送り1回で規則の列を1列照らし、最後の送りで判定を出します。印刷すると、全てのセルと判定を埋めた表になります
- 絵 (PNG、GIF、mp4、SVG) に書き出すと、例の名前と説明をその例の✓と✕の行の上の帯に置き、幅728pxに収めます。収まらない表は規則の列を分けて縦に積み、判定の列を最後の表に置きます
- 宣言していない規則の`fail`、同じ例に同じ規則の`fail`の2度書き、最初の`case`より前の`fail`、規則か例が1つもない表は、その行を示すエラーになります

```dragon
judge どの送金を止めるのか

rule chain as チェーン [value: 31337のUSDC]
rule to as 宛先 [value: 0x2222…]
rule once as 1回 [value: 30まで]

case 0x2222…へ20 USDC [note: その日1件目]
case 0x9999…へ35 USDC [note: 宛先も額も違う]
  fail to: 0x9999
  fail once: 35
case 読み解けないTx [note: 何をするか分からない]
  fail chain: ? [stop]
```

### レイヤー図

`layers <タイトル>` で始めます。

上にある物から順に`box`を書くと、下の層が上の層を支える図になります。

| 書く内容 | 図に出る物 |
| --- | --- |
| `box look as 見た目 [note: 写真と文字とボタン, icon: image]` | 1つの層。書いた順に上から積まれます。 |
| `[color: green]` | 色を付けると、その層が目立ちます。 |
| `about look: お客さんが見て、触る所。写真を替えても、下の仕組みは変わらない。` | 層を押した時に出る説明。 |
| `info look 技術: Next.js, React` | 技術やデータなどの項目を足します。 |

```dragon
// 靴の店の頁を支える物を、上から順に積む
layers 靴の店の頁を支える物
box look as 見た目 [note: 写真と文字とボタン, icon: image]
box cart as 注文の仕組み [note: かごと支払い, color: green, icon: shopping-cart]
box data as 品物のデータ [note: 名前と値段と残り, icon: database]
box machine as 動かす機械 [note: 借りているサーバー, icon: server]
box power as 電気と回線 [note: 借りている会社が持つ, icon: globe]

about look: お客さんが見て、触る所。写真を替えても、下の仕組みは変わらない。
about cart: かごに入れた靴を覚え、代金を計算する。見た目から呼ばれ、データを読む。
about data: 1つの場所に置き、売り場にも倉庫にも同じ数を見せる。
about machine: 上の3つを動かすサーバー。人が増える夜は、自動で台数が増える。
about power: サーバーの建物が使う電気と回線。片方の建物が止まっても、もう片方で続ける。

info look 技術: Next.js, React
info look 渡し方: 押されたボタンを、注文の仕組みへ伝える。
info look 停止時: 頁が開かなくなる。前に開いた頁は、写しから見せる。
info cart 技術: Node.js, Stripe
info cart データ: かごの中身, 代金, 支払いの控え
info cart 停止時: 注文だけを止め、頁は見られるままにする。
info data 技術: PostgreSQL
info data データ: 靴の名前, 値段, 残りの数
info data 停止時: 写しの置き場に切り替える。30秒ほど注文を待ってもらう。
info machine 技術: Docker, Kubernetes
info machine 停止時: 止まった1台を外し、残りの台で続ける。
info power 技術: Amazon Web Services
info power 停止時: 別の建物のサーバーへ切り替える。
```

### 対応図

`match <タイトル>` で始めます。

左と右を`group`で1つずつ作り、当たる物どうしを線で結びます。

| 書く内容 | 図に出る物 |
| --- | --- |
| `group asks as お客さんの困り事` | 片方の列。2つ書くと左と右になります。 |
| `box late as 荷物が届かない [icon: truck, note: 月に12件]` | 列に並ぶ物。 |
| `late -> ship` | 当たる相手へ線を引きます。線の色は相手ごとに替わります。 |

```dragon
// 問い合わせの種類ごとに受ける係を結ぶ
match 問い合わせをだれが受けるか
group asks as お客さんの困り事
  box late as 荷物が届かない [icon: truck, note: 月に12件]
  box wrong as 違う色が届いた [icon: package-open, note: 月に5件]
  box size as 大きさが合わない [icon: tabler:ruler-2, note: 月に31件]
  box twice as 代金を2回払った [icon: credit-card, note: 月に3件]
  box paper as 領収書が欲しい [icon: receipt, note: 月に9件]
end
group teams as 受ける係
  box ship as 配送の係 [icon: tabler:phone, note: 配送会社に聞く]
  box back as 返品の係 [icon: undo, note: 替えの靴を送る]
  box pay as お金の係 [icon: coins, note: 記録を見て返す]
end
about late: 送ってから3日たっても届かない時の問い合わせ。
about wrong: 箱に詰める時の間違い。写真を送ってもらう。
about size: いちばん多い問い合わせ。履いて外に出ていなければ替えられる。
about twice: 画面を2回押した時に起きる。片方をその日のうちに取り消す。
about paper: 注文の画面からも出せるので、やり方を知らせる。
about ship: 配送会社に電話で聞き、今どこに在るかを答える。
about back: 送り返しの送り状を作り、替えの靴を送る。
about pay: 決済のサービスの記録を見て、返金する。
step 振り分ける
  say 困り事ごとに、受ける係を決める。
  late -> ship
  wrong -> back
  size -> back
  twice -> pay
  paper -> pay
```

### ネットワーク図

`net <タイトル>` で始めます。

つながりの強さを、線の名前に数で書きます。

| 書く内容 | 図に出る物 |
| --- | --- |
| `box shoe as 運動靴 [main, icon: tabler:shoe, note: 1か月に320足]` | つながる物。`main`を付けた物が真ん中に来ます。 |
| `shoe -> sock: 96回` | 数で始まる名前には、多さの度合いを示す印が付きます。 |
| `group care as 手入れの物 … end` | 囲んだ箱が同じ色になり、右上に見分け方が出ます。 |

```dragon
// 一緒に買われた物を、回数の多さで結ぶ
net 靴と一緒に買われる物
box shoe as 運動靴 [main, icon: tabler:shoe, note: 1か月に320足]
box sock as 靴下 [icon: tabler:sock]
box sole as 中敷き [icon: layers]
box lace as 靴ひも [icon: tabler:needle-thread]
box spray as 防水の薬 [icon: tabler:umbrella]
box brush as 靴の洗い道具 [icon: tabler:brush]
box bag as 靴の袋 [icon: package]
about shoe: 1か月に320足売れた。買う人の半分が、ほかの物も一緒に買う。
about sock: 靴といちばん一緒に買われる。3足組がよく出る。
about sole: 大きさが少し合わない時に買われる。
about lace: 色を替えて楽しむ人が買う。
about spray: 雨の多い6月に増える。
about brush: 防水の薬と一緒に買われる事が多い。
about bag: 旅行や部活で使う人が買う。
step 一緒に買われた回数を数える
  say 1か月の注文から、一緒に買われた回数を数える。
  shoe -> sock: 96回
  shoe -> sole: 58回
  shoe -> lace: 31回
  shoe -> spray: 44回
  spray -> brush: 27回
  shoe -> bag: 18回
```

### ステップ図

`steps <タイトル>` で始めます。

始めから終わりまでの手順を、1本の道に並べます。

| 書く内容 | 図に出る物 |
| --- | --- |
| `box apply as 返品を申し込む [note: 注文の画面から, icon: clipboard-list]` | 1つの手順。名前と短い説明を書きます。 |
| `[color: blue]` | 最後の箱に色を付けると、行き着く先が分かります。 |
| `step 用意する` | 手順のまとまり。 |
| `apply -> pack` | 次の手順へ進みます。 |

```dragon
// 靴を返して代金を受け取るまでの手順
steps 靴を返品して代金を受け取るまで
box apply as 返品を申し込む [note: 注文の画面から, icon: clipboard-list]
box pack as 箱に詰める [note: 届いた時の箱を使う, icon: package]
box label as 送り状を貼る [note: メールで届いた物, icon: tag]
box send as 荷物を渡す [note: 近くの店か集荷で, icon: truck]
box refund as 代金を受け取る [note: 3日以内にカードへ, icon: hand-coins, color: blue]
about apply: 注文の画面で「返品する」を押し、理由を選ぶ。届いてから14日以内に申し込む。
about pack: 靴と付いていた紙を全部入れる。箱が無い時は、同じ位の大きさの箱でよい。
about label: 申し込むとメールで届く送り状を印刷して、箱の上に貼る。
about send: 近くの店に持って行くか、家まで取りに来てもらう。控えは代金が戻るまで取っておく。
about refund: 靴が店に着いてから3日以内に、払った時と同じカードへ戻る。
step 用意する
  say 申し込んでから、箱に詰めて送り状を貼る。
  apply -> pack
  pack -> label
step 送る
  say 荷物を渡すと、代金が戻る。
  label -> send
  send -> refund
```

### ガントチャート

`plan <タイトル>` で始めます。

作業ごとに、始まりと終わりの日付を書きます。

| 書く内容 | 図に出る物 |
| --- | --- |
| `scale 2027-01-01 2027-06-30` | 図の左の端と右の端の日付。 |
| `task design as 形を決める 2027-01-10 2027-02-10` | 1つの作業。始まりと終わりの日付を書きます。 |
| `point ok as 作ると決める at 2027-04-05` | その日だけの節目。 |
| `now -> 2027-04-28` | 今日の線。 |
| `about design: 重さを200グラム以下にする。色は3つ用意する。` | 作業を押した時に出る説明。 |

```dragon
// 新しい靴を売り出すまでの予定を日付に並べる
plan 新しい運動靴を売り出すまで
scale 2027-01-01 2027-06-30
task design as 形を決める 2027-01-10 2027-02-10
task sample as 試しに作る 2027-02-05 2027-03-10
task test as 20人に履いてもらう 2027-03-10 2027-04-05
task make as 工場で作る 2027-04-05 2027-05-25
task photo as 写真を撮る 2027-04-20 2027-05-05
task page as 売り場の頁を作る 2027-05-01 2027-06-05
point ok as 作ると決める at 2027-04-05
point open as 売り出す at 2027-06-15 [color: blue]
about design: 重さを200グラム以下にする。色は3つ用意する。
about sample: 工場で10足だけ作り、固さと重さを量る。
about test: 走る人と歩く人に2週間ずつ履いてもらい、痛い所を聞く。
about make: 最初は600足。大きさごとの数は、去年の売れ方で決める。
about photo: 履いた所と底の写真を、3つの色で撮る。
about page: 写真、大きさの表、履いた人の感想を載せる。
about ok: 履いてもらった結果を見て、作るかを決める日。
about open: 朝10時に売り場の頁を開く。
step 今日
  say 今は工場で作っている所。
  now -> 2027-04-28
```

### 計算式の図

`sum <タイトル>` で始めます。

足す物と引く物を順に書くと、計算の式になります。

| 書く内容 | 図に出る物 |
| --- | --- |
| `term shoe as 靴: 8,500円 [icon: shopping-bag]` | 式の1つの数。 |
| `[op: +]` | 前の数に足します。 |
| `[op: −]` | 前の数から引きます。 |
| `[op: =]` | 答え。書いた答えと計算が合わない時は知らせます。 |

```dragon
// 払う代金を、足し算と引き算で見せる
sum 払う代金の出し方
about shoe: 白い運動靴1足の値段。消費税が入っている。
about ship: 東京から大阪までの送料。1万円を超えると0円になる。
about off: 初めて買う人だけの割引。2回目からは付かない。
about total: カードに請求する金額。
step 足して引く
  say 靴の値段に送料を足し、割引を引く。
  term shoe as 靴: 8,500円 [icon: shopping-bag]
  term ship as 送料: 800円 [op: +, icon: truck]
  term off as 初めての割引: 500円 [op: −, icon: tag]
  term total as 払う代金: 8,800円 [op: =, main, icon: wallet]
```

### ゲージ

`scale <タイトル>` で始めます。

範囲を決めて区切り、今の値がどこにあるかを針で見せます。

| 書く内容 | 図に出る物 |
| --- | --- |
| `range 0 100` | 一番小さい値と一番大きい値。 |
| `band 足りない: 0 20 [color: rose]` | 名前を付けた区切り。 |
| `set now: 12` | 今の値。 |

```dragon
// 残りの数が足りているかを目盛りで見せる
scale 白い運動靴の残り [unit: 足]
range 0 100
band 足りない: 0 20 [color: rose]
band ちょうどよい: 20 70 [color: green]
band 多すぎる: 70 100 [color: amber]
about 足りない: 20足を切ったら、その日のうちに工場へ頼む。届くまで2週間掛かる。
about ちょうどよい: 2週間で売れる数を、いつも置いておく。
about 多すぎる: 倉庫の場所を取るので、割引にして減らす。
step 今の数
  say 今は12足で、足りない。
  set now: 12
```

### ヒートマップ

`heat <タイトル>` で始めます。

列と行を決めて、交わる所に数を入れます。

| 書く内容 | 図に出る物 |
| --- | --- |
| `column mon as 月` | 1つの列。 |
| `row morning as 朝` | 1つの行。 |
| `set morning.mon: 8` | `行.列`に数を入れます。多いほど色が濃くなります。 |

```dragon
// 注文が多い曜日と時間を、色の濃さで見せる
heat 注文が多い曜日と時間
column mon as 月
column tue as 火
column wed as 水
column thu as 木
column fri as 金
column sat as 土
column sun as 日
row morning as 朝
row noon as 昼
row evening as 夕方
row night as 夜
about night: 仕事や学校が終わってから見る人が多い。
about sat: 昼から夜まで、ずっと多い。
about morning: 通勤の電車の中で見る人がいる。
step 数える
  say 土曜の夜がいちばん多い。
  set morning.mon: 8
  set morning.tue: 7
  set morning.wed: 9
  set morning.thu: 7
  set morning.fri: 11
  set morning.sat: 19
  set morning.sun: 20
  set noon.mon: 13
  set noon.tue: 10
  set noon.wed: 14
  set noon.thu: 16
  set noon.fri: 17
  set noon.sat: 31
  set noon.sun: 28
  set evening.mon: 20
  set evening.tue: 19
  set evening.wed: 17
  set evening.thu: 23
  set evening.fri: 25
  set evening.sat: 37
  set evening.sun: 30
  set night.mon: 32
  set night.tue: 30
  set night.wed: 33
  set night.thu: 31
  set night.fri: 37
  set night.sat: 57
  set night.sun: 41
```

### 数字のカード

`stat <タイトル>` で始めます。

大事な数字を1行に1つ書くと、カードになって並びます。

| 書く内容 | 図に出る物 |
| --- | --- |
| `metric sales as 売上: 728万円 [main, note: 前の月より20%増えた, past: 480 510 498 562 607 728, icon: banknote]` | 名前と数字。`main`を付けた1枚が目立ちます。 |
| `[past: 480 510 498 562 607 728]` | これまでの数を古い順に書くと、小さな棒が出ます。 |
| `[note: 前の月より20%増えた]` | 前と比べてどうかを一言で書きます。 |

```dragon
// 先月の店の数字を4つのカードで見せる
stat 先月の靴の店
about sales: 送料を除いた、靴とほかの品物の代金の合計。
about orders: 取り消された注文は入れていない。
about back: 大きさが合わない物が28件で、いちばん多い。
about wait: 注文を受けた日から、家に届いた日までの平均。
step まとめる
  say 売上は先月より2割増えた。
  metric sales as 売上: 728万円 [main, note: 前の月より20%増えた, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as 注文: 827件 [note: 前の月より96件増えた, past: 590 640 612 688 731 827, icon: clipboard-list]
  metric back as 返品: 41件 [note: 前の月より6件減った, past: 38 44 41 52 47 41, icon: undo]
  metric wait as 届くまで: 3.2日 [note: 前の月と同じ, past: 4.1 3.8 3.9 3.4 3.2 3.2, icon: truck]
```

### ビフォーアフター図

`compare <タイトル>` で始めます。

列を2つ作り、同じ行に前と後の値を書きます。

| 書く内容 | 図に出る物 |
| --- | --- |
| `column before as 直す前` | 比べる片方。 |
| `[color: blue]` | 選びたい方に色を付けます。 |
| `row 書く項目の数: 12個, 4個` | 比べる点と、2つの値。 |
| `[shape: side]` | 2つの案を左右に分けて比べます。 |

```dragon
// 注文の画面を直す前と後の数字を並べる
compare 注文の画面を直す前と後
column before as 直す前
column after as 直した後 [color: blue]
about 書く欄の数: 住所を郵便番号から自動で入れて、書く欄を減らした。
about 終わるまでの時間: 100人に試してもらった平均の時間。
about 途中でやめる人: かごに入れたのに買わなかった人の割合。
about 問い合わせ: 画面の使い方を聞く問い合わせの、1か月の数。
step 前と後
  row 書く欄の数: 12個, 4個
  row 終わるまでの時間: 5分, 1分
  row 途中でやめる人: 40%, 15%
  row 問い合わせ: 38件, 9件
```

### 比較表

`table <タイトル>` で始めます。

候補を`column`で並べ、比べる点を`row`で足します。

| 書く内容 | 図に出る物 |
| --- | --- |
| `column mail as 普通便 [icon: mail]` | 1つの候補。 |
| `[main]` | おすすめの候補。列が緑になります。 |
| `row 届くまで: 3日, 1日, 2日, 当日` | 比べる点と、候補ごとの値。 |
| `row 追跡: いいえ, はい, はい, いいえ` | `はい`と`いいえ`は印になります。 |

```dragon
// 靴の送り方4つを、行ごとに比べる
table 靴の送り方を比べる
column mail as 普通便 [icon: mail]
column fast as 速達 [main, icon: bolt]
column parcel as 宅配便 [icon: truck]
column shop as 店で受け取る [icon: tabler:building-store]
about mail: 郵便受けに入る。急がない人向け。
about fast: いちばん早く届く。贈り物に選ぶ人が多い。
about parcel: 手渡しで届く。時間を選べる。
about shop: 駅前の店で受け取る。その場で履いて確かめられる。
about 追跡: 荷物が今どこに在るかを、番号で見られるか。
step 比べる
  row 届くまで: 3日, 1日, 2日, 当日
  row 送料: 500円, 900円, 800円, 0円
  row 追跡: いいえ, はい, はい, いいえ
  row 時間を選べる: いいえ, いいえ, はい, はい
  row 手渡し: いいえ, はい, はい, はい
```

### 入れ子図

`nest <タイトル>` で始めます。

外側から順に`box`を書き、`in`でどの中に入るかを決めます。

| 書く内容 | 図に出る物 |
| --- | --- |
| `box world as 外国 [amount: 2800円, icon: globe]` | 一番外の範囲。 |
| `[in: world]` | その範囲の中に入れます。 |
| `[color: blue]` | 目立たせたい範囲に色を付けます。 |
| `about world: 飛行機で送る。届くまで7日から10日掛かる。` | 範囲を押した時に出る説明。 |

```dragon
// 送料が変わる範囲を、広い所から狭い所へ入れ子にする
nest 送料が変わる範囲
box world as 外国 [amount: 2800円, icon: globe]
box jp as 日本 [in: world, amount: 800円, icon: map]
box kanto as 関東 [in: jp, amount: 500円, icon: map]
box tokyo as 東京23区 [in: kanto, amount: 0円, color: blue, icon: building-2]
about world: 飛行機で送る。届くまで7日から10日掛かる。
about jp: 沖縄と離れた島は、さらに600円掛かる。
about kanto: 東京、神奈川、千葉、埼玉、茨城、栃木、群馬。
about tokyo: 倉庫が在るので、送料は店が払う。
```

### 分解図

`parts <タイトル>` で始めます。

番号や文を1つ書き、何文字目から何文字目かで分けます。

| 書く内容 | 図に出る物 |
| --- | --- |
| `code RN-240-W-26` | 分ける番号や文。 |
| `part 1-2 as 種類: 走る靴 [icon: tag]` | 4文字目から6文字目のように、位置と意味を書きます。 |

```dragon
// 靴の札の番号を、意味ごとに分けて読む
parts 靴の札の番号の読み方
code RN-240-W-26
about 種類: 靴の種類。RNは走る靴、WKは歩く靴、KDは子ども靴。
about 大きさ: ミリの長さを10で割らずに書く。240は24cm。
about 色: 色の頭の字。Wは白、Bは黒、Nは紺。
about 作った年: 西暦の下の2けた。26は2026年。
step 分ける
  part 1-2 as 種類: 走る靴 [icon: tag]
  part 4-6 as 大きさ: 24cm [icon: layers]
  part 8-8 as 色: 白 [icon: image]
  part 10-11 as 作った年: 2026年 [icon: calendar]
```
