// @vitest-environment jsdom
/**
 * 割り当て図 (`stock`、#4178)。
 *
 * 中身を書き換えない物の集まりと、物を使い切って新しい物を作る出来事を描く。原本の JSON の `kind` は `stock`。
 * 既定の見え方は、左の縁に口のある入れ物と、口に立つ門と、門の下の受け皿 (step 2 の案A)。頭の行の `[look: zones]` で、未使用と使用済みの 2 つの区画と、境に架かる橋の見え方 (案B) を選べる。
 * 頭の行の `[shape: chain]` は、出来事を点に、物を作った出来事から使った出来事へ入る線にする。
 * 記法の細部と、描いた結果が持つ物 (並べた所の欄と SVG の印) は `docs/design/specs/stock-pairs.md` が持つ。
 *
 * 並べた所 (`layout`) は描く部品が返す値で、段ごとの見え方は描いた SVG の印と段ごとの組 (`data-dg-only`) で確かめる。
 * 対比図 (`pairs`) と共に受ける所 (原本の形、見本、手引き、1 file の再生の script、軽い入口) もこの file が確かめる。
 * 種類の登録の file と見本と手引きがまだ無い間も、この file を読み込んだ所で落とさず、無い物を名指して落とす。
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { runInThisContext } from "node:vm";
import { afterEach, expect, it, vi } from "vitest";
import { atLoad } from "./at-load";
import { api, exampleJson, type Json, type LineError, pointers } from "./diagram-support";
import { type Motion, motionFrom } from "./motion-support";
import { draw, gap, type Rect, type Rendered } from "./render-support";
import {
  allAt,
  animated,
  centerOf,
  codeLines,
  columnOf,
  dashed,
  FIG0,
  FIG1,
  FIG2,
  FIG3,
  FIG4,
  flat,
  headWord,
  inside,
  KANA,
  type Lang,
  LANGS,
  lineOf,
  near,
  oneAt,
  overlapX,
  PAIRS,
  type Point,
  rectKey,
  shade,
  STOCK_TEXTS,
  textAt,
  withinWidth,
  ZONES,
  MIDDLE,
} from "./stock-pairs-support";
// 既定の入口と軽い入口と 1 file の再生の script を組み立てた `dist` から読み、どれも全ての種類を読めるので、全ての種類を読む助けの file に型だけでつなぐ (#3763)。
// 関係する検査を選ぶ命令は、どの種類の描く所を変えてもこの検査を選ぶ。型だけなので、検査の中で src を読み込まない
import type {} from "./all-kinds";

/** 2 つの種類の登録の file。まだ無い間もこの file を読み込めるよう、名前を字で持って読む */
const STOCK_USE = "../src/kind-use/stock";
const PAIRS_USE = "../src/kind-use/pairs";
await import(/* @vite-ignore */ STOCK_USE).catch(() => undefined);
await import(/* @vite-ignore */ PAIRS_USE).catch(() => undefined);

/* `dragon check --layout` と同じ処理を、検査の外 (この file を読む段) で先に読む (#3410) */
const { checkText, problemLine } = await import("../src/check");

const ROOT = process.cwd();
const EXAMPLES = join(ROOT, "packages/dragon/examples");
const SCHEMA = join(ROOT, "packages/dragon/src/schemas/diagram.schema.json");
const SKILL = join(ROOT, "plugins/dragon/skills/dragon");
const PLAYER_SCRIPT = join(ROOT, "packages/dragon/dist/player.global.js");

/** 種類の名前を字で持つ入口。型の検査が `dist` を読まないよう、名前を字で渡して読む */
const WHOLE = "@cardenelabs/dragon";
const LIGHT = "@cardenelabs/dragon/light";

/** 描いた結果の並べた所 (`layout`) が持つ欄。`docs/design/specs/stock-pairs.md` の約束 */
interface StockEvent extends Rect {
  id: string;
  /** `gate` (口に立つ門)、`frame` (入れ物の無い図の枠)、`bridge` (区画の境に架かる橋)、`dot` (連なりの点) */
  form: string;
  /** `[from: earlier]` の出来事の左の薄い切れ端 */
  stub?: Rect;
}
interface StockSeat extends Rect {
  id: string;
  step: number;
  /** `container`、`tray`、`unused`、`used`、`frame`、`loose` */
  place: string;
  /** その段で動き始める所。`use` した物は前の段の居場所、`make` した物は作った出来事の上 */
  from?: Rect;
}
interface StockLine {
  item: string;
  step: number;
  from: string;
  to?: string;
  points: Point[];
}
interface StockTag extends Rect {
  /** `sum`、`diff`、`refusal` */
  kind: string;
  step: number;
  event?: string;
}
interface StockLayout {
  kind?: string;
  look?: string;
  width: number;
  height: number;
  container?: Rect & { mouth?: Rect };
  tray?: Rect;
  zones?: { unused: Rect; used: Rect };
  table?: Rect & { rows: (Rect & { id: string })[] };
  queue?: Rect;
  events?: StockEvent[];
  rules?: (Rect & { id: string; no: number })[];
  items?: StockSeat[];
  lines?: StockLine[];
  tags?: StockTag[];
}
interface StockRendered extends Omit<Rendered, "layout"> {
  layout: StockLayout;
}

/** 記法を読んだ原本。読めなければ誤りを名指して落とす */
function parsed(text: string, lang: Lang = "ja", what = "物の集まりの図"): Json {
  const read = api("parseNotation")(text, { lang });
  expect(read.ok, `${what}の記法が読めない: ${read.ok ? "" : JSON.stringify(read.errors)}`).toBe(
    true,
  );
  return read.ok ? read.diagram : {};
}

/** 描いた図と、時刻を指して読む道具と、SVG の文書 */
interface Drawn {
  layout: StockLayout;
  motion: Motion;
  doc: Document;
  svg: string;
}

/** 記法を読んで描く。描けなければ断りの文を名指して落とす */
function drawn(text: string, options: { lang?: Lang; width?: number } = {}): Drawn {
  const lang = options.lang ?? "ja";
  const diagram = parsed(text, lang);
  let rendered: Rendered | undefined;
  let refusal = "";
  try {
    rendered = draw("renderDiagram")(diagram, {
      lang,
      design: "classic",
      ...(options.width === undefined ? {} : { width: options.width }),
    });
  } catch (error) {
    refusal = String(error);
  }
  expect(refusal, "物の集まりの図を描けない").toBe("");
  const layout = (rendered as unknown as StockRendered | undefined)?.layout;
  expect(layout?.kind, "描いた図が物の集まりの図 (layout.kind が stock) でない").toBe("stock");
  const motion = motionFrom(rendered as Rendered);
  expect(
    motion.doc.documentElement.getAttribute("data-diagram"),
    '描いた SVG の根に data-diagram="stock" が無い',
  ).toBe("stock");
  return {
    layout: layout as StockLayout,
    motion,
    doc: motion.doc,
    svg: (rendered as Rendered).svg,
  };
}

/** 段 `step` の物の居場所。無ければ名指して落とす */
function seatOf(layout: StockLayout, step: number, id: string): StockSeat {
  const seat = (layout.items ?? []).find((s) => s.step === step && s.id === id);
  expect(seat, `段${step + 1}に${id}の物の居場所 (layout.items) が無い`).toBeDefined();
  return seat as StockSeat;
}

/** 段 `step` の居場所ごとの物の名札。名札は並べ替える */
function placesAt(layout: StockLayout, step: number): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const seat of (layout.items ?? []).filter((s) => s.step === step))
    (out[seat.place] ??= []).push(seat.id);
  for (const ids of Object.values(out)) ids.sort();
  return out;
}

/** 出来事の置き場。無ければ名指して落とす */
function eventOf(layout: StockLayout, id: string): StockEvent {
  const event = (layout.events ?? []).find((e) => e.id === id);
  expect(event, `出来事${id}の置き場 (layout.events) が無い`).toBeDefined();
  return event as StockEvent;
}

/** 段 `step` に見える物のカード */
const itemAt = (d: Drawn, step: number, id: string): Element | undefined =>
  oneAt(d.doc, `[data-stock-item="${id}"]`, step, `${id}の物のカード`);

/** 誤りを返して読まないことを確かめ、最初の誤りを返す。日本語と英語の両方で確かめる */
function refused(text: string, what: string): Record<Lang, LineError | undefined> {
  const out = { ja: undefined, en: undefined } as Record<Lang, LineError | undefined>;
  for (const lang of LANGS) {
    const read = api("parseNotation")(text, { lang });
    expect(read.ok, `${what}を書いた記法が読めてしまう (${lang})`).toBe(false);
    const got = read.ok ? undefined : read.errors[0];
    const message = got?.message ?? "";
    expect(message, `${what}の誤りの文 (${lang})`).not.toBe("");
    expect(KANA.test(message), `${what}の誤りの文の言葉 (${lang}): ${message}`).toBe(lang === "ja");
    out[lang] = got;
  }
  return out;
}

/** 物の集まりの図に要る行の頭の語。読んで書き戻す記法が全て使う */
const STOCK_WORDS = [
  "pool",
  "item",
  "event",
  "input",
  "rule",
  "queue",
  "table",
  "row",
  "point",
  "unlock",
  "use",
  "make",
  "check",
  "fail",
  "refuse",
  "line",
  "pick",
  "diff",
  "set",
  "note",
];

const players: { destroy(): void }[] = [];
const originalAnimate = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "animate");
afterEach(() => {
  for (const player of players.splice(0)) player.destroy();
  document.body.replaceChildren();
  if (originalAnimate) Object.defineProperty(HTMLElement.prototype, "animate", originalAnimate);
  else Reflect.deleteProperty(HTMLElement.prototype, "animate");
  vi.unstubAllGlobals();
});

it("schema-accepts-stock-and-pairs", () => {
  const validate = api("validateDiagram");
  const readDiagram = api("readDiagram");
  // 束ねた原本の形は、種類に stock と pairs を持つ
  const schema = JSON.parse(readFileSync(SCHEMA, "utf8")) as {
    properties: { kind: { enum: string[] } };
  };
  expect(schema.properties.kind.enum, "原本の形の種類").toEqual(
    expect.arrayContaining(["stock", "pairs"]),
  );
  const cases: [string, string, string][] = [
    ...STOCK_TEXTS.map(([where, text]): [string, string, string] => [where, text, "stock"]),
    ["図5", PAIRS, "pairs"],
    ["図5の真ん中の列の見え方", MIDDLE, "pairs"],
  ];
  for (const [where, text, kind] of cases) {
    const diagram = parsed(text, "ja", where);
    expect((diagram as { kind?: string }).kind, `${where}の原本の種類`).toBe(kind);
    for (const lang of LANGS) {
      const checked = validate(diagram, { lang });
      expect(
        checked.ok,
        `${where}の原本が形の検査で落ちる (${lang}): ${JSON.stringify(checked.ok ? [] : checked.errors)}`,
      ).toBe(true);
    }
    // JSON の字にして読み直した原本も受け付ける
    const read = readDiagram(JSON.parse(JSON.stringify(diagram)));
    expect(
      read.ok,
      `${where}を JSON の字にして読み直せない: ${JSON.stringify(read.ok ? [] : read.errors)}`,
    ).toBe(true);
  }
  // 段の中で宣言していない物を指す原本は、段の欄を指して断る
  const source = parsed(FIG2) as { [key: string]: Json };
  const unknown: { [key: string]: Json } = {
    ...source,
    steps: swapped(source.steps ?? [], "a1f3_0", "zz"),
  };
  expect(JSON.stringify(unknown.steps), "段の中の a1f3_0 を zz に替えられない").toContain('"zz"');
  const unknownChecked = validate(unknown);
  expect(unknownChecked.ok, "段の中で宣言していない物を指す原本を受け付けた").toBe(false);
  expect(
    pointers(unknownChecked).some((pointer) => pointer.startsWith("/steps/")),
    `宣言していない物の誤りの場所: ${JSON.stringify(pointers(unknownChecked))}`,
  ).toBe(true);
  // 列を 3 つ持つ対比図の原本は断る
  const three = structuredClone<Json>(parsed(PAIRS, "ja", "図5"));
  const sides = findArray(
    three,
    (list) =>
      list.length === 2 &&
      list.every((x) => typeof x === "object" && x !== null && "id" in x) &&
      list.map((x) => (x as { id: unknown }).id).join(",") === "utxo,daml",
  );
  expect(sides, "部品の対応の図の原本に、列 (utxo と daml) の配列が無い").toBeDefined();
  sides?.push({ ...(sides[0] as Record<string, Json>), id: "third" });
  expect(validate(three).ok, "列を 3 つ持つ部品の対応の図の原本を受け付けた").toBe(false);
});

/** `value` の中の字 `from` を全て `to` に替えた写し */
function swapped(value: Json, from: string, to: string): Json {
  if (value === from) return to;
  if (Array.isArray(value)) return value.map((item) => swapped(item, from, to));
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, swapped(item, from, to)]),
  );
}

/** 原本の中で `match` に合う最初の配列 */
function findArray(value: Json, match: (list: Json[]) => boolean): Json[] | undefined {
  if (Array.isArray(value)) {
    if (match(value)) return value;
    for (const item of value) {
      const found = findArray(item, match);
      if (found) return found;
    }
    return undefined;
  }
  if (value === null || typeof value !== "object") return undefined;
  for (const item of Object.values(value)) {
    const found = findArray(item, match);
    if (found) return found;
  }
  return undefined;
}

it("stock-roundtrip-keeps-notation-and-json", () => {
  const print = api("printNotation");
  const readDiagram = api("readDiagram");
  // 走査の空振りを避ける。書き戻す記法は、割り当て図の全ての行の語を使う
  const used = new Set(
    STOCK_TEXTS.flatMap(([, text]) =>
      codeLines(text).map((line) => line.trim().split(" ")[0] ?? ""),
    ),
  );
  expect(
    STOCK_WORDS.filter((word) => !used.has(word)),
    "書き戻す記法が使わない行の語",
  ).toEqual([]);
  for (const [where, text] of STOCK_TEXTS) {
    const diagram = parsed(text, "ja", where);
    // 書き戻した形の記法は、読んで書き戻すと同じ行に戻り、読み直すと同じ原本になる
    const printed = print(diagram);
    expect(codeLines(printed), `${where}を読んで書き戻した記法が元と違う`).toEqual(codeLines(text));
    expect(
      parsed(printed, "ja", `${where}を書き戻した記法`),
      `${where}を書き戻した記法から読んだ原本が元と違う`,
    ).toEqual(diagram);
    // JSON の字にした原本から書き戻しても同じ記法に戻る
    const read = readDiagram(JSON.parse(JSON.stringify(diagram)));
    expect(
      read.ok,
      `${where}の JSON を読めない: ${JSON.stringify(read.ok ? [] : read.errors)}`,
    ).toBe(true);
    if (read.ok)
      expect(
        codeLines(print(read.diagram)),
        `${where}の JSON から書き戻した記法が元と違う`,
      ).toEqual(codeLines(text));
  }
});

it("stock-refuses-second-use-and-unknown-item", () => {
  // 正しい形は読む
  for (const [where, text] of STOCK_TEXTS) parsed(text, "en", where);
  const laterUse = `${FIG2}\nstep もう一度使う\n  say 同じ出力をもう一度使う。\n  use b7c2: a1f3_0\n`;
  const sameLine = FIG2.replace("  use b7c2: a1f3_0, c9d2_1", "  use b7c2: a1f3_0, a1f3_0");
  const otherEvent = FIG4.replace(
    /step T2を照合する[\s\S]*$/u,
    "step T2が使う\n  say T2も同じ出力を使おうとする。\n  use t2: a1f3_0\n",
  );
  const unknownUse = FIG2.replace("  use b7c2: a1f3_0, c9d2_1", "  use b7c2: zz, c9d2_1");
  /** 名前、記法、誤りの行の字、名指す名札、行の中で何番目の名札か、先に使った行の字 */
  const cases: [string, string, string, string, number, string | undefined][] = [
    [
      "後の段で同じ物をもう一度使う行",
      laterUse,
      "use b7c2: a1f3_0",
      "a1f3_0",
      0,
      "use b7c2: a1f3_0, c9d2_1",
    ],
    [
      "1 行の中で同じ物を 2 度使う行",
      sameLine,
      "use b7c2: a1f3_0, a1f3_0",
      "a1f3_0",
      1,
      "use b7c2: a1f3_0, a1f3_0",
    ],
    [
      "別の出来事が使った物を使う行",
      otherEvent,
      "use t2: a1f3_0",
      "a1f3_0",
      0,
      "use t1: a1f3_0, c9d2_1",
    ],
    ["宣言していない物を使う行", unknownUse, "use b7c2: zz, c9d2_1", "zz", 0, undefined],
    [
      "宣言していない物を指す入力",
      FIG1.replace("-> c9d2_1 [proof", "-> zz [proof"),
      "input in1 of b7c2 -> zz [proof: Aliceの署名と公開鍵]",
      "zz",
      0,
      undefined,
    ],
    [
      "宣言していない物を指す行",
      FIG4.replace("  point t2: a1f3_0", "  point t2: zz"),
      "point t2: zz",
      "zz",
      0,
      undefined,
    ],
    [
      "宣言していない物に印を付ける行",
      FIG2.replace("  pick b7c2_1 [sum:", "  pick zz [sum:"),
      "pick zz [sum: Aliceの鍵で使える出力の合計]",
      "zz",
      0,
      undefined,
    ],
  ];
  const messages: Record<string, Record<Lang, string>> = {};
  for (const [name, text, bad, id, nth, first] of cases) {
    const line = lineOf(text, bad);
    expect(line, `${name}を記法に書けていない`).toBeGreaterThan(0);
    const want = { line, column: columnOf(text, line, id, nth) };
    const got = refused(text, name);
    for (const lang of LANGS) {
      const error = got[lang];
      // 行と列を名指し、名札を挙げる
      expect(
        error && { line: error.line, column: error.column },
        `${name}の誤りの行と列 (${lang}): ${error?.message}`,
      ).toEqual(want);
      expect(error?.message ?? "", `${name}の誤りの文 (${lang}) が名札 ${id} を挙げない`).toContain(
        id,
      );
      // 2 度目の use は、先に使った行の番号を理由に挙げる
      if (first !== undefined)
        expect(
          error?.message ?? "",
          `${name}の誤りの文 (${lang}) が先に使った ${lineOf(text, first)} 行目を挙げない`,
        ).toContain(String(lineOf(text, first)));
      // dragon check も同じ行を誤りとして断る
      const problems = checkText("stock.dragon", text, "notation", lang);
      expect(
        problems.filter((p) => p.severity === "error").map((p) => p.line),
        `${name}を dragon check が誤りとして断る行 (${lang})`,
      ).toContain(line);
      (messages[name] ??= { ja: "", en: "" })[lang] = (error?.message ?? "").replaceAll(id, "@");
    }
  }
  // 2 度目の use と宣言していない物の use は、同じ名札でも違う理由の文で断る
  for (const lang of LANGS) {
    expect(
      messages["後の段で同じ物をもう一度使う行"]?.[lang],
      `2 度目の use と宣言していない物の use の理由の文が同じ (${lang})`,
    ).not.toBe(messages["宣言していない物を使う行"]?.[lang]);
  }
});

it("stock-default-draws-container-gate-and-tray", () => {
  const d = drawn(FIG2);
  const { layout } = d;
  expect(layout.look, "既定の見え方の名前 (layout.look)").toBe("gate");
  expect(layout.zones, "既定の見え方が区画 (layout.zones) を持つ").toBeUndefined();
  const container = layout.container;
  const mouth = container?.mouth;
  expect(
    container && mouth,
    "入れ物 (layout.container) か口 (layout.container.mouth) が無い",
  ).toBeTruthy();
  if (!container || !mouth) return;
  // 口は入れ物の左の縁に開く
  expect(
    mouth.h > 0 && mouth.x <= container.x + 1 && mouth.x + mouth.w >= container.x - 1,
    `口が入れ物の左の縁に無い: ${rectKey(mouth)} / ${rectKey(container)}`,
  ).toBe(true);
  expect(
    mouth.y >= container.y - 0.5 && mouth.y + mouth.h <= container.y + container.h + 0.5,
    "口が入れ物の縦の幅の外に在る",
  ).toBe(true);
  // 出来事は口の前に立つ門
  const gate = eventOf(layout, "b7c2");
  expect(gate.form, "入れ物の在る図の出来事の形").toBe("gate");
  const [gx] = centerOf(gate);
  expect(
    gate.x < container.x && gx <= container.x + 1,
    `門が口の前 (入れ物の左の縁の外) に無い: ${rectKey(gate)} / ${rectKey(container)}`,
  ).toBe(true);
  expect(gate.y < mouth.y + mouth.h && gate.y + gate.h > mouth.y, "門が口の高さに無い").toBe(true);
  // 受け皿は入れ物の外の、門の下
  const tray = layout.tray;
  expect(tray, "受け皿 (layout.tray) が無い").toBeDefined();
  if (!tray) return;
  expect(gap(tray, container), "受け皿が入れ物に重なる").toBeGreaterThanOrEqual(0);
  expect(tray.y, "受け皿が門の下に無い").toBeGreaterThanOrEqual(gate.y + gate.h - 0.5);
  expect(tray.x <= gx && gx <= tray.x + tray.w, "受け皿が門の下に無い (横の幅)").toBe(true);
  // 段ごとの物の居場所。使った物は受け皿に残り、作った物は入れ物に入る
  const kept = ["a1f3_0", "c9d2_1", "t9e41_0"];
  const later = { container: ["b7c2_0", "b7c2_1", "t9e41_0"], tray: ["a1f3_0", "c9d2_1"] };
  const want: Record<string, string[]>[] = [
    { container: kept },
    { container: ["t9e41_0"], tray: ["a1f3_0", "c9d2_1"] },
    later,
    later,
  ];
  for (const [step, places] of want.entries()) {
    expect(placesAt(layout, step), `段${step + 1}の物の居場所`).toEqual(places);
    for (const seat of (layout.items ?? []).filter((s) => s.step === step)) {
      const room = seat.place === "tray" ? tray : container;
      expect(
        inside(seat, room),
        `段${step + 1}の${seat.id}が${seat.place}の中に無い: ${rectKey(seat)} / ${rectKey(room)}`,
      ).toBe(true);
    }
  }
  // 使った物は前の居場所から受け皿へ動き、作った物は門から入れ物へ入る
  for (const id of ["a1f3_0", "c9d2_1"])
    expect(rectKey(seatOf(layout, 1, id).from), `段2で使った${id}の動き始める所`).toBe(
      rectKey(seatOf(layout, 0, id)),
    );
  for (const id of ["b7c2_0", "b7c2_1"]) {
    const from = seatOf(layout, 2, id).from;
    expect(
      from && near(centerOf(from), gate),
      `段3で作った${id}が門から動き始めない: ${rectKey(from)} / ${rectKey(gate)}`,
    ).toBe(true);
  }
  // 描いた SVG の入れ物と口と受け皿と門
  for (const selector of [
    "[data-stock-container]",
    "[data-stock-mouth]",
    "[data-stock-tray]",
    '[data-stock-event="b7c2"][data-form="gate"]',
  ]) {
    expect(d.doc.querySelector(selector), `描いた図に ${selector} が無い`).not.toBeNull();
  }
  // カードは名前と金額と使える条件を持つ
  const card = itemAt(d, 0, "a1f3_0");
  for (const word of ["a1f3:0", "0.5BTC", "Aliceの鍵"])
    expect(textAt(card, 0), `a1f3:0のカードの字に ${word} が無い`).toContain(word);
  // 使った物は受け皿で取り消し線付きの薄い姿になり、残る物はそのまま
  for (const id of ["a1f3_0", "c9d2_1"]) {
    const el = itemAt(d, 1, id);
    if (!el) continue;
    expect(el.getAttribute("data-state"), `段2で使った${id}の data-state`).toBe("used");
    expect(
      allAt(el, "[data-stock-strike]", 1).length,
      `段2で使った${id}に取り消し線 ([data-stock-strike]) が無い`,
    ).toBeGreaterThan(0);
    expect(shade(d.motion, el, 1), `段2で使った${id}が薄くない`).toBeLessThan(0.9);
  }
  const stay = itemAt(d, 1, "t9e41_0");
  expect(stay?.getAttribute("data-state"), "段2で使わない9e41:0の data-state").toBe("kept");
  expect(
    stay ? allAt(stay, "[data-stock-strike]", 1).length : -1,
    "段2で使わない9e41:0に取り消し線が在る",
  ).toBe(0);
  expect(stay ? shade(d.motion, stay, 1) : 0, "段2で使わない9e41:0が薄い").toBeGreaterThanOrEqual(
    0.9,
  );
  // 作った物は、作った段で動いて現れる
  for (const id of ["b7c2_0", "b7c2_1"]) {
    const el = itemAt(d, 2, id);
    expect(el?.getAttribute("data-state"), `段3で作った${id}の data-state`).toBe("made");
    expect(el ? animated(el) : false, `段3で作った${id}が動かない`).toBe(true);
  }
});

it("stock-zones-look-draws-two-areas", () => {
  const d = drawn(ZONES);
  const { layout } = d;
  expect(layout.look, "区画の見え方の名前 (layout.look)").toBe("zones");
  const zones = layout.zones;
  expect(zones, "区画 (layout.zones) が無い").toBeDefined();
  if (!zones) return;
  // 未使用の区画を上に、使用済みの区画を下に置く
  expect(
    zones.unused.y + zones.unused.h,
    "未使用の区画が使用済みの区画の上に無い",
  ).toBeLessThanOrEqual(zones.used.y + 0.5);
  expect(overlapX(zones.unused, zones.used), "2 つの区画が上下に並ばない").toBe(true);
  expect(layout.tray, "区画の見え方が受け皿 (layout.tray) を持つ").toBeUndefined();
  // 出来事は境に架かる橋
  const bridge = eventOf(layout, "b7c2");
  expect(bridge.form, "区画の見え方の出来事の形").toBe("bridge");
  const border = (zones.unused.y + zones.unused.h + zones.used.y) / 2;
  expect(
    bridge.y < border && border < bridge.y + bridge.h,
    `橋が区画の境に架からない: ${rectKey(bridge)} / 境 ${border}`,
  ).toBe(true);
  // 使った物は使用済みの区画へ、作った物は未使用の区画へ入る
  const later = { unused: ["b7c2_0", "b7c2_1", "t9e41_0"], used: ["a1f3_0", "c9d2_1"] };
  const want: Record<string, string[]>[] = [
    { unused: ["a1f3_0", "c9d2_1", "t9e41_0"] },
    { unused: ["t9e41_0"], used: ["a1f3_0", "c9d2_1"] },
    later,
    later,
  ];
  for (const [step, places] of want.entries()) {
    expect(placesAt(layout, step), `区画の見え方の段${step + 1}の物の居場所`).toEqual(places);
    for (const seat of (layout.items ?? []).filter((s) => s.step === step)) {
      const zone = seat.place === "used" ? zones.used : zones.unused;
      expect(
        inside(seat, zone),
        `区画の見え方の段${step + 1}の${seat.id}が${seat.place}の区画の中に無い`,
      ).toBe(true);
    }
  }
  for (const zone of ["unused", "used"])
    expect(
      d.doc.querySelector(`[data-stock-zone="${zone}"]`),
      `描いた図に ${zone} の区画が無い`,
    ).not.toBeNull();
  expect(d.doc.querySelector("[data-stock-tray]"), "区画の見え方に受け皿が在る").toBeNull();
  // 既定の見え方は区画を持たない
  expect(drawn(FIG2).layout.zones, "既定の見え方が区画を持つ").toBeUndefined();
});

it("stock-keeps-unchanged-items-in-place", () => {
  for (const [where, text, room] of [
    ["既定の見え方", FIG2, "container"],
    ["グループの見え方", ZONES, "unused"],
  ] as const) {
    const { layout } = drawn(text);
    // 使わない物は、どの段でも同じ所に在る
    const first = rectKey(seatOf(layout, 0, "t9e41_0"));
    for (const step of [1, 2, 3])
      expect(
        rectKey(seatOf(layout, step, "t9e41_0")),
        `${where}の段${step + 1}で9e41:0が動いた`,
      ).toBe(first);
    // 使った物は受け皿か使用済みの区画に残り、後の段でも動かない
    for (const id of ["a1f3_0", "c9d2_1"])
      expect(rectKey(seatOf(layout, 2, id)), `${where}の段3で使った${id}が動いた`).toBe(
        rectKey(seatOf(layout, 1, id)),
      );
    // 作った物は、使った物が空けた所に入る
    const freed = ["a1f3_0", "c9d2_1"].map((id) => rectKey(seatOf(layout, 0, id))).sort();
    const made = ["b7c2_0", "b7c2_1"].map((id) => seatOf(layout, 2, id));
    expect(
      made.map((seat) => seat.place),
      `${where}の段3で作った物の居場所`,
    ).toEqual([room, room]);
    expect(made.map(rectKey).sort(), `${where}の段3で作った物が空いた所に入らない`).toEqual(freed);
    expect(rectKey(seatOf(layout, 3, "b7c2_1")), `${where}の段4で b7c2:1 が動いた`).toBe(
      rectKey(seatOf(layout, 2, "b7c2_1")),
    );
  }
});

it("stock-checks-rules-and-refuses", () => {
  const d = drawn(FIG4);
  const { layout } = d;
  // 規則は門の横に番号付きで書いた順に上から並ぶ
  const rules = layout.rules ?? [];
  expect(
    rules.map((r) => [r.id, r.no]),
    "規則の並び (layout.rules)",
  ).toEqual([
    ["r1", 1],
    ["r2", 2],
    ["r3", 3],
  ]);
  rules
    .slice(1)
    .forEach((rule, k) =>
      expect(rule.y, `規則${rule.id}が前の規則の下に無い`).toBeGreaterThan(
        rules[k]?.y ?? Number.POSITIVE_INFINITY,
      ),
    );
  const gates = (layout.events ?? []).filter((e) => e.form === "gate");
  expect(gates.map((g) => g.id).sort(), "門の形の出来事").toEqual(["t1", "t2"]);
  for (const rule of rules)
    expect(
      Math.min(...gates.map((g) => gap(rule, g))),
      `規則${rule.id}が門の横に無い`,
    ).toBeLessThanOrEqual(40);
  for (const [id, no, name] of [
    ["r1", "1", "入力が集合に在る"],
    ["r2", "2", "署名が出力の条件を満たす"],
    ["r3", "3", "出力の合計が入力の合計を超えない"],
  ] as const) {
    const row = d.doc.querySelector(`[data-stock-rule="${id}"]`);
    expect(textAt(row, 0), `規則${id}の行の字`).toContain(`${no}${name}`);
  }
  /** 段 `step` に見える規則の印。規則の名札ごとの印と字 */
  const marksAt = (step: number): Record<string, string> =>
    Object.fromEntries(
      allAt(d.doc, "[data-stock-mark]", step).map((m) => [
        m.getAttribute("data-rule") ?? "",
        `${m.getAttribute("data-mark") ?? ""} ${textAt(m, step)}`,
      ]),
    );
  // 確かめる前の段は印を出さない。T1 は全ての規則を通り、T2 は 1 つ目で止まり後の規則は「—」
  expect(marksAt(0), "段1の規則の印").toEqual({});
  expect(marksAt(1), "段2の規則の印").toEqual({});
  expect(marksAt(2), "段3 (T1 を確かめる段) の規則の印").toEqual({
    r1: "pass ✓",
    r2: "pass ✓",
    r3: "pass ✓",
  });
  expect(marksAt(3), "段4 (T2 を確かめる段) の規則の印").toEqual({
    r1: `fail ✕${flat("a1f3:0が集合に無い")}`,
    r2: "skip —",
    r3: "skip —",
  });
  // 断った段は出来事に断りの札を付け、入れ物を変えない
  expect(allAt(d.doc, '[data-stock-refusal="t2"]', 2).length, "断る前の段に断りの札が在る").toBe(0);
  expect(
    textAt(oneAt(d.doc, '[data-stock-refusal="t2"]', 3, "T2 の断りの札"), 3),
    "T2 の断りの札の字",
  ).toContain("二重支払い");
  const tag = (layout.tags ?? []).find(
    (t) => t.kind === "refusal" && t.step === 3 && t.event === "t2",
  );
  expect(tag, "段4の T2 の断りの札の置き場 (layout.tags) が無い").toBeDefined();
  if (tag)
    expect(gap(tag, eventOf(layout, "t2")), "断りの札が T2 に付かない").toBeLessThanOrEqual(8);
  const seats = (step: number): string[] =>
    (layout.items ?? [])
      .filter((s) => s.step === step)
      .map((s) => `${s.id} ${s.place} ${rectKey(s)}`)
      .sort();
  expect(seats(3), "断った段で物の居場所が変わった").toEqual(seats(2));
  // T2 の参照の線は、受け皿の a1f3:0 を指したまま断られた段で赤に変わる
  const before = oneAt(
    d.doc,
    '[data-stock-ref="t2"][data-item="a1f3_0"]',
    0,
    "T2 から a1f3:0 への参照の線",
  );
  expect(before?.getAttribute("data-state"), "段1の T2 の参照の線の data-state").not.toBe(
    "refused",
  );
  expect(before?.outerHTML ?? "", "段1の T2 の参照の線が赤い").not.toContain("c-rose");
  const after = oneAt(
    d.doc,
    '[data-stock-ref="t2"][data-item="a1f3_0"]',
    3,
    "T2 から a1f3:0 への参照の線",
  );
  expect(after?.getAttribute("data-state"), "段4の T2 の参照の線の data-state").toBe("refused");
  expect(after?.outerHTML ?? "", "段4の T2 の参照の線が赤 (c-rose) でない").toContain("c-rose");
});

it("stock-sums-and-diffs-amounts", () => {
  const unused = `${FIG2}\nstep 全ての未使用を数える\n  say まだ使われていない出力を全て数える。\n  pick unused [sum: 全ての未使用の出力]\n`;
  /** 記法、印を付ける段、合計の札の名前、合計、印を付ける物 */
  const sums: [string, number, string, string, string[]][] = [
    [FIG0, 0, "Aliceの持ち物", "0.8BTC", ["o1", "o2"]],
    [FIG2, 3, "Aliceの鍵で使える出力の合計", "0.19BTC", ["b7c2_1"]],
    [unused, 4, "全ての未使用の出力", "1.19BTC", ["b7c2_0", "b7c2_1", "t9e41_0"]],
  ];
  for (const [text, step, name, total, picked] of sums) {
    const d = drawn(text);
    const where = `「${name}」の段${step + 1}`;
    // 印を付けた物は濃く、ほかの物は薄い
    const items = allAt(d.doc, "[data-stock-item]", step);
    const on = items
      .filter((el) => el.getAttribute("data-pick") === "on")
      .map((el) => el.getAttribute("data-stock-item") ?? "");
    expect(on.sort(), `${where}で印を付けた物`).toEqual(picked);
    for (const el of items) {
      const id = el.getAttribute("data-stock-item") ?? "";
      if (picked.includes(id))
        expect(shade(d.motion, el, step), `${where}で印を付けた${id}が薄い`).toBeGreaterThanOrEqual(
          0.9,
        );
      else {
        expect(el.getAttribute("data-pick"), `${where}で印を付けない${id}の data-pick`).toBe("off");
        expect(shade(d.motion, el, step), `${where}で印を付けない${id}が薄くない`).toBeLessThan(
          0.9,
        );
      }
    }
    // 合計の札は入れ物の横の札で、物の欄でも入れ物の値でもない
    const sum = oneAt(d.doc, "[data-stock-sum]", step, "合計のラベル");
    expect(textAt(sum, step), `${where}の合計の札の字`).toContain(flat(name));
    expect(textAt(sum, step), `${where}の合計の札の合計`).toContain(total);
    expect(
      sum?.closest("[data-stock-item], [data-stock-container]") ?? null,
      `${where}の合計の札が物か入れ物の中に在る`,
    ).toBeNull();
    // 前の段にこの合計の札は無い。前の段が別の名前の合計の札を出すことはある
    if (step > 0)
      expect(
        allAt(d.doc, "[data-stock-sum]", step - 1).filter((el) =>
          textAt(el, step - 1).includes(flat(name)),
        ).length,
        `${where}の前の段に合計の札が在る`,
      ).toBe(0);
    const tag = (d.layout.tags ?? []).find((t) => t.kind === "sum" && t.step === step);
    const container = d.layout.container;
    expect(tag && container, `${where}の合計の札 (layout.tags) か入れ物が無い`).toBeTruthy();
    if (tag && container) {
      expect(gap(tag, container), `${where}の合計の札が入れ物に重なる`).toBeGreaterThanOrEqual(0);
      expect(gap(tag, container), `${where}の合計の札が入れ物の横に無い`).toBeLessThanOrEqual(40);
    }
  }
  // 差の札は、入力が指す物の金額の合計から作った物の金額の合計を引いた式を、出来事の下に出す
  for (const lang of LANGS) {
    const d = drawn(FIG1, { lang });
    expect(
      allAt(d.doc, '[data-stock-diff="b7c2"]', 3).length,
      `差を出す前の段に差の札が在る (${lang})`,
    ).toBe(0);
    const diff = textAt(oneAt(d.doc, '[data-stock-diff="b7c2"]', 4, "差の札"), 4);
    expect(diff, `差の札の名前 (${lang})`).toContain("手数料");
    expect(diff, `差の札の式 (${lang})`).toContain("0.8−0.79=0.01BTC");
    const tag = (d.layout.tags ?? []).find(
      (t) => t.kind === "diff" && t.step === 4 && t.event === "b7c2",
    );
    const frame = eventOf(d.layout, "b7c2");
    expect(frame.form, `入れ物の無い図の出来事の形 (${lang})`).toBe("frame");
    expect(tag, `差の札の置き場 (layout.tags) が無い (${lang})`).toBeDefined();
    if (tag)
      expect(
        tag.y >= frame.y + frame.h - 0.5 && overlapX(tag, frame),
        `差の札が出来事の下に無い (${lang}): ${rectKey(tag)} / ${rectKey(frame)}`,
      ).toBe(true);
  }
});

it("stock-table-rewrites-in-place", () => {
  const d = drawn(FIG0);
  const { layout } = d;
  const table = layout.table;
  const container = layout.container;
  expect(table && container, "表 (layout.table) か入れ物が無い").toBeTruthy();
  if (!table || !container) return;
  expect(
    table.rows.map((r) => r.id),
    "表の行",
  ).toEqual(["alice", "bob"]);
  expect(table.x + table.w, "表が入れ物の左に無い").toBeLessThanOrEqual(container.x + 0.5);
  // 表は名前と鍵の列と値の列の名前を持つ
  const head = textAt(d.doc.querySelector("[data-stock-table]"), 0);
  for (const word of ["口座の残高の表", "持ち主", "残高"])
    expect(head, `表の字に ${word} が無い`).toContain(word);
  /** 段ごとの、行の今の値と前の値 (取り消し線付き)。値の字は空白を外す */
  const want: Record<string, { now: string; old?: string }>[] = [
    { alice: { now: "0.8BTC" }, bob: { now: "0BTC" } },
    { alice: { now: "0.2BTC", old: "0.8BTC" }, bob: { now: "0.6BTC", old: "0BTC" } },
    { alice: { now: "0.2BTC" }, bob: { now: "0.6BTC" } },
    { alice: { now: "0.2BTC" }, bob: { now: "0.6BTC" } },
  ];
  for (const [step, rows] of want.entries()) {
    // 行は書き換えても増えも減りもしない
    expect(
      allAt(d.doc, "[data-stock-row]", step).map((r) => r.getAttribute("data-stock-row")),
      `段${step + 1}に見える表の行`,
    ).toEqual(["alice", "bob"]);
    for (const [id, { now, old }] of Object.entries(rows)) {
      const row = oneAt(d.doc, `[data-stock-row="${id}"]`, step, `${id}の行`);
      if (!row) continue;
      const olds = allAt(row, "[data-stock-old]", step);
      expect(
        olds.map((o) => textAt(o, step)),
        `段${step + 1}の${id}の行の前の値`,
      ).toEqual(old === undefined ? [] : [old]);
      for (const o of olds)
        expect(
          allAt(o, "[data-stock-strike]", step).length,
          `段${step + 1}の${id}の行の前の値に取り消し線が無い`,
        ).toBeGreaterThan(0);
      const shown = textAt(row, step);
      expect(
        old === undefined ? shown : shown.replace(old, ""),
        `段${step + 1}の${id}の行の今の値`,
      ).toContain(now);
    }
  }
  // by を書いた段は、出来事から行へ細い線を引く
  expect(allAt(d.doc, '[data-stock-by="pay"]', 0).length, "書き換える前の段に by の線が在る").toBe(
    0,
  );
  expect(
    allAt(d.doc, '[data-stock-by="pay"]', 1)
      .map((l) => l.getAttribute("data-row"))
      .sort(),
    "段2の by の線が結ぶ行",
  ).toEqual(["alice", "bob"]);
});

it("stock-chain-shape-leaves-open-ends", () => {
  const d = drawn(FIG3);
  const { layout } = d;
  expect(layout.look, "連なりの形の名前 (layout.look)").toBe("chain");
  const order = ["a1f3", "c9d2", "t9e41", "b7c2", "f6a7"];
  const dots = order.map((id) => eventOf(layout, id));
  expect(
    dots.map((e) => e.form),
    "連なりの出来事の形",
  ).toEqual(order.map(() => "dot"));
  // 出来事は初めて現れた順に左から右へ並ぶ。同じ段で初めて現れた出来事は、書いた順に同じ所か右に並ぶ
  const appears: Record<string, number> = { a1f3: 0, c9d2: 0, t9e41: 0, b7c2: 1, f6a7: 2 };
  for (let k = 1; k < dots.length; k++) {
    const [a, b] = [dots[k - 1] as StockEvent, dots[k] as StockEvent];
    if ((appears[a.id] ?? 0) < (appears[b.id] ?? 0))
      expect(centerOf(b)[0], `${b.id}が${a.id}の右に無い`).toBeGreaterThan(centerOf(a)[0]);
    else
      expect(centerOf(b)[0], `${b.id}が${a.id}より左に在る`).toBeGreaterThanOrEqual(
        centerOf(a)[0] - 0.5,
      );
  }
  // 前の履歴を省いた出来事は左に薄い切れ端を持つ
  for (const dot of dots) {
    const earlier = ["a1f3", "c9d2", "t9e41"].includes(dot.id);
    expect(dot.stub !== undefined, `${dot.id}の切れ端 (layout.events[].stub)`).toBe(earlier);
    if (dot.stub)
      expect(dot.stub.x + dot.stub.w, `${dot.id}の切れ端が点の左に無い`).toBeLessThanOrEqual(
        dot.x + 0.5,
      );
    expect(
      d.doc.querySelector(`[data-stock-earlier="${dot.id}"]`) !== null,
      `${dot.id}の切れ端 ([data-stock-earlier]) を描く`,
    ).toBe(earlier);
  }
  // 物は作った出来事から出て使った出来事へ入る線。使われていない物の線の端は開いたまま
  const lineAt = (step: number, item: string): StockLine | undefined =>
    (layout.lines ?? []).find((l) => l.step === step && l.item === item);
  const ends: [number, string, string, string | undefined][] = [
    [0, "a1f3_0", "a1f3", undefined],
    [1, "a1f3_0", "a1f3", "b7c2"],
    [1, "c9d2_1", "c9d2", "b7c2"],
    [2, "t9e41_0", "t9e41", undefined],
    [2, "b7c2_0", "b7c2", "f6a7"],
    [2, "b7c2_1", "b7c2", undefined],
    [2, "f6a7_0", "f6a7", undefined],
  ];
  for (const [step, item, from, to] of ends) {
    const line = lineAt(step, item);
    expect(
      line && { from: line.from, to: line.to },
      `段${step + 1}の${item}の線 (layout.lines)`,
    ).toEqual({ from, to });
    if (!line) continue;
    const start = eventOf(layout, from);
    expect(
      near(line.points[0], start, 6),
      `段${step + 1}の${item}の線が${from}の点から出ない`,
    ).toBe(true);
    const last = line.points.at(-1);
    if (to !== undefined)
      expect(
        near(last, eventOf(layout, to), 6),
        `段${step + 1}の${item}の線が${to}の点で終わらない`,
      ).toBe(true);
    else {
      expect(
        (last?.[0] ?? 0) > centerOf(start)[0] + 20,
        `段${step + 1}の${item}の開いた端が${from}の右に伸びない`,
      ).toBe(true);
      expect(
        dots.some((dot) => near(last, dot, 6)),
        `段${step + 1}の${item}の開いた端が出来事の点で終わる`,
      ).toBe(false);
    }
  }
  // 線は物の名前と金額を書き、使われた線は使用済み (点線)、使われていない線は開いた形 (点線でない)
  const lineEl = (step: number, item: string): Element | undefined =>
    oneAt(d.doc, `[data-stock-line="${item}"]`, step, `${item}の線`);
  for (const [step, item, words] of [
    [1, "b7c2_0", ["b7c2:0", "0.6BTC"]],
    [2, "f6a7_0", ["f6a7:0"]],
  ] as const) {
    for (const word of words)
      expect(
        textAt(lineEl(step, item), step),
        `段${step + 1}の${item}の線の字に ${word} が無い`,
      ).toContain(word);
  }
  for (const [step, item, state] of [
    [0, "a1f3_0", "open"],
    [1, "a1f3_0", "used"],
    [1, "b7c2_1", "open"],
    [2, "b7c2_0", "used"],
  ] as const) {
    const el = lineEl(step, item);
    expect(el?.getAttribute("data-state"), `段${step + 1}の${item}の線の data-state`).toBe(state);
    expect(el ? dashed(el, d.svg) : undefined, `段${step + 1}の${item}の線が点線か`).toBe(
      state === "used",
    );
  }
  // 入れ物は右に置き、今使われていない物のカードを並べる
  const container = layout.container;
  expect(container, "連なりの形の入れ物 (layout.container) が無い").toBeDefined();
  if (!container) return;
  expect(container.x, "入れ物が出来事の点の右に無い").toBeGreaterThanOrEqual(
    Math.max(...dots.map((dot) => dot.x + dot.w)) - 0.5,
  );
  const inPool = [
    ["a1f3_0", "c9d2_1", "t9e41_0"],
    ["b7c2_0", "b7c2_1", "t9e41_0"],
    ["b7c2_1", "f6a7_0", "t9e41_0"],
    ["b7c2_1", "f6a7_0", "t9e41_0"],
  ];
  for (const [step, ids] of inPool.entries())
    expect(placesAt(layout, step).container, `連なりの形の段${step + 1}の入れ物の中の物`).toEqual(
      ids,
    );
  // pick unused は開いた端の線と入れ物の中の同じ物を一緒に光らせ、2 つを点線で結ぶ
  const open = ["b7c2_1", "f6a7_0", "t9e41_0"];
  const lit = (selector: string, name: string): string[] =>
    allAt(d.doc, selector, 3)
      .filter((el) => el.getAttribute("data-pick") === "on")
      .map((el) => el.getAttribute(name) ?? "")
      .sort();
  expect(lit("[data-stock-line]", "data-stock-line"), "段4で光る線").toEqual(open);
  expect(lit("[data-stock-item]", "data-stock-item"), "段4で光る入れ物の中の物").toEqual(open);
  const links = allAt(d.doc, "[data-stock-link]", 3);
  expect(
    links.map((l) => l.getAttribute("data-stock-link")).sort(),
    "段4で線と物を結ぶ点線",
  ).toEqual(open);
  for (const link of links)
    expect(
      dashed(link, d.svg),
      `${link.getAttribute("data-stock-link")}の線と物を結ぶ線が点線でない`,
    ).toBe(true);
  expect(
    allAt(d.doc, "[data-stock-link]", 2).length,
    "pick unused の前の段に線と物を結ぶ点線が在る",
  ).toBe(0);
});

it("stock-fits-phone-width", () => {
  /** 描いた部品の四角。物の居場所と札も含む */
  const rects = (layout: StockLayout): [string, Rect][] => [
    ...(layout.container ? [["入れ物", layout.container] as [string, Rect]] : []),
    ...(layout.tray ? [["受け皿", layout.tray] as [string, Rect]] : []),
    ...(layout.table ? [["表", layout.table] as [string, Rect]] : []),
    ...(layout.queue ? [["順番の帯", layout.queue] as [string, Rect]] : []),
    ...(layout.events ?? []).map((e): [string, Rect] => [`出来事${e.id}`, e]),
    ...(layout.rules ?? []).map((r): [string, Rect] => [`規則${r.id}`, r]),
    ...(layout.items ?? []).map((s): [string, Rect] => [`段${s.step + 1}の${s.id}`, s]),
    ...(layout.tags ?? []).map((t): [string, Rect] => [`段${t.step + 1}の${t.kind}の札`, t]),
  ];
  for (const [where, text] of [
    ["図0", FIG0],
    ["図2", FIG2],
    ["図3", FIG3],
    ["図4", FIG4],
  ] as const) {
    const { layout } = drawn(text, { width: 390 });
    expect(layout.width, `幅 390 の${where}の幅`).toBeLessThanOrEqual(390);
    const out = rects(layout)
      .filter(([, r]) => !withinWidth(r, 390))
      .map(([name, r]) => `${name} ${rectKey(r)}`);
    expect(out, `幅 390 の${where}で横にはみ出す部品`).toEqual([]);
    expect(rects(layout).length, `幅 390 の${where}の部品を数えられない`).toBeGreaterThan(3);
  }
  // 入れ物を下に置く。表と門は入れ物の上に在る
  const fig0 = drawn(FIG0, { width: 390 }).layout;
  const fig2 = drawn(FIG2, { width: 390 }).layout;
  for (const [where, layout, above] of [
    ["図0", fig0, [fig0.table, ...(fig0.events ?? [])]],
    ["図2", fig2, fig2.events ?? []],
  ] as const) {
    const container = layout.container;
    expect(container, `幅 390 の${where}の入れ物が無い`).toBeDefined();
    for (const part of above)
      if (container && part)
        expect(
          container.y,
          `幅 390 の${where}の入れ物が ${rectKey(part)} の下に無い`,
        ).toBeGreaterThanOrEqual(part.y + part.h - 0.5);
  }
  // 連なりの形は出来事を上から下へ並べ、入れ物を下に置く
  const chain = drawn(FIG3, { width: 390 }).layout;
  const [y0 = Number.NaN, y1 = Number.NaN, y2 = Number.NaN] = ["a1f3", "b7c2", "f6a7"].map(
    (id) => centerOf(eventOf(chain, id))[1],
  );
  expect(
    y1 > y0 && y2 > y1,
    `幅 390 の連なりの出来事が上から下へ並ばない: ${y0}, ${y1}, ${y2}`,
  ).toBe(true);
  const pool = chain.container;
  expect(pool, "幅 390 の連なりの入れ物が無い").toBeDefined();
  if (pool)
    for (const dot of chain.events ?? [])
      expect(pool.y, `幅 390 の連なりの入れ物が${dot.id}の点の下に無い`).toBeGreaterThanOrEqual(
        dot.y + dot.h - 0.5,
      );
});

/** 見本の名前ごとの、日本語と英語の記法の崩れの知らせと誤り。読み込む段で 1 度だけ確かめる */
interface ExampleCheck {
  base: string;
  problems: string[];
}
const EXAMPLE_CHECKS = await atLoad(
  "物の集まりの図と部品の対応の図の見本を dragon check --layout と同じ処理で確かめる",
  () => {
    const out: Record<"stock" | "pairs", ExampleCheck[]> = { stock: [], pairs: [] };
    const files = existsSync(EXAMPLES)
      ? readdirSync(EXAMPLES)
          .filter((file) => file.endsWith(".dragon") && !file.endsWith(".en.dragon"))
          .sort()
      : [];
    for (const file of files) {
      const kind = headWord(readFileSync(join(EXAMPLES, file), "utf8"));
      if (kind !== "stock" && kind !== "pairs") continue;
      const base = file.slice(0, -".dragon".length);
      const problems: string[] = [];
      for (const [name, lang] of [
        [file, "ja"],
        [`${base}.en.dragon`, "en"],
      ] as const) {
        if (!existsSync(join(EXAMPLES, name))) {
          problems.push(`${name} が無い`);
          continue;
        }
        const text = readFileSync(join(EXAMPLES, name), "utf8");
        if (headWord(text) !== kind) problems.push(`${name} の種類が ${kind} でない`);
        // `dragon check --layout` と同じ形で、記法の誤りと、既定の幅と幅 390 で描いた崩れの知らせの行を返す
        problems.push(
          ...checkText(name, text, "notation", lang, {
            layout: (step, said) => `段 ${step}: ${said}`,
          }).map(problemLine),
        );
      }
      out[kind].push({ base, problems });
    }
    return out;
  },
);

it("stock-and-pairs-examples-pass-layout", () => {
  const checks = EXAMPLE_CHECKS.get();
  for (const kind of ["stock", "pairs"] as const) {
    // 日本語と英語の記法を持つ見本が 4 枚以上在る
    expect(
      checks[kind].length,
      `${kind}の見本 (packages/dragon/examples の .dragon と .en.dragon) の数: ${checks[kind].map((c) => c.base).join(", ")}`,
    ).toBeGreaterThanOrEqual(4);
    expect(
      checks[kind].flatMap((c) => c.problems),
      `${kind}の見本の誤りと崩れの知らせ`,
    ).toEqual([]);
  }
});

it("stock-and-pairs-documented-for-skill", () => {
  const read = (path: string): string => (existsSync(path) ? readFileSync(path, "utf8") : "");
  const fences = (text: string): string[] =>
    [...text.matchAll(/^```dragon\n([\s\S]*?)^```$/gmu)].map((m) => m[1] ?? "");
  const outside = (text: string): string => text.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gmu, "");
  const parse = api("parseNotation");
  const unreadable = (text: string, file: string): string[] =>
    fences(text).flatMap((source) => {
      const parsedFence = parse(source, { lang: "en" });
      return parsedFence.ok ? [] : [`${file}: ${parsedFence.errors[0]?.message ?? ""}`];
    });
  const main = read(join(SKILL, "SKILL.md"));
  const cheatsheet = read(join(SKILL, "references/cheatsheet.md"));
  const musubi = JSON.parse(read(join(SKILL, "musubi.json")) || "{}") as {
    provides?: Record<string, { version?: string; file?: string }>;
  };
  for (const [kind, looks] of [
    ["stock", ["[look: zones]", "[shape: chain]"]],
    ["pairs", ["[look: middle]"]],
  ] as const) {
    const file = `references/kinds/${kind}.md`;
    const text = read(join(SKILL, file));
    expect(text, `種類ごとの手引き ${file} が無い`).not.toBe("");
    // 手引きは書き方の囲みを持ち、どの囲みも読め、別の見え方の書き方を載せる
    expect(
      fences(text).filter((source) => headWord(source) === kind).length,
      `${file} に ${kind} の囲みが無い`,
    ).toBeGreaterThan(0);
    expect(unreadable(text, file), `${file} の読めない囲み`).toEqual([]);
    for (const look of looks) expect(text, `${file} が ${look} の書き方を載せない`).toContain(look);
    expect(KANA.test(outside(text)), `${file} の囲みの外の文が英語でない`).toBe(false);
    // SKILL.md が手引きを名指し、早見表が書き方を載せ、musubi の中身の名前に在る
    expect(main, `SKILL.md が ${file} を名指さない`).toContain(file);
    expect(
      fences(cheatsheet).filter((source) => headWord(source) === kind).length,
      `早見表 (references/cheatsheet.md) に ${kind} の囲みが無い`,
    ).toBeGreaterThan(0);
    expect(musubi.provides?.[kind]?.file, `musubi.json の中身 ${kind} の file`).toBe(file);
    expect(musubi.provides?.[kind]?.version ?? "", `musubi.json の中身 ${kind} の版`).toMatch(
      /^\d+\.\d+\.\d+$/u,
    );
  }
  // 早見表のうち、この課題が足した stock と pairs の囲みが読める。ほかの種類の囲みは後から読む種類で、この検査は読み込まない
  const added = new Set<string>(["stock", "pairs"]);
  expect(
    fences(cheatsheet)
      .filter((source) => added.has(headWord(source)))
      .flatMap((source) => {
        const parsedFence = parse(source, { lang: "en" });
        return parsedFence.ok
          ? []
          : [`references/cheatsheet.md: ${parsedFence.errors[0]?.message ?? ""}`];
      }),
    "早見表の stock と pairs の読めない囲み",
  ).toEqual([]);
});

/** 1 file の再生の script が出す物 */
interface PlayerScript {
  mountDiagram(
    host: HTMLElement,
    diagram: unknown,
    options?: Record<string, unknown>,
  ): { destroy(): void };
}

it("player-global-draws-stock-and-pairs", () => {
  expect(
    existsSync(PLAYER_SCRIPT),
    "1 file の再生の script (dist/player.global.js) が無い。pnpm build:packages を先に回す",
  ).toBe(true);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    value: () => ({ finished: Promise.resolve(), cancel() {} }),
  });
  // 書き出した頁と同じく、束ねた 1 file を頁の script として読む
  const make = runInThisContext(
    `(function () {\n${readFileSync(PLAYER_SCRIPT, "utf8")}\nreturn DragonPlayer;\n})`,
  ) as () => PlayerScript;
  const player = make();
  // 今ある種類 (受け渡し図) を先に対照として置き、置き方の誤りを種類の無いことと取り違えない
  const cases: [string, () => Json, string][] = [
    [
      "cards",
      () => exampleJson("note-transfer.json"),
      '[data-dragon="card"], [data-dragon="column"]',
    ],
    ["stock", () => parsed(FIG2), "[data-stock-item]"],
    ["pairs", () => parsed(PAIRS, "ja", "図5"), "[data-pairs-part]"],
  ];
  for (const [kind, source, part] of cases) {
    const diagram = source();
    const host = document.createElement("div");
    document.body.append(host);
    let refusal = "";
    try {
      players.push(
        player.mountDiagram(host, JSON.parse(JSON.stringify(diagram)), {
          lang: "ja",
          design: "classic",
          pausedAt: 0,
        }),
      );
    } catch (error) {
      refusal = String(error);
    }
    expect(refusal, `1 file の再生の script が ${kind} の図を置けない`).toBe("");
    const root: ParentNode = host.querySelector("[data-dragon-input]")?.shadowRoot ?? host;
    expect(
      root.querySelector(`[data-diagram="${kind}"]`),
      `1 file の再生の script が置いた図に data-diagram="${kind}" が無い`,
    ).not.toBeNull();
    expect(
      root.querySelectorAll(part).length,
      `1 file の再生の script が置いた ${kind} の図に部品 (${part}) が無い`,
    ).toBeGreaterThan(0);
  }
});

/** 入口の関数。種類を描いた SVG を比べる */
interface Entry {
  parseNotation(
    text: string,
  ): { ok: true; diagram: unknown } | { ok: false; errors: { message: string }[] };
  renderDiagram(diagram: unknown, options?: { design: "classic" }): { svg: string };
}
interface LightEntry extends Entry {
  LATER_KINDS: readonly string[];
  loadFor(source: unknown): Promise<void>;
  kindLoaded(kind: string): boolean;
}

/** 比べる既定の入口 (`dist`)。読み込む段で 1 度だけ読む */
const WHOLE_ENTRY = await atLoad(
  "既定の入口を読む",
  async () => (await import(/* @vite-ignore */ WHOLE)) as Entry,
);

it("light-entry-draws-stock-and-pairs", async () => {
  const whole = WHOLE_ENTRY.get();
  vi.resetModules();
  const light = (await import(/* @vite-ignore */ LIGHT)) as LightEntry;
  // 今ある後から読む種類 (受け渡し図) を対照に置く
  const cases: [string, string][] = [
    ["cards", readFileSync(join(EXAMPLES, "note-transfer.dragon"), "utf8")],
    ["stock", FIG2],
    ["pairs", PAIRS],
  ];
  for (const [kind, text] of cases) {
    // 軽い入口は種類の部品を最初から持たず、loadFor を待った後に読んで描く
    expect(light.LATER_KINDS, `軽い入口の後から読む種類 (LATER_KINDS) に ${kind} が無い`).toContain(
      kind,
    );
    expect(light.kindLoaded(kind), `軽い入口が ${kind} の部品を loadFor の前に読んでいた`).toBe(
      false,
    );
    await light.loadFor(text);
    expect(light.kindLoaded(kind), `軽い入口が loadFor の後に ${kind} の部品を読んでいない`).toBe(
      true,
    );
    const read = light.parseNotation(text);
    expect(
      read.ok ? true : read.errors[0]?.message,
      `軽い入口が loadFor の後に ${kind} の記法を読めない`,
    ).toBe(true);
    const expected = whole.parseNotation(text);
    expect(
      expected.ok ? true : expected.errors[0]?.message,
      `既定の入口が ${kind} の記法を読めない`,
    ).toBe(true);
    if (!read.ok || !expected.ok) continue;
    const svg = light.renderDiagram(read.diagram, { design: "classic" }).svg;
    expect(svg, `軽い入口で描いた ${kind} の図に data-diagram="${kind}" が無い`).toContain(
      `data-diagram="${kind}"`,
    );
    expect(svg, `軽い入口で描いた ${kind} の図が既定の入口と違う`).toBe(
      whole.renderDiagram(expected.diagram, { design: "classic" }).svg,
    );
  }
});
