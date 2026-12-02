/**
 * 左の棚の雛形 (#3031)。部品の行と記法の早見の行。
 *
 * 棚 (`Shelf.tsx`) と編集画面 (`Playground.tsx`) がこの file を後から読む塊 (`shelf-first.ts` の `LATER_SHELF`) で読み、
 * build はこの file を 1 つの後から読む塊にする (#3646)。棚は塊が届くまで部品と記法の行を並べない。
 * 見本の一覧は編集画面を開いた時から出すので、見本を束ねる処理は最初に読む `shelf-first.ts` が持つ。
 *
 * 部品の行と早見の行は、図に 1 つ足した図を `printNotation` で書き、足す前の図を書いた行との差から作る。
 * 部品はブロックの置き場の `gallery/shelf.ts` が名前と組み立てを持ち、棚はブロックの並びの順に並べる (#3350)。
 * 部品の名前もこの file が出す (`partNames`)。名前を最初に読む頁の字の表から引くと、同じ値の組み立ても最初に読む塊に入るため (#4162)。
 * dragon記法の語 (`group` や `[tag: …]`) は `@cardenelabs/dragon` だけが持ち、ここには写さない。
 * 差の行のうち、最初の `step` の行より前の行は宣言、`step` の行から後の行は段の中の行として扱う。
 * 差は行の並びを保って取る。`group … end` のように同じ行 (`end`) が何度も出る塊も、足した塊のまま取り出せる。
 */
import { type Diagram, type DiagramEvent, FORMAT_VERSION, type NotationLang, printNotation } from "@cardenelabs/dragon/light";

// 見本帳の分の型は npm に出す入口から出さず、ブロックの置き場の型の file から読む
import type { ShelfEdge, ShelfKit, ShelfPart } from "../../../../packages/dragon/src/blocks/gallery";
import { BLOCK_ORDER } from "../catalog/blocks.gen";
import { BLOCK_SHELF } from "../catalog/blocks-shelf.gen";

/** 足した行。`declarations` は最初の段の見出しより前、`steps` は見出しから後に足された行 */
export interface Added {
  declarations: string[];
  steps: string[];
}

/** 段の行。字下げを除いた行の頭が `step` */
const STEP = /^step(\s|$)/u;
const BOX = /^box\s/u;
const GROUP = /^group(\s|$)/u;

/** `after` の行のうち、並びを保って `before` の行に当たらない行 (足された行) の番号 */
function insertedLines(before: string[], after: string[]): number[] {
  const width = after.length + 1;
  // common[i * width + j] は before の i 行目から後と after の j 行目から後の、最も長い共通の並びの長さ
  const common = new Int32Array((before.length + 1) * width);
  const at = (i: number, j: number): number => common[i * width + j] ?? 0;
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      common[i * width + j] = before[i] === after[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  const added: number[] = [];
  for (let i = 0, j = 0; j < after.length; ) {
    if (i < before.length && before[i] === after[j]) {
      i++;
      j++;
    } else if (i < before.length && at(i + 1, j) >= at(i, j + 1)) {
      i++;
    } else {
      added.push(j);
      j++;
    }
  }
  return added;
}

/**
 * `after` を書いた行のうち、`before` を書いた行に足された行。空の行は数えない。
 * 短い記法で省ける物を省くと、箱を 1 つ足しただけで宣言の行が全て現れるので、2 つの図とも省かずに書いて比べる (#3438)
 */
export function addedLines(before: Diagram, after: Diagram): Added {
  const from = printNotation(before, { short: false }).split("\n");
  const to = printNotation(after, { short: false }).split("\n");
  const firstStep = to.findIndex((line) => STEP.test(line));
  const added: Added = { declarations: [], steps: [] };
  for (const j of insertedLines(from, to)) {
    const line = to[j] ?? "";
    if (line.trim() === "") continue;
    (firstStep >= 0 && j >= firstStep ? added.steps : added.declarations).push(line);
  }
  return added;
}

/**
 * 書く欄の記法に行を足す。`line` は足した最初の行の番号 (1 から)。
 *
 * 箱の行は宣言の中の最後の `box` の行の後ろに足す。部品は箱を最後の箱と同じ区画に入れるので、
 * 最後の箱が `group … end` の中なら、足した箱もその中に入る。
 * 新しい `group … end` の塊と帯の宣言は、最初の `step` の行の前 (宣言の並びの終わり) に足す。
 * 段の中の行は末尾 (最後の段) に足し、新しい段は前に空の行を 1 つ置く。
 */
export function insertLines(text: string, added: Added): { text: string; line: number } {
  const lines = text.replace(/\s+$/u, "").split("\n");
  let first = -1;
  const declarationsEnd = (): number => {
    const head = lines.findIndex((l, i) => i > 0 && STEP.test(l.trim()));
    let at = head < 0 ? lines.length : head;
    while (at > 1 && lines[at - 1]?.trim() === "") at--;
    return at;
  };
  /** `block` を `at` の行に差し込み、空でない最初の行を足した最初の行として覚える */
  const put = (at: number, block: string[]): void => {
    lines.splice(at, 0, ...block);
    const shown = at + Math.max(block.findIndex((l) => l !== ""), 0);
    if (first < 0 || shown < first) first = shown;
  };
  const opensGroup = added.declarations.some((l) => GROUP.test(l.trim()));
  const boxes = opensGroup ? [] : added.declarations.filter((l) => BOX.test(l.trim()));
  const others = opensGroup ? added.declarations : added.declarations.filter((l) => !BOX.test(l.trim()));
  if (boxes.length > 0) {
    const end = declarationsEnd();
    let last = -1;
    for (let i = 0; i < end; i++) if (BOX.test(lines[i]?.trim() ?? "")) last = i;
    put(last < 0 ? end : last + 1, boxes);
  }
  if (others.length > 0) put(declarationsEnd(), opensGroup ? ["", ...others] : others);
  if (added.steps.length > 0) put(lines.length, STEP.test(added.steps[0] ?? "") ? ["", ...added.steps] : added.steps);
  return { text: lines.join("\n"), line: first + 1 };
}

type Shelves = typeof BLOCK_SHELF;
/** 棚の部品の id。ブロックが置き場の `gallery/shelf.ts` に書いた鍵 */
export type PartId = { [K in keyof Shelves]: Shelves[K] extends { none: string } ? never : keyof Shelves[K] & string }[keyof Shelves];

/** 棚の部品と id。ブロックの並び (`rank`) の順に、ブロックの中は `shelf.ts` に書いた順に並べる (#3350) */
const SHELF: readonly (readonly [PartId, ShelfPart])[] = BLOCK_ORDER.flatMap((name) => {
  const shelf: Readonly<Record<string, ShelfPart>> | { none: string } = BLOCK_SHELF[name];
  return "none" in shelf ? [] : (Object.entries(shelf) as [PartId, ShelfPart][]);
});

/** 棚の部品の id。棚はこの順に部品を並べる */
export const PART_IDS: readonly PartId[] = SHELF.map(([id]) => id);

/**
 * 箱を足す時の仮の名札の頭と名前。記法の語ではなく、書き手が書き換える前提の字で、記法の言葉ごとに持つ。
 * 線の部品が相手の箱を足す時にも使うので、部品ごとではなく棚の道具が持つ。部品ごとの仮の名前は部品の `shelf.ts` が持つ
 */
const BOX_WORDS = {
  ja: { box: "箱", newBox: "新しい箱" },
  en: { box: "box", newBox: "New box" },
} as const satisfies Record<NotationLang, Record<string, string>>;

/** 記法の言葉ごとの、棚の部品を組み立てる道具 */
function kitOf(lang: NotationLang): ShelfKit {
  const words = BOX_WORDS[lang];
  const freshId = (d: Diagram, prefix: string): string => {
    const used = new Set([...(d.blocks.box ?? []).map((b) => b.id), ...(d.blocks.group ?? []).map((r) => r.id)]);
    let n = 1;
    while (used.has(`${prefix}${n}`)) n++;
    return `${prefix}${n}`;
  };
  // 構成図では最後の箱と同じ区画に入れる。時系列図の生存線は箱の並びから組むので足さない (#3346)
  const withBox = (d: Diagram, region?: string): { diagram: Diagram; id: string } => {
    const id = freshId(d, words.box);
    const boxes = d.blocks.box ?? [];
    const inside = region ?? (d.kind === "architecture" ? boxes.at(-1)?.region : undefined);
    const box = { id, name: words.newBox, ...(inside ? { region: inside } : {}) };
    return { id, diagram: { ...d, blocks: { ...d.blocks, box: [...boxes, box] } } };
  };
  const pair = (d: Diagram): { diagram: Diagram; from: string; to: string } => {
    const [a, b] = d.blocks.box ?? [];
    if (a && b) return { diagram: d, from: a.id, to: b.id };
    const added = withBox(d);
    return { diagram: added.diagram, from: a?.id ?? added.id, to: added.id };
  };
  const withEvent = (d: Diagram, event: DiagramEvent): Diagram => {
    const last = d.steps.at(-1);
    if (!last) return d;
    return { ...d, steps: [...d.steps.slice(0, -1), { ...last, events: [...last.events, event] }] };
  };
  const withEdge = (d: Diagram, edge: ShelfEdge): Diagram => {
    const p = pair(d);
    return withEvent(p.diagram, { type: "edge", from: p.from, to: p.to, label: edge.label, carry: edge.carry, ...(edge.labelSide ? { labelSide: edge.labelSide } : {}) });
  };
  return { lang, freshId, withBox, pair, withEvent, withEdge };
}

const KITS: Readonly<Record<NotationLang, ShelfKit>> = { ja: kitOf("ja"), en: kitOf("en") };
const BUILD = new Map(SHELF.map(([id, part]) => [id, part.build]));

/** 棚の部品の見出しに出す名前。鍵は棚の部品の id で、`lang` は頁の言葉 */
export const partNames = (lang: NotationLang): Readonly<Record<PartId, string>> => Object.fromEntries(SHELF.map(([id, part]) => [id, part[lang]])) as Record<PartId, string>;

/** 部品を `base` の図に足した時に足される行。`lang` は部品が足す名前の言葉。棚に無い id は何も足さない */
export const partLines = (id: PartId, base: Diagram, lang: NotationLang): Added => addedLines(base, BUILD.get(id)?.(base, KITS[lang]) ?? base);

/** 棚の部品の見出しに並べる部品と行。棚の並び (`PART_IDS`) の順に、部品を `base` の図に足した時に足される行を宣言、段の中の順に持つ */
export const partEntries = (base: Diagram, lang: NotationLang): { id: PartId; lines: string[] }[] =>
  PART_IDS.map((id) => {
    const added = partLines(id, base, lang);
    return { id, lines: [...added.declarations, ...added.steps] };
  });

export type SyntaxId =
  | "kind"
  | "view"
  | "region"
  | "box"
  | "strip"
  | "step"
  | "code"
  | "source"
  | "edge"
  | "carry"
  | "side"
  | "start-finish"
  | "path"
  | "branch"
  | "commit"
  | "copy"
  | "merge"
  | "ref"
  | "scale"
  | "period"
  | "row"
  | "task"
  | "point"
  | "zoom"
  | "now"
  | "mark"
  | "span"
  | "leaf"
  | "node"
  | "item"
  | "line"
  | "seal"
  | "open"
  | "pick"
  | "stamp"
  | "route"
  | "queue"
  | "chain"
  | "ask"
  | "press"
  | "action"
  | "swap"
  | "strip-value"
  | "chart-item"
  | "chart-set"
  | "comment";

/** 早見の行に置く穴の名前。`<名札>` のように山括弧で囲んで出す */
const HOLE = {
  ja: {
    title: "題",
    id: "名札",
    name: "名前",
    note: "添え書き",
    color: "色",
    icon: "印",
    link: "飛び先",
    field: "欄",
    value: "値",
    tag: "札",
    stepTitle: "段の題",
    stepBody: "段の本文",
    command: "命令",
    source: "出典の名前",
    url: "URL",
    label: "線の名前",
    action: "処理の名前",
    text: "字",
    memo: "メモ",
    branch: "枝",
    hash: "hash",
    message: "一言",
    unit: "目盛りの名前",
    length: "長さ",
    count: "数",
    number: "番号",
    tick: "目盛り",
    first: "最初",
    last: "最後",
    child: "子",
    lane: "列",
    chip: "チップ",
    node: "節",
    route: "網",
    queue: "待ち行列",
    chain: "機械の列",
    part: "部品",
    question: "問い",
  },
  en: {
    title: "title",
    id: "id",
    name: "name",
    note: "note",
    color: "color",
    icon: "icon",
    link: "link",
    field: "field",
    value: "value",
    tag: "tag",
    stepTitle: "step title",
    stepBody: "step body",
    command: "command",
    source: "source name",
    url: "URL",
    label: "label",
    action: "action",
    text: "text",
    memo: "memo",
    branch: "branch",
    hash: "hash",
    message: "message",
    unit: "unit",
    length: "length",
    count: "count",
    number: "number",
    tick: "tick",
    first: "first",
    last: "last",
    child: "child",
    lane: "lane",
    chip: "chip",
    node: "node",
    route: "network",
    queue: "queue",
    chain: "chain",
    part: "part",
    question: "question",
  },
} as const satisfies Record<NotationLang, Record<string, string>>;

/** 記法の行の形。穴の字は型の値 (色の名前など) に当たらないので、書くためだけに図の形として扱う */
export function syntaxLines(lang: NotationLang): { id: SyntaxId; lines: string[] }[] {
  const h = Object.fromEntries(Object.entries(HOLE[lang]).map(([k, v]) => [k, `<${v}>`])) as Record<keyof (typeof HOLE)["ja"], string>;
  const draw = (shape: object): Diagram => shape as Diagram;
  /** 図のブロックの欄 (`blocks`) に欄を足した形 */
  const add = (d: Diagram, blocks: object): Diagram => draw({ ...d, blocks: { ...d.blocks, ...blocks } });
  const empty = (kind: Diagram["kind"]): Diagram => draw({ version: FORMAT_VERSION, kind, title: h.title, blocks: {}, steps: [] });
  const base = empty("sequence");
  const step = { title: h.stepTitle, body: h.stepBody, events: [] as DiagramEvent[] };
  const withStep = draw({ ...base, steps: [step] });
  const inStep = (events: object[], blocks: object = {}): Diagram => draw({ ...add(base, blocks), steps: [{ ...step, events }] });
  const edgeOf = (carry: object, labelSide?: string): object => ({ type: "edge", from: h.id, to: h.id, label: h.label, carry, ...(labelSide ? { labelSide } : {}) });
  const diff = (pairs: [Diagram, Diagram][]): string[] =>
    pairs.flatMap(([before, after]) => {
      const added = addedLines(before, after);
      return [...added.declarations, ...added.steps];
    });
  const strip = { title: h.title, fields: [h.field] };
  const head = (d: Diagram): string => printNotation(d).split("\n")[0] ?? "";
  // 始まりと終わりの印と通らない道は状態遷移図だけが書ける
  const stateStep = draw({ ...empty("state"), steps: [step] });
  const stateEdge = (from: string, to: string): object => ({ type: "edge", from, to, label: h.label, carry: { kind: "envelope" } });
  // 枝と commit と当て直しと merge commit と札の動きは枝分かれの図だけが書ける (#3164)
  const gitBase = draw({ ...add(empty("git"), { branch: [{ id: h.branch }] }), steps: [step] });
  const inGit = (events: object[]): Diagram => draw({ ...gitBase, steps: [{ ...step, events }] });
  const commitOf = (extra: object): object => ({ type: "commit", id: h.id, branch: h.branch, ...extra });
  // 目盛りと区切りと印の列と作業の棒と節目と拡大の帯と、針と印の色と範囲は時間軸の図だけが書ける (#3165、#3562)
  const scale = { unit: h.unit, length: h.length, count: h.count };
  const timeOf = (extra: object = {}): Diagram => draw({ ...add(empty("time"), { scale, row: [], ...extra }), steps: [step] });
  const timeBase = timeOf();
  const inTime = (events: object[], base: Diagram = timeBase): Diagram => draw({ ...base, steps: [{ ...step, events }] });
  const zoomBase = add(timeOf({ zoom: { from: h.first, to: h.last } }), { box: [{ id: h.id, name: h.id }] });
  // 葉と親は木の図だけが書ける (#3233)
  const treeBase = draw({ ...empty("tree"), steps: [step] });
  const inTree = (events: object[]): Diagram => draw({ ...treeBase, steps: [{ ...step, events }] });
  // チップと列の並びと封と選ぶと札は列の図だけが書ける (#3239)。層の見た目は頭の行の [shape: layers] で、階段の見た目は [shape: stairs] で選ぶ (#3625、#3640)
  const lineupBase = draw({ ...add(empty("lineup"), { item: [] }), steps: [step] });
  const inLineup = (events: object[]): Diagram => draw({ ...lineupBase, steps: [{ ...step, events }] });
  // 網と待ち行列と機械の列と入力の帯と釦は試す図だけが書ける (#3337)。入力の帯と釦は段の中にも書け、書き手の例として送って押す。
  // 入力の帯の最初の欄はチップの名前になるので、チップの欄の値はその後ろの欄に書く
  const tryBase = draw({ ...add(empty("try"), { part: [] }), steps: [step] });
  const tryWith = (part: object): Diagram => add(tryBase, { part: [part] });
  const inTry = (base: Diagram, events: object[]): Diagram => draw({ ...base, steps: [{ ...step, events }] });
  const askBase = tryWith({ type: "ask", id: "ask", fields: [h.name, h.field], into: h.queue, via: h.route });
  const pressBase = tryWith({ type: "press", id: h.id, from: h.queue, into: h.chain, take: h.count, at: h.part });
  // 項目と項目の値は量の図だけが書ける (#3560)。見た目は頭の行の [shape: ] で選び、点で数える見た目 (#3635) は集合の重なりの図も選べる
  const chartOf = (shape: string, items: object[] = []): Diagram => draw({ ...empty("chart"), chart: { shape, items } });
  const chartBase = draw({ ...chartOf("donut"), steps: [step] });
  const chartItemBase = draw({ ...chartOf("donut", [{ id: h.id, name: h.name }]), steps: [step] });
  // 判断は手順の図だけが書ける (#3561)
  const flowBase = draw({ ...empty("flow"), steps: [step] });
  return [
    {
      id: "kind",
      lines: [head(base), head(empty("architecture")), head(empty("state")), head(empty("git")), head(empty("time")), head(empty("tree")), head(empty("lineup")), head(draw({ ...empty("lineup"), lineup: { shape: "stations" } })), head(draw({ ...empty("lineup"), lineup: { shape: "layers" } })), head(draw({ ...empty("lineup"), lineup: { shape: "stairs" } })), head(empty("try")), head(draw({ ...empty("try"), try: { shape: "scenes" } })), head(empty("pipe")), head(chartOf("donut")), head(chartOf("bar")), head(chartOf("funnel")), head(chartOf("dots")), head(chartOf("line")), head(empty("flow")), ...diff([[flowBase, add(flowBase, { choice: [{ id: h.id, name: h.question }] })]]), head(empty("cycle")), head(draw({ ...empty("cycle"), cycle: { shape: "clock" } })), head(draw({ ...empty("cycle"), cycle: { shape: "band" } })), head(empty("mind")), head(empty("er")), head(empty("matrix")), head(draw({ ...empty("matrix"), matrix: { shape: "scatter", axes: [], items: [] } })), head(empty("venn")), head(draw({ ...empty("venn"), venn: { shape: "dots" } })), head(empty("sankey")), head(draw({ ...empty("sankey"), sankey: { shape: "rows" } })), head(draw({ ...empty("sankey"), sankey: { shape: "treemap" } })), head(empty("cards"))],
    },
    { id: "view", lines: diff([[base, draw({ ...base, view: "fixed" })], [base, draw({ ...base, view: "follow" })]]) },
    {
      id: "region",
      lines: diff([
        [base, add(base, { group: [{ id: h.id, name: h.name, note: h.note, color: h.color, icon: h.icon }], box: [{ id: h.id, name: h.name, region: h.id }] })],
      ]),
    },
    // 区画に置く書き方は region の早見の group … end が見せる
    { id: "box", lines: diff([[base, add(base, { box: [{ id: h.id, name: h.name, sub: h.note, color: h.color, icon: h.icon, link: h.link }] })]]) },
    { id: "strip", lines: diff([[base, add(base, { strip: { title: h.title, fields: [h.field, h.field] } })]]) },
    { id: "step", lines: diff([[base, withStep]]) },
    { id: "code", lines: diff([[withStep, draw({ ...base, steps: [{ ...step, code: h.command }] })]]) },
    { id: "source", lines: diff([[withStep, draw({ ...base, steps: [{ ...step, sources: [{ name: h.source, url: h.url }] }] })]]) },
    { id: "edge", lines: diff([[withStep, inStep([edgeOf({ kind: "envelope" })])]]) },
    { id: "carry", lines: diff([{ kind: "tag", text: h.value }, { kind: "coin" }, { kind: "none" }].map((carry) => [withStep, inStep([edgeOf(carry)])])) },
    { id: "side", lines: diff(["above", "below", "left", "right"].map((side) => [withStep, inStep([edgeOf({ kind: "envelope" }, side)])])) },
    { id: "start-finish", lines: diff([[stateStep, draw({ ...stateStep, steps: [{ ...step, events: [stateEdge("start", h.id), stateEdge(h.id, "finish")] }] })]]) },
    { id: "path", lines: diff([[stateStep, add(stateStep, { path: [{ from: h.id, to: h.id, label: h.label }] })]]) },
    {
      id: "branch",
      lines: diff([
        [draw({ ...empty("git"), steps: [step] }), add(gitBase, { branch: [{ id: h.branch, note: h.note }] })],
        [gitBase, inGit([{ type: "branch", branch: h.branch, from: h.id }])],
      ]),
    },
    { id: "commit", lines: diff([[gitBase, inGit([commitOf({ hash: h.hash, note: h.message })])]]) },
    { id: "copy", lines: diff([[gitBase, inGit([commitOf({ copy: h.id })])]]) },
    { id: "merge", lines: diff([[gitBase, inGit([commitOf({ merge: h.branch })])]]) },
    { id: "ref", lines: diff([[gitBase, inGit([{ type: "edge", from: h.branch, to: h.id, label: h.label, carry: { kind: "tag", text: h.branch } }])]]) },
    { id: "scale", lines: diff([[draw({ ...empty("time"), steps: [step] }), timeOf({ scale: { ...scale, from: h.number } })]]) },
    { id: "period", lines: diff([[timeBase, timeOf({ period: { name: h.name, length: h.count, from: h.number } })]]) },
    { id: "row", lines: diff([[timeBase, timeOf({ row: [{ id: h.id, name: h.name, color: h.color, empty: [h.tick] }] })]]) },
    { id: "task", lines: diff([[timeBase, timeOf({ task: [{ id: h.id, name: h.name, from: h.first, to: h.last, color: h.color }] })]]) },
    { id: "point", lines: diff([[timeBase, timeOf({ point: [{ id: h.id, at: h.tick }] })]]) },
    {
      id: "zoom",
      lines: diff([
        [timeBase, timeOf({ zoom: { from: h.first, to: h.last } })],
        [zoomBase, inTime([{ type: "edge", from: h.id, to: h.id, carry: { kind: "envelope" }, at: h.tick, into: h.tick }], zoomBase)],
      ]),
    },
    { id: "now", lines: diff([[timeBase, inTime([{ type: "now", to: h.tick }])]]) },
    { id: "mark", lines: diff([[timeBase, inTime([{ type: "mark", row: h.id, from: h.first, to: h.last, color: h.color }])]]) },
    {
      id: "span",
      lines: diff([
        [timeBase, inTime([{ type: "span", from: h.first, to: h.last, text: h.text }])],
        [timeBase, inTime([{ type: "span", from: h.first, to: h.last, text: h.text, shape: "box", color: h.color }])],
      ]),
    },
    { id: "leaf", lines: diff([[treeBase, inTree([{ type: "leaf", id: h.id, hash: h.hash }])]]) },
    { id: "node", lines: diff([[treeBase, inTree([{ type: "node", id: h.id, children: [h.child, h.child], hash: h.hash }])]]) },
    {
      id: "item",
      lines: diff([
        [lineupBase, add(lineupBase, { item: [{ id: h.id, color: h.color, label: h.text }] })],
        [askBase, add(askBase, { item: [{ id: h.id, values: { [h.field]: h.value } }] })],
      ]),
    },
    { id: "line", lines: diff([[lineupBase, inLineup([{ type: "line", box: h.lane, items: [h.chip, h.chip] }])]]) },
    { id: "seal", lines: diff([[lineupBase, inLineup([{ type: "seal", box: h.lane }])]]) },
    { id: "open", lines: diff([[lineupBase, inLineup([{ type: "open", box: h.lane }])]]) },
    { id: "pick", lines: diff([[lineupBase, inLineup([{ type: "pick", box: h.lane }])]]) },
    { id: "stamp", lines: diff([[lineupBase, inLineup([{ type: "stamp", box: h.lane, text: h.text }])]]) },
    { id: "route", lines: diff([[tryBase, tryWith({ type: "route", id: h.id, paths: [[h.node, h.node, h.node], [h.node, h.node]], from: h.node, to: h.node })]]) },
    { id: "queue", lines: diff([[tryBase, tryWith({ type: "queue", id: h.id, order: h.field })]]) },
    { id: "chain", lines: diff([[tryBase, tryWith({ type: "chain", id: h.id, edit: h.field })]]) },
    { id: "ask", lines: diff([[tryBase, askBase], [askBase, inTry(askBase, [{ type: "ask", values: [h.value, h.value] }])]]) },
    { id: "press", lines: diff([[tryBase, pressBase], [pressBase, inTry(pressBase, [{ type: "press", press: h.id }])]]) },
    { id: "action", lines: diff([[withStep, inStep([{ type: "action", box: h.id, label: h.action }])]]) },
    { id: "swap", lines: diff([[withStep, inStep([{ type: "swap", box: h.id, text: h.text }])]]) },
    { id: "strip-value", lines: diff([[add(withStep, { strip }), inStep([{ type: "strip", field: h.field, value: h.value, tag: h.tag }], { strip })]]) },
    { id: "chart-item", lines: diff([[chartBase, draw({ ...chartOf("donut", [{ id: h.id, name: h.name, color: h.color }]), steps: [step] })]]) },
    { id: "chart-set", lines: diff([[chartItemBase, draw({ ...chartItemBase, steps: [{ ...step, events: [{ type: "set", item: h.id, value: h.value }] }] })]]) },
    { id: "comment", lines: [`// ${h.memo}`] },
  ];
}
