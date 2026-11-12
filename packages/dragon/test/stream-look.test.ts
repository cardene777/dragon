// @vitest-environment jsdom
/**
 * 量の図の流れの帯の見た目 (#3636)。
 *
 * 量の図 (`chart`) の見た目に `[shape: stream]` を足す。新しい図の種類と語は足さず、漏斗 (#3621) と同じ `item` と `set` をそのまま使う。
 * 項目を宣言した順に左から右へ柱で並べ、柱の高さを最初の項目の値に比べて決める。段の中で項目に `set` を書くと、その段でその項目の柱が現れ、
 * 前の柱から残った数の太さの帯が流れ込み、前の柱から去った数の太さの帯が下へ曲がって落ちる。帯の下に去った数を、帯か数の下に前の項目に対する割合を出す。
 * 最後の段で、最初の項目のうち最後の項目まで残った割合を漏斗と同じ言葉で出す。
 * 前の項目より大きい値と値を書かない項目と `set none` と `unit` は、漏斗と同じく読む時に断る。
 * 柱の間に名前が収まらない時は名前を 2 行に折り、去った数を数と言葉の 2 行に分ける。携帯の幅では広い幅と同じ図を寄って追う窓で見せる。
 * 見た目の元は step 2 で本人が選んだ動く試作 (`.context/extend/stream/sheet.html` の `wideFig` と `followFig`)。
 *
 * 柱と帯と字の見え方と大きさは、描いた SVG の keyframes を jsdom で読んで、各段の止め絵の時刻で確かめる。
 * 部品は検査と読み上げの道具が引けるよう、次の目印に項目の名札を持つ。帯と落ちる丸と去った数と割合の名札は、流れ込む先の項目の名札。
 *
 * | 目印 | 部品 |
 * |---|---|
 * | `data-chart-column` | 柱。最初の項目の値の高さの四角を、真ん中を軸に `transform` の `scaleY` で縮める |
 * | `data-chart-stay` | 残った人の帯。前の柱の右の縁から今の柱の左の縁へ流れる。形は `d` の最初の点が上の縁、最後の点が下の縁 |
 * | `data-chart-leave` | 去った人の帯。前の柱の右の縁から下へ曲がって落ちる。形は `d` の最初の点が上の縁、最後の点が下の縁 |
 * | `data-chart-drop` | 去った帯を落ちる丸の塊。中の `circle` が丸 |
 * | `data-chart-name` | 柱の上の名前の字。2 行に折った名前は 1 行ずつの字 |
 * | `data-chart-value` | 柱の上の段の数の字 |
 * | `data-chart-left` | 去った数の字。2 行に分けた去った数は 1 行ずつの字 |
 * | `data-chart-rate` | 前の項目に対する割合の字 |
 * | `data-chart-total` | 最後の段の札。`name` は言葉、`rate` は最初の項目のうち最後の項目まで残った割合 |
 *
 * 見本の file と流れの帯の見た目がまだ無い間も、この file を読み込んだ所で落とさず、無い物を名指して落とす。
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { api, type Json, type LineError, pointers } from "./diagram-support";
import { type Motion, motionFrom, sampler } from "./motion-support";
import { draw, type Player, type Rect, type Rendered } from "./render-support";

// 崩れの検査は src から読む。読む時間を検査の上限 (10 秒) に数えないよう、検査の中でなく file を読む時に読む
const [, { checkText, problemLine }] = await Promise.all([import("../src/render/svg"), import("../src/check")]);

const ROOT = process.cwd();
const PACKAGE = join(ROOT, "packages/dragon");
const EXAMPLES = join(PACKAGE, "examples");
const LANGS = ["ja", "en"] as const;
type Lang = (typeof LANGS)[number];

/** 見本帳の見本の一覧と、棚の見本の束と記法の早見と、カタログの種類の頁の見本 */
interface Playground {
  EXAMPLE_KEYS: readonly string[];
  exampleText: (key: string, lang: Lang) => string | undefined;
  LATER_EXAMPLES: { start: () => void; state: () => { status: string } };
  sampleGroups: (lang: Lang, arrived: boolean) => { kind: string; samples: { key: string }[] }[];
  syntaxLines: (lang: Lang) => { id: string; lines: string[] }[];
  samplesOf: (kind: string) => string[];
}

/**
 * 見本帳の見本と棚の雛形は、見本帳の部品から読む。描画の部品の型の検査 (`tsconfig.test.json`) は見本帳の vite の読み込み (`?raw`) の型を持たないので、
 * path を字にして読み込みの時に引き、型の検査に見本帳の file を入れない
 */
const playgroundFile = (path: string): Promise<object> => import(/* @vite-ignore */ join(ROOT, "apps/playground-spa/src", path));
const { EXAMPLE_KEYS, exampleText, LATER_EXAMPLES, sampleGroups, syntaxLines, samplesOf } = Object.assign(
  {},
  ...(await Promise.all(["examples.ts", "editor/shelf-first.ts", "editor/shelf-items.ts", "catalog/catalog.ts"].map(playgroundFile))),
) as Playground;

/** 流れの帯の見た目の見本。アプリを入れてから課金するまでの 8 段 */
const SAMPLE = "app-stream";

/** 見本の項目の名札と、項目ごとの値。値は step 5 の答えで本人が決めた数 */
const APP: readonly { id: string; value: number }[] = [
  { id: "install", value: 10000 },
  { id: "open", value: 8200 },
  { id: "signup", value: 5100 },
  { id: "setup", value: 3900 },
  { id: "week", value: 2400 },
  { id: "invite", value: 1300 },
  { id: "trial", value: 620 },
  { id: "pay", value: 280 },
];

/** 仮名と漢字 */
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;

/** 去った数の言葉。漏斗の見た目と同じ言葉 */
const LEFT_WORD: Record<Lang, string> = { ja: "が去った", en: "left" };

/** 最後まで残った割合の言葉。漏斗の見た目と同じ言葉 */
const TOTAL_WORD: Record<Lang, string> = { ja: "最後まで残った", en: "Made it to the end" };

interface SourceEvent {
  type: string;
  item?: string;
  value?: number;
}

interface Source {
  kind: string;
  title: string;
  chart?: { shape: string; items: { id: string; name: string; color?: string }[] };
  steps: { title: string; events: SourceEvent[] }[];
}

/** 見本の file の中身。無ければ `undefined` */
const fileText = (name: string): string | undefined => {
  const path = join(EXAMPLES, name);
  return existsSync(path) ? readFileSync(path, "utf8") : undefined;
};

/** 見本の file の名前 */
const sampleFile = (lang: Lang): string => `${SAMPLE}${lang === "en" ? ".en" : ""}.dragon`;

/** repo の file の中身。無ければ空 */
const repoText = (path: string): string => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "");

const setEvent = (item: string, value: number): Json => ({ type: "set", item, value });

/**
 * 3 つの項目を 1 段に 1 つずつ書いた最小の流れの帯。`summary` を立てると、値を書かない振り返りの段を最後に足す。
 * 甲 12,000、乙 4,800 (甲の 40%、7,200 が去った)、丙 1,200 (乙の 25%、3,600 が去った) で、甲のうち丙まで残ったのは 10%
 */
function smallStream(summary = true, shape = "stream"): Json {
  return {
    version: 2,
    kind: "chart",
    title: "小さな流れの帯",
    chart: {
      shape,
      items: [
        { id: "a", name: "甲", color: "blue" },
        { id: "b", name: "乙", color: "violet" },
        { id: "c", name: "丙", color: "green" },
      ],
    },
    blocks: {},
    steps: [
      { title: "一", body: "甲に12,000が来る。", events: [setEvent("a", 12000)] },
      { title: "二", body: "乙へ4,800が進む。", events: [setEvent("b", 4800)] },
      { title: "三", body: "丙へ1,200が進む。", events: [setEvent("c", 1200)] },
      ...(summary ? [{ title: "振り返る", body: "甲のうち丙まで残った割合を見る。", events: [] }] : []),
    ],
  };
}

/** 名前の短い 4 段の流れの帯の記法。名前はどれも柱の間に収まる */
function shortStream(lang: Lang): string {
  const names = lang === "ja" ? ["サイトを訪れた", "商品を見た", "カートに入れた", "買った"] : ["Visited the site", "Viewed a product", "Added to cart", "Bought"];
  const values = [10000, 4200, 1100, 380];
  return [
    `chart ${lang === "ja" ? "店で買うまで" : "On the way to buying"} [shape: stream]`,
    "",
    ...names.map((name, k) => `item s${k} as ${name}`),
    "",
    ...values.flatMap((value, k) => [`step S${k + 1}`, `  say Step ${k + 1}.`, `  set s${k}: ${value}`, ""]),
  ].join("\n");
}

/** 描いた図。描けなければ断りの文を名指して落とす */
function render(diagram: Json | Source, lang: Lang = "ja", width?: number): Rendered {
  let rendered: Rendered | undefined;
  let refusal = "";
  try {
    rendered = draw("renderDiagram")(diagram, { lang, ...(width === undefined ? {} : { width }) });
  } catch (error) {
    refusal = String(error);
  }
  expect(refusal, "流れの帯の見た目の量の図を描けない").toBe("");
  return rendered as Rendered;
}

/** 記法を読んだ原本。読めなければ誤りを名指して落とす */
function parsed(text: string, lang: Lang, where: string): Source {
  const read = api("parseNotation")(text, { lang });
  expect(read.ok, `${where} が読めない: ${read.ok ? "" : JSON.stringify(read.errors)}`).toBe(true);
  return (read.ok ? read.diagram : { kind: "", title: "", steps: [] }) as unknown as Source;
}

/** 見本の原本。見本の file が無ければ名指して落とし、`undefined` を返す */
function sample(lang: Lang): Source | undefined {
  const text = fileText(sampleFile(lang));
  expect(text, `${sampleFile(lang)} が packages/dragon/examples に無い`).toBeDefined();
  return text === undefined ? undefined : parsed(text, lang, sampleFile(lang));
}

/** 描いた図の部品。全て返す */
const partsOf = (motion: Motion, selector: string): Element[] => [...motion.doc.querySelectorAll(selector)];

/** 時刻 `t` に見えている (濃さが 0.9 を超える) 部品 */
const shownAt = (motion: Motion, selector: string, t: number): Element[] => partsOf(motion, selector).filter((el) => motion.opacity(el, t) > 0.9);

/** 時刻 `t` に見えている部品の字 */
const textsAt = (motion: Motion, selector: string, t: number): string[] => shownAt(motion, selector, t).map((el) => el.textContent ?? "");

/** 部品を 1 つ。無ければ落とす */
function one(motion: Motion, selector: string, where: string): Element {
  const el = motion.doc.querySelector(selector);
  expect(el, `${where} に ${selector} が無い`).not.toBeNull();
  return el as Element;
}

/** 部品の数の属性 */
const num = (el: Element, name: string): number => Number(el.getAttribute(name));

/** 柱の四角 (縮める前) */
const columnRect = (el: Element): Rect => ({ x: num(el, "x"), y: num(el, "y"), w: num(el, "width"), h: num(el, "height") });

/** 柱の、時刻 `t` の縦の縮み (0 から 1) */
const columnScaleAt = (motion: Motion, el: Element, t: number): number => motion.value(el, "transform", t)?.[0] ?? Number.NaN;

/**
 * 帯の形 (`d`) の最初の点と最後の点と、点を全て囲む四角。`M`、`L`、`C`、`A`、`H`、`V`、`Z` の絶対の形を読む。
 * 円弧は 4 分の 1 までの弧だけを描くので、端の点を囲めば弧も入る
 */
function shapeOf(d: string): { first: [number, number]; last: [number, number]; box: Rect } {
  const tokens = [...d.matchAll(/[MLCAHVZ]|-?[\d.]+(?:e-?\d+)?/giu)].map((m) => m[0]);
  const points: [number, number][] = [];
  let at: [number, number] = [0, 0];
  let command = "";
  const take = (): number => Number(tokens.shift());
  while (tokens.length > 0) {
    if (/^[A-Z]$/iu.test(tokens[0] ?? "")) command = tokens.shift() as string;
    if (command === "Z") continue;
    if (command === "M" || command === "L") at = [take(), take()];
    else if (command === "H") at = [take(), at[1]];
    else if (command === "V") at = [at[0], take()];
    else if (command === "C") {
      points.push([take(), take()], [take(), take()]);
      at = [take(), take()];
    } else if (command === "A") {
      for (let k = 0; k < 5; k++) take();
      at = [take(), take()];
    } else break;
    points.push(at);
  }
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  return { first: points[0] ?? [Number.NaN, Number.NaN], last: points.at(-1) ?? [Number.NaN, Number.NaN], box };
}

/** 帯の左の端の太さ。最初の点 (上の縁) から最後の点 (下の縁) まで */
const thicknessOf = (band: Element): number => {
  const { first, last } = shapeOf(band.getAttribute("d") ?? "");
  return last[1] - first[1];
};

/** 落ちる丸の塊の幅。中の丸の左端から右端まで。丸を包む部品の `scale` を掛ける */
function dropWidth(drop: Element): number {
  const circles = [...drop.querySelectorAll("circle")];
  expect(circles.length, "落ちる丸の塊に丸 (circle) が無い").toBeGreaterThan(0);
  const spans = circles.map((c) => {
    let k = 1;
    for (let e: Element | null = c.parentElement; e && e !== drop.parentElement; e = e.parentElement) {
      const s = /scale\(([\d.]+)/u.exec(e.getAttribute("transform") ?? "")?.[1];
      if (s !== undefined) k *= Number(s);
    }
    return [(num(c, "cx") - num(c, "r")) * k, (num(c, "cx") + num(c, "r")) * k] as const;
  });
  return Math.max(...spans.map((s) => s[1])) - Math.min(...spans.map((s) => s[0]));
}

/** 段 `s` の止め絵の時刻 */
const still = (motion: Motion, s: number): number => motion.rendered.timeline.stills[s] ?? Number.NaN;

/** 記法の行の、注釈と空の行を除いた並び */
const codeLines = (text: string): string[] =>
  text
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line !== "" && !line.trimStart().startsWith("//"));

/** 原本の項目と段と段ごとの `set` の数 */
const outlineOf = (d: Source): Record<string, unknown> => ({
  kind: d.kind,
  shape: d.chart?.shape,
  items: (d.chart?.items ?? []).map((i) => i.id),
  steps: d.steps.length,
  sets: d.steps.map((step) => step.events.filter((e) => e.type === "set").length),
});

/** 誤りの最初の 1 件 */
function firstError(text: string, lang: Lang): LineError | undefined {
  const read = api("parseNotation")(text, { lang });
  return read.ok ? undefined : read.errors[0];
}

/** 3 桁ごとに `,` で区切った数 */
const shown = (value: number): string => value.toLocaleString("en-US");

beforeAll(async () => {
  LATER_EXAMPLES.start();
  for (let i = 0; i < 400 && LATER_EXAMPLES.state().status === "loading"; i += 1) await new Promise((resolve) => setTimeout(resolve, 25));
  expect(LATER_EXAMPLES.state().status, "見本帳の後から読む見本の塊が届かない").toBe("ready");
});

describe("流れの帯の見た目の原本の JSON (#3636)", () => {
  it("schema-accepts-stream-look", () => {
    const validate = api("validateDiagram");
    for (const summary of [true, false]) {
      const checked = validate(smallStream(summary));
      expect(checked.ok, `流れの帯の見た目の最小の量の図が検査で落ちる: ${JSON.stringify(checked.ok ? [] : checked.errors)}`).toBe(true);
    }
    // ほかの綴りの見た目は、今どおり見た目の欄を指して断る
    expect(pointers(validate(smallStream(true, "streams"))), "流れの帯のほかの綴りの見た目の誤りの場所").toContain("/chart/shape");
    // 見本の記法から作った原本も検査を通る
    for (const lang of LANGS) {
      const source = sample(lang);
      if (!source) continue;
      const checked = validate(source);
      expect(checked.ok, `${sampleFile(lang)} の原本が検査で落ちる: ${JSON.stringify(checked.ok ? [] : checked.errors)}`).toBe(true);
    }
  });
});

describe("流れの帯の見た目の記法 (#3636)", () => {
  it("stream-roundtrip-keeps-notation", () => {
    const parse = api("parseNotation");
    const print = api("printNotation");
    for (const lang of LANGS) {
      const file = sampleFile(lang);
      const text = fileText(file);
      expect(text, `${file} が packages/dragon/examples に無い`).toBeDefined();
      if (text === undefined) continue;
      const first = parse(text, { lang });
      expect(first.ok, `${file} が読めない: ${first.ok ? "" : JSON.stringify(first.errors)}`).toBe(true);
      if (!first.ok) continue;
      expect((first.diagram as unknown as Source).chart?.shape, `${file} の見た目`).toBe("stream");
      // 書き戻すと、注釈の行のほかは書いた記法と同じ行に戻り、読み直すと同じ原本になる
      const printed = print(first.diagram);
      expect(codeLines(printed), `${file} を書き戻した記法が書いた記法と違う`).toEqual(codeLines(text));
      expect(codeLines(printed)[0], `${file} を書き戻した頭の行`).toMatch(/^chart .+ \[shape: stream\]$/u);
      const second = parse(printed, { lang });
      expect(second.ok ? second.diagram : undefined, `${file} を往復した原本が最初と違う`).toEqual(first.diagram);
    }
  });

  it("stream-rejects-a-rising-value", () => {
    const parse = api("parseNotation");
    // 誤りの文は書き手の名札をそのまま引くので、英語の文を確かめるこの検査の名札と名前は英字にする
    const head = ["chart Small stream [shape: stream]", "item a as A", "item b as B"];
    const at = (line: string, token: string): number => line.lastIndexOf(token);
    // 記法の行と、誤りの行 (0 から数える) と、その行の中の誤りを指す語の位置 (0 から数える)
    const cases: [string, string[], number, number][] = [
      ["同じ段で前の項目より大きい値", [...head, "step One", "  say Rises.", "  set a: 10", "  set b: 20"], 6, at("  set b: 20", "20")],
      ["前の項目を後の段で後の項目より小さくする値", [...head, "step One", "  say Even.", "  set a: 10", "  set b: 8", "step Two", "  say Shrinks.", "  set a: 5"], 9, at("  set a: 5", "5")],
      ["前の項目を書く前の値", [...head, "step One", "  say Early.", "  set b: 3"], 5, at("  set b: 3", "3")],
      // 値を書かないまま終わる項目は柱に現れないので、宣言した行の名札を指して断る
      ["値を書かない項目", [...head, "item c as C", "step One", "  say Two.", "  set a: 10", "  set b: 8"], 3, at("item c as C", "c ")],
    ];
    for (const [name, lines, row, column] of cases) {
      const want = { line: row + 1, column: column + 1 };
      for (const lang of LANGS) {
        const read = parse(lines.join("\n"), { lang });
        const first: LineError | undefined = read.ok ? undefined : read.errors[0];
        expect(first && { line: first.line, column: first.column }, `${name} の誤りの行と列 (${lang}): ${first?.message ?? "誤りにならない"}`).toEqual(want);
        expect(first?.message ?? "", `${name} の誤りの文 (${lang}) が流れの帯の見た目を名指さない`).toContain("shape: stream");
        expect(KANA.test(first?.message ?? ""), `${name} の誤りの文の言葉 (${lang}): ${first?.message}`).toBe(lang === "ja");
      }
    }
    // 同じ段の中で書く順は問わず、前の項目と同じ値は流れの帯のまま読む
    for (const [name, lines] of [
      ["同じ段で後の項目を先に書いた値", [...head, "step One", "  say Order.", "  set b: 5", "  set a: 10"]],
      ["前の項目と同じ値", [...head, "step One", "  say Same.", "  set a: 10", "  set b: 10"]],
    ] as const) {
      const read = parse(lines.join("\n"));
      expect(read.ok, `${name} が読めない: ${read.ok ? "" : JSON.stringify(read.errors)}`).toBe(true);
    }

    // 原本の JSON も、検査が値の欄を指して流れの帯の見た目を名指す日本語と英語の文で断り、描く処理は図を作らずに断る
    const validate = api("validateDiagram");
    const rising = smallStream();
    ((rising as { steps: { events: Json[] }[] }).steps[0] as { events: Json[] }).events.push(setEvent("b", 20000));
    for (const lang of LANGS) {
      const checked = validate(rising, { lang });
      expect(pointers(checked), `前の項目より大きい値の原本の誤りの場所 (${lang})`).toContain("/steps/0/events/1/value");
      const messages = checked.ok ? [] : checked.errors.filter((e) => e.pointer === "/steps/0/events/1/value").map((e) => e.message);
      expect(messages.length, `前の項目より大きい値の原本の誤りの文 (${lang})`).toBeGreaterThan(0);
      for (const message of messages) {
        expect(message, `前の項目より大きい値の原本の誤りの文 (${lang}) が流れの帯の見た目を名指さない`).toContain("shape: stream");
        expect(KANA.test(message), `前の項目より大きい値の原本の誤りの文の言葉 (${lang}): ${message}`).toBe(lang === "ja");
      }
      let refused = "";
      try {
        draw("renderDiagram")(rising, { lang });
      } catch (error) {
        refused = String(error);
      }
      expect(refused, `前の項目より大きい値の原本を描いてしまう (${lang})`).not.toBe("");
    }
  });

  it("stream-rejects-misused-words", () => {
    const chart = (shape: string, last: string): string => [`chart Steps [shape: ${shape}]`, "", "item a as A", "item b as B", "", "step One", "  say Start.", "  set a: 10", "  set b: 5", last, ""].join("\n");
    // set none の行 (1 から数えて 10 行目)
    const noneLine = 10;
    for (const lang of LANGS) {
      // set none は、宣言していない項目 (ghost) と同じ行と同じ文で、漏斗と同じく断る
      const none = firstError(chart("stream", "  set none: 3"), lang);
      const ghost = firstError(chart("stream", "  set ghost: 3"), lang);
      expect(none?.line, `流れの帯 (${lang}) の set none の誤りの行: ${none?.message ?? "誤りにならない"}`).toBe(noneLine);
      expect(none && { line: none.line, message: none.message.replaceAll("none", "ghost") }, `流れの帯 (${lang}) の set none の断り方が宣言していない項目と違う`).toEqual(ghost && { line: ghost.line, message: ghost.message });
      expect(KANA.test(none?.message ?? ""), `流れの帯 (${lang}) の set none の誤りの文の言葉: ${none?.message}`).toBe(lang === "ja");
      // unit は点で数える見た目だけに書ける。漏斗と同じ文で頭の行を指して断る
      const unit = firstError(chart("stream, unit: 10", "  set b: 4"), lang);
      const funnel = firstError(chart("funnel, unit: 10", "  set b: 4"), lang);
      expect(unit?.line, `流れの帯 (${lang}) の unit の誤りの行: ${unit?.message ?? "誤りにならない"}`).toBe(1);
      expect(unit?.message ?? "", `流れの帯 (${lang}) の unit の誤りの文が unit を名指さない`).toContain("unit");
      expect(unit?.message, `流れの帯 (${lang}) の unit の誤りの文が漏斗と違う`).toBe(funnel?.message);
      expect(KANA.test(unit?.message ?? ""), `流れの帯 (${lang}) の unit の誤りの文の言葉: ${unit?.message}`).toBe(lang === "ja");
    }
    // none は流れの帯の見た目でも、漏斗と同じく項目の名札にできる
    const named = ["chart Steps [shape: stream]", "", "item none as None", "", "step One", "  say Start.", "  set none: 10", ""].join("\n");
    expect(firstError(named, "en"), "流れの帯で none を項目の名札にした図が断られる").toBeUndefined();
  });

  it("stream-stays-a-plain-label-in-other-kinds", () => {
    const parse = api("parseNotation");
    const print = api("printNotation");
    const texts: [string, string][] = [
      ...(["sequence", "architecture"] as const).map((kind): [string, string] => [kind, [`${kind} 流れの名札`, "box stream as 流れ", "box db", "step 送る", "  say 送る。", "  stream -> db: 送る"].join("\n")]),
      ["量の図の項目", ["chart 流れの名札 [shape: bar]", "item stream as 流れ", "item rest as 残り", "step 量", "  say 量を見る。", "  set stream: 3", "  set rest: 5"].join("\n")],
    ];
    for (const [where, text] of texts) {
      const first = parse(text);
      expect(first.ok, `${where} で stream を名札にした図が読めない: ${first.ok ? "" : JSON.stringify(first.errors)}`).toBe(true);
      if (!first.ok) continue;
      const diagram = first.diagram as unknown as { blocks?: { box?: { id: string }[] }; chart?: { items: { id: string }[] } };
      expect([...(diagram.blocks?.box ?? []), ...(diagram.chart?.items ?? [])].map((b) => b.id), `${where} の名札`).toContain("stream");
      const second = parse(print(first.diagram));
      expect(second.ok ? second.diagram : undefined, `${where} で stream を名札にした図を往復した原本が最初と違う`).toEqual(first.diagram);
    }
  });
});

describe("流れの帯の見た目の描き方 (#3636)", () => {
  it("stream-columns-follow-the-values", () => {
    const cases: { where: string; source: Source }[] = [{ where: "最小の流れの帯", source: smallStream() as unknown as Source }];
    const app = sample("ja");
    if (app) cases.push({ where: SAMPLE, source: app });
    for (const { where, source } of cases) {
      expect(source.chart?.shape, `${where} の見た目`).toBe("stream");
      const motion = motionFrom(render(source));
      const items = source.chart?.items ?? [];
      // 項目を宣言した順に左から右へ、同じ幅の柱で並べる
      const columns = items.map((item) => one(motion, `[data-chart-column="${item.id}"]`, where));
      columns.forEach((col, k) => {
        if (k === 0) return;
        const left = columnRect(columns[k - 1] as Element);
        const rect = columnRect(col);
        expect(rect.x, `${where} の ${items[k]?.id} の柱が前の項目の柱より右に無い`).toBeGreaterThan(left.x + left.w);
        expect(rect.w, `${where} の ${items[k]?.id} の柱の幅が前の項目の柱と違う`).toBeCloseTo(left.w, 1);
      });
      // 柱の高さは、その段の値を最初の項目の値で割った割合。値を書く前の段は柱が見えない
      const now = new Map<string, number>();
      source.steps.forEach((step, s) => {
        for (const e of step.events) if (e.type === "set" && e.item !== undefined) now.set(e.item, e.value ?? 0);
        const t = still(motion, s);
        const first = now.get(items[0]?.id ?? "") ?? 0;
        expect(first, `${where} の段 ${s + 1} の最初の項目の値`).toBeGreaterThan(0);
        items.forEach((item, k) => {
          const col = columns[k] as Element;
          if (!now.has(item.id)) {
            expect(motion.opacity(col, t), `${where} の段 ${s + 1} の止め絵で、まだ書いていない ${item.id} の柱が見える`).toBeLessThan(0.1);
            return;
          }
          expect(motion.opacity(col, t), `${where} の段 ${s + 1} の止め絵で ${item.id} の柱が見えない`).toBeGreaterThan(0.9);
          expect(columnScaleAt(motion, col, t), `${where} の段 ${s + 1} の止め絵の ${item.id} の柱の高さの割合`).toBeCloseTo((now.get(item.id) ?? 0) / first, 2);
        });
      });
    }
  });

  it("stream-bands-show-who-stayed-and-left", () => {
    for (const lang of LANGS) {
      const motion = motionFrom(render(smallStream(), lang));
      const where = `最小の流れの帯 (${lang})`;
      const col = (id: string): Element => one(motion, `[data-chart-column="${id}"]`, where);
      const full = columnRect(col("a"));
      // 段 1 は甲の柱だけが出ていて、乙の柱と帯と字はまだ出ない
      const t0 = still(motion, 0);
      expect(motion.opacity(col("a"), t0), `${where} の段 1 の止め絵で甲の柱が見えない`).toBeGreaterThan(0.9);
      expect(motion.opacity(col("b"), t0), `${where} の段 1 の止め絵で、まだ書いていない乙の柱が見える`).toBeLessThan(0.1);
      for (const selector of ['[data-chart-stay="b"]', '[data-chart-leave="b"]', '[data-chart-left="b"]', '[data-chart-rate="b"]']) {
        expect(shownAt(motion, selector, t0), `${where} の段 1 の止め絵で、まだ書いていない乙の ${selector} が見える`).toEqual([]);
      }
      // 乙と丙は、set を書いた段で、前の柱から残った数の太さの帯が流れ込み、去った数の太さの帯が下へ落ちて、去った数と割合を出す
      const cases = [
        { id: "b", from: "a", step: 1, stay: 0.4, gone: 0.6, left: "7,200", rate: "40%" },
        { id: "c", from: "b", step: 2, stay: 0.1, gone: 0.3, left: "3,600", rate: "25%" },
      ];
      const bottoms: number[] = [];
      for (const { id, from, step, stay, gone, left, rate } of cases) {
        const t = still(motion, step);
        const at = `${where} の段 ${step + 1} の ${id}`;
        expect(motion.opacity(col(id), t), `${at} の柱が見えない`).toBeGreaterThan(0.9);
        const before = columnRect(col(from));
        const here = columnRect(col(id));
        const stays = shownAt(motion, `[data-chart-stay="${id}"]`, t);
        expect(stays.length, `${at} の残った人の帯の数`).toBe(1);
        const stayBand = stays[0];
        if (stayBand) {
          const { box } = shapeOf(stayBand.getAttribute("d") ?? "");
          expect(box.x, `${at} の残った人の帯が前の柱の右の縁から出ない`).toBeCloseTo(before.x + before.w, 0);
          expect(box.x + box.w, `${at} の残った人の帯が今の柱の左の縁へ着かない`).toBeCloseTo(here.x, 0);
          expect(thicknessOf(stayBand) / full.h, `${at} の残った人の帯の太さが残った数に合わない`).toBeCloseTo(stay, 2);
        }
        const leaves = shownAt(motion, `[data-chart-leave="${id}"]`, t);
        expect(leaves.length, `${at} の去った人の帯の数`).toBe(1);
        const leaveBand = leaves[0];
        if (leaveBand) {
          const { box } = shapeOf(leaveBand.getAttribute("d") ?? "");
          expect(box.x, `${at} の去った人の帯が前の柱の右の縁から出ない`).toBeCloseTo(before.x + before.w, 0);
          expect(thicknessOf(leaveBand) / full.h, `${at} の去った人の帯の太さが去った数に合わない`).toBeCloseTo(gone, 2);
          // 去った人の帯は下へ曲がり、最初の柱の下の縁より下まで落ちる
          expect(box.y + box.h, `${at} の去った人の帯が柱の下へ落ちない`).toBeGreaterThan(full.y + full.h);
          bottoms.push(box.y + box.h);
          // 去った数は落ちた帯の下に出す
          for (const label of shownAt(motion, `[data-chart-left="${id}"]`, t)) expect(num(label, "y"), `${at} の去った数が帯の下に無い`).toBeGreaterThan(box.y + box.h);
        }
        const lefts = textsAt(motion, `[data-chart-left="${id}"]`, t).join(" ");
        expect(lefts, `${at} の去った数`).toContain(left);
        expect(lefts, `${at} の去った数の言葉`).toContain(LEFT_WORD[lang]);
        expect(textsAt(motion, `[data-chart-rate="${id}"]`, t), `${at} の前の項目に対する割合`).toEqual([rate]);
      }
      // 去った人の帯はどれも同じ高さまで落ちる
      for (const bottom of bottoms) expect(bottom, `${where} の去った人の帯の落ちる先が揃わない`).toBeCloseTo(bottoms[0] ?? 0, 1);
    }
  });

  it("stream-shows-the-overall-rate", () => {
    for (const lang of LANGS) {
      // 値を書かない振り返りの段を最後に置いた図と、最後の項目を書いた段で終わる図
      for (const summary of [true, false]) {
        const motion = motionFrom(render(smallStream(summary), lang));
        const { stills } = motion.rendered.timeline;
        const last = stills.length - 1;
        const where = `${lang} の${summary ? "振り返りの段で終わる" : "最後の項目の段で終わる"}図`;
        expect(shownAt(motion, "[data-chart-total]", stills[last - 1] ?? 0), `${where} の最後より前の段で、残った割合が見える`).toEqual([]);
        const t = stills[last] ?? 0;
        expect(textsAt(motion, '[data-chart-total="rate"]', t), `${where} の最後の段の、甲のうち丙まで残った割合`).toEqual(["10%"]);
        expect(textsAt(motion, '[data-chart-total="name"]', t), `${where} の最後の段の、残った割合の言葉`).toEqual([TOTAL_WORD[lang]]);
      }
    }
  });

  it("stream-drops-fit-in-the-band", () => {
    // 見本の 8 段と、最小の 3 段と、去った数が最初の項目の 0.1% しか無い細い帯
    const thin: Json = {
      ...(smallStream(false) as { [key: string]: Json }),
      steps: [
        { title: "一", body: "甲に10,000が来る。", events: [setEvent("a", 10000)] },
        { title: "二", body: "乙へ9,990が進む。", events: [setEvent("b", 9990)] },
        { title: "三", body: "丙へ9,000が進む。", events: [setEvent("c", 9000)] },
      ],
    };
    const cases: [string, Json | Source][] = [
      ["最小の流れの帯", smallStream()],
      ["細い帯の流れの帯", thin],
    ];
    const app = sample("ja");
    if (app) cases.push([SAMPLE, app]);
    for (const [where, source] of cases) {
      const motion = motionFrom(render(source));
      const leaves = partsOf(motion, "[data-chart-leave]");
      expect(leaves.length, `${where} に去った人の帯が無い`).toBeGreaterThan(0);
      for (const leave of leaves) {
        const id = leave.getAttribute("data-chart-leave") ?? "";
        const drops = partsOf(motion, `[data-chart-drop="${id}"]`);
        expect(drops.length, `${where} の ${id} の去った人の帯に落ちる丸が無い`).toBeGreaterThan(0);
        const thick = thicknessOf(leave);
        for (const drop of drops) {
          // 落ちる丸は、どの段でも帯の太さより幅が狭い
          expect(dropWidth(drop), `${where} の ${id} の落ちる丸の幅が帯の太さ ${thick.toFixed(1)} 以上`).toBeLessThan(thick);
        }
      }
    }
  });

  it("stream-wraps-names-and-left-counts", () => {
    /** 時刻 `t` に見えている、項目 `id` の名前の行 */
    const nameLines = (motion: Motion, id: string, t: number): string[] => textsAt(motion, `[data-chart-name="${id}"]`, t);
    /** 名前と去った数の字の class と、字の大きさを直に書いていないか */
    const styles = (motion: Motion): string[] =>
      [...partsOf(motion, "[data-chart-name]"), ...partsOf(motion, "[data-chart-left]")].map((el) => {
        expect(`${el.getAttribute("font-size") ?? ""}${/font-size|font:/u.test(el.getAttribute("style") ?? "") ? "style" : ""}`, "名前か去った数の字に字の大きさを直に書いた").toBe("");
        return `${el.hasAttribute("data-chart-name") ? "name" : "left"}:${(el.getAttribute("class") ?? "").replace(" dg-a", "")}`;
      });
    for (const lang of LANGS) {
      // 4 段の名前は柱の間に収まるので、名前も去った数も 1 行のまま置く
      const short = parsed(shortStream(lang), lang, `4 段の流れの帯 (${lang})`);
      const shortMotion = motionFrom(render(short, lang));
      const shortLast = still(shortMotion, short.steps.length - 1);
      for (const item of short.chart?.items ?? []) {
        expect(nameLines(shortMotion, item.id, shortLast), `4 段の流れの帯 (${lang}) の ${item.id} の名前の行`).toEqual([item.name]);
      }
      for (const id of ["s1", "s2", "s3"]) {
        const lefts = textsAt(shortMotion, `[data-chart-left="${id}"]`, shortLast);
        expect(lefts.length, `4 段の流れの帯 (${lang}) の ${id} の去った数の行の数`).toBe(1);
        expect(lefts[0] ?? "", `4 段の流れの帯 (${lang}) の ${id} の去った数`).toContain(LEFT_WORD[lang]);
      }
      // 8 段の見本は、柱の間に収まらない名前を 2 行に折り、収まる名前は 1 行のまま置き、去った数を数と言葉の 2 行に分ける
      const app = sample(lang);
      if (!app) continue;
      const motion = motionFrom(render(app, lang));
      const last = still(motion, app.steps.length - 1);
      const items = app.chart?.items ?? [];
      const nameOf = (id: string): string => items.find((item) => item.id === id)?.name ?? "";
      for (const id of ["setup", "week"]) {
        const lines = nameLines(motion, id, last);
        expect(lines.length, `${SAMPLE} (${lang}) の ${id} の名前 ${nameOf(id)} が 2 行に折れていない: ${lines.join(" / ")}`).toBe(2);
        expect(lines.join(lang === "ja" ? "" : " "), `${SAMPLE} (${lang}) の ${id} の 2 行の名前を繋いだ字`).toBe(nameOf(id));
      }
      for (const id of [lang === "ja" ? "signup" : "open", "pay"]) {
        expect(nameLines(motion, id, last), `${SAMPLE} (${lang}) の ${id} の柱の間に収まる名前が 1 行でない`).toEqual([nameOf(id)]);
      }
      APP.forEach(({ id, value }, k) => {
        if (k === 0) return;
        const lefts = textsAt(motion, `[data-chart-left="${id}"]`, last);
        expect(lefts, `${SAMPLE} (${lang}) の ${id} の去った数が数と言葉の 2 行に分かれていない`).toEqual([shown((APP[k - 1]?.value ?? 0) - value), LEFT_WORD[lang]]);
      });
      // 字の大きさは 4 段と 8 段で変えない。名前と去った数の字は同じ class で描き、大きさを直に書かない
      expect(new Set(styles(motion)), `${SAMPLE} (${lang}) の名前と去った数の字の class が 4 段の図と違う`).toEqual(new Set(styles(shortMotion)));
    }
  });
});

/** 寄って追う図で、段ごとに窓が止まった所を読む */
interface Followed {
  figure: SVGSVGElement;
  layout: Rendered["layout"];
  /** 段 `step` の窓の四角 (図の上の位置) と、中身の大きさの倍率 */
  windowAt(step: number): Rect & { scale: number };
  /** 部品の性質 `prop` の、時刻 `t` 秒の値 */
  value(el: Element, prop: string, t: number): number[] | undefined;
  stillAt(step: number): number;
}

const players: Player[] = [];

afterEach(() => {
  for (const player of players.splice(0)) player.destroy();
  document.body.innerHTML = "";
});

/** 枠の幅 `width` に、見せ方を書かない図を置く。見せ方は再生の部品が字の大きさで選ぶ */
function followed(diagram: Source, lang: Lang, width: number, where: string): Followed | undefined {
  const host = document.createElement("div");
  Object.defineProperty(host, "clientWidth", { value: width });
  document.body.appendChild(host);
  players.push(draw("mountDiagram")(host, diagram, { lang }));
  const svg = host.querySelector<SVGSVGElement>('svg[data-dragon="figure"]');
  expect(svg?.getAttribute("data-view"), `${where} を枠の幅 ${width} に置いた図が寄って追う窓にならない`).toBe("follow");
  if (!svg || svg.getAttribute("data-view") !== "follow") return undefined;
  const { layout, timeline } = draw("renderDiagram")(diagram, { lang });
  const value = sampler(svg.outerHTML, timeline.total);
  const clip = svg.querySelector('clipPath[id^="dg-vp-"] rect');
  const camera = svg.querySelector('g[clip-path^="url(#dg-vp-"] > g.dg-a');
  expect(clip, `${where} に窓を切り抜く四角が無い`).not.toBeNull();
  expect(camera, `${where} に窓の中身を動かす部品が無い`).not.toBeNull();
  const stillAt = (step: number): number => {
    const next = timeline.steps[step + 1];
    return (next ? next.start : timeline.last) - 0.05;
  };
  return {
    figure: svg,
    layout,
    value,
    stillAt,
    windowAt(step) {
      const [tx = 0, ty = 0, scale = 1] = (camera && value(camera, "transform", stillAt(step))) ?? [];
      return { x: -tx, y: -ty, w: Number(clip?.getAttribute("width")), h: Number(clip?.getAttribute("height")), scale };
    },
  };
}

describe("携帯の幅の流れの帯の見た目 (#3636)", () => {
  it("stream-follows-columns-at-phone-width", () => {
    for (const lang of LANGS) {
      const app = sample(lang);
      if (!app) continue;
      const where = `${SAMPLE} (${lang})`;
      // 枠の幅 390 を渡しても、広い幅と同じ並べ方で描き、柱と字を縮めない
      const wide = render(app, lang);
      const narrow = render(app, lang, 390);
      expect(narrow.layout, `${where} を幅 390 で並べ直した`).toEqual(wide.layout);
      expect(narrow.svg, `${where} を幅 390 で描いた図が広い幅の図と違う`).toBe(wide.svg);
      expect(draw("chooseView")(narrow, 390).mode, `${where} の幅 390 の見せ方`).toBe("follow");
      const view = followed(app, lang, 390, where);
      if (!view) continue;
      const { figure, layout } = view;
      const items = app.chart?.items ?? [];
      const column = (id: string): Rect => {
        const el = figure.querySelector(`[data-chart-column="${id}"]`);
        expect(el, `${where} の寄って追う窓に ${id} の柱が無い`).not.toBeNull();
        return el ? columnRect(el) : { x: Number.NaN, y: 0, w: 0, h: 0 };
      };
      const inside = (rect: Rect, win: Rect): boolean => rect.x >= win.x - 0.5 && rect.x + rect.w <= win.x + win.w + 0.5;
      app.steps.forEach((step, s) => {
        const win = view.windowAt(s);
        // 窓は図の高さの全部を原寸で見せ、横にだけ寄る
        expect(win.scale, `${where} の段 ${s + 1} の窓の中身の倍率`).toBeCloseTo(1, 3);
        expect(win.y, `${where} の段 ${s + 1} の窓が縦に寄った`).toBeCloseTo(0, 0);
        expect(win.h, `${where} の段 ${s + 1} の窓が図の高さを見せない`).toBeGreaterThanOrEqual(layout.height - 1);
        // 段で書いた項目の柱と、その前の項目の柱が窓に入る
        for (const e of step.events) {
          if (e.type !== "set") continue;
          const k = items.findIndex((item) => item.id === e.item);
          for (const id of [items[k - 1]?.id, items[k]?.id]) {
            if (id === undefined) continue;
            expect(inside(column(id), win), `${where} の段 ${s + 1} の窓 (x ${win.x.toFixed(1)}、幅 ${win.w}) に ${id} の柱が入らない`).toBe(true);
          }
        }
      });
      // 段を進むと、窓は柱を追って右へ寄る
      const xs = app.steps.map((_, s) => view.windowAt(s).x);
      expect(xs.at(-1) ?? 0, `${where} の窓が最後の段で右へ寄っていない`).toBeGreaterThan(xs[0] ?? 0);
      // 窓の外の全体図に、今見ている所の枠を窓と同じ動きで出す
      const vp = figure.querySelector(".dg-mm-vp");
      const world = figure.querySelector(".dg-mm-world");
      const bg = figure.querySelector(".dg-mm-bg");
      expect(vp, `${where} の全体図に今見ている所の枠が無い`).not.toBeNull();
      expect(world && bg, `${where} に全体図が無い`).toBeTruthy();
      if (!vp || !world || !bg) continue;
      const win0 = view.windowAt(0);
      expect(num(bg, "y") >= win0.h || num(bg, "x") >= win0.w, `${where} の全体図が窓に重なる`).toBe(true);
      const k = num(world, "width") / layout.width;
      app.steps.forEach((_, s) => {
        const x = view.value(vp, "transform", view.stillAt(s))?.[0] ?? Number.NaN;
        expect(x, `${where} の段 ${s + 1} の全体図の枠が窓と同じ所に無い`).toBeCloseTo(num(world, "x") + view.windowAt(s).x * k, 0);
      });
    }
  });
});

describe("流れの帯の見た目の見本 (#3636)", () => {
  it("stream-example-in-both-langs-has-no-breaks", () => {
    const sources: Partial<Record<Lang, Source>> = {};
    for (const lang of LANGS) {
      const file = sampleFile(lang);
      const text = fileText(file);
      expect(text, `${file} が packages/dragon/examples に無い`).toBeDefined();
      if (text === undefined) continue;
      // 見本の file の最初の注釈の行は見本帳が説明に出すので、作業の番号を書かない
      expect(text.split("\n")[0] ?? "", `${file} の最初の行`).toMatch(/^\/\/ /u);
      expect(/#\d+/u.test(text.split("\n")[0] ?? ""), `${file} の最初の注釈の行に作業の番号がある`).toBe(false);
      const source = parsed(text, lang, file);
      sources[lang] = source;
      expect(source.chart?.shape, `${file} の見た目`).toBe("stream");
      // 見本の項目と値は本人が決めた 8 段
      const values = new Map<string, number>();
      for (const step of source.steps) for (const e of step.events) if (e.type === "set" && e.item !== undefined) values.set(e.item, e.value ?? 0);
      expect((source.chart?.items ?? []).map((item) => ({ id: item.id, value: values.get(item.id) })), `${file} の項目と値`).toEqual(APP);
      // `dragon check --layout` と同じ形で、記法の誤りと、既定の幅と幅 390 で描いた崩れの知らせの行を返す
      const problems = checkText(file, text, "notation", lang, { layout: (step, said) => `段 ${step}: ${said}` }).map(problemLine);
      expect(problems, `${file} の崩れの知らせ`).toEqual([]);
      for (const width of [undefined, 390]) {
        expect(partsOf(motionFrom(render(source, lang, width)), "[data-chart-column]").length, `${file} を幅 ${width ?? "既定"} で描いた柱`).toBe(APP.length);
      }
    }
    if (sources.ja && sources.en) expect(outlineOf(sources.en), `${SAMPLE} の英語版の項目と段と段ごとの set の数が日本語版と違う`).toEqual(outlineOf(sources.ja));
    // 見本帳の見本の一覧に載り、量の図の頁に並ぶ
    expect(EXAMPLE_KEYS.includes(SAMPLE), `${SAMPLE} が見本の一覧 (EXAMPLE_KEYS) に無い`).toBe(true);
    expect(samplesOf("chart"), `見本帳の量の図の頁に ${SAMPLE} が無い`).toContain(SAMPLE);
    for (const lang of LANGS) {
      expect(exampleText(SAMPLE, lang), `見本帳の ${SAMPLE} の ${lang} の記法が見本の file と違う`).toBe((fileText(sampleFile(lang)) ?? "").trimEnd());
    }
  });

  it("stream-shelf-template-reads", () => {
    for (const lang of LANGS) {
      // 記法の早見の図の種類の行に、流れの帯の見た目の頭の行が在る
      const kinds = syntaxLines(lang).find((s) => s.id === "kind")?.lines ?? [];
      expect(
        kinds.some((line) => /^chart <[^>]+> \[shape: stream\]$/u.test(line)),
        `棚の記法の早見 (${lang}) に chart の流れの帯の見た目の頭の行が無い: ${kinds.join(" / ")}`,
      ).toBe(true);
      // 量の図の見本の束に流れの帯の見た目の見本が在り、誤り無く流れの帯の見た目の量の図として読める
      const group = sampleGroups(lang, true).find((g) => g.kind === "chart");
      expect(group, `棚の見本の束 (${lang}) に量の図の束が無い`).toBeDefined();
      const keys = group?.samples.map((s) => s.key) ?? [];
      expect(keys, `棚の量の図の束 (${lang}) に ${SAMPLE} が無い`).toContain(SAMPLE);
      if (!keys.includes(SAMPLE)) continue;
      expect(parsed(exampleText(SAMPLE, lang) ?? "", lang, `棚の雛形 ${SAMPLE} (${lang})`).chart?.shape, `棚の雛形 ${SAMPLE} (${lang}) の見た目`).toBe("stream");
    }
  });
});

describe("流れの帯の見た目の軽い入口 (#3636)", () => {
  it("stream-light-entry-draws-after-load-for", () => {
    const text = fileText(sampleFile("ja"));
    expect(text, `${sampleFile("ja")} が packages/dragon/examples に無い`).toBeDefined();
    const code = [
      `const texts = ${JSON.stringify([text ?? "", shortStream("en")])};`,
      "out.drawn = [];",
      "for (const text of texts) {",
      "  await light.loadFor(text);",
      "  const read = light.parseNotation(text);",
      "  if (!read.ok) { out.drawn.push({ ok: false, errors: read.errors }); continue; }",
      "  const drawn = light.renderDiagram(read.diagram);",
      "  const full = await import('@cardenelabs/dragon');",
      "  const again = full.parseNotation(text);",
      "  out.drawn.push({ ok: true, kind: drawn.layout.kind, columns: (drawn.svg.match(/data-chart-column=/g) ?? []).length, same: again.ok && full.renderDiagram(again.diagram).svg === drawn.svg });",
      "}",
      "console.log(JSON.stringify(out));",
    ].join("\n");
    const script = `const light = await import("@cardenelabs/dragon/light");\nconst out = {};\n${code}`;
    let stdout = "";
    let failure = "";
    try {
      stdout = execFileSync(process.execPath, ["--input-type=module", "-e", script], { cwd: PACKAGE, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    } catch (error) {
      failure = String((error as { stderr?: string }).stderr ?? error);
    }
    expect(failure, "軽い入口で流れの帯の見た目の図を読んで描く node が落ちる").toBe("");
    const out = JSON.parse(stdout.trim().split("\n").at(-1) ?? "{}") as { drawn?: { ok: boolean; errors?: unknown[]; kind?: string; columns?: number; same?: boolean }[] };
    expect(out.drawn?.length, "軽い入口で描いた図の数").toBe(2);
    (out.drawn ?? []).forEach((d, k) => {
      expect(d.ok, `軽い入口で loadFor を待った後に流れの帯の見た目の図 ${k + 1} を読めない: ${JSON.stringify(d.errors)}`).toBe(true);
      expect(d.kind, "軽い入口で描いた図の種類").toBe("chart");
      expect(d.columns, `軽い入口で描いた図 ${k + 1} の柱の数`).toBe(k === 0 ? APP.length : 4);
      expect(d.same, `軽い入口と既定の入口で描いた図 ${k + 1} が違う`).toBe(true);
    });
  });
});

describe("流れの帯の見た目の書き方の文書 (#3636)", () => {
  it("stream-docs-describe-the-look", () => {
    const extract = api("extractDiagrams");
    const parse = api("parseNotation");
    /** 流れの帯の見た目として読める dragon の囲みの数 */
    const streamFences = (text: string): number =>
      extract(text).filter((fence) => {
        const read = parse(fence.source);
        return read.ok && (read.diagram as unknown as Source).chart?.shape === "stream";
      }).length;
    for (const path of ["packages/dragon/README.md", "packages/dragon/examples/quick-start.md", "packages/dragon/examples/quick-start.en.md"]) {
      const text = repoText(path);
      expect(text, `${path} が無い`).not.toBe("");
      expect(/\[shape: stream\]/u.test(text), `${path} に [shape: stream] の書き方が無い`).toBe(true);
      expect(streamFences(text), `${path} に流れの帯の見た目として読める dragon の囲みが無い`).toBeGreaterThan(0);
    }
    // AI の skill の量の図の手引き
    const skill = repoText("plugins/dragon/skills/dragon/references/kinds/chart.md");
    expect(skill, "AI の skill の量の図の手引きが無い").not.toBe("");
    expect(/\[shape: stream\]/u.test(skill), "AI の skill の量の図の手引きに [shape: stream] の書き方が無い").toBe(true);
    expect(streamFences(skill), "AI の skill の量の図の手引きに流れの帯の見た目として読める dragon の囲みが無い").toBeGreaterThan(0);
    // 使い方の頁は節の本文 (content.ts)、節の記法の例 (docs/examples)、ブロックの段落 (gallery/docs.ts) から組む
    const content = repoText("apps/playground-spa/src/docs/content.ts");
    const sections = ["chart.dragon", "chart.en.dragon"].map((file) => repoText(`apps/playground-spa/src/docs/examples/${file}`));
    const blocks = join(PACKAGE, "src/blocks");
    const paragraphs = readdirSync(blocks).map((name) => repoText(`packages/dragon/src/blocks/${name}/gallery/docs.ts`));
    const page = [content, ...sections, ...paragraphs].join("\n");
    expect(/\[shape: stream\]/u.test(page), "使い方の頁に [shape: stream] の書き方が無い").toBe(true);
  });
});
