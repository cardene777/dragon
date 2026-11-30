/**
 * 試す図 (`try`、#3337) の段ごとの状態を、出来事を 1 つずつ当てて作る。
 *
 * 記法を読む所 (`parser.ts`) は出来事を書いた行ごとに当て、空の待ち行列からの `press` や満杯の待ち行列への `ask` を、その行を名指して断る。
 * 描く部品の並べ方 (`layout/try.ts`) は同じ手順で段ごとの状態 (`layout.states`) と、出来事ごとの状態を作る。
 * 2 つが同じ手順を読むので、記法が通した原本は描く時にも同じ状態になる。
 *
 * 待ち行列は `order` の欄の値の高い順 (同じ値は入った順) に並べる。値は 2 つとも有限の数として読めれば数で、そうでなければ字で比べる。
 * ブロックの `prev` は作った時の 1 つ前のブロックの `hash` で、作った後は変えない。`hash` は番号と `prev` と中のチップの欄の値から、
 * 段ごとに今の欄の値で出し直す。2 つ目以降のブロックは、`prev` が 1 つ前のブロックの今の `hash` と同じなら `ok`、違えば `broken` を持つ。
 * 記録の列 (`log`、#3441) の記録は番号と中のチップだけを持ち、prev と hash を持たない。`all` を書いた記録の列は、記録の中のチップのその欄が全てその値なら `yes`、
 * 1 つでも違えば `no` の印を、段ごとに今の欄の値で出し直す。記録の列を持たない図の状態は、記録の列の欄 (`logs`) を持たない。
 * 入力の帯の `into` は同じ名札の待ち行列が在ればその待ち行列で、無ければ欄の名前で、送ったチップをその欄の値と同じ名札の待ち行列へ入れる (#3441)。
 * `accept` を書いた待ち行列へ入力の帯が送るチップは、名前 (最初の欄の値) が `accept` に在る時だけ入る (#3453)。段の中の `line` は書き手が中身を書くので断らない。
 * `from` に 2 つ以上の待ち行列を書いた釦は、書いた順にそれぞれの上から `take` 件ずつを取り出して 1 つにまとめ、どれかが `take` 件に満たなければ何も変えない (#3453)。
 * 入力の帯が網を通して送るチップは、最短の道で着いた節の関門 (`check`、#3476) を書いた順に確かめ、最初に合わない関門で止まる。止まったチップはどの待ち行列にも入らず、
 * 網の道はその節で切れ、関門の `into` の記録の列に止まった節とエラーの名前と再試行できるかを持つ記録が 1 件増える。待ち行列の受け入れと満杯は、関門を通ったチップだけが見る。
 * 状態の部品 (`shift`、#3536) は図の箱を状態に、最初の段より前の線を移れる道に使う。入力の帯がチップを送ると、今の状態に置いた関門を書いた順に確かめ、
 * 合わない関門で止めて関門の記録の列に記録を足す。関門を通ったチップは、2 つ目の欄の値と同じ名前の道で今の状態から移り、道が無ければ部品の `into` の記録の列に
 * 移り先の無い記録を足す。止まったチップと断られたチップは状態を変えない。
 * 時間軸の部品 (`tick`、#3536) は今の目盛りと量を持つ。時間軸へ書いた釦は `take` 目盛りだけ時刻を進め、進めた目盛りごとに `gain` だけ量を足して `most` で止める。
 * 入力の帯が送るチップは 2 つ目の欄の値を費用として今の量から引き、費用が量を超えるチップは量を変えずに、今の目盛りとエラーの名前を持つ記録を `into` の記録の列に足す。
 * 木の部品 (`hash`、#3536) は葉ごとの中身と、葉と親ごとの hash を持つ。入力の帯が送るチップは名前の葉の中身を 2 つ目の欄の値に書き換え、
 * 書き換えた葉から根までの hash を出し直す。根の hash が最初の根の hash と食い違えば、書き換えた葉を持つ記録を `into` の記録の列に足す。
 * 原本の JSON は部品の名札の食い違い (宣言していない部品やチップ) を形の検査で止められないので、当てられない出来事は何も変えずに誤りの種類を返す。
 */
import { queueMost, TRY_LOOK } from "./look/try";
import { sha256 } from "./sha256";
import type { DiagramEvent, StatePath, TryCheck, TryItem, TryPart, TryVerdict } from "./schema";
import { LANE_MOST } from "./blocks/line/block";

/** 最初のブロックの prev。前のブロックが無いことを 0 が 64 字並んだ値で表す */
export const GENESIS = "0".repeat(64);

/** 機械の列のブロック */
export interface TryBlock {
  /** 1 から数えるブロックの番号 */
  number: number;
  /** 作った時の 1 つ前のブロックの hash (16 進 64 字)。最初のブロックは `GENESIS` */
  prev: string;
  /** 番号と prev と中のチップの欄の値から出した SHA-256 (16 進 64 字) */
  hash: string;
  /** 中のチップ (上から並べる順) */
  items: string[];
  /** 図に出すか。新しい方から `TRY_LOOK.shown` 個を出し、それより古いブロックは畳む */
  shown: boolean;
  /** 1 つ前のブロックとのつながり。最初のブロックは持たない */
  link?: "ok" | "broken";
}

/** 記録の列の記録 (#3441) */
export interface TryRecord {
  /** 1 から数える記録の番号 */
  number: number;
  /** 中のチップ (まとめた順) */
  items: string[];
  /** `all` の印。記録の列が `all` を持たなければ持たない */
  mark?: string;
  /** 関門で止まった記録 (#3476) の、止まった節とエラーの名前と再試行できるか。関門で止まった記録でなければ持たない */
  node?: string;
  error?: string;
  retry?: boolean;
  /** 状態の部品 (#3536) で、今の状態から送った出来事の名前の道が無くて断った記録 */
  nomove?: true;
  /** 時間軸の部品 (#3536) で、量が費用に足りずに断った記録の目盛り */
  tick?: number;
  /** 木の部品 (#3536) で、葉を書き換えて根の hash が最初の根の hash と食い違った記録 */
  edited?: true;
  /** 図に出すか。新しい方から `TRY_LOOK.shown` 個を出し、それより古い記録は畳む */
  shown: boolean;
}

/** 網を運ばれたチップと、通った節 (送る側から作る人まで) */
export interface TryTrip {
  route: string;
  item: string;
  path: string[];
}

/** ある時点の状態 */
export interface TryState {
  /** 待ち行列ごとの、上から見せる順のチップ */
  queues: Record<string, string[]>;
  /** 機械の列ごとのブロック (古い順) */
  chains: Record<string, TryBlock[]>;
  /** 記録の列ごとの記録 (古い順)。記録の列を持たない図は持たない (#3441) */
  logs?: Record<string, TryRecord[]>;
  /** チップごとの欄の値。入力の帯の欄の順で、最初の欄がチップの名前 */
  items: Record<string, string[]>;
  /** この段で網を運ばれたチップ */
  trips: TryTrip[];
  /** 状態の部品 (#3536) ごとの今の状態 (箱の名札)。状態の部品を持たない図は持たない */
  shifts?: Record<string, string>;
  /** 時間軸の部品 (#3536) ごとの今。時間軸の部品を持たない図は持たない */
  ticks?: Record<string, TryTick>;
  /** 木の部品 (#3536) ごとの今。木の部品を持たない図は持たない */
  trees?: Record<string, TryTree>;
}

/** 時間軸の部品 (#3536) の今。`at` は今の目盛り、`amount` は今の量、`sent` は送ったチップごとの目盛りと通ったか (送った順) */
export interface TryTick {
  at: number;
  amount: number;
  sent: { item: string; at: number; ok: boolean }[];
}

/** 木の部品 (#3536) の今。`values` は葉ごとの中身、`hashes` は葉と親ごとの hash (16 進 64 字)、`root` は根の名札、`first` は最初の根の hash */
export interface TryTree {
  values: Record<string, string>;
  hashes: Record<string, string>;
  root: string;
  first: string;
}

/**
 * 出来事を当てられなかった訳。`index` は `line` の中の何番目のチップか。
 * `part` は部品の名札の食い違い (宣言していない部品か、種類の違う部品)、`count` は `ask` の値の数の食い違い。
 * `refused` は待ち行列 `part` が名前 `item` のチップを受け入れないこと (#3453)。
 * `empty` は釦が取り出す待ち行列 `part` が空なこと。`want` は 2 つ以上の待ち行列から集める釦で、チップはあるが `want` 件に満たないこと (#3453)。
 * `end` は時間軸 `part` (#3536) の最後の目盛りより先へ時刻を進める釦、`cost` は時間軸へ送る費用 (2 つ目の欄の値) が数でないこと、
 * `leaf` は木 `part` (#3536) に名前 `item` の葉が無いこと
 */
export type TryFault =
  | { kind: "part"; part: string }
  | { kind: "count"; want: number }
  | { kind: "noChip"; index: number; item: string }
  | { kind: "twice"; index: number; item: string }
  | { kind: "elsewhere"; index: number; item: string; part: string }
  | { kind: "full"; part: string; most: number }
  | { kind: "refused"; part: string; item: string }
  | { kind: "blockFull"; part: string; most: number }
  | { kind: "empty"; part: string; want?: number }
  | { kind: "end"; part: string; count: number }
  | { kind: "cost"; part: string; value: string }
  | { kind: "leaf"; part: string; item: string };

/**
 * 出来事を当てた結果。`chip` は送って作ったチップ、`block` は足したブロック (機械の列と番号)、`record` は足した記録 (記録の列と番号)。
 * `stop` は送ったチップが関門で止まった網と節 (#3476)、`moved` は状態の部品 (#3536) が移った道
 */
export interface TryApplied {
  fault?: TryFault;
  chip?: string;
  block?: { chain: string; number: number };
  record?: { log: string; number: number };
  stop?: { route: string; node: string };
  moved?: { shift: string; from: string; to: string };
  /** 時間軸の部品 (#3536) の時刻を進めた釦 */
  ticked?: { tick: string; from: number; to: number };
}

type Part<T extends TryPart["type"]> = Extract<TryPart, { type: T }>;

/** 値を有限の数として読む。空か、数として読めなければ `undefined` */
export function numberOf(text: string): number | undefined {
  const n = Number(text);
  return text.trim() !== "" && Number.isFinite(n) ? n : undefined;
}

/** 2 つの値を比べる。`a` が高い時に正。2 つとも有限の数として読めれば数で、そうでなければ字の並び (符号の位置) で比べる */
export function compareValues(a: string, b: string): number {
  const x = numberOf(a);
  const y = numberOf(b);
  if (x !== undefined && y !== undefined) return x - y;
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * チップの欄の値 `value` が関門 `check` を通るか (#3476)。関門の値が数なら欄の値も数として比べ、数でない欄の値は通らない。
 * 関門の値が数でなければ `==` と `!=` で字として比べ、ほかの比べ方は通らない (記法は読む時に断る)
 */
function passes(check: TryCheck, value: string): boolean {
  const want = numberOf(check.value);
  if (want === undefined) return check.op === "==" ? value === check.value : check.op === "!=" && value !== check.value;
  const got = numberOf(value);
  if (got === undefined) return false;
  switch (check.op) {
    case ">=":
      return got >= want;
    case "<=":
      return got <= want;
    case ">":
      return got > want;
    case "<":
      return got < want;
    case "==":
      return got === want;
    case "!=":
      return got !== want;
  }
}

/**
 * 網の `from` から `to` への最短の道 (節の数が最も少ない道)。同じ長さの道が複数ある時は、書いた順の早い線を先に辿った道。
 * 道が無ければ空の並び
 */
export function shortestPath(route: Part<"route">): string[] {
  const next = new Map<string, string[]>();
  const link = (a: string, b: string): void => {
    const list = next.get(a) ?? [];
    if (!list.includes(b)) list.push(b);
    next.set(a, list);
  };
  for (const path of route.paths)
    path.forEach((node, i) => {
      const after = path[i + 1];
      if (after === undefined) return;
      link(node, after);
      link(after, node);
    });
  const parent = new Map<string, string | null>([[route.from, null]]);
  const queue = [route.from];
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i] as string;
    if (node === route.to) break;
    for (const to of next.get(node) ?? []) {
      if (parent.has(to)) continue;
      parent.set(to, node);
      queue.push(to);
    }
  }
  if (!parent.has(route.to)) return [];
  const path: string[] = [];
  for (
    let at: string | null | undefined = route.to;
    at !== null && at !== undefined;
    at = parent.get(at)
  )
    path.unshift(at);
  return path;
}

/** チップの名前から作るチップの名札。既に使われていれば `<名前>-2`、`<名前>-3` ... の空いた最小の番号を付ける */
export function freshId(name: string, used: (id: string) => boolean): string {
  if (!used(name)) return name;
  for (let n = 2; ; n++) if (!used(`${name}-${n}`)) return `${name}-${n}`;
}

/**
 * 入力の帯が送るチップの行き先の待ち行列の名札 (#3441)。`into` が部品の名札 (`isPart`) ならその名札で、
 * そうでなく入力の帯の欄の名前なら、送る値のうちその欄の値
 */
export function intoOf(ask: Part<"ask">, values: readonly string[], isPart: (id: string) => boolean): string {
  if (isPart(ask.into)) return ask.into;
  const at = ask.fields.indexOf(ask.into);
  return at < 0 ? ask.into : (values[at] ?? ask.into);
}

/** 釦が取り出す待ち行列の名札を、書いた順に重ならずに並べる。`from` が 1 つの名札の字なら、その 1 つ (#3453)。時間軸の釦 (#3536) は持たない */
export const fromsOf = (press: Part<"press">): string[] =>
  press.from === undefined ? [] : typeof press.from === "string" ? [press.from] : [...new Set(press.from)];

/** 木の部品 (#3536) の葉。親の子のうち、親でない名札を、親を書いた順と子を書いた順に重ならずに並べる */
export function leavesOf(tree: Part<"hash">): string[] {
  const parents = new Set(tree.nodes.map((n) => n.id));
  const leaves: string[] = [];
  for (const n of tree.nodes) for (const id of n.of) if (!parents.has(id) && !leaves.includes(id)) leaves.push(id);
  return leaves;
}

/** 木の部品 (#3536) の根。どの親の子でもない親のうち最初に書いた親 */
export function rootOf(tree: Part<"hash">): string {
  const children = new Set(tree.nodes.flatMap((n) => n.of));
  return tree.nodes.find((n) => !children.has(n.id))?.id ?? tree.nodes[0]?.id ?? "";
}

/** 木の部品 (#3536) の、葉の中身 `values` から出した葉と親ごとの hash。葉は中身の SHA-256、親は子の hash を書いた順につないだ SHA-256 */
export function treeHashes(tree: Part<"hash">, values: Readonly<Record<string, string>>): Record<string, string> {
  const hashes: Record<string, string> = {};
  for (const leaf of leavesOf(tree)) hashes[leaf] = sha256(values[leaf] ?? "");
  const byId = new Map(tree.nodes.map((n) => [n.id, n]));
  const of = (id: string, seen: Set<string>): string => {
    const known = hashes[id];
    if (known !== undefined) return known;
    const node = byId.get(id);
    if (!node || seen.has(id)) return sha256("");
    seen.add(id);
    const hash = sha256(node.of.map((child) => of(child, seen)).join(""));
    hashes[id] = hash;
    return hash;
  };
  for (const n of tree.nodes) of(n.id, new Set());
  return hashes;
}

/** 量の足し引きで出る小数の誤差 (`0.1 + 0.2`) を、字に出す前に 6 桁で丸める (#3536) */
export const tidyAmount = (v: number): number => Math.round(v * 1e6) / 1e6;

/** 時間軸の部品 (#3536) の量の上限。書かなければ 100 */
export const tickMost = (tick: Part<"tick">): number => tick.most ?? 100;

/** 名前 `name` のチップを、待ち行列 `queue` が受け入れるか。`accept` を書かない待ち行列はどの名前も受け入れる (#3453) */
export const accepts = (queue: TryPart | undefined, name: string): boolean =>
  queue?.type !== "queue" || queue.accept === undefined || queue.accept.includes(name);

/** 入力の帯の欄。入力の帯が無ければ空 */
export const askFields = (parts: readonly TryPart[]): string[] =>
  parts.find((p): p is Part<"ask"> => p.type === "ask")?.fields ?? [];

/**
 * 入力の帯の欄 `fields` の値 `values` のチップが、網 `route` の `from` から最短の道を辿って最初に止まる関門と、その節までの道 (#3476)。
 * 着いた節ごとに、その節の関門を `checks` に書いた順に確かめる。どの関門も通るなら `undefined`
 */
export function stopOf(
  checks: readonly TryCheck[],
  route: Part<"route">,
  fields: readonly string[],
  values: readonly string[],
): { check: TryCheck; path: string[] } | undefined {
  const path = shortestPath(route);
  for (const [i, node] of path.entries()) {
    const check = checks.find((c) => c.node === node && !passes(c, values[fields.indexOf(c.field)] ?? ""));
    if (check) return { check, path: path.slice(0, i + 1) };
  }
  return undefined;
}

/**
 * 状態の部品 (#3536) が今の状態 `at` で、入力の帯の欄 `fields` の値 `values` のチップを受けた時の結末。
 * 今の状態に置いた関門を書いた順に確かめて最初に合わない関門 (`stop`)、関門を通れば 2 つ目の欄の値と同じ名前の、今の状態から出る道 (`move`)、
 * どちらでもなければ移り先が無い (`none`)。再生の部品も読み手が送る前に同じ結末を引いて段の本文を書く
 */
export function shiftOutcome(
  checks: readonly TryCheck[],
  paths: readonly StatePath[],
  fields: readonly string[],
  at: string,
  values: readonly string[],
): { kind: "stop"; check: TryCheck } | { kind: "move"; path: StatePath } | { kind: "none"; event: string } {
  const check = checks.find((c) => c.node === at && !passes(c, values[fields.indexOf(c.field)] ?? ""));
  if (check) return { kind: "stop", check };
  const event = values[1] ?? "";
  const path = paths.find((p) => p.from === at && p.label === event);
  return path ? { kind: "move", path } : { kind: "none", event };
}

interface Entry {
  id: string;
  /** 入った順 */
  seq: number;
}

interface Built {
  number: number;
  prev: string;
  items: string[];
}

/**
 * 記録の列の記録。関門で止まった記録 (#3476) は止まった節とエラーの名前と再試行できるかを持ち、移り先の無い記録 (#3536) はその印も持つ。
 * 時間軸で断った記録 (#3536) は断った目盛りを、木で根の hash が食い違った記録 (#3536) はその印を持つ
 */
interface Logged {
  items: string[];
  stop?: { node: string; error: string; retry: boolean; nomove?: true; tick?: number; edited?: true };
}

/** 試す図の状態を出来事ごとに進める。作った時は宣言したチップだけを持ち、待ち行列と機械の列は空 */
export class TryRun {
  /** 待ち行列に縦に収まるチップの数 */
  readonly most: number;
  /** 入力の帯の欄 */
  readonly fields: string[];
  private readonly parts: Map<string, TryPart>;
  /** 網の節の関門 (#3476)。書いた順 */
  private readonly checks: readonly TryCheck[];
  private readonly chips = new Map<string, string[]>();
  private readonly queues = new Map<string, Entry[]>();
  private readonly chains = new Map<string, Built[]>();
  /** 記録の列ごとの記録 (古い順) */
  private readonly logs = new Map<string, Logged[]>();
  private trips: TryTrip[] = [];
  private seq = 0;
  /** 状態の部品 (#3536) の移れる道 (最初の段より前の線) */
  private readonly paths: readonly StatePath[];
  /** 状態の部品ごとの今の状態 */
  private readonly shifts = new Map<string, string>();
  /** 時間軸の部品 (#3536) ごとの今 */
  private readonly ticks = new Map<string, TryTick>();
  /** 木の部品 (#3536) ごとの葉の中身と最初の根の hash */
  private readonly trees = new Map<string, { values: Record<string, string>; first: string }>();

  constructor(
    spec: { parts: readonly TryPart[]; items: readonly TryItem[]; checks?: readonly TryCheck[]; paths?: readonly StatePath[] },
    most = queueMost(),
  ) {
    this.most = most;
    this.fields = askFields(spec.parts);
    this.parts = new Map(spec.parts.map((p) => [p.id, p]));
    this.checks = spec.checks ?? [];
    this.paths = spec.paths ?? [];
    for (const p of spec.parts) {
      if (p.type === "queue") this.queues.set(p.id, []);
      if (p.type === "chain") this.chains.set(p.id, []);
      if (p.type === "log") this.logs.set(p.id, []);
      if (p.type === "shift") this.shifts.set(p.id, p.from);
      if (p.type === "tick") this.ticks.set(p.id, { at: 0, amount: Math.min(tickMost(p), p.from), sent: [] });
    }
    for (const item of spec.items)
      this.chips.set(item.id, [item.id, ...this.fields.slice(1).map((f) => item.values[f] ?? "")]);
    // 木の葉の中身は、葉と同じ名札のチップの 2 つ目の欄の値から始める
    for (const p of spec.parts) {
      if (p.type !== "hash") continue;
      const values = Object.fromEntries(leavesOf(p).map((leaf) => [leaf, this.chips.get(leaf)?.[1] ?? ""]));
      this.trees.set(p.id, { values, first: treeHashes(p, values)[rootOf(p)] ?? "" });
    }
  }

  /** チップを持つか */
  has(id: string): boolean {
    return this.chips.has(id);
  }

  /** 次の段を始める。網を運ばれたチップは段ごとに数え直す */
  beginStep(): void {
    this.trips = [];
  }

  /** 出来事を 1 つ当てる。試す図の出来事でない出来事は何もしない */
  apply(event: DiagramEvent): TryApplied {
    if (event.type === "line" && "part" in event) return this.line(event.part, event.items);
    if (event.type === "ask") return this.ask(event.values);
    if (event.type === "press") return this.press(event.press);
    if (event.type === "item") return this.edit(event.item, event.values);
    return {};
  }

  /** 待ち行列の中身を `items` の並びにするか、機械の列に `items` を入れた新しいブロックを足す */
  line(part: string, items: readonly string[]): TryApplied {
    const p = this.parts.get(part);
    if (p?.type !== "queue" && p?.type !== "chain") return { fault: { kind: "part", part } };
    const seen = new Set<string>();
    for (const [index, item] of items.entries()) {
      if (!this.chips.has(item)) return { fault: { kind: "noChip", index, item } };
      if (seen.has(item)) return { fault: { kind: "twice", index, item } };
      seen.add(item);
      const at = this.where(item);
      // 待ち行列の並びを書き直す時は、その待ち行列に居たチップを書いてよい
      if (at !== undefined && !(p.type === "queue" && at === part))
        return { fault: { kind: "elsewhere", index, item, part: at } };
    }
    if (p.type === "queue") {
      const most = p.most ?? this.most;
      if (items.length > most) return { fault: { kind: "full", part, most } };
      this.queues.set(
        part,
        items.map((id) => ({ id, seq: this.seq++ })),
      );
      return {};
    }
    if (items.length > LANE_MOST) return { fault: { kind: "blockFull", part, most: LANE_MOST } };
    return { block: this.build(part, [...items]) };
  }

  /**
   * 入力の帯の欄の値でチップを作り、入力の帯の待ち行列へ送る。網を書いた入力の帯は、網の最短の道を運ぶ。
   * `into` が部品の名札でなく欄の名前なら、その欄の値と同じ名札の待ち行列へ送る (#3441)。
   * 道の節の関門に合わないチップは、その節で止めて関門の記録の列へ記録を足し、待ち行列へ入れない (#3476)。
   * 送る先の待ち行列が名前 (最初の欄の値) を受け入れなければ、満杯かを見る前に断る (#3453)
   */
  ask(values: readonly string[]): TryApplied {
    const ask = this.partOf("ask", "ask");
    if (!ask) return { fault: { kind: "part", part: "ask" } };
    if (values.length !== ask.fields.length)
      return { fault: { kind: "count", want: ask.fields.length } };
    const into = intoOf(ask, values, (id) => this.parts.has(id));
    const shift = this.partOf("shift", into);
    if (shift) return this.toShift(shift, values);
    const tick = this.partOf("tick", into);
    if (tick) return this.toTick(tick, values);
    const tree = this.partOf("hash", into);
    if (tree) return this.toTree(tree, values);
    const queue = this.queues.get(into);
    if (!queue) return { fault: { kind: "part", part: into } };
    const name = values[0] ?? "";
    const route = ask.via === undefined ? undefined : this.partOf("route", ask.via);
    const stop = route ? stopOf(this.checks, route, this.fields, values) : undefined;
    if (route && stop) {
      const { node, no, retry, into: to } = stop.check;
      const log = this.logs.get(to);
      if (!log) return { fault: { kind: "part", part: to } };
      const id = freshId(name, (x) => this.chips.has(x));
      this.chips.set(id, [...values]);
      this.trips.push({ route: route.id, item: id, path: stop.path });
      log.push({ items: [id], stop: { node, error: no, retry: retry === true } });
      return { chip: id, record: { log: to, number: log.length }, stop: { route: route.id, node } };
    }
    if (!accepts(this.parts.get(into), name)) return { fault: { kind: "refused", part: into, item: name } };
    const target = this.parts.get(into);
    const most = target?.type === "queue" ? (target.most ?? this.most) : this.most;
    if (queue.length >= most) return { fault: { kind: "full", part: into, most } };
    const id = freshId(name, (x) => this.chips.has(x));
    this.chips.set(id, [...values]);
    queue.push({ id, seq: this.seq++ });
    if (route) this.trips.push({ route: route.id, item: id, path: shortestPath(route) });
    return { chip: id };
  }

  /**
   * 状態の部品へチップを送る (#3536)。今の状態の関門に合わなければ関門の記録の列へ、移る道が無ければ部品の `into` の記録の列へ記録を足し、
   * 道があれば移る。チップはどの待ち行列にも入らない
   */
  private toShift(shift: Part<"shift">, values: readonly string[]): TryApplied {
    const at = this.shifts.get(shift.id) ?? shift.from;
    const outcome = shiftOutcome(this.checks, this.paths, this.fields, at, values);
    const to = outcome.kind === "stop" ? outcome.check.into : shift.into;
    const log = outcome.kind === "move" ? undefined : this.logs.get(to);
    if (outcome.kind !== "move" && !log) return { fault: { kind: "part", part: to } };
    const id = freshId(values[0] ?? "", (x) => this.chips.has(x));
    this.chips.set(id, [...values]);
    if (outcome.kind === "move") {
      this.shifts.set(shift.id, outcome.path.to);
      return { chip: id, moved: { shift: shift.id, from: at, to: outcome.path.to } };
    }
    const stop =
      outcome.kind === "stop"
        ? { node: at, error: outcome.check.no, retry: outcome.check.retry === true }
        : { node: at, error: "", retry: false, nomove: true as const };
    log?.push({ items: [id], stop });
    return { chip: id, record: { log: to, number: log?.length ?? 0 } };
  }

  /**
   * 時間軸の部品へチップを送る (#3536)。2 つ目の欄の値を費用として今の量から引く。費用が量を超えるチップは量を変えず、
   * 今の目盛りとエラーの名前を持つ記録を `into` の記録の列に足す。チップはどの待ち行列にも入らない
   */
  private toTick(tick: Part<"tick">, values: readonly string[]): TryApplied {
    const now = this.ticks.get(tick.id);
    const cost = numberOf(values[1] ?? "");
    if (!now) return { fault: { kind: "part", part: tick.id } };
    if (cost === undefined) return { fault: { kind: "cost", part: tick.id, value: values[1] ?? "" } };
    const ok = cost <= now.amount;
    const log = ok ? undefined : this.logs.get(tick.into);
    if (!ok && !log) return { fault: { kind: "part", part: tick.into } };
    const id = freshId(values[0] ?? "", (x) => this.chips.has(x));
    this.chips.set(id, [...values]);
    now.sent.push({ item: id, at: now.at, ok });
    if (ok) {
      now.amount = tidyAmount(now.amount - cost);
      return { chip: id };
    }
    log?.push({ items: [id], stop: { node: tick.id, error: tick.no, retry: true, tick: now.at } });
    return { chip: id, record: { log: tick.into, number: log?.length ?? 0 } };
  }

  /**
   * 木の部品へチップを送る (#3536)。送ったチップの名前の葉の中身を 2 つ目の欄の値に書き換え、根の hash が最初の根の hash と食い違えば
   * 書き換えた葉を持つ記録を `into` の記録の列に足す。葉のチップの欄の値も同じ値に書き換える
   */
  private toTree(tree: Part<"hash">, values: readonly string[]): TryApplied {
    const now = this.trees.get(tree.id);
    const leaf = values[0] ?? "";
    if (!now) return { fault: { kind: "part", part: tree.id } };
    if (!(leaf in now.values)) return { fault: { kind: "leaf", part: tree.id, item: leaf } };
    now.values[leaf] = values[1] ?? "";
    const row = this.chips.get(leaf);
    if (row) row[1] = values[1] ?? "";
    else this.chips.set(leaf, [...values]);
    const root = treeHashes(tree, now.values)[rootOf(tree)] ?? "";
    if (root === now.first) return { chip: leaf };
    const log = this.logs.get(tree.into);
    if (!log) return { fault: { kind: "part", part: tree.into } };
    log.push({ items: [leaf], stop: { node: leaf, error: "", retry: false, edited: true } });
    return { chip: leaf, record: { log: tree.into, number: log.length } };
  }

  /** 時間軸の部品の時刻を `take` 目盛りだけ進める (#3536)。進めた目盛りごとに `gain` だけ量を足し、`most` で止める。最後の目盛りより先へは進めない */
  private wait(tick: Part<"tick">, take: number, add: number): TryApplied {
    const now = this.ticks.get(tick.id);
    if (!now) return { fault: { kind: "part", part: tick.id } };
    if (now.at + take > tick.count - 1) return { fault: { kind: "end", part: tick.id, count: tick.count } };
    const from = now.at;
    now.at += take;
    // 時刻を進めて溜まった量に、買い足す釦 (#3536) の量を足し、上限で止める
    now.amount = tidyAmount(Math.min(tickMost(tick), now.amount + tick.gain * take + add));
    return { ticked: { tick: tick.id, from, to: now.at } };
  }

  /**
   * 釦を押す。待ち行列の上から `take` 件 (少なければ全部) を、機械の列の新しいブロックか記録の列の新しい記録へ待ち行列の並びのまま移す。
   * `from` に 2 つ以上の待ち行列を書いた釦は、書いた順にそれぞれの上から `take` 件ずつを 1 つにまとめる。
   * どれかが `take` 件に満たなければ、書いた順で最初に足りない待ち行列を名指して断り、どの待ち行列も変えない (#3453)
   */
  press(name: string): TryApplied {
    const press = this.partOf("press", name);
    if (!press) return { fault: { kind: "part", part: name } };
    const tick = this.partOf("tick", press.into);
    if (tick) return this.wait(tick, press.take ?? 0, press.add ?? 0);
    const froms = fromsOf(press);
    const missing = froms.find((id) => !this.queues.has(id));
    const log = this.logs.get(press.into);
    if (missing !== undefined || (!this.chains.has(press.into) && !log))
      return { fault: { kind: "part", part: missing ?? press.into } };
    const gather = froms.length > 1;
    for (const id of froms) {
      const waiting = this.queues.get(id)?.length ?? 0;
      if (waiting === 0) return { fault: { kind: "empty", part: id } };
      if (gather && waiting < (press.take ?? 1)) return { fault: { kind: "empty", part: id, want: press.take ?? 1 } };
    }
    const taken = froms.flatMap((id) => this.sorted(id).slice(0, press.take ?? 1));
    for (const id of froms)
      this.queues.set(
        id,
        (this.queues.get(id) ?? []).filter((entry) => !taken.includes(entry.id)),
      );
    if (log) {
      log.push({ items: taken });
      return { record: { log: press.into, number: log.length } };
    }
    return { block: this.build(press.into, taken) };
  }

  /** チップの欄の値を書き換える。入力の帯の欄 (最初の欄を除く) でない鍵は読まない */
  edit(item: string, values: Readonly<Record<string, string>>): TryApplied {
    const row = this.chips.get(item);
    if (!row) return { fault: { kind: "noChip", index: 0, item } };
    for (const [key, value] of Object.entries(values)) {
      const at = this.fields.indexOf(key);
      if (at >= 1) row[at] = value;
    }
    return {};
  }

  /** 今の状態。hash は今の欄の値で出し直す */
  state(): TryState {
    const queues: Record<string, string[]> = {};
    for (const id of this.queues.keys()) queues[id] = this.sorted(id);
    const chains: Record<string, TryBlock[]> = {};
    for (const [id, built] of this.chains) {
      const blocks = built.map((b): TryBlock => ({
        number: b.number,
        prev: b.prev,
        hash: this.hashOf(b),
        items: [...b.items],
        shown: false,
      }));
      blocks.forEach((block, i) => {
        block.shown = i >= blocks.length - TRY_LOOK.shown;
        const before = blocks[i - 1];
        if (before) block.link = block.prev === before.hash ? "ok" : "broken";
      });
      chains[id] = blocks;
    }
    const items: Record<string, string[]> = {};
    for (const [id, row] of this.chips) items[id] = [...row];
    const trips = this.trips.map((t) => ({ ...t, path: [...t.path] }));
    const shifts = {
      ...(this.shifts.size > 0 ? { shifts: Object.fromEntries(this.shifts) } : {}),
      ...(this.ticks.size > 0
        ? { ticks: Object.fromEntries([...this.ticks].map(([id, t]) => [id, { at: t.at, amount: t.amount, sent: t.sent.map((x) => ({ ...x })) }])) }
        : {}),
      ...(this.trees.size > 0
        ? {
            trees: Object.fromEntries(
              [...this.trees].map(([id, t]) => {
                const part = this.partOf("hash", id) as Part<"hash">;
                return [id, { values: { ...t.values }, hashes: treeHashes(part, t.values), root: rootOf(part), first: t.first }];
              }),
            ),
          }
        : {}),
    };
    if (this.logs.size === 0) return { queues, chains, items, trips, ...shifts };
    const logs: Record<string, TryRecord[]> = {};
    for (const [id, records] of this.logs) {
      const p = this.partOf("log", id);
      logs[id] = records.map((r, i): TryRecord => ({
        number: i + 1,
        items: [...r.items],
        ...(p?.all ? { mark: this.markOf(p.all, r.items) } : {}),
        ...r.stop,
        shown: i >= records.length - TRY_LOOK.shown,
      }));
    }
    return { queues, chains, logs, items, trips, ...shifts };
  }

  /** 名札 `id` の種類 `type` の部品 */
  private partOf<T extends TryPart["type"]>(type: T, id: string): Part<T> | undefined {
    const p = this.parts.get(id);
    return p?.type === type ? (p as Part<T>) : undefined;
  }

  /** チップが今居る部品の名札。どこにも居なければ `undefined` */
  private where(item: string): string | undefined {
    for (const [id, entries] of this.queues) if (entries.some((e) => e.id === item)) return id;
    for (const [id, built] of this.chains) if (built.some((b) => b.items.includes(item))) return id;
    for (const [id, records] of this.logs) if (records.some((r) => r.items.includes(item))) return id;
    return undefined;
  }

  /** 記録の印。中のチップの `all.field` の欄が全て `all.value` なら `all.yes`、1 つでも違えば `all.no` */
  private markOf(all: TryVerdict, items: readonly string[]): string {
    const at = this.fields.indexOf(all.field);
    return items.every((id) => this.chips.get(id)?.[at] === all.value) ? all.yes : all.no;
  }

  /** 待ち行列の上から見せる順。`order` の欄の値の高い順、同じ値は入った順。`order` が無ければ入った順 */
  private sorted(id: string): string[] {
    const p = this.parts.get(id);
    const at = p?.type === "queue" && p.order !== undefined ? this.fields.indexOf(p.order) : -1;
    const entries = [...(this.queues.get(id) ?? [])];
    const value = (e: Entry): string => this.chips.get(e.id)?.[at] ?? "";
    entries.sort((a, b) => (at >= 1 ? compareValues(value(b), value(a)) : 0) || a.seq - b.seq);
    return entries.map((e) => e.id);
  }

  /** 機械の列に新しいブロックを足す。prev は 1 つ前のブロックの今の hash */
  private build(chain: string, items: string[]): { chain: string; number: number } {
    const built = this.chains.get(chain) ?? [];
    const last = built[built.length - 1];
    const block = { number: built.length + 1, prev: last ? this.hashOf(last) : GENESIS, items };
    built.push(block);
    this.chains.set(chain, built);
    return { chain, number: block.number };
  }

  private hashOf(block: Built): string {
    return sha256(
      JSON.stringify([block.number, block.prev, block.items.map((id) => this.chips.get(id) ?? [])]),
    );
  }
}
