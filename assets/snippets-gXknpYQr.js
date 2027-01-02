const s=`architecture 箱の中の処理

box アプリ
box サーバー

step 送る
  say アプリが署名した注文をサーバーへ送る。
  アプリ -> サーバー: 注文

step 確かめる
  say actで、線を引かずに箱の中で起きる処理を見せる。
  act サーバー: 署名を確かめる

step 返す
  say 処理の後に線を続けられる。
  サーバー -> アプリ: 受け付けた
`,t=`architecture Action

box app as App
box server as Server

step Send
  say The app sends a signed order to the server.
  app -> server: order

step Check
  say act shows work done inside a box, with no edge.
  act server: check signature

step Reply
  say Edges can follow the action.
  server -> app: accepted
`,r=`flow 箱の中の処理

box form as 申請を受ける
choice ok as 書類はそろう？
box pass as 承認する [color: green]
box back as 差し戻す [color: rose]

ok -> back: いいえ

step 受ける
  say 申請が届き、手順が始まる。
  start -> form

step 確かめる
  say actで、線を引かずに箱の中で起きる処理を見せる。
  act form: 書類を照らし合わせる
  form -> ok: 調べる

step 通す
  say 処理の後に線を続けられる。
  ok -> pass: はい
`,c=`flow Inside a box

box form as Receive the request
choice ok as Papers complete?
box pass as Approve [color: green]
box back as Send back [color: rose]

ok -> back: No

step Receive
  say A request arrives and the procedure starts.
  start -> form

step Check
  say act shows work done inside a box without drawing a line.
  act form: Compare the papers
  form -> ok: Check

step Pass
  say A line can follow the work.
  ok -> pass: Yes
`,l=`git 箱の中の処理

branch main

box 作業ツリー

step 積む
  say mainにAを積む。
  commit A on main

step 確かめる
  say actで、commitを積まずに箱の中で起きる処理を見せる。
  act 作業ツリー: 検査を回す

step 続ける
  say 処理の後にcommitを続けられる。
  commit B on main
`,i=`git Action

branch main

box worktree as Worktree

step Commit
  say Add A on main.
  commit A on main

step Check
  say act shows work done inside a box without adding a commit.
  act worktree: Run the checks

step Go on
  say A commit can follow the action.
  commit B on main
`,p=`sequence 箱の中の処理

box アプリ
box サーバー

step 送る
  say アプリが署名した注文をサーバーへ送る。
  アプリ -> サーバー: 注文

step 確かめる
  say actで、線を引かずに箱の中で起きる処理を見せる。
  act サーバー: 署名を確かめる

step 返す
  say 処理の後に線を続けられる。
  サーバー -> アプリ: 受け付けた
`,g=`sequence Action

box app as App
box server as Server

step Send
  say The app sends a signed order to the server.
  app -> server: order

step Check
  say act shows work done inside a box, with no edge.
  act server: check signature

step Reply
  say Edges can follow the action.
  server -> app: accepted
`,d=`state 箱の中の処理

box 受付
box 確認中
box 承認

step 出す
  say 申請が届き、確認中に移る。
  受付 -> 確認中: 申請する

step 確かめる
  say actで、状態を移らずに箱の中で起きる処理を見せる。
  act 確認中: 書類を照らし合わせる

step 通す
  say 処理の後に線を続けられる。
  確認中 -> 承認: 承認する
`,b=`state Action

box received as Received
box checking as Checking
box approved as Approved

step Submit
  say The request arrives and moves to Checking.
  received -> checking: submit

step Check
  say act shows work done inside the box without moving to another state.
  act checking: match the papers

step Approve
  say An edge can follow the work.
  checking -> approved: approve
`,h=`time 処理

scale slot 12s 6
row ブロック
zoom 0-2

box 提案者 [icon: user]
box ブロック [icon: box]

step 処理する
  say actで、箱が自分で行う処理を、箱の下に書く。
  act 提案者: ブロックを作る

step 渡す
  say 処理の後に線を引くと、作ったものが次の箱へ届く。
  提案者 -> ブロック [at: 0]
  now -> 0
`,_=`time Action

scale slot 12s 6
row block
zoom 0-2

box proposer [icon: user]
box block [icon: box]

step Act
  say act shows what a box does by itself, in the small text under it.
  act proposer: build a block

step Hand over
  say Draw a line after the action, and what it made reaches the next box.
  proposer -> block [at: 0]
  now -> 0
`,u=`tree 箱の中の処理

box 記録

step 葉を出す
  say 葉を2つ出す。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]

step 確かめる
  say actで、箱を足さずに箱の中で起きる処理を見せる。
  act 記録: 値を確かめる

step 組む
  say 処理の後に親を組める。
  node 根 of 取引1, 取引2 [hash: 7a21]
`,m=`tree Work in a box

box ledger as Ledger

step Add leaves
  say Add two leaves.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]

step Check
  say act shows work happening inside a box without adding a box.
  act ledger: Check the values

step Join
  say The tree can grow again after the work.
  node root of tx1, tx2 [hash: 7a21]
`,y=`parts 注文番号の読み方
code 2024-A-1024
step 番号を分ける
  part 1-4 as 年: 2024年 [icon: calendar]
  part 6-6 as 店: A店 [icon: store, color: blue]
`,k=`parts Read an order number
code 2024-A-1024
step Read the segments
  part 1-4 as Year: 2024 [icon: calendar]
  part 6-6 as Store: Store A [icon: store, color: blue]
`,x=`try 入力欄

route 網: あなた - 中継 - 作る人 [from: あなた, to: 作る人]
queue 待ち [order: 手数料]
ask 送り手, 手数料 [into: 待ち, via: 網]
choose 手数料: 2, 4, 6

item 甲 [手数料: 4]

step 送る
  say askの行で入力欄を置く。最初の項目の値がカードの名前になり、viaの経路を通って、intoの待ち行列に入る。
  line 待ち: 甲
  ask あなた, 6
`,v=`try Input strip

route Net: You - Relay - Maker [from: You, to: Maker]
queue Pool [order: Fee]
ask Sender, Fee [into: Pool, via: Net]
choose Fee: 2, 4, 6

item a [Fee: 4]

step Send
  say An ask line places the input strip. The first field names the chip, which crosses the network in via into the queue in into.
  line Pool: a
  ask You, 6
`,f=`matrix 軸 [shape: scatter, table: none]

axis 手間 [from: 小さい, to: 大きい]
axis 危うさ [from: 低い, to: 高い, reverse: yes]

box now as 今やる
box plan as 計画する
box wait as 様子を見る
box drop as やらない

item login as ログインを速く [x: 2, y: 2]
item old as 古い画面を作り直す [x: 8, y: 7]

step 横の軸
  say axisの1行目が横軸で、0から10の目盛りを左から右へ引く。
    fromに左の端の言葉、toに右の端の言葉を書く。
  line: login

step 縦の軸
  say axisの2行目が縦軸で、下から上へ引く。
    reverse: yesを書くと大きい値を下に置き、危うさの低い課題が上に来る。
  line: old
`,w=`matrix Axes [shape: scatter, table: none]

axis Effort [from: low, to: high]
axis Risk [from: low, to: high, reverse: yes]

box now as Do now
box plan as Plan it
box wait as Watch it
box drop as Skip

item login as Faster login [x: 2, y: 2]
item old as Rebuild old screen [x: 8, y: 7]

step Horizontal axis
  say The first axis line is the horizontal axis, ruled from 0 to 10 from left to right.
    from is the text at the left end and to the text at the right end.
  line: login

step Vertical axis
  say The second axis line is the vertical axis, drawn from bottom to top.
    With reverse: yes it puts high values at the bottom, so low-risk items come to the top.
  line: old
`,A=`sankey 量の帯

box total as 全量
box comm as 仲間
box team as 作った人
box rew as 報酬
box don as 寄付

step 作る
  say 元になる箱の棒は、始めから出ている。

step 仲間へ
  say 線の名前の最初の数が量になり、量に合わせた太さの帯が伸びる。
  total -> comm: 60%

step 作った人へ
  say 帯は元の棒の上から、書いた順に並ぶ。
  total -> team: 40%

step 分ける
  say 分かれた先から出る量の合計は、入る量を超えないようにする。
  comm -> rew: 45%
  comm -> don: 15%
`,S=`sankey Amount bands

box total as Total
box comm as Community
box team as Team
box rew as Rewards
box don as Donations

step Mint
  say The bar of a box with no source shows from the start.

step To the community
  say The number at the start of the label is the amount, and a band that wide grows in that step.
  total -> comm: 60%

step To the team
  say Bands stack down the source bar in the order written.
  total -> team: 40%

step Split
  say What leaves a target stays within what comes in.
  comm -> rew: 45%
  comm -> don: 15%
`,R=`architecture 箱

box 利用者
box アプリ as 注文のアプリ

step 頼む
  say boxの行で箱を1つ置く。asの後ろに見せる名前を書く。
  利用者 -> アプリ: 注文する

step 返す
  say 線は箱のIDで書く。
  アプリ -> 利用者: 受け付けた
`,D=`architecture Box

box user as User
box app as Order app

step Ask
  say A box line places one box. The name to show follows as.
  user -> app: place order

step Reply
  say Edges name the boxes by their tags.
  app -> user: accepted
`,C=`cards 箱

box alice as Alice
box bob as Bob [mark: 受取人]

item t1 as 切符#1 in alice, bob [amount: 2枚, mark: bob]

step 並べる
  say boxの行で持ち主を置く。書いた順に左から並ぶ。

step 印を出す
  say 持ち主のmarkは、カードに付ける印の言葉になる。カードのmarkで、印を付ける持ち主を選ぶ。
  item t2 as 切符#2 in bob [amount: 3枚]
`,E=`cards Boxes

box alice as Alice
box bob as Bob [mark: Payee]

item t1 as Ticket #1 in alice, bob [amount: 2 tickets, mark: bob]

step Line up
  say A box line places an owner column. Columns sit from left to right in the order written.

step Show a mark
  say A column's mark is the word it shows, and a card's mark picks the columns that show it.
  item t2 as Ticket #2 in bob [amount: 3 tickets]
`,T=`cycle 箱

box draft as 下書きを書く
box review as 見直す
box publish as 公開する

step 書く
  say boxの行で手順を1つ置く。asの後ろに見せる名前を書く。

step 見直す
  say 手順は書いた順に、輪の真上から右回りに並ぶ。
  draft -> review [tag: 下書き]

step 出す
  say 線は手順のIDで書き、次の手順へ引く。
  review -> publish [tag: 直した版]
`,B=`cycle Boxes

box draft as Write a draft
box review as Review
box publish as Publish

step Write
  say A box line places one step. Write the name to show after as.

step Review
  say The steps sit on the ring clockwise from the top in the order written.
  draft -> review [tag: draft]

step Publish
  say A line names the steps by id and goes to the next step on the ring.
  review -> publish [tag: revised]
`,q=`flow 箱

box draft as 下書きを書く
box review as 見直す
box publish as 公開する

step 書く
  say boxの行で手順を1つ置く。asの後ろに見せる名前を書く。
  draft -> review: 渡す

step 出す
  say 線は手順のIDで書き、通る順に上から並ぶ。
  review -> publish: 出す
`,W=`flow Box

box draft as Write a draft
box review as Review
box publish as Publish

step Write
  say A box line places one task. Write the shown name after as.
  draft -> review: Hand over

step Ship
  say Lines name the tasks, which stack top to bottom in the order the steps reach them.
  review -> publish: Ship
`,P=`git 箱

branch main

box 作業ツリー [note: 手元のファイル]

step 積む
  say boxの行で、ブランチの横に箱を1つ置く。commitのほかに変わるものに使う。
  commit A on main [hash: 3fa0c19]
  note 作業ツリー: A の中身

step 進める
  say ステップの中のnoteで、箱の説明を書き換える。
  commit B on main [hash: 8b04f71]
  note 作業ツリー: B の中身
`,H=`git Box

branch main

box worktree as Worktree [note: Local files]

step Commit
  say A box line places one thing beside the branch lanes. Use it for things that change outside commits.
  commit A on main [hash: 3fa0c19]
  note worktree: A's files

step Move on
  say A note line inside a step rewrites the small text under the box.
  commit B on main [hash: 8b04f71]
  note worktree: B's files
`,U=`layers 靴の店のページを支える物
box look as 見た目 [note: 写真と文字とボタン, icon: image]
box cart as 注文の仕組み [note: かごと支払い, color: green, icon: shopping-cart]

step 見る
  say 結果を確かめる。
`,M=`layers What holds up the shoe shop's page
box look as Look [note: photos and buttons, icon: image]
box cart as Orders [note: cart and payment, color: green, icon: shopping-cart]

step Read
  say Read the result.
`,O=`lineup 箱

box 待ち [note: 3件]
box 箱詰め

item 甲, 乙, 丙

step 並べる
  say boxの行が列になり、宣言した順に上から同じ幅で並ぶ。
  line 待ち: 甲, 乙, 丙

step 移す
  say ステップの中のnoteで、列の名前の下の値を書き換える。
  line 箱詰め: 甲, 乙
  line 待ち: 丙
  note 待ち: 1件
  note 箱詰め: 2件
`,L=`lineup Boxes

box waiting as Waiting [note: 3 items]
box packed as Packed

item a, b, c

step Line up
  say Each box line becomes a lane, stacked top to bottom in the order declared, all the same width.
  line waiting: a, b, c

step Move
  say A note line inside a step rewrites the value chip under the lane name.
  line packed: a, b
  line waiting: c
  note waiting: 1 item
  note packed: 2 items
`,I=`match 問い合わせをだれが受けるか
group send as 送り手 [note: 問い合わせる, icon: box, color: slate]
  box a as お客さん
end
group reply as 受け手 [note: 問い合わせに答える, icon: check, color: blue]
  box b as 配送係
end

step 見る
  say 結果を確かめる。
  a -> b: 確かめる
`,N=`match Who answers each request
group send as Sender [note: Sends a request, icon: box, color: slate]
  box a as Buyer
end
group reply as Receiver [note: Answers requests, icon: check, color: blue]
  box b as Desk
end

step Read
  say Read the result.
  a -> b: Check
`,G=`matrix 箱

axis 起きやすさ [from: 低い, to: 高い]
axis 影響 [from: 小さい, to: 大きい]

box plan as 備えを決める
box act as すぐ手を打つ
box accept as 受け入れる
box watch as 見張る

item leak as 鍵の漏れ
item slow as 画面が遅い

step マスを置く
  say boxの行でマスを置く。ちょうど4つ書き、書いた順に左上、右上、左下、右下に並ぶ。
    asの後ろの名前は、マスの左上に出る。

step マスへ置く
  say lineの行では、項目を置くマスをboxのIDで書く。
  line act: leak
  line watch: slow
`,F=`matrix Boxes

axis Likelihood [from: low, to: high]
axis Impact [from: small, to: large]

box plan as Plan ahead
box act as Act now
box accept as Accept
box watch as Watch

item leak as Key leak
item slow as Slow screen

step Place the areas
  say A box line places an area. Write exactly four; they go top left, top right, bottom left and bottom right in written order.
    The name after as shows at the top left of the area.

step Place into areas
  say A line line that places items names the area by its box id.
  line act: leak
  line watch: slow
`,j=`nest 送料が変わる範囲
box world as 外国 [amount: 2,800円, icon: globe]
box jp as 日本 [in: world, amount: 800円, icon: map]

step 見る
  say 結果を確かめる。
`,V=`nest Where the shipping fee changes
box world as Overseas [amount: $28, icon: globe]
box jp as Japan [in: world, amount: $8, icon: map]

step Read
  say Read the result.
`,J=`net 靴と一緒に買われる物
box shoe as 運動靴 [main, note: 1か月に320足]
box sock as 靴下

step 見る
  say 結果を確かめる。
  shoe -> sock: 確かめる
`,z=`net What sells together with shoes
box shoe as Running shoes [main, note: 320 pairs a month]
box sock as Socks

step Read
  say Read the result.
  shoe -> sock: Check
`,$=`pipe 関係者

box alice as Alice
box router as Router
box usdc as USDC

hold alice: 10 USDC

step AliceがRouterを呼ぶ
  say 登場する人や仕組みは、出てきた順に左から並ぶ。
  alice -> router: 交換

step Routerが戻る
  say 呼ばれた側が戻ると、呼び出しが終わる。
  return router: ok
`,Y=`pipe Parties

box alice as Alice
box router as Router
box usdc as USDC

hold alice: 10 USDC

step Alice calls the router
  say Parties line up from the left in the order they appear, and their kind comes from the lines.
  alice -> router: swap

step The router returns
  say When the callee returns, the call pipe closes.
  return router: ok
`,K=`plan 新しい運動靴を売り出すまで
scale 2027-01-01 2027-06-30
task design as 形を決める 2027-01-10 2027-02-10
task sample as 試しに作る 2027-02-05 2027-03-10
point ok as 作ると決める at 2027-04-05
box orders as 注文
box stock as 在庫

step 見る
  say 結果を確かめる。
  now -> 2027-04-28
`,Q=`plan Until the new running shoes go on sale
scale 2027-01-01 2027-06-30
task design as Design 2027-01-10 2027-02-10
task sample as Make samples 2027-02-05 2027-03-10
point ok as Go decision at 2027-04-05
box orders as Order
box stock as Stock

step Read
  say Read the result.
  now -> 2027-04-28
`,Z=`sankey 箱

box sales as 売上
box cost as 原価
box profit as 利益

step 売る
  say boxの行で、元の箱と先の箱を置く。asの後ろに、見せる名前を書く。

step 分ける
  say 入ってくる線のない箱が左に、分かれた先がその右に並ぶ。
  sales -> cost: 60%
  sales -> profit: 40%
`,X=`sankey Boxes

box sales as Sales
box cost as Cost
box profit as Profit

step Sell
  say A box line places a source or a target. The name to show goes after as.

step Split
  say Boxes no line goes into sit in the left column, and targets sit to their right.
  sales -> cost: 60%
  sales -> profit: 40%
`,nn=`sequence 箱

box 利用者
box アプリ as 注文のアプリ

step 頼む
  say boxの行で箱を1つ置く。asの後ろに見せる名前を書く。
  利用者 -> アプリ: 注文する

step 返す
  say 線は箱のIDで書く。
  アプリ -> 利用者: 受け付けた
`,en=`sequence Box

box user as User
box app as Order app

step Ask
  say A box line places one box. The name to show follows as.
  user -> app: place order

step Reply
  say Edges name the boxes by their tags.
  app -> user: accepted
`,an=`state 箱

box 下書き
box 公開中 as 公開している

step 公開する
  say boxの行で状態を1つ置く。asの後ろに見せる名前を書く。
  下書き -> 公開中: 公開する

step 戻す
  say 線は状態のIDで書く。
  公開中 -> 下書き: 取り下げる
`,on=`state Box

box draft as Draft
box live as Published

step Publish
  say A box line places one state. The name to show follows as.
  draft -> live: publish

step Withdraw
  say Edges name the states by their tags.
  live -> draft: withdraw
`,sn=`steps 靴を返品して代金を受け取るまで
box apply as 返品を申し込む [note: 注文の画面から, icon: clipboard-list]
box pack as 箱に詰める [note: 届いた時の箱を使う, icon: package]

step 見る
  say 結果を確かめる。
`,tn=`steps Return shoes and get your money back
box apply as Request a return [note: on the order page, icon: clipboard-list]
box pack as Pack the box [note: use the original box, icon: package]

step Read
  say Read the result.
`,rn=`time 箱

scale slot 12s 6
row ブロック
zoom 0-2

box 提案者
box ブロック

step 出す
  say boxの行で、拡大した列ごとに同じ箱を並べる。
  提案者 -> ブロック [at: 0]
  now -> 0

step 進める
  say 箱は1度宣言すれば、どの列にも同じ並びで出る。
  提案者 -> ブロック [at: 1]
  now -> 1
`,cn=`time Box

scale slot 12s 6
row block
zoom 0-2

box proposer
box block

step Propose
  say A box line puts the same box in every column of the zoom band.
  proposer -> block [at: 0]
  now -> 0

step Next
  say Declare a box once, and it shows in every column in the same order.
  proposer -> block [at: 1]
  now -> 1
`,ln=`tree 箱

box 記録 [note: まだない]

step 葉を出す
  say boxの行で、ツリーの右に箱を1つ置く。ツリーの外で変わるものに使う。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  note 記録: 葉が2つ

step 組む
  say ステップの中のnoteで、箱の説明を書き換える。
  node 根 of 取引1, 取引2 [hash: 7a21]
  note 記録: 根 7a21
`,pn=`tree Boxes

box ledger as Ledger [note: empty]

step Add leaves
  say A box line places one thing to the right of the tree. Use it for what changes outside the tree.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]
  note ledger: 2 leaves

step Join
  say A note line inside a step rewrites the small text under a box.
  node root of tx1, tx2 [hash: 7a21]
  note ledger: root 7a21
`,gn=`git ブランチ

branch main [note: 取り込む先]
branch topic [note: 作業の枝]

step 宣言する
  say branchの行でブランチを上から順に宣言する。noteで説明を付ける。
  commit A on main
  commit B on main

step 枝を切る
  say ステップの中に<ブランチ> from <commit>と書くと、そのcommitからブランチを切り、HEADがそのブランチへ移る。
  topic from A
  commit C on topic
`,dn=`git Branch

branch main [note: Merge target]
branch topic [note: Work branch]

step Declare
  say Declare branches top to bottom with branch lines, and each gets a lane. note adds a note to the lane.
  commit A on main
  commit B on main

step Cut
  say Inside a step, <branch> from <commit> cuts the branch at that commit, and HEAD moves to the branch.
  topic from A
  commit C on topic
`,bn=`pipe 換算

box alice as Alice
box pool as Pool

step 換算する
  say Poolが100 USDCを今の比率でWETHに換算する。
  alice -> pool: 見積もり
  calc pool: 100 USDC -> 0.05 WETH

step 確かめる
  say 換算した量が最低額以上かを確かめる。
  check pool: 0.05 WETH >= 0.04 WETH
  return pool: 0.05 WETH
`,hn=`pipe Conversions

box alice as Alice
box pool as Pool

step Convert
  say The pool converts 100 USDC to WETH at the current rate.
  alice -> pool: quote
  calc pool: 100 USDC -> 0.05 WETH

step Check
  say It checks that the converted amount is at least the minimum.
  check pool: 0.05 WETH >= 0.04 WETH
  return pool: 0.05 WETH
`,_n=`pipe 呼び出しの種類
numbers side

box alice as Alice
box proxy as Proxy
box logic as Logic
box oracle as Oracle

hold proxy: count 0

step 処理を借りる
  say ProxyがLogicの処理を借り、Proxyの値を書き換える。
  alice -> proxy: 数える
  proxy -> logic: 数える [call: delegate]
  write logic: count 1

step 読むだけの呼び出し
  say Logicが価格を読む。この呼び出しの中では、何も書き換えられない。
  logic -> oracle: 価格 [call: static]
  return oracle: 3200

step 戻る
  say 借りた処理が終わり、一番外の呼び出しが戻る。
  return logic: true
  return proxy: true
`,un=`pipe Call kinds
numbers side

box alice as Alice
box proxy as Proxy
box logic as Logic
box oracle as Oracle

hold proxy: count 0

step Borrow code
  say The proxy borrows the code of Logic, which rewrites a value of the proxy.
  alice -> proxy: count
  proxy -> logic: count [call: delegate]
  write logic: count 1

step A call that only reads
  say Logic reads a price. Nothing can be written inside this call.
  logic -> oracle: price [call: static]
  return oracle: 3200

step Return
  say The borrowed code ends, and the outermost call returns.
  return logic: true
  return proxy: true
`,mn=`cards 持ち主ごとのカード

box alice as Alice
box bob as Bob
box bank as 銀行 [mark: 記帳]

item c1 as 証書#1 in alice, bank [amount: 500 USDC, mark: bank]

step 渡す
  say すでにあるカードのitemの行を書き直すと、カードがその持ち主へ移る。
  alice -> c1: 渡す
  item c1 in bob, bank

step 断る
  say refuseは何も変えずに、断られたことと理由を出す。
  bob -> c1: 2回目
  refuse c1: 渡し済み

step 替える
  say deleteはカードを消し線で残し、ステップの中のitemは新しいカードを作る。
  delete c1
  item c2 as 証書#2 in bob, bank [amount: 500 USDC, mark: bank]
`,yn=`cards Owner cards

box alice as Alice
box bob as Bob
box bank as Bank [mark: Booked]

item c1 as Note #1 in alice, bank [amount: 500 USDC, mark: bank]

step Hand over
  say Writing the item line of an existing card again moves it to those columns.
  alice -> c1: Hand over
  item c1 in bob, bank

step Refuse
  say refuse shows a refused panel with the reason and changes nothing.
  bob -> c1: Again
  refuse c1: Already handed over

step Replace
  say delete strikes a card through and keeps it, and an item line in a step makes a card.
  delete c1
  item c2 as Note #2 in bob, bank [amount: 500 USDC, mark: bank]
`,kn=`architecture 矢印の上を動くもの

box 財布
box 店

step 手紙
  say carry: mailで、手紙が線の上を動く。
  財布 -> 店: 注文 [carry: mail]

step タグ
  say tagで、線の上を動くタグに値を書く。
  店 -> 財布: 請求 [tag: #42]

step コイン
  say carry: coinで、お金が動くことをコインで見せる。
  財布 -> 店: 払う [carry: coin]

step 運ばない
  say carry: noneで、何も動かさずに線だけを引く。
  店 -> 財布: 受け取った [carry: none]
`,xn=`architecture Carry

box wallet as Wallet
box shop as Shop

step Envelope
  say carry: mail sends an envelope along the edge.
  wallet -> shop: order [carry: mail]

step Tag
  say tag writes a value on a tag that runs along the edge.
  shop -> wallet: bill [tag: #42]

step Coin
  say carry: coin shows money moving as a coin.
  wallet -> shop: pay [carry: coin]

step Nothing
  say carry: none draws the edge and runs nothing along it.
  shop -> wallet: received [carry: none]
`,vn=`cycle 矢印の上を動くもの

box order as 注文を受ける
box pay as 支払いを待つ
box ship as 発送する
box done as 閉じる

step 手紙
  say carry: mailで、手紙が弧の上を動く。
  order -> pay [carry: mail]

step タグ
  say tagで、弧の上を動くタグに値を書く。
  pay -> ship [tag: #42]

step 運ばない
  say carry: noneで弧だけを光らせ、carry: coinでお金が動くことをコインで見せる。
  ship -> done [carry: none]
  done -> order [carry: coin]
`,fn=`cycle What travels

box order as Take the order
box pay as Wait for payment
box ship as Ship
box done as Close

step Envelope
  say carry: mail sends an envelope along the arc.
  order -> pay [carry: mail]

step Tag
  say tag writes a value on the chip that runs along the arc.
  pay -> ship [tag: #42]

step Nothing carried
  say carry: none only lights the arc, and carry: coin shows money moving as a coin.
  ship -> done [carry: none]
  done -> order [carry: coin]
`,wn=`er 矢印の上を動くもの

table users as 客
  field id: U-7 [key]
  field 残高: 5000円

table orders as 注文
  field id: O-41 [key]
  field 客id: U-7 [ref: users.id]

table pays as 支払い
  field id: P-9 [key]
  field 注文id: O-41 [ref: orders.id]

step タグ
  say tagで、線の上を動くタグに値を書く。タグは線の真ん中で止まる。
  orders.客id -> users.id [tag: U-7]

step 運ばない
  say carry: noneで線だけを光らせる。
  pays.注文id -> orders.id [carry: none]

step コイン
  say carry: coinで、お金が動くことをコインで見せる。
  users.id -> orders.客id [carry: coin]
`,An=`er What travels

table users as Customers
  field id: U-7 [key]
  field balance: $50

table orders as Orders
  field id: O-41 [key]
  field user_id: U-7 [ref: users.id]

table pays as Payments
  field id: P-9 [key]
  field order_id: O-41 [ref: orders.id]

step Chip
  say tag writes a value on the chip that runs along the line. The chip stops halfway.
  orders.user_id -> users.id [tag: U-7]

step Nothing
  say carry: none only lights the line.
  pays.order_id -> orders.id [carry: none]

step Coin
  say carry: coin shows money moving with a coin.
  users.id -> orders.user_id [carry: coin]
`,Sn=`flow 矢印の上を動くもの

box order as 注文を受ける
box pay as 支払いを待つ
box ship as 発送する
box done as 閉じる

step 動く点
  say 手描き風では、何も指定しない線は矢印を順に描く。
  order -> pay: 決済へ

step タグ
  say tagで、線の上を動くタグに値を書く。
  pay -> ship: 発送へ [tag: #42]

step 運ばない
  say carry: noneで線だけを引き、carry: coinでお金が動くことをコインで見せる。
  ship -> done: 閉じる [carry: none]
  done -> finish [carry: coin]
`,Rn=`flow Carried item

box order as Take the order
box pay as Wait for payment
box ship as Ship
box done as Close

step Step mark
  say In the handwritten look, an edge with no cargo draws its arrow.
  order -> pay: To payment

step Tag
  say tag writes a value on a tag that travels along the line.
  pay -> ship: To shipping [tag: #42]

step Nothing
  say carry: none draws only the line, and carry: coin shows money moving as a coin.
  ship -> done: Close [carry: none]
  done -> finish [carry: coin]
`,Dn=`git 矢印の上を動くもの

branch main

step 積む
  say mainにAとBとCを積む。
  commit A on main
  commit B on main
  commit C on main

step 動くタグ
  say 何も書かなければ、ブランチの名前かHEADが線の上を動く。
  HEAD -> A

step タグ
  say tagで、線の上を動くタグに値を書く。タグは着いた所へ移る。
  HEAD -> B [tag: 切り替え]

step コイン
  say carry: coinで、線の上にコインを動かす。
  HEAD -> C [carry: coin]

step 運ばない
  say carry: noneで、何も動かさずに線だけを引く。
  HEAD -> A [carry: none]
`,Cn=`git Carry

branch main

step Commit
  say Add A, B and C on main.
  commit A on main
  commit B on main
  commit C on main

step The moving ref
  say Without carry, the moving ref (a branch name or HEAD) runs along the line.
  HEAD -> A

step Tag
  say tag writes a value on a tag that runs along the line. The moving ref moves to the end.
  HEAD -> B [tag: switch]

step Coin
  say carry: coin runs a coin along the line.
  HEAD -> C [carry: coin]

step Nothing
  say carry: none draws only the line and runs nothing.
  HEAD -> A [carry: none]
`,En=`sequence 矢印の上を動くもの

box 財布
box 店

step 手紙
  say carry: mailで、手紙が線の上を動く。
  財布 -> 店: 注文 [carry: mail]

step タグ
  say tagで、線の上を動くタグに値を書く。
  店 -> 財布: 請求 [tag: #42]

step コイン
  say carry: coinで、お金が動くことをコインで見せる。
  財布 -> 店: 払う [carry: coin]

step 運ばない
  say carry: noneで、何も動かさずに線だけを引く。
  店 -> 財布: 受け取った [carry: none]
`,Tn=`sequence Carry

box wallet as Wallet
box shop as Shop

step Envelope
  say carry: mail sends an envelope along the edge.
  wallet -> shop: order [carry: mail]

step Tag
  say tag writes a value on a tag that runs along the edge.
  shop -> wallet: bill [tag: #42]

step Coin
  say carry: coin shows money moving as a coin.
  wallet -> shop: pay [carry: coin]

step Nothing
  say carry: none draws the edge and runs nothing along it.
  shop -> wallet: received [carry: none]
`,Bn=`state 矢印の上を動くもの

box 注文済み
box 支払い待ち
box 完了

step 手紙
  say carry: mailで、手紙が線の上を動く。
  注文済み -> 支払い待ち: 決済へ [carry: mail]

step タグ
  say tagで、線の上を動くタグに値を書く。
  支払い待ち -> 注文済み: 差し戻す [tag: #42]

step コイン
  say carry: coinで、お金が動くことをコインで見せる。
  注文済み -> 支払い待ち: 払う [carry: coin]

step 運ばない
  say carry: noneで、何も動かさずに線だけを引く。
  支払い待ち -> 完了: 閉じる [carry: none]
`,qn=`state Carry

box ordered as Ordered
box paying as Awaiting payment
box done as Done

step Envelope
  say carry: mail sends an envelope along the edge.
  ordered -> paying: check out [carry: mail]

step Tag
  say tag writes a value on a tag that runs along the edge.
  paying -> ordered: send back [tag: #42]

step Coin
  say carry: coin shows money moving as a coin.
  ordered -> paying: pay [carry: coin]

step Nothing
  say carry: none draws the edge and runs nothing along it.
  paying -> done: close [carry: none]
`,Wn=`time 矢印の上を動くもの

scale slot 12s 6
row ブロック
zoom 0-2

box 提案者 [icon: user]
box ブロック [icon: box]
box 委員会

step 手紙
  say carry: mailで、手紙が線の上を動く。
  提案者 -> ブロック [at: 0, carry: mail]
  now -> 0

step タグ
  say tagで、線の上を動くタグに文字を書く。
  委員会 -> ブロック [at: 1, tag: 票]
  now -> 1

step コイン
  say carry: coinでコインを動かし、carry: noneで線だけを引く。
  提案者 -> ブロック [at: 2, carry: coin]
  委員会 -> ブロック [at: 2, carry: none]
  now -> 2
`,Pn=`time Carry

scale slot 12s 6
row block
zoom 0-2

box proposer [icon: user]
box block [icon: box]
box committee

step Envelope
  say carry: mail sends an envelope along the line.
  proposer -> block [at: 0, carry: mail]
  now -> 0

step Tag
  say tag writes a value on a tag that runs along the line.
  committee -> block [at: 1, tag: vote]
  now -> 1

step Coin
  say carry: coin runs a coin, and carry: none draws only the line.
  proposer -> block [at: 2, carry: coin]
  committee -> block [at: 2, carry: none]
  now -> 2
`,Hn=`tree 矢印の上を動くもの

step 組む
  say 葉を2つ出して、親を組む。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  node 根 of 取引1, 取引2 [hash: 7a21]

step 手紙
  say carry: mailで、手紙が線の上を動く。
  取引1 -> 根 [carry: mail]

step タグ
  say tagで、線の上を動くタグに値を書く。
  取引2 -> 根 [tag: 8b04]

step コイン
  say carry: coinで、線の上にコインを動かす。
  根 -> 取引1 [carry: coin]

step 運ばない
  say carry: noneで、何も動かさずに線だけを引く。
  根 -> 取引2 [carry: none]
`,Un=`tree What travels

step Join
  say Add two leaves and join them under a parent.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]
  node root of tx1, tx2 [hash: 7a21]

step Envelope
  say carry: mail sends an envelope along the line.
  tx1 -> root [carry: mail]

step Tag
  say tag writes a value on a tag that runs along the line.
  tx2 -> root [tag: 8b04]

step Coin
  say carry: coin runs a coin along the line.
  root -> tx1 [carry: coin]

step Nothing
  say carry: none draws the line with nothing on it.
  root -> tx2 [carry: none]
`,Mn=`try チェーン

queue 待ち
chain 鎖 [edit: 量]
ask 名前, 量 [into: 待ち]
press 作る [from: 待ち, into: 鎖, take: 1]

item 甲 [量: 3]
item 乙 [量: 5]

step ブロックをつなぐ
  say chainの行でチェーンを置く。ブロックは、1つ前のブロックのhashをprevに持つ。
  line 鎖: 甲
  line 鎖: 乙

step 中身を書き換える
  say editの項目を書き換えるとhashが変わり、次のブロックのprevと食い違う。
  item 甲 [量: 30]
`,On=`try Chain

queue Pool
chain Blocks [edit: Amount]
ask Name, Amount [into: Pool]
press Build [from: Pool, into: Blocks, take: 1]

item a [Amount: 3]
item b [Amount: 5]

step Link blocks
  say A chain line places a chain. Each block holds the previous block's hash as prev.
  line Blocks: a
  line Blocks: b

step Change a value
  say Changing the edit field changes the hash, and it no longer matches the next block's prev.
  item a [Amount: 30]
`,Ln=`chart 好きな果物 [shape: donut]

item apple as りんご [color: rose]
item orange as みかん [color: amber]
item grape as ぶどう [color: violet]

step 集めた答え
  say itemで比べる項目を宣言し、colorで色を選ぶ。
    ドーナツは宣言した順に12時の向きから弧を並べる。
  set apple: 12
  set orange: 9
  set grape: 4
`,In=`chart Favorite fruit [shape: donut]

item apple as Apple [color: rose]
item orange as Orange [color: amber]
item grape as Grape [color: violet]

step Answers so far
  say item declares an item to compare, and color picks its color.
    A donut lays the arcs from 12 o'clock in the order declared.
  set apple: 12
  set orange: 9
  set grape: 4
`,Nn=`chart 週ごとの来客 [shape: bar]

item shop as 店頭
item web as 通販

step 1週目
  say setで、ステップごとの項目の値を書く。
  set shop: 40
  set web: 25

step 2週目
  say ステップを進めると、棒が前の値から動く。
    setを書かない項目は、前のステップの値を保つ。
  set web: 55
`,Gn=`chart Weekly visitors [shape: bar]

item shop as Store
item web as Online

step Week 1
  say set writes the value of an item for the step.
  set shop: 40
  set web: 25

step Week 2
  say Going to the next step moves the bars from the previous values.
    An item without set keeps its previous value.
  set web: 55
`,Fn=`chart 1日に使う時間 [shape: dots, unit: 1]

item work as 仕事
item rest as 休み
item move as 移動

step 平日
  say 最初の行のshapeで形を選ぶ。
    dotsは件数を点の数で数え、unitで1点が表す時間を決める。donutは割合を弧の角度で、barは量を横棒の長さで描く。
  set work: 9
  set rest: 13
  set move: 2
`,jn=`chart Hours of the day [shape: dots, unit: 1]

item work as Work
item rest as Rest
item move as Travel

step Weekday
  say shape on the first line picks the look.
    dots counts in dots, and unit sets the hours one dot stands for. donut draws shares as arc angles, and bar draws amounts as bar lengths.
  set work: 9
  set rest: 13
  set move: 2
`,Vn=`pipe 確認

box alice as Alice
box pool as Pool

step 量を確かめる
  say Poolが、払う量が最低額以上かを確かめる。
  alice -> pool: 交換
  check pool: 0.05 WETH >= 0.04 WETH

step 持ち主を確かめる
  say 数でない確認は、failを書いた時だけ不合格になる。
  check pool: owner == alice [fail]
  revert pool: 持ち主でない
`,Jn=`pipe Checks

box alice as Alice
box pool as Pool

step Check the amount
  say The pool checks that the amount paid is at least the minimum.
  alice -> pool: swap
  check pool: 0.05 WETH >= 0.04 WETH

step Check the owner
  say A check of anything but numbers fails only with the fail mark.
  check pool: owner == alice [fail]
  revert pool: not the owner
`,zn=`flow 分かれ道の問い

box form as 申し込み
choice ok as 書けている？
box send as 受け付ける [color: green]
box back as 書き直す [color: rose]

ok -> back: いいえ

step 確かめる
  say 分かれ道から出る線には名前を付ける。
  start -> form
  form -> ok: 出す

step 受け付ける
  say 最初のステップより前に書いた線は、今回は通らない道として破線で右へ出る。
  ok -> send: はい
  send -> finish
`,$n=`flow Choice

box form as Form
choice ok as Filled in?
box send as Accept [color: green]
box back as Fix it [color: rose]

ok -> back: No

step Check
  say A choice is a diamond, and each line leaving it has a name.
  start -> form
  form -> ok: Submit

step Accept
  say A line written before the first step is a path not taken, dotted to the right.
  ok -> send: Yes
  send -> finish
`,Yn=`venn 集合の円

item read as 読書
item move as 運動
item cook as 料理 [color: violet]

step 読書
  say itemで集合を宣言し、setで初めて数を書いたステップで円が現れる。円の色はcolorで決める。
  set read: 40

step 運動
  say &でつないだsetは重なりの数で、そのステップで重なりが光る。
  set move: 30
  set read & move: 12

step 料理
  say 円の中には、その集合だけの数が出る。
  set cook: 25
  set read & cook: 10
  set move & cook: 8
  set read & move & cook: 4

step どれにも
  say set noneは、どれにも入らない数を円の外の枠に出す。
  set none: 15
`,Kn=`venn Set circles

item read as Reading
item move as Exercise
item cook as Cooking [color: violet]

step Reading
  say item declares a set, and its circle appears in the step where set first gives its count. color picks the circle color.
  set read: 40

step Exercise
  say A set joined with & is the count of an overlap, and that region lights up in that step.
  set move: 30
  set read & move: 12

step Cooking
  say Each region shows the count only in it.
  set cook: 25
  set read & cook: 10
  set move & cook: 8
  set read & move & cook: 4

step In none
  say set none shows the count in no set in the frame outside the circles.
  set none: 15
`,Qn=`architecture 色

group 手元 as 手元の端末 [color: slate]
  box 利用者 [color: slate]
end

group 店 as 店の仕組み [color: blue]
  box アプリ [color: blue]
  box 決済 [color: coin]
end

step 頼む
  say 箱とグループは、同じ7色から選ぶ。
  利用者 -> アプリ: 買う

step 払う
  say グループの中の箱には、グループと違う色を付けられる。
  アプリ -> 決済: 請求
`,Zn=`architecture Color

group device as Device [color: slate]
  box user as User [color: slate]
end

group shop as Shop system [color: blue]
  box app as App [color: blue]
  box pay as Payment [color: coin]
end

step Ask
  say Boxes and groups pick their color from the same seven roles.
  user -> app: buy

step Pay
  say A box inside a group can take a different role from its group.
  app -> pay: bill
`,Xn=`cycle 色

box draft as 下書き [color: slate]
box review as 審査 [color: amber]
box live as 公開する [color: green]

step 出す
  say colorで、手順の箱に7色から色を選ぶ。
  draft -> review [tag: 下書き]

step 通る
  say 弧とタグは、受ける側の手順の色で光る。
  review -> live [tag: 通った版]
`,ne=`cycle Color roles

box draft as Draft [color: slate]
box review as Review [color: amber]
box live as Publish [color: green]

step Submit
  say color picks one of seven roles for a step box.
  draft -> review [tag: draft]

step Pass
  say The arc and the chip light in the color of the receiving step.
  review -> live [tag: approved]
`,ee=`flow 色

box draft as 下書き [color: slate]
choice ok as 審査を通る？
box live as 公開する [color: green]
box fix as 直す [color: rose]

ok -> fix: いいえ

step 出す
  say colorで、手順の箱に7色から色を選ぶ。分かれ道の色は決まっている。
  draft -> ok: 審査に出す

step 通る
  say 色は意味で選ぶ。終えた手順はgreen、戻す手順はroseのようにそろえる。
  ok -> live: はい
`,ae=`flow Color role

box draft as Draft [color: slate]
choice ok as Review passed?
box live as Publish [color: green]
box fix as Fix it [color: rose]

ok -> fix: No

step Submit
  say color picks one of seven roles for a task box. A choice is drawn in amber.
  draft -> ok: Submit

step Pass
  say Pick roles by meaning, such as green for done and rose for going back.
  ok -> live: Yes
`,oe=`git 色

branch main

box 作業ツリー [color: violet]
box 置き場 [color: amber]

step 積む
  say colorで、箱に7色から色を選ぶ。ブランチの色は、上から順に付く。
  commit A on main
  note 作業ツリー: 変えた

step 控える
  say 色は意味で選ぶ。手元のものはviolet、控えはamberのようにそろえる。
  commit B on main
  note 置き場: 控えた
`,se=`git Color

branch main

box worktree as Worktree [color: violet]
box stash as Stash [color: amber]

step Commit
  say color picks one of seven roles for a box. Branch lanes get their colors in order from the top.
  commit A on main
  note worktree: Changed

step Stash
  say Pick roles by meaning: violet for what is at hand, amber for what is set aside.
  commit B on main
  note stash: Stashed
`,te=`lineup 色

box 待ち
box 選んだ列 [color: amber]

item 自分 [color: amber]
item 甲, 乙

step 並べる
  say colorで、列とカードに7色から色を選ぶ。
  line 待ち: 甲, 自分, 乙

step 選ぶ
  say 色を付けた列は、選んだ時に縁がその色になる。色は意味で選び、自分の分をamberでそろえる。
  line 選んだ列: 自分, 甲
  pick 選んだ列
`,re=`lineup Color

box waiting as Waiting
box chosen as Chosen [color: amber]

item mine [color: amber]
item a, b

step Line up
  say color picks one of seven roles for a lane or a chip.
  line waiting: a, mine, b

step Pick
  say A lane with a color lights up its edge in that color when picked. Pick roles by meaning, such as amber for your own chip.
  line chosen: mine, a
  pick chosen
`,ce=`sankey 色

box pay as 給料 [color: slate]
box live as 暮らし [color: blue]
box save as 貯金 [color: green]

step 受け取る
  say colorで、棒に7色から色を選ぶ。

step 分ける
  say 帯は、先の箱の色で塗る。
  pay -> live: 70%
  pay -> save: 30%
`,le=`sankey Color roles

box pay as Pay [color: slate]
box live as Living [color: blue]
box save as Savings [color: green]

step Get paid
  say color picks one of 7 roles for a bar.

step Split
  say A band takes the color of the box it goes into.
  pay -> live: 70%
  pay -> save: 30%
`,ie=`sequence 色

box 利用者 [color: slate]
box アプリ [color: blue]
box 決済 [color: coin]
box 倉庫 [color: green]

step 頼む
  say colorで箱に色を付ける。blueやcoinなど、7色から選ぶ。
  利用者 -> アプリ: 買う

step 払う
  say 実際の色は色味ごとに決まり、同じ名前の箱は同じ色で描く。
  アプリ -> 決済: 請求
  アプリ -> 倉庫: 出荷
`,pe=`sequence Color

box user as User [color: slate]
box app as App [color: blue]
box pay as Payment [color: coin]
box store as Warehouse [color: green]

step Ask
  say color gives a box one of seven roles, such as blue or coin.
  user -> app: buy

step Pay
  say The palette sets the colors. Boxes with one role share a color.
  app -> pay: bill
  app -> store: ship
`,ge=`state 色

box 下書き [color: slate]
box 審査中 [color: amber]
box 公開中 [color: green]

step 出す
  say colorで、状態の箱に7色から色を選ぶ。
  下書き -> 審査中: 審査に出す

step 通る
  say 色は意味で選ぶ。待つ状態はamber、終えた状態はgreenのようにそろえる。
  審査中 -> 公開中: 通す
`,de=`state Color

box draft as Draft [color: slate]
box review as In review [color: amber]
box live as Published [color: green]

step Submit
  say color picks one of 7 roles for a state box.
  draft -> review: submit

step Approve
  say Pick roles by meaning, such as amber for waiting states and green for finished ones.
  review -> live: approve
`,be=`time 色

scale slot 12s 6
row ブロック [color: blue]
zoom 0-2

box 提案者 [color: violet]
box ブロック [color: blue]

step 色を付ける
  say colorで箱に色を付ける。線は、送る側の箱の色で引く。
  提案者 -> ブロック [at: 0]
  now -> 0

step 印の列
  say 印の列にもcolorを書くと、塗る印がその色になる。
  提案者 -> ブロック [at: 1]
  now -> 1
`,he=`time Color

scale slot 12s 6
row block [color: blue]
zoom 0-2

box proposer [color: violet]
box block [color: blue]

step Add color
  say color gives a box a color role. A line takes the color of the box that sends it.
  proposer -> block [at: 0]
  now -> 0

step Row of marks
  say Write color on a row too, and its marks fill in that color.
  proposer -> block [at: 1]
  now -> 1
`,_e=`tree 色

box 記録 [color: violet]
box 控え [color: amber]

step 葉を出す
  say colorで、箱に7色から色を選ぶ。ツリーの箱の色は決まっている。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  note 記録: 葉が2つ

step 組む
  say 色は意味で選ぶ。元の記録はviolet、控えはamberのようにそろえる。
  node 根 of 取引1, 取引2 [hash: 7a21]
  note 控え: 根 7a21
`,ue=`tree Color roles

box ledger as Ledger [color: violet]
box backup as Backup [color: amber]

step Add leaves
  say color picks one of 7 roles for a box. Tree boxes have fixed colors.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]
  note ledger: 2 leaves

step Join
  say Pick roles by meaning: violet for the original and amber for the backup, say.
  node root of tx1, tx2 [hash: 7a21]
  note backup: root 7a21
`,me=`git commit

branch main

step 積む
  say commit <ID> on <ブランチ>で、ブランチにcommitを積む。ブランチの先が新しいcommitへ進む。
  commit A on main
  commit B on main

step 説明を添える
  say hashとnoteで、丸の外にハッシュと短い説明を添える。
  commit C on main [hash: c41d0e5, note: 価格を丸める]
`,ye=`git Commit

branch main

step Commit
  say commit <id> on <branch> adds a commit to the branch. The branch's ref moves to the new commit.
  commit A on main
  commit B on main

step Add text
  say hash and note put a hash and a short note beside the circle.
  commit C on main [hash: c41d0e5, note: Round prices]
`,ke=`compare 注文画面の見直し
column old as 前 [icon: laptop]
column new as 後 [note: 入力欄を整理, icon: laptop, color: blue]
step 結果を比べる
  row 入力欄: 12個, 4個
  row 所要時間: 5分, 1分
`,xe=`compare Redesign the order form
column old as Before [icon: laptop]
column new as After [note: Fewer fields, icon: laptop, color: blue]
step Compare results
  row Form fields: 12, 4
  row Time needed: 5 min, 1 min
`,ve=`table 送り方を選ぶ
column mail as 普通便 [icon: mail]
column fast as 速達 [note: 翌日に届く, icon: truck, color: blue]
step 比べる
  row 届くまで: 3日, 1日
  row 料金: 500円, 900円
`,fe=`table Choose a delivery service
column mail as Standard [icon: mail]
column fast as Express [note: Arrives the next day, icon: truck, color: blue]
step Compare services
  row Delivery time: 3 days, 1 day
  row Price: $5, $9
`,we=`git コミットの当て直し

branch main
branch topic

step 分かれる
  say mainとtopicにそれぞれcommitを積む。
  commit A on main
  topic from A
  commit C on topic
  commit B on main

step 当て直す
  say HEADをBへ移し、copyでCの変更をBの上に当て直す。ブランチは動かない。
  HEAD -> B
  commit C' on main copy C

step 枝を移す
  say topicをC'へ動かすと、元のCはどのブランチからもたどれなくなり、点線の丸に変わる。
  topic -> C'
`,Ae=`git Replay

branch main
branch topic

step Diverge
  say Add a commit on each of main and topic.
  commit A on main
  topic from A
  commit C on topic
  commit B on main

step Replay
  say Move HEAD to B, and copy replays the change in C on top of B. Branch refs do not move.
  HEAD -> B
  commit C' on main copy C

step Move the branch
  say Move topic to C', and the old C is no longer reached by any ref, so it turns into a dotted circle.
  topic -> C'
`,Se=`git ブランチの削除

branch main [note: 残す枝]
branch topic [note: 消す枝]

step 枝を切る
  say mainにAを積み、Aからtopicを切ってCを積む。HEADはtopicへ移る。
  commit A on main
  topic from A
  commit C on topic

step main へ戻る
  say HEADが指しているブランチは消せない。HEADをAへ動かしてからmainをAに重ね、HEADをmainへ戻す。
  HEAD -> A: main へ戻る
  main -> A

step 枝を消す
  say delete topicでtopicを消す。topicの名前が消え、どのブランチからもたどれなくなったCは点線の丸になる。
  delete topic
`,Re=`git Delete a branch

branch main [note: Kept]
branch topic [note: Deleted]

step Cut
  say Add A on main, cut topic from A and add C. HEAD moves to topic.
  commit A on main
  topic from A
  commit C on topic

step Back to main
  say The branch HEAD points at cannot be deleted. Move HEAD to A, then move main onto A, which puts HEAD back on main.
  HEAD -> A: back to main
  main -> A

step Delete
  say delete topic deletes topic. Its ref is gone, and C, which no branch can reach any more, turns into a dotted circle.
  delete topic
`,De=`heat 注文が多い時間
column sat as 土曜
column sun as 日曜
row morning as 朝
row evening as 夜
step 注文を数える
  set morning.sat: 12
  set morning.sun: 18
  set evening.sat: 42
  set evening.sun: 28
`,Ce=`heat Busiest times for orders
column sat as Saturday
column sun as Sunday
row morning as Morning
row evening as Evening
step Count orders
  set morning.sat: 12
  set morning.sun: 18
  set evening.sat: 42
  set evening.sun: 28
`,Ee=`architecture 矢印の名前

box 甲
box 乙

step 上に置く
  say コロンの後ろが線の名前。書かなければ線の上に置く。
  甲 -> 乙: 上の名前

step 下に置く
  say sideで名前を置く側を選ぶ。above、below、left、rightの4つ。
  乙 -> 甲: 下の名前 [side: below]
`,Te=`architecture Edge label

box a as A
box b as B

step Above
  say The text after the colon is the label. It sits above by default.
  a -> b: label above

step Below
  say side picks where the label sits: above, below, left or right.
  b -> a: label below [side: below]
`,Be=`flow 矢印の名前

box a as 甲
box b as 乙
box c as 丙

step 右に置く
  say コロンの後ろが線の名前。縦の線は書かなければ右に置く。
  a -> b: 右の名前

step 左に置く
  say sideで名前を置く側を選ぶ。above、below、left、rightの4つ。
  b -> c: 左の名前 [side: left]
`,qe=`flow Line label

box a as Alpha
box b as Beta
box c as Gamma

step Right
  say The text after the colon names the line. A vertical line puts it on the right.
  a -> b: right label

step Left
  say side picks where the name goes: above, below, left or right.
  b -> c: left label [side: left]
`,We=`git 矢印の名前

branch main

step 積む
  say mainにAとBを積む。
  commit A on main
  commit B on main

step 上に置く
  say コロンの後ろが線の名前。書かなければ、タグの上に置く。
  HEAD -> A: 切り離す

step 下に置く
  say sideで名前を置く側を選ぶ。above、below、left、rightの4つ。
  HEAD -> B: 戻る [side: below]
`,Pe=`git Edge label

branch main

step Commit
  say Add A and B on main.
  commit A on main
  commit B on main

step Above
  say The text after the colon is the label. Without side it sits above the tags.
  HEAD -> A: detach

step Below
  say side picks where the label sits: above, below, left or right.
  HEAD -> B: go back [side: below]
`,He=`sequence 矢印の名前

box 甲
box 乙

step 上に置く
  say コロンの後ろが線の名前。書かなければ線の上に置く。
  甲 -> 乙: 上の名前

step 下に置く
  say sideで名前を置く側を選ぶ。横の線はaboveかbelow。
  乙 -> 甲: 下の名前 [side: below]
`,Ue=`sequence Edge label

box a as A
box b as B

step Above
  say The text after the colon is the label. It sits above by default.
  a -> b: label above

step Below
  say side picks where the label sits: above or below.
  b -> a: label below [side: below]
`,Me=`state 矢印の名前

box 甲
box 乙

step 上に置く
  say コロンの後ろが線の名前。書かなければ線の上に置く。
  甲 -> 乙: 上の名前

step 下に置く
  say sideで名前を置く側を選ぶ。above、below、left、rightの4つ。
  乙 -> 甲: 下の名前 [side: below]
`,Oe=`state Edge label

box a as A
box b as B

step Above
  say The text after the colon is the label. It sits above by default.
  a -> b: label above

step Below
  say side picks where the label sits: above, below, left or right.
  b -> a: label below [side: below]
`,Le=`time 矢印の名前

scale epoch 6.4min 4
row 確定
point A at 0
point B at 2

step 下に置く
  say コロンの後ろが線の名前。節目どうしの線は、書かなければ線の下に置く。
  note A: 正当化 [color: violet]
  A -> B: 2/3 を超えた [carry: none]

step 上に置く
  say sideで名前を置く側を選ぶ。above、below、left、rightの4つ。
  note B: 正当化 [color: violet]
  A -> B: 次の epoch [carry: none, side: above]
`,Ie=`time Edge label

scale epoch 6.4min 4
row final
point A at 0
point B at 2

step Below
  say The text after the colon is the label. A line between points puts it below unless you say otherwise.
  note A: Justified [color: violet]
  A -> B: over 2/3 [carry: none]

step Above
  say side picks where the label sits: above, below, left or right.
  note B: Justified [color: violet]
  A -> B: next epoch [carry: none, side: above]
`,Ne=`tree 矢印の名前

box 記録

step 組む
  say 葉を2つ出して、親を組む。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  node 根 of 取引1, 取引2 [hash: 7a21]

step 上に置く
  say コロンの後ろが線の名前。書かなければ線の上に置く。
  根 -> 記録: 残す

step 下に置く
  say sideで名前を置く側を選ぶ。above、below、left、rightの4つ。
  記録 -> 根: 照らす [side: below]
`,Ge=`tree Line names

box ledger as Ledger

step Join
  say Add two leaves and join them under a parent.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]
  node root of tx1, tx2 [hash: 7a21]

step Above
  say The text after the colon names the line. Without side it goes above the line.
  root -> ledger: Keep

step Below
  say side picks where the name goes: above, below, left or right.
  ledger -> root: Check [side: below]
`,Fe=`architecture 矢印

box ブラウザ
box サーバー
box DB

step 呼ぶ
  say 線は、送る側のIDから受ける側のIDへ->で引く。
  ブラウザ -> サーバー: GET /items

step 読む
  say 1つのステップに線を何本でも書ける。書いた順に引く。
  サーバー -> DB: SELECT
  DB -> サーバー: 行

step 返す
  say 返す線は逆向きに書く。
  サーバー -> ブラウザ: 200 OK
`,je=`architecture Edge

box browser as Browser
box server as Server
box db as DB

step Call
  say An edge runs from the sender tag to the receiver tag with ->.
  browser -> server: GET /items

step Read
  say One step can hold any number of edges, drawn in the order written.
  server -> db: SELECT
  db -> server: rows

step Reply
  say Write the reply the other way round.
  server -> browser: 200 OK
`,Ve=`cards 矢印

box alice as Alice
box shop as 店

item p1 as 支払い#1 in alice, shop [amount: "3,000円"]

step 呼ぶ
  say 線は、持ち主のIDからカードのIDへ->で引き、:の後ろに名前を書く。
  alice -> p1: 払う

step 受け取る
  say 線は持ち主から出て、使うカードの縁を光らせる。
  shop -> p1: 受け取る
`,Je=`cards Lines

box alice as Alice
box shop as Shop

item p1 as Payment #1 in alice, shop [amount: 30 USD]

step Call
  say A line goes from a column id to a card id with ->, and the name goes after the :.
  alice -> p1: Pay

step Receive
  say The line leaves the column head and lights the edge of the card it calls.
  shop -> p1: Receive
`,ze=`cycle 矢印

box get as 受け付ける
box work as 対応する
box close as 閉じる

step 受ける
  say 線は、前の手順のIDから次の手順のIDへ->で引く。
  get -> work [tag: 問い合わせ]

step 閉じる
  say ステップごとに、通る線を書く。1つ飛ばす線と逆回りの線は書けない。
  work -> close [tag: 答え]

step 次の回へ
  say 最後の手順から最初の手順への線は、次の回へ入る線になる。
  close -> get [tag: 次の件]
`,$e=`cycle Lines

box get as Take it in
box work as Handle it
box close as Close it

step Take in
  say A line goes with -> from one step's id to the id of the next step on the ring.
  get -> work [tag: question]

step Close
  say Each step writes the lines it takes. Lines that skip a step or go backward are refused.
  work -> close [tag: answer]

step Next round
  say A line from the last step to the first one leads into the next round.
  close -> get [tag: next case]
`,Ye=`er 矢印

table users as 客
  field id: U-7 [key]
  field 名前: 田中

table orders as 注文
  field id: O-41 [key]
  field 客id: U-7 [ref: users.id]

step たどる
  say 線は、テーブルのIDと列の名前を.でつないで、->で引く。
  orders.客id -> users.id [tag: U-7]
  pick users.id

step 戻る
  say refでつないだ列どうしなら、どちら向きにも線を引ける。つながっていない列どうしの線は書けない。
  users.id -> orders.客id [tag: U-7]
  pick orders.id
`,Ke=`er Lines

table users as Customers
  field id: U-7 [key]
  field name: Tanaka

table orders as Orders
  field id: O-41 [key]
  field user_id: U-7 [ref: users.id]

step Follow
  say Join the table id and the field name with a dot, and draw the line with ->.
  orders.user_id -> users.id [tag: U-7]
  pick users.id

step Go back
  say Fields linked by ref take a line in either direction. A line between fields that are not linked is refused.
  users.id -> orders.user_id [tag: U-7]
  pick orders.id
`,Qe=`flow 矢印

box get as 受け付ける
choice ok as 担当がいる？
box work as 対応する
box wait as 待つ

ok -> wait: いいえ

step 割り当てる
  say 線は、前の手順のIDから次の手順のIDへ->で引く。
  get -> ok: 調べる

step 進める
  say ステップごとに、通る線を書く。分かれ道から出る線には名前を付ける。
  ok -> work: はい
`,Ze=`flow Line

box get as Accept
choice ok as Owner free?
box work as Handle it
box wait as Wait

ok -> wait: No

step Assign
  say Draw a line with -> from the id of one task to the id of the next.
  get -> ok: Check

step Go on
  say Each step writes the lines it takes. Lines leaving a choice carry a name.
  ok -> work: Yes
`,Xe=`git 矢印

branch main
branch topic

step 積む
  say mainにAとBを積み、Aから切ったtopicにCを積む。
  commit A on main
  commit B on main
  topic from A
  commit C on topic

step HEAD を動かす
  say ブランチの名前からcommitのIDへ->で引くと、ブランチがそのcommitへ動く。HEADから引くと、HEADがブランチから離れる。
  HEAD -> B

step ブランチを動かす
  say ブランチも同じ形で動かす。この線はcommitを作らない。
  main -> C
`,na=`git Edge

branch main
branch topic

step Commit
  say Add A and B on main, cut topic at A, and add C on topic.
  commit A on main
  commit B on main
  topic from A
  commit C on topic

step Move HEAD
  say Draw a line with -> from a ref name to a commit id, and the ref moves there. A line from HEAD detaches HEAD from its branch.
  HEAD -> B

step Move a branch
  say A branch ref moves the same way. A line that moves a ref makes no commit.
  main -> C
`,ea=`match 問い合わせをだれが受けるか
group send as 送り手 [note: 問い合わせる, icon: box, color: slate]
  box a as お客さん
end
group reply as 受け手 [note: 問い合わせに答える, icon: check, color: blue]
  box b as 配送係
end

step 見る
  say 結果を確かめる。
  a -> b: 確かめる
`,aa=`match Who answers each request
group send as Sender [note: Sends a request, icon: box, color: slate]
  box a as Buyer
end
group reply as Receiver [note: Answers requests, icon: check, color: blue]
  box b as Desk
end

step Read
  say Read the result.
  a -> b: Check
`,oa=`net 靴と一緒に買われる物
box shoe as 運動靴 [main, note: 1か月に320足]
box sock as 靴下

step 見る
  say 結果を確かめる。
  shoe -> sock: 確かめる
`,sa=`net What sells together with shoes
box shoe as Running shoes [main, note: 320 pairs a month]
box sock as Socks

step Read
  say Read the result.
  shoe -> sock: Check
`,ta=`sankey 矢印

box fee as 手数料
box pool as 預けた人
box team as 運営

step 集める
  say 取引ごとに手数料を集める。

step 分ける
  say 線は、元のIDから先のIDへ->で引き、:の後ろに量を書く。
  fee -> pool: 80%
  fee -> team: 20%
`,ra=`sankey Lines

box fee as Fees
box pool as Depositors
box team as Team

step Collect
  say Each trade pays a fee.

step Split
  say A line goes from the source id to the target id with ->, and the amount goes after the :.
  fee -> pool: 80%
  fee -> team: 20%
`,ca=`sequence 矢印

box ブラウザ
box サーバー
box DB

step 呼ぶ
  say 線は、送る側のIDから受ける側のIDへ->で引く。
  ブラウザ -> サーバー: GET /items

step 読む
  say 1つのステップに線を何本でも書ける。書いた順に引く。
  サーバー -> DB: SELECT
  DB -> サーバー: 行

step 返す
  say 返す線は逆向きに書く。
  サーバー -> ブラウザ: 200 OK
`,la=`sequence Edge

box browser as Browser
box server as Server
box db as DB

step Call
  say An edge runs from the sender tag to the receiver tag with ->.
  browser -> server: GET /items

step Read
  say One step can hold any number of edges, drawn in the order written.
  server -> db: SELECT
  db -> server: rows

step Reply
  say Write the reply the other way round.
  server -> browser: 200 OK
`,ia=`state 矢印

box 受付
box 対応中
box 解決

step 割り当てる
  say 線は、前の状態のIDから次の状態のIDへ->で引く。
  受付 -> 対応中: 担当を付ける

step 解く
  say ステップごとに、次の状態への線を書く。
  対応中 -> 解決: 直した

step 開き直す
  say 前の状態へ戻る線も同じ形で書く。
  解決 -> 対応中: 再び開く
`,pa=`state Edge

box open as Open
box working as In progress
box solved as Solved

step Assign
  say An edge runs with -> from the state before the move to the state after it.
  open -> working: assign

step Solve
  say Each step writes the edges it moves along.
  working -> solved: fixed

step Reopen
  say An edge back to an earlier state is written the same way.
  solved -> working: reopen
`,ga=`steps 靴を返品して代金を受け取るまで
box apply as 返品を申し込む [note: 注文の画面から, icon: clipboard-list]
box pack as 箱に詰める [note: 届いた時の箱を使う, icon: package]

step 見る
  say 結果を確かめる。
  apply -> pack: 確かめる
`,da=`steps Return shoes and get your money back
box apply as Request a return [note: on the order page, icon: clipboard-list]
box pack as Pack the box [note: use the original box, icon: package]

step Read
  say Read the result.
  apply -> pack: Check
`,ba=`time 矢印

scale slot 12s 6
row ブロック
zoom 0-2

box 提案者
box ブロック

step 列の線
  say atの列の箱どうしを線で結ぶ。何も書かなければ、手紙が動く。
  提案者 -> ブロック [at: 0]
  now -> 0

step 次の列
  say 針は、その列の線が届くまで目盛りの中で待つ。
  提案者 -> ブロック [at: 1]
  now -> 1
`,ha=`time Edge

scale slot 12s 6
row block
zoom 0-2

box proposer
box block

step Column line
  say A line joins the boxes of the column in at. Without carry, an envelope runs along it.
  proposer -> block [at: 0]
  now -> 0

step Next column
  say The needle waits in the unit until the line of that column arrives.
  proposer -> block [at: 1]
  now -> 1
`,_a=`tree 矢印

box 記録

step 組む
  say 葉を2つ出して、親を組む。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  node 根 of 取引1, 取引2 [hash: 7a21]

step 親へ運ぶ
  say 線は、IDからIDへ->で引く。親子の箱どうしの線は、ツリーの線に沿って動く。
  取引1 -> 根

step 箱へ送る
  say 親子でない箱どうしの線は、箱の向き合う辺を結ぶ。
  根 -> 記録
`,ua=`tree Lines

box ledger as Ledger

step Join
  say Add two leaves and join them under a parent.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]
  node root of tx1, tx2 [hash: 7a21]

step Up to the parent
  say Draw a line from id to id with ->. A line between a parent and its child runs along the tree line.
  tx1 -> root

step Over to the box
  say A line between boxes that are not parent and child joins their facing sides.
  root -> ledger
`,ma=`pipe イベント

box alice as Alice
box usdc as USDC
box bob as Bob

hold alice: 100 USDC
hold bob: 0 USDC

step USDCがイベントを出す
  say USDCがAliceの10をBobへ移し、Transferのイベントを出す。
  alice -> usdc: 送る
  move usdc: 10 alice -> bob
  emit usdc: Transfer(alice, bob, 10)

step 呼び出しが戻る
  say 一番外の呼び出しが戻り、イベントが確定する。
  return usdc: true
`,ya=`pipe Events

box alice as Alice
box usdc as USDC
box bob as Bob

hold alice: 100 USDC
hold bob: 0 USDC

step USDC emits an event
  say USDC moves 10 from Alice to Bob and emits a Transfer event.
  alice -> usdc: send
  move usdc: 10 alice -> bob
  emit usdc: Transfer(alice, bob, 10)

step The call returns
  say The outermost call returns, and the event becomes final.
  return usdc: true
`,ka=`pipe 折りたたみ

box alice as Alice
box agg as Aggregator
box pool as Pool
box weth as WETH

hold pool: 10 WETH
hold alice: 0 WETH

step AliceがAggregatorに任せる
  say AliceがAggregatorを呼ぶ。内側のステップは1つの箱にまとまる。
  alice -> agg: まとめて交換 [fold]

step Poolを呼ぶ
  say AggregatorがPoolを呼ぶ。
  agg -> pool: 交換

step WETHを送る
  say PoolがWETHに1を送らせる。
  pool -> weth: 送る
  move weth: 1 pool -> alice
  return weth: true
  return pool: 1 WETH

step 戻る
  say Aggregatorが戻り、変更が確定する。
  return agg: 1 WETH
`,xa=`pipe Folds

box alice as Alice
box agg as Aggregator
box pool as Pool
box weth as WETH

hold pool: 10 WETH
hold alice: 0 WETH

step Alice hands it to the aggregator
  say Alice calls the aggregator. The steps inside fold into one box.
  alice -> agg: swap all [fold]

step Call the pool
  say The aggregator calls the pool.
  agg -> pool: swap

step Send WETH
  say The pool has WETH send 1.
  pool -> weth: send
  move weth: 1 pool -> alice
  return weth: true
  return pool: 1 WETH

step Return
  say The aggregator returns, and the changes become final.
  return agg: 1 WETH
`,va=`compare 注文の画面を直す前と後
column before as 直す前
column after as 直した後 [color: blue]
box orders as 注文
box stock as 在庫
gauge amount as 量の目盛り [limit: 10, unit: 足, over: 上限]

step 見る
  say 結果を確かめる。
  row 書く欄の数: 12個, 4個
  set amount: 4
`,fa=`compare The order page before and after
column before as Before
column after as After [color: blue]
box orders as Order
box stock as Stock
gauge amount as Count [limit: 10, unit: pairs, over: Limit]

step Read
  say Read the result.
  row Fields to fill: 12, 4
  set amount: 4
`,wa=`flow 1日の予算で送金を止める

box agent as AIエージェント
box vi as VeriIntent
box signer as 署名

gauge budget as 1日の予算 [on: vi, limit: 100, unit: USDC, over: 上限を超えたので止める]

step 1件目を送る
  say gaugeで箱の下に棒を置き、setで合計を書く。
  agent -> vi: 40 USDC
  vi -> signer: 署名を頼む
  set budget: 40

step 2件目を送る
  say 値が変わったステップでは、棒の横に増えた量が出る。
  agent -> vi: 40 USDC
  vi -> signer: 署名を頼む
  set budget: 80

step 3件目で止める
  say 上限を超えた分は赤で伸び、overに書いた文字が棒の下に出る。
  agent -> vi: 40 USDC
  set budget: 120
`,Aa=`flow Stop payments at the daily budget

box agent as AI agent
box vi as VeriIntent
box signer as Signer

gauge budget as Daily budget [on: vi, limit: 100, unit: USDC, over: Stopped over the limit]

step Send the first
  say gauge places a gauge under the box that holds the amount, and set writes the total of the step.
  agent -> vi: 40 USDC
  vi -> signer: Ask to sign
  set budget: 40

step Send the second
  say A step that changes the value shows the change in a tag beside the bar.
  agent -> vi: 40 USDC
  vi -> signer: Ask to sign
  set budget: 80

step Stop at the third
  say The part over the limit grows in red, and the over text shows under the gauge.
  agent -> vi: 40 USDC
  set budget: 120
`,Sa=`heat 注文が多い曜日と時間
column mon as 月
column tue as 火
row morning as 朝
row noon as 昼
box orders as 注文
box stock as 在庫
gauge amount as 量の目盛り [limit: 10, unit: 足, over: 上限]

step 見る
  say 結果を確かめる。
  set amount: 4
`,Ra=`heat When orders come in
column mon as Mon
column tue as Tue
row morning as Morning
row noon as Noon
box orders as Order
box stock as Stock
gauge amount as Count [limit: 10, unit: pairs, over: Limit]

step Read
  say Read the result.
  set amount: 4
`,Da=`lineup 1日の予算と送金の列

box queue as 待ち
box sent as 送った

item p1, p2, p3

gauge budget as 1日の予算 [on: sent, limit: 100, unit: USDC, over: 上限を超えたので止める]

step 並べる
  say gaugeで箱の下に棒を置く。値を書く前の棒は、0から始まる。
  line queue: p1, p2, p3

step 2件を送る
  say setで合計を書くと、棒がその値まで動く。
  line queue: p3
  line sent: p1, p2
  set budget: 80

step 3件目を送る
  say 上限を超えた分は赤で伸び、overに書いた文字が棒の下に出る。
  line queue:
  line sent: p1, p2, p3
  set budget: 120
`,Ca=`lineup Daily budget and payments

box queue as Waiting
box sent as Sent

item p1, p2, p3

gauge budget as Daily budget [on: sent, limit: 100, unit: USDC, over: Stopped over the limit]

step Line up
  say gauge places a gauge under the box that holds the amount. Before any set, the gauge starts at 0.
  line queue: p1, p2, p3

step Send two
  say set writes the total of the step, and the bar moves to that value.
  line queue: p3
  line sent: p1, p2
  set budget: 80

step Send the third
  say The part over the limit grows in red, and the over text shows under the gauge.
  line queue:
  line sent: p1, p2, p3
  set budget: 120
`,Ea=`scale 白い運動靴の残り [unit: 足]
range 0 100
band 足りない: 0 20 [color: rose]
band ちょうどよい: 20 70 [color: green]
box orders as 注文
box stock as 在庫
gauge amount as 量の目盛り [limit: 10, unit: 足, over: 上限]

step 見る
  say 結果を確かめる。
  set amount: 4
`,Ta=`scale White running shoes in stock [unit: pairs]
range 0 100
band Too few: 0 20 [color: rose]
band Just right: 20 70 [color: green]
box orders as Order
box stock as Stock
gauge amount as Count [limit: 10, unit: pairs, over: Limit]

step Read
  say Read the result.
  set amount: 4
`,Ba=`table 靴の送り方を比べる
column mail as 普通便 [icon: mail]
column fast as 速達 [main, icon: bolt]
box orders as 注文
box stock as 在庫
gauge amount as 量の目盛り [limit: 10, unit: 足, over: 上限]

step 見る
  say 結果を確かめる。
  row 届くまで: 3日, 1日
  set amount: 4
`,qa=`table Ways to ship the shoes
column mail as Standard [icon: mail]
column fast as Express [main, icon: bolt]
box orders as Order
box stock as Stock
gauge amount as Count [limit: 10, unit: pairs, over: Limit]

step Read
  say Read the result.
  row Arrives in: 3 days, 1 day
  set amount: 4
`,Wa=`pipe 要点

box alice as Alice
box vault as Vault

hold vault: total 0

step 預ける
  say AliceがVaultに預け、Vaultが預かった額を書き込む。
  gist 書き込んだ値は、一番外の呼び出しが戻るまで暫定のまま
  alice -> vault: 預ける
  write vault: total 100

step 戻る
  say Vaultが戻る。
  gist 一番外の呼び出しが戻った時に、全ての変更が確定する
  return vault: ok
`,Pa=`pipe Key points

box alice as Alice
box vault as Vault

hold vault: total 0

step Deposit
  say Alice deposits into the vault, and the vault writes the amount it holds.
  gist The written value stays provisional until the outermost call returns
  alice -> vault: deposit
  write vault: total 100

step Return
  say The vault returns.
  gist Every change becomes final when the outermost call returns
  return vault: ok
`,Ha=`architecture グループ

group 手元 as 手元の端末 [note: 利用者の側, color: slate, icon: user]
  box ブラウザ
end

group 雲 as クラウド [note: サービスの側, color: blue, icon: cloud]
  box アプリ
  box DB
end

step 開く
  say groupからendまでの箱を、1つのグループに囲む。
  ブラウザ -> アプリ: 開く

step 読む
  say グループにも、説明と色とアイコンを付けられる。
  アプリ -> DB: 読む
`,Ua=`architecture Group

group device as Device [note: the user side, color: slate, icon: user]
  box browser as Browser
end

group cloud as Cloud [note: the service side, color: blue, icon: cloud]
  box app as App
  box db as DB
end

step Open
  say The boxes between group and end sit inside one group.
  browser -> app: open

step Read
  say A group takes small text, a color role and a picture too.
  app -> db: read
`,Ma=`match 問い合わせをだれが受けるか
group send as 送り手 [note: 問い合わせる, icon: box, color: slate]
  box a as お客さん
end
group reply as 受け手 [note: 問い合わせに答える, icon: check, color: blue]
  box b as 配送係
end

step 見る
  say 結果を確かめる。
  a -> b: 確かめる
`,Oa=`match Who answers each request
group send as Sender [note: Sends a request, icon: box, color: slate]
  box a as Buyer
end
group reply as Receiver [note: Answers requests, icon: check, color: blue]
  box b as Desk
end

step Read
  say Read the result.
  a -> b: Check
`,La=`net 靴と一緒に買われる物
group shelf as 売り場 [icon: box, note: 靴と小物, color: blue]
  box shoe as 運動靴 [main]
  box sock as 靴下
end

step 見る
  say 結果を確かめる。
  shoe -> sock: 確かめる
`,Ia=`net What sells together with shoes
group shelf as Store [icon: box, note: Shoes and accessories, color: blue]
  box shoe as Shoes [main]
  box sock as Socks
end

step Read
  say Read the result.
  shoe -> sock: Check
`,Na=`sequence 注文の一覧を取る
group send as 送り手 [note: 問い合わせる, icon: box, color: slate]
  box a as お客さん
end
group reply as 受け手 [note: 問い合わせに答える, icon: check, color: blue]
  box b as 配送係
end

step 見る
  say 結果を確かめる。
  a -> b: 確かめる
`,Ga=`sequence Fetch the order list
group send as Sender [note: Sends a request, icon: box, color: slate]
  box a as Buyer
end
group reply as Receiver [note: Answers requests, icon: check, color: blue]
  box b as Desk
end

step Read
  say Read the result.
  a -> b: Check
`,Fa=`pipe 残高

box alice as Alice
box usdc as USDC
box bob as Bob

layout auto

hold alice: 100 USDC
hold bob: 0 USDC

step USDCが残高を移す
  say USDCがAliceの10をBobへ移す。移した分はまだ確定していない。
  alice -> usdc: 送る
  move usdc: 10 alice -> bob

step USDCが発行する
  say USDCがAliceに5を発行する。発行すると、受け手の残高だけが増える。
  mint usdc: 5 -> alice

step USDCが焼く
  say USDCがBobの3をバーン（焼却）する。持ち主の残高だけが減る。
  burn usdc: 3 bob

step 呼び出しが戻る
  say 一番外の呼び出しが戻り、移した分が確定する。
  return usdc: true
`,ja=`pipe Tanks

box alice as Alice
box usdc as USDC
box bob as Bob

layout auto

hold alice: 100 USDC
hold bob: 0 USDC

step USDC moves a balance
  say USDC moves 10 from Alice to Bob. The move is pending.
  alice -> usdc: send
  move usdc: 10 alice -> bob

step USDC mints
  say USDC mints 5 to Alice. A mint fills only the receiver's tank.
  mint usdc: 5 -> alice

step USDC burns
  say USDC burns 3 of Bob's. A burn drains only the holder's tank.
  burn usdc: 3 bob

step The call returns
  say The outermost call returns, and the move becomes final.
  return usdc: true
`,Va=`architecture アイコン

group 雲 as クラウド [icon: cloud]
  box アプリ [icon: app]
  box DB [icon: db]
end

group 手元 as 手元の端末 [icon: user]
  box 利用者 [icon: user]
end

step 開く
  say 箱にもグループにも、iconでアイコンを付けられる。
  利用者 -> アプリ: 開く

step 読む
  say グループのアイコンは、グループの名前の左に置く。
  アプリ -> DB: 読む
`,Ja=`architecture Icon

group cloud as Cloud [icon: cloud]
  box app as App [icon: app]
  box db as DB [icon: db]
end

group device as Device [icon: user]
  box user as User [icon: user]
end

step Open
  say Both boxes and groups take a picture with icon.
  user -> app: open

step Read
  say A group shows its picture left of the group name.
  app -> db: read
`,za=`cycle アイコン

box draft as 下書き [icon: doc]
box review as 審査 [icon: clock]
box live as 公開 [icon: globe]

step 出す
  say iconで手順の箱にアイコンを付ける。
  draft -> review [tag: 下書き]

step 通る
  say アイコンは名前の上に置く。
  review -> live [tag: 通った版]
`,$a=`cycle Icons

box draft as Draft [icon: doc]
box review as Review [icon: clock]
box live as Publish [icon: globe]

step Submit
  say icon puts a picture on a step box.
  draft -> review [tag: draft]

step Pass
  say The picture sits above the name.
  review -> live [tag: approved]
`,Ya=`flow アイコン

box draft as 下書き [icon: doc]
box review as 審査 [icon: clock]
box live as 公開 [icon: globe]

step 出す
  say iconで手順の箱にアイコンを付ける。
  draft -> review: 審査に出す

step 通る
  say アイコンは名前の上に置く。
  review -> live: 通す
`,Ka=`flow Icon

box draft as Draft [icon: doc]
box review as Review [icon: clock]
box live as Live [icon: globe]

step Submit
  say icon puts a picture on a task box.
  draft -> review: Submit

step Pass
  say The picture sits above the name.
  review -> live: Pass
`,Qa=`git アイコン

branch main

box 作業ツリー [icon: doc]
box 遠く as 遠くの repo [icon: cloud]

step 積む
  say iconで箱にアイコンを付ける。
  commit A on main
  note 作業ツリー: A を書いた

step 送る
  say アイコンは箱の名前の上に置く。
  commit B on main
  note 遠く: B を受け取った
`,Za=`git Icon

branch main

box worktree as Worktree [icon: doc]
box remote as Remote repo [icon: cloud]

step Commit
  say icon puts a picture on a box.
  commit A on main
  note worktree: Wrote A

step Push
  say The picture sits above the box name.
  commit B on main
  note remote: Received B
`,Xa=`pipe アイコン

box alice as Alice
box vault as Vault [icon: shield]

step AliceがVaultを呼ぶ
  say 形を書いた箱は、その形で描く。
  alice -> vault: 預ける

step Vaultが戻る
  say 呼ばれた側が戻ると、呼び出しが終わる。
  return vault: ok
`,no=`pipe Icons

box alice as Alice
box vault as Vault [icon: shield]

step Alice calls the vault
  say A party with an icon is drawn with that shape.
  alice -> vault: deposit

step The vault returns
  say When the callee returns, the call pipe closes.
  return vault: ok
`,eo=`sankey 100件の注文がどうなったか
box all as 注文 [icon: box]
box done as そのまま届いた [color: green]

step 見る
  say 結果を確かめる。
  all -> done: 82
`,ao=`sankey What happened to 100 orders
box all as Orders [icon: box]
box done as Delivered [color: green]

step Read
  say Read the result.
  all -> done: 82
`,oo=`sequence アイコン

box 利用者 [icon: user]
box アプリ [icon: app]
box 鍵 as 鍵の置き場 [icon: key]
box DB [icon: db]

step 開く
  say iconで箱の名前の上にアイコンを置く。userやdbなどの名前で選ぶ。
  利用者 -> アプリ: 開く

step 読む
  say アイコンがあると、名前を読む前に、箱が何かを見分けられる。
  アプリ -> 鍵: 鍵を借りる
  アプリ -> DB: 読む
`,so=`sequence Icon

box user as User [icon: user]
box app as App [icon: app]
box vault as Key vault [icon: key]
box db as DB [icon: db]

step Open
  say icon puts a picture above the box name, such as user or db.
  user -> app: open

step Read
  say The picture tells what a box is before you read its name.
  app -> vault: borrow key
  app -> db: read
`,to=`state アイコン

box 下書き [icon: doc]
box 審査中 [icon: clock]
box 公開中 [icon: globe]

step 出す
  say iconで状態の箱にアイコンを付ける。
  下書き -> 審査中: 審査に出す

step 通る
  say 動くものは、着いた状態のアイコンの横に留まる。
  審査中 -> 公開中: 通す
`,ro=`state Icon

box draft as Draft [icon: doc]
box review as In review [icon: clock]
box live as Published [icon: globe]

step Submit
  say icon puts a picture on a state box.
  draft -> review: submit

step Approve
  say The carried item rests in the slot beside the icon of the state it reaches.
  review -> live: approve
`,co=`time アイコン

scale slot 12s 6
row ブロック
zoom 0-2

box 提案者 [icon: user]
box ブロック [icon: box]

step 絵を付ける
  say iconで、箱の名前の上にアイコンを付ける。
  提案者 -> ブロック [at: 0]
  now -> 0

step 続ける
  say 使えるアイコンの名前は、アイコンのページに並んでいる。
  提案者 -> ブロック [at: 1]
  now -> 1
`,lo=`time Icon

scale slot 12s 6
row block
zoom 0-2

box proposer [icon: user]
box block [icon: box]

step Add an icon
  say icon puts a picture above the box name.
  proposer -> block [at: 0]
  now -> 0

step Next
  say The icon names you can use are listed on the icon part page.
  proposer -> block [at: 1]
  now -> 1
`,io=`tree アイコン

box 記録 [icon: doc]
box 遠く as 遠くの台帳 [icon: cloud]

step 葉を出す
  say iconで箱にアイコンを付ける。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  note 記録: 葉が2つ

step 組む
  say アイコンは箱の名前の上に置く。
  node 根 of 取引1, 取引2 [hash: 7a21]
  note 遠く: 根を受け取った
`,po=`tree Icons

box ledger as Ledger [icon: doc]
box remote as Remote ledger [icon: cloud]

step Add leaves
  say icon gives a box a picture.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]
  note ledger: 2 leaves

step Join
  say The picture sits above the box name.
  node root of tx1, tx2 [hash: 7a21]
  note remote: got the root
`,go=`mind 考え

step 題を置く
  say ofのないideaの行が、真ん中のテーマになる。
  idea 題 as 考える題

step 枝を伸ばす
  say of <親>を書いた考えは、そのステップで、親からの枝と一緒に現れる。
  idea 左 as 左の枝 of 題 [color: blue]
  idea 右 as 右の枝 of 題

step 葉を足す
  say 枝の先の考えは枝の外側に並び、枝の色を引き継ぐ。
  idea 葉1 as 左の葉 of 左
  idea 葉2 as 右の葉 of 右
`,bo=`mind Ideas

step Put the title
  say An idea line without of becomes the centre.
  idea title as The topic

step Grow branches
  say An idea with of <parent> appears in its step with a branch line from its parent.
  idea left as Left branch of title [color: blue]
  idea right as Right branch of title

step Add leaves
  say Leaves sit outside their branch and take its color.
  idea leaf1 as Left leaf of left
  idea leaf2 as Right leaf of right
`,ho=`lineup 担当表のカード

box 待ち

item 甲, 乙 [color: amber]
item 丙
item 済1, 済2 [color: green, label: ✓]

step 並べる
  say itemで、列に並べるカードを最初のstepより前に宣言する。colorで色を付ける。
  line 待ち: 甲, 乙, 丙

step 文字を載せる
  say labelで、カードに4文字まで載せる。
  line 待ち: 甲, 乙, 丙, 済1, 済2
`,_o=`lineup Chips

box waiting as Waiting

item a, b [color: amber]
item c
item done1, done2 [color: green, label: ✓]

step Line up
  say item declares the chips the lanes hold, before the first step. color fills a chip.
  line waiting: a, b, c

step Add labels
  say label puts up to 4 characters on a chip.
  line waiting: a, b, c, done1, done2
`,uo=`tree ツリーの葉

step 葉を出す
  say leafの行で葉を出す。hashに値を書くと、箱に値を、下にIDを出す。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]

step 親を組む
  say IDは最初のステップから出ていて、葉が現れると点線で結ばれる。
  node 根 of 取引1, 取引2 [hash: 7a21]
`,mo=`tree Leaf and card

step Add leaves
  say A leaf line adds a leaf. With a hash, the box shows the value and a card below shows the id.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]

step Join
  say Cards are there from the first step, and a dotted line ties them to the leaf when it appears.
  node root of tx1, tx2 [hash: 7a21]
`,yo=`lineup 凡例

box 窓口

item 申請, 照会 [note: 届いた書類]
item 至急 [color: amber, note: 急ぎの書類]

step 並べる
  say itemの説明は、図の下の凡例に1行ずつ出る。
  line 窓口: 至急, 申請, 照会
`,ko=`lineup Legend

box Desk

item apply, query [note: A paper that arrived]
item rush [color: amber, note: An urgent paper]

step Line up
  say Item notes appear in the legend under the diagram, one row per note.
  line Desk: rush, apply, query
`,xo=`sequence 時間の線

box 利用者
box アプリ
box サーバー

step 開く
  say シーケンス図では、箱の下に縦の線が伸び、上から下へ時間が進む。
  利用者 -> アプリ: 開く

step 取りに行く
  say ステップが進むほど、線は下の行に引かれる。
  アプリ -> サーバー: 読む
  サーバー -> アプリ: 返す
`,vo=`sequence Lifeline

box user as User
box app as App
box server as Server

step Open
  say A line runs down from each box, and time moves down the page.
  user -> app: open

step Fetch
  say Each later step draws its edges on a lower row.
  app -> server: read
  server -> app: data
`,fo=`lineup カードの上限

box やること
box 作業中 [color: violet, limit: 2]

item 検索, 通知, 決済

step 並べる
  say やることに3件を並べる。
  line やること: 検索, 通知, 決済

step 取る
  say limit: 2の列には、カードを2枚まで並べられる。
  line 作業中: 検索, 通知
  line やること: 決済
`,wo=`lineup Limit

box Todo
box Doing [color: violet, limit: 2]

item search, notify, pay

step Queue
  say Three chips wait in Todo.
  line Todo: search, notify, pay

step Take
  say A box with limit: 2 holds at most two chips.
  line Doing: search, notify
  line Todo: pay
`,Ao=`lineup 列の中のカード

box 待ち
box 箱詰め

item 甲 [color: amber]
item 乙, 丙, 丁

step 並べる
  say ステップの中のlineで、列のカードを書いた順に並べる。
  line 待ち: 甲, 乙, 丙, 丁

step 並べ替える
  say ほかの列にあったカードは、そこから移ってくる。元の列を書かなければ、元の場所にも残る。
  line 箱詰め: 丙, 甲, 乙

step 減らす
  say 列から外したカードは消える。1列に並べられるのは12枚まで。
  line 待ち: 丁
`,So=`lineup Lane order

box waiting as Waiting
box packed as Packed

item a [color: amber]
item b, c, d

step Line up
  say A line line inside a step lines up the chips of a lane in the order written.
  line waiting: a, b, c, d

step Reorder
  say A chip that was in another lane slides over from its seat. If that lane is not rewritten, the chip stays there too.
  line packed: c, a, b

step Remove
  say A chip left out of a lane disappears. A lane holds up to 12 chips.
  line waiting: d
`,Ro=`architecture リンク

box アプリ
box 決済 as 決済の仕組み [link: https://github.com/cardene777/dragon]

step 頼む
  say linkで箱にリンク先を書くと、箱を押した時にリンク先へ移れる。
  アプリ -> 決済: 請求

step 返す
  say 箱の中の仕組みを別の図に描いた時は、その図のページをリンク先にする。
  決済 -> アプリ: 済
`,Do=`architecture Link

box app as App
box pay as Payment system [link: https://github.com/cardene777/dragon]

step Ask
  say link on a box makes the box a link to that place in the drawn diagram.
  app -> pay: Charge

step Answer
  say When another diagram draws what is inside the box, link to its page.
  pay -> app: Done
`,Co=`cycle リンク

box order as 注文を受ける
box pay as 支払いを確かめる [link: https://github.com/cardene777/dragon]

step 受ける
  say linkで手順の箱にリンク先を書くと、箱を押した時にリンク先へ移れる。
  order -> pay [tag: 注文]

step 確かめる
  say 確かめ方を別の図に描いた時は、その図のページをリンク先にする。
  pay -> order [tag: 次の注文]
`,Eo=`cycle Links

box order as Take the order
box pay as Check the payment [link: https://github.com/cardene777/dragon]

step Take
  say link gives a step box a target. Press the box in the drawn diagram to go there.
  order -> pay [tag: order]

step Check
  say When the check is drawn in another diagram, link to that diagram's page.
  pay -> order [tag: next order]
`,To=`flow リンク

box order as 注文を受ける
box pay as 支払いを確かめる [link: https://github.com/cardene777/dragon]

step 受ける
  say linkで手順の箱にリンク先を書くと、箱を押した時にリンク先へ移れる。
  start -> order

step 確かめる
  say 確かめ方を別の図に描いた時は、その図のページをリンク先にする。
  order -> pay: 払った
  pay -> finish
`,Bo=`flow Link

box order as Take the order
box pay as Check the payment [link: https://github.com/cardene777/dragon]

step Take
  say link gives a task box a target, so pressing the box in the drawn figure opens it.
  start -> order

step Check
  say When the check has its own diagram, link to that page.
  order -> pay: Paid
  pay -> finish
`,qo=`git リンク

branch main

box 遠く as 遠くの repo [link: https://github.com/cardene777/dragon]

step 積む
  say linkで箱にリンク先を書くと、箱を押した時にリンク先へ移れる。
  commit A on main

step 送る
  say リンク先は、/で始まるパスか、http://かhttps://で始まるURLで書く。
  commit B on main
  note 遠く: B を受け取った
`,Wo=`git Link

branch main

box remote as Remote repo [link: https://github.com/cardene777/dragon]

step Commit
  say link on a box makes the box a link to that place in the drawn diagram.
  commit A on main

step Push
  say Write a path that starts with / or a URL that starts with http:// or https://.
  commit B on main
  note remote: Received B
`,Po=`sequence リンク

box 利用者
box 認可 as 認可サーバー [link: https://github.com/cardene777/dragon]

step 頼む
  say linkで箱にリンク先を書くと、箱を押した時にリンク先へ移れる。
  利用者 -> 認可: 許可を求める

step 返す
  say リンク先は、/で始まるパスか、http://かhttps://で始まるURLで書く。
  認可 -> 利用者: 許可した
`,Ho=`sequence Link

box user as User
box auth as Auth server [link: https://github.com/cardene777/dragon]

step Ask
  say link on a box makes the box a link to that place in the drawn diagram.
  user -> auth: Ask for access

step Answer
  say Write a path that starts with / or a URL that starts with http:// or https://.
  auth -> user: Granted
`,Uo=`state リンク

box 注文 as 注文を受けた
box 支払い as 支払いを確かめる [link: https://github.com/cardene777/dragon]

step 受ける
  say linkで状態の箱にリンク先を書くと、箱を押した時にリンク先へ移れる。
  start -> 注文

step 確かめる
  say 確かめ方を別の図に描いた時は、その図のページをリンク先にする。
  注文 -> 支払い: 払った
  支払い -> finish
`,Mo=`state Link

box order as Order received
box check as Checking payment [link: https://github.com/cardene777/dragon]

step Receive
  say link on a state box makes the box a link to that place in the drawn diagram.
  start -> order

step Check
  say When another diagram draws how the check works, link to its page.
  order -> check: Paid
  check -> finish
`,Oo=`time リンク

scale slot 12s 6
row ブロック
zoom 0-2

box 提案者
box ブロック [link: https://github.com/cardene777/dragon]

step 頼む
  say linkで箱にリンク先を書くと、箱を押した時にリンク先へ移れる。
  提案者 -> ブロック [at: 0]
  now -> 0

step 続ける
  say 箱の中の仕組みを別の図に描いた時は、その図のページをリンク先にする。
  提案者 -> ブロック [at: 1]
  now -> 1
`,Lo=`time Link

scale slot 12s 6
row block
zoom 0-2

box proposer
box block [link: https://github.com/cardene777/dragon]

step Ask
  say link on a box makes the box a link to that place in the drawn diagram.
  proposer -> block [at: 0]
  now -> 0

step Next
  say When another diagram draws what is inside the box, link to its page.
  proposer -> block [at: 1]
  now -> 1
`,Io=`tree リンク

box 遠く as 遠くの台帳 [link: https://github.com/cardene777/dragon]

step 葉を出す
  say linkで箱にリンク先を書くと、箱を押した時にリンク先へ移れる。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]

step 組む
  say リンク先は、/で始まるパスか、http://かhttps://で始まるURLで書く。
  node 根 of 取引1, 取引2 [hash: 7a21]
  note 遠く: 根を受け取った
`,No=`tree Links

box remote as Remote ledger [link: https://github.com/cardene777/dragon]

step Add leaves
  say link gives a box a target. Clicking the box in the drawn diagram goes there.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]

step Join
  say Write a path starting with / or a URL starting with http:// or https://.
  node root of tx1, tx2 [hash: 7a21]
  note remote: got the root
`,Go=`try 記録の列

queue 甲組 [order: 期限]
queue 乙組 [order: 期限]
log 記録 [all: 答え = 可, yes: 通す, no: 戻す]
ask 名前, 組, 答え, 期限 [into: 組]
choose 組: 甲組, 乙組
choose 答え: 可, 不可
press 甲組を決める [from: 甲組, into: 記録, take: 2]
press 乙組を決める [from: 乙組, into: 記録, take: 2]
side 甲組, 乙組

item 一 [組: 甲組, 答え: 可, 期限: 3]
item 二 [組: 甲組, 答え: 可, 期限: 2]
item 三 [組: 乙組, 答え: 不可, 期限: 4]

step 組ごとに並ぶ
  say intoに組の項目を書くと、カードは、組で選んだ値と同じIDの待ち行列に並ぶ。
  line 甲組: 一, 二
  line 乙組: 三

step 選んだ組へ送る
  say 組に乙組を選んで送ると、カードは乙組に入る。
  ask 四, 乙組, 可, 1

step 記録にまとめる
  say ボタンを押すと、待ち行列の上から2件が1つの記録にまとまる。記録は番号と中のカードだけを持ち、prevとhashを持たない。
  press 甲組を決める

step 印を出す
  say allの項目がすべて「可」なら「通す」、1つでも違えば「戻す」の印が付く。
  press 乙組を決める
`,Fo=`try Log

queue GroupA [order: Due]
queue GroupB [order: Due]
log Records [all: Vote = Yes, yes: Pass, no: Return]
ask Name, Group, Vote, Due [into: Group]
choose Group: GroupA, GroupB
choose Vote: Yes, No
press DecideA [from: GroupA, into: Records, take: 2]
press DecideB [from: GroupB, into: Records, take: 2]
side GroupA, GroupB

item a [Group: GroupA, Vote: Yes, Due: 3]
item b [Group: GroupA, Vote: Yes, Due: 2]
item c [Group: GroupB, Vote: No, Due: 4]

step Lined up by group
  say With a field in into, a chip joins the queue whose id matches the value chosen for that field.
  line GroupA: a, b
  line GroupB: c

step Send to the chosen group
  say Choose GroupB and send, and the chip enters GroupB.
  ask d, GroupB, Yes, 1

step Gather into a record
  say Pressing the button gathers the top 2 chips of the queue into one numbered record. A record holds only its number and chips, with no prev or hash.
  press DecideA

step Show the mark
  say When every all field is Yes the record gets Pass, and if even one differs it gets Return.
  press DecideB
`,jo=`matrix マスに入れる項目

axis 手間 [from: 小さい, to: 大きい]
axis 効き目 [from: 小さい, to: 大きい]

box now as 今やる
box plan as 計画する
box spare as 手が空いたら
box drop as やらない

item login as ログインを速く
item pay as 決済を足す
item word as 文言の直し
item docs as 手引きを足す

step 並べる
  say itemの行で項目を宣言すると、左の一覧に書いた順に並ぶ。

step 置く
  say lineの行で、項目を一覧からマスへ移す。
  line now: login
  line plan: pay

step まとめて置く
  say ,で区切ると、1行で複数の項目を置ける。
  line spare: word, docs
`,Vo=`matrix Placed items

axis Effort [from: low, to: high]
axis Impact [from: low, to: high]

box now as Do now
box plan as Plan it
box spare as When free
box drop as Skip

item login as Faster login
item pay as Add payments
item word as Fix wording
item docs as Add a guide

step Line up
  say Each item line declares an item, and the items wait in the list on the left in written order.

step Place
  say A line line slides an item's card from the list into an area.
  line now: login
  line plan: pay

step Place several
  say Separate items with , to place any number on one line.
  line spare: word, docs
`,Jo=`git merge commit

branch main
branch topic

step 分かれる
  say mainとtopicにそれぞれcommitを積む。
  commit A on main
  topic from A
  commit C on topic
  commit B on main

step 取り込む
  say mergeでtopicを取り込むと、BとCの2つを親に持つMができる。mainだけが進む。
  commit M on main merge topic
`,zo=`git Merge commit

branch main
branch topic

step Diverge
  say Add a commit on each of main and topic.
  commit A on main
  topic from A
  commit C on topic
  commit B on main

step Merge
  say merge brings topic in and makes M, with B and C as parents. Only main's ref moves.
  commit M on main merge topic
`,$o=`tree ツリーの親

step 葉を出す
  say 親を組む前に、子になる葉を書く。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  leaf 取引3 [hash: c41d]
  leaf 取引4 [hash: e5f8]

step 親を組む
  say nodeの行で、ofの後ろに書いた子をまとめる親を作る。親は子の上に置かれる。
  node 左 of 取引1, 取引2 [hash: 7a21]
  node 右 of 取引3, 取引4 [hash: b9e4]

step 根まで組む
  say 親を持たない箱が最後に1つ残り、それが根になる。
  node 根 of 左, 右 [hash: e71c]
`,Yo=`tree Parent node

step Add leaves
  say Write the leaves that become children before the parent.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]
  leaf tx3 [hash: c41d]
  leaf tx4 [hash: e5f8]

step Build parents
  say A node line builds a parent from the children written after of. The parent sits above the middle of them.
  node left of tx1, tx2 [hash: 7a21]
  node right of tx3, tx4 [hash: b9e4]

step Up to the root
  say One box is left without a parent at the end. That box is the root.
  node root of left, right [hash: e71c]
`,Ko=`architecture 箱の説明

group 手元 as 手元の端末 [note: 利用者の側]
  box 財布 [note: 残高 5000 円]
end

group 売り場 as 店の仕組み [note: 売る側]
  box 店 as 店のアプリ [note: 待っている]
end

step 払う
  say noteで箱とグループの名前の下に説明を添える。
  財布 -> 店: 1200 円 [carry: coin]

step 書き換える
  say ステップの中のnoteで、そのステップから箱の説明を書き換える。
  note 財布: 残高 3800 円
  note 店: 受け取った
`,Qo=`architecture Note

group device as Device [note: the user side]
  box wallet as Wallet [note: balance 50 USD]
end

group store as Shop system [note: the selling side]
  box shop as Shop app [note: waiting]
end

step Pay
  say note adds small text under the name of a box or a group.
  wallet -> shop: 12 USD [carry: coin]

step Rewrite
  say A note line in a step rewrites a box's small text from then on.
  note wallet: balance 38 USD
  note shop: paid
`,Zo=`cycle 箱の説明

box stock as 在庫を見る [note: 残り 1 個]
box sell as 売る [note: 入荷待ち]

step 見る
  say noteで手順の名前の下に説明を添える。
  stock -> sell [tag: 最後の 1 個]

step 売り切れる
  say ステップの中のnoteで、そのステップから説明を書き換える。
  sell -> stock [tag: 注文]
  note stock: 残り 0 個
`,Xo=`cycle Small text

box stock as Check stock [note: 1 left]
box sell as Sell [note: awaiting stock]

step Check
  say note adds small text under a step name.
  stock -> sell [tag: last one]

step Sell out
  say A note line inside a step rewrites the small text from that step.
  sell -> stock [tag: order]
  note stock: 0 left
`,ns=`flow 箱の説明

box stock as 在庫を見る [note: 残り 1 個]
box sell as 売る [note: 入荷待ち]

step 見る
  say noteで手順の名前の下に説明を添える。
  start -> stock

step 売り切れる
  say ステップの中のnoteで、そのステップから説明を書き換える。
  stock -> sell: 最後の 1 個
  note stock: 残り 0 個
`,es=`flow Small text

box stock as Check stock [note: 1 left]
box sell as Sell [note: awaiting stock]

step Check
  say note adds small text under the name of a task.
  start -> stock

step Sell out
  say A note line inside a step rewrites the small text from that step on.
  stock -> sell: The last one
  note stock: 0 left
`,as=`git 箱の説明

branch main

box 作業ツリー [note: 変更なし]

step 書き換える
  say noteで箱の名前の下に説明を添える。
  commit A on main
  note 作業ツリー: 2 つ書き換えた

step 積む
  say ステップの中のnoteで、そのステップから箱の説明を書き換える。
  commit B on main
  note 作業ツリー: 変更なし
`,os=`git Note

branch main

box worktree as Worktree [note: Clean]

step Edit
  say note adds small text under the name of a box.
  commit A on main
  note worktree: Two files changed

step Commit
  say A note line inside a step rewrites the small text of the box from that step.
  commit B on main
  note worktree: Clean
`,ss=`lineup 箱の説明

box 入札A [note: 0 ETH]
box 入札B [note: 0 ETH]

item 一, 二, 三

step 並べる
  say noteで、列の名前の下に値を添える。
  line 入札A: 一, 二
  line 入札B: 三, 一

step 書き換える
  say ステップの中のnoteで、そのステップから値を書き換える。
  note 入札A: 0.05 ETH
  note 入札B: 0.12 ETH
`,ts=`lineup Small text

box bidA as Bid A [note: 0 ETH]
box bidB as Bid B [note: 0 ETH]

item one, two, three

step Line up
  say note adds a value chip under the lane name.
  line bidA: one, two
  line bidB: three, one

step Rewrite
  say A note line inside a step rewrites that text from that step on.
  note bidA: 0.05 ETH
  note bidB: 0.12 ETH
`,rs=`sequence 箱の説明

box 財布 [note: 残高 5000 円]
box 店 [note: 待っている]

step 払う
  say noteで箱の名前の下に説明を添える。
  財布 -> 店: 1200 円 [carry: coin]

step 書き換える
  say ステップの中のnoteで、そのステップから説明を書き換える。
  note 財布: 残高 3800 円
  note 店: 受け取った
`,cs=`sequence Note

box wallet as Wallet [note: balance 50 USD]
box shop as Shop [note: waiting]

step Pay
  say note adds small text under the box name.
  wallet -> shop: 12 USD [carry: coin]

step Rewrite
  say A note line in a step rewrites the small text from then on.
  note wallet: balance 38 USD
  note shop: paid
`,ls=`state 箱の説明

box 在庫あり [note: 残り 1 個]
box 品切れ [note: 入荷待ち]

step 売り切れる
  say noteで状態の名前の下に説明を添える。
  在庫あり -> 品切れ: 最後の 1 個が売れた

step 入荷する
  say ステップの中のnoteで、そのステップから状態の説明を書き換える。
  品切れ -> 在庫あり: 入荷した
  note 在庫あり: 残り 10 個
`,is=`state Note

box stocked as In stock [note: 1 left]
box out as Sold out [note: awaiting stock]

step Sell out
  say note adds small text under the state name.
  stocked -> out: last one sold

step Restock
  say A note line inside a step rewrites the small text from that step on.
  out -> stocked: restocked
  note stocked: 10 left
`,ps=`time 箱の説明

scale slot 12s 6
row ブロック
point C at 0
zoom 0-2

box 提案者 [note: 1 人を選ぶ]
box ブロック

step 箱の説明
  say noteで、箱の名前の下に説明を添える。
  提案者 -> ブロック [at: 0]
  now -> 0

step 書き換える
  say ステップの中のnoteで、節目の状態を書き換える。
  note C: 提案済み
`,gs=`time Note

scale slot 12s 6
row block
point C at 0
zoom 0-2

box proposer [note: one is picked]
box block

step Small text
  say note adds small text under the box name.
  proposer -> block [at: 0]
  now -> 0

step Rewrite
  say A note line inside a step rewrites the state of a point.
  note C: Proposed
`,ds=`tree 箱の説明

box 記録 [note: まだない]

step 葉を出す
  say noteで箱の名前の下に説明を添える。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]

step 組む
  say ステップの中のnoteで、そのステップから箱の説明を書き換える。
  node 根 of 取引1, 取引2 [hash: 7a21]
  note 記録: 根 7a21
`,bs=`tree Small text

box ledger as Ledger [note: empty]

step Add leaves
  say note adds small text under the box name.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]

step Join
  say A note line inside a step rewrites that small text from that step on.
  node root of tx1, tx2 [hash: 7a21]
  note ledger: root 7a21
`,hs=`stat 今月のお店
step 営業の結果
  metric sales as 売上: 310万円 [icon: banknote, color: blue]
  metric orders as 注文: 1,240件 [note: 先月より18%増, icon: clipboard-list]
`,_s=`stat This month at the shop
step Show the results
  metric sales as Sales: 31,000 USD [icon: banknote, color: blue]
  metric orders as Orders: 1,240 [note: Up 18% from last month, icon: clipboard-list]
`,us=`sum 送料を含む支払い
step 支払いを示す
  term items as 品物: 2,400円 [icon: shopping-bag]
  term shipping as 送料: 500円 [op: +, icon: truck, note: 普通便]
  term total as 支払い: 2,900円 [op: =, color: blue]
`,ms=`sum Total with shipping
step Show the total
  term items as Items: 24 USD [icon: shopping-bag]
  term shipping as Shipping: 5 USD [op: +, icon: truck, note: Standard delivery]
  term total as Total: 29 USD [op: =, color: blue]
`,ys=`sequence 操作の番号

box 財布
box 店

step 注文
  say opで、どの操作で起きた線かを番号で記録する。
  財布 -> 店: 注文 [op: 1]

step 払う
  say 描いた線はdata-opにステップと番号を持ち、図の見た目は変わらない。
  財布 -> 店: 払う [carry: coin, op: 2]
`,ks=`sequence Operation number

box wallet as Wallet
box shop as Shop

step Order
  say op gives a line the number of the operation that raised it.
  wallet -> shop: order [op: 1]

step Pay
  say The drawn line carries the step and the number in data-op, and the diagram looks the same.
  wallet -> shop: pay [carry: coin, op: 2]
`,xs=`lineup 順番のない列

box 受付 [order: none]
box 窓口

item 申請, 照会, 変更

step 置く
  say order: noneの列は順番のない置き場になり、カードを格子に並べる。
  line 受付: 申請, 照会, 変更

step 並べる
  say 順番のある列には、カードを書いた順に上から積む。
  line 窓口: 照会, 申請, 変更
`,vs=`lineup Pool

box Inbox [order: none]
box Desk

item apply, query, change

step Drop
  say A box with order: none is a pool with no order, and its chips sit on a grid.
  line Inbox: apply, query, change

step Stack
  say A card stacks its chips from the top in the order written.
  line Desk: query, apply, change
`,fs=`lineup 列の強調

box 案A [note: 5]
box 案B [color: amber, note: 8]
box 案C [note: 3]

item 一, 二, 三, 四

step 並べる
  say 3つの列に、それぞれの並びを書く。
  line 案A: 一, 二, 三
  line 案B: 二, 四, 一
  line 案C: 三, 一

step 選ぶ
  say pickで、選んだ列の縁に色が付き、ほかの列が薄くなる。
  pick 案B
`,ws=`lineup Pick

box planA as Plan A [note: 5]
box planB as Plan B [color: amber, note: 8]
box planC as Plan C [note: 3]

item one, two, three, four

step Line up
  say Each of the three lanes gets its own order.
  line planA: one, two, three
  line planB: two, four, one
  line planC: three, one

step Pick
  say pick lights up the edge of a lane and fades the other lanes.
  pick planB
`,As=`plan 新しい運動靴を売り出すまで
scale 2027-01-01 2027-06-30
task design as 形を決める 2027-01-10 2027-02-10
task sample as 試しに作る 2027-02-05 2027-03-10
point ok as 作ると決める at 2027-04-05

step 見る
  say 結果を確かめる。
  now -> 2027-04-28
  note ok: 発売 [color: blue]
`,Ss=`plan Until the new running shoes go on sale
scale 2027-01-01 2027-06-30
task design as Design 2027-01-10 2027-02-10
task sample as Make samples 2027-02-05 2027-03-10
point ok as Go decision at 2027-04-05

step Read
  say Read the result.
  now -> 2027-04-28
  note ok: Launch [color: blue]
`,Rs=`time 節目

scale epoch 6.4min 4 [from: 100]
row 確定
point C100 at 0
point C101 at 2

step 状態を変える
  say pointで目盛りの下に節目の旗を置き、noteで状態を書き換える。
  note C100: 提案済み [color: blue]
  now -> 0

step 色を変える
  say noteのcolorで丸の色を変える。節目どうしは線で結べる。
  note C100: 確定 [color: green]
  C100 -> C101: 次の epoch [carry: none]
  now -> 2
`,Ds=`time Point

scale epoch 6.4min 4 [from: 100]
row final
point C100 at 0
point C101 at 2

step Change the state
  say point puts a flag circle under the marks of a unit, and note rewrites its state.
  note C100: Proposed [color: blue]
  now -> 0

step Change the color
  say color on note changes the color of the circle. Lines can join two points.
  note C100: Final [color: green]
  C100 -> C101: next epoch [carry: none]
  now -> 2
`,Cs=`architecture 押すと開く説明 [note: pop]

box アプリ [note: 注文の画面を出し、受けた注文を API に送る, example: 3 個の注文を 1 回で送る]
box API [note: 注文を確かめて記録に書く]
about API: 注文の内容を確かめてから記録に書く。
info API 受け取る物: 注文番号と品物

step 送る
  say noteのある箱には、右上にiの印が付く。押すと、noteの全文と例が開く。
  アプリ -> API: 注文
`,Es=`architecture Note card [note: pop]

box app as App [note: Shows the order screen and sends each order to the API, example: Three orders go in one request]
box api as API [note: Checks the order and writes it down]
about api: It checks the order before writing the record.
info api Receives: Order number and items

step Send
  say A box with note gets an i mark at its top right. Click it and a card with the whole note and an example band opens just below.
  app -> api: order
`,Ts=`flow 押すと開く説明 [note: pop]

box stock as 在庫を見る [note: 注文の品が倉庫に残っているかを数える, example: 残り 1 個なら売れる]
box sell as 売る [note: 代金を受けて出荷を頼む]

step 見る
  say noteのある箱には、右上にiの印が付く。押すと、noteの全文と例が開く。
  stock -> sell: 残っている
`,Bs=`flow Note card [note: pop]

box stock as Check the stock [note: Counts whether the ordered item is still in the warehouse, example: One left means it can be sold]
box sell as Sell [note: Takes the payment and asks to ship]

step Check
  say A box with note gets an i mark at its top right. Click it and a card with the whole note and an example band opens just below.
  stock -> sell: in stock
`,qs=`git 押すと開く説明 [note: pop]

branch main

box 作業ツリー [note: 手元で書き換えて、まだ commit していない file の置き場, example: 2 つの file を書き換えた]

step 積む
  say noteのある箱には、右上にiの印が付く。押すと、noteの全文と例が開く。
  commit A on main
`,Ws=`git Note card [note: pop]

branch main

box worktree as Worktree [note: Holds the files changed by hand and not committed yet, example: Two files changed]

step Commit
  say A box with note gets an i mark at its top right. Click it and a card with the whole note and an example band opens just below.
  commit A on main
`,Ps=`sequence 押すと開く説明 [note: pop]

box 店 [note: 注文を受けて在庫を確かめ、倉庫に出荷を頼む, example: 3 個の注文を受けた日に倉庫へ頼む]
box 倉庫 [note: 品物を預かって送る]

step 頼む
  say noteのある箱には、右上にiの印が付く。押すと、noteの全文と例が開く。
  店 -> 倉庫: 出荷
`,Hs=`sequence Note card [note: pop]

box shop as Shop [note: Takes the order and checks the stock before it asks the warehouse to ship, example: Three orders on one day go to the warehouse together]
box store as Warehouse [note: Keeps the goods and ships them]

step Ask
  say A box with note gets an i mark at its top right. Click it and a card with the whole note and an example band opens just below.
  shop -> store: ship
`,Us=`state 押すと開く説明 [note: pop]

box 在庫あり [note: 倉庫に品物が 1 個以上残っていて、注文を受けられる, example: 残り 3 個の時に 1 個売れた]
box 品切れ [note: 入荷を待つ]

step 売り切れる
  say noteのある状態には、右上にiの印が付く。押すと、noteの全文と例が開く。
  在庫あり -> 品切れ: 最後の 1 個が売れた
`,Ms=`state Note card [note: pop]

box stocked as In stock [note: At least one item is left in the warehouse and orders are taken, example: One of three left was sold]
box out as Sold out [note: Waits for new stock]

step Sell out
  say A state with note gets an i mark at its top right. Click it and a card with the whole note and an example band opens just below.
  stocked -> out: last one sold
`,Os=`time 押すと開く説明 [note: pop]

scale slot 12s 6
row ブロック
zoom 0-2

box 提案者 [note: 枠ごとに 1 人が選ばれ、その枠のブロックを作る, example: 枠 0 で選ばれた人]
box ブロック

step 作る
  say noteのある箱には、列ごとに右上のiの印が付く。押すと、noteの全文と例が開く。
  提案者 -> ブロック [at: 0]
  now -> 0
`,Ls=`time Note card [note: pop]

scale slot 12s 6
row block
zoom 0-2

box proposer [note: One is picked for each slot and builds the block of that slot, example: The one picked in slot 0]
box block

step Build
  say A box with note gets an i mark at its top right in every column. Click it and a card with the whole note and an example band opens just below.
  proposer -> block [at: 0]
  now -> 0
`,Is=`tree 押すと開く説明 [note: pop]

box 記録 [note: 葉の hash を 2 つずつ組んで、最後の根の hash だけを残す, example: 根 7a21 を残した]

step 組む
  say noteのある箱には、右上にiの印が付く。押すと、noteの全文と例が開く。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  node 根 of 取引1, 取引2 [hash: 7a21]
`,Ns=`tree Note card [note: pop]

box ledger as Ledger [note: Joins the leaf hashes two at a time and keeps only the last root hash, example: Kept root 7a21]

step Join
  say A box with note gets an i mark at its top right. Click it and a card with the whole note and an example band opens just below.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]
  node root of tx1, tx2 [hash: 7a21]
`,Gs=`try ボタン

queue 待ち [order: 手数料]
chain 鎖
ask 名前, 手数料 [into: 待ち]
press 作る [from: 待ち, into: 鎖, take: 2, at: 鎖]

item 甲 [手数料: 3]
item 乙 [手数料: 8]
item 丙 [手数料: 5]

step 待っている
  say pressの行でボタンを置く。atに書いた部品の所に出る。
  line 待ち: 甲, 乙, 丙

step ボタンを押す
  say 押すと、待ち行列の上からtake件を、チェーンの新しいブロックへ移す。
  press 作る
`,Fs=`try Button

queue Pool [order: Fee]
chain Blocks
ask Name, Fee [into: Pool]
press Build [from: Pool, into: Blocks, take: 2, at: Blocks]

item a [Fee: 3]
item b [Fee: 8]
item c [Fee: 5]

step Waiting
  say A press line places a button. It sits on the part written in at.
  line Pool: a, b, c

step Press it
  say Pressing it moves the top take chips of the queue into a new block of the chain.
  press Build
`,js=`try 待ち行列

queue 待ち [order: 手数料, accept: "甲, 乙, 丙, 丁"]
ask 名前, 手数料 [into: 待ち]

item 甲 [手数料: 3]
item 乙 [手数料: 8]

step 高い順に並ぶ
  say queueの行で待ち行列を置く。orderに書いた項目の値が大きい順に、上から並ぶ。
  line 待ち: 甲, 乙

step 間に入る
  say 送ったカードも、その項目の値に合う順番の所に入る。acceptに書いた名前のカードだけが入り、ほかの名前では送れない。
  ask 丙, 5
`,Vs=`try Queue

queue Pool [order: Fee, accept: "a, b, c, d"]
ask Name, Fee [into: Pool]

item a [Fee: 3]
item b [Fee: 8]

step Highest first
  say A queue line places a queue. Chips line up from the highest value of the field in order.
  line Pool: a, b

step Cut in
  say A sent chip also takes its place by the value of that field. Only chips named in accept get in, and other names cannot be sent.
  ask c, 5
`,Js=`pipe 呼び出しと戻り値

box alice as Alice
box router as Router
box pool as Pool

step AliceがRouterを呼ぶ
  say AliceがRouterを呼ぶ。
  alice -> router: 交換

step RouterがPoolを呼ぶ
  say 呼び出しの中から、さらに呼び出す。
  router -> pool: 見積もり

step Poolが戻る
  say Poolが値を返して戻る。
  return pool: 0.05 WETH

step Routerが戻る
  say 一番外の呼び出しが戻る。
  return router: 済み
`,zs=`pipe Call pipes

box alice as Alice
box router as Router
box pool as Pool

step Alice calls the router
  say Alice calls the router, and a pipe opens.
  alice -> router: swap

step The router calls the pool
  say The call goes deeper, and its pipe runs one level lower.
  router -> pool: quote

step The pool returns
  say The pool returns a value, and its pipe turns dotted.
  return pool: 0.05 WETH

step The router returns
  say The outermost call returns.
  return router: done
`,$s=`pipe 取り消し

box alice as Alice
box usdc as USDC
box pool as Pool

hold alice: 100 USDC
hold pool: 0 USDC

step 移す
  say USDCがAliceの100をPoolへ移す。変更はまだ確定していない。
  alice -> usdc: 送る
  move usdc: 100 alice -> pool

step 落ちる
  say USDCの処理が失敗し、中で行った変更がすべて元へ戻る。
  revert usdc: 失敗
`,Ys=`pipe Reverts

box alice as Alice
box usdc as USDC
box pool as Pool

hold alice: 100 USDC
hold pool: 0 USDC

step Move
  say USDC moves 100 from Alice to the pool. The change is still pending.
  alice -> usdc: send
  move usdc: 100 alice -> pool

step Fail
  say USDC fails, and every change inside it is undone.
  revert usdc: failed
`,Ks=`cycle 輪の並べ方 [shape: clock, turn: left]

box plan as 決める [time: 1d]
box work as 進める [time: 3d]
box look as 振り返る [time: 1d]

step 決める
  say boxで宣言した手順は、書いた順に輪の上へ並ぶ。shape: clockでは、手順の長さ (time) に合わせて12時から並び、turn: leftで左回りになる。

step 進める
  say 線は次の手順へだけ引ける。tagに書いた文字が、針の先に乗って動く。
  plan -> work [tag: やること]

step 振り返る
  say 針が着いた手順は、1周する間、色が付いたまま残る。
  work -> look [tag: 進み]

step 次の回へ
  say 最後の手順から最初の手順への線で、次の回に入る。
  look -> plan [tag: 残り]
`,Qs=`cycle Ring [shape: clock, turn: left]

box plan as Decide [time: 1d]
box work as Do [time: 3d]
box look as Look back [time: 1d]

step Decide
  say The steps declared with box lines sit on the ring in the order written. With shape: clock they sit from 12 o'clock as arcs as long as their time, and turn: left turns them counterclockwise.

step Do
  say A line goes only to the next step on the ring, and its tag chip rides the tip of the hand.
  plan -> work [tag: tasks]

step Look back
  say The arc of a step the hand reached stays lit in the step color for the rest of the round.
  work -> look [tag: progress]

step Next round
  say A line from the last step to the first one starts the next round.
  look -> plan [tag: left]
`,Zs=`lineup 役割

role 受付係 [note: 書類を受け取る]
role 審査係 [note: 中身を確かめる]

box 窓口

item 書類1, 書類2

step 受け取る
  say 宣言した役割は箱の上に並び、ステップの中に書いた役割が光る。
  role 受付係
  line 窓口: 書類1, 書類2

step 確かめる
  say 審査係が中身を確かめて、スタンプを押す。
  role 審査係
  stamp 窓口: 確認済み
`,Xs=`lineup Roles

role Clerk [note: Takes the papers]
role Reviewer [note: Checks the contents]

box Desk

item paper1, paper2

step Take
  say Declared roles sit above the boxes, and the role named in a step lights up.
  role Clerk
  line Desk: paper1, paper2

step Check
  say The reviewer checks the contents and stamps the card.
  role Reviewer
  stamp Desk: Checked
`,nt=`try 網

route 網: あなた - 甲 - 作る人, あなた - 乙 - 丙 - 作る人 [from: あなた, to: 作る人]
queue 待ち
ask 名前, 値 [into: 待ち, via: 網]

step 網を伝わる
  say routeの行で、ノードを-でつなぐ。送ったカードは、fromからtoまで最短の道を通る。
  ask 私, 1
`,et=`try Network

route Net: You - n1 - Maker, You - n2 - n3 - Maker [from: You, to: Maker]
queue Pool
ask Name, Value [into: Pool, via: Net]

step Cross the network
  say A route line joins nodes with -. A sent chip takes the path with the fewest nodes from from to to.
  ask Me, 1
`,at=`time 印の列

scale slot 12s 8
row ブロック [color: blue, empty: 2 5]
row 票 [color: amber]

step 印を塗る
  say rowで印の列を上から宣言する。針が過ぎた目盛りの印が塗られ、emptyの目盛りは空きの印になる。
  now -> 7

step 色を変える
  say ステップの中のmarkで、指定した範囲の印の色を変える。
  mark ブロック 0-3 [color: green]
`,ot=`time Row of marks

scale slot 12s 8
row block [color: blue, empty: 2 5]
row vote [color: amber]

step Fill the marks
  say Declare rows from top to bottom with row. Marks fill once the needle passes, and units in empty stay empty.
  now -> 7

step Recolor
  say mark inside a step recolors a range of marks in a row.
  mark block 0-3 [color: green]
`,st=`plan 新しい運動靴を売り出すまで
scale 2027-01-01 2027-06-30
task design as 形を決める 2027-01-10 2027-02-10
task sample as 試しに作る 2027-02-05 2027-03-10
point ok as 作ると決める at 2027-04-05

step 見る
  say 結果を確かめる。
  now -> 2027-04-28
`,tt=`plan Until the new running shoes go on sale
scale 2027-01-01 2027-06-30
task design as Design 2027-01-10 2027-02-10
task sample as Make samples 2027-02-05 2027-03-10
point ok as Go decision at 2027-04-05

step Read
  say Read the result.
  now -> 2027-04-28
`,rt=`time 目盛りと針

scale slot 12s 8 [from: 3200]
period epoch 4 [from: 100]
row ブロック

strip 進み: 今の epoch の票 [meter: 2/3]

step 針を進める
  say scaleで目盛りの名前、1つの長さ、数を書く。ステップの中のnowで、針がその目盛りの終わりまで進む。
  now -> 3
  set 今の epoch の票: 97%
  span 0-3: 1 epoch = 48 秒

step 範囲を囲む
  say periodで区切りを置き、spanのshape: boxで範囲を囲む。
  now -> 7
  set 今の epoch の票: 97%
  span 0-3: 戻せない [shape: box, color: rose]
`,ct=`time Scale and needle

scale slot 12s 8 [from: 3200]
period epoch 4 [from: 100]
row block

strip Progress: Votes this epoch [meter: 2/3]

step Move the needle
  say scale gives the unit name, the length of one unit and the count. now inside a step moves the needle at a fixed speed to the end of that unit.
  now -> 3
  set Votes this epoch: 97%
  span 0-3: 1 epoch = 48 s

step Box a range
  say period adds periods, and span with shape: box draws a box around a range.
  now -> 7
  set Votes this epoch: 97%
  span 0-3: cannot be reverted [shape: box, color: rose]
`,lt=`compare 注文の画面を直す前と後 [scenes: pick]
column before as 直す前
column after as 直した後 [color: blue]

step 見る
  say 結果を確かめる。
  row 書く欄の数: 12個, 4個
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,it=`compare The order page before and after [scenes: pick]
column before as Before
column after as After [color: blue]

step Read
  say Read the result.
  row Fields to fill: 12, 4
scene Hold
  step Stop
    stop Check before continuing.
end
`,pt=`flow 送金の2つの場面 [scenes: stack]

box ask as 送金を頼む
box look as 宛先を確かめる
box send as 送る
box back as 差し戻す

step 頼む
  say 利用者が送金を頼む。ここまでは、どの場面も同じステップを通る。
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
`,gt=`flow Two scenes of a transfer [scenes: stack]

box ask as Ask to transfer
box look as Check the payee
box send as Send
box back as Send back

step Ask
  say A user asks to transfer money. Every scene shares the steps up to here.
  start -> ask

step Check
  say Checks whether the payee is registered. The scenes split from here.
  ask -> look: payee

scene Transfer goes through
  step Send
    say The payee is right, so the money is sent.
    look -> send: right
end

scene Wrong payee
  step Send back
    say The payee is wrong, so the transfer is sent back. This scene stops here.
    look -> back: wrong
    stop The payee is not registered
end
`,dt=`heat 注文が多い曜日と時間 [scenes: pick]
column mon as 月
column tue as 火
row morning as 朝
row noon as 昼

step 見る
  say 結果を確かめる。
  set morning.mon: 8
  set morning.tue: 7
  set noon.mon: 13
  set noon.tue: 10
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,bt=`heat When orders come in [scenes: pick]
column mon as Mon
column tue as Tue
row morning as Morning
row noon as Noon

step Read
  say Read the result.
  set morning.mon: 8
  set morning.tue: 7
  set noon.mon: 13
  set noon.tue: 10
scene Hold
  step Stop
    stop Check before continuing.
end
`,ht=`layers 靴の店のページを支える物 [scenes: pick]
box look as 見た目 [note: 写真と文字とボタン, icon: image]
box cart as 注文の仕組み [note: かごと支払い, color: green, icon: shopping-cart]

step 見る
  say 結果を確かめる。
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,_t=`layers What holds up the shoe shop's page [scenes: pick]
box look as Look [note: photos and buttons, icon: image]
box cart as Orders [note: cart and payment, color: green, icon: shopping-cart]

step Read
  say Read the result.
scene Hold
  step Stop
    stop Check before continuing.
end
`,ut=`lineup 送金の列の2つの場面 [scenes: pick]

box wait as 待ち
box done as 済み
box out as 戻した

item 甲, 乙, 丙

step 並ぶ
  say 3つの送金が待ちに並ぶ。ここまでは、どの場面も同じステップを通る。
  line wait: 甲, 乙, 丙

scene 通る送金
  step 送る
    say 先頭を済みへ送る。
    line wait: 乙, 丙
    line done: 甲
end

scene 宛先が違う送金
  step 戻す
    say 先頭を戻した列へ移す。この場面はここで止まる。
    line wait: 乙, 丙
    line out: 甲
    stop 宛先が登録されていない
end
`,mt=`lineup Two scenes of a transfer queue [scenes: pick]

box wait as Waiting
box done as Done
box out as Sent back

item a, b, c

step Line up
  say Three transfers wait in line. Every scene shares the steps up to here.
  line wait: a, b, c

scene Transfer goes through
  step Send
    say The first one moves to done.
    line wait: b, c
    line done: a
end

scene Wrong payee
  step Send back
    say The first one moves to sent back. This scene stops here.
    line wait: b, c
    line out: a
    stop The payee is not registered
end
`,yt=`match 問い合わせをだれが受けるか [scenes: pick]
group send as 送り手 [note: 問い合わせる, icon: box, color: slate]
  box a as お客さん
end
group reply as 受け手 [note: 問い合わせに答える, icon: check, color: blue]
  box b as 配送係
end

step 見る
  say 結果を確かめる。
  a -> b: 確かめる
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,kt=`match Who answers each request [scenes: pick]
group send as Sender [note: Sends a request, icon: box, color: slate]
  box a as Buyer
end
group reply as Receiver [note: Answers requests, icon: check, color: blue]
  box b as Desk
end

step Read
  say Read the result.
  a -> b: Check
scene Hold
  step Stop
    stop Check before continuing.
end
`,xt=`nest 送料が変わる範囲 [scenes: pick]
box world as 外国 [amount: 2,800円, icon: globe]
box jp as 日本 [in: world, amount: 800円, icon: map]

step 見る
  say 結果を確かめる。
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,vt=`nest Where the shipping fee changes [scenes: pick]
box world as Overseas [amount: $28, icon: globe]
box jp as Japan [in: world, amount: $8, icon: map]

step Read
  say Read the result.
scene Hold
  step Stop
    stop Check before continuing.
end
`,ft=`net 靴と一緒に買われる物 [scenes: pick]
box shoe as 運動靴 [main, note: 1か月に320足]
box sock as 靴下

step 見る
  say 結果を確かめる。
  shoe -> sock: 確かめる
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,wt=`net What sells together with shoes [scenes: pick]
box shoe as Running shoes [main, note: 320 pairs a month]
box sock as Socks

step Read
  say Read the result.
  shoe -> sock: Check
scene Hold
  step Stop
    stop Check before continuing.
end
`,At=`parts 靴の品番の読み方 [scenes: pick]
code RN-240-W-26

step 見る
  say 結果を確かめる。
  part 1-2 as 種類: 走る靴 [icon: tag]
  part 4-6 as 大きさ: 24cm [icon: layers]
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,St=`parts How to read a shoe tag [scenes: pick]
code RN-240-W-26

step Read
  say Read the result.
  part 1-2 as Type: Running [icon: tag]
  part 4-6 as Size: 24 cm [icon: layers]
scene Hold
  step Stop
    stop Check before continuing.
end
`,Rt=`plan 新しい運動靴を売り出すまで [scenes: pick]
scale 2027-01-01 2027-06-30
task design as 形を決める 2027-01-10 2027-02-10
task sample as 試しに作る 2027-02-05 2027-03-10
point ok as 作ると決める at 2027-04-05

step 見る
  say 結果を確かめる。
  now -> 2027-04-28
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,Dt=`plan Until the new running shoes go on sale [scenes: pick]
scale 2027-01-01 2027-06-30
task design as Design 2027-01-10 2027-02-10
task sample as Make samples 2027-02-05 2027-03-10
point ok as Go decision at 2027-04-05

step Read
  say Read the result.
  now -> 2027-04-28
scene Hold
  step Stop
    stop Check before continuing.
end
`,Ct=`scale 白い運動靴の残り [unit: 足] [scenes: pick]
range 0 100
band 足りない: 0 20 [color: rose]
band ちょうどよい: 20 70 [color: green]

step 見る
  say 結果を確かめる。
  set now: 12
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,Et=`scale White running shoes in stock [unit: pairs] [scenes: pick]
range 0 100
band Too few: 0 20 [color: rose]
band Just right: 20 70 [color: green]

step Read
  say Read the result.
  set now: 12
scene Hold
  step Stop
    stop Check before continuing.
end
`,Tt=`stat 先月の靴の店 [scenes: pick]

step 見る
  say 結果を確かめる。
  metric sales as 売上: 728万円 [main, note: 前の月より20%増えた, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as 注文: 827件 [note: 前の月より96件増えた, past: 590 640 612 688 731 827, icon: clipboard-list]
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,Bt=`stat The shoe shop last month [scenes: pick]

step Read
  say Read the result.
  metric sales as Sales: $72,800 [main, note: 20% more than last month, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as Orders: 827 [note: 96 more than last month, past: 590 640 612 688 731 827, icon: clipboard-list]
scene Hold
  step Stop
    stop Check before continuing.
end
`,qt=`steps 靴を返品して代金を受け取るまで [scenes: pick]
box apply as 返品を申し込む [note: 注文の画面から, icon: clipboard-list]
box pack as 箱に詰める [note: 届いた時の箱を使う, icon: package]

step 見る
  say 結果を確かめる。
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,Wt=`steps Return shoes and get your money back [scenes: pick]
box apply as Request a return [note: on the order page, icon: clipboard-list]
box pack as Pack the box [note: use the original box, icon: package]

step Read
  say Read the result.
scene Hold
  step Stop
    stop Check before continuing.
end
`,Pt=`sum 払う代金の出し方 [scenes: pick]

step 見る
  say 結果を確かめる。
  term shoe as 靴: 8,500円 [icon: shopping-bag]
  term ship as 送料: 800円 [op: +, icon: truck]
  term total as 払う代金: 8,800円 [op: =, main, icon: wallet]
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,Ht=`sum How the price is worked out [scenes: pick]

step Read
  say Read the result.
  term shoe as Shoes: $85 [icon: shopping-bag]
  term ship as Shipping: $8 [op: +, icon: truck]
  term total as You pay: $88 [op: =, main, icon: wallet]
scene Hold
  step Stop
    stop Check before continuing.
end
`,Ut=`table 靴の送り方を比べる [scenes: pick]
column mail as 普通便 [icon: mail]
column fast as 速達 [main, icon: bolt]

step 見る
  say 結果を確かめる。
  row 届くまで: 3日, 1日
scene 保留
  step 止める
    stop 続ける前に確かめる。
end
`,Mt=`table Ways to ship the shoes [scenes: pick]
column mail as Standard [icon: mail]
column fast as Express [main, icon: bolt]

step Read
  say Read the result.
  row Arrives in: 3 days, 1 day
scene Hold
  step Stop
    stop Check before continuing.
end
`,Ot=`lineup 列の封

box 列A
box 列B

item 一, 二, 三, 五
item 四 [color: amber]

step 並べる
  say 2つの列にカードを並べる。
  line 列A: 一, 二, 三
  line 列B: 四, 五

step 封をする
  say sealで、しま模様の封が列の左から伸びて中身を隠す。
  seal 列A
  seal 列B

step 開ける
  say openで封が消えて中身が戻る。開けなかった列は隠れたまま。
  open 列B
`,Lt=`lineup Seal

box laneA as Lane A
box laneB as Lane B

item one, two, three, five
item four [color: amber]

step Line up
  say Two lanes get their chips.
  line laneA: one, two, three
  line laneB: four, five

step Seal
  say seal grows a striped seal from the left of a lane and hides its contents.
  seal laneA
  seal laneB

step Open
  say open removes the seal and brings the contents back. A lane left sealed stays hidden.
  open laneB
`,It=`state 通らない道

box 受付
box 支払い済み
box 発送済み
box キャンセル

受付 -> キャンセル
支払い済み -> キャンセル: 取り消す

step 払う
  say 最初のステップより前に書いた線は、今回は通らない道になる。
    点線で引き、運ぶ物は走らせない。
  受付 -> 支払い済み: 支払う

step 送る
  say どのステップにも出ない状態は、点線の箱にして別の囲みへまとめる。
    同じ線をステップの中に書くと、通った道になる。
  支払い済み -> 発送済み: 発送する
`,Nt=`state Path not taken

box received as Received
box paid as Paid
box shipped as Shipped
box cancelled as Cancelled

received -> cancelled
paid -> cancelled: cancel

step Pay
  say Edges written before the first step are paths that could be taken but are not this time.
    They are dotted and carry nothing.
  received -> paid: pay

step Ship
  say A state that no step reaches becomes a dotted box in the side path area.
    Writing the same edge inside a step makes it a path taken.
  paid -> shipped: ship
`,Gt=`try 部品の横並び

route 網: 送る人 - 中継 - 作る人 [from: 送る人, to: 作る人]
queue 待ち [order: 手数料]
ask 名前, 手数料 [into: 待ち, via: 網]
side 網, 待ち

item 甲 [手数料: 3]

step 横に並ぶ
  say sideの行に書いた部品は、幅に余裕がある時に、書いた順に左から並ぶ。
  line 待ち: 甲

step 網から待ち行列へ
  say 送ったカードは経路を通り、右の待ち行列へ入る。
  ask 乙, 5
`,Ft=`try Side by side

route Net: Sender - Relay - Maker [from: Sender, to: Maker]
queue Pool [order: Fee]
ask Name, Fee [into: Pool, via: Net]
side Net, Pool

item a [Fee: 3]

step Side by side
  say Parts on a side line sit left to right in the written order when the frame is wide. The queue takes only the width its chips need.
  line Pool: a

step From the route to the queue
  say A sent chip travels the route and enters the queue on the right.
  ask b, 5
`,jt=`architecture 出典

box アプリ
box 決済 as 決済の仕組み

step 頼む
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  アプリ -> 決済: 請求

step 返す
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  決済 -> アプリ: 済
`,Vt=`architecture Source

box app as App
box pay as Payment system

step Ask
  say source gives a step the name and url of a source. A step takes any number.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  app -> pay: Charge

step Answer
  say Sources stay out of the diagram and the text, and appear as links in the step list.
  source Notation guide [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source dragon repo [url: https://github.com/cardene777/dragon]
  pay -> app: Done
`,Jt=`cards 出典

box alice as Alice
box bob as Bob

item n1 as 証書#1 in alice [amount: 100 USDC]

step 渡す
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  item n1 in bob

step 残す
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  delete n1
`,zt=`cards Sources

box alice as Alice
box bob as Bob

item n1 as Note #1 in alice [amount: 100 USDC]

step Hand over
  say source puts the name and url of a source on a step. A step takes any number of them.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  item n1 in bob

step Keep
  say Sources show neither in the figure nor in the narration, only as name links in the list of steps read aloud.
  source How to write the notation [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source dragon repo [url: https://github.com/cardene777/dragon]
  delete n1
`,$t=`chart 出典 [shape: donut]

item a as 甲
item b as 乙

step 分ける
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  set a: 2
  set b: 1

step 分け直す
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  set b: 3
`,Yt=`chart Sources [shape: donut]

item a as A
item b as B

step Split
  say source gives a step a source name and url. A step can have any number of them.
  source The dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  set a: 2
  set b: 1

step Split again
  say Sources stay out of the figure and appear as named links in the spoken step list.
  source How to write the notation [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source The dragon repo [url: https://github.com/cardene777/dragon]
  set b: 3
`,Kt=`compare 注文の画面を直す前と後
column before as 直す前
column after as 直した後 [color: blue]

step 見る
  say 結果を確かめる。
  row 書く欄の数: 12個, 4個
  source 使い方 [url: https://github.com/cardene777/dragon]
`,Qt=`compare The order page before and after
column before as Before
column after as After [color: blue]

step Read
  say Read the result.
  row Fields to fill: 12, 4
  source Guide [url: https://github.com/cardene777/dragon]
`,Zt=`cycle 出典

box order as 注文を受ける
box pay as 支払いを確かめる

step 受ける
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  order -> pay [tag: 注文]

step 確かめる
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  pay -> order [tag: 次の注文]
`,Xt=`cycle Sources

box order as Take the order
box pay as Check the payment

step Take
  say source writes a source name and url on a step. A step can hold any number of them.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  order -> pay [tag: order]

step Check
  say Sources stay out of the figure and the narration, and appear as named links in the step list of the reader.
  source How to write the notation [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source dragon repo [url: https://github.com/cardene777/dragon]
  pay -> order [tag: next order]
`,nr=`er 出典

table users as 客
  field id: U-7 [key]
  field 名前: 田中

table orders as 注文
  field id: O-41 [key]
  field 客id: U-7 [ref: users.id]

step 引く
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  pick orders.id

step たどる
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  orders.客id -> users.id [tag: U-7]
  pick users.id
`,er=`er Sources

table users as Customers
  field id: U-7 [key]
  field name: Tanaka

table orders as Orders
  field id: O-41 [key]
  field user_id: U-7 [ref: users.id]

step Look up
  say source writes the name and url of a source in a step. A step takes any number of them.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  pick orders.id

step Follow
  say Sources appear neither in the diagram nor in the narration; they show as name links in the list of narrated steps.
  source How to write the notation [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source The dragon repo [url: https://github.com/cardene777/dragon]
  orders.user_id -> users.id [tag: U-7]
  pick users.id
`,ar=`flow 出典

box order as 注文を受ける
box pay as 支払いを確かめる

step 受ける
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  start -> order

step 確かめる
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  order -> pay: 払った
  pay -> finish
`,or=`flow Source

box order as Take the order
box pay as Check the payment

step Take
  say source writes the name and url of a reference on a step. A step can hold any number of them.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  start -> order

step Check
  say Sources stay out of the figure and the narration and appear as links in the read-aloud step list.
  source Notation guide [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source dragon repo [url: https://github.com/cardene777/dragon]
  order -> pay: Paid
  pay -> finish
`,sr=`git 出典

branch main

step 積む
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  commit A on main

step 続ける
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  commit B on main
`,tr=`git Source

branch main

step Commit
  say source gives a step the name and url of a source. A step takes any number.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  commit A on main

step Continue
  say Sources stay out of the diagram and the text, and appear as links in the step list.
  source Notation guide [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source dragon repo [url: https://github.com/cardene777/dragon]
  commit B on main
`,rr=`heat 注文が多い曜日と時間
column mon as 月
column tue as 火
row morning as 朝
row noon as 昼

step 見る
  say 結果を確かめる。
  set morning.mon: 8
  set morning.tue: 7
  set noon.mon: 13
  set noon.tue: 10
  source 使い方 [url: https://github.com/cardene777/dragon]
`,cr=`heat When orders come in
column mon as Mon
column tue as Tue
row morning as Morning
row noon as Noon

step Read
  say Read the result.
  set morning.mon: 8
  set morning.tue: 7
  set noon.mon: 13
  set noon.tue: 10
  source Guide [url: https://github.com/cardene777/dragon]
`,lr=`layers 靴の店のページを支える物
box look as 見た目 [note: 写真と文字とボタン, icon: image]
box cart as 注文の仕組み [note: かごと支払い, color: green, icon: shopping-cart]

step 見る
  say 結果を確かめる。
  source 使い方 [url: https://github.com/cardene777/dragon]
`,ir=`layers What holds up the shoe shop's page
box look as Look [note: photos and buttons, icon: image]
box cart as Orders [note: cart and payment, color: green, icon: shopping-cart]

step Read
  say Read the result.
  source Guide [url: https://github.com/cardene777/dragon]
`,pr=`lineup 出典

box 待ち

item 甲, 乙

step 並べる
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  line 待ち: 甲, 乙

step 並べ替える
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  line 待ち: 乙, 甲
`,gr=`lineup Sources

box waiting as Waiting

item a, b

step Line up
  say source gives a step a source name and url. A step can have any number of them.
  source The dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  line waiting: a, b

step Reorder
  say Sources stay out of the figure and appear as named links in the spoken step list.
  source How to write the notation [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source The dragon repo [url: https://github.com/cardene777/dragon]
  line waiting: b, a
`,dr=`match 問い合わせをだれが受けるか
group send as 送り手 [note: 問い合わせる, icon: box, color: slate]
  box a as お客さん
end
group reply as 受け手 [note: 問い合わせに答える, icon: check, color: blue]
  box b as 配送係
end

step 見る
  say 結果を確かめる。
  a -> b: 確かめる
  source 使い方 [url: https://github.com/cardene777/dragon]
`,br=`match Who answers each request
group send as Sender [note: Sends a request, icon: box, color: slate]
  box a as Buyer
end
group reply as Receiver [note: Answers requests, icon: check, color: blue]
  box b as Desk
end

step Read
  say Read the result.
  a -> b: Check
  source Guide [url: https://github.com/cardene777/dragon]
`,hr=`matrix 出典

axis 手間 [from: 小さい, to: 大きい]
axis 効き目 [from: 小さい, to: 大きい]

box now as 今やる
box plan as 計画する
box spare as 手が空いたら
box drop as やらない

item login as ログインを速く
item pay as 決済を足す

step 今やる
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  line now: login

step 計画する
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  line plan: pay
`,_r=`matrix Sources

axis Effort [from: low, to: high]
axis Impact [from: low, to: high]

box now as Do now
box plan as Plan it
box spare as When free
box drop as Skip

item login as Faster login
item pay as Add payments

step Do now
  say source writes a source name and url on a step. A step can hold any number of them.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  line now: login

step Plan it
  say Sources stay out of the figure and the narration, and appear as named links in the step list of the reader.
  source How to write the notation [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source dragon repo [url: https://github.com/cardene777/dragon]
  line plan: pay
`,ur=`mind 出典

step 題を置く
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  idea app as アプリの案

step 枝を伸ばす
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  idea use as 使う人 of app
`,mr=`mind Sources

step Put the title
  say source writes a source name and url on a step. A step can hold any number of them.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  idea app as App idea

step Grow a branch
  say Sources stay out of the figure and the narration, and appear as named links in the step list of the reader.
  source How to write the notation [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source dragon repo [url: https://github.com/cardene777/dragon]
  idea use as Users of app
`,yr=`nest 送料が変わる範囲
box world as 外国 [amount: 2,800円, icon: globe]
box jp as 日本 [in: world, amount: 800円, icon: map]

step 見る
  say 結果を確かめる。
  source 使い方 [url: https://github.com/cardene777/dragon]
`,kr=`nest Where the shipping fee changes
box world as Overseas [amount: $28, icon: globe]
box jp as Japan [in: world, amount: $8, icon: map]

step Read
  say Read the result.
  source Guide [url: https://github.com/cardene777/dragon]
`,xr=`net 靴と一緒に買われる物
box shoe as 運動靴 [main, note: 1か月に320足]
box sock as 靴下

step 見る
  say 結果を確かめる。
  shoe -> sock: 確かめる
  source 使い方 [url: https://github.com/cardene777/dragon]
`,vr=`net What sells together with shoes
box shoe as Running shoes [main, note: 320 pairs a month]
box sock as Socks

step Read
  say Read the result.
  shoe -> sock: Check
  source Guide [url: https://github.com/cardene777/dragon]
`,fr=`parts 靴の品番の読み方
code RN-240-W-26

step 見る
  say 結果を確かめる。
  part 1-2 as 種類: 走る靴 [icon: tag]
  part 4-6 as 大きさ: 24cm [icon: layers]
  source 使い方 [url: https://github.com/cardene777/dragon]
`,wr=`parts How to read a shoe tag
code RN-240-W-26

step Read
  say Read the result.
  part 1-2 as Type: Running [icon: tag]
  part 4-6 as Size: 24 cm [icon: layers]
  source Guide [url: https://github.com/cardene777/dragon]
`,Ar=`pipe 出典

box alice as Alice
box vault as Vault

step 呼ぶ
  say sourceで出典の名前とurlを書く。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  alice -> vault: 預ける

step 戻る
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  return vault: ok
`,Sr=`pipe Sources

box alice as Alice
box vault as Vault

step Call
  say source gives a step a source name and url.
  source The dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  alice -> vault: deposit

step Return
  say Sources stay out of the figure and appear as named links in the spoken step list.
  source The dragon repo [url: https://github.com/cardene777/dragon]
  return vault: ok
`,Rr=`plan 新しい運動靴を売り出すまで
scale 2027-01-01 2027-06-30
task design as 形を決める 2027-01-10 2027-02-10
task sample as 試しに作る 2027-02-05 2027-03-10
point ok as 作ると決める at 2027-04-05

step 見る
  say 結果を確かめる。
  now -> 2027-04-28
  source 使い方 [url: https://github.com/cardene777/dragon]
`,Dr=`plan Until the new running shoes go on sale
scale 2027-01-01 2027-06-30
task design as Design 2027-01-10 2027-02-10
task sample as Make samples 2027-02-05 2027-03-10
point ok as Go decision at 2027-04-05

step Read
  say Read the result.
  now -> 2027-04-28
  source Guide [url: https://github.com/cardene777/dragon]
`,Cr=`sankey 出典

box sales as 売上
box cost as 原価
box rest as 残り

step 売る
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  sales -> cost: 60%

step 残す
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  sales -> rest: 40%
`,Er=`sankey Sources

box sales as Sales
box cost as Cost
box rest as Rest

step Sell
  say source puts the name and url of a source on a step. A step takes any number of them.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  sales -> cost: 60%

step Keep
  say Sources show neither in the figure nor in the narration, only as name links in the list of steps read aloud.
  source How to write the notation [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source dragon repo [url: https://github.com/cardene777/dragon]
  sales -> rest: 40%
`,Tr=`scale 白い運動靴の残り [unit: 足]
range 0 100
band 足りない: 0 20 [color: rose]
band ちょうどよい: 20 70 [color: green]

step 見る
  say 結果を確かめる。
  set now: 12
  source 使い方 [url: https://github.com/cardene777/dragon]
`,Br=`scale White running shoes in stock [unit: pairs]
range 0 100
band Too few: 0 20 [color: rose]
band Just right: 20 70 [color: green]

step Read
  say Read the result.
  set now: 12
  source Guide [url: https://github.com/cardene777/dragon]
`,qr=`sequence 出典

box 利用者
box 認可 as 認可サーバー

step 頼む
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  利用者 -> 認可: 許可を求める

step 返す
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  認可 -> 利用者: 許可した
`,Wr=`sequence Source

box user as User
box auth as Auth server

step Ask
  say source gives a step the name and url of a source. A step takes any number.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  user -> auth: Ask for access

step Answer
  say Sources stay out of the diagram and the text, and appear as links in the step list.
  source Notation guide [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source dragon repo [url: https://github.com/cardene777/dragon]
  auth -> user: Granted
`,Pr=`stat 先月の靴の店

step 見る
  say 結果を確かめる。
  metric sales as 売上: 728万円 [main, note: 前の月より20%増えた, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as 注文: 827件 [note: 前の月より96件増えた, past: 590 640 612 688 731 827, icon: clipboard-list]
  source 使い方 [url: https://github.com/cardene777/dragon]
`,Hr=`stat The shoe shop last month

step Read
  say Read the result.
  metric sales as Sales: $72,800 [main, note: 20% more than last month, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as Orders: 827 [note: 96 more than last month, past: 590 640 612 688 731 827, icon: clipboard-list]
  source Guide [url: https://github.com/cardene777/dragon]
`,Ur=`state 出典

box 注文 as 注文を受けた
box 支払い as 支払いを確かめる

step 受ける
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  start -> 注文

step 確かめる
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  注文 -> 支払い: 払った
  支払い -> finish
`,Mr=`state Source

box order as Order received
box check as Checking payment

step Receive
  say source gives a step the name and url of a source. A step takes any number.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  start -> order

step Check
  say Sources stay out of the diagram and the text, and appear as links in the step list.
  source Notation guide [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source dragon repo [url: https://github.com/cardene777/dragon]
  order -> check: Paid
  check -> finish
`,Or=`steps 靴を返品して代金を受け取るまで
box apply as 返品を申し込む [note: 注文の画面から, icon: clipboard-list]
box pack as 箱に詰める [note: 届いた時の箱を使う, icon: package]

step 見る
  say 結果を確かめる。
  source 使い方 [url: https://github.com/cardene777/dragon]
`,Lr=`steps Return shoes and get your money back
box apply as Request a return [note: on the order page, icon: clipboard-list]
box pack as Pack the box [note: use the original box, icon: package]

step Read
  say Read the result.
  source Guide [url: https://github.com/cardene777/dragon]
`,Ir=`sum 払う代金の出し方

step 見る
  say 結果を確かめる。
  term shoe as 靴: 8,500円 [icon: shopping-bag]
  term ship as 送料: 800円 [op: +, icon: truck]
  term total as 払う代金: 8,800円 [op: =, main, icon: wallet]
  source 使い方 [url: https://github.com/cardene777/dragon]
`,Nr=`sum How the price is worked out

step Read
  say Read the result.
  term shoe as Shoes: $85 [icon: shopping-bag]
  term ship as Shipping: $8 [op: +, icon: truck]
  term total as You pay: $88 [op: =, main, icon: wallet]
  source Guide [url: https://github.com/cardene777/dragon]
`,Gr=`table 靴の送り方を比べる
column mail as 普通便 [icon: mail]
column fast as 速達 [main, icon: bolt]

step 見る
  say 結果を確かめる。
  row 届くまで: 3日, 1日
  source 使い方 [url: https://github.com/cardene777/dragon]
`,Fr=`table Ways to ship the shoes
column mail as Standard [icon: mail]
column fast as Express [main, icon: bolt]

step Read
  say Read the result.
  row Arrives in: 3 days, 1 day
  source Guide [url: https://github.com/cardene777/dragon]
`,jr=`time 出典

scale slot 12s 6
row ブロック
zoom 0-2

box 提案者
box ブロック

step 頼む
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  提案者 -> ブロック [at: 0]
  now -> 0

step 続ける
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  提案者 -> ブロック [at: 1]
  now -> 1
`,Vr=`time Source

scale slot 12s 6
row block
zoom 0-2

box proposer
box block

step Ask
  say source gives a step the name and url of a source. A step takes any number.
  source dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  proposer -> block [at: 0]
  now -> 0

step Next
  say Sources stay out of the diagram and the text, and appear as links in the step list.
  source Notation guide [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.en.md]
  source dragon repo [url: https://github.com/cardene777/dragon]
  proposer -> block [at: 1]
  now -> 1
`,Jr=`tree 出典

step 葉を出す
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]

step 組む
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  node 根 of 取引1, 取引2 [hash: 7a21]
`,zr=`tree Sources

step Add leaves
  say source gives a step a source name and url. A step can have any number of them.
  source The dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]

step Join
  say Sources stay out of the figure and appear as named links in the spoken step list.
  source How to write the notation [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source The dragon repo [url: https://github.com/cardene777/dragon]
  node root of tx1, tx2 [hash: 7a21]
`,$r=`venn 出典

item a as 甲
item b as 乙

step 数える
  say sourceで出典の名前とurlを書く。1つのステップに何行でも書ける。
  source dragonのREADME [url: https://github.com/cardene777/dragon/blob/main/README.md]
  set a: 4

step 重ねる
  say 出典は図の上に出さず、読み上げ用の一覧にリンクとして入る。
  source 記法の書き方 [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source dragonのrepo [url: https://github.com/cardene777/dragon]
  set b: 3
  set a & b: 1
`,Yr=`venn Sources

item a as A
item b as B

step Count
  say source gives a step a source name and url. A step can have any number of them.
  source The dragon README [url: https://github.com/cardene777/dragon/blob/main/README.md]
  set a: 4

step Overlap
  say Sources stay out of the figure and appear as named links in the spoken step list.
  source How to write the notation [url: https://github.com/cardene777/dragon/blob/main/packages/dragon/examples/quick-start.md]
  source The dragon repo [url: https://github.com/cardene777/dragon]
  set b: 3
  set a & b: 1
`,Kr=`lineup スタンプ

box 申請 [color: amber]

item 書類1, 書類2, 書類3

step 並べる
  say 列にカードを並べる。
  line 申請: 書類1, 書類2, 書類3

step スタンプを押す
  say stampで、列の右にスタンプを押す。中身を変えずに、起きたことを見せる。
  stamp 申請: 承認済み
`,Qr=`lineup Stamp

box request as Request [color: amber]

item doc1, doc2, doc3

step Line up
  say A lane gets its chips.
  line request: doc1, doc2, doc3

step Stamp
  say stamp lands a tilted stamp on the right of a lane. It shows what happens without touching the contents.
  stamp request: Approved
`,Zr=`state 始まりと終わり

box 受付
box 完了

step 始める
  say startは始まりの印。startから最初の状態へ線を引く。
  start -> 受付: 申し込む

step 進める
  say 状態どうしはIDで結ぶ。
  受付 -> 完了: 片付ける

step 終える
  say finishは終わりの印。終わりの状態からfinishへ線を引く。
    startへ入る線と、finishから出る線は書けない。
  完了 -> finish: 閉じる
`,Xr=`state Start and end

box received as Received
box done as Done

step Begin
  say start is the start mark. Draw an edge from start to the first state.
  start -> received: apply

step Proceed
  say States are joined by their tags.
  received -> done: settle

step End
  say finish is the end mark. Draw an edge from the final state to finish.
    No edge can go into start or come out of finish.
  done -> finish: close
`,nc=`architecture ステップ [view: fixed]

box 端末
box サーバー

step 打つ
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code curl /api/items
  端末 -> サーバー: GET /api/items

step 返る
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  サーバー -> 端末: 200 OK
`,ec=`architecture Step [view: fixed]

box term as Terminal
box server as Server

step Run
  say step starts a step and say writes its text.
    The command run in the step goes in code.
  code curl /api/items
  term -> server: GET /api/items

step Return
  say Steps play one at a time.
    view picks whether the frame follows the step
    or holds the whole diagram.
  server -> term: 200 OK
`,ac=`cards ステップ [view: fixed]

box alice as Alice
box bob as Bob

item n1 as 証書#1 in alice [amount: 100 USDC]

step 渡す
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code npm run send
  item n1 in bob

step 消す
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code npm run burn
  delete n1
`,oc=`cards Steps [view: fixed]

box alice as Alice
box bob as Bob

item n1 as Note #1 in alice [amount: 100 USDC]

step Hand over
  say step starts a step and say writes its body.
    A command run in that step goes in code.
  code npm run send
  item n1 in bob

step Delete
  say Steps are shown one at a time.
    view picks whether the frame follows the step or holds the whole figure still.
  code npm run burn
  delete n1
`,sc=`chart ステップ [shape: bar, view: fixed]

item a as 甲
item b as 乙

step 数える
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code count
  set a: 3
  set b: 5

step 数え直す
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code recount
  set a: 6
`,tc=`chart Steps [shape: bar, view: fixed]

item a as A
item b as B

step Count
  say step separates steps, and say writes the body of a step.
    code writes the command typed in that step.
  code count
  set a: 3
  set b: 5

step Count again
  say Steps are viewed one at a time.
    view picks whether the frame follows the step or holds the whole diagram.
  code recount
  set a: 6
`,rc=`compare 注文の画面を直す前と後 [view: fixed]
column before as 直す前
column after as 直した後 [color: blue]

step 見る
  say 結果を確かめる。
  row 書く欄の数: 12個, 4個
  code dragon check
`,cc=`compare The order page before and after [view: fixed]
column before as Before
column after as After [color: blue]

step Read
  say Read the result.
  row Fields to fill: 12, 4
  code dragon check
`,lc=`cycle ステップ [view: fixed]

box stop as 止まっている
box run as 動かす

step 起動する
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code systemctl start app
  stop -> run [tag: 起動]

step 止める
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code systemctl stop app
  run -> stop [tag: 停止]
`,ic=`cycle Steps [view: fixed]

box stop as Stopped
box run as Running

step Start
  say step splits the steps, and say writes each step's text.
    Write the command typed in that step with code.
  code systemctl start app
  stop -> run [tag: start]

step Stop
  say Steps are played one at a time.
    view chooses whether the frame follows each step or shows the whole diagram still.
  code systemctl stop app
  run -> stop [tag: stop]
`,pc=`er ステップ [view: fixed]

table jobs as 仕事
  field id: J-3 [key]
  field 状態: 止まっている

table runs as 実行
  field id: R-1 [key]
  field 仕事id: J-3 [ref: jobs.id]

step 起動する
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code systemctl start app
  runs.仕事id -> jobs.id [tag: J-3]
  set jobs.状態: 動いている

step 止める
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code systemctl stop app
  set jobs.状態: 止まっている
  pick jobs.状態
`,gc=`er Steps [view: fixed]

table jobs as Jobs
  field id: J-3 [key]
  field state: stopped

table runs as Runs
  field id: R-1 [key]
  field job_id: J-3 [ref: jobs.id]

step Start
  say step splits the steps, and say writes the text of a step.
    Write the command run in that step with code.
  code systemctl start app
  runs.job_id -> jobs.id [tag: J-3]
  set jobs.state: running

step Stop
  say The steps are shown one at a time.
    view chooses whether the frame follows the steps or shows the whole diagram still.
  code systemctl stop app
  set jobs.state: stopped
  pick jobs.state
`,dc=`flow ステップ [view: fixed]

box stop as 止まっている
box run as 動かす

step 起動する
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code systemctl start app
  stop -> run: 起動

step 終える
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code systemctl stop app
  run -> finish
`,bc=`flow Step [view: fixed]

box stop as Stopped
box run as Run

step Start
  say step separates the steps, and say writes the text of a step.
    A command to type in that step goes in code.
  code systemctl start app
  stop -> run: Start

step Finish
  say Steps are shown one at a time.
    view picks whether the frame follows the step or holds the whole figure still.
  code systemctl stop app
  run -> finish
`,hc=`git ステップ [view: fixed]

branch main

step 積む
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code git commit
  commit A on main

step 続ける
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code git commit
  commit B on main
`,_c=`git Step [view: fixed]

branch main

step Commit
  say step starts a step, and say writes its text.
    Write the command run in the step with code.
  code git commit
  commit A on main

step Go on
  say Steps are played one at a time.
    view picks whether the frame follows the step or holds the whole diagram.
  code git commit
  commit B on main
`,uc=`heat 注文が多い曜日と時間 [view: fixed]
column mon as 月
column tue as 火
row morning as 朝
row noon as 昼

step 見る
  say 結果を確かめる。
  set morning.mon: 8
  set morning.tue: 7
  set noon.mon: 13
  set noon.tue: 10
  code dragon check
`,mc=`heat When orders come in [view: fixed]
column mon as Mon
column tue as Tue
row morning as Morning
row noon as Noon

step Read
  say Read the result.
  set morning.mon: 8
  set morning.tue: 7
  set noon.mon: 13
  set noon.tue: 10
  code dragon check
`,yc=`layers 靴の店のページを支える物 [view: fixed]
box look as 見た目 [note: 写真と文字とボタン, icon: image]
box cart as 注文の仕組み [note: かごと支払い, color: green, icon: shopping-cart]

step 見る
  say 結果を確かめる。
  code dragon check
`,kc=`layers What holds up the shoe shop's page [view: fixed]
box look as Look [note: photos and buttons, icon: image]
box cart as Orders [note: cart and payment, color: green, icon: shopping-cart]

step Read
  say Read the result.
  code dragon check
`,xc=`lineup ステップ [view: fixed]

box 待ち

item 甲, 乙, 丙

step 並べる
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code send 甲 乙 丙
  line 待ち: 甲, 乙, 丙

step 並べ替える
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code sort
  line 待ち: 丙, 乙, 甲
`,vc=`lineup Steps [view: fixed]

box waiting as Waiting

item a, b, c

step Line up
  say step separates steps, and say writes the body of a step.
    code writes the command typed in that step.
  code send a b c
  line waiting: a, b, c

step Reorder
  say Steps are viewed one at a time.
    view picks whether the frame follows the step or holds the whole diagram.
  code sort
  line waiting: c, b, a
`,fc=`match 問い合わせをだれが受けるか [view: fixed]
group send as 送り手 [note: 問い合わせる, icon: box, color: slate]
  box a as お客さん
end
group reply as 受け手 [note: 問い合わせに答える, icon: check, color: blue]
  box b as 配送係
end

step 見る
  say 結果を確かめる。
  a -> b: 確かめる
  code dragon check
`,wc=`match Who answers each request [view: fixed]
group send as Sender [note: Sends a request, icon: box, color: slate]
  box a as Buyer
end
group reply as Receiver [note: Answers requests, icon: check, color: blue]
  box b as Desk
end

step Read
  say Read the result.
  a -> b: Check
  code dragon check
`,Ac=`matrix ステップ [view: fixed]

axis 手間 [from: 小さい, to: 大きい]
axis 効き目 [from: 小さい, to: 大きい]

box now as 今やる
box plan as 計画する
box spare as 手が空いたら
box drop as やらない

item login as ログインを速く
item pay as 決済を足す

step 今やる
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code git switch -c login
  line now: login

step 計画する
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code git switch -c pay
  line plan: pay
`,Sc=`matrix Steps [view: fixed]

axis Effort [from: low, to: high]
axis Impact [from: low, to: high]

box now as Do now
box plan as Plan it
box spare as When free
box drop as Skip

item login as Faster login
item pay as Add payments

step Do now
  say step splits the diagram into steps and say writes the step's text.
    A command run in the step goes in code.
  code git switch -c login
  line now: login

step Plan it
  say Steps are viewed one at a time.
    view picks whether the frame follows the step or holds the whole diagram still.
  code git switch -c pay
  line plan: pay
`,Rc=`mind ステップ [view: fixed]

step 題を置く
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code mkdir app-idea
  idea app as アプリの案

step 枝を伸ばす
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code touch app-idea/users.md
  idea use as 使う人 of app
`,Dc=`mind Steps [view: fixed]

step Put the title
  say step splits the diagram into steps and say writes the step's text.
    A command run in the step goes in code.
  code mkdir app-idea
  idea app as App idea

step Grow a branch
  say Steps are viewed one at a time.
    view picks whether the frame follows the step or holds the whole diagram still.
  code touch app-idea/users.md
  idea use as Users of app
`,Cc=`nest 送料が変わる範囲 [view: fixed]
box world as 外国 [amount: 2,800円, icon: globe]
box jp as 日本 [in: world, amount: 800円, icon: map]

step 見る
  say 結果を確かめる。
  code dragon check
`,Ec=`nest Where the shipping fee changes [view: fixed]
box world as Overseas [amount: $28, icon: globe]
box jp as Japan [in: world, amount: $8, icon: map]

step Read
  say Read the result.
  code dragon check
`,Tc=`net 靴と一緒に買われる物 [view: fixed]
box shoe as 運動靴 [main, note: 1か月に320足]
box sock as 靴下

step 見る
  say 結果を確かめる。
  shoe -> sock: 確かめる
  code dragon check
`,Bc=`net What sells together with shoes [view: fixed]
box shoe as Running shoes [main, note: 320 pairs a month]
box sock as Socks

step Read
  say Read the result.
  shoe -> sock: Check
  code dragon check
`,qc=`parts 靴の品番の読み方 [view: fixed]
code RN-240-W-26

step 見る
  say 結果を確かめる。
  part 1-2 as 種類: 走る靴 [icon: tag]
  part 4-6 as 大きさ: 24cm [icon: layers]
`,Wc=`parts How to read a shoe tag [view: fixed]
code RN-240-W-26

step Read
  say Read the result.
  part 1-2 as Type: Running [icon: tag]
  part 4-6 as Size: 24 cm [icon: layers]
`,Pc=`pipe ステップ [view: fixed]

box alice as Alice
box vault as Vault

step 呼ぶ
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code cast send vault "deposit()"
  alice -> vault: 預ける

step 戻る
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code cast receipt
  return vault: ok
`,Hc=`pipe Steps [view: fixed]

box alice as Alice
box vault as Vault

step Call
  say step separates steps, and say writes the body of a step.
    code writes the command typed in that step.
  code cast send vault "deposit()"
  alice -> vault: deposit

step Return
  say Steps are viewed one at a time.
    view picks whether the frame follows the step or holds the whole diagram.
  code cast receipt
  return vault: ok
`,Uc=`plan 新しい運動靴を売り出すまで [view: fixed]
scale 2027-01-01 2027-06-30
task design as 形を決める 2027-01-10 2027-02-10
task sample as 試しに作る 2027-02-05 2027-03-10
point ok as 作ると決める at 2027-04-05

step 見る
  say 結果を確かめる。
  now -> 2027-04-28
  code dragon check
`,Mc=`plan Until the new running shoes go on sale [view: fixed]
scale 2027-01-01 2027-06-30
task design as Design 2027-01-10 2027-02-10
task sample as Make samples 2027-02-05 2027-03-10
point ok as Go decision at 2027-04-05

step Read
  say Read the result.
  now -> 2027-04-28
  code dragon check
`,Oc=`sankey ステップ [view: fixed]

box supply as 供給
box stake as 預け入れ
box free as 出回る分

step 預ける
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code npm run stake
  supply -> stake: 60%

step 出回る
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code npm run release
  supply -> free: 40%
`,Lc=`sankey Steps [view: fixed]

box supply as Supply
box stake as Staked
box free as Circulating

step Stake
  say step starts a step and say writes its body.
    A command run in that step goes in code.
  code npm run stake
  supply -> stake: 60%

step Release
  say Steps are shown one at a time.
    view picks whether the frame follows the step or holds the whole figure still.
  code npm run release
  supply -> free: 40%
`,Ic=`scale 白い運動靴の残り [unit: 足] [view: fixed]
range 0 100
band 足りない: 0 20 [color: rose]
band ちょうどよい: 20 70 [color: green]

step 見る
  say 結果を確かめる。
  set now: 12
  code dragon check
`,Nc=`scale White running shoes in stock [unit: pairs] [view: fixed]
range 0 100
band Too few: 0 20 [color: rose]
band Just right: 20 70 [color: green]

step Read
  say Read the result.
  set now: 12
  code dragon check
`,Gc=`sequence ステップ [view: fixed]

box 端末
box サーバー

step 打つ
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code curl /api/items
  端末 -> サーバー: GET /api/items

step 返る
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  サーバー -> 端末: 200 OK
`,Fc=`sequence Step [view: fixed]

box term as Terminal
box server as Server

step Run
  say step starts a step and say writes its text.
    The command run in the step goes in code.
  code curl /api/items
  term -> server: GET /api/items

step Return
  say Steps play one at a time.
    view picks whether the frame follows the step
    or holds the whole diagram.
  server -> term: 200 OK
`,jc=`stat 先月の靴の店 [view: fixed]

step 見る
  say 結果を確かめる。
  metric sales as 売上: 728万円 [main, note: 前の月より20%増えた, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as 注文: 827件 [note: 前の月より96件増えた, past: 590 640 612 688 731 827, icon: clipboard-list]
  code dragon check
`,Vc=`stat The shoe shop last month [view: fixed]

step Read
  say Read the result.
  metric sales as Sales: $72,800 [main, note: 20% more than last month, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as Orders: 827 [note: 96 more than last month, past: 590 640 612 688 731 827, icon: clipboard-list]
  code dragon check
`,Jc=`state ステップ [view: fixed]

box 停止中
box 動作中

step 起動する
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code systemctl start app
  停止中 -> 動作中: 起動

step 止める
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code systemctl stop app
  動作中 -> 停止中: 停止
`,zc=`state Step [view: fixed]

box stopped as Stopped
box running as Running

step Launch
  say step starts a step and say writes its text.
    The command run in the step goes in code.
  code systemctl start app
  stopped -> running: launch

step Halt
  say Steps play one at a time.
    view picks whether the frame follows the step
    or holds the whole diagram.
  code systemctl stop app
  running -> stopped: halt
`,$c=`steps 靴を返品して代金を受け取るまで [view: fixed]
box apply as 返品を申し込む [note: 注文の画面から, icon: clipboard-list]
box pack as 箱に詰める [note: 届いた時の箱を使う, icon: package]

step 見る
  say 結果を確かめる。
  code dragon check
`,Yc=`steps Return shoes and get your money back [view: fixed]
box apply as Request a return [note: on the order page, icon: clipboard-list]
box pack as Pack the box [note: use the original box, icon: package]

step Read
  say Read the result.
  code dragon check
`,Kc=`sum 払う代金の出し方 [view: fixed]

step 見る
  say 結果を確かめる。
  term shoe as 靴: 8,500円 [icon: shopping-bag]
  term ship as 送料: 800円 [op: +, icon: truck]
  term total as 払う代金: 8,800円 [op: =, main, icon: wallet]
  code dragon check
`,Qc=`sum How the price is worked out [view: fixed]

step Read
  say Read the result.
  term shoe as Shoes: $85 [icon: shopping-bag]
  term ship as Shipping: $8 [op: +, icon: truck]
  term total as You pay: $88 [op: =, main, icon: wallet]
  code dragon check
`,Zc=`table 靴の送り方を比べる [view: fixed]
column mail as 普通便 [icon: mail]
column fast as 速達 [main, icon: bolt]

step 見る
  say 結果を確かめる。
  row 届くまで: 3日, 1日
  code dragon check
`,Xc=`table Ways to ship the shoes [view: fixed]
column mail as Standard [icon: mail]
column fast as Express [main, icon: bolt]

step Read
  say Read the result.
  row Arrives in: 3 days, 1 day
  code dragon check
`,nl=`time ステップ [view: fixed]

scale slot 12s 6
row ブロック

step 進める
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code attestation = { head, source, target }
  now -> 2

step 続ける
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  now -> 5
`,el=`time Step [view: fixed]

scale slot 12s 6
row block

step Advance
  say step starts a step, and say writes its text.
    Write the command for the step with code.
  code attestation = { head, source, target }
  now -> 2

step Continue
  say Steps are shown one at a time.
    view picks whether the frame follows each step or shows the whole diagram still.
  now -> 5
`,al=`tree ステップ [view: fixed]

step 葉を出す
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code hash 取引1 取引2
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]

step 組む
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code hash 3fa0 8b04
  node 根 of 取引1, 取引2 [hash: 7a21]
`,ol=`tree Steps [view: fixed]

step Add leaves
  say step separates steps, and say writes the body of a step.
    code writes the command typed in that step.
  code hash tx1 tx2
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]

step Join
  say Steps are viewed one at a time.
    view picks whether the frame follows the step or holds the whole diagram.
  code hash 3fa0 8b04
  node root of tx1, tx2 [hash: 7a21]
`,sl=`venn ステップ [view: fixed]

item a as 甲
item b as 乙

step 数える
  say stepでステップを区切り、sayで説明を書く。
    そのステップで実行するコマンドはcodeで書く。
  code count
  set a: 3

step 数え直す
  say ステップは1つずつ順に進む。
    viewで、図の全体を見せるか、動いている所を追うかを選ぶ。
  code recount
  set b: 5
  set a & b: 2
`,tl=`venn Steps [view: fixed]

item a as A
item b as B

step Count
  say step separates steps, and say writes the body of a step.
    code writes the command typed in that step.
  code count
  set a: 3

step Count again
  say Steps are viewed one at a time.
    view picks whether the frame follows the step or holds the whole diagram.
  code recount
  set b: 5
  set a & b: 2
`,rl=`architecture 値の一覧

box アプリ
box サーバー

strip 注文: 番号, 状態

step 作る
  say stripで値の一覧を置き、setで値を入れる。
  アプリ -> サーバー: 注文する
  set 番号: 42
  set 状態: 受付

step 進める
  say setのtagで、値にタグを添える。
  act サーバー: 確かめる
  set 状態: 確定 [tag: 済]
`,cl=`architecture Strip

box app as App
box server as Server

strip Order: number, state

step Create
  say strip puts a strip of fields under the diagram. set fills a field.
  app -> server: place order
  set number: 42
  set state: received

step Advance
  say tag on a set line adds a tag to the field value.
  act server: check
  set state: confirmed [tag: done]
`,ll=`compare 注文の画面を直す前と後
column before as 直す前
column after as 直した後 [color: blue]
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  row 書く欄の数: 12個, 4個
  set 状態: 確認済み [tag: 済]
`,il=`compare The order page before and after
column before as Before
column after as After [color: blue]
strip Order: Status

step Read
  say Read the result.
  row Fields to fill: 12, 4
  set Status: Checked [tag: Done]
`,pl=`cycle 値の一覧

box get as 受け付ける
box ship as 発送する
box done as 届ける

strip 注文: 番号, 状態

step 受ける
  say stripで輪の真ん中に値の一覧を置き、setで値を入れる。
  set 番号: 42
  set 状態: 受け付けた

step 送る
  say 最初の項目の値は大きく、2つめからの値は小さく出る。
  get -> ship [tag: 荷物]
  set 状態: 発送済み

step 届く
  say 変わった値は、その手順の色で出る。setのtagで書いた文字は、輪の真ん中では値と同じ場所に出る。
  ship -> done [tag: 荷物]
  set 状態 [tag: 配達完了]
`,gl=`cycle Strip and fields

box get as Take the order
box ship as Ship
box done as Deliver

strip Order: number, state

step Take
  say strip puts the strip title and fields in the middle of the ring, and set fills a field.
  set number: 42
  set state: received

step Send
  say The first field shows large and the others show smaller.
  get -> ship [tag: parcel]
  set state: shipped

step Arrive
  say A value that changes after it was first written shows in the color of that step's box. A tag written with set shows where the value goes in the middle of the ring.
  ship -> done [tag: parcel]
  set state [tag: delivered]
`,dl=`flow 値の一覧

box get as 受け付ける
box ship as 発送する
box done as 届ける

strip 注文: 番号, 状態

step 送る
  say stripで値の一覧を置き、setで値を入れる。
  get -> ship: 発送へ
  set 番号: 42
  set 状態: 発送済み

step 届く
  say setのtagで、値にタグを添える。
  ship -> done: 届けた
  set 状態: 配達完了 [tag: 済]
`,bl=`flow Strip and fields

box get as Accept
box ship as Ship
box done as Deliver

strip Order: Number, Status

step Send
  say strip places a content strip with fields under the figure, and set puts a value in a field.
  get -> ship: To shipping
  set Number: 42
  set Status: Shipped

step Arrive
  say tag on set adds a tag to the value of a field.
  ship -> done: Delivered
  set Status: Delivered [tag: Done]
`,hl=`git 値の一覧

branch main

strip 参照: main, HEAD

step 積む
  say stripで値の一覧を置き、setで値を入れる。
  commit A on main [hash: 3fa0c19]
  set main: A 3fa0c19
  set HEAD: \`main\`

step 進める
  say setのtagで、値にタグを添える。
  commit B on main [hash: 8b04f71]
  set main: B 8b04f71 [tag: 先端]
`,_l=`git Strip

branch main

strip Refs: main, HEAD

step Commit
  say strip puts a strip of fields under the diagram, and set fills a field.
  commit A on main [hash: 3fa0c19]
  set main: A 3fa0c19
  set HEAD: \`main\`

step Move on
  say tag on a set line adds a tag beside the field value.
  commit B on main [hash: 8b04f71]
  set main: B 8b04f71 [tag: tip]
`,ul=`heat 注文が多い曜日と時間
column mon as 月
column tue as 火
row morning as 朝
row noon as 昼
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  set morning.mon: 8
  set morning.tue: 7
  set noon.mon: 13
  set noon.tue: 10
  set 状態: 確認済み [tag: 済]
`,ml=`heat When orders come in
column mon as Mon
column tue as Tue
row morning as Morning
row noon as Noon
strip Order: Status

step Read
  say Read the result.
  set morning.mon: 8
  set morning.tue: 7
  set noon.mon: 13
  set noon.tue: 10
  set Status: Checked [tag: Done]
`,yl=`layers 靴の店のページを支える物
box look as 見た目 [note: 写真と文字とボタン, icon: image]
box cart as 注文の仕組み [note: かごと支払い, color: green, icon: shopping-cart]
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  set 状態: 確認済み [tag: 済]
`,kl=`layers What holds up the shoe shop's page
box look as Look [note: photos and buttons, icon: image]
box cart as Orders [note: cart and payment, color: green, icon: shopping-cart]
strip Order: Status

step Read
  say Read the result.
  set Status: Checked [tag: Done]
`,xl=`lineup 値の一覧

strip 状態: 件数, 先頭

box 待ち

item 甲, 乙, 丙

step 並べる
  say stripで値の一覧を置き、setで値を入れる。
  line 待ち: 甲, 乙, 丙
  set 件数: 3

step 並べ替える
  say setのtagで、値にタグを添える。
  line 待ち: 丙, 甲, 乙
  set 先頭: 丙 [tag: 替わった]
`,vl=`lineup Strip and fields

strip State: Count, First

box waiting as Waiting

item a, b, c

step Line up
  say strip places a strip with fields under the diagram, and set fills a field.
  line waiting: a, b, c
  set Count: 3

step Reorder
  say tag on set adds a tag to the field value.
  line waiting: c, a, b
  set First: c [tag: Changed]
`,fl=`match 問い合わせをだれが受けるか
group send as 送り手 [note: 問い合わせる, icon: box, color: slate]
  box a as お客さん
end
group reply as 受け手 [note: 問い合わせに答える, icon: check, color: blue]
  box b as 配送係
end
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  a -> b: 確かめる
  set 状態: 確認済み [tag: 済]
`,wl=`match Who answers each request
group send as Sender [note: Sends a request, icon: box, color: slate]
  box a as Buyer
end
group reply as Receiver [note: Answers requests, icon: check, color: blue]
  box b as Desk
end
strip Order: Status

step Read
  say Read the result.
  a -> b: Check
  set Status: Checked [tag: Done]
`,Al=`nest 送料が変わる範囲
box world as 外国 [amount: 2,800円, icon: globe]
box jp as 日本 [in: world, amount: 800円, icon: map]
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  set 状態: 確認済み [tag: 済]
`,Sl=`nest Where the shipping fee changes
box world as Overseas [amount: $28, icon: globe]
box jp as Japan [in: world, amount: $8, icon: map]
strip Order: Status

step Read
  say Read the result.
  set Status: Checked [tag: Done]
`,Rl=`net 靴と一緒に買われる物
box shoe as 運動靴 [main, note: 1か月に320足]
box sock as 靴下
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  shoe -> sock: 確かめる
  set 状態: 確認済み [tag: 済]
`,Dl=`net What sells together with shoes
box shoe as Running shoes [main, note: 320 pairs a month]
box sock as Socks
strip Order: Status

step Read
  say Read the result.
  shoe -> sock: Check
  set Status: Checked [tag: Done]
`,Cl=`parts 靴の品番の読み方
code RN-240-W-26
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  part 1-2 as 種類: 走る靴 [icon: tag]
  part 4-6 as 大きさ: 24cm [icon: layers]
  set 状態: 確認済み [tag: 済]
`,El=`parts How to read a shoe tag
code RN-240-W-26
strip Order: Status

step Read
  say Read the result.
  part 1-2 as Type: Running [icon: tag]
  part 4-6 as Size: 24 cm [icon: layers]
  set Status: Checked [tag: Done]
`,Tl=`plan 新しい運動靴を売り出すまで
scale 2027-01-01 2027-06-30
task design as 形を決める 2027-01-10 2027-02-10
task sample as 試しに作る 2027-02-05 2027-03-10
point ok as 作ると決める at 2027-04-05
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  now -> 2027-04-28
  set 状態: 確認済み [tag: 済]
`,Bl=`plan Until the new running shoes go on sale
scale 2027-01-01 2027-06-30
task design as Design 2027-01-10 2027-02-10
task sample as Make samples 2027-02-05 2027-03-10
point ok as Go decision at 2027-04-05
strip Order: Status

step Read
  say Read the result.
  now -> 2027-04-28
  set Status: Checked [tag: Done]
`,ql=`scale 白い運動靴の残り [unit: 足]
range 0 100
band 足りない: 0 20 [color: rose]
band ちょうどよい: 20 70 [color: green]
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  set now: 12
  set 状態: 確認済み [tag: 済]
`,Wl=`scale White running shoes in stock [unit: pairs]
range 0 100
band Too few: 0 20 [color: rose]
band Just right: 20 70 [color: green]
strip Order: Status

step Read
  say Read the result.
  set now: 12
  set Status: Checked [tag: Done]
`,Pl=`sequence 値の一覧

box アプリ
box サーバー

strip 注文: 番号, 状態

step 作る
  say stripで値の一覧を置き、setで値を入れる。
  アプリ -> サーバー: 注文する
  set 番号: 42
  set 状態: 受付

step 進める
  say setのtagで、値にタグを添える。
  act サーバー: 確かめる
  set 状態: 確定 [tag: 済]
`,Hl=`sequence Strip

box app as App
box server as Server

strip Order: number, state

step Create
  say strip puts a strip of fields under the diagram. set fills a field.
  app -> server: place order
  set number: 42
  set state: received

step Advance
  say tag on a set line adds a tag to the field value.
  act server: check
  set state: confirmed [tag: done]
`,Ul=`stat 先月の靴の店
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  metric sales as 売上: 728万円 [main, note: 前の月より20%増えた, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as 注文: 827件 [note: 前の月より96件増えた, past: 590 640 612 688 731 827, icon: clipboard-list]
  set 状態: 確認済み [tag: 済]
`,Ml=`stat The shoe shop last month
strip Order: Status

step Read
  say Read the result.
  metric sales as Sales: $72,800 [main, note: 20% more than last month, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as Orders: 827 [note: 96 more than last month, past: 590 640 612 688 731 827, icon: clipboard-list]
  set Status: Checked [tag: Done]
`,Ol=`state 値の一覧

box 受付
box 発送済み
box 配達完了

strip 注文: 番号, 状態

step 送る
  say stripで値の一覧を置き、setで値を入れる。
  受付 -> 発送済み: 発送する
  set 番号: 42
  set 状態: 発送済み

step 届く
  say setのtagで、値にタグを添える。
  発送済み -> 配達完了: 届けた
  set 状態: 配達完了 [tag: 済]
`,Ll=`state Strip

box received as Received
box shipped as Shipped
box delivered as Delivered

strip Order: number, state

step Ship
  say strip puts a strip of fields under the diagram. set fills a field.
  received -> shipped: ship
  set number: 42
  set state: shipped

step Deliver
  say tag on a set line adds a tag to the field value.
  shipped -> delivered: hand over
  set state: delivered [tag: done]
`,Il=`steps 靴を返品して代金を受け取るまで
box apply as 返品を申し込む [note: 注文の画面から, icon: clipboard-list]
box pack as 箱に詰める [note: 届いた時の箱を使う, icon: package]
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  set 状態: 確認済み [tag: 済]
`,Nl=`steps Return shoes and get your money back
box apply as Request a return [note: on the order page, icon: clipboard-list]
box pack as Pack the box [note: use the original box, icon: package]
strip Order: Status

step Read
  say Read the result.
  set Status: Checked [tag: Done]
`,Gl=`sum 払う代金の出し方
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  term shoe as 靴: 8,500円 [icon: shopping-bag]
  term ship as 送料: 800円 [op: +, icon: truck]
  term total as 払う代金: 8,800円 [op: =, main, icon: wallet]
  set 状態: 確認済み [tag: 済]
`,Fl=`sum How the price is worked out
strip Order: Status

step Read
  say Read the result.
  term shoe as Shoes: $85 [icon: shopping-bag]
  term ship as Shipping: $8 [op: +, icon: truck]
  term total as You pay: $88 [op: =, main, icon: wallet]
  set Status: Checked [tag: Done]
`,jl=`table 靴の送り方を比べる
column mail as 普通便 [icon: mail]
column fast as 速達 [main, icon: bolt]
strip 注文票: 状態

step 見る
  say 結果を確かめる。
  row 届くまで: 3日, 1日
  set 状態: 確認済み [tag: 済]
`,Vl=`table Ways to ship the shoes
column mail as Standard [icon: mail]
column fast as Express [main, icon: bolt]
strip Order: Status

step Read
  say Read the result.
  row Arrives in: 3 days, 1 day
  set Status: Checked [tag: Done]
`,Jl=`time 値の一覧

scale slot 12s 8
period epoch 4
row ブロック

strip 進み: 経過, 状態, 今の epoch の票 [meter: 2/3]

step 進める
  say stripで値の一覧を置き、setで値を入れる。割合の項目は、針と一緒に増える。
  now -> 3
  set 経過: 48 秒
  set 今の epoch の票: 97%

step タグを添える
  say setのtagで、値にタグを添える。
  set 状態: 正当化 [tag: 2/3]
`,zl=`time Strip and fields

scale slot 12s 8
period epoch 4
row block

strip Progress: Elapsed, State, Votes this epoch [meter: 2/3]

step Advance
  say strip puts a strip of fields under the diagram, and set fills a field. A meter field fills with the needle.
  now -> 3
  set Elapsed: 48 s
  set Votes this epoch: 97%

step Add a tag
  say tag on set adds a tag next to the value.
  set State: Justified [tag: 2/3]
`,$l=`tree 値の一覧

strip 証明: 取引, 根

step 葉を出す
  say stripで値の一覧を置き、setで値を入れる。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  set 取引: 取引1

step 組む
  say setのtagで、値にタグを添える。
  node 根 of 取引1, 取引2 [hash: 7a21]
  set 根: 7a21 [tag: 一致]
`,Yl=`tree Strip and fields

strip Proof: Item, Root

step Add leaves
  say strip places a strip with fields under the diagram, and set fills a field.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]
  set Item: tx1

step Join
  say tag on set adds a tag to the field value.
  node root of tx1, tx2 [hash: 7a21]
  set Root: 7a21 [tag: Match]
`,Kl=`er テーブル

table users as 客 [color: blue]
  field id: U-7 [key]
  field 名前: 田中
  field 注文の数: 2

table orders as 注文 [color: amber]
  field id: O-41 [key]
  field 客id: U-7 [ref: users.id]
  field 金額: 1200円

step 宣言する
  say tableでテーブルを、fieldで列を宣言する。keyは主キー、refは別のテーブルの列とのつながりになる。
  pick orders.id

step たどる
  say つながる列どうしの線に沿って値が動き、pickで着いた行が光る。
  orders.客id -> users.id [tag: U-7]
  pick users.id

step 書き換える
  say noteでテーブルの下に説明を出し、setで値を書き換える。
  note users.注文の数: 2 + 1 = 3
  set users.注文の数: 3
  pick users.注文の数
`,Ql=`er Tables

table users as Customers [color: blue]
  field id: U-7 [key]
  field name: Tanaka
  field orders: 2

table orders as Orders [color: amber]
  field id: O-41 [key]
  field user_id: U-7 [ref: users.id]
  field amount: $12

step Declare
  say Declare tables with table and fields with field. key is the key mark, and ref links to a field of another table.
  pick orders.id

step Follow
  say A value chip runs along the line between linked fields, and pick lights the row of the table it reaches.
  orders.user_id -> users.id [tag: U-7]
  pick users.id

step Rewrite
  say note shows a formula card under the table, and set rewrites the value of a field.
  note users.orders: 2 + 1 = 3
  set users.orders: 3
  pick users.orders
`,Zl=`plan 新しい運動靴を売り出すまで
scale 2027-01-01 2027-06-30
task design as 形を決める 2027-01-10 2027-02-10 [color: blue]
task sample as 試しに作る 2027-02-05 2027-03-10 [color: blue]
point ok as 作ると決める at 2027-04-05

step 見る
  say 結果を確かめる。
  now -> 2027-04-28
`,Xl=`plan Until the new running shoes go on sale
scale 2027-01-01 2027-06-30
task design as Design 2027-01-10 2027-02-10 [color: blue]
task sample as Make samples 2027-02-05 2027-03-10 [color: blue]
point ok as Go decision at 2027-04-05

step Read
  say Read the result.
  now -> 2027-04-28
`,ni=`time 作業の棒

scale 日 1d 10 [from: 1]
task design as 設計 0-2 [color: blue]
task build as 実装 3-7 [color: violet]
task ship as リリース 9 [color: green]

step 作業を並べる
  say taskで作業を上から宣言する。範囲の目盛りの上に棒が引かれ、針が通った分が濃く塗られる。
  now -> 4

step 最後まで進む
  say 針が棒の終わりを過ぎると、その棒がすべて濃くなる。
  now -> 9
`,ei=`time Task bar

scale day 1d 10 [from: 1]
task design as Design 0-2 [color: blue]
task build as Build 3-7 [color: violet]
task ship as Release 9 [color: green]

step Lay out the tasks
  say Declare tasks from top to bottom with task. A bar spans the ticks of the range, and the part the needle has passed fills in.
  now -> 4

step Run to the end
  say Once the needle passes the end of a bar, the whole bar is filled.
  now -> 9
`,ai=`scale マグカップの在庫 [unit: 個]
range 0 100
band 足りない: 0 20 [color: rose]
band ちょうどよい: 20 70 [color: green]
band 多すぎる: 70 100 [color: amber]
step 今の数
  set now: 12
`,oi=`scale Mug inventory [unit: mugs]
range 0 100
band Low: 0 20 [color: rose]
band Healthy: 20 70 [color: green]
band High: 70 100 [color: amber]
step Read current stock
  set now: 12
`,si=`pipe ETHの送金

box alice as Alice
box vault as Vault

hold alice: 2 ETH
hold vault: 0 ETH

step AliceがETHを添えて呼ぶ
  say Aliceが1 ETHを添えてVaultを呼ぶ。
  alice -> vault: 預ける [value: 1 ETH]

step 呼び出しが戻る
  say 一番外の呼び出しが戻り、送ったETHが確定する。
  return vault: ok
`,ti=`pipe ETH transfers

box alice as Alice
box vault as Vault

hold alice: 2 ETH
hold vault: 0 ETH

step Alice calls with ETH
  say Alice calls the vault and sends 1 ETH along.
  alice -> vault: deposit [value: 1 ETH]

step The call returns
  say The outermost call returns, and the ETH sent becomes final.
  return vault: ok
`,ri=`pipe 値の書き換え

box alice as Alice
box vault as Vault

hold vault: paused false

step AliceがVaultを止める
  say AliceがVaultを呼び、停止中の印を書き換える。
  alice -> vault: 止める
  write vault: paused true

step 呼び出しが戻る
  say 一番外の呼び出しが戻り、書き換えが確定する。
  return vault: ok
`,ci=`pipe Value cards

box alice as Alice
box vault as Vault

hold vault: paused false

step Alice pauses the vault
  say Alice calls the vault, which rewrites its paused value.
  alice -> vault: pause
  write vault: paused true

step The call returns
  say The outermost call returns, and the new value becomes final.
  return vault: ok
`,li=`time 期間の拡大

scale slot 12s 8 [from: 3200]
row ブロック [empty: 2]
zoom 0-2

box 提案者 [icon: user]
box ブロック [icon: box]
box 委員会

step 列を並べる
  say zoomで目盛りの範囲を書くと、その目盛りを列にして上に拡大する。線はatの列の箱どうしを結ぶ。
  提案者 -> ブロック [at: 0]
  委員会 -> ブロック [at: 0, tag: 票]
  now -> 0

step 別の列へ
  say intoで、受ける箱を別の列から選ぶ。空きの目盛りの列では、印の列と同じIDの箱が空きの枠になる。
  提案者 -> ブロック [at: 1]
  委員会 -> ブロック [at: 2, into: 1, tag: 票]
  now -> 2
`,ii=`time Zoom band

scale slot 12s 8 [from: 3200]
row block [empty: 2]
zoom 0-2

box proposer [icon: user]
box block [icon: box]
box committee

step Lay out columns
  say zoom gives a range of units, laid out as columns of boxes in the band above. A line joins the boxes of the column in at.
  proposer -> block [at: 0]
  committee -> block [at: 0, tag: vote]
  now -> 0

step Another column
  say into takes the receiving box from another column. In an empty unit, the box named like the row becomes an empty frame.
  proposer -> block [at: 1]
  committee -> block [at: 2, into: 1, tag: vote]
  now -> 2
`,pi=`architecture 注文
box a as 買い手 [color: blue, fill: all, pattern: stripes]
box b as 売り場 [border: green dashed]
step 送る
  a -> b
`,gi=`architecture Order
box a as Buyer [color: blue, fill: all, pattern: stripes]
box b as Shop [border: green dashed]
step Send
  a -> b
`,di=`architecture 注文 [carry: none]
box a as 買い手
box b as 売り場
step 送る
  a -> b
`,bi=`architecture Order [carry: none]
box a as Buyer
box b as Shop
step Send
  a -> b
`,hi=`chart 支払い [shape: dots, unit: 2, unit-label: 人, mark: person]
item card as カード
item cash as 現金
step 数える
  set card: 8
  set cash: 6
`,_i=`chart Payments [shape: dots, unit: 2, unit-label: people, mark: person]
item card as Card
item cash as Cash
step Count
  set card: 8
  set cash: 6
`,ui=`chart 買うまで [shape: funnel, align: center]
item see as 見る
item buy as 買う
step 数える
  set see: 150
  set buy: 90
`,mi=`chart Buying [shape: funnel, align: center]
item see as Visit
item buy as Buy
step Count
  set see: 150
  set buy: 90
`,yi=`chart 会員数 [shape: line, curve: straight, tag: box, back: sheet, axis: on, pattern: none]
item shop as 売り場
item app as アプリ
step 5月
  set shop: 25
  set app: 16
step 6月
  set shop: 40
  set app: 22
`,ki=`chart Members [shape: line, curve: straight, tag: box, back: sheet, axis: on, pattern: none]
item shop as Shop
item app as App
step May
  set shop: 25
  set app: 16
step June
  set shop: 40
  set app: 22
`,xi=`chart 残るお金 [shape: waterfall, form: arrows]
item sale as 売上
item fee as 経費
step 差し引く
  set sale: 120
  set fee: -20
`,vi=`chart Profit [shape: waterfall, form: arrows]
item sale as Sales
item fee as Fees
step Profit
  set sale: 120
  set fee: -20
`,fi=`git 公開版
branch main
step 公開する
  say 公開する版に印を付ける。
  commit A on main
  commit B on main [tag: v2.4.0]
`,wi=`git Release
branch main
step Release
  say Tag the release.
  commit A on main
  commit B on main [tag: v2.4.0]
`,Ai=`mind 旅行案
step 考える
  say 旅行の予定を考える。
  idea trip as 旅行 [icon: globe]
  idea stay as 宿泊先 of trip
  idea ride as 電車 of trip
`,Si=`mind Visit
step Ideas
  say Plan a trip.
  idea trip as Trip [icon: globe]
  idea stay as Stay of trip
  idea ride as Train of trip
`,Ri=`tree マークル木
step 葉を置く
  leaf one as 取引1 [hash: 3fa0, icon: doc, main, note: 支払い, color: green]
  leaf two as 取引2 [hash: 8b04]
step 親を組む
  node root of one, two [hash: 7a21]
`,Di=`tree Merkle
step Leaves
  leaf one as First [hash: 3fa0, icon: doc, main, note: Payment, color: green]
  leaf two as Second [hash: 8b04]
step Parent
  node root of one, two [hash: 7a21]
`,Ci=`tree マークル木
step 葉を置く
  leaf one as 取引1 [hash: 3fa0]
  leaf two as 取引2 [hash: 8b04]
step 親を組む
  node root as ルート of one, two [hash: 7a21, icon: shield, main, note: 組んだ親, color: green]
`,Ei=`tree Merkle
step Leaves
  leaf one as First [hash: 3fa0]
  leaf two as Second [hash: 8b04]
step Parent
  node root as Root of one, two [hash: 7a21, icon: shield, main, note: Parent, color: green]
`,Ti=`er 注文
table orders as 注文 [icon: doc]
  field id: 42 [key]
table people as 買い手 [icon: user]
  field order: 42 [ref: orders.id]
step 見る
  say 注文を確かめる。
  pick orders.id
`,Bi=`er Orders
table orders as Orders [icon: doc]
  field id: 42 [key]
table people as Buyers [icon: user]
  field order: 42 [ref: orders.id]
step Read
  say Read the orders.
  pick orders.id
`,qi=Object.assign({"../../../../packages/dragon/src/blocks/act/gallery/act.architecture.dragon":s,"../../../../packages/dragon/src/blocks/act/gallery/act.architecture.en.dragon":t,"../../../../packages/dragon/src/blocks/act/gallery/act.flow.dragon":r,"../../../../packages/dragon/src/blocks/act/gallery/act.flow.en.dragon":c,"../../../../packages/dragon/src/blocks/act/gallery/act.git.dragon":l,"../../../../packages/dragon/src/blocks/act/gallery/act.git.en.dragon":i,"../../../../packages/dragon/src/blocks/act/gallery/act.sequence.dragon":p,"../../../../packages/dragon/src/blocks/act/gallery/act.sequence.en.dragon":g,"../../../../packages/dragon/src/blocks/act/gallery/act.state.dragon":d,"../../../../packages/dragon/src/blocks/act/gallery/act.state.en.dragon":b,"../../../../packages/dragon/src/blocks/act/gallery/act.time.dragon":h,"../../../../packages/dragon/src/blocks/act/gallery/act.time.en.dragon":_,"../../../../packages/dragon/src/blocks/act/gallery/act.tree.dragon":u,"../../../../packages/dragon/src/blocks/act/gallery/act.tree.en.dragon":m,"../../../../packages/dragon/src/blocks/annotation/gallery/annotation.parts.dragon":y,"../../../../packages/dragon/src/blocks/annotation/gallery/annotation.parts.en.dragon":k,"../../../../packages/dragon/src/blocks/ask/gallery/ask.try.dragon":x,"../../../../packages/dragon/src/blocks/ask/gallery/ask.try.en.dragon":v,"../../../../packages/dragon/src/blocks/axis/gallery/axis.matrix.dragon":f,"../../../../packages/dragon/src/blocks/axis/gallery/axis.matrix.en.dragon":w,"../../../../packages/dragon/src/blocks/band/gallery/band.sankey.dragon":A,"../../../../packages/dragon/src/blocks/band/gallery/band.sankey.en.dragon":S,"../../../../packages/dragon/src/blocks/box/gallery/box.architecture.dragon":R,"../../../../packages/dragon/src/blocks/box/gallery/box.architecture.en.dragon":D,"../../../../packages/dragon/src/blocks/box/gallery/box.cards.dragon":C,"../../../../packages/dragon/src/blocks/box/gallery/box.cards.en.dragon":E,"../../../../packages/dragon/src/blocks/box/gallery/box.cycle.dragon":T,"../../../../packages/dragon/src/blocks/box/gallery/box.cycle.en.dragon":B,"../../../../packages/dragon/src/blocks/box/gallery/box.flow.dragon":q,"../../../../packages/dragon/src/blocks/box/gallery/box.flow.en.dragon":W,"../../../../packages/dragon/src/blocks/box/gallery/box.git.dragon":P,"../../../../packages/dragon/src/blocks/box/gallery/box.git.en.dragon":H,"../../../../packages/dragon/src/blocks/box/gallery/box.layers.dragon":U,"../../../../packages/dragon/src/blocks/box/gallery/box.layers.en.dragon":M,"../../../../packages/dragon/src/blocks/box/gallery/box.lineup.dragon":O,"../../../../packages/dragon/src/blocks/box/gallery/box.lineup.en.dragon":L,"../../../../packages/dragon/src/blocks/box/gallery/box.match.dragon":I,"../../../../packages/dragon/src/blocks/box/gallery/box.match.en.dragon":N,"../../../../packages/dragon/src/blocks/box/gallery/box.matrix.dragon":G,"../../../../packages/dragon/src/blocks/box/gallery/box.matrix.en.dragon":F,"../../../../packages/dragon/src/blocks/box/gallery/box.nest.dragon":j,"../../../../packages/dragon/src/blocks/box/gallery/box.nest.en.dragon":V,"../../../../packages/dragon/src/blocks/box/gallery/box.net.dragon":J,"../../../../packages/dragon/src/blocks/box/gallery/box.net.en.dragon":z,"../../../../packages/dragon/src/blocks/box/gallery/box.pipe.dragon":$,"../../../../packages/dragon/src/blocks/box/gallery/box.pipe.en.dragon":Y,"../../../../packages/dragon/src/blocks/box/gallery/box.plan.dragon":K,"../../../../packages/dragon/src/blocks/box/gallery/box.plan.en.dragon":Q,"../../../../packages/dragon/src/blocks/box/gallery/box.sankey.dragon":Z,"../../../../packages/dragon/src/blocks/box/gallery/box.sankey.en.dragon":X,"../../../../packages/dragon/src/blocks/box/gallery/box.sequence.dragon":nn,"../../../../packages/dragon/src/blocks/box/gallery/box.sequence.en.dragon":en,"../../../../packages/dragon/src/blocks/box/gallery/box.state.dragon":an,"../../../../packages/dragon/src/blocks/box/gallery/box.state.en.dragon":on,"../../../../packages/dragon/src/blocks/box/gallery/box.steps.dragon":sn,"../../../../packages/dragon/src/blocks/box/gallery/box.steps.en.dragon":tn,"../../../../packages/dragon/src/blocks/box/gallery/box.time.dragon":rn,"../../../../packages/dragon/src/blocks/box/gallery/box.time.en.dragon":cn,"../../../../packages/dragon/src/blocks/box/gallery/box.tree.dragon":ln,"../../../../packages/dragon/src/blocks/box/gallery/box.tree.en.dragon":pn,"../../../../packages/dragon/src/blocks/branch/gallery/branch.git.dragon":gn,"../../../../packages/dragon/src/blocks/branch/gallery/branch.git.en.dragon":dn,"../../../../packages/dragon/src/blocks/calc/gallery/calc.pipe.dragon":bn,"../../../../packages/dragon/src/blocks/calc/gallery/calc.pipe.en.dragon":hn,"../../../../packages/dragon/src/blocks/call/gallery/call.pipe.dragon":_n,"../../../../packages/dragon/src/blocks/call/gallery/call.pipe.en.dragon":un,"../../../../packages/dragon/src/blocks/card/gallery/card.cards.dragon":mn,"../../../../packages/dragon/src/blocks/card/gallery/card.cards.en.dragon":yn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.architecture.dragon":kn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.architecture.en.dragon":xn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.cycle.dragon":vn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.cycle.en.dragon":fn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.er.dragon":wn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.er.en.dragon":An,"../../../../packages/dragon/src/blocks/carry/gallery/carry.flow.dragon":Sn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.flow.en.dragon":Rn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.git.dragon":Dn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.git.en.dragon":Cn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.sequence.dragon":En,"../../../../packages/dragon/src/blocks/carry/gallery/carry.sequence.en.dragon":Tn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.state.dragon":Bn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.state.en.dragon":qn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.time.dragon":Wn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.time.en.dragon":Pn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.tree.dragon":Hn,"../../../../packages/dragon/src/blocks/carry/gallery/carry.tree.en.dragon":Un,"../../../../packages/dragon/src/blocks/chain/gallery/chain.try.dragon":Mn,"../../../../packages/dragon/src/blocks/chain/gallery/chain.try.en.dragon":On,"../../../../packages/dragon/src/blocks/chart-item/gallery/chart-item.chart.dragon":Ln,"../../../../packages/dragon/src/blocks/chart-item/gallery/chart-item.chart.en.dragon":In,"../../../../packages/dragon/src/blocks/chart-set/gallery/chart-set.chart.dragon":Nn,"../../../../packages/dragon/src/blocks/chart-set/gallery/chart-set.chart.en.dragon":Gn,"../../../../packages/dragon/src/blocks/chart-shape/gallery/chart-shape.chart.dragon":Fn,"../../../../packages/dragon/src/blocks/chart-shape/gallery/chart-shape.chart.en.dragon":jn,"../../../../packages/dragon/src/blocks/check/gallery/check.pipe.dragon":Vn,"../../../../packages/dragon/src/blocks/check/gallery/check.pipe.en.dragon":Jn,"../../../../packages/dragon/src/blocks/choice/gallery/choice.flow.dragon":zn,"../../../../packages/dragon/src/blocks/choice/gallery/choice.flow.en.dragon":$n,"../../../../packages/dragon/src/blocks/circle/gallery/circle.venn.dragon":Yn,"../../../../packages/dragon/src/blocks/circle/gallery/circle.venn.en.dragon":Kn,"../../../../packages/dragon/src/blocks/color/gallery/color.architecture.dragon":Qn,"../../../../packages/dragon/src/blocks/color/gallery/color.architecture.en.dragon":Zn,"../../../../packages/dragon/src/blocks/color/gallery/color.cycle.dragon":Xn,"../../../../packages/dragon/src/blocks/color/gallery/color.cycle.en.dragon":ne,"../../../../packages/dragon/src/blocks/color/gallery/color.flow.dragon":ee,"../../../../packages/dragon/src/blocks/color/gallery/color.flow.en.dragon":ae,"../../../../packages/dragon/src/blocks/color/gallery/color.git.dragon":oe,"../../../../packages/dragon/src/blocks/color/gallery/color.git.en.dragon":se,"../../../../packages/dragon/src/blocks/color/gallery/color.lineup.dragon":te,"../../../../packages/dragon/src/blocks/color/gallery/color.lineup.en.dragon":re,"../../../../packages/dragon/src/blocks/color/gallery/color.sankey.dragon":ce,"../../../../packages/dragon/src/blocks/color/gallery/color.sankey.en.dragon":le,"../../../../packages/dragon/src/blocks/color/gallery/color.sequence.dragon":ie,"../../../../packages/dragon/src/blocks/color/gallery/color.sequence.en.dragon":pe,"../../../../packages/dragon/src/blocks/color/gallery/color.state.dragon":ge,"../../../../packages/dragon/src/blocks/color/gallery/color.state.en.dragon":de,"../../../../packages/dragon/src/blocks/color/gallery/color.time.dragon":be,"../../../../packages/dragon/src/blocks/color/gallery/color.time.en.dragon":he,"../../../../packages/dragon/src/blocks/color/gallery/color.tree.dragon":_e,"../../../../packages/dragon/src/blocks/color/gallery/color.tree.en.dragon":ue,"../../../../packages/dragon/src/blocks/commit/gallery/commit.git.dragon":me,"../../../../packages/dragon/src/blocks/commit/gallery/commit.git.en.dragon":ye,"../../../../packages/dragon/src/blocks/comparison/gallery/comparison.compare.dragon":ke,"../../../../packages/dragon/src/blocks/comparison/gallery/comparison.compare.en.dragon":xe,"../../../../packages/dragon/src/blocks/comparison/gallery/comparison.table.dragon":ve,"../../../../packages/dragon/src/blocks/comparison/gallery/comparison.table.en.dragon":fe,"../../../../packages/dragon/src/blocks/copy/gallery/copy.git.dragon":we,"../../../../packages/dragon/src/blocks/copy/gallery/copy.git.en.dragon":Ae,"../../../../packages/dragon/src/blocks/delete/gallery/delete.git.dragon":Se,"../../../../packages/dragon/src/blocks/delete/gallery/delete.git.en.dragon":Re,"../../../../packages/dragon/src/blocks/density/gallery/density.heat.dragon":De,"../../../../packages/dragon/src/blocks/density/gallery/density.heat.en.dragon":Ce,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.architecture.dragon":Ee,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.architecture.en.dragon":Te,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.flow.dragon":Be,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.flow.en.dragon":qe,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.git.dragon":We,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.git.en.dragon":Pe,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.sequence.dragon":He,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.sequence.en.dragon":Ue,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.state.dragon":Me,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.state.en.dragon":Oe,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.time.dragon":Le,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.time.en.dragon":Ie,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.tree.dragon":Ne,"../../../../packages/dragon/src/blocks/edge-label/gallery/edge-label.tree.en.dragon":Ge,"../../../../packages/dragon/src/blocks/edge/gallery/edge.architecture.dragon":Fe,"../../../../packages/dragon/src/blocks/edge/gallery/edge.architecture.en.dragon":je,"../../../../packages/dragon/src/blocks/edge/gallery/edge.cards.dragon":Ve,"../../../../packages/dragon/src/blocks/edge/gallery/edge.cards.en.dragon":Je,"../../../../packages/dragon/src/blocks/edge/gallery/edge.cycle.dragon":ze,"../../../../packages/dragon/src/blocks/edge/gallery/edge.cycle.en.dragon":$e,"../../../../packages/dragon/src/blocks/edge/gallery/edge.er.dragon":Ye,"../../../../packages/dragon/src/blocks/edge/gallery/edge.er.en.dragon":Ke,"../../../../packages/dragon/src/blocks/edge/gallery/edge.flow.dragon":Qe,"../../../../packages/dragon/src/blocks/edge/gallery/edge.flow.en.dragon":Ze,"../../../../packages/dragon/src/blocks/edge/gallery/edge.git.dragon":Xe,"../../../../packages/dragon/src/blocks/edge/gallery/edge.git.en.dragon":na,"../../../../packages/dragon/src/blocks/edge/gallery/edge.match.dragon":ea,"../../../../packages/dragon/src/blocks/edge/gallery/edge.match.en.dragon":aa,"../../../../packages/dragon/src/blocks/edge/gallery/edge.net.dragon":oa,"../../../../packages/dragon/src/blocks/edge/gallery/edge.net.en.dragon":sa,"../../../../packages/dragon/src/blocks/edge/gallery/edge.sankey.dragon":ta,"../../../../packages/dragon/src/blocks/edge/gallery/edge.sankey.en.dragon":ra,"../../../../packages/dragon/src/blocks/edge/gallery/edge.sequence.dragon":ca,"../../../../packages/dragon/src/blocks/edge/gallery/edge.sequence.en.dragon":la,"../../../../packages/dragon/src/blocks/edge/gallery/edge.state.dragon":ia,"../../../../packages/dragon/src/blocks/edge/gallery/edge.state.en.dragon":pa,"../../../../packages/dragon/src/blocks/edge/gallery/edge.steps.dragon":ga,"../../../../packages/dragon/src/blocks/edge/gallery/edge.steps.en.dragon":da,"../../../../packages/dragon/src/blocks/edge/gallery/edge.time.dragon":ba,"../../../../packages/dragon/src/blocks/edge/gallery/edge.time.en.dragon":ha,"../../../../packages/dragon/src/blocks/edge/gallery/edge.tree.dragon":_a,"../../../../packages/dragon/src/blocks/edge/gallery/edge.tree.en.dragon":ua,"../../../../packages/dragon/src/blocks/emit/gallery/emit.pipe.dragon":ma,"../../../../packages/dragon/src/blocks/emit/gallery/emit.pipe.en.dragon":ya,"../../../../packages/dragon/src/blocks/fold/gallery/fold.pipe.dragon":ka,"../../../../packages/dragon/src/blocks/fold/gallery/fold.pipe.en.dragon":xa,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.compare.dragon":va,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.compare.en.dragon":fa,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.flow.dragon":wa,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.flow.en.dragon":Aa,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.heat.dragon":Sa,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.heat.en.dragon":Ra,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.lineup.dragon":Da,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.lineup.en.dragon":Ca,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.scale.dragon":Ea,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.scale.en.dragon":Ta,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.table.dragon":Ba,"../../../../packages/dragon/src/blocks/gauge/gallery/gauge.table.en.dragon":qa,"../../../../packages/dragon/src/blocks/gist/gallery/gist.pipe.dragon":Wa,"../../../../packages/dragon/src/blocks/gist/gallery/gist.pipe.en.dragon":Pa,"../../../../packages/dragon/src/blocks/group/gallery/group.architecture.dragon":Ha,"../../../../packages/dragon/src/blocks/group/gallery/group.architecture.en.dragon":Ua,"../../../../packages/dragon/src/blocks/group/gallery/group.match.dragon":Ma,"../../../../packages/dragon/src/blocks/group/gallery/group.match.en.dragon":Oa,"../../../../packages/dragon/src/blocks/group/gallery/group.net.dragon":La,"../../../../packages/dragon/src/blocks/group/gallery/group.net.en.dragon":Ia,"../../../../packages/dragon/src/blocks/group/gallery/group.sequence.dragon":Na,"../../../../packages/dragon/src/blocks/group/gallery/group.sequence.en.dragon":Ga,"../../../../packages/dragon/src/blocks/hold/gallery/hold.pipe.dragon":Fa,"../../../../packages/dragon/src/blocks/hold/gallery/hold.pipe.en.dragon":ja,"../../../../packages/dragon/src/blocks/icon/gallery/icon.architecture.dragon":Va,"../../../../packages/dragon/src/blocks/icon/gallery/icon.architecture.en.dragon":Ja,"../../../../packages/dragon/src/blocks/icon/gallery/icon.cycle.dragon":za,"../../../../packages/dragon/src/blocks/icon/gallery/icon.cycle.en.dragon":$a,"../../../../packages/dragon/src/blocks/icon/gallery/icon.flow.dragon":Ya,"../../../../packages/dragon/src/blocks/icon/gallery/icon.flow.en.dragon":Ka,"../../../../packages/dragon/src/blocks/icon/gallery/icon.git.dragon":Qa,"../../../../packages/dragon/src/blocks/icon/gallery/icon.git.en.dragon":Za,"../../../../packages/dragon/src/blocks/icon/gallery/icon.pipe.dragon":Xa,"../../../../packages/dragon/src/blocks/icon/gallery/icon.pipe.en.dragon":no,"../../../../packages/dragon/src/blocks/icon/gallery/icon.sankey.dragon":eo,"../../../../packages/dragon/src/blocks/icon/gallery/icon.sankey.en.dragon":ao,"../../../../packages/dragon/src/blocks/icon/gallery/icon.sequence.dragon":oo,"../../../../packages/dragon/src/blocks/icon/gallery/icon.sequence.en.dragon":so,"../../../../packages/dragon/src/blocks/icon/gallery/icon.state.dragon":to,"../../../../packages/dragon/src/blocks/icon/gallery/icon.state.en.dragon":ro,"../../../../packages/dragon/src/blocks/icon/gallery/icon.time.dragon":co,"../../../../packages/dragon/src/blocks/icon/gallery/icon.time.en.dragon":lo,"../../../../packages/dragon/src/blocks/icon/gallery/icon.tree.dragon":io,"../../../../packages/dragon/src/blocks/icon/gallery/icon.tree.en.dragon":po,"../../../../packages/dragon/src/blocks/idea/gallery/idea.mind.dragon":go,"../../../../packages/dragon/src/blocks/idea/gallery/idea.mind.en.dragon":bo,"../../../../packages/dragon/src/blocks/item/gallery/item.lineup.dragon":ho,"../../../../packages/dragon/src/blocks/item/gallery/item.lineup.en.dragon":_o,"../../../../packages/dragon/src/blocks/leaf/gallery/leaf.tree.dragon":uo,"../../../../packages/dragon/src/blocks/leaf/gallery/leaf.tree.en.dragon":mo,"../../../../packages/dragon/src/blocks/legend/gallery/legend.lineup.dragon":yo,"../../../../packages/dragon/src/blocks/legend/gallery/legend.lineup.en.dragon":ko,"../../../../packages/dragon/src/blocks/lifeline/gallery/lifeline.sequence.dragon":xo,"../../../../packages/dragon/src/blocks/lifeline/gallery/lifeline.sequence.en.dragon":vo,"../../../../packages/dragon/src/blocks/limit/gallery/limit.lineup.dragon":fo,"../../../../packages/dragon/src/blocks/limit/gallery/limit.lineup.en.dragon":wo,"../../../../packages/dragon/src/blocks/line/gallery/line.lineup.dragon":Ao,"../../../../packages/dragon/src/blocks/line/gallery/line.lineup.en.dragon":So,"../../../../packages/dragon/src/blocks/link/gallery/link.architecture.dragon":Ro,"../../../../packages/dragon/src/blocks/link/gallery/link.architecture.en.dragon":Do,"../../../../packages/dragon/src/blocks/link/gallery/link.cycle.dragon":Co,"../../../../packages/dragon/src/blocks/link/gallery/link.cycle.en.dragon":Eo,"../../../../packages/dragon/src/blocks/link/gallery/link.flow.dragon":To,"../../../../packages/dragon/src/blocks/link/gallery/link.flow.en.dragon":Bo,"../../../../packages/dragon/src/blocks/link/gallery/link.git.dragon":qo,"../../../../packages/dragon/src/blocks/link/gallery/link.git.en.dragon":Wo,"../../../../packages/dragon/src/blocks/link/gallery/link.sequence.dragon":Po,"../../../../packages/dragon/src/blocks/link/gallery/link.sequence.en.dragon":Ho,"../../../../packages/dragon/src/blocks/link/gallery/link.state.dragon":Uo,"../../../../packages/dragon/src/blocks/link/gallery/link.state.en.dragon":Mo,"../../../../packages/dragon/src/blocks/link/gallery/link.time.dragon":Oo,"../../../../packages/dragon/src/blocks/link/gallery/link.time.en.dragon":Lo,"../../../../packages/dragon/src/blocks/link/gallery/link.tree.dragon":Io,"../../../../packages/dragon/src/blocks/link/gallery/link.tree.en.dragon":No,"../../../../packages/dragon/src/blocks/log/gallery/log.try.dragon":Go,"../../../../packages/dragon/src/blocks/log/gallery/log.try.en.dragon":Fo,"../../../../packages/dragon/src/blocks/matrix-item/gallery/matrix-item.matrix.dragon":jo,"../../../../packages/dragon/src/blocks/matrix-item/gallery/matrix-item.matrix.en.dragon":Vo,"../../../../packages/dragon/src/blocks/merge/gallery/merge.git.dragon":Jo,"../../../../packages/dragon/src/blocks/merge/gallery/merge.git.en.dragon":zo,"../../../../packages/dragon/src/blocks/node/gallery/node.tree.dragon":$o,"../../../../packages/dragon/src/blocks/node/gallery/node.tree.en.dragon":Yo,"../../../../packages/dragon/src/blocks/note/gallery/note.architecture.dragon":Ko,"../../../../packages/dragon/src/blocks/note/gallery/note.architecture.en.dragon":Qo,"../../../../packages/dragon/src/blocks/note/gallery/note.cycle.dragon":Zo,"../../../../packages/dragon/src/blocks/note/gallery/note.cycle.en.dragon":Xo,"../../../../packages/dragon/src/blocks/note/gallery/note.flow.dragon":ns,"../../../../packages/dragon/src/blocks/note/gallery/note.flow.en.dragon":es,"../../../../packages/dragon/src/blocks/note/gallery/note.git.dragon":as,"../../../../packages/dragon/src/blocks/note/gallery/note.git.en.dragon":os,"../../../../packages/dragon/src/blocks/note/gallery/note.lineup.dragon":ss,"../../../../packages/dragon/src/blocks/note/gallery/note.lineup.en.dragon":ts,"../../../../packages/dragon/src/blocks/note/gallery/note.sequence.dragon":rs,"../../../../packages/dragon/src/blocks/note/gallery/note.sequence.en.dragon":cs,"../../../../packages/dragon/src/blocks/note/gallery/note.state.dragon":ls,"../../../../packages/dragon/src/blocks/note/gallery/note.state.en.dragon":is,"../../../../packages/dragon/src/blocks/note/gallery/note.time.dragon":ps,"../../../../packages/dragon/src/blocks/note/gallery/note.time.en.dragon":gs,"../../../../packages/dragon/src/blocks/note/gallery/note.tree.dragon":ds,"../../../../packages/dragon/src/blocks/note/gallery/note.tree.en.dragon":bs,"../../../../packages/dragon/src/blocks/numeric-tile/gallery/numeric-tile.stat.dragon":hs,"../../../../packages/dragon/src/blocks/numeric-tile/gallery/numeric-tile.stat.en.dragon":_s,"../../../../packages/dragon/src/blocks/numeric-tile/gallery/numeric-tile.sum.dragon":us,"../../../../packages/dragon/src/blocks/numeric-tile/gallery/numeric-tile.sum.en.dragon":ms,"../../../../packages/dragon/src/blocks/op/gallery/op.sequence.dragon":ys,"../../../../packages/dragon/src/blocks/op/gallery/op.sequence.en.dragon":ks,"../../../../packages/dragon/src/blocks/order/gallery/order.lineup.dragon":xs,"../../../../packages/dragon/src/blocks/order/gallery/order.lineup.en.dragon":vs,"../../../../packages/dragon/src/blocks/pick/gallery/pick.lineup.dragon":fs,"../../../../packages/dragon/src/blocks/pick/gallery/pick.lineup.en.dragon":ws,"../../../../packages/dragon/src/blocks/point/gallery/point.plan.dragon":As,"../../../../packages/dragon/src/blocks/point/gallery/point.plan.en.dragon":Ss,"../../../../packages/dragon/src/blocks/point/gallery/point.time.dragon":Rs,"../../../../packages/dragon/src/blocks/point/gallery/point.time.en.dragon":Ds,"../../../../packages/dragon/src/blocks/pop/gallery/pop.architecture.dragon":Cs,"../../../../packages/dragon/src/blocks/pop/gallery/pop.architecture.en.dragon":Es,"../../../../packages/dragon/src/blocks/pop/gallery/pop.flow.dragon":Ts,"../../../../packages/dragon/src/blocks/pop/gallery/pop.flow.en.dragon":Bs,"../../../../packages/dragon/src/blocks/pop/gallery/pop.git.dragon":qs,"../../../../packages/dragon/src/blocks/pop/gallery/pop.git.en.dragon":Ws,"../../../../packages/dragon/src/blocks/pop/gallery/pop.sequence.dragon":Ps,"../../../../packages/dragon/src/blocks/pop/gallery/pop.sequence.en.dragon":Hs,"../../../../packages/dragon/src/blocks/pop/gallery/pop.state.dragon":Us,"../../../../packages/dragon/src/blocks/pop/gallery/pop.state.en.dragon":Ms,"../../../../packages/dragon/src/blocks/pop/gallery/pop.time.dragon":Os,"../../../../packages/dragon/src/blocks/pop/gallery/pop.time.en.dragon":Ls,"../../../../packages/dragon/src/blocks/pop/gallery/pop.tree.dragon":Is,"../../../../packages/dragon/src/blocks/pop/gallery/pop.tree.en.dragon":Ns,"../../../../packages/dragon/src/blocks/press/gallery/press.try.dragon":Gs,"../../../../packages/dragon/src/blocks/press/gallery/press.try.en.dragon":Fs,"../../../../packages/dragon/src/blocks/queue/gallery/queue.try.dragon":js,"../../../../packages/dragon/src/blocks/queue/gallery/queue.try.en.dragon":Vs,"../../../../packages/dragon/src/blocks/return/gallery/return.pipe.dragon":Js,"../../../../packages/dragon/src/blocks/return/gallery/return.pipe.en.dragon":zs,"../../../../packages/dragon/src/blocks/revert/gallery/revert.pipe.dragon":$s,"../../../../packages/dragon/src/blocks/revert/gallery/revert.pipe.en.dragon":Ys,"../../../../packages/dragon/src/blocks/ring/gallery/ring.cycle.dragon":Ks,"../../../../packages/dragon/src/blocks/ring/gallery/ring.cycle.en.dragon":Qs,"../../../../packages/dragon/src/blocks/role/gallery/role.lineup.dragon":Zs,"../../../../packages/dragon/src/blocks/role/gallery/role.lineup.en.dragon":Xs,"../../../../packages/dragon/src/blocks/route/gallery/route.try.dragon":nt,"../../../../packages/dragon/src/blocks/route/gallery/route.try.en.dragon":et,"../../../../packages/dragon/src/blocks/row/gallery/row.time.dragon":at,"../../../../packages/dragon/src/blocks/row/gallery/row.time.en.dragon":ot,"../../../../packages/dragon/src/blocks/scale/gallery/scale.plan.dragon":st,"../../../../packages/dragon/src/blocks/scale/gallery/scale.plan.en.dragon":tt,"../../../../packages/dragon/src/blocks/scale/gallery/scale.time.dragon":rt,"../../../../packages/dragon/src/blocks/scale/gallery/scale.time.en.dragon":ct,"../../../../packages/dragon/src/blocks/scene/gallery/scene.compare.dragon":lt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.compare.en.dragon":it,"../../../../packages/dragon/src/blocks/scene/gallery/scene.flow.dragon":pt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.flow.en.dragon":gt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.heat.dragon":dt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.heat.en.dragon":bt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.layers.dragon":ht,"../../../../packages/dragon/src/blocks/scene/gallery/scene.layers.en.dragon":_t,"../../../../packages/dragon/src/blocks/scene/gallery/scene.lineup.dragon":ut,"../../../../packages/dragon/src/blocks/scene/gallery/scene.lineup.en.dragon":mt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.match.dragon":yt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.match.en.dragon":kt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.nest.dragon":xt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.nest.en.dragon":vt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.net.dragon":ft,"../../../../packages/dragon/src/blocks/scene/gallery/scene.net.en.dragon":wt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.parts.dragon":At,"../../../../packages/dragon/src/blocks/scene/gallery/scene.parts.en.dragon":St,"../../../../packages/dragon/src/blocks/scene/gallery/scene.plan.dragon":Rt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.plan.en.dragon":Dt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.scale.dragon":Ct,"../../../../packages/dragon/src/blocks/scene/gallery/scene.scale.en.dragon":Et,"../../../../packages/dragon/src/blocks/scene/gallery/scene.stat.dragon":Tt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.stat.en.dragon":Bt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.steps.dragon":qt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.steps.en.dragon":Wt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.sum.dragon":Pt,"../../../../packages/dragon/src/blocks/scene/gallery/scene.sum.en.dragon":Ht,"../../../../packages/dragon/src/blocks/scene/gallery/scene.table.dragon":Ut,"../../../../packages/dragon/src/blocks/scene/gallery/scene.table.en.dragon":Mt,"../../../../packages/dragon/src/blocks/seal/gallery/seal.lineup.dragon":Ot,"../../../../packages/dragon/src/blocks/seal/gallery/seal.lineup.en.dragon":Lt,"../../../../packages/dragon/src/blocks/side-path/gallery/side-path.state.dragon":It,"../../../../packages/dragon/src/blocks/side-path/gallery/side-path.state.en.dragon":Nt,"../../../../packages/dragon/src/blocks/side/gallery/side.try.dragon":Gt,"../../../../packages/dragon/src/blocks/side/gallery/side.try.en.dragon":Ft,"../../../../packages/dragon/src/blocks/source/gallery/source.architecture.dragon":jt,"../../../../packages/dragon/src/blocks/source/gallery/source.architecture.en.dragon":Vt,"../../../../packages/dragon/src/blocks/source/gallery/source.cards.dragon":Jt,"../../../../packages/dragon/src/blocks/source/gallery/source.cards.en.dragon":zt,"../../../../packages/dragon/src/blocks/source/gallery/source.chart.dragon":$t,"../../../../packages/dragon/src/blocks/source/gallery/source.chart.en.dragon":Yt,"../../../../packages/dragon/src/blocks/source/gallery/source.compare.dragon":Kt,"../../../../packages/dragon/src/blocks/source/gallery/source.compare.en.dragon":Qt,"../../../../packages/dragon/src/blocks/source/gallery/source.cycle.dragon":Zt,"../../../../packages/dragon/src/blocks/source/gallery/source.cycle.en.dragon":Xt,"../../../../packages/dragon/src/blocks/source/gallery/source.er.dragon":nr,"../../../../packages/dragon/src/blocks/source/gallery/source.er.en.dragon":er,"../../../../packages/dragon/src/blocks/source/gallery/source.flow.dragon":ar,"../../../../packages/dragon/src/blocks/source/gallery/source.flow.en.dragon":or,"../../../../packages/dragon/src/blocks/source/gallery/source.git.dragon":sr,"../../../../packages/dragon/src/blocks/source/gallery/source.git.en.dragon":tr,"../../../../packages/dragon/src/blocks/source/gallery/source.heat.dragon":rr,"../../../../packages/dragon/src/blocks/source/gallery/source.heat.en.dragon":cr,"../../../../packages/dragon/src/blocks/source/gallery/source.layers.dragon":lr,"../../../../packages/dragon/src/blocks/source/gallery/source.layers.en.dragon":ir,"../../../../packages/dragon/src/blocks/source/gallery/source.lineup.dragon":pr,"../../../../packages/dragon/src/blocks/source/gallery/source.lineup.en.dragon":gr,"../../../../packages/dragon/src/blocks/source/gallery/source.match.dragon":dr,"../../../../packages/dragon/src/blocks/source/gallery/source.match.en.dragon":br,"../../../../packages/dragon/src/blocks/source/gallery/source.matrix.dragon":hr,"../../../../packages/dragon/src/blocks/source/gallery/source.matrix.en.dragon":_r,"../../../../packages/dragon/src/blocks/source/gallery/source.mind.dragon":ur,"../../../../packages/dragon/src/blocks/source/gallery/source.mind.en.dragon":mr,"../../../../packages/dragon/src/blocks/source/gallery/source.nest.dragon":yr,"../../../../packages/dragon/src/blocks/source/gallery/source.nest.en.dragon":kr,"../../../../packages/dragon/src/blocks/source/gallery/source.net.dragon":xr,"../../../../packages/dragon/src/blocks/source/gallery/source.net.en.dragon":vr,"../../../../packages/dragon/src/blocks/source/gallery/source.parts.dragon":fr,"../../../../packages/dragon/src/blocks/source/gallery/source.parts.en.dragon":wr,"../../../../packages/dragon/src/blocks/source/gallery/source.pipe.dragon":Ar,"../../../../packages/dragon/src/blocks/source/gallery/source.pipe.en.dragon":Sr,"../../../../packages/dragon/src/blocks/source/gallery/source.plan.dragon":Rr,"../../../../packages/dragon/src/blocks/source/gallery/source.plan.en.dragon":Dr,"../../../../packages/dragon/src/blocks/source/gallery/source.sankey.dragon":Cr,"../../../../packages/dragon/src/blocks/source/gallery/source.sankey.en.dragon":Er,"../../../../packages/dragon/src/blocks/source/gallery/source.scale.dragon":Tr,"../../../../packages/dragon/src/blocks/source/gallery/source.scale.en.dragon":Br,"../../../../packages/dragon/src/blocks/source/gallery/source.sequence.dragon":qr,"../../../../packages/dragon/src/blocks/source/gallery/source.sequence.en.dragon":Wr,"../../../../packages/dragon/src/blocks/source/gallery/source.stat.dragon":Pr,"../../../../packages/dragon/src/blocks/source/gallery/source.stat.en.dragon":Hr,"../../../../packages/dragon/src/blocks/source/gallery/source.state.dragon":Ur,"../../../../packages/dragon/src/blocks/source/gallery/source.state.en.dragon":Mr,"../../../../packages/dragon/src/blocks/source/gallery/source.steps.dragon":Or,"../../../../packages/dragon/src/blocks/source/gallery/source.steps.en.dragon":Lr,"../../../../packages/dragon/src/blocks/source/gallery/source.sum.dragon":Ir,"../../../../packages/dragon/src/blocks/source/gallery/source.sum.en.dragon":Nr,"../../../../packages/dragon/src/blocks/source/gallery/source.table.dragon":Gr,"../../../../packages/dragon/src/blocks/source/gallery/source.table.en.dragon":Fr,"../../../../packages/dragon/src/blocks/source/gallery/source.time.dragon":jr,"../../../../packages/dragon/src/blocks/source/gallery/source.time.en.dragon":Vr,"../../../../packages/dragon/src/blocks/source/gallery/source.tree.dragon":Jr,"../../../../packages/dragon/src/blocks/source/gallery/source.tree.en.dragon":zr,"../../../../packages/dragon/src/blocks/source/gallery/source.venn.dragon":$r,"../../../../packages/dragon/src/blocks/source/gallery/source.venn.en.dragon":Yr,"../../../../packages/dragon/src/blocks/stamp/gallery/stamp.lineup.dragon":Kr,"../../../../packages/dragon/src/blocks/stamp/gallery/stamp.lineup.en.dragon":Qr,"../../../../packages/dragon/src/blocks/start-finish/gallery/start-finish.state.dragon":Zr,"../../../../packages/dragon/src/blocks/start-finish/gallery/start-finish.state.en.dragon":Xr,"../../../../packages/dragon/src/blocks/step/gallery/step.architecture.dragon":nc,"../../../../packages/dragon/src/blocks/step/gallery/step.architecture.en.dragon":ec,"../../../../packages/dragon/src/blocks/step/gallery/step.cards.dragon":ac,"../../../../packages/dragon/src/blocks/step/gallery/step.cards.en.dragon":oc,"../../../../packages/dragon/src/blocks/step/gallery/step.chart.dragon":sc,"../../../../packages/dragon/src/blocks/step/gallery/step.chart.en.dragon":tc,"../../../../packages/dragon/src/blocks/step/gallery/step.compare.dragon":rc,"../../../../packages/dragon/src/blocks/step/gallery/step.compare.en.dragon":cc,"../../../../packages/dragon/src/blocks/step/gallery/step.cycle.dragon":lc,"../../../../packages/dragon/src/blocks/step/gallery/step.cycle.en.dragon":ic,"../../../../packages/dragon/src/blocks/step/gallery/step.er.dragon":pc,"../../../../packages/dragon/src/blocks/step/gallery/step.er.en.dragon":gc,"../../../../packages/dragon/src/blocks/step/gallery/step.flow.dragon":dc,"../../../../packages/dragon/src/blocks/step/gallery/step.flow.en.dragon":bc,"../../../../packages/dragon/src/blocks/step/gallery/step.git.dragon":hc,"../../../../packages/dragon/src/blocks/step/gallery/step.git.en.dragon":_c,"../../../../packages/dragon/src/blocks/step/gallery/step.heat.dragon":uc,"../../../../packages/dragon/src/blocks/step/gallery/step.heat.en.dragon":mc,"../../../../packages/dragon/src/blocks/step/gallery/step.layers.dragon":yc,"../../../../packages/dragon/src/blocks/step/gallery/step.layers.en.dragon":kc,"../../../../packages/dragon/src/blocks/step/gallery/step.lineup.dragon":xc,"../../../../packages/dragon/src/blocks/step/gallery/step.lineup.en.dragon":vc,"../../../../packages/dragon/src/blocks/step/gallery/step.match.dragon":fc,"../../../../packages/dragon/src/blocks/step/gallery/step.match.en.dragon":wc,"../../../../packages/dragon/src/blocks/step/gallery/step.matrix.dragon":Ac,"../../../../packages/dragon/src/blocks/step/gallery/step.matrix.en.dragon":Sc,"../../../../packages/dragon/src/blocks/step/gallery/step.mind.dragon":Rc,"../../../../packages/dragon/src/blocks/step/gallery/step.mind.en.dragon":Dc,"../../../../packages/dragon/src/blocks/step/gallery/step.nest.dragon":Cc,"../../../../packages/dragon/src/blocks/step/gallery/step.nest.en.dragon":Ec,"../../../../packages/dragon/src/blocks/step/gallery/step.net.dragon":Tc,"../../../../packages/dragon/src/blocks/step/gallery/step.net.en.dragon":Bc,"../../../../packages/dragon/src/blocks/step/gallery/step.parts.dragon":qc,"../../../../packages/dragon/src/blocks/step/gallery/step.parts.en.dragon":Wc,"../../../../packages/dragon/src/blocks/step/gallery/step.pipe.dragon":Pc,"../../../../packages/dragon/src/blocks/step/gallery/step.pipe.en.dragon":Hc,"../../../../packages/dragon/src/blocks/step/gallery/step.plan.dragon":Uc,"../../../../packages/dragon/src/blocks/step/gallery/step.plan.en.dragon":Mc,"../../../../packages/dragon/src/blocks/step/gallery/step.sankey.dragon":Oc,"../../../../packages/dragon/src/blocks/step/gallery/step.sankey.en.dragon":Lc,"../../../../packages/dragon/src/blocks/step/gallery/step.scale.dragon":Ic,"../../../../packages/dragon/src/blocks/step/gallery/step.scale.en.dragon":Nc,"../../../../packages/dragon/src/blocks/step/gallery/step.sequence.dragon":Gc,"../../../../packages/dragon/src/blocks/step/gallery/step.sequence.en.dragon":Fc,"../../../../packages/dragon/src/blocks/step/gallery/step.stat.dragon":jc,"../../../../packages/dragon/src/blocks/step/gallery/step.stat.en.dragon":Vc,"../../../../packages/dragon/src/blocks/step/gallery/step.state.dragon":Jc,"../../../../packages/dragon/src/blocks/step/gallery/step.state.en.dragon":zc,"../../../../packages/dragon/src/blocks/step/gallery/step.steps.dragon":$c,"../../../../packages/dragon/src/blocks/step/gallery/step.steps.en.dragon":Yc,"../../../../packages/dragon/src/blocks/step/gallery/step.sum.dragon":Kc,"../../../../packages/dragon/src/blocks/step/gallery/step.sum.en.dragon":Qc,"../../../../packages/dragon/src/blocks/step/gallery/step.table.dragon":Zc,"../../../../packages/dragon/src/blocks/step/gallery/step.table.en.dragon":Xc,"../../../../packages/dragon/src/blocks/step/gallery/step.time.dragon":nl,"../../../../packages/dragon/src/blocks/step/gallery/step.time.en.dragon":el,"../../../../packages/dragon/src/blocks/step/gallery/step.tree.dragon":al,"../../../../packages/dragon/src/blocks/step/gallery/step.tree.en.dragon":ol,"../../../../packages/dragon/src/blocks/step/gallery/step.venn.dragon":sl,"../../../../packages/dragon/src/blocks/step/gallery/step.venn.en.dragon":tl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.architecture.dragon":rl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.architecture.en.dragon":cl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.compare.dragon":ll,"../../../../packages/dragon/src/blocks/strip/gallery/strip.compare.en.dragon":il,"../../../../packages/dragon/src/blocks/strip/gallery/strip.cycle.dragon":pl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.cycle.en.dragon":gl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.flow.dragon":dl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.flow.en.dragon":bl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.git.dragon":hl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.git.en.dragon":_l,"../../../../packages/dragon/src/blocks/strip/gallery/strip.heat.dragon":ul,"../../../../packages/dragon/src/blocks/strip/gallery/strip.heat.en.dragon":ml,"../../../../packages/dragon/src/blocks/strip/gallery/strip.layers.dragon":yl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.layers.en.dragon":kl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.lineup.dragon":xl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.lineup.en.dragon":vl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.match.dragon":fl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.match.en.dragon":wl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.nest.dragon":Al,"../../../../packages/dragon/src/blocks/strip/gallery/strip.nest.en.dragon":Sl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.net.dragon":Rl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.net.en.dragon":Dl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.parts.dragon":Cl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.parts.en.dragon":El,"../../../../packages/dragon/src/blocks/strip/gallery/strip.plan.dragon":Tl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.plan.en.dragon":Bl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.scale.dragon":ql,"../../../../packages/dragon/src/blocks/strip/gallery/strip.scale.en.dragon":Wl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.sequence.dragon":Pl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.sequence.en.dragon":Hl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.stat.dragon":Ul,"../../../../packages/dragon/src/blocks/strip/gallery/strip.stat.en.dragon":Ml,"../../../../packages/dragon/src/blocks/strip/gallery/strip.state.dragon":Ol,"../../../../packages/dragon/src/blocks/strip/gallery/strip.state.en.dragon":Ll,"../../../../packages/dragon/src/blocks/strip/gallery/strip.steps.dragon":Il,"../../../../packages/dragon/src/blocks/strip/gallery/strip.steps.en.dragon":Nl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.sum.dragon":Gl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.sum.en.dragon":Fl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.table.dragon":jl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.table.en.dragon":Vl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.time.dragon":Jl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.time.en.dragon":zl,"../../../../packages/dragon/src/blocks/strip/gallery/strip.tree.dragon":$l,"../../../../packages/dragon/src/blocks/strip/gallery/strip.tree.en.dragon":Yl,"../../../../packages/dragon/src/blocks/table/gallery/table.er.dragon":Kl,"../../../../packages/dragon/src/blocks/table/gallery/table.er.en.dragon":Ql,"../../../../packages/dragon/src/blocks/task/gallery/task.plan.dragon":Zl,"../../../../packages/dragon/src/blocks/task/gallery/task.plan.en.dragon":Xl,"../../../../packages/dragon/src/blocks/task/gallery/task.time.dragon":ni,"../../../../packages/dragon/src/blocks/task/gallery/task.time.en.dragon":ei,"../../../../packages/dragon/src/blocks/value-scale/gallery/value-scale.scale.dragon":ai,"../../../../packages/dragon/src/blocks/value-scale/gallery/value-scale.scale.en.dragon":oi,"../../../../packages/dragon/src/blocks/value/gallery/value.pipe.dragon":si,"../../../../packages/dragon/src/blocks/value/gallery/value.pipe.en.dragon":ti,"../../../../packages/dragon/src/blocks/write/gallery/write.pipe.dragon":ri,"../../../../packages/dragon/src/blocks/write/gallery/write.pipe.en.dragon":ci,"../../../../packages/dragon/src/blocks/zoom/gallery/zoom.time.dragon":li,"../../../../packages/dragon/src/blocks/zoom/gallery/zoom.time.en.dragon":ii}),Wi=Object.assign({"../../../../packages/dragon/src/blocks/box/gallery/settings/paint.dragon":pi,"../../../../packages/dragon/src/blocks/box/gallery/settings/paint.en.dragon":gi,"../../../../packages/dragon/src/blocks/carry/gallery/settings/default.dragon":di,"../../../../packages/dragon/src/blocks/carry/gallery/settings/default.en.dragon":bi,"../../../../packages/dragon/src/blocks/chart-shape/gallery/settings/dots.dragon":hi,"../../../../packages/dragon/src/blocks/chart-shape/gallery/settings/dots.en.dragon":_i,"../../../../packages/dragon/src/blocks/chart-shape/gallery/settings/funnel.dragon":ui,"../../../../packages/dragon/src/blocks/chart-shape/gallery/settings/funnel.en.dragon":mi,"../../../../packages/dragon/src/blocks/chart-shape/gallery/settings/line.dragon":yi,"../../../../packages/dragon/src/blocks/chart-shape/gallery/settings/line.en.dragon":ki,"../../../../packages/dragon/src/blocks/chart-shape/gallery/settings/waterfall.dragon":xi,"../../../../packages/dragon/src/blocks/chart-shape/gallery/settings/waterfall.en.dragon":vi,"../../../../packages/dragon/src/blocks/commit/gallery/settings/tag.dragon":fi,"../../../../packages/dragon/src/blocks/commit/gallery/settings/tag.en.dragon":wi,"../../../../packages/dragon/src/blocks/idea/gallery/settings/icon.dragon":Ai,"../../../../packages/dragon/src/blocks/idea/gallery/settings/icon.en.dragon":Si,"../../../../packages/dragon/src/blocks/leaf/gallery/settings/look.dragon":Ri,"../../../../packages/dragon/src/blocks/leaf/gallery/settings/look.en.dragon":Di,"../../../../packages/dragon/src/blocks/node/gallery/settings/look.dragon":Ci,"../../../../packages/dragon/src/blocks/node/gallery/settings/look.en.dragon":Ei,"../../../../packages/dragon/src/blocks/table/gallery/settings/icon.dragon":Ti,"../../../../packages/dragon/src/blocks/table/gallery/settings/icon.en.dragon":Bi}),Pi=Object.fromEntries([...Object.entries(qi).map(([n,e])=>[`./parts/${n.slice(n.lastIndexOf("/")+1)}`,e]),...Object.entries(Wi).map(([n,e])=>{const[a,o]=[n.split("/").at(-4),n.split("/").at(-1)];return[`./settings/${a}/${o}`,e]})]);export{Pi as SNIPPETS};
