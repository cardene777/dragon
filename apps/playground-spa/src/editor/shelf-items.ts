/**
 * 左の棚の雛形 (#3031)。部品の行。
 *
 * 棚 (`Shelf.tsx`) と編集画面 (`Playground.tsx`) がこの file を後から読む塊 (`shelf-first.ts` の `LATER_SHELF`) で読み、
 * build はこの file を 1 つの後から読む塊にする (#3646)。棚は塊が届くまで部品の行を並べない。
 * 見本の一覧は編集画面を開いた時から出すので、見本を束ねる処理は最初に読む `shelf-first.ts` が持つ。
 *
 * 部品の行は、図に 1 つ足した図を `printNotation` で書き、足す前の図を書いた行との差から作る。
 * 部品はブロックの置き場の `gallery/shelf.ts` が名前と組み立てを持ち、棚はブロックの並びの順に並べる (#3350)。
 * 部品の名前もこの file が出す (`partNames`)。名前を最初に読む頁の字の表から引くと、同じ値の組み立ても最初に読む塊に入るため (#4162)。
 * dragon記法の語 (`group` や `[tag: …]`) は `@cardenelabs/dragon` だけが持ち、ここには写さない。
 * 差の行のうち、最初の `step` の行より前の行は宣言、`step` の行から後の行は段の中の行として扱う。
 * 差は行の並びを保って取る。`group … end` のように同じ行 (`end`) が何度も出る塊も、足した塊のまま取り出せる。
 */
import { type Diagram, type DiagramEvent, type NotationLang, printNotation } from "@cardenelabs/dragon/light";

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
  // 構成図では最後の箱と同じ区画に入れる。シーケンス図の生存線は箱の並びから組むので足さない (#3346)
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
