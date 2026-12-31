import { boxLook, currentDesign } from "../../look/design";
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
 *
 * 段ごとの状態 (`states`) と出来事ごとの状態 (`moments`) は、記法を読む所と同じ手順 (`try-state.ts`) で作る。
 * 出来事ごとの状態には、その時のチップとブロックの左上の位置と、網を運ばれたチップが通る点を添え、描く部品がこれを辿って動かす。
 * 種類の行に `[shape: scenes]` を書いた図 (#3873) は、部品を積まずに場面の図 (`scenes`) を並べる (`layoutScenes`)。
 */
import { authoredBoxColor, partColor } from "../../look/color-role";
import { sceneLaneName, scenePaper, SCENES_LOOK, SCENES_TYPE } from "../../look/scenes";
import { TRY_LOOK } from "../../look/try";
import { type ColorKey, LOOK, READABLE_PX, SMALLEST_TEXT_SIZE, TYPE } from "../../look/values";
import type { DiagramModel, TryPart } from "../../schema";
import { askFields, fromsOf, intoOf, takesOf, type TryRecord, type TryState, TryRun } from "../../try-state";
import { TRY_TEXT } from "../../try-text";
import { DEFAULT_LANG, type NotationLang } from "../../words";
import { textWidth } from "../../layout/measure";
import { layoutInspect } from "../../inspect-layout";
import { layoutStage, type StageLayout } from "../../stage-layout";
import { type Layout, labelStyle, labelText, type Point, type Rect } from "../../layout/scene";
import { wrap } from "../../layout/wrap";
import { pickScene, readScenes, type SceneAnswer, type SceneRow, type Scenes } from "./scenes";

const T = TRY_LOOK;
const C = T.chip;
const B = T.block;
const L = T.record;

/** 図の上に置き場所を持つ部品。`most` は待ち行列だけが持つ */
export interface TryPartPlaced {
  id: string;
  type: "route" | "queue" | "chain" | "log";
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
 * 記録の列 (#3441)。記録は同じ大きさで、`slots` は古い順の記録の左上 (横に並べた形は左から並べ、図の幅に収まらない分は次の段の左から (#3478)、
 * 縦に組んだ形は上から)。`top` は最初の記録の上端で、
 * `noBaseline` は番号の字の基準線、`markY` は印の札の上端、`rowTop` は最初の行の上端。`mark` は印の札の幅で、`all` を持たず関門の `into` でもない記録の列は持たない。
 * `field` は行に出す欄の位置 (`all` の欄か、待ち行列が並べる順の欄)。`fold` は畳んだ印の右端と上端。`labels` は記録の番号ごとの字、`folds` は畳んだ数ごとの字。
 * `stops` は関門で止まった記録 (#3476) の番号ごとの、止まった節の字とエラーの名前と再試行できるかの印の字で、関門で止まった記録の無い記録の列は持たない
 */
export interface TryLogPlaced {
  id: string;
  title: TryTitle;
  top: number;
  h: number;
  w: number;
  slots: Point[];
  noBaseline: number;
  markY: number;
  mark?: number;
  rowTop: number;
  field?: number;
  fold: { right: number; y: number };
  labels: Record<number, string>;
  folds: Record<number, string>;
  stops?: Record<number, { at: string; error: string; mark: string; retry: boolean }>;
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
}

export interface TryLayout extends Layout {
  kind: "try";
  /** 部品を広い枠の形で並べたか (`row`)、狭い枠の形で縦に組んだか (`stack`) (#3366) */
  arrangement: "row" | "stack";
  /** 図の上に置き場所を持つ部品 (網、待ち行列、機械の列) の四角。書いた順に上から積む */
  parts: TryPartPlaced[];
  /** 段ごとの、その段の出来事を全て当てた後の状態 */
  states: TryState[];
  moments: TryMoment[];
  routes: TryRoutePlaced[];
  queues: TryQueuePlaced[];
  chains: TryChainPlaced[];
  /** 記録の列。記録の列を持たない図は持たない (#3441) */
  logs?: TryLogPlaced[];
  /** チップの大きさ */
  chip: { w: number; h: number };
  /** チップに出す値の欄の位置 (入力の帯の欄の順)。待ち行列が並べる順の欄を持たなければ持たない */
  valueField?: number;
  /** チップごとの、図に出す名前。書き手が書いた名前も読み手が打った名前も切らずに出す (#3458) */
  names: Record<string, string>;
  /** 舞台 (#3593) の置き場所。舞台を持つ図だけが持ち、部品の欄は空にする */
  stage?: StageLayout;
  /** 場面を選ぶ見た目の図 (`[shape: scenes]`、#3873) の場面の図。持つ図は部品を積まない */
  scenes?: ScenesPlaced;
}

/** 字の 1 行。`x` は行の左端か真ん中 (描き方が揃え方を決める)、`y` は基準線 */
export interface SceneText {
  text: string;
  x: number;
  y: number;
}

/**
 * 場面の図の物 (#3873)。広い幅は時系列図の箱 (`box`) と生存線の x (`cx`) と名前、狭い幅は名前の札 (`box`) と色の点 (`dot`) と名前を持つ。
 * 色は道の順に分類の色を配り、物が送るやり取りの矢印と番号の丸を同じ色で描く
 */
export interface SceneLanePlaced {
  name: string;
  color: ColorKey;
  box: Rect;
  cx: number;
  label: SceneText;
  dot?: Point;
}

/**
 * 場面の図のやり取り 1 つ (#3873)。`n` は 1 から数える番号で、`badge` は番号の丸の真ん中。`box` は広い幅の矢印の名前の札か注記の札、狭い幅のやり取りの札。
 * `lines` は札の字の行 (広い幅は真ん中に、狭い幅は左に揃える)、`route` は狭い幅の「送り手 → 受け手」の行 (注記は物の名前)。
 * `arrow` は広い幅の矢印で、送り手の生存線 `x0` から受け手の生存線の手前 `x1` まで高さ `y` に引く。`bottom` はやり取りの下端
 */
export interface SceneRowPlaced {
  id: string;
  from: string;
  to: string;
  color: ColorKey;
  note: boolean;
  n: number;
  badge: Point;
  box: Rect;
  lines: SceneText[];
  route?: SceneText;
  arrow?: { x0: number; x1: number; y: number };
  bottom: number;
}

/**
 * 場面の図 (#3873)。`arrangement` は広い幅の時系列図の形 (`wide`) か狭い幅の札を積む形 (`tall`)。`scene` は描いた場面、`field` は場面の欄の名前。
 * `life` は広い幅の生存線の上端と下端。`rows` は描いたやり取りで、送る前の図 (再生の部品が送る前に置く図) は持たない。
 * `answer` は書き出しの止め絵の答えの一文と理由の行で、再生の部品は答えを図の外に出すので持たない。
 * `bare` はやり取りを 1 つも出していない時の図の高さで、狭い幅は物の札の下で図を終え、札を出すたびに札の下端 (`bottom`) まで図を伸ばす
 */
export interface ScenesPlaced {
  arrangement: "wide" | "tall";
  field: string;
  scene: string;
  lanes: SceneLanePlaced[];
  life?: { y1: number; y2: number };
  rows: SceneRowPlaced[];
  answer?: { head: SceneText[]; why: SceneText[]; text: SceneAnswer };
  bare: number;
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

/** 図の上に置き場所を持つ部品 (網、待ち行列、機械の列、記録の列) */
type PlacedPart = Extract<TryPart, { type: "route" | "queue" | "chain" | "log" }>;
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
  if (diagram.try?.stage !== undefined) {
    const placed = diagram.try.stage.inspect !== undefined ? layoutInspect(diagram, lang) : layoutStage(diagram, lang, options.width);
    return {
      kind: "try",
      arrangement: placed.width < TRY_LOOK.width ? "stack" : "row",
      width: placed.width,
      height: placed.height,
      regions: [],
      boxes: [],
      lifelines: [],
      edges: [],
      labels: [],
      actions: [],
      badges: [],
      paths: [],
      ends: [],
      parts: [],
      states: [],
      moments: [],
      routes: [],
      queues: [],
      chains: [],
      chip: { w: 0, h: 0 },
      names: {},
      stage: placed.stage,
    };
  }
  // 場面を選ぶ見た目の図 (#3873) は、書き手の最後の段が選ぶ場面のやり取りと答えを全て描いた止め絵を並べる
  if (diagram.try?.shape === "scenes") return layoutScenes(diagram, { ...options, rows: true, answer: true });
  const words = TRY_TEXT[lang];
  const spec = diagram.try ?? { parts: [], items: [] };
  const fields = askFields(spec.parts);
  const run = new TryRun(spec);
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
  /** 関門の `into` の記録の列。記録に再試行できるかの印を出すので、印の札の場所を持つ */
  const gated = new Set((spec.checks ?? []).map((c) => c.into));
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
      (r) => C.padX * 2 + Math.max(textWidth(words.tryStoppedAt(r.node ?? ""), TYPE.tryChip), textWidth(r.error ?? "", TYPE.tryChipValue)),
    );
    const labels = raws.flatMap((raw) => (raw.state.logs?.[part.id] ?? []).map((r) => textWidth(words.tryRecord(r.number), TYPE.tryBlockNo)));
    const mark = markWidth(part);
    const head = Math.max(0, ...labels) + (mark === undefined ? 0 : L.headGap + mark);
    return Math.max(L.w, rowW + B.padX * 2, ...stopW.map((w) => w + B.padX * 2), head + B.padX * 2);
  };
  const logW = new Map(logParts.map((p) => [p.id, recordW(p)]));
  const titles = spec.parts
    .filter((p) => p.type === "route" || p.type === "queue" || p.type === "chain" || p.type === "log")
    .map((p) => textWidth(p.id, TYPE.tryTitle));
  /** 記録の列を除いた部品が決める図の幅 */
  const base = Math.max(T.width, T.margin * 2 + T.shown * blockW + (T.shown - 1) * B.gap, T.margin * 2 + Math.max(0, ...titles));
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
  /** 幅 `w` の図を枠に縮めても一番小さい字が読める大きさに届くか。枠を渡さない時は縮めない */
  const readable = (w: number): boolean => frame === undefined || (frame / w) * SMALLEST_TEXT_SIZE >= READABLE_PX;
  const stacked = !readable(wide);

  // 待ち行列の横に出す、釦が上から何件を取り出すかの字と、その字が要る幅。2 つ以上の待ち行列から集める釦は、そのどれにも出す (#3453)。
  // 待ち行列ごとの件数を書いた釦は、それぞれの待ち行列にその待ち行列から取り出す件数を出す (#4052)
  const hintTextOf = (id: string): string | undefined => {
    const press = spec.parts.find(
      (p): p is Extract<TryPart, { type: "press" }> => p.type === "press" && fromsOf(p).includes(id),
    );
    return press ? words.tryTakes(takesOf(press)[fromsOf(press).indexOf(id)] ?? 0) : undefined;
  };
  const hintWidth = (text: string | undefined): number =>
    text === undefined ? 0 : T.queue.hintGap + textWidth(text, TYPE.tryHint);

  // side の行 (#3429)。同じ行に置いた時に部品が要る幅は、待ち行列はチップの列と字と題、機械の列は出すブロック、網は節の名札が重ならない間
  const placedParts = spec.parts.filter(
    (p): p is PlacedPart => p.type === "route" || p.type === "queue" || p.type === "chain" || p.type === "log",
  );
  const needOf = (part: PlacedPart): number => {
    const title = textWidth(part.id, TYPE.tryTitle);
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
      )
    : side
      ? sideWide
      : wide;
  const inner = width - T.margin * 2;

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
      if (part.type === "route") {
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
        const track = most * pitch - C.gap;
        const box = {
          x: left,
          y: body,
          w: stacked ? span : Math.min(span, Q.padX * 2 + chipW + hintW),
          h: Q.padY * 2 + track,
        };
        const slots = Array.from({ length: most }, (_, k) => ({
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
          most,
        });
        lowest = Math.max(lowest, bottomOf(box));
      } else if (part.type === "log") {
        const w = logW.get(part.id) ?? L.w;
        const records = raws.flatMap((raw) => raw.state.logs?.[part.id] ?? []);
        // 関門で止まった記録は、チップの行の下に止まった節の行とエラーの名前の行を持つ (#3476、#3478)
        const rows = Math.max(1, ...records.map((r) => r.items.length + (r.node === undefined ? 0 : 2)));
        const mark = markWidth(part);
        const head = mark === undefined ? B.noH : T.fold.h;
        const noBaseline = body + B.padTop + head / 2 + TYPE.tryBlockNo.size * 0.35;
        const rowTop = body + B.padTop + head + B.rowGap;
        const h = rowTop + rows * pitch - C.gap + B.padBottom - body;
        const numbers = new Set(records.map((r) => r.number));
        // 縦に組んだ形は 1 列に積み、横に並べた形は図の幅に収まる数ずつ並べて折り返す (#3478)
        // side の行に置いた記録の列は、割り当てた幅 (span) に入る数ずつ並べる (#3506)
        const inRow = (rowOf.get(part.id)?.length ?? 1) > 1;
        const columns = stacked
          ? 1
          : inRow
            ? Math.max(1, Math.min(T.shown, Math.floor((span + L.gap) / (w + L.gap))))
            : logColumns(part.id);
        // side の行の記録の列は 1 段に入る数だけを出し、それより古い記録は畳む (#3506)。段を足すと行が縦に伸び、同じ行のほかの部品の下が空く
        const keep = inRow ? columns : T.shown;
        if (keep < T.shown)
          for (const raw of raws) {
            const list = raw.state.logs?.[part.id] ?? [];
            list.forEach((r, i) => {
              r.shown = i >= list.length - keep;
            });
          }
        const folded = new Set(raws.map((raw) => Math.max(0, (raw.state.logs?.[part.id] ?? []).length - keep)));
        const field = logField(part);
        const stopped = stoppedOf(part);
        // 空ける段は、ここまでの段で一度に出た記録の数が要る分だけにする (#3506)。3 件分の段を常に空けると、記録の少ない間は記録の列の下が空く。
        // 記録がまだ 1 件も無い間は段を取らず題だけを置く
        const most = Math.max(0, ...raws.map((raw) => (raw.state.logs?.[part.id] ?? []).filter((r) => r.shown).length));
        const lines = Math.ceil(Math.min(T.shown, most) / columns);
        logs.push({
          id: part.id,
          title: titleOf(part.id, top, left),
          top: body,
          h,
          w,
          slots: Array.from({ length: T.shown }, (_, n): Point => [
            left + (n % columns) * (w + L.gap),
            body + Math.floor(n / columns) * (h + L.gap),
          ]),
          noBaseline,
          markY: body + B.padTop,
          ...(mark !== undefined ? { mark } : {}),
          rowTop,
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
                    { at: words.tryStoppedAt(r.node ?? ""), error: r.error ?? "", mark: r.retry ? words.tryRetry : words.tryResend, retry: r.retry === true },
                  ]),
                ),
              }
            : {}),
        });
        const bottom = lines === 0 ? body : body + lines * h + (lines - 1) * L.gap;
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
      const first = list.length - list.filter((r) => r.shown).length;
      list.forEach((record, i) => {
        const slot = record.shown && l ? l.slots[i - first] : undefined;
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

  return {
    kind: "try",
    arrangement: stacked ? "stack" : "row",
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
      push(lead, mo?.stop ? built : partRect(ask ? intoOf(ask, event.values, (id) => parts.some((p) => p.id === id)) : undefined));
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

/** 全体図に描く試す図の部品 (#3337)。網の節と待ち行列の枠と、最後の時点に出ているブロックと記録と、舞台の帯と箱と検査の場面の箱 */
export function tryOverview(layout: TryLayout): TryOverviewShape[] {
  const color = T.color.part;
  const last = layout.moments[layout.moments.length - 1];
  const r = T.route.r;
  const inspect = layout.stage?.inspect?.geom;
  const inspectBoxes = inspect?.kind === "circuit" ? [inspect.source, inspect.board, inspect.target] : inspect?.kind === "paper" ? [inspect.envelope, inspect.doc, inspect.tray] : inspect?.kind === "iso" ? [inspect.panel] : [];
  return [
    // 舞台 (#3593) は帯を地に、帯に並べた箱を札に描く
    ...(layout.stage?.bands ?? []).map((b) => ({ rect: b.rect, band: true, color })),
    ...Object.values(layout.stage?.cards ?? {}).map((c) => ({ rect: c.rect, band: false, color })),
    // 検査の場面 (#3597) は送る箱と検査する箱と応答を受ける箱を札に描く
    ...inspectBoxes.flatMap((rect) => (rect === undefined ? [] : [{ rect, band: false, color }])),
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
    ...(layout.logs ?? []).flatMap((l) =>
      (last?.state.logs?.[l.id] ?? []).flatMap((r) => {
        const at = last?.records?.[recordKey(l.id, r.number)];
        return at ? [{ rect: { x: at[0], y: at[1], w: l.w, h: l.h }, band: false, color }] : [];
      }),
    ),
  ];
}

/**
 * 場面の図 (#3873) を並べる時の設定。`width` は描く枠の幅で、`SCENES_LOOK.narrowBelow` より狭い枠では狭い幅の置き方で枠の幅に描く。
 * `scene` は描く場面 (書かなければ書き手の最後の段の `ask` が選ぶ場面)、`rows` はその場面のやり取りを描くか、`answer` は答えを図の下に描くか
 */
export interface SceneOptions extends TryOptions {
  scene?: string;
  rows?: boolean;
  answer?: boolean;
}

/** `v` を `lo` から `hi` の間に収める。`hi` が `lo` より小さい時は `lo` */
const clampTo = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(v, hi));

/** 答えの一文と理由を、図の左右の余白の内に折って `top` から積む。行の高さは字の大きさの `SCENES_LOOK` の割合でなく字の行の高さ */
function placeAnswer(answer: SceneAnswer, left: number, width: number, top: number): { head: SceneText[]; why: SceneText[]; bottom: number } {
  const H = SCENES_TYPE.answerHead;
  const Y = SCENES_TYPE.answerWhy;
  const headLine = H.size * 1.45;
  const whyLine = Y.size * 1.55;
  let y = top;
  const head = (answer.head === "" ? [] : wrap(answer.head, H, width)).map((text) => {
    y += headLine;
    return { text, x: left, y: y - headLine * 0.28 };
  });
  if (answer.why !== "") y += SCENES_LOOK.wide.whyGap;
  const why = (answer.why === "" ? [] : wrap(answer.why, Y, width)).map((text) => {
    y += whyLine;
    return { text, x: left, y: y - whyLine * 0.3 };
  });
  return { head, why, bottom: y };
}

/**
 * 広い幅の場面の図 (#3873)。物を等しい列に左から並べ、列の真ん中に時系列図の箱を置いて点線の生存線を下ろす。
 * やり取りは書いた順に上から積み、番号の丸を送り手の生存線の脇に置く。名前の札は時系列図の既定と同じく、
 * 向きに関わらず矢印の上の真ん中に置く。左へ戻る矢印だけ下に置くと、次の右へ向かう矢印の名前と矢印の間に並び、どちらの名前かを読み違えるため (#4092)。注記は物の生存線の上に、番号の丸を左に入れた札を置く。
 * 名前は矢印の両端の内に入る幅で折り、図の左右の余白から出さない。枠の幅 `frame` を渡すと、列を枠の幅まで広げる
 */
function wideScenes(
  read: Scenes,
  rows: readonly SceneRow[],
  colors: Map<string, ColorKey>,
  frame = 0,
): {
  lanes: SceneLanePlaced[];
  rows: SceneRowPlaced[];
  life: { y1: number; y2: number };
  width: number;
} {
  const W = SCENES_LOOK.wide;
  const paper = scenePaper();
  const M = SCENES_LOOK.margin;
  const B = boxLook();
  const r = paper?.number ?? LOOK.badge.r;
  const badgeGap = paper?.numberGap ?? W.noteGap;
  const n = Math.max(1, read.lanes.length);
  const boxW = read.lanes.map((lane) =>
    Math.max(B.minW, textWidth(lane, sceneLaneName()) + B.padX * 2),
  );
  const width = Math.max(
    paper?.width ?? W.least,
    frame,
    M * 2 + n * Math.max(W.col, ...boxW.map((w) => w + W.boxGap)),
  );
  const colW = (width - M * 2) / n;
  const actorHeight = paper?.actorHeight ?? B.h;
  const cxOf = (lane: string): number => M + colW * (Math.max(0, read.lanes.indexOf(lane)) + 0.5);
  const colorOf = (lane: string): ColorKey => colors.get(lane) ?? "slate";
  const lanes = read.lanes.map((lane, i): SceneLanePlaced => {
    const cx = cxOf(lane);
    const w = boxW[i] ?? B.minW;
    return {
      name: lane,
      color: colorOf(lane),
      box: { x: cx - w / 2, y: M, w, h: actorHeight },
      cx,
      label: { text: lane, x: cx, y: M + actorHeight / 2 + B.nameMid },
    };
  });
  const y1 = M + actorHeight;
  let y = y1 + W.first;
  /** 札の行の字を、札の上端 `top` から行の高さずつ下げて置く */
  const linesAt = (texts: string[], x: number, top: number): SceneText[] =>
    texts.map((text, i) => ({ text, x, y: top + W.padY + W.line * (i + 0.5) + LOOK.baseline.label }));
  const placed = rows.map((row, k): SceneRowPlaced => {
    const text = labelText(row.label);
    const originalStyle = labelStyle(row.label);
    const style = paper ? { ...originalStyle, size: paper.caption } : originalStyle;
    const widest = (lines: string[]): number =>
      Math.max(0, ...lines.map((line) => textWidth(line, style)));
    const base = {
      id: row.id,
      from: row.from,
      to: row.to,
      color: colorOf(row.from),
      note: row.note,
      n: k + 1,
    };
    if (row.note) {
      const lines = wrap(text, style, colW - (W.padX + r) * 2 - W.noteGap);
      const w = W.padX * 2 + r * 2 + W.noteGap + widest(lines);
      const h = Math.max(LOOK.action.h, lines.length * W.line + W.padY * 2);
      const x = clampTo(cxOf(row.from) - w / 2, M, width - M - w);
      const box = { x, y, w, h };
      const tx = x + W.padX + r * 2 + W.noteGap + widest(lines) / 2;
      y += h + W.rowGap;
      return { ...base, badge: [x + W.padX + r, box.y + h / 2], box, lines: linesAt(lines, tx, box.y + (h - lines.length * W.line - W.padY * 2) / 2), bottom: box.y + h };
    }
    const x0 = cxOf(row.from);
    const x1 = cxOf(row.to);
    const dir = x1 >= x0 ? 1 : -1;
    const badgeRoom = paper ? 2 * r + badgeGap : 0;
    const lines = wrap(text, style, Math.abs(x1 - x0) - (W.span + W.padX) * 2 - badgeRoom);
    const w = widest(lines) + W.padX * 2;
    const h = lines.length * W.line + W.padY * 2;
    // 矢印は向きに関わらず札の下に引き、札との間を `lineGap` 空ける
    const lineY = y + h + W.lineGap;
    const box = {
      x: clampTo((x0 + x1) / 2 - (w - badgeRoom) / 2, M + badgeRoom, width - M - w),
      y,
      w,
      h,
    };
    y = lineY + r + W.rowGap;
    return {
      ...base,
      badge: paper
        ? [box.x + W.padX - badgeGap - r, box.y + h / 2]
        : [x0 + dir * (r + LOOK.badge.inset), lineY],
      box,
      lines: linesAt(lines, box.x + w / 2, box.y),
      arrow: { x0, x1: x1 - dir * LOOK.edge.inset, y: lineY },
      bottom: lineY + r,
    };
  });
  const last = placed[placed.length - 1];
  return {
    lanes,
    rows: placed,
    life: { y1, y2: last ? last.bottom : y1 + W.bare },
    width,
  };
}

/**
 * 狭い幅の場面の図 (#3873)。物の名前を色の点の付いた札にして上に折り返して並べ、その下にやり取りを 1 つずつの札にして縦に積む。
 * 札は左に番号の丸を置き、中身と、送り手と受け手 (注記は物の名前) の行を書く。中身は札の幅で折る
 */
function tallScenes(read: Scenes, rows: readonly SceneRow[], colors: Map<string, ColorKey>, width: number): { lanes: SceneLanePlaced[]; rows: SceneRowPlaced[]; bare: number } {
  const T = SCENES_LOOK.tall;
  const P = T.pill;
  const K = T.card;
  const M = SCENES_LOOK.margin;
  const r = LOOK.badge.r;
  const colorOf = (lane: string): ColorKey => colors.get(lane) ?? "slate";
  let x: number = M;
  let y: number = M;
  const lanes = read.lanes.map((lane): SceneLanePlaced => {
    const w = P.padX * 2 + P.dot * 2 + P.dotGap + textWidth(lane, SCENES_TYPE.pill);
    if (x > M && x + w > width - M) {
      x = M;
      y += P.h + P.gap;
    }
    const box = { x, y, w, h: P.h };
    x += w + P.gap;
    const mid = box.y + P.h / 2;
    return { name: lane, color: colorOf(lane), box, cx: box.x + w / 2, dot: [box.x + P.padX + P.dot, mid], label: { text: lane, x: box.x + P.padX + P.dot * 2 + P.dotGap, y: mid + SCENES_TYPE.pill.size * 0.36 } };
  });
  const strip = y + P.h;
  y = strip + T.strip;
  const left = M + K.padX + r * 2 + K.badgeGap;
  const inner = width - M - K.padX - left;
  const placed = rows.map((row, k): SceneRowPlaced => {
    const lines = wrap(labelText(row.label), SCENES_TYPE.card, inner);
    const h = K.padY * 2 + lines.length * K.name + K.route;
    const box = { x: M, y, w: width - M * 2, h };
    const top = y + K.padY;
    y += h + K.gap;
    return {
      id: row.id,
      from: row.from,
      to: row.to,
      color: colorOf(row.from),
      note: row.note,
      n: k + 1,
      badge: [M + K.padX + r, top + K.name / 2],
      box,
      lines: lines.map((text, i) => ({ text, x: left, y: top + K.name * (i + 0.72) })),
      route: { text: row.note ? row.from : `${row.from} → ${row.to}`, x: left, y: top + lines.length * K.name + K.route * 0.72 },
      bottom: box.y + h,
    };
  });
  return { lanes, rows: placed, bare: strip + M };
}

/**
 * 場面を選ぶ見た目の図 (`[shape: scenes]`、#3873) を並べる。選んだ場面のやり取りだけを書いた順に並べ、ほかの場面のやり取りは並べない。
 * 図の幅を渡さないか `SCENES_LOOK.narrowBelow` 以上なら広い幅の時系列図の形、それより狭ければ枠の幅で札を積む形にする。
 * 広い幅はやり取りを描かない図でも選んだ場面のやり取りが入る高さにし、送ってやり取りが出ても図の高さを変えない
 */
export function layoutScenes(diagram: DiagramModel, options: SceneOptions = {}): TryLayout {
  const read = readScenes(diagram);
  const scene = options.scene !== undefined && read.scenes.includes(options.scene) ? options.scene : read.chosen;
  const picked = pickScene(read, scene);
  const colors = new Map(
    read.lanes.map((lane, i) => [
      lane,
      partColor(
        diagram,
        currentDesign().surface
          ? authoredBoxColor(diagram.boxes.find((box) => box.id === lane) ?? {})
          : undefined,
        i,
      ),
    ]),
  );
  const M = SCENES_LOOK.margin;
  const tall = options.width !== undefined && options.width < SCENES_LOOK.narrowBelow;
  const width = tall ? Math.max(options.width ?? 0, boxLook().minW * 3) : 0;
  const drawn = tall
    ? tallScenes(read, picked.rows, colors, width)
    : wideScenes(read, picked.rows, colors, options.width);
  const figureW = "width" in drawn ? drawn.width : width;
  const rows = options.rows === true ? drawn.rows : [];
  const life = "life" in drawn ? drawn.life : undefined;
  const lastRow = drawn.rows[drawn.rows.length - 1];
  /** やり取りの下端。広い幅は生存線の下端、狭い幅は最後の札の下端 */
  const end = life
    ? life.y2
    : rows.length > 0 && lastRow
      ? lastRow.bottom
      : "bare" in drawn
        ? drawn.bare - M
        : 0;
  const gap = tall ? SCENES_LOOK.tall.answerGap : SCENES_LOOK.wide.answerGap;
  const answer = options.answer === true && picked.answer.head !== "" ? placeAnswer(picked.answer, M, figureW - M * 2, end + gap) : undefined;
  const bare = life ? life.y2 + M : "bare" in drawn ? drawn.bare : end + M;
  return {
    kind: "try",
    arrangement: tall ? "stack" : "row",
    width: figureW,
    height: answer ? answer.bottom + M : end + M,
    ...(scenePaper() ? { artworkTop: Math.min(...drawn.lanes.map((lane) => lane.box.y)) } : {}),
    regions: [],
    boxes: [],
    lifelines: [],
    edges: [],
    labels: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
    parts: [],
    states: [],
    moments: [],
    routes: [],
    queues: [],
    chains: [],
    chip: { w: 0, h: 0 },
    names: {},
    scenes: {
      arrangement: tall ? "tall" : "wide",
      field: read.field,
      scene,
      lanes: drawn.lanes,
      ...(life && rows.length ? { life } : {}),
      rows,
      ...(answer ? { answer: { head: answer.head, why: answer.why, text: picked.answer } } : {}),
      bare,
    },
  };
}
