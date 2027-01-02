/**
 * 人が書く dragon記法を、図の原本の JSON へ変える (#3137)。
 *
 * 行の種類は行の頭の英語の語で決まり、線の行だけは箱の名札から始まる。最初の `step` より前に
 * 図の種類と題と区画と箱と帯を宣言し、`step` ごとに、その段で起きることを起きる順に並べる。
 *
 *   sequence <題> [view: fixed か follow]                書かなければ字の大きさで選ぶ。図の種類は sequence と architecture と state
 *   sequence <題> [note: pop か under]                   pop は箱の note を押すと出る札で見せる (#3877)。箱の札を描く図の種類 (`blockKinds("pop")`) と、目盛りだけが札を持つ列の図 (#4040) が書ける
 *   group <名札> as <名前> [note: <添え書き>, color: <色>, icon: <印>]
 *     box <名札> as <名前> [note: <下の小さな字>, color: <色>, icon: <印>, link: <飛び先>]
 *   end                                                  同じ名札の group はもう一度開ける
 *   box <名札> as <名前> [...]                           as が無ければ名札を名前にする
 *   strip <題>: <欄>, <欄>
 *   step <段の題>
 *     say <段の本文>                                     say の下に字下げした行は本文の続き
 *     code <段で打つ命令>
 *     source <出典の名前> [url: <URL>]                   1 つの段に何行でも書ける
 *     <名札> -> <名札>: <線の名前> [carry: <運ぶ物>, tag: <値>, side: <側>]
 *     act <名札>: <処理の名前>                           箱の中の処理
 *     note <名札>: <字>                                   箱の下の小さな字の書き換え
 *     set <欄>: <値> [tag: <札>]                          中身の帯の値
 *
 * 鍵と値はコロンで区切り、属性は `[ ]` の中に `,` で並べて行の終わりに置く。
 * 空白を含む名前と文は行の終わりか `[` の前に置き、`[` を含む名前と `,` か `]` を含む属性の値だけを
 * `"` で囲む。囲みの中では `\"` が `"`、`\\` が `\` になる。字下げは `say` の続きの行を見分ける時だけ意味を持つ。
 *
 * 箱の飛び先 (`link`) と段の出典の `url` は描いた図と段の一覧の link にそのまま入るため、頁を移る形
 * (`/` で始まる path か、`http://` か `https://` で始まる URL か、`#` で始まる頁の中の場所) だけを受ける (#3199、#3755)。
 *
 * 状態遷移図 (`state`) では、線の送る側に始まりの印 `start`、受ける側に終わりの印 `finish` を書ける。
 * 最初の `step` より前に書いた線は、移れるが段で通るとは限らない道 (`state.paths`) になり、属性を持たない (#3163)。
 * 状態遷移図の `start` と `finish` は箱の名札に使えない。時系列図と構成図では宣言して使う普通の名札のまま。
 *
 * 枝分かれの図 (`git`、#3164) は、最初の `step` より前に `branch <名札> [note: <添え書き>]` で枝を上から順に宣言し、
 * 段の中に `commit <名札> on <枝> [hash: <hash>, note: <一言>]` で commit を積み、`<枝> from <commit>` で枝を切る。
 * 当て直しは `on <枝>` の後ろに `copy <commit>` を、merge commit は `merge <枝>` を続ける。
 * 線の行は札を動かす行になり、送る側に枝の名札か `HEAD`、受ける側に積んだ commit を書く。運ぶ物は書かなければ送る側の名前の札。
 * 枝分かれの図では `HEAD` を名札に使えず、区画 (`group`) は書けない。`branch` と `commit` の行は枝分かれの図でだけ書ける。
 * 状態遷移図の道と、枝分かれの図の枝と commit と枝を切る行は、脇道と枝と commit のブロックが読む (#3347)。
 * 道の行と枝を切る行は行の頭の語を持たないので、ここで見分けてブロックの読む処理を呼ぶ。
 *
 * 時間軸の図 (`time`、#3165) は、最初の `step` より前に目盛りと区切りと印の列と節目と拡大の範囲を宣言する。
 *
 *   scale <単位> <長さ> <数> [from: <最初の番号>]       長さは数と単位 (ms、s、min、h、d) の組 (`12s`)
 *   period <名前> <目盛りの数> [from: <最初の番号>]
 *   row <名札> as <名前> [color: <色>, empty: <目盛り> <目盛り>]
 *   task <名札> as <名前> <範囲> [color: <色>]           作業の棒 (#3562)。印の列と作業の行は宣言した順に上から並ぶ
 *   point <名札> at <目盛り>
 *   zoom <目盛り>-<目盛り>
 *
 * 段の中では `now -> <目盛り>` で針をその目盛りの終わりまで進め、`mark <列> <範囲> [color: <色>]` で印の色を変え、
 * `span <範囲>: <字> [shape: box, color: <色>]` で範囲に括弧か囲みを出す。目盛りは 0 から数え、範囲は `0-31` か `0` と書く。
 * 箱は拡大の帯に置き、箱どうしの線は `[at: <目盛り>]` で列を選び、受ける箱を別の列から選ぶ時は `[into: <目盛り>]` を足す。
 * 節目どうしの線は軸の上に引き、`note <節目>: <状態> [color: <色>]` で節目の状態と丸の色を変える。
 * 中身の帯の欄の名前の後ろに `[meter: <割合>]` を書くと物差しになり、`set` の値を割合 (`97%` か `2/3`) で書く。
 * 印の列と箱は同じ名札を持てる (空いた目盛りの列でその箱を空きの枠にするため)。時間軸の図では `now` を名札に使えない。
 *
 * 木の図 (`tree`、#3233) は、段の中に `leaf <名札> [hash: <hash>]` で葉を出し、`node <名札> of <子>, <子> [hash: <hash>]` で
 * 前に書いた葉か親を子にして親を組む。箱は書いた段で現れ、親は 1 つだけ持てる。最後の段を終えた時に親を持たない木の箱は根の 1 つだけ。
 * 線の端には木の箱も `box` の箱も書ける。木の図に区画 (`group`) は書けず、`leaf` と `node` の行は木の図でだけ書ける。
 *
 * 考えを広げる地図 (`mind`、#3619) は、段の中に `idea <名札> as <名前> of <親> [color: <色>]` で考えを出す。`of` の無い考えが真ん中の題で、
 * 1 つの図にちょうど 1 つ置く。親は前に書いた考えに限り、題、枝、葉の 3 段まで書ける。考えを広げる地図に箱と線と中身の帯は書けず、
 * `idea` の行は考えを広げる地図でだけ書ける。
 *
 * 2つの軸で置く図 (`matrix`、#3622) は、段より前に `axis <名前> [from: <小さい側>, to: <大きい側>]` を横、縦の順に 2 行書き、`box` の行を書いた順に
 * 左上、右上、左下、右下の区画にし、`item <名札> as <名前>` で課題を宣言する。段の中の `line <区画>: <課題>` で課題を区画へ置く。
 * 軸が 2 行でない図と区画が 4 つでない図と、無い区画か無い課題を書いた `line` は止め、線と区画の囲みと中身の帯の行は書けない。
 * `axis` の行は 2つの軸で置く図でだけ書け、`item` と `line` の行は課題のブロックが行の形で先に読む。
 *
 * 列の図 (`lineup`、#3239) は、`box` の行が列になり、最初の `step` より前に `item <名札>, <名札> [color: <色>, label: <字>]` でチップを宣言する。
 * 段の中で `line <列>: <チップ>, <チップ>` と書くと列の並びが替わり、`seal <列>` で封をし、`open <列>` で開け、`pick <列>` で列を選び、
 * `stamp <列>: <字>` で札を押す。列の図に区画 (`group`) と線と `act` の行は書けない。封をした列の並びは、開けるまで書けない。
 * `item`、`line`、`seal`、`open`、`pick`、`stamp`、`role` の行は列の図でだけ書ける。
 * 卓の形 (#3351) で、`box` の行の `[order: none]` は箱を順番の無い置き場にし、`item` の行の `[note: <説明>]` は凡例の説明を持たせる。
 * 最初の `step` より前の `role <名札> [note: <一言>]` は役を宣言し、段の中の `role <名札>` はその段で動く役を名指す。
 * `box` の行の `[limit: <数>]` (#3624) は箱に並べられる札の数の上限にし、上限を超える `line` の行は列の並びのブロックが断る。
 * 図の種類の行の `[shape: layers]` (#3625) は箱を上から横の帯に重ねる層の見た目にし、`[shape: stairs]` (#3640) はその帯を右へずらした階段にし、`[shape: stations]` (#3624) は箱を 1 本の流れの線の上の駅にする。
 * 見た目で描かない行はチップのブロックが断る。
 *
 * 試す図 (`try`、#3337) は、最初の `step` より前に部品の行を上から積む順に書く。
 *
 *   route <名札>: <節> - <節>, <節> - <節> [from: <節>, to: <節>]     網。from から to へ最短の道でチップを運ぶ
 *   queue <名札> [order: <欄>, accept: <名前>]                        待ち行列。order の欄の値の高い順に並べ、accept の名前のチップだけを入れる
 *   chain <名札> [edit: <欄>]                                         機械の列。edit の欄を読み手が書き換えられる
 *   ask <欄>, <欄> [into: <待ち行列>, via: <網>]                       入力の帯。図に 1 つまで。最初の欄の値がチップの名前
 *   press <名札> [from: <待ち行列>, into: <機械の列か記録の列>, take: <数>, at: <部品>]   釦。from: "<待ち行列>, <待ち行列>" はそれぞれから take 件ずつ集める
 *   item <名札> [<欄>: <値>]                                          チップ。鍵は ask の欄 (最初の欄を除く)
 *
 * 段の中では `line <待ち行列か機械の列>: <チップ>, <チップ>` で中身を書き、`ask <値>, <値>` で送り、`press <釦>` で押し、
 * `item <チップ> [<欄>: <値>]` で書き換える。部品を名指す属性は全ての宣言を読んでから確かめ、誤りは名指した行に出す。
 * 段の中の出来事は段ごとの状態の手順 (`try-state.ts`) に 1 つずつ当て、空の待ち行列からの press と満杯の待ち行列への ask を断る。
 * 受け入れない名前の ask と、2 つ以上の待ち行列のどれかが take 件に満たない press も断る (#3453)。
 * 部品の行は試す図でだけ書け、試す図に箱と区画と線の行は書けない。
 *
 * 配管の図 (`pipe`、#3389) は、`box` の行が関係者になり、最初の `step` より前に `hold <持ち主>: <量> <トークン>, ...` で残高を、
 * `hold <持つ Contract>: <名前> <値>` で残高でない値を宣言する。線の行は呼び出しになり、属性の `value` と `call` と `fold` を持つ。
 * 段の中では `move`、`write`、`check`、`return`、`revert`、`emit`、`calc` を書き、呼び出しの開け閉めと残高は
 * 段ごとの状態の手順 (`pipe-run.ts`) に 1 つずつ当てる。これらの行は配管の図でだけ書け、配管の図に区画のような配管の図の持たない行は書けない。
 *
 * 手順の図 (`flow`、#3561) は、`box` の行の手順と、最初の `step` より前の `choice <名札> as <問い>` の行の判断を線で結ぶ。
 * 最初の `step` より前に書いた線は今回は通らない道になり、判断から出る線は名前を持つ 2 本まで。本筋で前に置いた箱へ戻る線と `group` の行は書けない。
 * `choice` の行は手順の図でだけ書け、線の端の `start` と `finish` は状態遷移図と同じく始まりと終わりの印になる。
 *
 * 時系列図と構成図と状態遷移図 (種類の定義が `short` を名乗る図) は、宣言と段を省いた短い記法も読む (#3438)。
 * 1 行目は図の種類の語だけでよく、原本の題は図の種類の語にする。`step` の行を 1 つも書かない図は、線 1 本を 1 段にして書いた順に並べ、
 * 状態遷移図でもその線を道にしない。`say` を書かない段は、段の線の名前から本文を導く (`short-form.ts`)。
 * 箱を 1 つも宣言しない図は、線に出た名前を出た順に箱にし、前に出た名前と 1 字だけ違う名前を、図を描いたまま知らせ (`notices`) で返す。
 * 段を書いた図の段の外の線と、箱を 1 つでも宣言した図の宣言の無い名前は、省いた形と読まずに誤りで止める。
 *
 * 行の頭の語と同じ綴りの名札 (`end` や `step`) も書ける。名札の次に `->` が来る行は線と読む。
 * 誤りは最初の 1 つで止め、行と列を示す。誤りの文の言葉は呼ぶ側が渡す。
 *
 * 行はブロックの読み方 (`blocks/<名前>/read.ts`) が読み、ここは行をブロックへ振り分ける (#3345、#3349)。
 * どの行をどのブロックが読むかはブロックの定義 (`block.ts`) の語と `lines` の宣言から引き (`blocks/used.ts`)、読み方は登録簿 (`blocks/reading.ts`) から引く。
 * 軽い入口で読み方をまだ読んでいないブロックの行は、黙って別の行と読まず、ブロックの名前を名指す誤りで止める。
 * 図の種類の決まり (名札に使えない名前、線の端、読み終えた時の確かめ) は、その種類の図が必ず使うブロック (定義の `always`) の読み方の手続きが持つ。
 */
import type { BlockReading, FigureDraft, HeadReader, KindName, LineView, ParseState, StepDraft } from "./blocks/block";
import { EDGE, EDGE_WITHOUT_TARGET, type EdgeEvent } from "./blocks/edge/block";
import { readEdgeLine } from "./blocks/edge/read";
import { BLOCKS } from "./blocks/index";
import { cachedByReadings, loadedReadings, readingLoaded } from "./blocks/reading";
import type { NoteMode } from "./blocks/pop/block";
import { noteModeOf } from "./blocks/pop/read";
import { MENU_PLACES, type MenuPlace } from "./blocks/pop/block";
import { aboutProblem, aboutTargets, infoProblem, readAbout, readInfo } from "./blocks/pop/about";
import { SCENE_KINDS, SCENE_MOST, SCENE_SHOWS } from "./blocks/scene/block";
import { stepOf, viewOf } from "./blocks/step/read";
import { blockKinds, fits } from "./blocks/usable";
import { diagramHeading, kindNeeds, lineNeeds, lineView, matches } from "./blocks/used";
import { TIME_EDGE_ATTRS } from "./blocks/zoom/block";
import { PLACE_ATTRS, placementRows, readGap, requirePlacement } from "./layout/placement-read";
import type { Gap } from "./layout/placement";
import { readCarryHead } from "./blocks/carry/read";
import { KIND_FOLDERS } from "./kinds/index";
import type { Kind } from "./kinds/kind";
import { type Messages, messagesFor, type Shape } from "./messages";
import {
  type Attr,
  fail,
  isOneOf,
  NotationError,
  readAttrs,
  readDeclared,
  readName,
} from "./read-kit";
import type {
  Diagram,
  DiagramModel,
  DiagramScene,
  LineupShape,
  SceneShow,
  SequenceShape,
  Step,
} from "./schema";
import { columnOf, isBlankOrComment, type SourceLine, tokenize } from "./tokenize";
import { FORMAT_VERSION, fromModel, MODEL_VERSION, toModel } from "./model";
import { markParsed } from "./parsed";
import { similarNames } from "./nearest";
import { derivedBody, lineText } from "./short-form";
import { defineUserBlocks, sharedBlocksUsed, type UserBlock, UserBlockFailure, type UserBlocks, userBlock, userBlockReader, versionLine, withUserBlocks } from "./user-blocks";
import { ATTRS, DEFAULT_LANG, HEADS, KINDS, type NotationLang, OLD_HEADS } from "./words";

/** 読み方の手続きの名前 */
type Hook =
  | "take"
  | "checkHead"
  | "settle"
  | "beginStep"
  | "endAt"
  | "reserved"
  | "columns"
  | "afterEdge"
  | "finish"
  | "verify";

export interface LineError {
  line: number;
  column: number;
  message: string;
}

/**
 * 読んだ結果。読めた図は、図を描いたまま書き手に知らせる事 (`notices`) を持つことがある (#3438)。
 * 知らせは箱を宣言しない図の似た名前の箱で、誤りと同じく行と列と文を持つ。知らせが無い時は欄を持たない
 */
export type Parsed = { ok: true; diagram: Diagram; notices?: LineError[] } | { ok: false; errors: LineError[] };

export interface ParseOptions {
  /** 誤りの文の言葉。既定は英語 (#3338) */
  lang?: NotationLang;
  /** 図の頭に書かずに渡す、使う人が足すブロックの定義 (#3399)。`readBlocks` が読んだ物 */
  blocks?: UserBlocks;
  /**
   * 1 行目に `note` を書かない図の、箱の説明の見せ方 (#3877)。Markdown の頁の上の行の `note: pop` が頁の全ての図に渡す。
   * 1 行目の `[note: pop]` と `[note: under]` がこれに勝ち、札で見せられない図の種類には効かない
   */
  note?: NoteMode;
}

/** 段の中の、足した線のブロックで結ぶ線の行。名札、`+<名前>`、名札 (#3399) */
const USER_EDGE = /^([^\s:[\]]+?)\s+(\+[^\s:[\]]*)\s+([^\s:[\]]+)/du;
/** 足した線のブロックで結ぶ線の行のうち、先の名札を書き忘れた行 (#3468) */
const USER_EDGE_WITHOUT_TARGET = /^([^\s:[\]]+?)\s+(\+[^\s:[\]]*)\s*(?=$|[:[])/du;
/** 行の頭の `+` で始まる語 (#3399) */
const USER_HEAD = /^\+[^\s:[\]]*/u;

/**
 * 前の形 (#2997 まで) の行なら、その印と、新しい形で書く行の形。`inStep` は段の中の行か。
 * 新しい形で読めない行の誤りの文で、書き直し方を示すために引く。
 */
function oldForm(text: string, inStep: boolean): { word: string; shape: Shape } | undefined {
  const first = text.split(/\s/u)[0] ?? "";
  if (first === "帯") return { word: first, shape: inStep ? "set" : "strip" };
  if (Object.hasOwn(OLD_HEADS, first)) return { word: first, shape: OLD_HEADS[first as keyof typeof OLD_HEADS] };
  if (text.startsWith("#")) return { word: "#", shape: "step" };
  if (text.startsWith(">")) return { word: ">", shape: "say" };
  if (text.startsWith("`")) return { word: "`", shape: "code" };
  if (text.includes("「")) return { word: "「」", shape: inStep ? "note" : "box" };
  if (/^[^\s=:]+\s*=(?!>)/u.test(text)) return { word: "=", shape: "box" };
  if (inStep && /^[^\s:]+\s*:/u.test(text)) return { word: ":", shape: "act" };
  return undefined;
}

/**
 * 持っている読み方の、行の頭の語ごとの読む処理 (#3345、#3349)。
 * 行の頭の語の誤り (図の種類だけの語と、知らない語) を確かめた後に、ここに在る語はブロックの読む処理で読む
 */
const headReaders = cachedByReadings(() => {
  const readings = loadedReadings();
  return new Map(
    Object.entries(KIND_FOLDERS).map(([key, kind]) => [
      key,
      new Map<string, HeadReader>(
        readings.flatMap(({ block, reading }) =>
          "none" in reading.read
            ? []
            : Object.entries(reading.read).filter(
                ([head]) =>
                  fits(block, kind) ||
                  block.name === "step" ||
                  (block.name === "group" && head === "end"),
              ),
        ),
      ),
    ]),
  );
});
/**
 * 図の種類だけのブロック (`attach.only`) が持つ行の頭の語と、その図の種類 (#3164、#3347、#3348)。
 * ほかの種類の図に書いた行は、その図の種類だけの語の誤りで止める。読み方を読まずに断れるよう、ブロックの定義から引く
 */
const ONLY_HEADS: ReadonlyMap<string, KindName> = new Map(
  Object.values(BLOCKS).flatMap((block) => {
    const only = block.attach.only;
    return only === undefined ? [] : (block.words.heads ?? []).map((head) => [head, only] as const);
  }),
);
/**
 * 列の図と試す図の両方に書ける行の頭の語 (#3337)。ほかの種類の図に書いた行は、2 つの図の種類だけの語の誤りで止める。
 * `item` は量の図 (#3560) と集合の重なりの図 (#3620) でも項目と集まりの行として書け、その行は項目のブロックと集まりの円のブロックが行の形で先に読む
 */
const LINEUP_OR_TRY = ["item", "line"];
/**
 * 手順の図と列の図だけに書ける量の目盛りの行の頭の語 (#3880)。目盛りの読み方は書ける 2 つの図の種類の図でだけ後から読むので、
 * ほかの種類の図に書いた行は、読み方を読まずに 2 つの図の種類だけの語の誤りで止める。書ける図の種類はブロックの定義から引く
 */
const FLOW_OR_LINEUP = ["gauge"];
/**
 * 場面の行の頭の語 (#3878)。場面の読み方も手順の図と列の図の図でだけ後から読むので、ほかの種類の図に書いた行は、
 * 読み方を読まずに目盛りと同じ 2 つの図の種類だけの語の誤りで止める
 */
const SCENE_HEADS = ["scene", "stop"];
/** 箱を持たずに描ける図の種類。ほかの種類の図は箱が 1 つも無いと止める。手順の図は判断だけでも描け、箱も判断も無い図は判断のブロックが止める (#3561) */
const BOXLESS: readonly KindName[] = [
  "git",
  "time",
  "tree",
  "try",
  "chart",
  "flow",
  "mind",
  "er",
  "venn",
  "compare",
  "table",
  "plan",
  "sum",
  "scale",
  "heat",
  "stat",
  "parts",
];

/** 記法を読んで、描く処理の形 (版1と同じ欄と並び) に組む。原本 (版2) へは `parseNotation` が `fromModel` で移す (#3346) */
/**
 * 1 行目に `note` を書ける図の種類。箱の説明を押すと出る札で見せられる図 (#3877) は札のブロックの付け方から導き、
 * 列の図は箱とチップの説明を札に移さず、目盛りの内訳の札 (#4040) だけを持つ
 */
const NOTE_KINDS: readonly string[] = [...blockKinds("pop"), "lineup"];

/**
 * 図の種類の行の属性ごとの、書ける図の種類。見た目 (`shape`) は量の図 (#3560) と列の図 (#3625) と集合の重なりの図 (#3635) と2つの軸で置く図 (#3637) と回り続ける図 (#3638) と量の行き先の図 (#3641)、
 * 1 点の件数 (`unit`) は点で数える見た目の量の図と集合の重なりの図 (#3635)、表 (`table`) は2つの軸で置く図 (#3637)、回る向き (`turn`) は回り続ける図 (#3638)、
 * 箱の説明の見せ方 (`note`) は札のブロックを使える図 (#3877) と列の図 (#4040)、場面の見せ方 (`scenes`) は場面を書ける図 (#3878)
 */
const HEAD_KINDS: Readonly<Record<string, readonly string[]>> = {
  shape: [
    "chart",
    "lineup",
    "venn",
    "matrix",
    "cycle",
    "sankey",
    "sequence",
    "try",
    "pipe",
    "architecture",
    "flow",
    "compare",
  ],
  unit: ["chart", "venn", "scale", "lineup", "try"],
  pattern: ["chart"],
  curve: ["chart"],
  tag: ["chart"],
  back: ["chart"],
  axis: ["chart"],
  align: ["chart"],
  mark: ["chart"],
  form: ["chart"],
  table: ["matrix"],
  turn: ["cycle"],
  note: NOTE_KINDS,
  scenes: SCENE_KINDS,
};

/** 書いている場面 (#3878)。`scene` の行と名前と、読み終えた段と止まる理由 */
interface SceneDraft {
  source: SourceLine;
  name: string;
  steps: Step[];
  stop?: string;
}

function parseLines(
  lines: SourceLine[],
  m: Messages,
  lang: NotationLang,
  notices: LineError[],
  defaultNote?: NoteMode,
): DiagramModel {
  let headAt = lines.findIndex((source) => !isBlankOrComment(source));
  const define: UserBlock[] = [];
  const first = lines[headAt];
  if (first && versionLine(first) !== undefined) {
    const reader = userBlockReader();
    if (!reader) throw fail(first, 0, m.blockNotLoaded("blocks"));
    const read = reader.readBlockLines(lines, headAt, lang);
    define.push(...read.blocks);
    defineUserBlocks(read.blocks);
    headAt = read.next;
  }
  const head = lines[headAt];
  if (!head) throw new NotationError(1, 1, m.noHead);
  const kind = head.text.split(/\s/u)[0] ?? "";
  if (!isOneOf(KINDS, kind)) {
    const old = oldForm(head.text, false);
    throw fail(head, 0, old ? m.oldForm(old.word, old.shape) : m.badHead);
  }
  const kindFolder = (KIND_FOLDERS as unknown as Readonly<Record<string, Kind>>)[kind] as Kind;
  /** 宣言と段を省いた短い記法を読む図の種類か (#3438) */
  const short = kindFolder.short === true;
  const titled = readName(head, kind.length, m);
  if (titled.value === "" && !short) throw fail(head, 0, m.badHead);
  // 短い記法の 1 行目は図の種類の語だけでよい。原本の題は空にできないので、図の種類の語を題にする
  const title = titled.value === "" ? kind : titled.value;
  const headAttrs = titled.rest < head.text.length ? readAttrs(head, titled.rest, ATTRS.diagram ?? [], m) : new Map<string, Attr>();
  const view = viewOf(head, headAttrs.get("view"), m);
  // 時系列図の見た目 (#3720)。値は生存線のブロックが最初の段を始める時に確かめ、書いた図だけが値の持ち分の行 (hold) を書ける
  const sequenceShape = kind === "sequence" ? (headAttrs.get("shape")?.value as SequenceShape | undefined) : undefined;
  // 図の種類の行の属性は、書ける図の種類 (`HEAD_KINDS`) のほかの図には書けない。
  // 値は図の種類のブロックが確かめる。量の図の見た目は見た目のブロック、列の図の見た目はチップのブロック、集合の重なりの図の見た目は集まりの円のブロック、
  // 2つの軸で置く図の見た目は軸のブロック、回り続ける図の見た目と回る向きは輪のブロック、量の行き先の図の見た目は量の帯のブロック、
  // 時系列図の見た目 (#3720) は生存線のブロックが確かめる。選べる図の見た目 (#3873) は網のブロックが確かめ、場面の見た目は選べる図にだけ書ける
  const scenesShape = headAttrs.get("shape");
  if (scenesShape?.value === "scenes" && kind !== "try") throw fail(head, scenesShape.at, m.headOnlyAttr("shape: scenes", ["try"]));
  for (const [key, kinds] of Object.entries(HEAD_KINDS)) {
    const attr = headAttrs.get(key);
    if (attr && !kinds.includes(kind)) throw fail(head, attr.at, m.headOnlyAttr(key, kinds));
  }
  const shape = headAttrs.get("shape");
  const shapes = kindFolder.notation?.shapes;
  const legacyOperation = kindFolder.operationPresentation === true && shape?.value === "legacy";
  if (kind === "pipe" && shape && !legacyOperation)
    throw fail(head, shape.at, m.shapeValues(kind, ["legacy"]));
  if (shape && shapes && !isOneOf(shapes, shape.value))
    throw fail(head, shape.at, m.shapeValues(kind, shapes));
  const unit = headAttrs.get("unit");
  // 場面の見せ方 (#3878)。書かない図は並べる見せ方で描く
  const scenesAttr = headAttrs.get("scenes");
  if (scenesAttr && !isOneOf(SCENE_SHOWS, scenesAttr.value)) throw fail(head, scenesAttr.at, m.badScenes);
  const sceneShow = scenesAttr?.value as SceneShow | undefined;
  // 箱の説明を札で見せるか (#3877)。1 行目の値が頁の既定に勝ち、札で見せられない種類の図には頁の既定が効かない
  const pop = NOTE_KINDS.includes(kind) && (noteModeOf(head, headAttrs.get("note"), m) ?? defaultNote) === "pop";

  // 図の種類の決まりを持つブロック (定義の `always`) の読み方は、行が無くても要る
  const always = kindNeeds(kind).find((name) => !readingLoaded(name));
  if (always !== undefined) throw fail(head, 0, m.blockNotLoaded(always));
  /** この図の種類で使える、持っている読み方。ブロックの並び (`rank`) の順 */
  const own = loadedReadings().filter(({ block }) => fits(block, kindFolder));
  /** この図の種類で使える読み方が持つ、名前 `key` の手続き。ブロックの並びの順 */
  const hooks = <K extends Hook>(key: K): NonNullable<BlockReading[K]>[] =>
    own.flatMap(({ reading }) =>
      reading[key] === undefined ? [] : [reading[key] as NonNullable<BlockReading[K]>],
    );
  const readers = headReaders().get(kind)!;
  const isGit = kind === "git";
  const isTime = kind === "time" || kindFolder.notation?.calendar;
  const isLineup = kind === "lineup";
  const isTry = kind === "try";
  const ids = new Set<string>();
  /** 宣言の行でブロックが組む欄 (区画と箱と、中身の帯と、時間軸の図の物差しの欄と、状態遷移図の道と、枝分かれの図の枝と札) */
  const figure: FigureDraft = {
    regions: [],
    boxes: [],
    meters: [],
    paths: [],
    branches: [],
    git: { commits: new Set(), tips: new Map(), head: { at: null, on: null }, deleted: new Set() },
    time: { rows: [], tasks: [], points: [], pending: [], settled: false, needle: 0 },
    tree: { boxes: new Map(), parents: new Map() },
    mind: { levels: new Map() },
    matrix: { axes: [], items: [] },
    lineup: { items: [], roles: [], sealed: new Set(), ...(shape && kind === "lineup" ? { shape } : {}) },
    try: { parts: [], items: [], sides: [], checks: [], pending: [] },
    pipe: { holds: [], opened: [] },
    chart: {
      items: [],
      ...(shape && kind === "chart" ? { shape } : {}),
      ...(unit && kind === "chart" ? { unit } : {}),
      ...(kind === "chart" ? { unitLabel: headAttrs.get("unit-label") } : {}),
      pattern: headAttrs.get("pattern"),
      look: {
        curve: headAttrs.get("curve"),
        tag: headAttrs.get("tag"),
        back: headAttrs.get("back"),
        axis: headAttrs.get("axis"),
        align: headAttrs.get("align"),
        mark: headAttrs.get("mark"),
        form: headAttrs.get("form"),
      },
    },
    flow: { choices: [], paths: [], lines: [], main: [], side: [], forked: [] },
    er: { tables: [], refs: [], lines: [] },
    venn: { sets: [], now: new Map(), writes: [], nones: [], step: -1, ...(shape && kind === "venn" ? { shape } : {}), ...(unit && kind === "venn" ? { unit } : {}) },
  };
  const { regions, boxes, paths, branches, time } = figure;
  const steps: Step[] = [];
  let building: StepDraft | undefined;
  let rest = lines.slice(headAt + 1);
  /** `step` の行を 1 つも書かない短い記法の図か。線 1 本を 1 段にする (#3438) */
  const hasSteps = rest.some(
    (source) =>
      !isBlankOrComment(source) && !EDGE.test(source.text) && /^step(?:\s|$)/u.test(source.text),
  );
  const lineSteps = (short || kind === "flow") && !hasSteps;
  if (lineSteps && kind === "flow") {
    const routes = rest.flatMap((source) => {
      const edge = EDGE.exec(source.text);
      return edge ? [{ source, from: edge[1]!, to: edge[2]! }] : [];
    });
    if (routes.length > 0) {
      const ordered: SourceLine[] = [];
      while (routes.length > 0) {
        const destinations = new Set(routes.map((route) => route.to));
        const next = routes.findIndex((route) => !destinations.has(route.from));
        ordered.push(routes.splice(Math.max(0, next), 1)[0]!.source);
      }
      let route = 0;
      rest = rest.map((source) => (EDGE.test(source.text) ? ordered[route++]! : source));
    }
  }
  /** 箱を宣言しない図で、線に出た名前から最初に導いた箱の行と位置 (#3438)。導いた後に宣言の行が来たら、ここを宣言の無い名前の誤りとして示す */
  let inferred: { source: SourceLine; at: number; id: string } | undefined;
  /** 名札から箱の名前を引く。箱でない端は名札のまま */
  const nameOf = (id: string): string => boxes.find((box) => box.id === id)?.name ?? id;
  /** 全ての宣言を読んでから確かめる宣言を、もう確かめたか */
  let settled = false;
  /** 書いた場面と、書いている場面 (#3878)。場面の段は共通の段 (`steps`) と分けて場面ごとに積む */
  const scenes: SceneDraft[] = [];
  let scene: SceneDraft | undefined;
  /**
   * 共通の段を読み終えた時の、図の種類が段を読みながら積む状態の写し (#3878)。手順の図の本筋と読んだ線、列の図の封をした列。
   * 場面ごとに共通の段の終わりから読み直し、前の場面の段が次の場面の確かめ (前へ戻る線、封をした列の並び) に混ざらないようにする
   */
  let shared:
    | {
        main: string[];
        side: string[];
        forked: string[];
        lines: FigureDraft["flow"]["lines"];
        sealed: string[];
      }
    | undefined;

  const declare = (source: SourceLine, id: string, at: number): void => {
    // 箱を導いた後の宣言は、箱を宣言した図の宣言の無い名前として、最初に導いた名前を示して止める (#3438)
    if (inferred) throw fail(inferred.source, inferred.at, m.undeclaredBox(inferred.id));
    if (ids.has(id)) throw fail(source, at, m.duplicate(id));
    ids.add(id);
  };
  /**
   * 線の端などに書いた箱の名札。箱を 1 つも宣言しない短い記法の図は、出た名前を出た順に箱にし (#3438)、
   * 前に導いた箱と 1 字だけ違う名前は、図を描いたまま知らせる
   */
  const boxAt = (source: SourceLine, id: string, at: number): string => {
    if (boxes.some((box) => box.id === id)) return id;
    if (regions.some((region) => region.id === id)) throw fail(source, at, m.groupForBox(id));
    if (!short || (boxes.length > 0 && !inferred)) throw fail(source, at, m.undeclaredBox(id));
    notReserved(source, id, at);
    const like = boxes.find((box) => similarNames(id, box.id));
    if (like) notices.push({ line: source.line, column: columnOf(source, at), message: m.similarBox(id, like.id) });
    inferred ??= { source, at, id };
    ids.add(id);
    boxes.push({ id, name: id });
    return id;
  };
  /**
   * 線の端。図の種類が箱のほかに書ける名札 (状態遷移図の始まりと終わりの印、枝分かれの図の枝と commit、時間軸の図の節目、木の図の木の箱) は、
   * その決まりを持つブロックが確かめる
   */
  const endAt = (source: SourceLine, id: string, at: number, side: "from" | "to"): string => {
    for (const end of hooks("endAt")) {
      const found = end(source, id, at, side, state);
      if (found !== undefined) return found;
    }
    return boxAt(source, id, at);
  };
  /** 図の種類が名札に使えない名前 (状態遷移図の始まりと終わりの印、枝分かれの図の `HEAD`、時間軸の図の `now`) は、その決まりを持つブロックが止める */
  const notReserved = (source: SourceLine, id: string, at: number): void => {
    for (const reserved of hooks("reserved")) reserved(source, id, at, state);
  };
  /** 宣言の行の名札を、使えない名前でも宣言済みでもない名札として取る */
  const claim = (source: SourceLine, id: string, at: number): void => {
    notReserved(source, id, at);
    declare(source, id, at);
  };
  /** 段の中に書く行の、書き先の段。最初の `step` より前なら誤り */
  const inStep = (source: SourceLine): StepDraft => {
    if (!building && kindFolder.implicitStep && !hasSteps) {
      settle();
      openStep({ source, title, sources: [], events: [] });
    }
    if (!building) throw fail(source, 0, m.stepLineBeforeStep);
    return building;
  };
  /** 宣言の行。最初の `step` より後か、段を書かない図の最初の線より後なら誤り */
  const beforeSteps = (source: SourceLine): void => {
    // 場面 (#3878) の後ろも段の後ろと同じく宣言を書けない
    if (building || scenes.length > 0) throw fail(source, 0, m.declarationInStep);
    if (lineSteps && steps.length > 0) throw fail(source, 0, m.declarationAfterLine);
  };
  /** 全ての宣言を読んでから確かめる宣言を、最初の段を始める時か記法の終わりに 1 度だけ確かめる */
  const settle = (): void => {
    if (settled) return;
    settled = true;
    for (const check of hooks("settle")) check(state, head);
  };
  /** 書いている段を閉じる。開いたままの区画と、全ての宣言を読んでから確かめる宣言を確かめてから、段を段の並びへ足す */
  const closeStep = (): void => {
    if (figure.group) throw fail(figure.group.source, 0, m.unclosedGroup(figure.group.id));
    settle();
    if (!building) return;
    // 短い記法の図の `say` を書かない段は、段の線の名前から本文を導く (#3438)。線も無ければ本文の無い段の誤りになる
    if ((short || kind === "flow" || kindFolder.implicitStep) && building.body === undefined)
      building.body =
        derivedBody(building.events, nameOf) ??
        (kind === "flow" || kindFolder.implicitStep ? [building.title] : undefined);
    // 場面の中の段は場面の段に積み、`stop` を書いた段で場面が止まる (#3878)
    (scene?.steps ?? steps).push(stepOf(building, m));
    if (scene && building.stop !== undefined) scene.stop = building.stop;
  };
  const openStep = (draft: StepDraft): void => {
    // 場面の後ろに場面の外の段は書けず、止まる段の後ろに同じ場面の段は書けない (#3878)
    if (scenes.length > 0 && !scene) throw fail(draft.source, 0, m.stepAfterScenes);
    if (scene?.stop !== undefined) throw fail(draft.source, 0, m.afterStop);
    building = draft;
    for (const begin of hooks("beginStep")) begin(state);
  };
  /**
   * `scene <名前>` の行で場面を書き始める (#3878)。書いている段を閉じ、図の種類が段を読みながら積む状態を、
   * 最初の場面では写しに取り、次からの場面では写しに戻して、どの場面も共通の段の終わりから読む
   */
  const openScene = (source: SourceLine, name: string): void => {
    if (scene) throw fail(source, 0, m.sceneInScene);
    if (name === "") throw fail(source, 0, m.emptyScene);
    if (scenes.some((s) => s.name === name)) throw fail(source, "scene".length + 1, m.sceneTwice(name));
    if (scenes.length >= SCENE_MOST) throw fail(source, 0, m.sceneMost(SCENE_MOST));
    closeStep();
    building = undefined;
    const { flow, lineup } = figure;
    if (shared === undefined) shared = { main: [...flow.main], side: [...flow.side], forked: [...flow.forked], lines: [...flow.lines], sealed: [...lineup.sealed] };
    else {
      flow.main.splice(0, flow.main.length, ...shared.main);
      flow.side.splice(0, flow.side.length, ...shared.side);
      flow.forked.splice(0, flow.forked.length, ...shared.forked);
      flow.lines.splice(0, flow.lines.length, ...shared.lines);
      lineup.sealed.clear();
      for (const lane of shared.sealed) lineup.sealed.add(lane);
    }
    scene = { source, name, steps: [] };
    scenes.push(scene);
  };
  /** `end` の行で書いている場面を閉じる (#3878) */
  const closeScene = (): void => {
    closeStep();
    building = undefined;
    scene = undefined;
  };
  /** 段を書かない図の線の行を 1 段にして始める (#3438)。題は線を読んだ後に `closeLineStep` が付ける */
  const openLineStep = (source: SourceLine): void => {
    closeStep();
    openStep({ source, title: "", sources: [], events: [] });
  };
  /** 線 1 本の段を、線から導いた題で閉じる。次の行は段の外の行として読む */
  const closeLineStep = (edge: EdgeEvent): void => {
    if (building) building.title = lineText(edge, nameOf);
    closeStep();
    building = undefined;
  };
  /** ブロックの読む処理が受ける、読んでいる記法の状態 */
  const declared = (id: string): boolean => ids.has(id);
  const current = (): StepDraft | undefined => building;
  /**
   * 図の種類だけの行の頭の語を、ほかの種類の図に書いた時の誤りの文。
   * 区画の行のように、図の種類だけのブロックが読む処理で自分で断る語の図の種類は持たない
   */
  const onlyIn: Partial<Record<KindName, (word: string) => string>> = { git: m.gitOnly, time: m.timeOnly, tree: m.treeOnly, lineup: m.lineupOnly, try: m.tryOnly, pipe: m.pipeOnly, flow: m.flowOnly, mind: m.mindOnly, matrix: m.matrixOnly, er: m.erOnly, cards: m.cardsOnly };
  /** 線の列。持つ図の種類 (時間軸の図) のブロックが読み、ほかの種類の図に書いた列は誤りで止める */
  const columns: ParseState["columns"] = (source, from, to, attrs, end) => {
    const [read] = hooks("columns");
    if (read) return read(source, from, to, attrs, end, state);
    const given = TIME_EDGE_ATTRS.flatMap((name) => {
      const attr = attrs.get(name);
      return attr ? [{ name, attr }] : [];
    })[0];
    if (given) throw fail(source, given.attr.at, m.timeOnly(given.name));
    return {};
  };
  const state: ParseState = {
    m,
    lang,
    kind,
    rules: kindFolder.notation,
    attrs: {
      ...ATTRS,
      ...Object.fromEntries(
        Object.entries(PLACE_ATTRS).map(([key, values]) => [
          key,
          [...(ATTRS[key] ?? []), ...values],
        ]),
      ),
    },
    edgeFlags: kindFolder.notation?.edgeFlags,
    head: headAttrs,
    pop,
    inStep,
    current,
    scene: () => scene?.name,
    openScene,
    closeScene,
    closeStep,
    openStep,
    beforeSteps,
    boxAt,
    declare,
    declared,
    notReserved,
    claim,
    endAt,
    columns,
    figure,
    reader: (word) => readers.get(word),
  };
  /** 行が使うブロックの読み方を持っているか確かめる。持っていなければ、ブロックの名前を名指して止める */
  const needed = (source: SourceLine, line: LineView): void => {
    const missing = lineNeeds(line, kind).find((name) => !readingLoaded(name));
    if (missing !== undefined) throw fail(source, 0, m.blockNotLoaded(missing));
  };
  /** 行の形で読む行を、定義の `lines` が当たるブロックの読み方で読む。読んだら true */
  const taken = (source: SourceLine, line: LineView): boolean =>
    own.some(({ block, reading }) => reading.take !== undefined && (block.lines ?? []).some((match) => matches(match, line)) && reading.take(source, state, line));

  /** 名前 `name` の足したブロックの定義。無いか、元のブロックが `want` でなければ、行の `at` の字を指して止める */
  const added = (source: SourceLine, name: string, at: number, want: UserBlock["base"]): UserBlock => {
    const found = userBlock(name);
    if (!found) throw fail(source, at, m.userBlocks.undefinedBlock(name));
    if (found.base !== want) throw fail(source, at, m.userBlocks.wrongBase(name, found.base, want));
    return found;
  };

  const placeRows: SourceLine[] = [];
  let placeGap: Gap | undefined;
  let menu: MenuPlace | undefined;
  const info: { entry: ReturnType<typeof readInfo>; line: SourceLine }[] = [];
  const about: { entry: ReturnType<typeof readAbout>; line: SourceLine }[] = [];
  for (let i = 0; i < rest.length; i++) {
    const source = rest[i];
    if (!source || isBlankOrComment(source)) continue;
    const text = source.text;
    // 使う人が足すブロック (#3399)。定義の並びと、`+` の語で書いた箱と線の行は、行の頭の語より先に読む。
    // `block` と `blocks` は名札にも書けるので、名札の次に `->` が来る行は線と読む (CCIP の見本の `block -> Verifier`)
    const named = EDGE.test(text);
    if (!named && /^menu\s*:/u.test(text)) {
      beforeSteps(source);
      const value = text.slice(text.indexOf(":") + 1).trim();
      if (!isOneOf(MENU_PLACES, value) || menu !== undefined)
        throw fail(
          source,
          0,
          menu !== undefined
            ? lang === "ja"
              ? "menu は1行だけ書ける"
              : "Write menu only once"
            : lang === "ja"
              ? "menu は auto、right、below、inside のいずれか"
              : "menu must be auto, right, below, or inside",
        );
      menu = value;
      continue;
    }
    if (!named && /^info(?:\s|$)/u.test(text)) {
      beforeSteps(source);
      info.push({ entry: readInfo(source, lang), line: source });
      continue;
    }
    if (!named && /^about(?:\s|$)/u.test(text)) {
      beforeSteps(source);
      about.push({ entry: readAbout(source, lang), line: source });
      continue;
    }
    if (!named && versionLine(source) !== undefined) {
      beforeSteps(source);
      // 定義を読む処理は後から読む (軽い入口は `loadFor` が読む)。読んでいなければ止める
      const reader = userBlockReader();
      if (reader === undefined) throw fail(source, 0, m.blockNotLoaded("blocks"));
      const read = reader.readBlockLines(rest, i, lang, new Set(define.map((b) => b.name)));
      define.push(...read.blocks);
      defineUserBlocks(read.blocks);
      i = read.next - 1;
      continue;
    }
    if (!named && /^block(?:\s|$)/u.test(text)) throw fail(source, 0, m.userBlocks.versionMissing);
    // 段を書かない短い記法の図は、線の行ごとに 1 段を始める (#3438)。状態遷移図でも道にせず、段として読む
    const lineStep = lineSteps && (named || USER_EDGE.test(text));
    if (lineStep) openLineStep(source);
    const userHead = USER_HEAD.exec(text)?.[0];
    if (userHead !== undefined) {
      added(source, userHead, 0, "box");
      // 箱の行として読む。名前の分だけ列をずらし、後ろの字の誤りが元の行の列を指すようにする
      const asBox: SourceLine = { ...source, text: `box${text.slice(userHead.length)}`, column: source.column + Array.from(userHead).length - "box".length };
      const before = boxes.length;
      readers.get("box")?.(asBox, state, (offset) => rest[i + offset]);
      for (const box of boxes.slice(before)) box.block = userHead;
      continue;
    }
    const userEdge = USER_EDGE.exec(text);
    if (userEdge) {
      const [from, name] = [userEdge[1] ?? "", userEdge[2] ?? ""];
      const at = userEdge.indices?.[2]?.[0] ?? from.length;
      added(source, name, at, "edge");
      // 線の行として読む。名前を同じ長さの矢印に替え、後ろの字の誤りが元の行の列を指すようにする
      const arrow = `->${" ".repeat(Math.max(0, name.length - 2))}`;
      const asEdge: SourceLine = { ...source, text: `${text.slice(0, at)}${arrow}${text.slice(at + name.length)}` };
      const edge = EDGE.exec(asEdge.text);
      if (!edge) throw fail(source, at, m.edgeShape);
      const read = readEdgeLine(asEdge, edge, state);
      read.block = name;
      for (const after of hooks("afterEdge")) after(read, state, asEdge);
      if (lineStep) closeLineStep(read);
      continue;
    }
    const line = lineView(text, building !== undefined);
    needed(source, line);
    // 行の頭の語でなく行の形で読む行 (時間軸の図の針、状態遷移図の道、枝を切る行、試す図のチップと中身と線) は、その行を読むブロックが先に読む
    if (taken(source, line)) continue;
    // 名札の次に `->` が来る行は、名札が行の頭の語と同じ綴りでも線と読む
    const edge = EDGE.exec(text);
    if (edge) {
      const read = readEdgeLine(source, edge, state);
      for (const after of hooks("afterEdge")) after(read, state, source);
      if (lineStep) closeLineStep(read);
      continue;
    }
    const { word } = line;
    if (word === "gap" || (word === "row" && kindFolder.notation?.placement)) {
      requirePlacement(source, 0, word, state);
      beforeSteps(source);
      if (word === "row") placeRows.push(source);
      else {
        if (placeGap)
          throw fail(source, 0, lang === "ja" ? "gap は1行だけ書ける" : "Write gap only once");
        placeGap = readGap(source, state);
      }
      continue;
    }
    if (word === "row" && !readers.has(word)) requirePlacement(source, 0, word, state);
    // パイプ図の置き方の行 (Tracelyth #165) は槽のブロックが読む。パイプ図の外では、その読み方を読まない図でも、
    // パイプ図だけの行と同じ文で断る (#3720)
    if ((word === "layout" || word === "numbers") && kind !== "pipe")
      throw fail(source, 0, m.pipeOnly(word));
    // 列の図のチップと並びの語は試す図でも書け、ほかの種類の図に書いた行は 2 つの図の種類だけの語の誤りで止める (#3337)
    if (LINEUP_OR_TRY.includes(word) && !isLineup && !isTry) throw fail(source, 0, word === "item" ? m.itemOnly : m.lineupOrTryOnly(word));
    if (FLOW_OR_LINEUP.includes(word) && !blockKinds("gauge").includes(kind)) throw fail(source, 0, m.flowOrLineupOnly(word));
    if (SCENE_HEADS.includes(word) && !(SCENE_KINDS as readonly string[]).includes(kind)) throw fail(source, 0, m.flowOrLineupOnly(word));
    const only = ONLY_HEADS.get(word);
    // 残高と書き換える値の hold の行は、パイプ図の部品で描く時系列図 (`[shape: pipe]`) の列の頭の下の器と札にも使う (Tracelyth #93、#3720)。
    // 見た目を書かない時系列図は値の持ち分を描かないので、今どおり断る
    const refuse =
      only === undefined ||
      only === kind ||
      readers.has(word) ||
      (word === "hold" && sequenceShape !== undefined)
        ? undefined
        : onlyIn[only];
    if (refuse) throw fail(source, 0, refuse(word));
    if (!isOneOf(HEADS, word)) {
      const old = oldForm(text, building !== undefined);
      if (old) throw fail(source, 0, m.oldForm(old.word, old.shape));
      // 矢印の先を書き忘れた線の行は、行の頭の語でなく線の行の形で断る。頭の名札は正しく、直す所は矢印の後ろなので (#3468)
      const cut = EDGE_WITHOUT_TARGET.exec(text);
      const userCut = cut ? null : USER_EDGE_WITHOUT_TARGET.exec(text);
      const missing = cut ?? userCut;
      if (missing) {
        if (isLineup) throw fail(source, 0, m.lineupNoEdge);
        if (userCut) added(source, userCut[2] ?? "", userCut.indices?.[2]?.[0] ?? 0, "edge");
        throw fail(source, missing[0].length, m.edgeShape);
      }
      throw fail(source, 0, m.unknownHead(word));
    }
    for (const check of hooks("checkHead")) check(source, word, state);
    const reader =
      readers.get(word) ??
      (word === "hold" && sequenceShape !== undefined
        ? headReaders().get("pipe")?.get("hold")
        : undefined);
    if (reader) {
      // 下の行まで続けて読んだ処理は、読み終えた続きの行の数を返す
      const read = reader(source, state, (offset) => rest[i + offset]);
      if (typeof read === "number") i += read;
      continue;
    }
  }
  closeStep();
  if (scene) throw fail(scene.source, 0, m.unclosedScene(scene.name));

  for (const finish of hooks("finish")) finish(state, head);
  if (boxes.length === 0 && !BOXLESS.includes(kind)) throw fail(head, 0, m.noBoxes);
  if (steps.length === 0 && kindFolder.implicitStep) steps.push({ title, body: title, events: [] });
  if (steps.length === 0) throw fail(head, 0, m.noSteps);
  for (const verify of hooks("verify")) verify(state, head);
  const carry = readCarryHead(head, headAttrs.get("carry"), kindFolder, m);
  // 共有のブロック集から引いた定義も原本の定義の欄に入れ、原本だけを受け取った側でも同じ図を描けるようにする (#3455)
  define.push(...sharedBlocksUsed().filter((b) => !define.some((own) => own.name === b.name)));

  const orderedRows = placementRows(
    placeRows,
    [
      ...boxes.map((b) => b.id),
      ...figure.er.tables.map((t) => t.id),
      ...figure.flow.choices.map((c) => c.id),
      ...(kindFolder.notation?.placement?.endpoints ?? []),
    ],
    state,
  );
  const result: DiagramModel = {
    ...(placeGap || orderedRows
      ? {
          placement: {
            ...(orderedRows ? { rows: orderedRows } : {}),
            ...(placeGap ? { gap: placeGap } : {}),
          },
        }
      : {}),
    version: MODEL_VERSION,
    kind,
    title,
    ...(carry ? { carry } : {}),
    ...(view ? { view } : {}),
    ...(pop ? { note: "pop" as const } : {}),
    ...(menu ? { menu } : {}),
    ...(about.length ? { about: about.map(({ entry }) => entry) } : {}),
    ...(info.length ? { info: info.map(({ entry }) => entry) } : {}),
    ...(define.length > 0 ? { define: { format: 1, blocks: define } } : {}),
    ...(regions.length > 0 ? { regions } : {}),
    boxes,
    ...(figure.columns ? { columns: figure.columns } : {}),
    ...(figure.valueScale ? { valueScale: figure.valueScale } : {}),
    ...(figure.density ? { density: figure.density } : {}),
    ...(figure.annotation !== undefined ? { annotation: figure.annotation } : {}),
    ...(figure.strip
      ? {
          strip:
            figure.meters.length > 0 ? { ...figure.strip, meters: figure.meters } : figure.strip,
        }
      : {}),
    // 量の目盛り (#3880) は目盛りのブロックが確かめてから宣言の順に積んだ
    ...(figure.gauge && figure.gauge.length > 0 ? { gauge: figure.gauge.map((draft) => draft.gauge) } : {}),
    steps,
    // 場面 (#3878)。見せ方を書かない図は並べる見せ方
    ...(scenes.length > 0 ? { scenes: { show: sceneShow ?? "stack", list: scenes.map((s): DiagramScene => ({ name: s.name, steps: s.steps, ...(s.stop !== undefined ? { stop: s.stop } : {}) })) } } : {}),
    ...(paths.length > 0 ? { state: { paths } } : {}),
    ...(kind === "flow" ? { flow: { choices: figure.flow.choices, paths: figure.flow.paths } } : {}),
    ...(isGit ? { git: { branches } } : {}),
    // 列の図の見た目 (#3625) はチップのブロックが `layers` と確かめた
    ...(isLineup
      ? {
          lineup: {
            items: figure.lineup.items,
            ...(figure.lineup.roles.length > 0 ? { roles: figure.lineup.roles } : {}),
            ...(figure.lineup.shape ? { shape: figure.lineup.shape.value as LineupShape } : {}),
            ...(unit && isLineup ? { unit: unit.value } : {}),
          },
        }
      : {}),
    ...(isTry
      ? {
          try: {
            parts: figure.try.parts,
            items: figure.try.items,
            ...(figure.try.sides.length > 0 ? { sides: figure.try.sides } : {}),
            ...(figure.try.checks.length > 0 ? { checks: figure.try.checks } : {}),
            // 場面を選ぶ見た目 (#3873)。ほかの値は網のブロックが断った
            ...(scenesShape?.value === "scenes" ? { shape: "scenes" as const } : {}),
            ...(unit ? { unit: unit.value } : {}),
          },
        }
      : {}),
    ...(figure.pipe.holds.length > 0 ? { pipe: { holds: figure.pipe.holds } } : {}),
    // 図の種類のブロックが確かめてから組んだ欄。量の図 (#3560) と表どうしの関係の図 (#3618) と2つの軸で置く図 (#3622) と集合の重なりの図 (#3620) の欄と、
    // 回り続ける図の見た目と向き (#3638)。組むのは後から読むブロックの読み方なので、最初に読む記法を読む処理に種類ごとの組み方を持たない
    ...figure.root,
    ...(legacyOperation ? { operationShape: "legacy" as const } : {}),
    ...(shape && shapes && !legacyOperation
      ? kind === "flow"
        ? { flowLayout: "down" as const }
        : { [kind]: { shape: shape.value } }
      : {}),
    // 時系列図の見た目 (#3720)。値は生存線のブロックが最初の段を始める時に確かめた。生存線の並びは、短い記法が段の中で導いた箱まで含めた箱の並び。
    // 生存線のブロックの組み方 (`lifelinesOf`) と同じ並びで、記法を読む処理は時系列図だけのブロックを読まない (#3350)
    ...(sequenceShape !== undefined ? { sequence: { lifelines: figure.boxes.map((box) => box.id), shape: sequenceShape } } : {}),
    ...(isTime && time.scale
      ? {
          time: {
            scale: time.scale,
            ...(time.period ? { period: time.period } : {}),
            rows: time.rows,
            ...(time.tasks.length > 0 ? { tasks: time.tasks } : {}),
            ...(time.points.length > 0 ? { points: time.points } : {}),
            ...(time.zoom ? { zoom: time.zoom } : {}),
          },
        }
      : {}),
  };
  if (about.length) {
    const known = aboutTargets(result);
    const seen = new Set<string>();
    for (const { entry, line } of about) {
      const problem = aboutProblem(entry.id, seen, known, lang);
      if (problem) throw fail(line, 6, problem);
    }
  }
  if (info.length) {
    const targets = aboutTargets(result);
    const seen = new Set<string>();
    for (const { entry, line } of info) {
      const problem = infoProblem(entry, seen, targets, lang);
      if (problem) throw fail(line, 5, problem);
    }
  }
  return result;
}

import { notationReader } from "./kinds/registry";

/** 見出しだけを読む。図を描く部品や図で使う絵柄は読み込まない。 */
export function notationHeading(notation: string): Pick<Diagram, "kind" | "title"> | undefined {
  const head = diagramHeading(notation);
  const kind = head?.text.split(/\s/u, 1)[0] ?? "";
  if (!head || !isOneOf(KINDS, kind)) return undefined;
  try {
    const m = messagesFor("en");
    const { namedHeading } = KIND_FOLDERS[kind];
    const title = namedHeading
      ? readDeclared(head, kind, namedHeading, m).name
      : readName(head, kind.length, m).value;
    return { kind, title: title || kind };
  } catch {
    return undefined;
  }
}

export function parseNotation(notation: string, options: ParseOptions = {}): Parsed {
  const lang = options.lang ?? DEFAULT_LANG;
  try {
    const native = notationReader(notation);
    if (native) {
      const tokens = tokenize(notation);
      const named = tokens.filter((line) => /^(?:about|info)(?:\s|$)/u.test(line.text));
      const removed = new Set(named.map(({ line }) => line));
      const text = named.length
        ? notation
            .split(/\r?\n/u)
            .map((line, index) => (removed.has(index + 1) ? "" : line))
            .join("\n")
        : notation;
      const read = native.read(text, lang, options.note);
      if (!read.ok || !named.length)
        return read.ok ? { ...read, diagram: markParsed(read.diagram) } : read;
      const targets = aboutTargets({
        model: toModel(read.diagram),
        blocks: read.diagram.blocks,
        source: read.diagram,
      });
      const seen = new Set<string>();
      const first = tokens.find((line) => /^step\s/u.test(line.text));
      const infoSeen = new Set<string>();
      const about: ReturnType<typeof readAbout>[] = [];
      const info: ReturnType<typeof readInfo>[] = [];
      for (const line of named) {
        const keyword = line.text.split(/\s/u, 1)[0];
        if (first && first.line < line.line)
          throw fail(
            line,
            0,
            lang === "ja"
              ? `${keyword} は最初のステップより前に書いてください。`
              : `Write ${keyword} before the first step.`,
          );
        if (keyword === "info") {
          const entry = readInfo(line, lang);
          const problem = infoProblem(entry, infoSeen, targets, lang);
          if (problem) throw fail(line, 5, problem);
          info.push(entry);
          continue;
        }
        const entry = readAbout(line, lang);
        const problem = aboutProblem(entry.id, seen, targets, lang);
        if (problem) throw fail(line, 6, problem);
        about.push(entry);
      }
      return {
        ...read,
        diagram: markParsed({
          ...read.diagram,
          ...(about.length ? { about } : {}),
          ...(info.length ? { info } : {}),
        }),
      };
    }
    // 引数で渡した定義と図の頭の定義は、読んでいる間だけ有効にする (#3399)
    // 読んだ図には印を付け、描く時の原本の形の検査を省く (#3400)
    // 知らせ (#3438) は図を描いたまま返し、無ければ欄を持たない
    const notices: LineError[] = [];
    return withUserBlocks([options.blocks], (): Parsed => {
      const diagram = markParsed(fromModel(parseLines(tokenize(notation), messagesFor(lang), lang, notices, options.note), FORMAT_VERSION));
      return notices.length > 0 ? { ok: true, diagram, notices } : { ok: true, diagram };
    });
  } catch (error) {
    if (!(error instanceof NotationError) && !(error instanceof UserBlockFailure)) throw error;
    return { ok: false, errors: [{ line: error.line, column: error.column, message: error.message }] };
  }
}
