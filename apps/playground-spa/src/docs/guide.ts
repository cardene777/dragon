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
  "`icon`で箱に絵が付く。`main`は主役の印で、面が緑になる。",
  "`icon` draws a picture in the box. `main` marks the lead and fills it green.",
];

export const GUIDES: Record<
  Exclude<GuideSection, "place" | "embed" | "export" | "extend" | "migrate">,
  Guide
> = {
  // ── はじめに ──
  start: {
    lead: [
      "4種類の行を書くだけで、図が1枚できる。",
      "Four kinds of lines are enough to make one diagram.",
    ],
    lines: [
      [
        "sequence",
        "最初の行に、図の種類と題を書く。",
        "The first line gives the kind of diagram and its title.",
      ],
      [
        "box",
        "登場する物を1行に1つ書く。`as`の後ろが図に出る名前になる。",
        "Write one thing per line. The name after `as` appears in the diagram.",
      ],
      [
        "step",
        "ここから1つの段が始まる。段は動画に書き出す時の1コマになる。",
        "A step starts here. Each step is one scene in an exported video.",
      ],
      ["say", "その段で何が起きるかを文で書く。", "Say in a sentence what happens in this step."],
      [
        "~->",
        "左から右へ矢印を引く。`:`の後ろが矢印の名前になる。",
        "Draws an arrow from left to right. The text after `:` names it.",
      ],
    ],
  },
  short: {
    lead: [
      "箱も段も書かずに、矢印だけで描ける。",
      "Arrows alone are enough. You can leave out boxes and steps.",
    ],
    lines: [
      ["sequence", "題は省ける。", "The title is optional."],
      [
        "~->",
        "名前が出た順に箱ができ、矢印1本が1つの段になる。",
        "Boxes appear in the order their names come up, and each arrow is one step.",
      ],
    ],
  },
  rules: {
    lead: ["どの行も4つの決まりだけで読める。", "Four rules are enough to read any line."],
    lines: [],
  },

  // ── 共通の書き方 ──
  boxes: {
    lead: [
      "箱は図に登場する物。名前、説明、絵、色を1行で書く。",
      "A box is a thing in the diagram. One line gives its name, note, picture, and color.",
    ],
    lines: [
      [
        "~ as ",
        "`as`の後ろに、図に出す名前を書く。書かなければ、名札がそのまま名前になる。",
        "The name after `as` appears in the diagram. Without it, the id is the name.",
      ],
    ],
    more: [
      [
        "[note: 注文する人]|[note: places orders]",
        "名前の下に小さく出る説明。",
        "A small caption under the name.",
      ],
      [
        "[icon: user]",
        "箱の中の絵。`tabler:truck`のように名前で選ぶ絵も使える。",
        "The picture in the box. Named icons such as `tabler:truck` work too.",
      ],
      [
        "[color: green]",
        "箱の面の色。`green` `blue` `amber` `rose` `slate` `violet`から選ぶ。",
        "The fill color. Pick `green`, `blue`, `amber`, `rose`, `slate`, or `violet`.",
      ],
      ["[main]", "主役の箱。面が緑になる。", "Marks the lead box and fills it green."],
    ],
  },
  edges: {
    lead: [
      "箱と箱を`->`で結ぶ。向き、名前、線の形を同じ行で決める。",
      "Join two boxes with `->`. The same line sets the direction, the name, and the style.",
    ],
    lines: [
      [
        "~->",
        "左の箱から右の箱へ矢印を引く。",
        "Draws an arrow from the left box to the right one.",
      ],
      ["act", "箱の中でする仕事を書く。", "Work done inside a box."],
    ],
    more: [
      [
        "[async]",
        "構成図で、返事を待たない線。破線になる。",
        "In an architecture diagram, a line that does not wait for a reply. Drawn dashed.",
      ],
      [
        "[main]",
        "構成図で、大事な線。目立つ形で描く。",
        "In an architecture diagram, an important line, drawn to stand out.",
      ],
      [
        "[side: below]",
        "名前を線の下に置く。`above` `left` `right`も書ける。",
        "Puts the name below the line. `above`, `left`, and `right` work too.",
      ],
      [
        "[tag: #42]",
        "線の上を運ばれる札の字。",
        "The text on the card that travels along the line.",
      ],
    ],
  },
  regions: {
    lead: [
      "`group`と`end`で囲んだ箱を、1つの区画にまとめる。",
      "Boxes between `group` and `end` sit together in one region.",
    ],
    lines: [
      [
        "group",
        "区画の始まり。名前、説明、色、絵を書ける。",
        "Starts a region. It can have a name, a note, a color, and a picture.",
      ],
      ["box", "区画の中の箱。", "A box in the region."],
      ["end", "区画の終わり。", "Ends the region."],
    ],
  },
  layout: {
    lead: [
      "何も書かなければ、置き場所はdragonが決める。動かしたい所だけを書き足す。",
      "Leave it out and dragon places everything. Add a line only for what you want to move.",
    ],
    lines: [
      ["row", "1行分の並び。`-`は空きになる。", "One row of boxes. `-` leaves a gap."],
      ["gap", "箱と箱の間の広さ。", "The space between boxes."],
      ["[size:", "箱の幅と高さ。", "The width and height of a box."],
      ["~out:", "線が出る辺と入る辺。", "The side a line leaves from and the side it enters."],
    ],
    more: [
      [
        "[move: down 60]",
        "その箱だけを下へ60動かす。`up` `left` `right`も書ける。",
        "Moves only this box down by 60. `up`, `left`, and `right` work too.",
      ],
      [
        "[pad: 40]",
        "区画の内側の余白。`group`の行に書く。",
        "The padding inside a region, on its `group` line.",
      ],
      [
        "[via: left ware]",
        "線が、名指した箱の左を通る。",
        "Runs the line past the left of the named box.",
      ],
      ["[side: above]", "線の名前を置く側。", "The side of the line its name sits on."],
      [
        "[along: 20%]",
        "線の名前を、始まりから20%の所に置く。",
        "Puts the name 20% of the way along the line.",
      ],
    ],
  },
  about: {
    lead: [
      "箱や線を押した時に開く説明を書く。図の上には出ないので、長くてもよい。",
      "Write what opens when a box or a line is pressed. It stays off the diagram, so it can be long.",
    ],
    lines: [
      ["about", "押した時に、役割として出る文。", "The text shown as the role when pressed."],
      [
        "info",
        "名前を付けた項目を足す。値を`,`で区切ると札が並ぶ。",
        "Adds a named entry. Values separated by `,` become tags.",
      ],
      [
        "~->ware:",
        "線の説明。名札を`->`でつないで書く。",
        "Describes a line. Join the two ids with `->`.",
      ],
      [
        "menu",
        "説明を出す場所。書かなければ図の外に出る。",
        "Where the description opens. Without it, it opens beside the diagram.",
      ],
    ],
    more: [
      ["menu: right", "図の外の右に出す。", "Opens to the right of the diagram."],
      ["menu: inside", "図の中に重ねて出す。", "Opens over the diagram."],
      ["menu: below", "図の下に出す。", "Opens below the diagram."],
    ],
  },
  steps: {
    lead: [
      "`step`から次の`step`までが1つの段。編集画面で動かすと、段の順に線が光る。",
      "Everything from one `step` to the next is one step. Press Play in the editor and lines light up step by step.",
    ],
    lines: [
      ["step", "段の題。", "The title of the step."],
      [
        "say",
        "段の説明。下の行に字下げして続けると、長く書ける。",
        "What happens. Indent the lines below to write more.",
      ],
      ["code", "その段で打つ命令や、呼ぶ物の名前。", "A command or a call made in this step."],
      [
        "note",
        "箱の下の小さな字を、この段から書き換える。",
        "Changes the caption under a box from this step on.",
      ],
    ],
  },
  strip: {
    lead: [
      "段が進むと変わる値を書く。箱を押すと、値がどう変わったかが出る。",
      "Write values that change from step to step. Press a box to see how they changed.",
    ],
    lines: [
      [
        "strip",
        "値のまとまりの題と、欄の名前。",
        "A title for the values, and the name of each field.",
      ],
      ["set", "その段で欄に入る値。", "The value a field takes in this step."],
      ["~[tag:", "値の横に札を付ける。", "Adds a tag beside the value."],
    ],
  },
  carry: {
    lead: [
      "線の上を、手紙やコインが運ばれる。何が届くのかを絵で見せる。",
      "Letters and coins travel along the lines, so readers see what arrives.",
    ],
    lines: [
      ["~->", "何も書かなければ、手紙が運ばれる。", "With nothing written, a letter travels."],
      ["[tag:", "運ばれる札に字を書く。", "Writes text on the card that travels."],
      ["~coin", "お金を運ぶ。", "Carries money."],
      ["~none", "何も運ばず、線だけを引く。", "Carries nothing and only draws the line."],
    ],
  },

  // ── 図の種類 ──
  architecture: {
    lead: [
      "部品を箱で置き、その間を流れる物を矢印で書く。",
      "Place the parts as boxes and draw what flows between them as arrows.",
    ],
    lines: [
      ["box", ...ICON],
      [
        "row",
        "箱の並び。`-`は空き。書かなければdragonが決める。",
        "The order of the boxes. `-` is a gap. Without it, dragon decides.",
      ],
      ["about", "箱を押した時に出る説明。", "The text shown when the box is pressed."],
      [
        "step",
        "流れの区切り。線の番号は段の番号になる。",
        "A stage of the flow. Lines carry the number of their step.",
      ],
      ["~->", "箱から箱へ流れる物。", "What flows from one box to another."],
    ],
    more: [
      [
        "group shop as 店の中 … end|group shop as In the shop … end",
        "箱を区画にまとめる。",
        "Groups boxes into a region.",
      ],
      [
        "[shape: layers]",
        "区画を横長の層にして積む。最初の行に書く。",
        "Stacks the regions as wide layers. Write it on the first line.",
      ],
    ],
  },
  pipe: {
    lead: [
      "だれがいくら持ち、いくら動いたかを書くと、残りの額は計算される。",
      "Write who holds how much and what moves. The balances are worked out for you.",
    ],
    lines: [
      [
        "box",
        "お金を持つ人や、動かす仕組み。",
        "A person who holds money, or a system that moves it.",
      ],
      ["hold", "始めに持っている額。", "The amount held at the start."],
      [
        "~->",
        "頼みごと。`[value: 1 ETH]`で一緒に渡す額を書く。",
        "A request. `[value: 1 ETH]` sends money along with it.",
      ],
      ["check", "進んでよいかを確かめる。", "Checks whether to go on."],
      ["calc", "渡す額を計算する。", "Works out an amount."],
      [
        "move",
        "お金を動かす。減る側と増える側の額が変わる。",
        "Moves money. Both balances change.",
      ],
      ["return", "頼まれた側が返す値。", "The value sent back."],
    ],
    more: [
      [
        "layout across",
        "人を横に並べる。書かなければ縦に並ぶ。",
        "Lines the people up side by side. The default is top to bottom.",
      ],
      [
        "numbers side",
        "動いた額を、箱の横の札に出す。",
        "Shows the amounts moved as tags beside the boxes.",
      ],
    ],
  },
  layers: {
    example: "page-layers",
    lead: [
      "上に在る物から順に`box`を書くと、下の層が上の層を支える図になる。",
      "Write the `box` lines from the top down. Each layer holds up the one above.",
    ],
    lines: [
      [
        "box",
        "1つの層。書いた順に上から積まれる。",
        "One layer. Layers stack from the top in the order written.",
      ],
      ["[color:", "色を付けると、その層が目立つ。", "A color makes that layer stand out."],
      ["about", "層を押した時に出る説明。", "The text shown when the layer is pressed."],
      [
        "info",
        "項目を足す。`技術`の項目は、層の右にも札で並ぶ。",
        "Adds entries. The `Technology` entry also shows as tags at the right of the layer.",
      ],
    ],
  },
  flow: {
    lead: [
      "問いを`choice`で書き、答えを矢印の名前にする。",
      "Write questions as `choice` and put the answers on the arrows.",
    ],
    lines: [
      [
        "box",
        "すること。`[color: blue]`はうまく行く終わり、`[color: rose]`は断る終わり。",
        "Something to do. `[color: blue]` is a good ending and `[color: rose]` a refusal.",
      ],
      ["choice", "問い。黄色の箱になる。", "A question, drawn in yellow."],
      [
        "~: いいえ|~: No",
        "最初の段より前に書いた矢印は、通らない道として破線になる。",
        "An arrow written before the first step is a path not taken, drawn dashed.",
      ],
      ["~: はい|~: Yes", "答えを矢印の名前に書く。", "Write the answer as the name of the arrow."],
    ],
    more: [
      ["start -> form", "始まりの印から矢印を引く。", "Draws an arrow from the start mark."],
      ["send -> finish", "終わりの印へ矢印を引く。", "Draws an arrow to the end mark."],
    ],
  },
  sequence: {
    lead: [
      "登場する人や物を左から並べ、やり取りを上から順に書く。",
      "Line up who takes part from left to right, then write the messages from top to bottom.",
    ],
    lines: [
      ["box", "書いた順に、左から並ぶ。", "Boxes line up from the left in the order written."],
      ["~->", "頼む時は実線になる。", "A request is a solid line."],
      [
        "~db -> api",
        "返事は破線になる。頼んだ向きの逆を書けば、返事として描かれる。",
        "A reply is dashed. Write the reverse of a request and it is drawn as the reply.",
      ],
      ["about", "押した時に出る説明。", "The text shown when pressed."],
    ],
    more: [
      [
        "act api: 会員を探す|act api: look up the member",
        "その箱の中でする仕事。",
        "Work done inside the box.",
      ],
      [
        "strip ログイン: 状態|strip Login: State",
        "段ごとに変わる値の帯。",
        "A strip of values that change by step.",
      ],
    ],
  },
  state: {
    lead: [
      "状態を箱で書き、何が起きるとどこへ移るかを矢印で書く。",
      "Write the states as boxes and what moves one to the next as arrows.",
    ],
    lines: [
      ["box", "1つの状態。", "One state."],
      [
        "[color: blue",
        "うまく終わる状態。`rose`は止まる状態、`amber`は待つ状態。",
        "A good ending. `rose` is a stop and `amber` is waiting.",
      ],
      ["start", "始まりの印から入る。", "Enters from the start mark."],
      ["~-> finish", "終わりの印へ出る。", "Leaves to the end mark."],
      ["[tag:", "移る物に札を付ける。", "Puts a tag on what moves."],
    ],
  },
  "step-diagram": {
    example: "return-steps",
    lead: [
      "始めから終わりまでの手順を、1本の道に並べる。",
      "Lines up a procedure from start to finish as one path.",
    ],
    lines: [
      ["box", "1つの手順。名前と短い説明を書く。", "One stage, with a name and a short note."],
      [
        "[color:",
        "最後の箱に色を付けると、行き着く先が分かる。",
        "Color the last box to show where the path ends.",
      ],
      ["step", "手順のまとまり。", "A group of stages."],
      ["~->", "次の手順へ進む。", "Goes on to the next stage."],
    ],
  },
  cycle: {
    lead: [
      "最後の箱から最初の箱へ矢印を戻すと、輪になる。",
      "Point the last box back to the first and it becomes a loop.",
    ],
    lines: [
      ["box", "輪の上の1つの仕事。", "One task on the loop."],
      ["~->", "次の仕事へ回る。", "Goes round to the next task."],
      ["strip", "回ごとに変わる値の帯。", "A strip of values that change each round."],
      ["set", "その段の値。", "The value in this step."],
    ],
    more: [
      [
        "[shape: ring]",
        "丸い輪にする。最初の行に書く。",
        "Draws a round ring. Write it on the first line.",
      ],
    ],
    shapes: [
      [
        "[shape: band]",
        "farm-year",
        "回ごとの帯に、左から並べる。",
        "Lays each round out as a band from left to right.",
      ],
      [
        "[shape: clock]",
        "focus-clock",
        "長さを`time`で書き、時計の文字盤に置く。",
        "Write lengths with `time` and set them on a clock face.",
      ],
    ],
  },
  git: {
    lead: [
      "枝を先に並べ、段の中でコミットを積む。",
      "List the branches first, then add commits inside the steps.",
    ],
    lines: [
      [
        "branch",
        "1本の枝。書いた順に上から並ぶ。",
        "One branch. Branches stack in the order written.",
      ],
      ["commit", "枝の上にコミットを積む。", "Adds a commit to a branch."],
      ["~ from ", "コミットから枝を切る。", "Cuts a branch from a commit."],
      ["~ main merge ", "ほかの枝を取り込む。", "Merges another branch in."],
      ["~ copy ", "コミットを当て直す。", "Replays a commit."],
    ],
  },
  er: {
    lead: [
      "表ごとに列を並べ、`ref`でどの列につながるかを書く。",
      "List the columns of each table and join them with `ref`.",
    ],
    lines: [
      ["table", "1つの表。", "One table."],
      [
        "[key",
        "行を見分ける列。鍵の印が付く。",
        "The column that identifies a row. It gets a key mark.",
      ],
      ["field", "列の名前と、見本の値。", "A column name and a sample value."],
      [
        "[ref:",
        "ほかの表の列につなぐ。表の間に線が引かれる。",
        "Joins a column of another table. A line connects the tables.",
      ],
      ["pick", "その段で見ている列を光らせる。", "Lights up the column looked at in this step."],
    ],
  },
  mind: {
    lead: [
      "真ん中の言葉を1つ置き、`of`で枝を広げる。",
      "Put one word in the middle, then grow branches with `of`.",
    ],
    lines: [
      ["idea", "真ん中に置く言葉。", "The word in the middle."],
      [
        "~ of menu",
        "真ん中から出る枝。枝ごとに色が替わる。",
        "A branch from the middle. Each branch gets its own color.",
      ],
      ["~ of drink", "枝の先に、さらに広げる。", "Grows further from that branch."],
    ],
  },
  tree: {
    example: "org-chart",
    lead: [
      "組織図、サイトのページ、Merkle木など、親から子へ枝分かれする物を描く。",
      "Draw what branches from parent to child, such as an organization chart, a site map, or a Merkle tree.",
    ],
    lines: [
      ["node ceo", "いちばん上の箱。", "The top box."],
      ["node sales", "`ceo`の下に付く箱。", "A box under `ceo`."],
    ],
    more: [
      ["leaf proof", "証明に使う、いちばん下の箱。", "A leaf at the bottom of a proof tree."],
      [
        "node root of proof",
        "先に書いた`proof`をまとめる親。",
        "A parent that gathers the previously declared `proof`.",
      ],
    ],
  },
  match: {
    example: "ask-match",
    lead: [
      "左と右を`group`で1つずつ作り、当たる物どうしを線で結ぶ。",
      "Make one `group` for each side, then join the ones that match.",
    ],
    lines: [
      [
        "group",
        "片方の列。2つ書くと左と右になる。",
        "One column. Two groups become left and right.",
      ],
      ["box", "列に並ぶ物。", "An item in the column."],
      [
        "~->",
        "当たる相手へ線を引く。線の色は相手ごとに替わる。",
        "Joins an item to its match. The color follows the match.",
      ],
    ],
  },
  net: {
    example: "buy-net",
    lead: [
      "つながりの強さを、線の名前に数で書く。",
      "Write how strong each link is as a number on the line.",
    ],
    lines: [
      [
        "box",
        "つながる物。`main`を付けた物が真ん中に来る。",
        "A thing to connect. The one marked `main` goes in the middle.",
      ],
      [
        "~->",
        "数で始まる名前には、多さの段を示す印が付く。",
        "A name that starts with a number gets a mark showing how high it is.",
      ],
    ],
    more: [
      [
        "group care as 手入れの物 … end|group care as Care … end",
        "囲んだ箱が同じ色になり、右上に見分け方が出る。",
        "Boxes inside share a color, with a key at the top right.",
      ],
    ],
  },
  chart: {
    example: "sales-column",
    lead: [
      "項目を`item`で、数を`set`で書く。形は最初の行の`shape`で選ぶ。",
      "Write items with `item` and numbers with `set`. Pick the chart with `shape` on the first line.",
    ],
    lines: [
      ["chart", "題と形と単位。", "The title, the shape, and the unit."],
      ["item", "1つの項目。", "One item."],
      [
        "step",
        "折れ線では、段の題が横の目盛りになる。",
        "In a line chart, step titles become the scale along the bottom.",
      ],
      [
        "set",
        "項目の数。`,`も単位も付けない。",
        "The number for an item, without commas or a unit.",
      ],
    ],
    more: [
      [
        "[pattern: dots]",
        "棒や面の模様。`stripes` `dots` `grid` `lines` `none`から選ぶ。",
        "The pattern on bars and areas. Pick `stripes`, `dots`, `grid`, `lines`, or `none`.",
      ],
      [
        "[in: home]",
        "円グラフで、項目を別の項目の内訳にする。外側にもう1つ輪ができる。",
        "In a donut, makes an item part of another. A second ring appears outside.",
      ],
      [
        "[curve: smooth]",
        "折れ線をなめらかにする。`steps`は階段になる。",
        "Smooths a line chart. `steps` makes it a staircase.",
      ],
      [
        "[axis: zero]",
        "折れ線の縦軸を0から始める。正の値が近い時は、指定しなければ最小の値の少し下から始まる。",
        "Starts the line chart at zero. Close positive values otherwise start just below the smallest value.",
      ],
      ["[align: left]", "ファネル図を左にそろえる。", "Lines a funnel up on the left."],
    ],
    shapes: [
      [
        "[shape: bar]",
        "sales-bar",
        "横の棒。名前が長い時に向く。",
        "Horizontal bars, good for long names.",
      ],
      [
        "[shape: column]",
        "sales-column",
        "縦の棒。月や年を並べる時に向く。",
        "Vertical bars, good for months or years.",
      ],
      [
        "[shape: line]",
        "member-line",
        "折れ線。時間で増えたか減ったかを見せる。",
        "Lines that show a rise or fall over time.",
      ],
      [
        "[shape: donut]",
        "device-donut",
        "円グラフ。全体の中の割合を見せる。",
        "A donut that shows shares of a whole.",
      ],
      [
        "[shape: funnel]",
        "buy-funnel",
        "ファネル図。段ごとに減る数を見せる。",
        "A funnel that shows how many are left at each stage.",
      ],
      [
        "[shape: waterfall]",
        "profit-waterfall",
        "ウォーターフォール図。足し引きして残る額を見せる。",
        "A waterfall that adds and takes away down to what is left.",
      ],
      [
        "[shape: dots]",
        "pay-dots",
        "ドット。100人のうち何人かを1つずつ見せる。",
        "Dots that count people one by one.",
      ],
    ],
  },
  time: {
    lead: [
      "目盛りを決めてから、起きた事をその上に置く。",
      "Set the scale, then place what happened on it.",
    ],
    lines: [
      [
        "scale",
        "目盛りの名前、1つの長さ、数。",
        "The name of a unit, its length, and how many there are.",
      ],
      [
        "task",
        "作業の長さを棒で置く。`2-3`と書くと範囲になる。",
        "Places a task as a bar. `2-3` makes it a range.",
      ],
      [
        "row",
        "目盛りごとに並ぶ印。`empty`の所は空きになる。",
        "Marks, one per unit. Units in `empty` stay empty.",
      ],
      [
        "point",
        "節目の旗。段の`note`で名前を付ける。",
        "A flag at a milestone. A `note` in a step names it.",
      ],
      ["now", "今の針を、その目盛りまで進める。", "Moves the hand to that unit."],
      ["span", "始まりから終わりまでの長さを示す。", "Shows the length from start to end."],
    ],
  },
  plan: {
    example: "launch-plan",
    lead: ["作業ごとに、始まりと終わりの日付を書く。", "Give each task its start and end dates."],
    lines: [
      ["scale", "図の左の端と右の端の日付。", "The dates at the left and right edges."],
      [
        "task",
        "1つの作業。始まりと終わりの日付を書く。",
        "One task, with its start and end dates.",
      ],
      ["point", "その日だけの節目。", "A milestone on a single day."],
      ["now", "今日の線。", "The line for today."],
      ["about", "作業を押した時に出る説明。", "The text shown when the task is pressed."],
    ],
  },
  sankey: {
    lead: [
      "元から先へ矢印を引き、名前に量を書く。残りの量は計算される。",
      "Draw arrows from source to share and write the amount as the name. What is left is worked out.",
    ],
    lines: [
      ["box", "元になる物か、分かれた先。", "A source, or one of the shares."],
      ["~->", "分かれる先と量。", "Where it goes and how much."],
    ],
    shapes: [
      [
        "[shape: rows]",
        "day-hours",
        "段ごとに、全体を横の帯で割る。",
        "Splits the whole as one bar per step.",
      ],
      [
        "[shape: treemap]",
        "phone-storage",
        "全体の四角を、量の広さで割る。",
        "Cuts one square into areas by amount.",
      ],
    ],
  },
  sum: {
    example: "price-sum",
    lead: [
      "足す物と引く物を順に書くと、計算の式になる。",
      "Write what is added and taken away in order, and it becomes a formula.",
    ],
    lines: [
      ["term", "式の1つの数。", "One number in the formula."],
      ["[op: +", "前の数に足す。", "Adds to what came before."],
      ["[op: −", "前の数から引く。", "Takes away from what came before."],
      [
        "[op: =",
        "答え。書いた答えと計算が合わない時は知らせる。",
        "The answer. You are told when it does not match the math.",
      ],
    ],
  },
  scale: {
    example: "stock-scale",
    lead: [
      "範囲を決めて区切り、今の値がどこに在るかを針で見せる。",
      "Set a range, split it into bands, and show where the value is.",
    ],
    lines: [
      ["range", "一番小さい値と一番大きい値。", "The lowest and highest values."],
      ["band", "名前を付けた区切り。", "A named band."],
      ["set", "今の値。", "The current value."],
    ],
  },
  heat: {
    example: "busy-heat",
    lead: [
      "列と行を決めて、交わる所に数を入れる。",
      "Set the columns and rows, then put a number where they cross.",
    ],
    lines: [
      ["column", "1つの列。", "One column."],
      ["row", "1つの行。", "One row."],
      [
        "set",
        "`行.列`に数を入れる。多いほど色が濃くなる。",
        "Puts a number at `row.column`. More means deeper color.",
      ],
    ],
  },
  stat: {
    example: "month-stat",
    lead: [
      "大事な数字を1行に1つ書くと、カードになって並ぶ。",
      "Write one number per line and each becomes a card.",
    ],
    lines: [
      [
        "metric",
        "名前と数字。`main`を付けた1枚が目立つ。",
        "A name and a number. The one marked `main` stands out.",
      ],
      [
        "[past:",
        "これまでの数を古い順に書くと、小さな棒が出る。",
        "Past numbers, oldest first, become small bars.",
      ],
      ["[note:", "前と比べてどうかを一言で書く。", "A short note on how it compares."],
    ],
  },
  judge: {
    example: "refund-check",
    lead: [
      "条件を`rule`で並べ、合わない所だけを`fail`で書く。",
      "List the conditions as `rule`, then write `fail` only where one is not met.",
    ],
    lines: [
      [
        "judge",
        "`pass`と`block`で、結果の言葉を決める。",
        "`pass` and `block` set the words for the result.",
      ],
      ["rule", "1つの条件。列になる。", "One condition. It becomes a column."],
      [
        "case",
        "判定する物。行になる。何も書かなければ全部通る。",
        "Something to judge. It becomes a row and passes unless you write otherwise.",
      ],
      ["fail", "合わなかった条件と、その理由。", "The condition that was not met, and why."],
      [
        "[stop",
        "そこで打ち切り、後の条件は見ない。",
        "Stops there and skips the conditions after it.",
      ],
    ],
  },
  matrix: {
    lead: [
      "2つの軸で4つの区画を作り、物を入れる。",
      "Two axes make four boxes. Put each thing in one.",
    ],
    lines: [
      [
        "axis",
        "軸の名前と、両端の言葉。1つめが横、2つめが縦。",
        "The name of an axis and the words at its ends. The first is across, the second is up.",
      ],
      ["box", "1つの区画。左上から順に書く。", "One quadrant, written from the top left."],
      ["item", "区画に入れる物。", "A thing to place."],
      ["line", "どの区画に入るかを書く。", "Says which quadrant it goes in."],
    ],
    shapes: [
      [
        "[shape: scatter]",
        "feature-scores",
        "`x`と`y`の点数を書き、点で打つ。",
        "Give each item `x` and `y` scores and plot them as dots.",
      ],
    ],
  },
  compare: {
    example: "cart-compare",
    lead: [
      "列を2つ作り、同じ行に前と後の値を書く。",
      "Make two columns and write both values on the same row.",
    ],
    lines: [
      ["column", "比べる片方。", "One side of the comparison."],
      ["[color:", "選びたい方に色を付ける。", "Color the side you want to stand out."],
      ["row", "比べる点と、2つの値。", "What to compare, and the two values."],
    ],
    shapes: [
      [
        "[shape: side]",
        "rent-compare",
        "2つの案を左右に分けて比べる。",
        "Sets two options side by side.",
      ],
    ],
  },
  table: {
    example: "ship-table",
    lead: [
      "候補を`column`で並べ、比べる点を`row`で足す。",
      "List the candidates as `column` and add what to compare as `row`.",
    ],
    lines: [
      ["column", "1つの候補。", "One candidate."],
      ["[main", "おすすめの候補。列が緑になる。", "The recommended one. Its column turns green."],
      ["row", "比べる点と、候補ごとの値。", "What to compare, and a value for each candidate."],
      ["~はい|~Yes", "`はい`と`いいえ`は印になる。", "`Yes` and `No` become marks."],
    ],
  },
  venn: {
    lead: [
      "集まりを`item`で書き、重なりの数は`&`でつないで書く。",
      "Write the groups as `item`, and join them with `&` for the overlap.",
    ],
    lines: [
      ["item", "1つの集まり。3つまで書ける。", "One group, up to three."],
      ["set", "集まり全体の数。", "The size of the whole group."],
      ["~ & ", "両方に入る数。", "How many are in both."],
      ["set none", "どこにも入らない数。", "How many are in none of them."],
    ],
    shapes: [
      ["[shape: dots]", "wallet-dots", "数えられる点で見せる。", "Shows the counts as dots."],
    ],
  },
  pairs: {
    example: "sql-nosql",
    lead: [
      "2つの側を`side`で作り、同じ役目の部品を`pair`で結ぶ。",
      "Make two sides with `side`, then join parts with the same job using `pair`.",
    ],
    lines: [
      ["side", "比べる片方。", "One side."],
      ["part", "その側の部品。", "A part on that side."],
      ["pair", "同じ役目の2つと、その役目。", "Two parts with the same job, and what it is."],
      ["differ", "違う所を、左と右の言葉で書く。", "What differs, in words for each side."],
    ],
  },
  lineup: {
    lead: [
      "持ち場を`box`で並べ、だれがどこに居るかを`line`で書く。",
      "List the lanes as `box` and say who is where with `line`.",
    ],
    lines: [
      ["box", "1つの持ち場。", "One lane."],
      ["item", "持ち場へ入る人や仕事。", "A person or a task that goes in a lane."],
      [
        "line",
        "持ち場に居る物を、順に並べる。段が進むと動く。",
        "What is in the lane, in order. It moves as steps go on.",
      ],
      ["note", "その持ち場でした事。", "What was done in that lane."],
    ],
    shapes: [
      [
        "[shape: layers]",
        "web-request",
        "持ち場を層にして、上から下へ通す。",
        "Turns lanes into layers and passes through them downward.",
      ],
      [
        "[shape: stairs]",
        "video-publish",
        "層を階段にして、掛かった時間を添える。",
        "Turns layers into stairs with the time each took.",
      ],
      [
        "[shape: stations]",
        "release-flow",
        "1本の線の駅として並べる。",
        "Lays lanes out as stations on one line.",
      ],
    ],
  },
  cards: {
    lead: [
      "だれがどのカードを持つかを`in`で書き、段ごとに移す。",
      "Say who holds each card with `in`, then move it step by step.",
    ],
    lines: [
      ["box", "カードを持つ人。", "Someone who holds cards."],
      [
        "item",
        "1枚のカード。`in`の後ろが持ち主になる。",
        "One card. The name after `in` holds it.",
      ],
      ["~->", "カードを使う人の動き。", "What someone does with a card."],
      ["refuse", "断られた事と、その理由。", "A refusal, and why."],
      ["delete", "使い終わったカードを消す。", "Removes a used card."],
    ],
  },
  nest: {
    example: "fee-nest",
    lead: [
      "外側から順に`box`を書き、`in`でどの中に入るかを決める。",
      "Write each `box` from the outside in, and say what holds it with `in`.",
    ],
    lines: [
      ["box", "一番外の範囲。", "The outermost scope."],
      ["[in:", "その範囲の中に入れる。", "Puts it inside that scope."],
      ["[color:", "目立たせたい範囲に色を付ける。", "Color the scope you want to stand out."],
      ["about", "範囲を押した時に出る説明。", "The text shown when the scope is pressed."],
    ],
  },
  parts: {
    example: "code-parts",
    lead: [
      "番号や文を1つ書き、何文字目から何文字目かで分ける。",
      "Write one code or sentence, then split it by character position.",
    ],
    lines: [
      ["code", "分ける番号や文。", "The code or sentence to split."],
      [
        "part",
        "4文字目から6文字目のように、位置と意味を書く。",
        "The position and the meaning, such as characters 4 to 6.",
      ],
    ],
  },
  stock: {
    example: "coupon-double",
    lead: [
      "在る物を置き場に置き、だれが使うかを段ごとに決める。",
      "Put what you have in a pool, then decide who uses it step by step.",
    ],
    lines: [
      ["pool", "在る物の置き場。", "Where things are kept."],
      ["item", "1つの物と量。", "One thing and its amount."],
      ["event", "使いたいと頼む物。", "A request to use something."],
      ["rule", "使える条件。", "A condition for using it."],
      ["use", "使うと、置き場から減る。", "Uses it and takes it out of the pool."],
      ["refuse", "使えずに断る。", "Refuses the request."],
    ],
    shapes: [
      [
        "[look: zones]",
        "daml-acs",
        "使える物と使った物を、分けて見せる。",
        "Shows what is available and what is used apart.",
      ],
      [
        "[shape: chain]",
        "utxo-chain",
        "使って新しくできる物を、鎖でつなぐ。",
        "Chains what is used to what it creates.",
      ],
    ],
  },
  try: {
    lead: [
      "読み手が値を入れてボタンを押し、結果を試せる。",
      "Readers type values, press buttons, and see the result.",
    ],
    lines: [
      ["ask", "読み手が入れる欄。", "The fields readers fill in."],
      ["route", "送った物が通る道。", "The path things travel along."],
      ["queue", "順番を待つ列。", "A line that waits its turn."],
      [
        "press",
        "押すボタンと、その時に動く数。",
        "A button, and how many move when it is pressed.",
      ],
      ["item", "始めから並んでいる物。", "Something already waiting at the start."],
    ],
  },
  checkout: {
    example: "purchase-shoes",
    lead: [
      "数量や配送を変えると、合計と承認がやり直しになる買い物を試せる。",
      "Try a purchase where changing the quantity or delivery asks for approval again.",
    ],
    lines: [
      ["product", "買う物と、値段と数。", "What to buy, its price, and how many."],
      ["option", "配送の選び方と送料。", "A delivery option and its fee."],
      ["budget", "使ってよい額。", "How much may be spent."],
      ["total", "合計の計算。", "How the total is worked out."],
      [
        "scenario",
        "うまく行く時と、断られる時。",
        "What happens when it works, and when it is refused.",
      ],
    ],
  },

  // ── 道具から使う ──
  json: {
    lead: [
      "AIには、この短いJSONを書かせる。物とつながりだけを書けば、置き方はdragonが決める。",
      "Have an AI write this short JSON. It only names things and links, and dragon does the layout.",
    ],
    lines: [
      [
        '"kind"',
        "図の種類。記法の最初の語と同じ。",
        "The kind of diagram, the same word as in the notation.",
      ],
      ['"title"', "図の題。", "The title."],
      ['"boxes"', "登場する物。中に1つずつ書く。", "The things in the diagram, one entry each."],
      ['~"icon"', "箱の名札と名前と絵。", "The id, name, and picture of a box."],
      ['"steps"', "段。中に線を書く。", "The steps, with their lines inside."],
      ['~"from"', "どこからどこへ、何が動くか。", "What moves, and from where to where."],
    ],
    more: [
      [
        '"rows": [["app", "ware", "home"]]',
        "置き場所を決めたい時だけ書く。",
        "Only when you want to set the positions.",
      ],
    ],
  },
  html: {
    lead: ["HTMLの要素としても書ける。", "You can also write a diagram as HTML elements."],
    lines: [],
  },
  line: {
    lead: [
      "図の線は、手描きのペンの線と定規の線から選べる。",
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
