/**
 * 使い方の頁の早見。節ごとに、書く行と図に出る物を短い表で見せる。
 *
 * 行の見本は手で写さず、その節の見本の記法から選ぶ。`lines` の1つめは選ぶ語で、その語で始まる最初の行が表に出る。
 * 言葉は `[日本語, 英語]` の組で持つ。長い決まりは `content.ts` が持ち、早見の下に畳んで置く。
 */
import type { Diagram } from "@cardenelabs/dragon/light";

import type { ExampleKey } from "../examples";
import {
  GROUP_NAMES,
  KIND_GROUPS,
  type KindGroup,
  type KindSection,
  kindSection,
} from "../kind-groups";

export type Kind = Diagram["kind"];
/** `[日本語, 英語]` */
type Words = readonly [string, string];
/** `[見本の行を選ぶ語, 日本語, 英語]`。語の書き方は `pickLine` が決める */
type Line = readonly [string, string, string];
/** `[書く字, 日本語, 英語]`。見本に無い書き方。字が言葉で替わる時は `日本語|英語` と書く */
type More = readonly [string, string, string];
/** `[書く字, 絵にする見本, 日本語, 英語]` */
type Shape = readonly [string, ExampleKey, string, string];

export interface Guide {
  lead: Words;
  lines: readonly Line[];
  more?: readonly More[];
  shapes?: readonly Shape[];
  /** カタログの見本を使う節。書かない節は `examples/` の file を使う */
  example?: ExampleKey;
}

/** 記法の共通の書き方の節 */
export const WRITE_SECTIONS = [
  "boxes",
  "edges",
  "regions",
  "layout",
  "about",
  "steps",
  "strip",
  "carry",
] as const;
/** 道具から使う節 */
export const TOOL_SECTIONS = [
  "json",
  "html",
  "place",
  "embed",
  "export",
  "line",
  "extend",
  "migrate",
] as const;
export const START_SECTIONS = ["start", "short", "rules"] as const;

export type GuideSection =
  | (typeof START_SECTIONS)[number]
  | (typeof WRITE_SECTIONS)[number]
  | KindSection
  | (typeof TOOL_SECTIONS)[number];

export type Chapter =
  | { id: "start" | "write" | "tools"; sections: readonly GuideSection[] }
  | { id: KindGroup; sections: readonly GuideSection[] };

/** 目次の並び。図の種類はカタログと同じ6つの組に分ける */
export const CHAPTERS: readonly Chapter[] = [
  { id: "start", sections: START_SECTIONS },
  { id: "write", sections: WRITE_SECTIONS },
  ...GROUP_NAMES.map((id) => ({ id, sections: KIND_GROUPS[id].map(kindSection) })),
  { id: "tools", sections: TOOL_SECTIONS },
];

/** 節の名札から図の種類を引く。図の種類の節でなければ `undefined` */
const KIND_OF = new Map<string, Kind>(
  Object.values(KIND_GROUPS).flatMap((kinds) =>
    kinds.map((kind) => [kindSection(kind), kind] as const),
  ),
);
export const kindOfSection = (id: GuideSection): Kind | undefined => KIND_OF.get(id);

const ICON: Words = [
  "`icon`で箱にアイコンが付きます。`main`を付けた箱は主役になり、面が緑になります。",
  "`icon` draws a picture in the box. `main` marks the lead and fills it green.",
];

export const GUIDES: Record<
  Exclude<GuideSection, "place" | "embed" | "export" | "extend" | "migrate">,
  Guide
> = {
  // ── はじめに ──
  start: {
    lead: [
      "4種類の行を書くだけで、図が1枚できます。",
      "Four kinds of lines are enough to make one diagram.",
    ],
    lines: [
      [
        "sequence",
        "最初の行に、図の種類とタイトルを書きます。",
        "The first line gives the kind of diagram and its title.",
      ],
      [
        "box",
        "図に登場するものを1行に1つ書きます。`as`の後ろが、図に表示される名前です。",
        "Write one thing per line. The name after `as` appears in the diagram.",
      ],
      [
        "step",
        "ここから1つのステップが始まります。動画に書き出すと、1ステップずつ進みます。",
        "A step starts here. Each step is one scene in an exported video.",
      ],
      ["say", "そのステップで何が起きるかを文で書きます。", "Say in a sentence what happens in this step."],
      [
        "~->",
        "左から右へ矢印を引きます。`:`の後ろが矢印の名前です。",
        "Draws an arrow from left to right. The text after `:` names it.",
      ],
    ],
  },
  short: {
    lead: [
      "箱もステップも書かずに、矢印だけで描けます。",
      "Arrows alone are enough. You can leave out boxes and steps.",
    ],
    lines: [
      ["sequence", "タイトルは省略できます。", "The title is optional."],
      [
        "~->",
        "名前が出た順に箱ができ、矢印1本が1つのステップになります。",
        "Boxes appear in the order their names come up, and each arrow is one step.",
      ],
    ],
  },
  rules: {
    lead: ["どの行も、4つのルールだけで読めます。", "Four rules are enough to read any line."],
    lines: [],
  },

  // ── 共通の書き方 ──
  boxes: {
    lead: [
      "箱は、図に登場するものです。名前、説明、アイコン、色を1行で書きます。",
      "A box is a thing in the diagram. One line gives its name, note, picture, and color.",
    ],
    lines: [
      [
        "~ as ",
        "`as`の後ろに、図に表示する名前を書きます。省略すると、IDがそのまま名前になります。",
        "The name after `as` appears in the diagram. Without it, the id is the name.",
      ],
    ],
    more: [
      [
        "[note: 注文する人]|[note: places orders]",
        "名前の下に小さく表示される説明です。",
        "A small caption under the name.",
      ],
      [
        "[icon: user]",
        "箱の中のアイコンです。`tabler:truck`のように、名前で選ぶアイコンも使えます。",
        "The picture in the box. Named icons such as `tabler:truck` work too.",
      ],
      [
        "[color: green]",
        "箱の面の色です。`green` `blue` `amber` `rose` `slate` `violet`から選びます。",
        "The fill color. Pick `green`, `blue`, `amber`, `rose`, `slate`, or `violet`.",
      ],
      ["[main]", "主役の箱です。面が緑になります。", "Marks the lead box and fills it green."],
    ],
  },
  edges: {
    lead: [
      "箱と箱を`->`で結びます。向き、名前、線の形を同じ行に書きます。",
      "Join two boxes with `->`. The same line sets the direction, the name, and the style.",
    ],
    lines: [
      [
        "~->",
        "左の箱から右の箱へ矢印を引きます。",
        "Draws an arrow from the left box to the right one.",
      ],
      ["act", "箱の中で行う処理を書きます。", "Work done inside a box."],
    ],
    more: [
      [
        "[async]",
        "構成図で、返事を待たない線です。破線になります。",
        "In an architecture diagram, a line that does not wait for a reply. Drawn dashed.",
      ],
      [
        "[main]",
        "構成図で、特に大事な線です。太く目立つ線で描きます。",
        "In an architecture diagram, an important line, drawn to stand out.",
      ],
      [
        "[side: below]",
        "名前を線の下に置きます。`above` `left` `right`も書けます。",
        "Puts the name below the line. `above`, `left`, and `right` work too.",
      ],
      [
        "[tag: #42]",
        "線の上を動くタグに表示する文字です。",
        "The text on the card that travels along the line.",
      ],
    ],
  },
  regions: {
    lead: [
      "`group`と`end`で囲んだ箱を、1つのグループにまとめます。",
      "Boxes between `group` and `end` sit together in one region.",
    ],
    lines: [
      [
        "group",
        "グループの始まりです。名前、説明、色、アイコンを書けます。",
        "Starts a region. It can have a name, a note, a color, and a picture.",
      ],
      ["box", "グループの中の箱です。", "A box in the region."],
      ["end", "グループの終わりです。", "Ends the region."],
    ],
  },
  layout: {
    lead: [
      "何も書かなければ、配置はdragonが決めます。動かしたい所だけを書き足します。",
      "Leave it out and dragon places everything. Add a line only for what you want to move.",
    ],
    lines: [
      ["row", "1行分の並びです。`-`は空きになります。", "One row of boxes. `-` leaves a gap."],
      ["gap", "箱と箱の間隔です。", "The space between boxes."],
      ["[size:", "箱の幅と高さです。", "The width and height of a box."],
      ["~out:", "線が出る辺と入る辺です。", "The side a line leaves from and the side it enters."],
    ],
    more: [
      [
        "[move: down 60]",
        "その箱だけを下へ60動かします。`up` `left` `right`も書けます。",
        "Moves only this box down by 60. `up`, `left`, and `right` work too.",
      ],
      [
        "[pad: 40]",
        "グループの内側の余白です。`group`の行に書きます。",
        "The padding inside a region, on its `group` line.",
      ],
      [
        "[via: left ware]",
        "指定した箱の左を、線が通ります。",
        "Runs the line past the left of the named box.",
      ],
      ["[side: above]", "線の名前を置く側です。", "The side of the line its name sits on."],
      [
        "[along: 20%]",
        "線の名前を、始点から20%の位置に置きます。",
        "Puts the name 20% of the way along the line.",
      ],
    ],
  },
  about: {
    lead: [
      "箱や線を押した時に開く説明を書きます。図の上には表示されないので、長くてもかまいません。",
      "Write what opens when a box or a line is pressed. It stays off the diagram, so it can be long.",
    ],
    lines: [
      ["about", "押した時に、役割として表示される文です。", "The text shown as the role when pressed."],
      [
        "info",
        "名前を付けた項目を追加します。値を`,`で区切ると、タグが並びます。",
        "Adds a named entry. Values separated by `,` become tags.",
      ],
      [
        "~->ware:",
        "線の説明です。2つのIDを`->`でつないで書きます。",
        "Describes a line. Join the two ids with `->`.",
      ],
      [
        "menu",
        "説明を表示する場所です。省略すると、図の外に表示されます。",
        "Where the description opens. Without it, it opens beside the diagram.",
      ],
    ],
    more: [
      ["menu: right", "図の外の右側に表示します。", "Opens to the right of the diagram."],
      ["menu: inside", "図の中に重ねて表示します。", "Opens over the diagram."],
      ["menu: below", "図の下に表示します。", "Opens below the diagram."],
    ],
  },
  steps: {
    lead: [
      "`step`から次の`step`までが1つのステップです。エディタで再生すると、ステップの順に線が光ります。",
      "Everything from one `step` to the next is one step. Press Play in the editor and lines light up step by step.",
    ],
    lines: [
      ["step", "ステップのタイトルです。", "The title of the step."],
      [
        "say",
        "ステップの説明です。下の行に字下げして続けると、長く書けます。",
        "What happens. Indent the lines below to write more.",
      ],
      ["code", "そのステップで実行するコマンドや、呼び出す関数の名前です。", "A command or a call made in this step."],
      [
        "note",
        "箱の下の小さな文字を、このステップから書き換えます。",
        "Changes the caption under a box from this step on.",
      ],
    ],
  },
  strip: {
    lead: [
      "ステップごとに変わる値を書きます。箱を押すと、値がどう変わったかが表示されます。",
      "Write values that change from step to step. Press a box to see how they changed.",
    ],
    lines: [
      [
        "strip",
        "値の一覧のタイトルと、項目の名前です。",
        "A title for the values, and the name of each field.",
      ],
      ["set", "そのステップで項目に入る値です。", "The value a field takes in this step."],
      ["~[tag:", "値の横にタグを付けます。", "Adds a tag beside the value."],
    ],
  },
  carry: {
    lead: [
      "線の上を、手紙やコインが動きます。何が届くのかを絵で見せます。",
      "Letters and coins travel along the lines, so readers see what arrives.",
    ],
    lines: [
      ["~->", "何も書かなければ、手紙が動きます。", "With nothing written, a letter travels."],
      ["[tag:", "文字を書いたタグが動きます。", "Writes text on the card that travels."],
      ["~coin", "コインが動きます。お金の動きを表す時に使います。", "Carries money."],
      ["~none", "何も動かさず、線だけを引きます。", "Carries nothing and only draws the line."],
    ],
  },

  // ── 図の種類 ──
  architecture: {
    lead: [
      "構成要素を箱で置き、その間の流れを矢印で書きます。",
      "Place the parts as boxes and draw what flows between them as arrows.",
    ],
    lines: [
      ["box", ...ICON],
      [
        "row",
        "箱の並びです。`-`は空きになります。省略すると、dragonが決めます。",
        "The order of the boxes. `-` is a gap. Without it, dragon decides.",
      ],
      ["about", "箱を押した時に表示される説明です。", "The text shown when the box is pressed."],
      [
        "step",
        "流れの区切りです。線の番号は、ステップの番号になります。",
        "A stage of the flow. Lines carry the number of their step.",
      ],
      ["~->", "箱から箱への流れです。", "What flows from one box to another."],
    ],
    more: [
      [
        "group shop as 店の中 … end|group shop as In the shop … end",
        "箱をグループにまとめます。",
        "Groups boxes into a region.",
      ],
      [
        "[shape: layers]",
        "グループを横長の層にして積み重ねます。最初の行に書きます。",
        "Stacks the regions as wide layers. Write it on the first line.",
      ],
    ],
  },
  pipe: {
    lead: [
      "だれがいくら持ち、いくら動いたかを書くと、残りの額は自動で計算されます。",
      "Write who holds how much and what moves. The balances are worked out for you.",
    ],
    lines: [
      [
        "box",
        "お金を持つ人や、お金を動かす仕組みです。",
        "A person who holds money, or a system that moves it.",
      ],
      ["hold", "始めに持っている額です。", "The amount held at the start."],
      [
        "~->",
        "処理の呼び出しです。`[value: 1 ETH]`で、一緒に渡す額を書けます。",
        "A request. `[value: 1 ETH]` sends money along with it.",
      ],
      ["check", "先へ進んでよいかを確かめます。", "Checks whether to go on."],
      ["calc", "渡す額を計算します。", "Works out an amount."],
      [
        "move",
        "お金を動かします。減る側と増える側の額が変わります。",
        "Moves money. Both balances change.",
      ],
      ["return", "呼び出された側が返す値です。", "The value sent back."],
    ],
    more: [
      [
        "layout across",
        "人を横に並べます。省略すると、縦に並びます。",
        "Lines the people up side by side. The default is top to bottom.",
      ],
      [
        "numbers side",
        "動いた額を、箱の横のラベルに表示します。",
        "Shows the amounts moved as tags beside the boxes.",
      ],
    ],
  },
  layers: {
    example: "page-layers",
    lead: [
      "上の層から順に`box`を書くと、下の層が上の層を支える図になります。",
      "Write the `box` lines from the top down. Each layer holds up the one above.",
    ],
    lines: [
      [
        "box",
        "1つの層です。書いた順に上から積まれます。",
        "One layer. Layers stack from the top in the order written.",
      ],
      ["[color:", "色を付けると、その層が目立ちます。", "A color makes that layer stand out."],
      ["about", "層を押した時に表示される説明です。", "The text shown when the layer is pressed."],
      [
        "info",
        "項目を追加します。`技術`の項目は、層の右にもタグで並びます。",
        "Adds entries. The `Technology` entry also shows as tags at the right of the layer.",
      ],
    ],
  },
  flow: {
    lead: [
      "問いを`choice`で書き、答えを矢印の名前にします。",
      "Write questions as `choice` and put the answers on the arrows.",
    ],
    lines: [
      [
        "box",
        "行う手順です。`[color: blue]`はうまくいく終わり、`[color: rose]`は断る終わりを表します。",
        "Something to do. `[color: blue]` is a good ending and `[color: rose]` a refusal.",
      ],
      ["choice", "問いです。黄色の箱になります。", "A question, drawn in yellow."],
      [
        "~: いいえ|~: No",
        "最初のステップより前に書いた矢印は、今回は通らない道として破線になります。",
        "An arrow written before the first step is a path not taken, drawn dashed.",
      ],
      ["~: はい|~: Yes", "答えを矢印の名前に書きます。", "Write the answer as the name of the arrow."],
    ],
    more: [
      ["start -> form", "始まりの印から矢印を引きます。", "Draws an arrow from the start mark."],
      ["send -> finish", "終わりの印へ矢印を引きます。", "Draws an arrow to the end mark."],
    ],
  },
  sequence: {
    lead: [
      "登場する人や物を左から並べ、やり取りを上から順に書きます。",
      "Line up who takes part from left to right, then write the messages from top to bottom.",
    ],
    lines: [
      ["box", "書いた順に、左から並びます。", "Boxes line up from the left in the order written."],
      ["~->", "依頼の矢印は実線になります。", "A request is a solid line."],
      [
        "~db -> api",
        "返事の矢印は破線になります。依頼と逆の向きに書くと、返事として描かれます。",
        "A reply is dashed. Write the reverse of a request and it is drawn as the reply.",
      ],
      ["about", "押した時に表示される説明です。", "The text shown when pressed."],
    ],
    more: [
      [
        "act api: 会員を探す|act api: look up the member",
        "その箱の中で行う処理です。",
        "Work done inside the box.",
      ],
      [
        "strip ログイン: 状態|strip Login: State",
        "ステップごとに変わる値の一覧です。",
        "A strip of values that change by step.",
      ],
    ],
  },
  state: {
    lead: [
      "状態を箱で書き、何が起きるとどこへ移るかを矢印で書きます。",
      "Write the states as boxes and what moves one to the next as arrows.",
    ],
    lines: [
      ["box", "1つの状態です。", "One state."],
      [
        "[color: blue",
        "うまく終わる状態です。`rose`は止まる状態、`amber`は待つ状態を表します。",
        "A good ending. `rose` is a stop and `amber` is waiting.",
      ],
      ["start", "始まりの印から入ります。", "Enters from the start mark."],
      ["~-> finish", "終わりの印へ出ます。", "Leaves to the end mark."],
      ["[tag:", "移る時に動くタグを付けます。", "Puts a tag on what moves."],
    ],
  },
  "step-diagram": {
    example: "return-steps",
    lead: [
      "始めから終わりまでの手順を、一本道に並べます。",
      "Lines up a procedure from start to finish as one path.",
    ],
    lines: [
      ["box", "1つの手順です。名前と短い説明を書きます。", "One stage, with a name and a short note."],
      [
        "[color:",
        "最後の箱に色を付けると、ゴールが分かりやすくなります。",
        "Color the last box to show where the path ends.",
      ],
      ["step", "手順のまとまりです。", "A group of stages."],
      ["~->", "次の手順へ進みます。", "Goes on to the next stage."],
    ],
  },
  cycle: {
    lead: [
      "最後の箱から最初の箱へ矢印を戻すと、輪になります。",
      "Point the last box back to the first and it becomes a loop.",
    ],
    lines: [
      ["box", "輪の上の1つの仕事です。", "One task on the loop."],
      ["~->", "次の仕事へ進みます。", "Goes round to the next task."],
      ["strip", "1周ごとに変わる値の一覧です。", "A strip of values that change each round."],
      ["set", "そのステップの値です。", "The value in this step."],
    ],
    more: [
      [
        "[shape: ring]",
        "丸い輪にします。最初の行に書きます。",
        "Draws a round ring. Write it on the first line.",
      ],
    ],
    shapes: [
      [
        "[shape: band]",
        "farm-year",
        "1周を1本の帯にして、左から並べます。",
        "Lays each round out as a band from left to right.",
      ],
      [
        "[shape: clock]",
        "focus-clock",
        "長さを`time`で書き、時計の文字盤に置きます。",
        "Write lengths with `time` and set them on a clock face.",
      ],
    ],
  },
  git: {
    lead: [
      "ブランチを先に並べ、ステップの中でコミットを積みます。",
      "List the branches first, then add commits inside the steps.",
    ],
    lines: [
      [
        "branch",
        "1本のブランチです。書いた順に上から並びます。",
        "One branch. Branches stack in the order written.",
      ],
      ["commit", "ブランチにコミットを積みます。", "Adds a commit to a branch."],
      ["~ from ", "コミットからブランチを切ります。", "Cuts a branch from a commit."],
      ["~ main merge ", "ほかのブランチをマージします。", "Merges another branch in."],
      ["~ copy ", "コミットを別のブランチに当て直します。", "Replays a commit."],
    ],
  },
  er: {
    lead: [
      "テーブルごとに列を並べ、`ref`でどの列につながるかを書きます。",
      "List the columns of each table and join them with `ref`.",
    ],
    lines: [
      ["table", "1つのテーブルです。", "One table."],
      [
        "[key",
        "行を見分ける列です。鍵の印が付きます。",
        "The column that identifies a row. It gets a key mark.",
      ],
      ["field", "列の名前と、値の例です。", "A column name and a sample value."],
      [
        "[ref:",
        "ほかのテーブルの列につなぎます。テーブルの間に線が引かれます。",
        "Joins a column of another table. A line connects the tables.",
      ],
      ["pick", "そのステップで注目する列を光らせます。", "Lights up the column looked at in this step."],
    ],
  },
  mind: {
    lead: [
      "真ん中にテーマを1つ置き、`of`で枝を広げます。",
      "Put one word in the middle, then grow branches with `of`.",
    ],
    lines: [
      ["idea", "真ん中に置くテーマです。", "The word in the middle."],
      [
        "~ of menu",
        "真ん中から出る枝です。枝ごとに色が変わります。",
        "A branch from the middle. Each branch gets its own color.",
      ],
      ["~ of drink", "枝の先に、さらに考えを広げます。", "Grows further from that branch."],
    ],
  },
  tree: {
    example: "org-chart",
    lead: [
      "組織図、サイトのページ構成、マークルツリーなど、親から子へ枝分かれする構造を描きます。",
      "Draw what branches from parent to child, such as an organization chart, a site map, or a Merkle tree.",
    ],
    lines: [
      ["node ceo", "いちばん上の箱です。", "The top box."],
      ["node sales", "`ceo`の下に付く箱です。", "A box under `ceo`."],
    ],
    more: [
      ["leaf proof", "証明に使う、いちばん下の箱です。", "A leaf at the bottom of a proof tree."],
      [
        "node root of proof",
        "先に書いた`proof`をまとめる親です。",
        "A parent that gathers the previously declared `proof`.",
      ],
    ],
  },
  match: {
    example: "ask-match",
    lead: [
      "左と右を`group`で1つずつ作り、対応するものどうしを線で結びます。",
      "Make one `group` for each side, then join the ones that match.",
    ],
    lines: [
      [
        "group",
        "片方の列です。2つ書くと、左と右になります。",
        "One column. Two groups become left and right.",
      ],
      ["box", "列に並ぶ項目です。", "An item in the column."],
      [
        "~->",
        "対応する相手へ線を引きます。線の色は相手ごとに変わります。",
        "Joins an item to its match. The color follows the match.",
      ],
    ],
  },
  net: {
    example: "buy-net",
    lead: [
      "つながりの強さを、線の名前に数で書きます。",
      "Write how strong each link is as a number on the line.",
    ],
    lines: [
      [
        "box",
        "つながる人や物です。`main`を付けたものが真ん中に来ます。",
        "A thing to connect. The one marked `main` goes in the middle.",
      ],
      [
        "~->",
        "数で始まる名前には、多さを示す印が付きます。",
        "A name that starts with a number gets a mark showing how high it is.",
      ],
    ],
    more: [
      [
        "group care as 手入れの物 … end|group care as Care … end",
        "囲んだ箱が同じ色になり、右上に凡例が表示されます。",
        "Boxes inside share a color, with a key at the top right.",
      ],
    ],
  },
  chart: {
    example: "sales-column",
    lead: [
      "項目を`item`で、数を`set`で書きます。形は最初の行の`shape`で選びます。",
      "Write items with `item` and numbers with `set`. Pick the chart with `shape` on the first line.",
    ],
    lines: [
      ["chart", "タイトル、形、単位です。", "The title, the shape, and the unit."],
      ["item", "1つの項目です。", "One item."],
      [
        "step",
        "折れ線では、ステップのタイトルが横軸の目盛りになります。",
        "In a line chart, step titles become the scale along the bottom.",
      ],
      [
        "set",
        "項目の数です。`,`も単位も付けません。",
        "The number for an item, without commas or a unit.",
      ],
    ],
    more: [
      [
        "[pattern: dots]",
        "棒や面の模様です。`stripes` `dots` `grid` `lines` `none`から選びます。",
        "The pattern on bars and areas. Pick `stripes`, `dots`, `grid`, `lines`, or `none`.",
      ],
      [
        "[in: home]",
        "円グラフで、項目を別の項目の内訳にします。外側にもう1つ輪ができます。",
        "In a donut, makes an item part of another. A second ring appears outside.",
      ],
      [
        "[curve: smooth]",
        "折れ線をなめらかにします。`steps`にすると階段状になります。",
        "Smooths a line chart. `steps` makes it a staircase.",
      ],
      [
        "[axis: zero]",
        "折れ線の縦軸を0から始めます。指定しなければ、値の差が小さい時は最小値の少し下から始まります。",
        "Starts the line chart at zero. Close positive values otherwise start just below the smallest value.",
      ],
      ["[align: left]", "ファネル図を左にそろえます。", "Lines a funnel up on the left."],
    ],
    shapes: [
      [
        "[shape: bar]",
        "sales-bar",
        "横棒グラフです。名前が長い時に向いています。",
        "Horizontal bars, good for long names.",
      ],
      [
        "[shape: column]",
        "sales-column",
        "縦棒グラフです。月や年を並べる時に向いています。",
        "Vertical bars, good for months or years.",
      ],
      [
        "[shape: line]",
        "member-line",
        "折れ線グラフです。時間とともに増えたか減ったかを見せます。",
        "Lines that show a rise or fall over time.",
      ],
      [
        "[shape: donut]",
        "device-donut",
        "円グラフです。全体の中の割合を見せます。",
        "A donut that shows shares of a whole.",
      ],
      [
        "[shape: funnel]",
        "buy-funnel",
        "ファネル図です。段階ごとに減る数を見せます。",
        "A funnel that shows how many are left at each stage.",
      ],
      [
        "[shape: waterfall]",
        "profit-waterfall",
        "ウォーターフォール図です。足し引きして残る額を見せます。",
        "A waterfall that adds and takes away down to what is left.",
      ],
      [
        "[shape: dots]",
        "pay-dots",
        "ドットの図です。100人のうち何人かを、1つずつの点で見せます。",
        "Dots that count people one by one.",
      ],
    ],
  },
  time: {
    lead: [
      "目盛りを決めてから、起きたことをその上に置きます。",
      "Set the scale, then place what happened on it.",
    ],
    lines: [
      [
        "scale",
        "目盛りの名前、1つの長さ、数です。",
        "The name of a unit, its length, and how many there are.",
      ],
      [
        "task",
        "作業の長さを棒で置きます。`2-3`と書くと範囲になります。",
        "Places a task as a bar. `2-3` makes it a range.",
      ],
      [
        "row",
        "目盛りごとに並ぶ印です。`empty`の所は空きになります。",
        "Marks, one per unit. Units in `empty` stay empty.",
      ],
      [
        "point",
        "節目の旗です。ステップの`note`で名前を付けます。",
        "A flag at a milestone. A `note` in a step names it.",
      ],
      ["now", "現在を示す針を、その目盛りまで進めます。", "Moves the hand to that unit."],
      ["span", "始まりから終わりまでの長さを示します。", "Shows the length from start to end."],
    ],
  },
  plan: {
    example: "launch-plan",
    lead: ["作業ごとに、開始日と終了日を書きます。", "Give each task its start and end dates."],
    lines: [
      ["scale", "図の左端と右端の日付です。", "The dates at the left and right edges."],
      [
        "task",
        "1つの作業です。開始日と終了日を書きます。",
        "One task, with its start and end dates.",
      ],
      ["point", "1日だけの節目です。", "A milestone on a single day."],
      ["now", "今日を示す線です。", "The line for today."],
      ["about", "作業を押した時に表示される説明です。", "The text shown when the task is pressed."],
    ],
  },
  sankey: {
    lead: [
      "元から先へ矢印を引き、名前に量を書きます。残りの量は自動で計算されます。",
      "Draw arrows from source to share and write the amount as the name. What is left is worked out.",
    ],
    lines: [
      ["box", "元になるものか、分かれた先です。", "A source, or one of the shares."],
      ["~->", "分かれる先と量です。", "Where it goes and how much."],
    ],
    shapes: [
      [
        "[shape: rows]",
        "day-hours",
        "ステップごとに、全体を横の帯で分けます。",
        "Splits the whole as one bar per step.",
      ],
      [
        "[shape: treemap]",
        "phone-storage",
        "全体の四角を、量に応じた面積で分けます。",
        "Cuts one square into areas by amount.",
      ],
    ],
  },
  sum: {
    example: "price-sum",
    lead: [
      "足す数と引く数を順に書くと、計算式になります。",
      "Write what is added and taken away in order, and it becomes a formula.",
    ],
    lines: [
      ["term", "式の中の1つの数です。", "One number in the formula."],
      ["[op: +", "前の数に足します。", "Adds to what came before."],
      ["[op: −", "前の数から引きます。", "Takes away from what came before."],
      [
        "[op: =",
        "答えです。計算と合わない時は知らせます。",
        "The answer. You are told when it does not match the math.",
      ],
    ],
  },
  scale: {
    example: "stock-scale",
    lead: [
      "範囲を決めて区切り、今の値がどこにあるかを針で見せます。",
      "Set a range, split it into bands, and show where the value is.",
    ],
    lines: [
      ["range", "最小値と最大値です。", "The lowest and highest values."],
      ["band", "名前を付けた区切りです。", "A named band."],
      ["set", "今の値です。", "The current value."],
    ],
  },
  heat: {
    example: "busy-heat",
    lead: [
      "列と行を決めて、交わる所に数を入れます。",
      "Set the columns and rows, then put a number where they cross.",
    ],
    lines: [
      ["column", "1つの列です。", "One column."],
      ["row", "1つの行です。", "One row."],
      [
        "set",
        "`行.列`に数を入れます。多いほど色が濃くなります。",
        "Puts a number at `row.column`. More means deeper color.",
      ],
    ],
  },
  stat: {
    example: "month-stat",
    lead: [
      "大事な数字を1行に1つ書くと、カードになって並びます。",
      "Write one number per line and each becomes a card.",
    ],
    lines: [
      [
        "metric",
        "名前と数字です。`main`を付けた1枚が目立ちます。",
        "A name and a number. The one marked `main` stands out.",
      ],
      [
        "[past:",
        "これまでの数を古い順に書くと、小さな棒グラフが表示されます。",
        "Past numbers, oldest first, become small bars.",
      ],
      ["[note:", "前と比べてどうかを短く書きます。", "A short note on how it compares."],
    ],
  },
  judge: {
    example: "refund-check",
    lead: [
      "条件を`rule`で並べ、合わない所だけを`fail`で書きます。",
      "List the conditions as `rule`, then write `fail` only where one is not met.",
    ],
    lines: [
      [
        "judge",
        "`pass`と`block`で、結果の言葉を決めます。",
        "`pass` and `block` set the words for the result.",
      ],
      ["rule", "1つの条件です。列になります。", "One condition. It becomes a column."],
      [
        "case",
        "判定する対象です。行になります。何も書かなければ、すべての条件を通ります。",
        "Something to judge. It becomes a row and passes unless you write otherwise.",
      ],
      ["fail", "合わなかった条件と、その理由です。", "The condition that was not met, and why."],
      [
        "[stop",
        "そこで打ち切り、後の条件は確かめません。",
        "Stops there and skips the conditions after it.",
      ],
    ],
  },
  matrix: {
    lead: [
      "2つの軸で4つのマスを作り、項目を入れます。",
      "Two axes make four boxes. Put each thing in one.",
    ],
    lines: [
      [
        "axis",
        "軸の名前と、両端の言葉です。1つめが横軸、2つめが縦軸になります。",
        "The name of an axis and the words at its ends. The first is across, the second is up.",
      ],
      ["box", "1つのマスです。左上から順に書きます。", "One quadrant, written from the top left."],
      ["item", "マスに入れる項目です。", "A thing to place."],
      ["line", "どのマスに入るかを書きます。", "Says which quadrant it goes in."],
    ],
    shapes: [
      [
        "[shape: scatter]",
        "feature-scores",
        "`x`と`y`の点数を書き、点で表示します。",
        "Give each item `x` and `y` scores and plot them as dots.",
      ],
    ],
  },
  compare: {
    example: "cart-compare",
    lead: [
      "列を2つ作り、同じ行に前と後の値を書きます。",
      "Make two columns and write both values on the same row.",
    ],
    lines: [
      ["column", "比べる片方です。", "One side of the comparison."],
      ["[color:", "選びたい方に色を付けます。", "Color the side you want to stand out."],
      ["row", "比べる項目と、2つの値です。", "What to compare, and the two values."],
    ],
    shapes: [
      [
        "[shape: side]",
        "rent-compare",
        "2つの案を左右に分けて比べます。",
        "Sets two options side by side.",
      ],
    ],
  },
  table: {
    example: "ship-table",
    lead: [
      "候補を`column`で並べ、比べる項目を`row`で追加します。",
      "List the candidates as `column` and add what to compare as `row`.",
    ],
    lines: [
      ["column", "1つの候補です。", "One candidate."],
      ["[main", "おすすめの候補です。列が緑になります。", "The recommended one. Its column turns green."],
      ["row", "比べる項目と、候補ごとの値です。", "What to compare, and a value for each candidate."],
      ["~はい|~Yes", "`はい`と`いいえ`は、○と×の印になります。", "`Yes` and `No` become marks."],
    ],
  },
  venn: {
    lead: [
      "集合を`item`で書き、重なる数は`&`でつないで書きます。",
      "Write the groups as `item`, and join them with `&` for the overlap.",
    ],
    lines: [
      ["item", "1つの集合です。3つまで書けます。", "One group, up to three."],
      ["set", "集合全体の数です。", "The size of the whole group."],
      ["~ & ", "両方に入る数です。", "How many are in both."],
      ["set none", "どこにも入らない数です。", "How many are in none of them."],
    ],
    shapes: [
      ["[shape: dots]", "wallet-dots", "数えられる点で見せます。", "Shows the counts as dots."],
    ],
  },
  pairs: {
    example: "sql-nosql",
    lead: [
      "2つの側を`side`で作り、同じ役割の要素を`pair`で結びます。",
      "Make two sides with `side`, then join parts with the same job using `pair`.",
    ],
    lines: [
      ["side", "比べる片方です。", "One side."],
      ["part", "その側の要素です。", "A part on that side."],
      ["pair", "同じ役割の2つと、その役割です。", "Two parts with the same job, and what it is."],
      ["differ", "違う所を、左と右の言葉で書きます。", "What differs, in words for each side."],
    ],
  },
  lineup: {
    lead: [
      "担当を`box`で並べ、だれがどこにいるかを`line`で書きます。",
      "List the lanes as `box` and say who is where with `line`.",
    ],
    lines: [
      ["box", "1つの担当です。", "One lane."],
      ["item", "担当へ入る人や仕事です。", "A person or a task that goes in a lane."],
      [
        "line",
        "担当の中にあるものを、順に並べます。ステップが進むと動きます。",
        "What is in the lane, in order. It moves as steps go on.",
      ],
      ["note", "その担当で行ったことです。", "What was done in that lane."],
    ],
    shapes: [
      [
        "[shape: layers]",
        "web-request",
        "担当を層にして、上から下へ進めます。",
        "Turns lanes into layers and passes through them downward.",
      ],
      [
        "[shape: stairs]",
        "video-publish",
        "層を階段状にして、かかった時間を添えます。",
        "Turns layers into stairs with the time each took.",
      ],
      [
        "[shape: stations]",
        "release-flow",
        "1本の線の駅として並べます。",
        "Lays lanes out as stations on one line.",
      ],
    ],
  },
  cards: {
    lead: [
      "だれがどのカードを持つかを`in`で書き、ステップごとに移します。",
      "Say who holds each card with `in`, then move it step by step.",
    ],
    lines: [
      ["box", "カードを持つ人です。", "Someone who holds cards."],
      [
        "item",
        "1枚のカードです。`in`の後ろが持ち主になります。",
        "One card. The name after `in` holds it.",
      ],
      ["~->", "カードを使う人の動きです。", "What someone does with a card."],
      ["refuse", "断られたことと、その理由です。", "A refusal, and why."],
      ["delete", "使い終わったカードを消します。", "Removes a used card."],
    ],
  },
  nest: {
    example: "fee-nest",
    lead: [
      "外側から順に`box`を書き、`in`でどの中に入るかを決めます。",
      "Write each `box` from the outside in, and say what holds it with `in`.",
    ],
    lines: [
      ["box", "一番外側の範囲です。", "The outermost scope."],
      ["[in:", "その範囲の中に入れます。", "Puts it inside that scope."],
      ["[color:", "目立たせたい範囲に色を付けます。", "Color the scope you want to stand out."],
      ["about", "範囲を押した時に表示される説明です。", "The text shown when the scope is pressed."],
    ],
  },
  parts: {
    example: "code-parts",
    lead: [
      "番号や文を1つ書き、何文字目から何文字目かで分けます。",
      "Write one code or sentence, then split it by character position.",
    ],
    lines: [
      ["code", "分ける番号や文です。", "The code or sentence to split."],
      [
        "part",
        "4文字目から6文字目のように、位置と意味を書きます。",
        "The position and the meaning, such as characters 4 to 6.",
      ],
    ],
  },
  stock: {
    example: "coupon-double",
    lead: [
      "在庫を置き場に置き、だれが使うかをステップごとに決めます。",
      "Put what you have in a pool, then decide who uses it step by step.",
    ],
    lines: [
      ["pool", "在庫の置き場です。", "Where things are kept."],
      ["item", "1つの在庫と、その量です。", "One thing and its amount."],
      ["event", "使いたいと依頼する側です。", "A request to use something."],
      ["rule", "使える条件です。", "A condition for using it."],
      ["use", "使うと、置き場から減ります。", "Uses it and takes it out of the pool."],
      ["refuse", "条件に合わず、使えなかったことを示します。", "Refuses the request."],
    ],
    shapes: [
      [
        "[look: zones]",
        "daml-acs",
        "使えるものと使ったものを、分けて見せます。",
        "Shows what is available and what is used apart.",
      ],
      [
        "[shape: chain]",
        "utxo-chain",
        "使って新しくできるものを、鎖のようにつなぎます。",
        "Chains what is used to what it creates.",
      ],
    ],
  },
  try: {
    lead: [
      "読者が値を入れてボタンを押し、結果を試せます。",
      "Readers type values, press buttons, and see the result.",
    ],
    lines: [
      ["ask", "読者が入力する項目です。", "The fields readers fill in."],
      ["route", "送ったものが通る経路です。", "The path things travel along."],
      ["queue", "順番を待つ列です。", "A line that waits its turn."],
      [
        "press",
        "押すボタンと、押した時に動く数です。",
        "A button, and how many move when it is pressed.",
      ],
      ["item", "始めから並んでいるものです。", "Something already waiting at the start."],
    ],
  },
  checkout: {
    example: "purchase-shoes",
    lead: [
      "数量や配送方法を変えると、合計の計算と承認がやり直しになる買い物を試せます。",
      "Try a purchase where changing the quantity or delivery asks for approval again.",
    ],
    lines: [
      ["product", "買う商品と、値段と数です。", "What to buy, its price, and how many."],
      ["option", "配送の選択肢と送料です。", "A delivery option and its fee."],
      ["budget", "使ってよい金額です。", "How much may be spent."],
      ["total", "合計の計算です。", "How the total is worked out."],
      [
        "scenario",
        "うまくいく時と、断られる時です。",
        "What happens when it works, and when it is refused.",
      ],
    ],
  },

  // ── 道具から使う ──
  json: {
    lead: [
      "AIには、この短いJSONを書かせます。登場するものとつながりだけを書けば、配置はdragonが決めます。",
      "Have an AI write this short JSON. It only names things and links, and dragon does the layout.",
    ],
    lines: [
      [
        '"kind"',
        "図の種類です。記法の最初の単語と同じです。",
        "The kind of diagram, the same word as in the notation.",
      ],
      ['"title"', "図のタイトルです。", "The title."],
      ['"boxes"', "図に登場するものです。中に1つずつ書きます。", "The things in the diagram, one entry each."],
      ['~"icon"', "箱のID、名前、アイコンです。", "The id, name, and picture of a box."],
      ['"steps"', "ステップです。中に線を書きます。", "The steps, with their lines inside."],
      ['~"from"', "どこからどこへ、何が動くかを書きます。", "What moves, and from where to where."],
    ],
    more: [
      [
        '"rows": [["app", "ware", "home"]]',
        "配置を決めたい時だけ書きます。",
        "Only when you want to set the positions.",
      ],
    ],
  },
  html: {
    lead: ["HTMLの要素としても書けます。", "You can also write a diagram as HTML elements."],
    lines: [],
  },
  line: {
    lead: [
      "図の線は、手描き風の線と定規で引いた線から選べます。",
      "Draw lines with a pen or with a ruler.",
    ],
    lines: [],
  },
};

/** `[ ]` の中の設定を1つずつに分ける。`"` で囲んだ値の中の `,` では分けない */
const settings = (line: string): string[] =>
  (/\[(.*)\]\s*$/u.exec(line)?.[1]?.match(/(?:"[^"]*"|[^,"])+/gu) ?? []).map((part) => part.trim());

/**
 * 見本から、早見の1行に出す字を選ぶ。語で始まる最初の行を出し、`~` で始まる語はその語を含む行を出す。
 * `[` で始まる語は設定で、行の全部でなくその設定だけを出す。`|` は、日本語と英語の見本で語が違う時の区切り
 */
export function pickLine(source: string, selector: string): string | undefined {
  const lines = source.split("\n").map((line) => line.trim());
  for (const one of selector.split("|")) {
    if (one.startsWith("[")) {
      const found = lines.flatMap(settings).find((part) => part.startsWith(one.slice(1)));
      if (found !== undefined) return `[${found}]`;
      continue;
    }
    const found = one.startsWith("~")
      ? lines.find((line, i) => i > 0 && line.includes(one.slice(1)))
      : lines.find(
          (line) => line === one || line.startsWith(`${one} `) || line.startsWith(`${one}:`),
        );
    if (found !== undefined) return found.replace(/,$/u, "");
  }
  return undefined;
}
