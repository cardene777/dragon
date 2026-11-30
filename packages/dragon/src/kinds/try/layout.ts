/**
 * 試す図 (`try`、#3337) の置き場所と段ごとの状態。見た目の元は承認した板 (網を上に、待ち行列と、prev と hash を `=` でつないだ機械の列を下に置く形)。
 *
 * 部品は書いた順に上から積む。網 (`route`) は節を列に並べ、送る側 (`from`) を左端、作る人 (`to`) を右端に置き、
 * ほかの節は道の中で前の節より右の列に置く (#3524)。待ち行列 (`queue`) はチップを縦に積み、縦に収まる数 (`most`) を持つ。
 * 機械の列 (`chain`) は新しい方から `TRY_LOOK.shown` 個のブロックを左から古い順に並べ、それより古いブロックは畳んだ印にまとめる。
 * 枠の幅 (`width`) を渡し、横に並べると字が `READABLE_PX` に届かない時は、枠の幅で縦に組む (#3366)。網の節は枠の幅に詰め、
 * 待ち行列は枠の幅いっぱいに置き、ブロックは上から古い順に積む。見た目の元は `docs/design/interactive/tx-block-narrow.pen` の案A。
 * 記録の列 (`log`、#3441) は機械の列と同じく新しい方から `TRY_LOOK.shown` 個の記録を並べ、記録は番号と印と、中のチップの名前と欄の値の行を持つ。
 * 横に並べた形では、ほかの部品が決めた図の幅に収まる数ずつ記録を並べて次の段へ折り返し、記録の列で図を広げない (#3478)。
 * 網の一番上の段で隣の名札とぶつかる名札は、1 つおきに節の上へ逃がし、網の節を名札 1 行ぶん下げる (#3478)。
 * 記録の中のチップは記録が行として描くので、記録の列に入ったチップは図の上に置き場所を持たない。
 * 網の節の関門 (#3476) で止まったチップは、網を止まった節まで運ばれて消え、関門の記録の列の記録になる。関門の記録は番号の横に再試行できるかの印を、
 * チップの行の下に止まった節の行とエラーの名前の行を分けて持つ (#3478)。
 * 入力の帯 (`ask`) と釦 (`press`) は頁の部品 (再生の部品) が描くので、図の上に置き場所を持たない。
 * 状態の部品 (`shift`、#3536) は図の箱を状態遷移図と同じ箱で、移れる道を状態遷移図の道で描く。横に並べた形は状態を書いた順に左から並べ、
 * 隣の状態へ進む道は箱の間に、戻る道と飛ぶ道は箱の下を回して引く。縦に組んだ形は状態を上から積み、戻る道と飛ぶ道を箱の右に回す。
 * 今の状態の箱の左上には印を置き、移った出来事でその道を辿って移り先の箱へ動かす。
 * 時間軸の部品 (`tick`、#3536) は上に今の量の字と物差しを、下に目盛りごとの印の列と時刻の目盛りを置き、今の目盛りに針を立てる。目盛りの字は隣とぶつからない間隔ごとに出す。
 * 木の部品 (`hash`、#3536) は木の図と同じく根を上に、葉を下に書いた順に並べ、葉の下に名札の札と中身の字を置く。根の右に最初の根の hash と、今の根が同じか食い違うかの字を置く。
 *
 * 段ごとの状態 (`states`) と出来事ごとの状態 (`moments`) は、記法を読む所と同じ手順 (`try-state.ts`) で作る。
 * 出来事ごとの状態には、その時のチップとブロックの左上の位置と、網を運ばれたチップが通る点を添え、描く部品がこれを辿って動かす。
 */
import { TRY_LOOK } from "../../look/try";
import { type ColorKey, LOOK, READABLE_PX, type TextStyle, TYPE } from "../../look/values";
import type { DiagramModel, StatePath, TryPart } from "../../schema";
import { askFields, fromsOf, intoOf, leavesOf, rootOf, tickMost, tidyAmount, type TryRecord, type TryState, TryRun } from "../../try-state";
import type { TreePlaced } from "../tree/layout";
import { TRY_TEXT } from "../../try-text";
import { DEFAULT_LANG, type NotationLang } from "../../words";
import { hasWide, textWidth } from "../../layout/measure";
import type { Layout, Point, Rect, SceneBox, ScenePath } from "../../layout/scene";

const T = TRY_LOOK;
const C = T.chip;
const B = T.block;
const L = T.record;

/** 図の上に置き場所を持つ部品。`most` は待ち行列だけが持つ */
export interface TryPartPlaced {
  id: string;
  type: "route" | "queue" | "chain" | "log" | "shift" | "tick" | "hash";
  rect: Rect;
  most?: number;
}

/** 網の節。`end` は送る側 (`from`) か作る人 (`to`)。`label` は名札を節の上に置く時だけ持つ (#3478) */
export interface TryNodePlaced {
  id: string;
  x: number;
  y: number;
  end?: "from" | "to";
  label?: "above";
}

/** 網の節どうしの線。丸の縁から縁まで */
export interface TryNetLink {
  a: string;
  b: string;
  points: Point[];
}

/** 部品の題。`x` は左端、`baseline` は基準線 */
export interface TryTitle {
  text: string;
  x: number;
  baseline: number;
}

export interface TryRoutePlaced {
  id: string;
  title: TryTitle;
  nodes: TryNodePlaced[];
  links: TryNetLink[];
}

/** 待ち行列。`slots` は上から順のチップの席、`hint` は釦が上から何件を取り出すかの字 */
export interface TryQueuePlaced {
  id: string;
  title: TryTitle;
  box: Rect;
  slots: Rect[];
  hint?: TryTitle;
}

/**
 * 機械の列。ブロックは同じ大きさで、`slots` は古い順のブロックの左上 (横に並べた形は左から、縦に組んだ形は上から)。`top` は最初のブロックの上端で、
 * `noBaseline` は番号の字の基準線、`prevY` と `hashY` は prev と hash の行の上端、`chipTop` は最初のチップの上端、`captionBaseline` は SHA-256 の字の基準線。
 * `fold` は畳んだ印の右端と上端。`labels` はブロックの番号ごとの字、`folds` は畳んだ数ごとの字
 */
export interface TryChainPlaced {
  id: string;
  title: TryTitle;
  top: number;
  h: number;
  w: number;
  slots: Point[];
  noBaseline: number;
  prevY: number;
  chipTop: number;
  captionBaseline: number;
  hashY: number;
  fold: { right: number; y: number };
  labels: Record<number, string>;
  folds: Record<number, string>;
}

/**
 * 記録の列 (#3441)。記録は 1 件 1 行で (#3536)、`w` と `h` は行の幅と高さ、`slots` は新しい方から上に積む行の左上。
 * `rows` は 1 件の行の字の行の数で、1 行に入らない記録は止まった所とエラーの名前を 2 行目へ、2 行目にも入らなければエラーの名前を 3 行目へ送る。
 * `two` は字の行が 2 つ以上か。`pitch` は字の行どうしの間。`noBaseline` と `markY` は 1 行目の字の基準線と印の札の上端 (行の左上からではなく図の上から)。
 * `mark` は印の札の幅で、`all` を持たず関門の `into` でもない記録の列は持たない。
 * `field` は行に出す欄の位置 (`all` の欄か、待ち行列が並べる順の欄)。`fold` は畳んだ印の右端と上端。`labels` は記録の番号ごとの字、`folds` は畳んだ数ごとの字。
 * `stops` は関門で止まった記録 (#3476) の番号ごとの、止まった節の字とエラーの名前と再試行できるかの印の字で、関門で止まった記録の無い記録の列は持たない
 */
export interface TryLogPlaced {
  id: string;
  title: TryTitle;
  top: number;
  h: number;
  w: number;
  two: boolean;
  rows: number;
  pitch: number;
  slots: Point[];
  noBaseline: number;
  markY: number;
  mark?: number;
  field?: number;
  fold: { right: number; y: number };
  labels: Record<number, string>;
  folds: Record<number, string>;
  stops?: Record<number, { at: string; error: string; mark: string; retry: boolean }>;
}

/**
 * 状態の部品 (#3536)。`boxes` は状態の箱、`paths` は移れる道 (状態遷移図の道と同じ形で、名前の札を持つ)、
 * `marks` は状態ごとの、今の状態の印の真ん中。
 * `kinds` は状態ごとの種類で、再試行できる関門を置いた状態は lock する状態 (`lock`)、再試行できない関門を置いた状態はもう使えない状態 (`dead`)、
 * ほかは使える状態 (`use`)。`badges` は状態ごとの、時点ごとの札の字 (下の字か、縦に組んだ形で lock しているチップの名前)。
 * `bands` は横に並べた形で lock する状態の上に置く帯で、時点ごとの字と、その状態が今の状態か。`refused` は関門で断った出来事の状態と時点
 */
export interface TryShiftPlaced {
  id: string;
  title: TryTitle;
  boxes: SceneBox[];
  paths: ScenePath[];
  marks: Record<string, Point>;
  kinds: Record<string, "lock" | "dead" | "use">;
  badges: Record<string, string[]>;
  bands: { id: string; x: number; y: number; w: number; h: number; texts: string[]; on: boolean[] }[];
  refused: { id: string; moment: number }[];
}

/**
 * 時間軸の部品を描き直した形 (#3536)。量の移り変わりを線と面で残す。
 * `amount` は今の量の大きな字の右端と基準線と、その右に置く上限の字と幅。`plot` は量の線を引く枠、`zero` は量 0 の高さ、`xs` は目盛りごとの時刻の x。
 * `levels` は量の目盛りの横線の高さと字、`cap` は上限の線の高さとその右上の字、`labels` は字を出す時刻の目盛りの字と基準線。
 * `values` は時点ごとの今の量の数の字、`lines` は時点ごとの量の線の点、`now` は時点ごとの今の時刻の線の x と今の量の高さと線の字と字の置き方。
 * `marks` は送って量を引いた所 (`spend`)、買い足した所 (`buy`)、量が足りずに断った送信 (`refused`) で、出した時点と、線か費用の棒の上下と、脇の字の置き方を持つ
 */
export interface TryTickPlaced {
  id: string;
  title: TryTitle;
  amount: { x: number; baseline: number; of: string; ofW: number };
  plot: Rect;
  zero: number;
  xs: number[];
  levels: { y: number; text: string }[];
  cap: { y: number; value: string; text: string; x: number; baseline: number };
  labels: { n: number; text: string; x: number; baseline: number }[];
  values: string[];
  lines: Point[][];
  now: { x: number; y: number; text: string; tx: number; anchor: "start" | "end" }[];
  nowBaseline: number;
  marks: { moment: number; kind: "spend" | "buy" | "refused"; x: number; y1: number; y2: number; text: string; tx: number; ty: number; anchor: "start" | "end" }[];
}

/**
 * 木の部品 (#3536)。`nodes` は木の図と同じ形の箱 (字は名札だけを持ち、hash は描く部品が時点ごとに書く)、`links` は子から親への木の線、
 * `hashAt` は箱ごとの hash の字の基準線、`values` は葉ごとの中身の字の真ん中と基準線。
 * `hashes` は箱ごとの時点ごとの hash の頭の 8 字 (4 字ずつ空ける)、`changed` は箱ごとの時点ごとの、hash が最初の hash と違うか、`texts` は葉ごとの時点ごとの中身。
 * `compare` は木の上に置く根を比べる行で、今の根の箱と最初の根の箱と、間の `=` の丸と、札の字と hash の字の基準線を持つ。
 * `roots` は時点ごとの今の根の hash の字、`firstRoot` は最初の根の hash の字、`match` は時点ごとの、今の根が最初の根と同じか。
 * `unchanged` は箱ごとの時点ごとの、根が食い違う間に hash が変わらない枝か。`pills` はその枝に付ける札の四角
 */
export interface TryTreePlaced {
  id: string;
  title: TryTitle;
  nodes: TreePlaced[];
  links: { from: string; to: string; points: Point[] }[];
  hashAt: Record<string, number>;
  values: Record<string, { x: number; baseline: number }>;
  hashes: Record<string, string[]>;
  changed: Record<string, boolean[]>;
  texts: Record<string, string[]>;
  compare: { now: Rect; first: Rect; eq: { cx: number; cy: number; r: number }; captionY: number; hashY: number; nowText: string; firstText: string };
  roots: string[];
  firstRoot: string;
  match: boolean[];
  unchanged: Record<string, boolean[]>;
  pills: Record<string, Rect & { text: string }>;
}

/**
 * 出来事を当てた後の時点。`step` と `event` は出来事の場所で、最初の時点 (何も起きる前) は -1 を持つ。
 * `chips` はチップの左上 (出ていなければ `null`)、`blocks` は `<機械の列>/<番号>` ごとのブロックの左上 (畳んだか、まだ無ければ `null`)。
 * `trip` はこの出来事で網を運ばれたチップと、通る節の真ん中にチップを置く左上の並び、`built` はこの出来事で足したブロック。
 * `records` は `<記録の列>/<番号>` ごとの記録の左上、`logged` はこの出来事で足した記録で、記録の列を持たない図は持たない (#3441)。
 * `stop` はこの出来事で送ったチップが関門で止まった網と節 (#3476)
 */
export interface TryMoment {
  step: number;
  event: number;
  state: TryState;
  chips: Record<string, Point | null>;
  blocks: Record<string, Point | null>;
  records?: Record<string, Point | null>;
  trip?: { item: string; route: string; points: Point[] };
  built?: { chain: string; number: number };
  logged?: { log: string; number: number };
  stop?: { route: string; node: string };
  /** この出来事で状態の部品 (#3536) が移った道 */
  moved?: { shift: string; from: string; to: string };
  /** この出来事で送ったチップ。状態の部品は、lock している状態をどのチップが lock したかを帯に書く (#3536) */
  item?: string;
}

export interface TryLayout extends Layout {
  kind: "try";
  /** 部品を広い枠の形で並べたか (`row`)、狭い枠の形で縦に組んだか (`stack`) (#3366) */
  arrangement: "row" | "stack";
  /** 図の上に置き場所を持つ部品 (網、待ち行列、機械の列) の四角。書いた順に上から積む */
  parts: TryPartPlaced[];
  /**
   * 段ごとの、送った結果の色分け (#3536)。通った段は `ok`、関門や状態や時間軸で断られた段は `ng`、移る道が無かった段は `none`、
   * 木の葉を書き換えて根が食い違った段は `warn`。出来事を持たない段は空
   */
  tones: ("ok" | "ng" | "none" | "warn" | "")[];
  /** 段ごとの、その段の出来事を全て当てた後の状態 */
  states: TryState[];
  moments: TryMoment[];
  routes: TryRoutePlaced[];
  queues: TryQueuePlaced[];
  chains: TryChainPlaced[];
  /** 記録の列。記録の列を持たない図は持たない (#3441) */
  logs?: TryLogPlaced[];
  /** 状態の部品。状態の部品を持たない図は持たない (#3536) */
  shifts?: TryShiftPlaced[];
  /** 時間軸の部品。時間軸の部品を持たない図は持たない (#3536) */
  ticks?: TryTickPlaced[];
  /** 木の部品。木の部品を持たない図は持たない (#3536) */
  trees?: TryTreePlaced[];
  /** チップの大きさ */
  chip: { w: number; h: number };
  /** チップに出す値の欄の位置 (入力の帯の欄の順)。待ち行列が並べる順の欄を持たなければ持たない */
  valueField?: number;
  /** チップごとの、図に出す名前。書き手が書いた名前も読み手が打った名前も切らずに出す (#3458) */
  names: Record<string, string>;
}

/** 全体図に描く試す図の部品の四角。`band` は待ち行列の枠のような地、そうでなければ節やブロックのような札 */
export interface TryOverviewShape {
  rect: Rect;
  band: boolean;
  color: (typeof TRY_LOOK.color)[keyof typeof TRY_LOOK.color];
}

const bottomOf = (r: Rect): number => r.y + r.h;

/** ブロックの鍵 */
export const blockKey = (chain: string, number: number): string => `${chain}/${number}`;

/** 記録の鍵 (#3441) */
export const recordKey = (log: string, number: number): string => `${log}/${number}`;

/**
 * 網の節の列。送る側を 0 列、作る人を最後の列に置き、ほかの節は書いた道の中の何番目かの最も大きい番号の列に置いた上で、
 * 道の中で前の節より右の列へ送る (#3524)。送る側でない道の頭の節も 1 列より左には置かない。
 * 送る側でない節から始まる道 (`node-1 - node-3`) の次の節が頭の節と同じ列に入ると、2 つをつなぐ線が真下へ走り、頭の節の名前の上を通るため。
 * 輪になった道は前の節より右へ送り続けても収まらないので、節の数だけ回して止める
 */
function columnsOf(route: Extract<TryPart, { type: "route" }>): string[][] {
  const order: string[] = [];
  const column = new Map<string, number>();
  for (const path of route.paths)
    path.forEach((node, i) => {
      if (!order.includes(node)) order.push(node);
      column.set(node, Math.max(column.get(node) ?? 0, node === route.from ? 0 : Math.max(1, i)));
    });
  column.set(route.from, 0);
  for (let pass = 0; pass < order.length; pass++) {
    let moved = false;
    for (const path of route.paths)
      path.forEach((node, i) => {
        const prev = path[i - 1];
        if (prev === undefined || node === route.from || node === route.to || prev === route.to) return;
        const want = (column.get(prev) ?? 0) + 1;
        if (want <= (column.get(node) ?? 0)) return;
        column.set(node, want);
        moved = true;
      });
    if (!moved) break;
  }
  const others = order.filter((node) => node !== route.to);
  const last = Math.max(1, ...others.map((node) => (column.get(node) ?? 0) + 1));
  column.set(route.to, Math.max(last, column.get(route.to) ?? 0));
  const count = Math.max(...column.values()) + 1;
  const columns: string[][] = Array.from({ length: count }, () => []);
  for (const node of order) columns[column.get(node) ?? 0]?.push(node);
  return columns.filter((list) => list.length > 0);
}

/**
 * 網の節の段。1 本の道だけが通る節はその道の段に、2 本以上の道が通る節は真ん中の段に置く。
 * 列を飛ばす線が飛ばした列の節の上を通らないように、道ごとに段を分ける。
 * 同じ列の節の段が 1 段より近づく時は、その列だけ真ん中から上下へ並べる。
 * 上下へ並べる順は、左の列で線がつながる節の段の平均の順にする (#3524)。
 * 線が短く交わらなくなり、細い枠でも急な線が節の名前の上を通らない。左につながる節の無い節は望む段で比べ、同じ値は書いた順に並べる
 */
function lanesOf(
  route: Extract<TryPart, { type: "route" }>,
  columns: string[][],
): Map<string, number> {
  const ways = new Map<string, number[]>();
  route.paths.forEach((path, p) =>
    path.forEach((node) => {
      const list = ways.get(node) ?? [];
      if (!list.includes(p)) list.push(p);
      ways.set(node, list);
    }),
  );
  const tall = Math.max(route.paths.length, ...columns.map((list) => list.length));
  const middle = (tall - 1) / 2;
  const shift = (tall - route.paths.length) / 2;
  /** 節ごとの、線でつながる節 */
  const linked = new Map<string, Set<string>>();
  for (const path of route.paths)
    path.forEach((node, i) => {
      for (const other of [path[i - 1], path[i + 1]]) {
        if (other === undefined) continue;
        const set = linked.get(node) ?? new Set<string>();
        set.add(other);
        linked.set(node, set);
      }
    });
  const lane = new Map<string, number>();
  for (const list of columns) {
    const wish = list.map((node) => {
      const way = ways.get(node) ?? [];
      return way.length === 1 ? shift + (way[0] ?? 0) : middle;
    });
    const sorted = [...wish].sort((a, b) => a - b);
    const apart = sorted.every((at, i) => i === 0 || at - (sorted[i - 1] ?? at) >= 1);
    if (apart) {
      list.forEach((node, k) => lane.set(node, wish[k] ?? middle));
      continue;
    }
    // 列は左から順に段を決めるので、段を持つつながる節は左の列の節
    const pull = list.map((node, k) => {
      const left = [...(linked.get(node) ?? [])].flatMap((other) => {
        const at = lane.get(other);
        return at === undefined ? [] : [at];
      });
      return left.length > 0 ? left.reduce((sum, at) => sum + at, 0) / left.length : (wish[k] ?? middle);
    });
    const ranked = list.map((node, k) => ({ node, k })).sort((a, b) => (pull[a.k] ?? 0) - (pull[b.k] ?? 0) || a.k - b.k);
    ranked.forEach(({ node }, rank) => lane.set(node, middle + rank - (list.length - 1) / 2));
  }
  return lane;
}

/** 図の上に置き場所を持つ部品 (網、待ち行列、機械の列、記録の列、状態、時間軸、木) */
type PlacedPart = Extract<TryPart, { type: "route" | "queue" | "chain" | "log" | "shift" | "tick" | "hash" }>;
type ShiftPart = Extract<TryPart, { type: "shift" }>;
type TickPart = Extract<TryPart, { type: "tick" }>;
type HashPart = Extract<TryPart, { type: "hash" }>;
/** 図の上に置き場所を持つ部品の種類 */
const PLACED = new Set(["route", "queue", "chain", "log", "shift", "tick", "hash"]);
const isPlaced = (p: TryPart): p is PlacedPart => PLACED.has(p.type);

/** 時間軸と木の部品 (#3536) の寸法 */
const TICK = T.tick;
const TREE = T.tree;
/** 和文を含む字を測る、同じ大きさと太さの和文の字 */
const sansOf = (t: TextStyle): TextStyle => ({ ...t, family: "sans" });

/** 状態の部品の、箱どうしと道の寸法 (#3536) */
const SHIFT = T.shift;

/** 道の名前の札の幅と字の族。和文を含む名前は和文の字で測る */
const labelOf = (text: string): { w: number; family: "sans" | "mono" } => {
  const family = hasWide(text) ? "sans" : "mono";
  return { w: textWidth(text, family === "sans" ? TYPE.labelJa : TYPE.label) + LOOK.label.padX * 2, family };
};
type LogPart = Extract<TryPart, { type: "log" }>;

/** 試す図を並べる時の設定。`width` は描く枠の幅で、渡すと横に並べた形の字が読めない幅で縦に組む (#3366) */
export interface TryOptions {
  width?: number;
}

export function layoutTry(
  diagram: DiagramModel,
  lang: NotationLang = DEFAULT_LANG,
  options: TryOptions = {},
): TryLayout {
  const words = TRY_TEXT[lang];
  const spec = diagram.try ?? { parts: [], items: [] };
  const fields = askFields(spec.parts);
  /** 状態の部品 (#3536) の状態の箱と移れる道。状態は図の箱、道は最初の段より前の線 */
  const statePaths: StatePath[] = diagram.state?.paths ?? [];
  const run = new TryRun({ ...spec, paths: statePaths });
  const most = run.most;

  // 出来事を 1 つずつ当て、段ごとの状態と出来事ごとの状態を作る
  type Raw = Omit<TryMoment, "chips" | "blocks" | "records" | "trip"> & { tripItem?: string };
  const raws: Raw[] = [{ step: -1, event: -1, state: run.state() }];
  const states: TryState[] = [];
  diagram.steps.forEach((step, s) => {
    run.beginStep();
    step.events.forEach((event, k) => {
      const applied = run.apply(event);
      const state = run.state();
      const tripItem =
        applied.chip !== undefined && state.trips.some((t) => t.item === applied.chip)
          ? applied.chip
          : undefined;
      raws.push({
        step: s,
        event: k,
        state,
        ...(tripItem !== undefined ? { tripItem } : {}),
        ...(applied.block ? { built: applied.block } : {}),
        ...(applied.record ? { logged: applied.record } : {}),
        ...(applied.stop ? { stop: applied.stop } : {}),
        ...(applied.moved ? { moved: applied.moved } : {}),
        ...(applied.chip !== undefined ? { item: applied.chip } : {}),
      });
    });
    states.push(run.state());
  });

  // チップの名前と、待ち行列が並べる順の欄の値で、チップの幅を決める
  const orders = spec.parts
    .flatMap((p) => (p.type === "queue" && p.order !== undefined ? [fields.indexOf(p.order)] : []))
    .filter((at) => at >= 1);
  const valueField = orders[0];
  const names: Record<string, string> = {};
  let nameW = 0;
  let valueW = 0;
  for (const raw of raws)
    for (const [id, row] of Object.entries(raw.state.items)) {
      names[id] = row[0] ?? id;
      nameW = Math.max(nameW, textWidth(names[id] ?? "", TYPE.tryChip));
      if (valueField !== undefined)
        valueW = Math.max(valueW, textWidth(row[valueField] ?? "", TYPE.tryChipValue));
    }
  const chipW = Math.max(
    C.minW,
    C.padX * 2 + nameW + (valueField === undefined ? 0 : C.valueGap + valueW),
  );
  const pitch = C.h + C.gap;

  // ブロックの幅は、チップと prev と hash の行が入る幅
  const rowText =
    textWidth("prev", TYPE.tryRowKey) +
    B.keyGap +
    textWidth("0000", TYPE.tryRowValue) +
    B.rowPad * 2;
  const blockW = Math.max(B.w, chipW + B.padX * 2, rowText + B.padX * 2);

  // 記録の幅は、番号と印の札が並ぶ幅と、チップの名前と欄の値の行と、関門で止まった節の行とエラーの名前の行 (#3476、#3478) が入る幅 (#3441)
  const logParts = spec.parts.filter((p): p is LogPart => p.type === "log");
  const logField = (part: LogPart): number | undefined => {
    const at = part.all ? fields.indexOf(part.all.field) : -1;
    return at >= 1 ? at : valueField;
  };
  /** 関門の `into` の記録の列と、状態の部品 (#3536) が断った記録を足す記録の列。記録に再試行できるかの印を出すので、印の札の場所を持つ */
  const gated = new Set([
    ...(spec.checks ?? []).map((c) => c.into),
    ...spec.parts.flatMap((p) => (p.type === "shift" || p.type === "tick" || p.type === "hash" ? [p.into] : [])),
  ]);
  /** 止まった記録のエラーの字。状態の部品で移り先の無かった記録 (#3536) は移れないことを、木で根が食い違った記録 (#3536) は食い違うことを書く */
  const errorOf = (r: TryRecord): string => (r.nomove ? words.tryNoMove : r.edited ? words.tryRootDiffers : (r.error ?? ""));
  /** 時間軸の部品 (#3536) の目盛りの字 */
  const tickParts = spec.parts.filter((p): p is TickPart => p.type === "tick");
  const tickLabel = (id: string, n: number): string => words.tryTickLabel(n, tickParts.find((t) => t.id === id)?.unit);
  /** 止まった記録の、止まった所の字。時間軸で断った記録は送った目盛りを、木の記録は書き換えた葉を書く (#3536) */
  const stoppedText = (r: TryRecord): string =>
    r.tick !== undefined ? words.tryTickAt(tickLabel(r.node ?? "", r.tick)) : r.edited ? words.tryLeafEdited(r.node ?? "") : words.tryStoppedAt(r.node ?? "");
  const markTexts = (part: LogPart): string[] =>
    part.all ? [part.all.yes, part.all.no] : gated.has(part.id) ? [words.tryRetry, words.tryResend] : [];
  const markWidth = (part: LogPart): number | undefined => {
    const texts = markTexts(part);
    return texts.length > 0 ? L.markPadX * 2 + Math.max(...texts.map((t) => textWidth(t, TYPE.tryChipValue))) : undefined;
  };
  /** 記録の列の、関門で止まった記録 (#3476)。記録は足した後に変わらないので、どの時点で見ても同じ */
  const stoppedOf = (part: LogPart): TryRecord[] => {
    const last = raws[raws.length - 1]?.state.logs?.[part.id] ?? [];
    return last.filter((r) => r.node !== undefined);
  };
  const recordW = (part: LogPart): number => {
    const field = logField(part);
    let rowValueW = 0;
    if (field !== undefined)
      for (const raw of raws)
        for (const row of Object.values(raw.state.items))
          rowValueW = Math.max(rowValueW, textWidth(row[field] ?? "", TYPE.tryChipValue));
    const rowW = C.padX * 2 + nameW + (field === undefined ? 0 : C.valueGap + rowValueW);
    const stopW = stoppedOf(part).map(
      (r) => C.padX * 2 + Math.max(textWidth(stoppedText(r), TYPE.tryChip), textWidth(errorOf(r), TYPE.tryChipValue)),
    );
    const labels = raws.flatMap((raw) => (raw.state.logs?.[part.id] ?? []).map((r) => textWidth(words.tryRecord(r.number), TYPE.tryBlockNo)));
    const mark = markWidth(part);
    const head = Math.max(0, ...labels) + (mark === undefined ? 0 : L.headGap + mark);
    return Math.max(L.w, rowW + B.padX * 2, ...stopW.map((w) => w + B.padX * 2), head + B.padX * 2);
  };
  const logW = new Map(logParts.map((p) => [p.id, recordW(p)]));
  const titles = spec.parts.filter(isPlaced).map((p) => textWidth(p.id, TYPE.tryTitle));

  // 時間軸の部品 (#3536) が要る幅。左の量の目盛りの字と、目盛りどうしの間の下限で全ての時刻の目盛りが並ぶ幅と、題と今の量の大きな字が収まる幅
  const levelTexts = (part: TickPart): string[] =>
    Array.from({ length: TICK.levels + 1 }, (_, j) => String(Math.round(((tickMost(part) * j) / TICK.levels) * 10) / 10));
  const gutterW = (part: TickPart): number => Math.max(...levelTexts(part).map((t) => textWidth(t, TYPE.timeTick))) + TICK.gutterGap;
  const ofText = (part: TickPart): string => `/ ${tickMost(part)}`;
  const amountW = (part: TickPart): number =>
    textWidth(String(tickMost(part)), TYPE.tryAmount) + TICK.amountGap + textWidth(ofText(part), TYPE.tryAmountOf);
  const tickNeed = (part: TickPart): number =>
    Math.max(gutterW(part) + TICK.inset * 2 + (part.count - 1) * TICK.minPitch, textWidth(part.id, TYPE.tryTitle) + T.gap + amountW(part));

  // 木の部品 (#3536) の箱と札と中身の字の幅。木の図と同じく、根は名札と hash、親は hash と名札、葉は hash だけを箱に書き、葉の名札は下の札に書く
  const LT = LOOK.tree;
  const treeParts = spec.parts.filter((p): p is HashPart => p.type === "hash");
  // hash は頭の 8 字を 4 字ずつ空けて書く (#3536)
  const H8 = TREE.hash;
  const hashShape = `${"0".repeat(H8.head)} ${"0".repeat(H8.tail)}`;
  const hashW = textWidth(hashShape, TYPE.treeHash);
  const leafValues = (part: HashPart, leaf: string): string[] => [...new Set(raws.map((raw) => raw.state.trees?.[part.id]?.values[leaf] ?? ""))];
  const treeBoxW = (part: HashPart, id: string): number => {
    if (id === rootOf(part)) return Math.max(LT.root.w, LT.root.textX + Math.max(textWidth(id, TYPE.rootName), textWidth(hashShape, TYPE.rootHash)) + LT.root.padR);
    if (part.nodes.some((n) => n.id === id)) return Math.max(LT.w, Math.max(hashW, textWidth(id, TYPE.treeName)) + LT.padX * 2);
    return Math.max(LT.w, hashW + LT.padX * 2);
  };
  const cardW = (id: string): number => Math.max(LT.card.minW, LT.card.padX * 2 + LT.card.icon + LT.card.gap + textWidth(id, TYPE.treeCard));
  const leafValueW = (text: string): number => textWidth(text, hasWide(text) ? sansOf(TYPE.tryChipValue) : TYPE.tryChipValue);
  const treePitch = (part: HashPart): number =>
    Math.max(
      LT.w,
      ...leavesOf(part).map((leaf) => Math.max(treeBoxW(part, leaf), cardW(leaf), ...leafValues(part, leaf).map(leafValueW))),
      ...part.nodes.filter((n) => n.id !== rootOf(part)).map((n) => treeBoxW(part, n.id)),
    ) + LT.slotGap;
  // 根を比べる行の箱の幅。札の字と hash の字が収まる幅で、2 つの箱を同じ幅にする
  const TC = TREE.compare;
  const compareBoxW = Math.max(
    textWidth(words.tryRootNow, TYPE.tryCaption),
    textWidth(words.tryFirstRoot, TYPE.tryCaption),
    textWidth(`${hashShape}${H8.more}`, TYPE.tryCompare),
  ) + TC.padX * 2;
  const compareW = compareBoxW * 2 + TC.gap * 2 + TC.r * 2;
  /** 木の部品が要る幅。葉を並べた幅と、根を比べる行が収まる幅 */
  const treeNeed = (part: HashPart): number => Math.max(leavesOf(part).length * treePitch(part), compareW);

  // 状態の部品 (#3536) の箱の幅。状態遷移図の箱と同じく、名前と下の字が収まる幅
  const stateBoxes = diagram.boxes;
  // 描き直した形 (#3536) の箱は、左上に印と札 (下の字か、lock しているチップの名前) を、その下に名前を左に揃えて書く
  const SB = SHIFT.box;
  /** lock する状態 (再試行できる関門を置いた状態) */
  const locking = new Set((spec.checks ?? []).filter((c) => c.retry).map((c) => c.node));
  const holders = Object.values(spec.parts.find((p): p is Extract<TryPart, { type: "ask" }> => p.type === "ask")?.choices ?? {}).flat();
  // 札と帯の字は和文の字で描き、帯の字は lock を待つ字と lock しているチップの名前のどれでも箱の幅に収める
  const lockTexts = (b: (typeof stateBoxes)[number]): string[] => (locking.has(b.id) ? [words.tryLockWait, ...holders.map((h) => words.tryLockBy(h))] : []);
  const badgeW = (b: (typeof stateBoxes)[number]): number =>
    SB.iconW + SB.iconGap + Math.max(...[b.sub ?? "", ...lockTexts(b)].map((t) => textWidth(t, TYPE.tryBadge)));
  const stateW = new Map(
    stateBoxes.map((b) => [
      b.id,
      Math.max(
        LOOK.box.minW,
        textWidth(b.name, TYPE.tryStateName) + SB.padX * 2,
        badgeW(b) + SB.padX * 2,
        ...lockTexts(b).map((t) => textWidth(t, TYPE.tryBadge) + SB.padX * 2),
      ),
    ]),
  );
  const stateAt = new Map(stateBoxes.map((b, i) => [b.id, i]));
  /** 隣の状態へ進む道 (箱の間に引く道) か。ほかの道は箱の下か右を回す */
  const isNext = (p: StatePath): boolean => (stateAt.get(p.to) ?? -1) === (stateAt.get(p.from) ?? -2) + 1;
  /** 隣の箱との間。間に引く道の名前の札が収まる幅 */
  const gapAfter = (i: number): number =>
    Math.max(
      SHIFT.gap,
      ...statePaths
        .filter((p) => isNext(p) && stateAt.get(p.from) === i)
        .map((p) => labelOf(p.label ?? "").w + SHIFT.labelGap * 2),
    );
  const shiftNeed = stateBoxes.reduce((sum, b, i) => sum + (stateW.get(b.id) ?? 0) + (i < stateBoxes.length - 1 ? gapAfter(i) : 0), 0);
  /** 縦に組んだ形の状態の部品が要る幅。箱と、箱の間の道の名前と、右へ回す道とその名前が収まる幅 (#3536) */
  const shiftStackNeed = (): number => {
    const w = Math.max(0, ...stateBoxes.map((b) => stateW.get(b.id) ?? LOOK.box.minW));
    const next = statePaths.filter(isNext).map((p) => w / 2 + LOOK.label.padX / 2 + labelOf(p.label ?? "").w);
    const side = statePaths.filter((p) => !isNext(p));
    const lanes = side.map((p, k) => w + SHIFT.lane + k * SHIFT.lanePitch + LOOK.edge.inset + labelOf(p.label ?? "").w);
    return Math.max(w, ...next, ...lanes);
  };
  /** 記録の列を除いた部品が決める図の幅 */
  const base = Math.max(
    T.width,
    T.margin * 2 + T.shown * blockW + (T.shown - 1) * B.gap,
    T.margin * 2 + Math.max(0, ...titles),
    ...(spec.parts.some((p) => p.type === "shift") ? [T.margin * 2 + shiftNeed] : []),
    ...tickParts.map((p) => T.margin * 2 + tickNeed(p)),
    ...treeParts.map((p) => T.margin * 2 + treeNeed(p)),
  );
  /**
   * 横に並べた形で 1 段に並べる記録の数 (#3478)。ほかの部品が決めた幅に収まる数だけ並べ、残りは次の段へ折り返す。
   * 並べる数を図の幅から決めるので、読み手が送って記録が増え、記録の幅が広がっても、図の幅は変わらない
   */
  const logColumns = (id: string): number =>
    Math.max(1, Math.min(T.shown, Math.floor((base - T.margin * 2 + L.gap) / ((logW.get(id) ?? L.w) + L.gap))));
  const logRowW = (id: string): number => {
    const n = logColumns(id);
    return n * (logW.get(id) ?? L.w) + (n - 1) * L.gap;
  };
  const wide = Math.max(base, ...logParts.map((p) => T.margin * 2 + logRowW(p.id)));
  const frame = options.width;
  /** 幅 `w` の図を枠に縮めても箱の名前の字が読める大きさに届くか。枠を渡さない時は縮めない */
  const readable = (w: number): boolean => frame === undefined || (frame / w) * TYPE.boxName.size >= READABLE_PX;
  const stacked = !readable(wide);

  // 待ち行列の横に出す、釦が上から何件を取り出すかの字と、その字が要る幅。2 つ以上の待ち行列から集める釦は、そのどれにも出す (#3453)
  const hintTextOf = (id: string): string | undefined => {
    const press = spec.parts.find(
      (p): p is Extract<TryPart, { type: "press" }> => p.type === "press" && fromsOf(p).includes(id),
    );
    return press ? words.tryTakes(press.take ?? 1) : undefined;
  };
  const hintWidth = (text: string | undefined): number =>
    text === undefined ? 0 : T.queue.hintGap + textWidth(text, TYPE.tryHint);

  // side の行 (#3429)。同じ行に置いた時に部品が要る幅は、待ち行列はチップの列と字と題、機械の列は出すブロック、網は節の名札が重ならない間
  const placedParts = spec.parts.filter(isPlaced);
  const needOf = (part: PlacedPart): number => {
    const title = textWidth(part.id, TYPE.tryTitle);
    if (part.type === "shift") return Math.max(shiftNeed, title);
    if (part.type === "tick") return Math.max(tickNeed(part), title);
    if (part.type === "hash") return Math.max(treeNeed(part), title);
    if (part.type === "queue") return Math.max(T.queue.padX * 2 + chipW + hintWidth(hintTextOf(part.id)), title);
    if (part.type === "chain") return Math.max(T.shown * blockW + (T.shown - 1) * B.gap, title);
    // 同じ行の記録の列は記録 1 つの幅だけを要る幅にし、残りの幅に入る数ずつ記録を並べる (#3506)。図全体の幅で並べる数を要ると、行が図の幅を超える
    if (part.type === "log") return Math.max(logW.get(part.id) ?? L.w, title);
    const labels = columnsOf(part).map((list) => Math.max(...list.map((id) => textWidth(id, TYPE.tryNode))));
    const apart = labels.slice(1).reduce((sum, w, c) => sum + ((labels[c] ?? 0) + w) / 2 + T.route.labelGap, 0);
    return Math.max(T.route.padX * 2 + apart, title);
  };
  const sideRows = (spec.sides ?? []).map((row) =>
    row.flatMap((id) => placedParts.filter((p) => p.id === id)),
  );
  const rowNeed = (row: PlacedPart[]): number =>
    row.reduce((sum, p) => sum + needOf(p), 0) + (row.length - 1) * T.gap;
  const sideWide = Math.max(wide, ...sideRows.map((row) => T.margin * 2 + rowNeed(row)));
  // 横に並べると字が読める大きさより小さくなる枠では、side の行を持たない時と同じ形にする
  const side = !stacked && sideRows.length > 0 && readable(sideWide);
  // 縦に組んだ形は枠の幅で描く。ブロックと右に回すつながりの印と部品の題が入る幅より狭い枠では、その幅で描く
  const width =
    stacked && frame !== undefined
    ? Math.max(
        frame,
        T.margin * 2 + blockW + B.side + T.link.badge / 2,
        T.margin * 2 + Math.max(0, ...titles),
        ...logParts.map((p) => T.margin * 2 + (logW.get(p.id) ?? L.w)),
        ...(spec.parts.some((p) => p.type === "shift") ? [T.margin * 2 + shiftStackNeed()] : []),
        ...tickParts.map((p) => T.margin * 2 + tickNeed(p)),
        ...treeParts.map((p) => T.margin * 2 + treeNeed(p)),
      )
    : side
      ? sideWide
      : wide;
  const inner = width - T.margin * 2;

  /**
   * 状態の部品 (#3536) を左上 `left`、`top` から幅 `span` に置く。横に並べた形は状態を書いた順に左から並べて余りを箱の間に分け、
   * 縦に組んだ形は上から積む。隣へ進む道は箱の間に、ほかの道は箱の下 (縦に組んだ形は右) を道ごとに 1 段ずつ離して回す
   */
  const placeShift = (part: ShiftPart, left: number, top: number, span: number): { shift: TryShiftPlaced; bottom: number } => {
    const inset = LOOK.edge.inset;
    const h = LOOK.box.h;
    // 横に並べた形は lock する状態の上に帯を置くので、帯の高さだけ箱を下げる (#3536)
    const band = !stacked && stateBoxes.some((b) => locking.has(b.id)) ? SHIFT.band.h + SHIFT.band.gap : 0;
    const body = top + T.head.body + SHIFT.top + band;
    const color = (id: string): ColorKey => (stateBoxes.find((b) => b.id === id)?.color ?? "slate");
    const boxes: SceneBox[] = [];
    if (stacked) {
      const w = Math.max(...stateBoxes.map((b) => stateW.get(b.id) ?? LOOK.box.minW));
      stateBoxes.forEach((b, i) => {
        const y = body + i * (h + SHIFT.rowGap);
        boxes.push({ ...b, x: left, y, w, h, cx: left + w / 2, cy: y + h / 2, color: color(b.id) });
      });
    } else {
      const widths = stateBoxes.map((b) => stateW.get(b.id) ?? LOOK.box.minW);
      const gaps = stateBoxes.slice(0, -1).map((_, i) => gapAfter(i));
      const extra = Math.max(0, span - shiftNeed) / Math.max(1, gaps.length);
      let x = left;
      stateBoxes.forEach((b, i) => {
        const w = widths[i] ?? LOOK.box.minW;
        boxes.push({ ...b, x, y: body, w, h, cx: x + w / 2, cy: body + h / 2, color: color(b.id) });
        x += w + (gaps[i] ?? 0) + extra;
      });
    }
    const at = new Map(boxes.map((b) => [b.id, b]));
    const label = (text: string, x: number, y: number, anchor: "middle" | "start"): ScenePath["label"] => {
      const { w, family } = labelOf(text);
      return { x: anchor === "middle" ? x - w / 2 : x, y, w, h: LOOK.label.h, text, family };
    };
    const paths: ScenePath[] = [];
    let lanes = 0;
    for (const p of statePaths) {
      const a = at.get(p.from);
      const b = at.get(p.to);
      if (!a || !b) continue;
      const text = p.label ?? "";
      if (isNext(p)) {
        const points: Point[] = stacked
          ? [
              [a.cx, a.y + h + inset],
              [b.cx, b.y - inset],
            ]
          : [
              [a.x + a.w + inset, a.cy],
              [b.x - inset, b.cy],
            ];
        const mid = (a.y + h + b.y) / 2;
        paths.push({
          from: p.from,
          to: p.to,
          points,
          label: stacked
            ? label(text, a.cx + LOOK.label.padX / 2, mid - LOOK.label.h / 2, "start")
            : label(text, (a.x + a.w + b.x) / 2, a.cy - LOOK.label.h - inset, "middle"),
        });
        continue;
      }
      const lane = lanes++;
      if (stacked) {
        const x = left + a.w + SHIFT.lane + lane * SHIFT.lanePitch;
        const from: Point = [a.x + a.w + inset, a.cy + SHIFT.apart / 2];
        const to: Point = [b.x + b.w + inset, b.cy - SHIFT.apart / 2];
        paths.push({
          from: p.from,
          to: p.to,
          points: [from, [x, from[1]], [x, to[1]], to],
          label: label(text, x + inset, (from[1] + to[1]) / 2 - LOOK.label.h / 2, "start"),
        });
      } else {
        const y = body + h + SHIFT.lane + lane * SHIFT.lanePitch;
        // 戻る道は出る箱の真ん中の左から出て入る箱の真ん中の右へ、進む道はその逆にずらし、同じ箱に出入りする道を重ねない
        const back = (stateAt.get(p.to) ?? 0) < (stateAt.get(p.from) ?? 0);
        const fromX = a.cx + (back ? -SHIFT.apart : SHIFT.apart);
        const toX = b.cx + (back ? SHIFT.apart : -SHIFT.apart);
        paths.push({
          from: p.from,
          to: p.to,
          points: [
            [fromX, a.y + h + inset],
            [fromX, y],
            [toX, y],
            [toX, b.y + h + inset],
          ],
          label: label(text, (fromX + toX) / 2, y + inset, "middle"),
        });
      }
    }
    // 今の状態の印は箱の右下の角に乗せる (#3536)
    const marks = Object.fromEntries(boxes.map((b): [string, Point] => [b.id, [b.x + b.w - SHIFT.mark.x, b.y + b.h - SHIFT.mark.x]]));
    const boxesBottom = Math.max(...boxes.map((b) => b.y + b.h));
    const bottom = stacked
      ? boxesBottom + SHIFT.bottom
      : boxesBottom + (lanes > 0 ? SHIFT.lane + (lanes - 1) * SHIFT.lanePitch + inset + LOOK.label.h : 0) + SHIFT.bottom;
    // 時点ごとの今の状態と、lock する状態を lock しているチップの名前。状態へ移した出来事のチップか、最初の状態ならその状態から出した出来事のチップ
    const nowAt = raws.map((raw) => raw.state.shifts?.[part.id] ?? part.from);
    const sentName = (k: number): string | undefined => {
      const item = raws[k]?.item;
      return item === undefined ? undefined : raws[k]?.state.items[item]?.[0];
    };
    const holderAt = nowAt.map((id, k) => {
      if (!locking.has(id)) return undefined;
      let start = k;
      while (start > 0 && nowAt[start - 1] === id) start--;
      if (start > 0) return sentName(start);
      let end = k;
      while (end + 1 < nowAt.length && nowAt[end + 1] === id) end++;
      return end + 1 < nowAt.length ? sentName(end + 1) : undefined;
    });
    const kinds = Object.fromEntries(
      stateBoxes.map((b): [string, "lock" | "dead" | "use"] => [
        b.id,
        locking.has(b.id) ? "lock" : (spec.checks ?? []).some((c) => c.node === b.id) ? "dead" : "use",
      ]),
    );
    const lockText = (k: number): string => {
      const holder = holderAt[k];
      return holder === undefined ? words.tryLockWait : words.tryLockBy(holder);
    };
    const badges = Object.fromEntries(
      stateBoxes.map((b) => [b.id, nowAt.map((id, k) => (stacked && id === b.id && kinds[b.id] === "lock" ? lockText(k) : (b.sub ?? "")))]),
    );
    const bands = stacked
      ? []
      : boxes
          .filter((b) => kinds[b.id] === "lock")
          .map((b) => ({
            id: b.id,
            x: b.x,
            y: b.y - band,
            w: b.w,
            h: SHIFT.band.h,
            texts: nowAt.map((id, k) => (id === b.id ? lockText(k) : words.tryLockWait)),
            on: nowAt.map((id) => id === b.id),
          }));
    const refused = raws.flatMap((raw, k) => {
      const logged = raw.logged;
      const r = logged ? raw.state.logs?.[logged.log]?.[logged.number - 1] : undefined;
      return r?.node !== undefined && !r.nomove && kinds[r.node] !== undefined ? [{ id: r.node, moment: k }] : [];
    });
    return {
      shift: { id: part.id, title: titleOf(part.id, top, left), boxes, paths, marks, kinds, badges, bands, refused },
      bottom,
    };
  };

  /**
   * 時間軸の部品 (#3536) を左上 `left`、`top` から幅 `span` に置く。題の行の右に今の量の大きな字を、その下に量の線を引く枠を置き、
   * 枠の左に量の目盛りの字を、下に時刻の目盛りの字を書く。時刻の目盛りの字は、隣の字との間が `labelGap` 以上空く間隔ごとに出す
   */
  const placeTick = (part: TickPart, left: number, top: number, span: number): { tick: TryTickPlaced; bottom: number } => {
    const most = tickMost(part);
    const gutter = gutterW(part);
    const plot: Rect = { x: left + gutter, y: top + TICK.plotTop, w: span - gutter, h: TICK.plotH };
    const x0 = plot.x + TICK.inset;
    const pitch = (plot.w - TICK.inset * 2) / (part.count - 1);
    const xs = Array.from({ length: part.count }, (_, n) => x0 + n * pitch);
    const yOf = (v: number): number => plot.y + plot.h - (Math.max(0, Math.min(most, v)) / most) * plot.h;
    const zero = yOf(0);
    const levels = levelTexts(part)
      .slice(0, TICK.levels)
      .map((text, j) => ({ y: yOf((most * j) / TICK.levels), text }));
    const capText = words.tryTickCap;
    const cap = { y: yOf(most), value: levelTexts(part)[TICK.levels] ?? String(most), text: capText, x: plot.x + plot.w, baseline: yOf(most) - TICK.capGap };
    const texts = xs.map((_, n) => tickLabel(part.id, n));
    const widest = Math.max(...texts.map((t) => textWidth(t, hasWide(t) ? sansOf(TYPE.timeTick) : TYPE.timeTick)));
    const every = Math.max(1, Math.ceil((widest + TICK.labelGap) / pitch));
    const labelY = plot.y + plot.h + TICK.tickY;
    const labels = xs.flatMap((x, n) => (n % every === 0 ? [{ n, text: texts[n] ?? "", x, baseline: labelY }] : []));
    const ticks = raws.map((raw) => raw.state.ticks?.[part.id] ?? { at: 0, amount: Math.min(most, part.from), sent: [] });
    const styleOf = (text: string): TextStyle => (hasWide(text) ? sansOf(TYPE.tryBadge) : TYPE.tryBadge);
    const right = plot.x + plot.w;
    /** 線の脇の字を、右に入らなければ左に置く */
    const beside = (x: number, gap: number, text: string, style: TextStyle): { tx: number; anchor: "start" | "end" } =>
      x + gap + textWidth(text, style) <= right ? { tx: x + gap, anchor: "start" } : { tx: x - gap, anchor: "end" };
    // 時点ごとの量の線。時刻か量が替わった時点ごとに点を足し、送った時と買い足した時は同じ時刻の上下に、待った時は次の時刻へ斜めに引く
    const lines: Point[][] = [];
    let points: Point[] = [];
    ticks.forEach((t, k) => {
      const prev = ticks[k - 1];
      if (!prev || prev.at !== t.at || prev.amount !== t.amount) points = [...points, [xs[t.at] ?? x0, yOf(t.amount)]];
      lines.push(points);
    });
    const now = ticks.map((t) => {
      const x = xs[t.at] ?? x0;
      const text = words.tryTickNow(tickLabel(part.id, t.at));
      return { x, y: yOf(t.amount), text, ...beside(x, TICK.markGap, text, TYPE.tryBadge) };
    });
    const mid = TYPE.tryPlot.size * 0.36;
    // 時点ごとの印を先に集め、字の置き場所は同じ時刻の印を見てから決める
    type Raw = Omit<TryTickPlaced["marks"][number], "tx" | "ty" | "anchor"> & { style: TextStyle; ty: number };
    const raw: Raw[] = [];
    ticks.forEach((t, k) => {
      const prev = ticks[k - 1];
      if (!prev) return;
      const x = xs[t.at] ?? x0;
      if (t.sent.length > prev.sent.length) {
        const s = t.sent[t.sent.length - 1];
        if (!s) return;
        const cost = Number(raws[k]?.state.items[s.item]?.[1] ?? 0);
        if (s.ok) {
          const y1 = yOf(prev.amount);
          const y2 = yOf(t.amount);
          raw.push({ moment: k, kind: "spend", x, y1, y2, text: `−${cost}`, style: TYPE.tryPlot, ty: (y1 + y2) / 2 + mid });
        } else {
          const text = words.tryTickCost(cost);
          const y1 = yOf(cost);
          raw.push({ moment: k, kind: "refused", x, y1, y2: zero, text, style: styleOf(text), ty: y1 + mid });
        }
        return;
      }
      if (t.at === prev.at && t.amount > prev.amount) {
        const y1 = yOf(prev.amount);
        const y2 = yOf(t.amount);
        raw.push({ moment: k, kind: "buy", x, y1, y2, text: `+${tidyAmount(t.amount - prev.amount)}`, style: TYPE.tryPlot, ty: (y1 + y2) / 2 + mid });
      }
    });
    // 同じ時刻に印が重なる時は、断った送信の字を左に、引いた量と買い足した量の字を右に振り分ける。
    // 断った送信の棒がある時刻の字は棒の外から離し、先に置いた字と重なる字は反対の脇へ、両脇とも重なれば 1 行ずつ下へずらす
    const bars = new Set(raw.filter((r) => r.kind === "refused").map((r) => r.x));
    const shared = (x: number): boolean => raw.filter((r) => r.x === x).length > 1;
    // 字は他の時刻の線と棒にも重ねない。買い足す線が前の時刻の字を横切らないよう、線と棒を先に置いた物として数える
    const taken: Rect[] = raw.map((r) => {
      const half = r.kind === "refused" ? TICK.bar / 2 : 1;
      return { x: r.x - half, y: Math.min(r.y1, r.y2), w: half * 2, h: Math.abs(r.y2 - r.y1) };
    });
    const marks: TryTickPlaced["marks"] = raw.map(({ style, ty, ...mark }) => {
      const { x, text } = mark;
      const gap = (bars.has(x) ? TICK.bar / 2 : 0) + TICK.markGap;
      const w = textWidth(text, style);
      const h = style.size * 1.25;
      const rightSide = { tx: x + gap, anchor: "start" as const };
      const leftSide = { tx: x - gap, anchor: "end" as const };
      const fits = (side: { tx: number; anchor: "start" | "end" }): boolean => (side.anchor === "end" ? side.tx - w >= plot.x : side.tx + w <= right);
      const wanted = mark.kind === "refused" && shared(x) ? [leftSide, rightSide] : [rightSide, leftSide];
      const sides = wanted.filter(fits);
      const rectOf = (side: { tx: number; anchor: "start" | "end" }, y: number): Rect => ({ x: side.anchor === "start" ? side.tx : side.tx - w, y: y - style.size, w, h });
      const hits = (r: Rect): boolean => taken.some((t) => r.x < t.x + t.w && t.x < r.x + r.w && r.y < t.y + t.h && t.y < r.y + r.h);
      for (let row = 0; row < 4; row++) {
        const y = ty + row * h;
        const side = (sides.length > 0 ? sides : wanted).find((sd) => !hits(rectOf(sd, y)));
        if (side) {
          taken.push(rectOf(side, y));
          return { ...mark, ...side, ty: y };
        }
      }
      const side = sides[0] ?? rightSide;
      taken.push(rectOf(side, ty));
      return { ...mark, ...side, ty };
    });
    const of = ofText(part);
    return {
      tick: {
        id: part.id,
        title: titleOf(part.id, top, left),
        amount: { x: left + span, baseline: top + TICK.amountY, of, ofW: textWidth(of, TYPE.tryAmountOf) },
        plot,
        zero,
        xs,
        levels,
        cap,
        labels,
        values: ticks.map((t) => String(t.amount)),
        lines,
        now,
        nowBaseline: plot.y + TICK.nowY,
        marks,
      },
      bottom: labelY + TICK.bottom,
    };
  };

  /**
   * 木の部品 (#3536) を左上 `left`、`top` から幅 `span` に置く。木の図と同じく葉を書いた順に左から並べ、親を子の真ん中の上に、根を一番上に置く。
   * 木の上に根を比べる行を、葉の下に名札の札と中身の字を置く。ほかの部品 (記録の列) が図を広げても、木と根を比べる行は部品の幅の真ん中に置く
   */
  const placeTree = (part: HashPart, left: number, top: number, span: number): { tree: TryTreePlaced; bottom: number } => {
    const body = top + T.head.body;
    const root = rootOf(part);
    const pitch = treePitch(part);
    const byId = new Map(part.nodes.map((n) => [n.id, n]));
    const xs = new Map<string, number>();
    const treeW = leavesOf(part).length * pitch;
    const treeLeft = left + Math.max(0, (span - Math.max(treeW, compareW)) / 2) + Math.max(0, compareW - treeW) / 2;
    leavesOf(part).forEach((leaf, i) => xs.set(leaf, treeLeft + pitch * (i + 0.5)));
    const xOf = (id: string): number => {
      const known = xs.get(id);
      if (known !== undefined) return known;
      const kids = byId.get(id)?.of ?? [];
      const x = (xOf(kids[0] as string) + xOf(kids[kids.length - 1] as string)) / 2;
      xs.set(id, x);
      return x;
    };
    const depth = new Map<string, number>();
    const walk = (id: string, d: number): void => {
      depth.set(id, d);
      for (const child of byId.get(id)?.of ?? []) walk(child, d + 1);
    };
    walk(root, 0);
    // 根を比べる行を木の上に、木と真ん中を揃えて置く
    const treeMid = treeLeft + treeW / 2;
    const compareX = Math.max(left, treeMid - compareW / 2);
    const compareY = body + TREE.top;
    const compare = {
      now: { x: compareX, y: compareY, w: compareBoxW, h: TC.h },
      first: { x: compareX + compareBoxW + TC.gap * 2 + TC.r * 2, y: compareY, w: compareBoxW, h: TC.h },
      eq: { cx: compareX + compareBoxW + TC.gap + TC.r, cy: compareY + TC.h / 2, r: TC.r },
      captionY: compareY + TC.captionY,
      hashY: compareY + TC.hashY,
      nowText: words.tryRootNow,
      firstText: words.tryFirstRoot,
    };
    const top0 = compareY + TC.h + TC.below;
    const cyOf = (d: number): number => top0 + LT.root.h / 2 + d * LT.row;
    const parentOf = new Map(part.nodes.flatMap((n) => n.of.map((child) => [child, n.id] as const)));
    const ids = [root, ...[...depth.keys()].filter((id) => id !== root)];
    const hashAt: Record<string, number> = {};
    const nodes: TreePlaced[] = ids.map((id) => {
      const isRoot = id === root;
      const isLeaf = !byId.has(id);
      const cx = xOf(id);
      const cy = cyOf(depth.get(id) ?? 0);
      const w = treeBoxW(part, id);
      const h = isRoot ? LT.root.h : LT.h;
      hashAt[id] = isRoot ? cy + LT.root.hashY : isLeaf ? cy + LT.oneY : cy + LT.hashY;
      const parent = parentOf.get(id);
      const cw = cardW(id);
      return {
        id,
        kind: isLeaf ? "leaf" : "node",
        depth: depth.get(id) ?? 0,
        ...(parent !== undefined ? { parent } : {}),
        children: byId.get(id)?.of ?? [],
        step: -1,
        event: -1,
        root: isRoot,
        x: cx - w / 2,
        y: cy - h / 2,
        w,
        h,
        cx,
        cy,
        color: isRoot ? LT.rootColor : LT.color,
        lines: isLeaf ? [] : [id],
        baselines: isLeaf ? [] : [isRoot ? cy + LT.root.nameY : cy + LT.nameY],
        styles: isLeaf ? [] : [isRoot ? TYPE.rootName : TYPE.treeName],
        ...(isLeaf ? { card: { x: cx - cw / 2, y: cy + LT.card.drop - LT.card.h / 2, w: cw, h: LT.card.h, text: id } } : {}),
      };
    });
    const placed = new Map(nodes.map((n) => [n.id, n]));
    const links = nodes.flatMap((c) => {
      const p = c.parent === undefined ? undefined : placed.get(c.parent);
      if (!p) return [];
      const mid = (c.y + p.y + p.h) / 2;
      const points: Point[] = [
        [c.cx, c.y - LOOK.edge.inset],
        [c.cx, mid],
        [p.cx, mid],
        [p.cx, p.y + p.h + LOOK.edge.inset],
      ];
      return [{ from: c.id, to: p.id, points }];
    });
    const values: Record<string, { x: number; baseline: number }> = {};
    for (const n of nodes) if (n.card) values[n.id] = { x: n.cx, baseline: n.card.y + n.card.h + TREE.valueY };
    const bottom = Math.max(top0, ...Object.values(values).map((v) => v.baseline)) + TREE.bottom;
    const treeAt = (raw: (typeof raws)[number]) => raw.state.trees?.[part.id];
    const firstHashes = treeAt(raws[0] as (typeof raws)[number])?.hashes ?? {};
    const short = (hash: string | undefined): string =>
      hash === undefined || hash === "" ? "" : `${hash.slice(0, H8.head)} ${hash.slice(H8.head, H8.head + H8.tail)}`;
    const changed = Object.fromEntries(ids.map((id) => [id, raws.map((raw) => (treeAt(raw)?.hashes[id] ?? "") !== (firstHashes[id] ?? ""))]));
    const match = raws.map((raw) => {
      const t = treeAt(raw);
      return t !== undefined && t.hashes[t.root] === t.first;
    });
    // 根が食い違う間に hash が変わらない枝 (根を除く箱) には、変わらないことを示す札を、親への線の上に付ける
    const unchanged = Object.fromEntries(
      ids.filter((id) => id !== root).map((id) => [id, raws.map((_, k) => !match[k] && !(changed[id]?.[k] ?? false))]),
    );
    const P = TREE.pill;
    const pillW = textWidth(words.tryUnchanged, TYPE.tryBadge) + P.padX * 2;
    const pills = Object.fromEntries(
      nodes
        .filter((n) => n.id !== root && (unchanged[n.id] ?? []).some(Boolean))
        .map((n) => [n.id, { x: n.cx - pillW / 2, y: n.y - P.lift - P.h / 2, w: pillW, h: P.h, text: words.tryUnchanged }]),
    );
    return {
      tree: {
        id: part.id,
        title: titleOf(part.id, top, left),
        nodes,
        links,
        hashAt,
        values,
        hashes: Object.fromEntries(ids.map((id) => [id, raws.map((raw) => short(treeAt(raw)?.hashes[id]))])),
        changed,
        texts: Object.fromEntries(leavesOf(part).map((leaf) => [leaf, raws.map((raw) => treeAt(raw)?.values[leaf] ?? "")])),
        compare,
        roots: raws.map((raw) => {
          const t = treeAt(raw);
          return t ? `${short(t.hashes[t.root])}${H8.more}` : "";
        }),
        firstRoot: `${short(treeAt(raws[0] as (typeof raws)[number])?.first)}${H8.more}`,
        match,
        unchanged,
        pills,
      },
      bottom,
    };
  };

  // 部品を書いた順に行へまとめる。side の行の部品は、その中で最初に書いた部品の所に side の行の順で 1 つの行にまとめる
  const rowOf = new Map((side ? sideRows : []).flatMap((row) => row.map((p) => [p.id, row] as const)));
  const lines: PlacedPart[][] = [];
  const lined = new Set<string>();
  for (const part of placedParts) {
    if (lined.has(part.id)) continue;
    const line = rowOf.get(part.id) ?? [part];
    for (const p of line) lined.add(p.id);
    lines.push(line);
  }
  // 行の部品の幅。待ち行列は要る幅だけを取り、残りを網と機械の列に等しく分ける
  const spansOf = (line: PlacedPart[]): number[] => {
    if (line.length === 1) return [inner];
    const flexible = line.filter((p) => p.type !== "queue").length;
    const extra = inner - rowNeed(line);
    return line.map((p) => needOf(p) + (flexible === 0 ? extra / line.length : p.type === "queue" ? 0 : extra / flexible));
  };

  const parts: TryPartPlaced[] = [];
  const routes: TryRoutePlaced[] = [];
  const queues: TryQueuePlaced[] = [];
  const chains: TryChainPlaced[] = [];
  const logs: TryLogPlaced[] = [];
  const shifts: TryShiftPlaced[] = [];
  const ticks: TryTickPlaced[] = [];
  const trees: TryTreePlaced[] = [];
  let y: number = T.margin;
  const titleOf = (id: string, top: number, left: number): TryTitle => ({
    text: id,
    x: left,
    baseline: top + T.head.titleY,
  });
  for (const line of lines) {
    if (parts.length > 0) y += T.gap;
    const top = y;
    const body = top + T.head.body;
    const spans = spansOf(line);
    let left: number = T.margin;
    let lowest = top;
    for (const [k, part] of line.entries()) {
      const span = spans[k] ?? inner;
      if (part.type === "shift") {
        const placed = placeShift(part, left, top, span);
        shifts.push(placed.shift);
        parts.push({ id: part.id, type: "shift", rect: { x: left, y: top, w: span, h: placed.bottom - top } });
        lowest = Math.max(lowest, placed.bottom);
      } else if (part.type === "tick") {
        const placed = placeTick(part, left, top, span);
        ticks.push(placed.tick);
        parts.push({ id: part.id, type: "tick", rect: { x: left, y: top, w: span, h: placed.bottom - top } });
        lowest = Math.max(lowest, placed.bottom);
      } else if (part.type === "hash") {
        const placed = placeTree(part, left, top, span);
        trees.push(placed.tree);
        parts.push({ id: part.id, type: "hash", rect: { x: left, y: top, w: span, h: placed.bottom - top } });
        lowest = Math.max(lowest, placed.bottom);
      } else if (part.type === "route") {
        const R = T.route;
        const columns = columnsOf(part);
        const lane = lanesOf(part, columns);
        const xs = new Map(
          columns.flatMap((list, c) =>
            list.map((id) => [
              id,
              columns.length === 1 ? left + span / 2 : left + R.padX + (c * (span - R.padX * 2)) / (columns.length - 1),
            ] as const),
          ),
        );
        // 一番上の段で、左の名札との間が `labelGap` より狭い名札を、左の名札が節の下に在る時だけ節の上へ逃がす (#3478)。
        // ぶつかり続ける並びは 1 つおきに上へ逃げ、ぶつからない名札は節の下のまま描く。
        // 下の段の名札は上の段の名札とぶつかるので逃がさない
        const topLane = Math.min(...[...xs.keys()].map((id) => lane.get(id) ?? 0));
        const half = (id: string): number => textWidth(id, TYPE.tryNode) / 2;
        const raised = new Set<string>();
        const topRow = [...xs.keys()].filter((id) => (lane.get(id) ?? 0) === topLane).sort((a, b) => (xs.get(a) ?? 0) - (xs.get(b) ?? 0));
        topRow.forEach((id, i) => {
          const prev = topRow[i - 1];
          if (prev !== undefined && !raised.has(prev) && (xs.get(id) ?? 0) - half(id) - (xs.get(prev) ?? 0) - half(prev) < R.labelGap) raised.add(id);
        });
        // 上へ逃がした名札が題の行とぶつからないよう、網の節を名札 1 行ぶん下げる
        const nodesTop = body + R.r + (raised.size > 0 ? R.upRow : 0);
        const nodes: TryNodePlaced[] = columns.flatMap((list) =>
          list.map((id) => ({
            id,
            x: xs.get(id) ?? left,
            y: nodesTop + (lane.get(id) ?? 0) * R.pitch,
            ...(id === part.from ? { end: "from" as const } : id === part.to ? { end: "to" as const } : {}),
            ...(raised.has(id) ? { label: "above" as const } : {}),
          })),
        );
        const at = new Map(nodes.map((n) => [n.id, n]));
        const links: TryNetLink[] = [];
        for (const path of part.paths)
          path.forEach((a, i) => {
            const b = path[i + 1];
            if (
              b === undefined ||
              links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a))
            )
              return;
            const p = at.get(a) as TryNodePlaced;
            const q = at.get(b) as TryNodePlaced;
            const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
            const ux = (q.x - p.x) / len;
            const uy = (q.y - p.y) / len;
            links.push({
              a,
              b,
              points: [
                [p.x + ux * R.r, p.y + uy * R.r],
                [q.x - ux * R.r, q.y - uy * R.r],
              ],
            });
          });
        const bottom = Math.max(...nodes.map((n) => n.y)) + R.labelY + R.bottom;
        routes.push({ id: part.id, title: titleOf(part.id, top, left), nodes, links });
        parts.push({
          id: part.id,
          type: "route",
          rect: { x: left, y: top, w: span, h: bottom - top },
        });
        lowest = Math.max(lowest, bottom);
      } else if (part.type === "queue") {
        const Q = T.queue;
        const hintText = hintTextOf(part.id);
        const hintW = hintWidth(hintText);
        const rows = part.most ?? most;
        const track = rows * pitch - C.gap;
        const box = {
          x: left,
          y: body,
          w: stacked ? span : Math.min(span, Q.padX * 2 + chipW + hintW),
          h: Q.padY * 2 + track,
        };
        const slots = Array.from({ length: rows }, (_, k) => ({
          x: box.x + Q.padX,
          y: box.y + Q.padY + k * pitch,
          w: chipW,
          h: C.h,
        }));
        const hint =
          hintText === undefined
            ? undefined
            : {
                text: hintText,
                x: box.x + Q.padX + chipW + Q.hintGap,
                baseline: box.y + Q.padY + C.h / 2 + LOOK.baseline.tag,
              };
        queues.push({
          id: part.id,
          title: titleOf(part.id, top, left),
          box,
          slots,
          ...(hint ? { hint } : {}),
        });
        parts.push({
          id: part.id,
          type: "queue",
          rect: { x: left, y: top, w: box.w, h: bottomOf(box) - top },
          most: rows,
        });
        lowest = Math.max(lowest, bottomOf(box));
      } else if (part.type === "log") {
        // 記録は 1 件を 1 行に詰め、新しい記録を上に積む (#3536)。行は部品の幅いっぱいに取り、番号、チップの名前と欄の値、
        // 止まった所、エラーの名前の札、印の札を左から並べる。1 行に入らない記録の列は、止まった所とエラーの名前を 2 行目へ送る
        const LR = L.row;
        const w = span;
        const records = raws.flatMap((raw) => raw.state.logs?.[part.id] ?? []);
        const mark = markWidth(part);
        const field = logField(part);
        const stopped = stoppedOf(part);
        const tw = (text: string, style: TextStyle): number => textWidth(text, hasWide(text) ? sansOf(style) : style);
        const itemW = (id: string): number =>
          tw(names[id] ?? id, TYPE.tryChip) +
          (field === undefined ? 0 : C.valueGap + Math.max(0, ...raws.map((raw) => tw(raw.state.items[id]?.[field] ?? "", TYPE.tryChipValue))));
        const headW = (r: TryRecord): number =>
          tw(words.tryRecord(r.number), TYPE.tryBlockNo) + LR.segGap + r.items.reduce((sum, id, i) => sum + (i > 0 ? LR.segGap : 0) + itemW(id), 0);
        const tailW = (r: TryRecord): number =>
          r.node === undefined ? 0 : tw(stoppedText(r), TYPE.tryChip) + LR.segGap + tw(errorOf(r), TYPE.tryChipValue) + LR.codePadX * 2;
        const markRoom = mark === undefined ? 0 : LR.segGap + mark;
        // 1 件の行の字の行の数。止まった所が 1 行目の印の札の手前に入ればエラーの名前だけを 2 行目へ、入らなければ止まった所と
        // エラーの名前を 2 行目へ並べ、それも入らなければエラーの名前を 3 行目へ送る。描く所 (`blocks/log/draw.ts`) も同じ順で決める
        const noW = (r: TryRecord): number => tw(words.tryRecord(r.number), TYPE.tryBlockNo) + LR.segGap;
        const atW = (r: TryRecord): number => tw(stoppedText(r), TYPE.tryChip);
        const codeW = (r: TryRecord): number => tw(errorOf(r), TYPE.tryChipValue) + LR.codePadX * 2;
        const rowsOf = (r: TryRecord): number => {
          if (r.node === undefined || LR.padX * 2 + headW(r) + LR.segGap + tailW(r) + markRoom <= w) return 1;
          if (LR.padX * 2 + headW(r) + LR.segGap + atW(r) + markRoom <= w) return 2;
          return LR.padX * 2 + noW(r) + atW(r) + LR.segGap + codeW(r) <= w ? 2 : 3;
        };
        const rows = Math.max(1, ...records.map(rowsOf));
        const pitch = LR.h2 - LR.h;
        const h = LR.h + (rows - 1) * pitch;
        const two = rows > 1;
        const numbers = new Set(records.map((r) => r.number));
        const keep = T.shown;
        const folded = new Set(raws.map((raw) => Math.max(0, (raw.state.logs?.[part.id] ?? []).length - keep)));
        // 空ける行は、ここまでの段で一度に出た記録の数が要る分だけにする (#3506)。記録がまだ 1 件も無い間は行を取らず題だけを置く
        const most = Math.max(0, ...raws.map((raw) => (raw.state.logs?.[part.id] ?? []).filter((r) => r.shown).length));
        const lines = Math.min(T.shown, most);
        // 1 行目の真ん中。2 行目と 3 行目は字の行どうしの間 (`pitch`) ずつ下
        const line1 = LR.h / 2;
        logs.push({
          id: part.id,
          title: titleOf(part.id, top, left),
          top: body,
          h,
          w,
          two,
          rows,
          pitch,
          slots: Array.from({ length: T.shown }, (_, n): Point => [left, body + n * (h + LR.gap)]),
          noBaseline: body + line1 + LOOK.baseline.tag,
          markY: body + line1 - T.fold.h / 2,
          ...(mark !== undefined ? { mark } : {}),
          ...(field !== undefined ? { field } : {}),
          fold: {
            right: left + span,
            y: top + T.head.titleY - TYPE.tryTitle.size * 0.35 - T.fold.h / 2,
          },
          labels: Object.fromEntries([...numbers].map((n) => [n, words.tryRecord(n)])),
          folds: Object.fromEntries(
            [...folded].filter((n) => n > 0).map((n) => [n, words.tryFoldedRecords(n)]),
          ),
          ...(stopped.length > 0
            ? {
                stops: Object.fromEntries(
                  stopped.map((r) => [
                    r.number,
                    { at: stoppedText(r), error: errorOf(r), mark: r.retry ? words.tryRetry : words.tryResend, retry: r.retry === true },
                  ]),
                ),
              }
            : {}),
        });
        const bottom = lines === 0 ? body : body + lines * h + (lines - 1) * LR.gap;
        parts.push({ id: part.id, type: "log", rect: { x: left, y: top, w: span, h: bottom - top } });
        lowest = Math.max(lowest, bottom);
      } else {
        const rows = Math.max(
          1,
          ...raws.flatMap((raw) => (raw.state.chains[part.id] ?? []).map((b) => b.items.length)),
        );
        const noBaseline = body + B.padTop + TYPE.tryBlockNo.size * 0.8;
        const prevY = body + B.padTop + B.noH + B.rowGap;
        const chipTop = prevY + B.row + B.rowGap;
        const rowsBottom = chipTop + rows * pitch - C.gap;
        const captionBaseline = rowsBottom + B.rowGap + B.sha * 0.75;
        const hashY = rowsBottom + B.rowGap + B.sha;
        const h = hashY + B.row + B.padBottom - body;
        const numbers = new Set(
          raws.flatMap((raw) => (raw.state.chains[part.id] ?? []).map((b) => b.number)),
        );
        const folded = new Set(
          raws.map((raw) => Math.max(0, (raw.state.chains[part.id] ?? []).length - T.shown)),
        );
        chains.push({
          id: part.id,
          title: titleOf(part.id, top, left),
          top: body,
          h,
          w: blockW,
          slots: Array.from({ length: T.shown }, (_, n): Point =>
            stacked ? [left, body + n * (h + B.gap)] : [left + n * (blockW + B.gap), body],
          ),
          noBaseline,
          prevY,
          chipTop,
          captionBaseline,
          hashY,
          // 畳んだ印は題の行の右端に、題の字の真ん中の高さで置く
          fold: {
            right: left + span,
            y: top + T.head.titleY - TYPE.tryTitle.size * 0.35 - T.fold.h / 2,
          },
          labels: Object.fromEntries([...numbers].map((n) => [n, words.tryBlock(n)])),
          folds: Object.fromEntries(
            [...folded].filter((n) => n > 0).map((n) => [n, words.tryFolded(n)]),
          ),
        });
        // 縦に組んだ形は出すブロックの数だけ席を積み、ブロックが足りない間も高さを変えない
        const bottom = stacked ? body + T.shown * h + (T.shown - 1) * B.gap : body + h;
        parts.push({
          id: part.id,
          type: "chain",
          rect: { x: left, y: top, w: span, h: bottom - top },
        });
        lowest = Math.max(lowest, bottom);
      }
      left += span + T.gap;
    }
    y = lowest;
  }

  // 出来事ごとのチップとブロックの左上。待ち行列の席か、出ているブロックの中の席に置く
  const queueOf = new Map(queues.map((q) => [q.id, q]));
  const chainOf = new Map(chains.map((c) => [c.id, c]));
  const routeOf = new Map(routes.map((r) => [r.id, r]));
  const logOf = new Map(logs.map((l) => [l.id, l]));
  const moments: TryMoment[] = raws.map(({ tripItem, ...raw }) => {
    const chips: Record<string, Point | null> = {};
    const blocks: Record<string, Point | null> = {};
    const records: Record<string, Point | null> = {};
    // 記録の中のチップは記録が行として描くので、チップの置き場所は持たない
    for (const [id, list] of Object.entries(raw.state.logs ?? {})) {
      const l = logOf.get(id);
      // 新しい記録を一番上の行に置き、古い記録ほど下の行へ送る (#3536)
      list.forEach((record, i) => {
        const slot = record.shown && l ? l.slots[list.length - 1 - i] : undefined;
        records[recordKey(id, record.number)] = slot === undefined ? null : [slot[0], slot[1]];
      });
    }
    for (const id of Object.keys(raw.state.items)) chips[id] = null;
    for (const [id, list] of Object.entries(raw.state.queues)) {
      const q = queueOf.get(id);
      list.forEach((item, k) => {
        const slot = q?.slots[k];
        if (slot) chips[item] = [slot.x, slot.y];
      });
    }
    for (const [id, list] of Object.entries(raw.state.chains)) {
      const c = chainOf.get(id);
      const first = list.length - list.filter((b) => b.shown).length;
      list.forEach((block, i) => {
        const slot = block.shown && c ? c.slots[i - first] : undefined;
        blocks[blockKey(id, block.number)] = slot === undefined || !c ? null : [slot[0], slot[1]];
        if (slot === undefined || !c) return;
        block.items.forEach((item, k) => {
          chips[item] = [slot[0] + B.padX, slot[1] + (c.chipTop - c.top) + k * pitch];
        });
      });
    }
    const trip =
      tripItem === undefined ? undefined : raw.state.trips.find((t) => t.item === tripItem);
    const route = trip ? routeOf.get(trip.route) : undefined;
    const points =
      trip && route
        ? trip.path.flatMap((node): Point[] => {
            const n = route.nodes.find((x) => x.id === node);
            return n ? [[n.x - chipW / 2, n.y - C.h / 2]] : [];
          })
        : [];
    return {
      ...raw,
      chips,
      blocks,
      ...(logs.length > 0 ? { records } : {}),
      ...(trip && points.length > 0
        ? { trip: { item: trip.item, route: trip.route, points } }
        : {}),
    };
  });

  // 段ごとの送った結果の色分け (#3536)。その段で足した記録と関門で止まったチップから決める
  const tones = diagram.steps.map((_, s): TryLayout["tones"][number] => {
    const own = moments.filter((mo) => mo.step === s);
    if (own.length === 0) return "";
    let tone: TryLayout["tones"][number] = "ok";
    for (const mo of own) {
      if (mo.stop) tone = "ng";
      if (!mo.logged) continue;
      const r = (mo.state.logs?.[mo.logged.log] ?? []).find((x) => x.number === mo.logged?.number);
      if (r?.nomove) tone = "none";
      else if (r?.edited) tone = "warn";
      else if (r?.node !== undefined) tone = "ng";
    }
    return tone;
  });

  return {
    kind: "try",
    arrangement: stacked ? "stack" : "row",
    tones,
    width,
    height: y + T.margin,
    regions: [],
    boxes: [],
    lifelines: [],
    edges: [],
    labels: [],
    actions: [],
    // 段の番号は頁の部品 (再生の部品) が段の題と一緒に出すので、図の中には置かない
    badges: [],
    paths: [],
    ends: [],
    parts,
    states,
    moments,
    routes,
    queues,
    chains,
    ...(logs.length > 0 ? { logs } : {}),
    ...(shifts.length > 0 ? { shifts } : {}),
    ...(ticks.length > 0 ? { ticks } : {}),
    ...(trees.length > 0 ? { trees } : {}),
    chip: { w: chipW, h: C.h },
    ...(valueField !== undefined ? { valueField } : {}),
    names,
  };
}

/**
 * 寄って追う窓が段 `step` で見る所 (#3337)。その段の出来事が触る部品の四角を、出来事が着く所から順に並べる。
 * 窓は最初の四角を外さずに全部を囲んだ所へ寄るので、最初の四角は読み手が結果を見る所にする。
 * 送った段は送った先の待ち行列と網、釦を押した段は作ったブロックと取り出した待ち行列 (2 つ以上なら書いた順に全て)、
 * 書き換えた段は書き換えたチップのブロックと次のブロックとのつながり、`line` は書いた待ち行列とブロック (待ち行列を先) を見る。
 * ブロックはその段の終わりの位置で見て、畳んだブロックは見ない
 */
export function tryFocusParts(layout: TryLayout, diagram: DiagramModel, step: number): Rect[] {
  const moments = layout.moments.filter((mo) => mo.step === step);
  const end = moments[moments.length - 1];
  if (!end) return [];
  const parts = diagram.try?.parts ?? [];
  const partRect = (id: string | undefined): Rect | undefined =>
    layout.parts.find((p) => p.id === id)?.rect;
  const blockRect = (chain: string, number: number): Rect | undefined => {
    const c = layout.chains.find((x) => x.id === chain);
    const at = end.blocks[blockKey(chain, number)];
    return c && at ? { x: at[0], y: at[1], w: c.w, h: c.h } : undefined;
  };
  const recordRect = (log: string, number: number): Rect | undefined => {
    const l = layout.logs?.find((x) => x.id === log);
    const at = end.records?.[recordKey(log, number)];
    return l && at ? { x: at[0], y: at[1], w: l.w, h: l.h } : undefined;
  };
  /** 窓から外さない所の候補、`line` がブロックに書いた所、続けて見る所 */
  const lead: Rect[] = [];
  const lines: Rect[] = [];
  const rest: Rect[] = [];
  const push = (list: Rect[], rect: Rect | undefined): void => {
    if (rect) list.push(rect);
  };
  (diagram.steps[step]?.events ?? []).forEach((event, k) => {
    const mo = moments.find((x) => x.event === k);
    const built = mo?.built
      ? blockRect(mo.built.chain, mo.built.number)
      : mo?.logged
        ? recordRect(mo.logged.log, mo.logged.number)
        : undefined;
    if (event.type === "line" && "part" in event) {
      if (built) lines.push(built);
      else push(lead, partRect(event.part));
    } else if (event.type === "ask") {
      const ask = parts.find((p): p is Extract<TryPart, { type: "ask" }> => p.type === "ask");
      // 関門で止まったチップ (#3476) は待ち行列に入らず、関門の記録の列の記録になる
      // 状態の部品 (#3536) が断ったチップは、関門の記録の列か部品の into の記録の列の記録になる
      push(lead, mo?.stop || (mo?.logged && !mo.trip) ? built : partRect(ask ? intoOf(ask, event.values, (id) => parts.some((p) => p.id === id)) : undefined));
      if (mo?.trip) push(rest, partRect(mo.trip.route));
    } else if (event.type === "press") {
      const press = parts.find(
        (p): p is Extract<TryPart, { type: "press" }> => p.type === "press" && p.id === event.press,
      );
      push(lead, built);
      for (const from of press ? fromsOf(press) : []) push(rest, partRect(from));
    } else if (event.type === "item") {
      const [chain, block] =
        Object.entries(end.state.chains).flatMap(([id, list]) =>
          list.filter((b) => b.items.includes(event.item)).map((b) => [id, b] as const),
        )[0] ?? [];
      const here = chain !== undefined && block ? blockRect(chain, block.number) : undefined;
      if (chain !== undefined && block && here) {
        lead.push(here);
        const next = blockRect(chain, block.number + 1);
        // つながりの印は、横に並べた形ではこのブロックの右端と次のブロックの左端の間に在り、
        // 縦に組んだ形ではこのブロックの下の端と次のブロックの上の端の間の、ブロックの右に在る
        if (next)
          rest.push(
            layout.arrangement === "stack"
              ? { x: here.x + here.w, y: here.y + here.h, w: B.side + T.link.badge / 2, h: next.y - here.y - here.h }
              : { x: here.x + here.w, y: here.y, w: next.x - here.x - here.w, h: here.h },
          );
      } else {
        const queue = Object.entries(end.state.queues).find(([, list]) =>
          list.includes(event.item),
        )?.[0];
        push(lead, partRect(queue));
      }
    }
  });
  return [...lead, ...lines, ...rest];
}

/** 全体図に描く試す図の部品 (#3337)。網の節と待ち行列の枠と、最後の時点に出ているブロックと記録 */
export function tryOverview(layout: TryLayout): TryOverviewShape[] {
  const color = T.color.part;
  const last = layout.moments[layout.moments.length - 1];
  const r = T.route.r;
  return [
    ...layout.queues.map((q) => ({ rect: q.box, band: true, color })),
    ...layout.routes.flatMap((route) =>
      route.nodes.map((n) => ({
        rect: { x: n.x - r, y: n.y - r, w: r * 2, h: r * 2 },
        band: false,
        color,
      })),
    ),
    ...layout.chains.flatMap((c) =>
      (last?.state.chains[c.id] ?? []).flatMap((b) => {
        const at = last?.blocks[blockKey(c.id, b.number)];
        return at ? [{ rect: { x: at[0], y: at[1], w: c.w, h: c.h }, band: false, color }] : [];
      }),
    ),
    ...(layout.shifts ?? []).flatMap((s) => s.boxes.map((b) => ({ rect: { x: b.x, y: b.y, w: b.w, h: b.h }, band: false, color }))),
    ...(layout.logs ?? []).flatMap((l) =>
      (last?.state.logs?.[l.id] ?? []).flatMap((r) => {
        const at = last?.records?.[recordKey(l.id, r.number)];
        return at ? [{ rect: { x: at[0], y: at[1], w: l.w, h: l.h }, band: false, color }] : [];
      }),
    ),
  ];
}
