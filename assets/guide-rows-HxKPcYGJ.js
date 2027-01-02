import{al as g,am as l,an as h,a3 as f,e as w,ao as y,ap as x,aq as k,ar as _}from"./index-CHubTc3U.js";const p=["boxes","edges","regions","layout","about","steps","strip","carry"],v=["json","html","place","embed","export","line","extend","migrate"],T=["start","short","rules"],He=[{id:"start",sections:T},{id:"write",sections:p},...g.map(e=>({id:e,sections:l[e].map(h)})),{id:"tools",sections:v}],A=new Map(Object.values(l).flatMap(e=>e.map(n=>[h(n),n]))),S=e=>A.get(e),O=["`icon`で箱にアイコンが付きます。`main`を付けた箱は主役になり、面が緑になります。","`icon` draws a picture in the box. `main` marks the lead and fills it green."],d={start:{lead:["4種類の行を書くだけで、図が1枚できます。","Four kinds of lines are enough to make one diagram."],lines:[["sequence","最初の行に、図の種類とタイトルを書きます。","The first line gives the kind of diagram and its title."],["box","図に登場するものを1行に1つ書きます。`as`の後ろが、図に表示される名前です。","Write one thing per line. The name after `as` appears in the diagram."],["step","ここから1つのステップが始まります。動画に書き出すと、1ステップずつ進みます。","A step starts here. Each step is one scene in an exported video."],["say","そのステップで何が起きるかを文で書きます。","Say in a sentence what happens in this step."],["~->","左から右へ矢印を引きます。`:`の後ろが矢印の名前です。","Draws an arrow from left to right. The text after `:` names it."]]},short:{lead:["箱もステップも書かずに、矢印だけで描けます。","Arrows alone are enough. You can leave out boxes and steps."],lines:[["sequence","タイトルは省略できます。","The title is optional."],["~->","名前が出た順に箱ができ、矢印1本が1つのステップになります。","Boxes appear in the order their names come up, and each arrow is one step."]]},rules:{lead:["どの行も、4つのルールだけで読めます。","Four rules are enough to read any line."],lines:[]},boxes:{lead:["箱は、図に登場するものです。名前、説明、アイコン、色を1行で書きます。","A box is a thing in the diagram. One line gives its name, note, picture, and color."],lines:[["~ as ","`as`の後ろに、図に表示する名前を書きます。省略すると、IDがそのまま名前になります。","The name after `as` appears in the diagram. Without it, the id is the name."]],more:[["[note: 注文する人]|[note: places orders]","名前の下に小さく表示される説明です。","A small caption under the name."],["[icon: user]","箱の中のアイコンです。`tabler:truck`のように、名前で選ぶアイコンも使えます。","The picture in the box. Named icons such as `tabler:truck` work too."],["[color: green]","箱の面の色です。`green` `blue` `amber` `rose` `slate` `violet`から選びます。","The fill color. Pick `green`, `blue`, `amber`, `rose`, `slate`, or `violet`."],["[main]","主役の箱です。面が緑になります。","Marks the lead box and fills it green."]]},edges:{lead:["箱と箱を`->`で結びます。向き、名前、線の形を同じ行に書きます。","Join two boxes with `->`. The same line sets the direction, the name, and the style."],lines:[["~->","左の箱から右の箱へ矢印を引きます。","Draws an arrow from the left box to the right one."],["act","箱の中で行う処理を書きます。","Work done inside a box."]],more:[["[async]","構成図で、返事を待たない線です。破線になります。","In an architecture diagram, a line that does not wait for a reply. Drawn dashed."],["[main]","構成図で、特に大事な線です。太く目立つ線で描きます。","In an architecture diagram, an important line, drawn to stand out."],["[side: below]","名前を線の下に置きます。`above` `left` `right`も書けます。","Puts the name below the line. `above`, `left`, and `right` work too."],["[tag: #42]","線の上を動くタグに表示する文字です。","The text on the card that travels along the line."]]},regions:{lead:["`group`と`end`で囲んだ箱を、1つのグループにまとめます。","Boxes between `group` and `end` sit together in one region."],lines:[["group","グループの始まりです。名前、説明、色、アイコンを書けます。","Starts a region. It can have a name, a note, a color, and a picture."],["box","グループの中の箱です。","A box in the region."],["end","グループの終わりです。","Ends the region."]]},layout:{lead:["何も書かなければ、配置はdragonが決めます。動かしたい所だけを書き足します。","Leave it out and dragon places everything. Add a line only for what you want to move."],lines:[["row","1行分の並びです。`-`は空きになります。","One row of boxes. `-` leaves a gap."],["gap","箱と箱の間隔です。","The space between boxes."],["[size:","箱の幅と高さです。","The width and height of a box."],["~out:","線が出る辺と入る辺です。","The side a line leaves from and the side it enters."]],more:[["[move: down 60]","その箱だけを下へ60動かします。`up` `left` `right`も書けます。","Moves only this box down by 60. `up`, `left`, and `right` work too."],["[pad: 40]","グループの内側の余白です。`group`の行に書きます。","The padding inside a region, on its `group` line."],["[via: left ware]","指定した箱の左を、線が通ります。","Runs the line past the left of the named box."],["[side: above]","線の名前を置く側です。","The side of the line its name sits on."],["[along: 20%]","線の名前を、始点から20%の位置に置きます。","Puts the name 20% of the way along the line."]]},about:{lead:["箱や線を押した時に開く説明を書きます。図の上には表示されないので、長くてもかまいません。","Write what opens when a box or a line is pressed. It stays off the diagram, so it can be long."],lines:[["about","押した時に、役割として表示される文です。","The text shown as the role when pressed."],["info","名前を付けた項目を追加します。値を`,`で区切ると、タグが並びます。","Adds a named entry. Values separated by `,` become tags."],["~->ware:","線の説明です。2つのIDを`->`でつないで書きます。","Describes a line. Join the two ids with `->`."],["menu","説明を表示する場所です。省略すると、図の外に表示されます。","Where the description opens. Without it, it opens beside the diagram."]],more:[["menu: right","図の外の右側に表示します。","Opens to the right of the diagram."],["menu: inside","図の中に重ねて表示します。","Opens over the diagram."],["menu: below","図の下に表示します。","Opens below the diagram."]]},steps:{lead:["`step`から次の`step`までが1つのステップです。エディタで再生すると、ステップの順に線が光ります。","Everything from one `step` to the next is one step. Press Play in the editor and lines light up step by step."],lines:[["step","ステップのタイトルです。","The title of the step."],["say","ステップの説明です。下の行に字下げして続けると、長く書けます。","What happens. Indent the lines below to write more."],["code","そのステップで実行するコマンドや、呼び出す関数の名前です。","A command or a call made in this step."],["note","箱の下の小さな文字を、このステップから書き換えます。","Changes the caption under a box from this step on."]]},strip:{lead:["ステップごとに変わる値を書きます。箱を押すと、値がどう変わったかが表示されます。","Write values that change from step to step. Press a box to see how they changed."],lines:[["strip","値の一覧のタイトルと、項目の名前です。","A title for the values, and the name of each field."],["set","そのステップで項目に入る値です。","The value a field takes in this step."],["~[tag:","値の横にタグを付けます。","Adds a tag beside the value."]]},carry:{lead:["線の上を、手紙やコインが動きます。何が届くのかを絵で見せます。","Letters and coins travel along the lines, so readers see what arrives."],lines:[["~->","何も書かなければ、手紙が動きます。","With nothing written, a letter travels."],["[tag:","文字を書いたタグが動きます。","Writes text on the card that travels."],["~coin","コインが動きます。お金の動きを表す時に使います。","Carries money."],["~none","何も動かさず、線だけを引きます。","Carries nothing and only draws the line."]]},architecture:{lead:["構成要素を箱で置き、その間の流れを矢印で書きます。","Place the parts as boxes and draw what flows between them as arrows."],lines:[["box",...O],["row","箱の並びです。`-`は空きになります。省略すると、dragonが決めます。","The order of the boxes. `-` is a gap. Without it, dragon decides."],["about","箱を押した時に表示される説明です。","The text shown when the box is pressed."],["step","流れの区切りです。線の番号は、ステップの番号になります。","A stage of the flow. Lines carry the number of their step."],["~->","箱から箱への流れです。","What flows from one box to another."]],more:[["group shop as 店の中 … end|group shop as In the shop … end","箱をグループにまとめます。","Groups boxes into a region."],["[shape: layers]","グループを横長の層にして積み重ねます。最初の行に書きます。","Stacks the regions as wide layers. Write it on the first line."]]},pipe:{lead:["だれがいくら持ち、いくら動いたかを書くと、残りの額は自動で計算されます。","Write who holds how much and what moves. The balances are worked out for you."],lines:[["box","お金を持つ人や、お金を動かす仕組みです。","A person who holds money, or a system that moves it."],["hold","始めに持っている額です。","The amount held at the start."],["~->","処理の呼び出しです。`[value: 1 ETH]`で、一緒に渡す額を書けます。","A request. `[value: 1 ETH]` sends money along with it."],["check","先へ進んでよいかを確かめます。","Checks whether to go on."],["calc","渡す額を計算します。","Works out an amount."],["move","お金を動かします。減る側と増える側の額が変わります。","Moves money. Both balances change."],["return","呼び出された側が返す値です。","The value sent back."]],more:[["layout across","人を横に並べます。省略すると、縦に並びます。","Lines the people up side by side. The default is top to bottom."],["numbers side","動いた額を、箱の横のラベルに表示します。","Shows the amounts moved as tags beside the boxes."]]},layers:{example:"page-layers",lead:["上の層から順に`box`を書くと、下の層が上の層を支える図になります。","Write the `box` lines from the top down. Each layer holds up the one above."],lines:[["box","1つの層です。書いた順に上から積まれます。","One layer. Layers stack from the top in the order written."],["[color:","色を付けると、その層が目立ちます。","A color makes that layer stand out."],["about","層を押した時に表示される説明です。","The text shown when the layer is pressed."],["info","項目を追加します。`技術`の項目は、層の右にもタグで並びます。","Adds entries. The `Technology` entry also shows as tags at the right of the layer."]]},flow:{lead:["問いを`choice`で書き、答えを矢印の名前にします。","Write questions as `choice` and put the answers on the arrows."],lines:[["box","行う手順です。`[color: blue]`はうまくいく終わり、`[color: rose]`は断る終わりを表します。","Something to do. `[color: blue]` is a good ending and `[color: rose]` a refusal."],["choice","問いです。黄色の箱になります。","A question, drawn in yellow."],["~: いいえ|~: No","最初のステップより前に書いた矢印は、今回は通らない道として破線になります。","An arrow written before the first step is a path not taken, drawn dashed."],["~: はい|~: Yes","答えを矢印の名前に書きます。","Write the answer as the name of the arrow."]],more:[["start -> form","始まりの印から矢印を引きます。","Draws an arrow from the start mark."],["send -> finish","終わりの印へ矢印を引きます。","Draws an arrow to the end mark."]]},sequence:{lead:["登場する人や物を左から並べ、やり取りを上から順に書きます。","Line up who takes part from left to right, then write the messages from top to bottom."],lines:[["box","書いた順に、左から並びます。","Boxes line up from the left in the order written."],["~->","依頼の矢印は実線になります。","A request is a solid line."],["~db -> api","返事の矢印は破線になります。依頼と逆の向きに書くと、返事として描かれます。","A reply is dashed. Write the reverse of a request and it is drawn as the reply."],["about","押した時に表示される説明です。","The text shown when pressed."]],more:[["act api: 会員を探す|act api: look up the member","その箱の中で行う処理です。","Work done inside the box."],["strip ログイン: 状態|strip Login: State","ステップごとに変わる値の一覧です。","A strip of values that change by step."]]},state:{lead:["状態を箱で書き、何が起きるとどこへ移るかを矢印で書きます。","Write the states as boxes and what moves one to the next as arrows."],lines:[["box","1つの状態です。","One state."],["[color: blue","うまく終わる状態です。`rose`は止まる状態、`amber`は待つ状態を表します。","A good ending. `rose` is a stop and `amber` is waiting."],["start","始まりの印から入ります。","Enters from the start mark."],["~-> finish","終わりの印へ出ます。","Leaves to the end mark."],["[tag:","移る時に動くタグを付けます。","Puts a tag on what moves."]]},"step-diagram":{example:"return-steps",lead:["始めから終わりまでの手順を、一本道に並べます。","Lines up a procedure from start to finish as one path."],lines:[["box","1つの手順です。名前と短い説明を書きます。","One stage, with a name and a short note."],["[color:","最後の箱に色を付けると、ゴールが分かりやすくなります。","Color the last box to show where the path ends."],["step","手順のまとまりです。","A group of stages."],["~->","次の手順へ進みます。","Goes on to the next stage."]]},cycle:{lead:["最後の箱から最初の箱へ矢印を戻すと、輪になります。","Point the last box back to the first and it becomes a loop."],lines:[["box","輪の上の1つの仕事です。","One task on the loop."],["~->","次の仕事へ進みます。","Goes round to the next task."],["strip","1周ごとに変わる値の一覧です。","A strip of values that change each round."],["set","そのステップの値です。","The value in this step."]],more:[["[shape: ring]","丸い輪にします。最初の行に書きます。","Draws a round ring. Write it on the first line."]],shapes:[["[shape: band]","farm-year","1周を1本の帯にして、左から並べます。","Lays each round out as a band from left to right."],["[shape: clock]","focus-clock","長さを`time`で書き、時計の文字盤に置きます。","Write lengths with `time` and set them on a clock face."]]},git:{lead:["ブランチを先に並べ、ステップの中でコミットを積みます。","List the branches first, then add commits inside the steps."],lines:[["branch","1本のブランチです。書いた順に上から並びます。","One branch. Branches stack in the order written."],["commit","ブランチにコミットを積みます。","Adds a commit to a branch."],["~ from ","コミットからブランチを切ります。","Cuts a branch from a commit."],["~ main merge ","ほかのブランチをマージします。","Merges another branch in."],["~ copy ","コミットを別のブランチに当て直します。","Replays a commit."]]},er:{lead:["テーブルごとに列を並べ、`ref`でどの列につながるかを書きます。","List the columns of each table and join them with `ref`."],lines:[["table","1つのテーブルです。","One table."],["[key","行を見分ける列です。鍵の印が付きます。","The column that identifies a row. It gets a key mark."],["field","列の名前と、値の例です。","A column name and a sample value."],["[ref:","ほかのテーブルの列につなぎます。テーブルの間に線が引かれます。","Joins a column of another table. A line connects the tables."],["pick","そのステップで注目する列を光らせます。","Lights up the column looked at in this step."]]},mind:{lead:["真ん中にテーマを1つ置き、`of`で枝を広げます。","Put one word in the middle, then grow branches with `of`."],lines:[["idea","真ん中に置くテーマです。","The word in the middle."],["~ of menu","真ん中から出る枝です。枝ごとに色が変わります。","A branch from the middle. Each branch gets its own color."],["~ of drink","枝の先に、さらに考えを広げます。","Grows further from that branch."]]},tree:{example:"org-chart",lead:["組織図、サイトのページ構成、マークルツリーなど、親から子へ枝分かれする構造を描きます。","Draw what branches from parent to child, such as an organization chart, a site map, or a Merkle tree."],lines:[["node ceo","いちばん上の箱です。","The top box."],["node sales","`ceo`の下に付く箱です。","A box under `ceo`."]],more:[["leaf proof","証明に使う、いちばん下の箱です。","A leaf at the bottom of a proof tree."],["node root of proof","先に書いた`proof`をまとめる親です。","A parent that gathers the previously declared `proof`."]]},match:{example:"ask-match",lead:["左と右を`group`で1つずつ作り、対応するものどうしを線で結びます。","Make one `group` for each side, then join the ones that match."],lines:[["group","片方の列です。2つ書くと、左と右になります。","One column. Two groups become left and right."],["box","列に並ぶ項目です。","An item in the column."],["~->","対応する相手へ線を引きます。線の色は相手ごとに変わります。","Joins an item to its match. The color follows the match."]]},net:{example:"buy-net",lead:["つながりの強さを、線の名前に数で書きます。","Write how strong each link is as a number on the line."],lines:[["box","つながる人や物です。`main`を付けたものが真ん中に来ます。","A thing to connect. The one marked `main` goes in the middle."],["~->","数で始まる名前には、多さを示す印が付きます。","A name that starts with a number gets a mark showing how high it is."]],more:[["group care as 手入れの物 … end|group care as Care … end","囲んだ箱が同じ色になり、右上に凡例が表示されます。","Boxes inside share a color, with a key at the top right."]]},chart:{example:"sales-column",lead:["項目を`item`で、数を`set`で書きます。形は最初の行の`shape`で選びます。","Write items with `item` and numbers with `set`. Pick the chart with `shape` on the first line."],lines:[["chart","タイトル、形、単位です。","The title, the shape, and the unit."],["item","1つの項目です。","One item."],["step","折れ線では、ステップのタイトルが横軸の目盛りになります。","In a line chart, step titles become the scale along the bottom."],["set","項目の数です。`,`も単位も付けません。","The number for an item, without commas or a unit."]],more:[["[pattern: dots]","棒や面の模様です。`stripes` `dots` `grid` `lines` `none`から選びます。","The pattern on bars and areas. Pick `stripes`, `dots`, `grid`, `lines`, or `none`."],["[in: home]","円グラフで、項目を別の項目の内訳にします。外側にもう1つ輪ができます。","In a donut, makes an item part of another. A second ring appears outside."],["[curve: smooth]","折れ線をなめらかにします。`steps`にすると階段状になります。","Smooths a line chart. `steps` makes it a staircase."],["[axis: zero]","折れ線の縦軸を0から始めます。指定しなければ、値の差が小さい時は最小値の少し下から始まります。","Starts the line chart at zero. Close positive values otherwise start just below the smallest value."],["[align: left]","ファネル図を左にそろえます。","Lines a funnel up on the left."]],shapes:[["[shape: bar]","sales-bar","横棒グラフです。名前が長い時に向いています。","Horizontal bars, good for long names."],["[shape: column]","sales-column","縦棒グラフです。月や年を並べる時に向いています。","Vertical bars, good for months or years."],["[shape: line]","member-line","折れ線グラフです。時間とともに増えたか減ったかを見せます。","Lines that show a rise or fall over time."],["[shape: donut]","device-donut","円グラフです。全体の中の割合を見せます。","A donut that shows shares of a whole."],["[shape: funnel]","buy-funnel","ファネル図です。段階ごとに減る数を見せます。","A funnel that shows how many are left at each stage."],["[shape: waterfall]","profit-waterfall","ウォーターフォール図です。足し引きして残る額を見せます。","A waterfall that adds and takes away down to what is left."],["[shape: dots]","pay-dots","ドットの図です。100人のうち何人かを、1つずつの点で見せます。","Dots that count people one by one."]]},time:{lead:["目盛りを決めてから、起きたことをその上に置きます。","Set the scale, then place what happened on it."],lines:[["scale","目盛りの名前、1つの長さ、数です。","The name of a unit, its length, and how many there are."],["task","作業の長さを棒で置きます。`2-3`と書くと範囲になります。","Places a task as a bar. `2-3` makes it a range."],["row","目盛りごとに並ぶ印です。`empty`の所は空きになります。","Marks, one per unit. Units in `empty` stay empty."],["point","節目の旗です。ステップの`note`で名前を付けます。","A flag at a milestone. A `note` in a step names it."],["now","現在を示す針を、その目盛りまで進めます。","Moves the hand to that unit."],["span","始まりから終わりまでの長さを示します。","Shows the length from start to end."]]},plan:{example:"launch-plan",lead:["作業ごとに、開始日と終了日を書きます。","Give each task its start and end dates."],lines:[["scale","図の左端と右端の日付です。","The dates at the left and right edges."],["task","1つの作業です。開始日と終了日を書きます。","One task, with its start and end dates."],["point","1日だけの節目です。","A milestone on a single day."],["now","今日を示す線です。","The line for today."],["about","作業を押した時に表示される説明です。","The text shown when the task is pressed."]]},sankey:{lead:["元から先へ矢印を引き、名前に量を書きます。残りの量は自動で計算されます。","Draw arrows from source to share and write the amount as the name. What is left is worked out."],lines:[["box","元になるものか、分かれた先です。","A source, or one of the shares."],["~->","分かれる先と量です。","Where it goes and how much."]],shapes:[["[shape: rows]","day-hours","ステップごとに、全体を横の帯で分けます。","Splits the whole as one bar per step."],["[shape: treemap]","phone-storage","全体の四角を、量に応じた面積で分けます。","Cuts one square into areas by amount."]]},sum:{example:"price-sum",lead:["足す数と引く数を順に書くと、計算式になります。","Write what is added and taken away in order, and it becomes a formula."],lines:[["term","式の中の1つの数です。","One number in the formula."],["[op: +","前の数に足します。","Adds to what came before."],["[op: −","前の数から引きます。","Takes away from what came before."],["[op: =","答えです。計算と合わない時は知らせます。","The answer. You are told when it does not match the math."]]},scale:{example:"stock-scale",lead:["範囲を決めて区切り、今の値がどこにあるかを針で見せます。","Set a range, split it into bands, and show where the value is."],lines:[["range","最小値と最大値です。","The lowest and highest values."],["band","名前を付けた区切りです。","A named band."],["set","今の値です。","The current value."]]},heat:{example:"busy-heat",lead:["列と行を決めて、交わる所に数を入れます。","Set the columns and rows, then put a number where they cross."],lines:[["column","1つの列です。","One column."],["row","1つの行です。","One row."],["set","`行.列`に数を入れます。多いほど色が濃くなります。","Puts a number at `row.column`. More means deeper color."]]},stat:{example:"month-stat",lead:["大事な数字を1行に1つ書くと、カードになって並びます。","Write one number per line and each becomes a card."],lines:[["metric","名前と数字です。`main`を付けた1枚が目立ちます。","A name and a number. The one marked `main` stands out."],["[past:","これまでの数を古い順に書くと、小さな棒グラフが表示されます。","Past numbers, oldest first, become small bars."],["[note:","前と比べてどうかを短く書きます。","A short note on how it compares."]]},judge:{example:"refund-check",lead:["条件を`rule`で並べ、合わない所だけを`fail`で書きます。","List the conditions as `rule`, then write `fail` only where one is not met."],lines:[["judge","`pass`と`block`で、結果の言葉を決めます。","`pass` and `block` set the words for the result."],["rule","1つの条件です。列になります。","One condition. It becomes a column."],["case","判定する対象です。行になります。何も書かなければ、すべての条件を通ります。","Something to judge. It becomes a row and passes unless you write otherwise."],["fail","合わなかった条件と、その理由です。","The condition that was not met, and why."],["[stop","そこで打ち切り、後の条件は確かめません。","Stops there and skips the conditions after it."]]},matrix:{lead:["2つの軸で4つのマスを作り、項目を入れます。","Two axes make four boxes. Put each thing in one."],lines:[["axis","軸の名前と、両端の言葉です。1つめが横軸、2つめが縦軸になります。","The name of an axis and the words at its ends. The first is across, the second is up."],["box","1つのマスです。左上から順に書きます。","One quadrant, written from the top left."],["item","マスに入れる項目です。","A thing to place."],["line","どのマスに入るかを書きます。","Says which quadrant it goes in."]],shapes:[["[shape: scatter]","feature-scores","`x`と`y`の点数を書き、点で表示します。","Give each item `x` and `y` scores and plot them as dots."]]},compare:{example:"cart-compare",lead:["列を2つ作り、同じ行に前と後の値を書きます。","Make two columns and write both values on the same row."],lines:[["column","比べる片方です。","One side of the comparison."],["[color:","選びたい方に色を付けます。","Color the side you want to stand out."],["row","比べる項目と、2つの値です。","What to compare, and the two values."]],shapes:[["[shape: side]","rent-compare","2つの案を左右に分けて比べます。","Sets two options side by side."]]},table:{example:"ship-table",lead:["候補を`column`で並べ、比べる項目を`row`で追加します。","List the candidates as `column` and add what to compare as `row`."],lines:[["column","1つの候補です。","One candidate."],["[main","おすすめの候補です。列が緑になります。","The recommended one. Its column turns green."],["row","比べる項目と、候補ごとの値です。","What to compare, and a value for each candidate."],["~はい|~Yes","`はい`と`いいえ`は、○と×の印になります。","`Yes` and `No` become marks."]]},venn:{lead:["集合を`item`で書き、重なる数は`&`でつないで書きます。","Write the groups as `item`, and join them with `&` for the overlap."],lines:[["item","1つの集合です。3つまで書けます。","One group, up to three."],["set","集合全体の数です。","The size of the whole group."],["~ & ","両方に入る数です。","How many are in both."],["set none","どこにも入らない数です。","How many are in none of them."]],shapes:[["[shape: dots]","wallet-dots","数えられる点で見せます。","Shows the counts as dots."]]},pairs:{example:"sql-nosql",lead:["2つの側を`side`で作り、同じ役割の要素を`pair`で結びます。","Make two sides with `side`, then join parts with the same job using `pair`."],lines:[["side","比べる片方です。","One side."],["part","その側の要素です。","A part on that side."],["pair","同じ役割の2つと、その役割です。","Two parts with the same job, and what it is."],["differ","違う所を、左と右の言葉で書きます。","What differs, in words for each side."]]},lineup:{lead:["担当を`box`で並べ、だれがどこにいるかを`line`で書きます。","List the lanes as `box` and say who is where with `line`."],lines:[["box","1つの担当です。","One lane."],["item","担当へ入る人や仕事です。","A person or a task that goes in a lane."],["line","担当の中にあるものを、順に並べます。ステップが進むと動きます。","What is in the lane, in order. It moves as steps go on."],["note","その担当で行ったことです。","What was done in that lane."]],shapes:[["[shape: layers]","web-request","担当を層にして、上から下へ進めます。","Turns lanes into layers and passes through them downward."],["[shape: stairs]","video-publish","層を階段状にして、かかった時間を添えます。","Turns layers into stairs with the time each took."],["[shape: stations]","release-flow","1本の線の駅として並べます。","Lays lanes out as stations on one line."]]},cards:{lead:["だれがどのカードを持つかを`in`で書き、ステップごとに移します。","Say who holds each card with `in`, then move it step by step."],lines:[["box","カードを持つ人です。","Someone who holds cards."],["item","1枚のカードです。`in`の後ろが持ち主になります。","One card. The name after `in` holds it."],["~->","カードを使う人の動きです。","What someone does with a card."],["refuse","断られたことと、その理由です。","A refusal, and why."],["delete","使い終わったカードを消します。","Removes a used card."]]},nest:{example:"fee-nest",lead:["外側から順に`box`を書き、`in`でどの中に入るかを決めます。","Write each `box` from the outside in, and say what holds it with `in`."],lines:[["box","一番外側の範囲です。","The outermost scope."],["[in:","その範囲の中に入れます。","Puts it inside that scope."],["[color:","目立たせたい範囲に色を付けます。","Color the scope you want to stand out."],["about","範囲を押した時に表示される説明です。","The text shown when the scope is pressed."]]},parts:{example:"code-parts",lead:["番号や文を1つ書き、何文字目から何文字目かで分けます。","Write one code or sentence, then split it by character position."],lines:[["code","分ける番号や文です。","The code or sentence to split."],["part","4文字目から6文字目のように、位置と意味を書きます。","The position and the meaning, such as characters 4 to 6."]]},stock:{example:"coupon-double",lead:["在庫を置き場に置き、だれが使うかをステップごとに決めます。","Put what you have in a pool, then decide who uses it step by step."],lines:[["pool","在庫の置き場です。","Where things are kept."],["item","1つの在庫と、その量です。","One thing and its amount."],["event","使いたいと依頼する側です。","A request to use something."],["rule","使える条件です。","A condition for using it."],["use","使うと、置き場から減ります。","Uses it and takes it out of the pool."],["refuse","条件に合わず、使えなかったことを示します。","Refuses the request."]],shapes:[["[look: zones]","daml-acs","使えるものと使ったものを、分けて見せます。","Shows what is available and what is used apart."],["[shape: chain]","utxo-chain","使って新しくできるものを、鎖のようにつなぎます。","Chains what is used to what it creates."]]},try:{lead:["読者が値を入れてボタンを押し、結果を試せます。","Readers type values, press buttons, and see the result."],lines:[["ask","読者が入力する項目です。","The fields readers fill in."],["route","送ったものが通る経路です。","The path things travel along."],["queue","順番を待つ列です。","A line that waits its turn."],["press","押すボタンと、押した時に動く数です。","A button, and how many move when it is pressed."],["item","始めから並んでいるものです。","Something already waiting at the start."]]},checkout:{example:"purchase-shoes",lead:["数量や配送方法を変えると、合計の計算と承認がやり直しになる買い物を試せます。","Try a purchase where changing the quantity or delivery asks for approval again."],lines:[["product","買う商品と、値段と数です。","What to buy, its price, and how many."],["option","配送の選択肢と送料です。","A delivery option and its fee."],["budget","使ってよい金額です。","How much may be spent."],["total","合計の計算です。","How the total is worked out."],["scenario","うまくいく時と、断られる時です。","What happens when it works, and when it is refused."]]},json:{lead:["AIには、この短いJSONを書かせます。登場するものとつながりだけを書けば、配置はdragonが決めます。","Have an AI write this short JSON. It only names things and links, and dragon does the layout."],lines:[['"kind"',"図の種類です。記法の最初の単語と同じです。","The kind of diagram, the same word as in the notation."],['"title"',"図のタイトルです。","The title."],['"boxes"',"図に登場するものです。中に1つずつ書きます。","The things in the diagram, one entry each."],['~"icon"',"箱のID、名前、アイコンです。","The id, name, and picture of a box."],['"steps"',"ステップです。中に線を書きます。","The steps, with their lines inside."],['~"from"',"どこからどこへ、何が動くかを書きます。","What moves, and from where to where."]],more:[['"rows": [["app", "ware", "home"]]',"配置を決めたい時だけ書きます。","Only when you want to set the positions."]]},html:{lead:["HTMLの要素としても書けます。","You can also write a diagram as HTML elements."],lines:[]},line:{lead:["図の線は、手描き風の線と定規で引いた線から選べます。","Draw lines with a pen or with a ruler."],lines:[]}},C=e=>(/\[(.*)\]\s*$/u.exec(e)?.[1]?.match(/(?:"[^"]*"|[^,"])+/gu)??[]).map(n=>n.trim());function W(e,n){const o=e.split(`
`).map(t=>t.trim());for(const t of n.split("|")){if(t.startsWith("[")){const s=o.flatMap(C).find(r=>r.startsWith(t.slice(1)));if(s!==void 0)return`[${s}]`;continue}const a=t.startsWith("~")?o.find((s,r)=>r>0&&s.includes(t.slice(1))):o.find(s=>s===t||s.startsWith(`${t} `)||s.startsWith(`${t}:`));if(a!==void 0)return a.replace(/,$/u,"")}}const P=`architecture 注文が倉庫へ届くまで

box app as 注文の画面 [main, icon: smartphone]
box ware as 倉庫 [icon: package]
box home as お客さんの家 [icon: tabler:home]

about app: 靴を選んで、注文のボタンを押す画面。
info app 技術: Next.js, React
info app 停止時: 新しい注文を止めて、案内のページを出す。
about ware: 靴を箱に詰めて、その日のうちに送る。
about app->ware: 注文の番号と、靴の大きさを渡す。
menu: below

step 知らせる
  app -> ware: 注文が入った
step 届ける
  ware -> home: 靴を送る
`,D=`architecture How an order reaches the warehouse

box app as Order page [main, icon: smartphone]
box ware as Warehouse [icon: package]
box home as Customer [icon: tabler:home]

about app: The page where people pick shoes and press the order button.
info app Built with: Next.js, React
info app When it stops: New orders pause and a notice page appears.
about ware: Boxes the shoes and ships them the same day.
about app->ware: Passes the order number and the shoe size.
menu: below

step Tell
  app -> ware: new order
step Deliver
  ware -> home: ship the shoes
`,M=`sequence 注文を受ける

box 客 [note: 注文する人, color: slate, icon: user]
box 店 as 店のアプリ [note: 注文を受ける, color: blue, icon: app]
box 台帳 [note: 注文を残す, color: green, icon: db]

step 注文を送る
  say 客が店のアプリに注文を送り、店のアプリが台帳に残す。
  客 -> 店: 注文する
  店 -> 台帳: 残す
`,q=`sequence Take an order

box customer as Customer [note: places the order, color: slate, icon: user]
box shop as Shop app [note: takes the order, color: blue, icon: app]
box ledger as Ledger [note: keeps the order, color: green, icon: db]

step Send the order
  say The customer sends an order to the shop app, and the shop app keeps it in the ledger.
  customer -> shop: place order
  shop -> ledger: keep
`,E=`cards 商品券で払う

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
`,L=`cards Pay with gift cards

box aki as Aki [note: Customer]
box shop as Shop [mark: Received]

item g1 as Gift card #1 in aki [amount: 5 USD, mark: shop]
item g2 as Gift card #2 in aki [amount: 5 USD, mark: shop]
item c1 as Coupon in aki [amount: 1 USD, total: none]

step Pay
  say Aki pays with gift card #1. It moves to the shop column and gets the shop's mark.
  aki -> g1: Pay
  item g1 in shop

step Refused
  say The coupon has expired, so it cannot be used.
  aki -> c1: Use
  refuse c1: Expired

step Throw away
  say The expired coupon is thrown away. It is not added to the total, so the total stays the same.
  delete c1
`,I=`sequence 運ばれる物を見分ける

box 客 [note: 払う人, color: slate, icon: user]
box 店 as 店のアプリ [note: 注文を受ける, color: blue, icon: app]
box 決済 [note: 代金を受け取る, color: violet, icon: card]

step 注文する
  say 客が店のアプリに注文を送る。
  客 -> 店: 注文する

step 払う
  say 店のアプリが注文の番号を付けて決済に回し、客が代金を払う。
  店 -> 決済: 支払いを頼む [tag: #42]
  客 -> 決済: 1200 円 [carry: coin]

step 知らせる
  say 決済が、払われたことを店のアプリに知らせる。
  決済 -> 店: 払われた [carry: none]
`,R=`sequence Tell what travels

box customer as Customer [note: pays, color: slate, icon: user]
box shop as Shop app [note: takes the order, color: blue, icon: app]
box payment as Payment [note: takes the money, color: violet, icon: card]

step Place the order
  say The customer sends an order to the shop app.
  customer -> shop: place order

step Pay
  say The shop app passes the order number to the payment service, and the customer pays.
  shop -> payment: ask to pay [tag: #42]
  customer -> payment: 1200 yen [carry: coin]

step Tell the shop
  say The payment service tells the shop app that the order is paid.
  payment -> shop: paid [carry: none]
`,j=`cycle 週の振り返り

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
`,F=`cycle The weekly review

box plan as Decide [note: start of week, color: blue]
box work as Do [note: every day, color: green]
box look as Look back [note: end of week, color: amber]

strip Week: round, day

step Decide
  say At the start of the week, decide what to do that week.
  set round: Week 1
  set day: Monday

step Do
  say Work on what was decided each day.
  plan -> work [tag: tasks]
  set day: Tuesday to Thursday

step Look back
  say At the end of the week, look back on what got done and what is left.
  work -> look [tag: progress]
  set day: Friday

step On to the next week
  say Take what is left back to deciding the next week.
  look -> plan [tag: left]
  set round: Week 2
  set day: Monday
`,B=`sequence 在庫を確かめる

box 店 as 店のアプリ [note: 注文を受ける, color: blue, icon: app]
box 倉庫 [note: 在庫を持つ, color: amber, icon: box]

step 在庫を聞く
  say 店のアプリが倉庫に在庫を聞き、倉庫は棚を数えてから答える。
  店 -> 倉庫: 在庫はあるか
  act 倉庫: 棚を数える
  倉庫 -> 店: 3 個ある
`,H=`sequence Check the stock

box shop as Shop app [note: takes the order, color: blue, icon: app]
box warehouse as Warehouse [note: holds the stock, color: amber, icon: box]

step Ask for stock
  say The shop app asks the warehouse for stock, and the warehouse counts the shelf before it answers.
  shop -> warehouse: in stock?
  act warehouse: count the shelf
  warehouse -> shop: 3 left
`,U=`er 注文から客を引く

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

step 客をたどる
  say 注文の客idから線をたどり、客U-7の田中さんの行を引く。
  orders.客id -> users.id [tag: U-7]
  pick users.id

step 数を増やす
  say 田中さんの注文の数を1つ増やす。
  note users.注文の数: 2 + 1 = 3
  set users.注文の数: 3
  pick users.注文の数
`,N=`er Look up the customer of an order

table users as Customers
  field id: U-7 [key]
  field name: Tanaka
  field orders: 2

table orders as Orders
  field id: O-41 [key]
  field user_id: U-7 [ref: users.id]
  field amount: $12

step Look up the order
  say Look up the row of order O-41.
  pick orders.id

step Follow the customer
  say Follow the user_id along the link and look up Tanaka, customer U-7.
  orders.user_id -> users.id [tag: U-7]
  pick users.id

step Count the order
  say Add one to the orders Tanaka has.
  note users.orders: 2 + 1 = 3
  set users.orders: 3
  pick users.orders
`,G=`architecture 足したブロックでBridgeを描く

blocks 1
block +bridge
  base box
  color violet
  icon tabler:building-bridge-2
end
block +relay
  base edge
  shape dashed
  color amber
end
block +key
  base icon
  shape path "M -8 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0 M 0 0 h 8 M 5 0 v 3"
end

box eth as Ethereum [note: 送る側のチェーン]
+bridge cc as Bridge [note: チェーンをまたいで渡す]
box base as Base [note: 受け取る側のチェーン, icon: +key]

step 送る
  say EthereumがトークンをBridgeへ送る。Bridgeの箱は、足した箱の定義に書いた色と石の橋のアイコンで描かれる。
  eth -> cc: 送る

step 渡す
  say BridgeがBaseへトークンを渡す。破線は足した線の定義で、受け取る側の鍵の印は足した印の定義で描かれる。
  cc +relay base: 渡す
`,Y=`architecture Draw a bridge with added blocks

blocks 1
block +bridge
  base box
  color violet
  icon tabler:building-bridge-2
end
block +relay
  base edge
  shape dashed
  color amber
end
block +key
  base icon
  shape path "M -8 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0 M 0 0 h 8 M 5 0 v 3"
end

box eth as Ethereum [note: sending chain]
+bridge cc as Bridge [note: carries tokens across chains]
box base as Base [note: receiving chain, icon: +key]

step Send
  say Ethereum sends the token to the bridge. The bridge box is drawn in the color and stone bridge icon its definition gives.
  eth -> cc: send

step Hand over
  say The bridge hands the token to Base. The dashed line comes from the added line, and the key on the receiving side from the added icon.
  cc +relay base: hand over
`,J=`flow 申し込みの受け付け

box form as 申し込みを受ける
choice ok as 書けている？
box send as 受け付ける [color: blue]
box back as 書き直してもらう [color: rose]

ok -> back: いいえ

step 受ける
  say 申し込みが届いて手順が始まる。
  start -> form

step 確かめる
  say 書けているかを判断する。最初のステップより前に書いた線は通らない道で、点線になって判断の右へ出る。
  form -> ok: 調べる

step 受け付ける
  say 書けていたので、はいの道を下へ進んで受け付ける。
  ok -> send: はい
  send -> finish
`,z=`flow Taking an application

box form as Receive the form
choice ok as Filled in?
box send as Accept [color: blue]
box back as Ask for a fix [color: rose]

ok -> back: No

step Receive
  say An application arrives and the procedure starts.
  start -> form

step Check
  say A choice decides whether it is filled in. The line before the first step is a dotted path not taken, leaving to the right.
  form -> ok: Check

step Accept
  say It is filled in, so the yes path goes down and the application is accepted.
  ok -> send: Yes
  send -> finish
`,$=`git fix は merge commit で、feature は当て直して取り込む

branch main [note: 取り込む先]
branch feature [note: 作業ブランチ]
branch fix [note: 修正ブランチ]

step ブランチを切る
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
  say HEAD を M へ動かしてブランチから離し、C を M の先へ写して C' を作る。
  HEAD -> M
  commit C' on main copy C [hash: a90c6b4, note: 検索を足す]

step 早送りする
  say feature を C' へ動かし、main も C' まで進める。元の C はどのブランチからもたどれなくなる。
  feature -> C'
  main -> C'
`,K=`git Merge fix with a merge commit and replay feature

branch main [note: Target]
branch feature [note: Work branch]
branch fix [note: Fix branch]

step Cut branches
  say Cut fix and feature from A on main, and add a commit to each.
  commit A on main [hash: 3fa0c19, note: First shape]
  fix from A
  commit F on fix [hash: 9b2e4d1, note: Fix a typo]
  feature from A
  commit C on feature [hash: c41d0e5, note: Add search]

step Merge commit
  say Merge fix into main with merge commit M. M has two parents, A and F.
  commit M on main merge fix [hash: 7d3a5e2, note: Merge fix]

step Replay
  say Move HEAD to M to detach it, and copy C onto M as C'.
  HEAD -> M
  commit C' on main copy C [hash: a90c6b4, note: Add search]

step Fast-forward
  say Move feature to C', and move main up to C' too. The old C can no longer be reached from any branch.
  feature -> C'
  main -> C'
`,V=`<dg-sequence title="Ask to sign in">
  <dg-box id="browser" sub="operated by the user">User's browser</dg-box>
  <dg-box id="app" sub="asks for sign-in">App</dg-box>

  <dg-step title="Press sign in">
    <dg-body>The user presses the app's sign-in button.</dg-body>
    <dg-edge from="browser" to="app">GET /login</dg-edge>
  </dg-step>
</dg-sequence>
`,X=`<dg-sequence title="ログインを頼む">
  <dg-box id="ブラウザ" sub="利用者が操作する">利用者のブラウザ</dg-box>
  <dg-box id="アプリ" sub="ログインを頼む側">アプリ</dg-box>

  <dg-step title="ログインを押す">
    <dg-body>利用者がアプリのログインを押す。</dg-body>
    <dg-edge from="ブラウザ" to="アプリ">GET /login</dg-edge>
  </dg-step>
</dg-sequence>
`,Q=`{
  "kind": "architecture",
  "title": "How the shoes arrive",
  "boxes": [
    { "id": "app", "name": "Order page", "icon": "smartphone", "main": true },
    { "id": "ware", "name": "Warehouse", "icon": "package" },
    { "id": "home", "name": "Customer", "icon": "tabler:home" }
  ],
  "steps": [
    { "title": "Tell", "lines": [
      { "from": "app", "to": "ware", "text": "new order" }
    ] },
    { "title": "Deliver", "lines": [
      { "from": "ware", "to": "home", "text": "ship the shoes" }
    ] }
  ]
}
`,Z=`{
  "kind": "architecture",
  "title": "靴の注文が届くまで",
  "boxes": [
    { "id": "app", "name": "注文の画面", "icon": "smartphone", "main": true },
    { "id": "ware", "name": "倉庫", "icon": "package" },
    { "id": "home", "name": "お客さんの家", "icon": "tabler:home" }
  ],
  "steps": [
    { "title": "知らせる", "lines": [
      { "from": "app", "to": "ware", "text": "注文が入った" }
    ] },
    { "title": "届ける", "lines": [
      { "from": "ware", "to": "home", "text": "靴を送る" }
    ] }
  ]
}
`,ee=`architecture 靴の注文を受ける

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
`,ne=`architecture Take an order for shoes

box app as Order page [icon: smartphone]
box desk as Order desk [main, icon: server, size: 200x110]
box ware as Warehouse [icon: package]
box card as Card company [icon: credit-card]
box home as Customer [icon: map]

row app, desk, ware
row card, -, home
gap across 130, down 90

step Order
  say The order reaches the desk from the page.
  app -> desk: place an order
step Pay
  say The desk charges the card.
  desk -> card: charge [out: bottom, in: right]
step Ship
  say The warehouse boxes the shoes and ships them.
  desk -> ware: ask for shoes
  ware -> home: ship the shoes
`,te=`architecture 注文を残す

box 画面 as 利用者の画面 [note: 注文を送る, color: blue, icon: app]
box 店 as 店のサーバー [note: 注文を受ける, color: amber, icon: server]
box 帳簿 [note: 注文を残す, color: green, icon: db]

step 注文を送る
  say 利用者の画面が店のサーバーへ注文を送る。
  画面 -> 店: 注文

step 帳簿に書く
  say 店のサーバーが注文を帳簿に書く。
  店 -> 帳簿: 書く
`,oe=`architecture Keep the order

box screen as User's screen [note: sends the order, color: blue, icon: app]
box shop as Shop server [note: takes the order, color: amber, icon: server]
box ledger as Ledger [note: keeps the order, color: green, icon: db]

step Send the order
  say The user's screen sends the order to the shop server.
  screen -> shop: order

step Write it down
  say The shop server writes the order in the ledger.
  shop -> ledger: write
`,ae=`lineup 保存のリクエストがDBに届くまで [shape: layers]

box browser as 画面 (ブラウザ) [note: 保存を押すとリクエストを送る, color: blue]
box api as サーバー (API) [note: ログインと中身を確かめる, color: amber]
box db as データベース (DB) [note: 行を書いて控える, color: green]

item リクエスト [color: blue, note: POST /notes]

step 画面で保存を押す
  say 保存を押すと、ブラウザが中身をリクエストにして送る。
  line browser: リクエスト
  note browser: リクエストを作った

step サーバーが確かめる
  say リクエストはサーバーへ下り、ログインと中身の形を確かめる。
  line api: リクエスト
  note api: 80ミリ秒で確かめた

step 置き場に書く
  say 確かめたリクエストはデータベースへ下り、メモの行として書かれる。
  line db: リクエスト
  note db: 30ミリ秒で書いた
`,se=`lineup A save request on its way to the store [shape: layers]

box browser as Page (browser) [note: Turns the save tap into a request, color: blue]
box api as Server (API) [note: Checks the login and the content, color: amber]
box db as Data store (DB) [note: Writes the row and keeps it, color: green]

item Request [color: blue, note: POST /notes]

step Tap save on the page
  say Tapping save makes the browser send the content as a request.
  line browser: Request
  note browser: Made the request

step The server checks it
  say The request steps down to the server, which checks the login and the form of the note.
  line api: Request
  note api: Checked in 80 ms

step Write it to the store
  say The checked request steps down to the data store and is written as a row of notes.
  line db: Request
  note db: Written in 30 ms
`,re=`matrix 店の新しいメニューを分ける

axis 手間 [from: 小さい, to: 大きい]
axis 売れ行き [from: 小さい, to: 大きい]

box now as すぐ出す
box plan as 仕込みを決める
box spare as 手が空いたら
box drop as 見送る

item tea as 季節のお茶
item cake as 焼きたてのケーキ
item soda as 果物のソーダ
item curry as 煮込みのカレー

step 並べる
  say 出したいメニューを左に並べる。

step すぐ出す
  say 手間が小さく売れそうなメニューは、すぐ出す。
  line now: tea

step 残りを分ける
  say 残りのメニューも手間と売れ行きで分ける。
  line plan: cake
  line spare: soda
  line drop: curry
`,ie=`matrix Sort the new menu of a shop

axis Effort [from: low, to: high]
axis Sales [from: low, to: high]

box now as Serve now
box plan as Plan the prep
box spare as When free
box drop as Skip

item tea as Seasonal tea
item cake as Fresh-baked cake
item soda as Fruit soda
item curry as Slow-cooked curry

step Line up
  say Line up the dishes to add on the left.

step Serve now
  say Dishes that are easy to make and likely to sell go on the menu now.
  line now: tea

step The rest
  say Sort the other dishes by effort and sales too.
  line plan: cake
  line spare: soda
  line drop: curry
`,he=`mind 店の新しいメニュー

step 題を置く
  say 考える題を真ん中に置く。
  idea menu as 新しいメニュー

step 飲み物の枝
  say 飲み物の案を枝に出し、案を葉に書き出す。
  idea drink as 飲み物 of menu [color: blue]
  idea tea as 季節のお茶 of drink
  idea soda as 果物のソーダ of drink

step 食べ物の枝
  say 食べ物の案も同じく枝と葉にする。
  idea food as 食べ物 of menu
  idea toast as 厚切りのトースト of food
  idea cake as 焼きたてのケーキ of food
`,de=`mind A new menu for the cafe

step Put the title
  say Put the topic to think about in the middle.
  idea menu as New menu

step Drinks branch
  say Put drink ideas on a branch and list them as leaves.
  idea drink as Drinks of menu [color: blue]
  idea tea as Seasonal tea of drink
  idea soda as Fruit soda of drink

step Food branch
  say Do the same for food.
  idea food as Food of menu
  idea toast as Thick toast of food
  idea cake as Fresh-baked cake of food
`,le=`pipe 靴の代金が店に入るまで

box me as お客さん [icon: user]
box card as カード会社 [icon: credit-card]
box shop as 靴の店 [icon: store]
box yen as 円

hold me: 20000 円
hold card: 0 円
hold shop: 5000 円

step 払う
  say お客さんがカードで8,800円を払う。
  me -> card: 8,800円を払う
  check card: 20000 >= 8800
  move yen: 8800 me -> card
step 手数料を引く
  say カード会社が300円の手数料を引く。
  calc card: 8800 円 -> 8500 円
step 店へ渡す
  say 残りの8,500円が店に入る。
  move yen: 8500 card -> shop
  return card: 済み
`,pe=`pipe How the shop gets paid

box me as Customer [icon: user]
box card as Card company [icon: credit-card]
box shop as Shoe shop [icon: store]
box usd as USD

hold me: 200 USD
hold card: 0 USD
hold shop: 50 USD

step Pay
  say The customer pays 88 dollars by card.
  me -> card: pay 88 dollars
  check card: 200 >= 88
  move usd: 88 me -> card
step Take the fee
  say The card company keeps a fee of 3 dollars.
  calc card: 88 USD -> 85 USD
step Pass it on
  say The shop receives the remaining 85 dollars.
  move usd: 85 card -> shop
  return card: done
`,ce=`architecture 店と倉庫をつなぐ

group 店側 as 店 [note: 注文を受ける側, color: blue, icon: cart]
  box 受付 [note: 注文を受ける, icon: app]
  box 会計 [note: 代金を受け取る, icon: card]
end

group 倉庫側 as 倉庫 [note: 品物を送る側, color: green, icon: box]
  box 出荷 [note: 品物を送る, icon: truck]
end

step 代金を頼む
  say 受付が注文を受け、会計に代金を頼む。
  受付 -> 会計: 代金を頼む

step 出荷に回す
  say 代金が払われたら、会計が出荷に回す。
  会計 -> 出荷: 送ってよい
`,me=`architecture Connect the shop and the warehouse

group shopSide as Shop [note: takes orders, color: blue, icon: cart]
  box desk as Order desk [note: takes the order, icon: app]
  box till as Till [note: takes the payment, icon: card]
end

group warehouseSide as Warehouse [note: sends goods, color: green, icon: box]
  box shipping as Shipping [note: sends the goods, icon: truck]
end

step Ask for payment
  say The order desk takes the order and asks the till for the payment.
  desk -> till: ask for payment

step Pass to shipping
  say Once the payment is in, the till passes the order to shipping.
  till -> shipping: ready to send
`,ue=`architecture 注文を倉庫へ回す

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
`,be=`architecture Pass orders to the warehouse

group shopSide as Shop [note: takes orders, color: blue, icon: cart]
  box desk as Order desk [note: takes the order, icon: app]
end

group warehouseSide as Warehouse [note: sends goods, color: green, icon: box]
  box shipping as Shipping [note: sends the goods, icon: truck]
end

step Pass to shipping
  say
    The order desk passes two order numbers to shipping at once.
    Shipping sends the goods in the order the numbers arrived.
  desk -> shipping: ready to send [tag: "#42, #43"]
`,ge=`sankey お小遣いの使い道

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
`,fe=`sankey Where the pocket money goes

box pay as Pocket money 10,000 yen [color: slate]
box food as Food [color: amber]
box save as Savings [color: green]
box fun as Fun [color: rose]

step Get it
  say A month of pocket money is 10,000 yen.

step Food
  say Half of it, 5,000 yen, goes to food.
  pay -> food: 5,000 yen

step The rest
  say Save 3,000 yen and spend 2,000 yen on fun.
  pay -> save: 3,000 yen
  pay -> fun: 2,000 yen
`,we=`sequence

ブラウザ -> アプリ: ログインを押す
アプリ -> 認可: 認可のページへ送る
認可 -> ブラウザ: ログインのページを返す
`,ye=`sequence

browser -> app: Press sign in
app -> auth: Send to the sign-in page
auth -> browser: Return the sign-in page
`,xe=`sequence ログインを頼む

box ブラウザ as 利用者のブラウザ [note: 利用者が操作する]
box アプリ [note: ログインを頼む側]

step ログインを押す
  say 利用者がアプリのログインを押す。
  ブラウザ -> アプリ: GET /login
`,ke=`sequence Ask to sign in

box browser as User's browser [note: operated by the user]
box app as App [note: asks for sign-in]

step Press sign in
  say The user presses the app's sign-in button.
  browser -> app: GET /login
`,_e=`state 注文が届くまでの状態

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
`,ve=`state States of an order until it arrives

box awaiting as Awaiting payment [note: Waits for funds, color: amber, icon: clock]
box shipped as Shipped [note: With the carrier, color: violet, icon: truck]
box delivered as Delivered [note: Handed over, color: blue, icon: check]
box cancelled as Cancelled [note: Payment returned, color: rose, icon: x]

awaiting -> cancelled: Cancel
cancelled -> finish

step Place the order
  say Confirming the order starts it at Awaiting payment.
  start -> awaiting: Place order [tag: #1042]

step Ship
  say Once the payment clears, the goods go out and the order moves to Shipped.
  awaiting -> shipped: Ship [tag: #1042]

step Arrive
  say The goods arrive, the order moves to Delivered, and it closes.
  shipped -> delivered: Receive [tag: #1042]
  delivered -> finish: Close the order [tag: #1042]
`,Te=`sequence 代金を払う

box 客 [note: 払う人, color: slate, icon: user]
box 決済 [note: 代金を受け取る, color: violet, icon: card]

step 支払いを頼む
  say
    客がカードで 1200 円を払う。
    決済はカードの持ち主を確かめてから受け取る。
  code pay(1200)
  客 -> 決済: 1200 円払う
  act 決済: 持ち主を確かめる

step 受け取る
  say 決済が代金を受け取り、受け取ったと記す。
  note 決済: 受け取った
`,Ae=`sequence Pay for the order

box customer as Customer [note: pays, color: slate, icon: user]
box payment as Payment [note: takes the money, color: violet, icon: card]

step Ask to pay
  say
    The customer pays 1200 yen by card.
    The payment service checks the card holder before it takes the money.
  code pay(1200)
  customer -> payment: pay 1200 yen
  act payment: check the card holder

step Take the money
  say The payment service takes the money and marks it as received.
  note payment: received
`,Se=`architecture 注文の状態を追う

box app as 注文の画面 [icon: smartphone]
box shop as 靴の店 [main, icon: store]
box ware as 倉庫 [icon: package]

strip 注文: 番号, 状態

step 注文する
  say 店が注文を受けて、番号を振る。
  app -> shop: 注文する
  set 番号: 42
  set 状態: 受付
step 送る
  say 倉庫が靴を送ると、状態が替わる。
  shop -> ware: 靴を頼む
  set 状態: 発送済み [tag: 今日]
`,Oe=`architecture Follow the state of an order

box app as Order page [icon: smartphone]
box shop as Shoe shop [main, icon: store]
box ware as Warehouse [icon: package]

strip Order: Number, State

step Order
  say The shop takes the order and gives it a number.
  app -> shop: place an order
  set Number: 42
  set State: received
step Ship
  say The state changes when the warehouse ships the shoes.
  shop -> ware: ask for shoes
  set State: shipped [tag: today]
`,Ce=`time 注文してから靴が届くまで

scale 日目 1d 6 [from: 1]
row 今どこかを知らせる [color: blue, empty: 0]
task check as 支払いを確かめる 0
task pack as 箱に詰める 1
task road as 運ぶ 2-3 [color: green]
point 届く at 4

step 運ぶ
  say 3日目に店を出て、4日目まで運ぶ。
  now -> 3
step 届く
  say 注文から5日目に家へ届く。
  now -> 4
  note 届く: 家に届く
  span 0-4: 5日で届く
`,We=`time From order to doorstep

scale day 1d 6 [from: 1]
row tracking [color: blue, empty: 0]
task check as Check the payment 0
task pack as Box the shoes 1
task road as On the road 2-3 [color: green]
point home at 4

step On the road
  say The shoes leave the shop on day 3 and travel until day 4.
  now -> 3
step Arrive
  say They arrive on day 5.
  now -> 4
  note home: delivered
  span 0-4: five days in all
`,Pe=`tree 取引が含まれることを確かめる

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
`,De=`tree Proving a transaction is included

step Hash each transaction
  say Compute a value from each of the 4 transactions. These values become the leaves.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]
  leaf tx3 [hash: c41d]
  leaf tx4 [hash: e5f8]

step Pair them up
  say Join neighbouring values two at a time and hash again. Two parents appear.
  node 1to2 of tx1, tx2 [hash: 7a21]
  node 3to4 of tx3, tx4 [hash: b9e4]

step The root appears
  say Joining the last two gives one root that sums up every transaction.
  node root of 1to2, 3to4 [hash: e71c]

step Climb from tx3 to the root
  say Take the neighbouring value at each level and climb. The root comes out without reading tx1 or tx2.
  tx3 -> 3to4 [tag: c41d]
  tx4 -> 3to4 [tag: e5f8]
  3to4 -> root [tag: b9e4]
  1to2 -> root [tag: 7a21]
`,Me=`try トランザクションがブロックに入るまで

route ノードの網: あなた - node-1 - 作る人, あなた - node-2 - node-3 - 作る人 [from: あなた, to: 作る人]
queue メモリプール [order: 手数料]
chain 機械の列 [edit: 量]
ask 送り手, 宛先, 量, 手数料 [into: メモリプール, via: ノードの網]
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
`,qe=`try How a transaction gets into a block

route Network: You - node-1 - Builder, You - node-2 - node-3 - Builder [from: You, to: Builder]
queue Mempool [order: Fee]
chain Chain [edit: Amount]
ask Sender, To, Amount, Fee [into: Mempool, via: Network]
press Build [from: Mempool, into: Chain, take: 2]

item tx1 [To: Carol, Amount: 3, Fee: 7]
item tx2 [To: Dave, Amount: 5, Fee: 5]
item tx3 [To: Erin, Amount: 2, Fee: 4]

step Transactions wait in line
  say Transactions in the mempool line up from the highest fee.
  line Chain: tx1
  line Mempool: tx2, tx3

step You send one
  say Your transaction crosses the network to the builder.
  ask You, Bob, 5, 12

step The builder makes a block
  say The two highest fees go into block 2, which holds block 1's hash as prev.
  press Build
`,Ee=`venn 朝と夜に走る人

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
`,Le=`venn People who run in the morning and at night

item morning as Run in the morning
item night as Run at night

step Morning
  say 30 people run in the morning.
  set morning: 30

step Night and both
  say 20 people run at night, and 5 of them also run in the morning.
  set night: 20
  set morning & night: 5

step Neither
  say 12 people run at neither time.
  set none: 12
`,Ie={ja:{chapters:{start:"はじめに",write:"記法",tools:"ツールで使う"},sections:{start:"5分で始める",short:"短い書き方",rules:"4つのルール",boxes:"箱",edges:"矢印と線",regions:"グループ",layout:"配置",about:"押すと開く説明",steps:"ステップ",strip:"値の変化",carry:"線の上を動くもの",json:"JSON",html:"HTML",place:"ページに置く",embed:"ほかのツールに組み込む",export:"ファイルに書き出す",line:"線の描き方",extend:"ブロックを追加する",migrate:"古い記法から書き直す"},contents:"目次",lines:["書き方","意味"],more:"ほかの書き方",shapes:"形を選ぶ",editor:"エディタで開く",samples:e=>`${e}の見本をもっと見る →`,embedding:"組み込んだページの見本を見る →",details:"詳しい仕様を読む",previous:"前へ",next:"次へ"},en:{chapters:{start:"Start here",write:"Writing",tools:"Using it elsewhere"},sections:{start:"Your first diagram",short:"The short form",rules:"The four rules",boxes:"Boxes",edges:"Arrows",regions:"Regions",layout:"Layout",about:"Details on press",steps:"Steps",strip:"Values that change",carry:"What travels",json:"JSON",html:"HTML",place:"Placing on a page",embed:"Embedding in other tools",export:"Exporting",line:"How lines are drawn",extend:"Adding blocks",migrate:"Rewriting the old form"},contents:"Contents",lines:["You write","You get"],more:"Other things you can write",shapes:"Pick a shape",editor:"Open in the editor",samples:e=>`More samples: ${e} →`,embedding:"See the embedded samples →",details:"Read the finer rules",previous:"Previous",next:"Next"}},Re=Object.assign({"./examples/about.dragon":P,"./examples/about.en.dragon":D,"./examples/boxes.dragon":M,"./examples/boxes.en.dragon":q,"./examples/cards.dragon":E,"./examples/cards.en.dragon":L,"./examples/carry.dragon":I,"./examples/carry.en.dragon":R,"./examples/cycle.dragon":j,"./examples/cycle.en.dragon":F,"./examples/edges.dragon":B,"./examples/edges.en.dragon":H,"./examples/er.dragon":U,"./examples/er.en.dragon":N,"./examples/extend.dragon":G,"./examples/extend.en.dragon":Y,"./examples/flow.dragon":J,"./examples/flow.en.dragon":z,"./examples/git.dragon":$,"./examples/git.en.dragon":K,"./examples/html.en.html":V,"./examples/html.html":X,"./examples/json.en.json":Q,"./examples/json.json":Z,"./examples/layout.dragon":ee,"./examples/layout.en.dragon":ne,"./examples/line.dragon":te,"./examples/line.en.dragon":oe,"./examples/lineup.dragon":ae,"./examples/lineup.en.dragon":se,"./examples/matrix.dragon":re,"./examples/matrix.en.dragon":ie,"./examples/mind.dragon":he,"./examples/mind.en.dragon":de,"./examples/pipe.dragon":le,"./examples/pipe.en.dragon":pe,"./examples/regions.dragon":ce,"./examples/regions.en.dragon":me,"./examples/rules.dragon":ue,"./examples/rules.en.dragon":be,"./examples/sankey.dragon":ge,"./examples/sankey.en.dragon":fe,"./examples/short.dragon":we,"./examples/short.en.dragon":ye,"./examples/start.dragon":xe,"./examples/start.en.dragon":ke,"./examples/state.dragon":_e,"./examples/state.en.dragon":ve,"./examples/steps.dragon":Te,"./examples/steps.en.dragon":Ae,"./examples/strip.dragon":Se,"./examples/strip.en.dragon":Oe,"./examples/time.dragon":Ce,"./examples/time.en.dragon":We,"./examples/tree.dragon":Pe,"./examples/tree.en.dragon":De,"./examples/try.dragon":Me,"./examples/try.en.dragon":qe,"./examples/venn.dragon":Ee,"./examples/venn.en.dragon":Le}),je={architecture:{ja:_,en:k},sequence:{ja:x,en:y}},i=e=>e in d?d[e]:void 0;function c(e,n){const o=i(e)?.example;if(o!==void 0)return w(o,n)?.trimEnd();const t=je[e]?.[n];return t!==void 0?t.trimEnd():Re[`./examples/${e}${n==="en"?".en":""}.${e==="json"?"json":e==="html"?"html":"dragon"}`]?.trimEnd()}function m(e,n){const o=S(e);return o===void 0?Ie[n].sections[e]:f[n].shelf.kinds[o]}function u(e,n){const o=n==="ja"?0:1,t=c(e,n);return t===void 0?[]:(i(e)?.lines??[]).flatMap(([a,...s])=>{const r=W(t,a);return r===void 0?[]:[{code:r,text:s[o]??""}]})}function b(e,n){const o=n==="ja"?0:1;return(i(e)?.more??[]).map(([t,...a])=>({code:t.split("|")[o]??t,text:a[o]??""}))}function Fe(e,n){const o=n==="ja"?0:1;return[...e===void 0?[]:[h(e)],...p].map(a=>({id:a,title:m(a,n),rows:[...u(a,n),...b(a,n),...(i(a)?.shapes??[]).map(([s,,...r])=>({code:s,text:r[o]??""}))]}))}const Ue=Object.freeze(Object.defineProperty({__proto__:null,exampleOf:c,guideOf:i,lineRows:u,moreRows:b,shelfSections:Fe,titleOf:m},Symbol.toStringTag,{value:"Module"}));export{He as C,Ie as D,v as T,Ue as a,c as e,i as g,S as k,u as l,b as m,m as t};
