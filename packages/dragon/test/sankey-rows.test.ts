// @vitest-environment jsdom
/**
 * 量の行き先の図の段ごとの帯の見た目 (#3641)。
 *
 * 量の行き先の図 (`sankey`) の見た目に `[shape: rows]` を足す。今の帯の図と同じ `box` の行と段の中の `<出どころ> -> <行き先>: <量>` の線のまま、
 * 段ごとに図の幅いっぱいの帯を1行ずつ上から積み、各行をその段までの線で分かれた区画に分ける。区画の幅は出どころの無い箱の量の和に比べた量で決め、
 * 分かれた区画は出どころの区画の幅の内に、線を書いた順で左から置く。
 * その段で新しく分かれた区画と最後の行の区画は名前と量を書き、前の段から続いている区画は字を書かずに薄い帯だけにする。
 * 出どころの無い箱のまだ分けていない残りは、点線の枠を描かずに灰色の帯にし、`残り16時間` の形で残りの量を書く。
 * 上の行から下の行へ下りる帯と量の札は、その段で新しく分かれた区画にだけ引く。
 * 名前が区画に入らない時は、区画に量だけを書き (量も入らなければ字を書かず)、その行の帯の下に色の印と名前を並べる。
 * 見た目の元は step 2 で決めた案 (クローンの予想を採った)。
 *
 * 置き場所は描く部品が返す値で確かめる。行は `layout.rows` (区画は `sections`、帯の下の名前は `names`)、下りる帯は `layout.drops`、量の札の道は `layout.edges` に返る。
 * 部品は、行が `data-sankey-row`、区画が `data-sankey-section` (種類は `data-sankey-kind`)、残りが `data-sankey-rest`、下りる帯が `data-sankey-drop` を持つ。
 * 行の見え方は描いた SVG の keyframes を jsdom で読み、各段の止め絵の時刻で確かめる。
 * 見本の file と段ごとの帯の見た目がまだ無い間も、この file を読み込んだ所で落とさず、無い物を名指して落とす。
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { api, type Json, type LineError, pointers } from "./diagram-support";
import { motionFrom } from "./motion-support";
import { draw, type Rect, type Rendered } from "./render-support";
import { carrierHalf } from "../src/layout/scene";
import { SANKEY_ROWS } from "../src/look/sankey";
import { describeBreak, diagramBreaks } from "../src/render/layout-check";
import "../src/kinds/basics";
import "../src/kind-use/sankey";

const ROOT = process.cwd();
const EXAMPLES = join(ROOT, "packages/dragon/examples");
const LANGS = ["ja", "en"] as const;
type Lang = (typeof LANGS)[number];

/** 段ごとの帯の見た目の見本。1日24時間の使い方 */
const SAMPLE = "day-hours";

/** 仮名と漢字 */
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;

/** 携帯の幅 */
const PHONE = 390;

interface Source {
  kind: string;
  title: string;
  sankey?: { shape?: string };
  blocks: { box?: { id: string; name: string; color?: string }[] };
  steps: {
    title: string;
    body?: string;
    events: { type: string; from?: string; to?: string; label?: string }[];
  }[];
}

/** 字の置き場所。`rect` は字の四角 */
interface RowText {
  text: string;
  x: number;
  y: number;
  rect: Rect;
}

/**
 * 行の区画。`id` は区画の名札で、箱の区画は箱の名札、残りは `rest:<出どころの無い箱の名札>`。`box` は区画が表す箱。
 * `kind` は、その段で新しく分かれた区画 (`new`)、前の段から続いている区画 (`carried`)、出どころの無い箱のまだ分けていない残り (`rest`)。
 * `name` と `value` は区画の中に書く名前と量
 */
interface RowSection extends Rect {
  id: string;
  box: string;
  kind: "new" | "carried" | "rest";
  color: string;
  amount: number;
  name?: RowText;
  value?: RowText;
}

/** 帯の下に並べる名前。`mark` は色の印の四角 */
interface RowName {
  id: string;
  color: string;
  mark: Rect;
  name: RowText;
}

/** 段ごとの行。行の四角は図の幅いっぱいの帯 */
interface Row extends Rect {
  step: number;
  sections: RowSection[];
  names: RowName[];
}

/** 上の行から下の行へ下りる帯。`x` と `w` は下りる帯の幅、`y1` は上の行の下の縁、`y2` は下の行の上の縁 */
interface Drop {
  step: number;
  from: string;
  to: string;
  x: number;
  w: number;
  y1: number;
  y2: number;
}

interface RowsLayout {
  kind: string;
  arrangement?: string;
  width: number;
  height: number;
  rows?: Row[];
  drops?: Drop[];
  edges: { step: number; from: string; to: string; points: [number, number][] }[];
}

interface RowsRendered extends Omit<Rendered, "layout"> {
  layout: RowsLayout;
}

/** 見本の file の中身。無ければ `undefined` */
const fileText = (name: string): string | undefined => {
  const path = join(EXAMPLES, name);
  return existsSync(path) ? readFileSync(path, "utf8") : undefined;
};

const flow = (from: string, to: string, label: string): Json => ({
  type: "edge",
  from,
  to,
  label,
  carry: { kind: "envelope" },
});

/** 小さな図の箱。名札、名前、色 */
const SMALL_BOXES: [string, string, string][] = [
  ["day", "1日", "slate"],
  ["sleep", "寝る", "blue"],
  ["awake", "起きている", "amber"],
  ["work", "仕事", "violet"],
  ["home", "家のこと", "green"],
  ["move", "移動にかかる時間", "rose"],
];

/**
 * 1日24時間を、寝る時間と起きている時間に分け、起きている時間を仕事と家のことと移動に分ける小さな図。
 * 段 1 は線を持たず、段 2 で寝る時間を分けて残りを出し、段 3 で残りを起きている時間にし、段 4 で起きている時間を 3 つに分ける。
 * 移動の区画は狭く、名前が区画に入らない。`shape` を外すと、同じ箱と段の今の帯の図になる
 */
function smallRows(shape: string | null = "rows"): Json {
  return {
    version: 2,
    kind: "sankey",
    title: "小さな1日",
    ...(shape === null ? {} : { sankey: { shape } }),
    blocks: { box: SMALL_BOXES.map(([id, name, color]) => ({ id, name, color })) },
    steps: [
      { title: "1日", body: "1日は24時間。", events: [] },
      { title: "寝る", body: "8時間寝る。", events: [flow("day", "sleep", "8時間")] },
      {
        title: "起きている",
        body: "残りの16時間は起きている。",
        events: [flow("day", "awake", "16時間")],
      },
      {
        title: "分ける",
        body: "起きている時間を仕事と家のことと移動に分ける。",
        events: [
          flow("awake", "work", "8時間"),
          flow("awake", "home", "6時間"),
          flow("awake", "move", "2時間"),
        ],
      },
    ],
  };
}

/** 小さな図の書き戻した記法 */
const SMALL_TEXT = [
  "sankey 小さな1日 [shape: rows]",
  "",
  ...SMALL_BOXES.map(([id, name, color]) => `box ${id} as ${name} [color: ${color}]`),
  "",
  "step 1日",
  "  say 1日は24時間。",
  "",
  "step 寝る",
  "  say 8時間寝る。",
  "  day -> sleep: 8時間",
  "",
  "step 起きている",
  "  say 残りの16時間は起きている。",
  "  day -> awake: 16時間",
  "",
  "step 分ける",
  "  say 起きている時間を仕事と家のことと移動に分ける。",
  "  awake -> work: 8時間",
  "  awake -> home: 6時間",
  "  awake -> move: 2時間",
  "",
].join("\n");

/** MasteryOS が 1 行目から下りる札のはみ出しを見つけた見本 */
const MASTERY_ROWS_TEXT = `sankey Where study time goes [shape: rows]

box total as Study time
box read as Reading
box drill as Drills

step Split
  say Most time goes to drills.
  total -> drill: 70
  total -> read: 30
`;

/** 描いた図。描けなければ断りの文を名指して落とす */
function render(diagram: Json, lang: Lang = "ja", width?: number): RowsRendered {
  let rendered: Rendered | undefined;
  let refusal = "";
  try {
    rendered = draw("renderDiagram")(diagram, { lang, ...(width === undefined ? {} : { width }) });
  } catch (error) {
    refusal = String(error);
  }
  expect(refusal, "段ごとの帯の見た目の量の行き先の図を描けない").toBe("");
  return rendered as unknown as RowsRendered;
}

/** 記法を読んだ原本。読めなければ誤りを名指して落とす */
function parsed(text: string, lang: Lang, where: string): Source {
  const read = api("parseNotation")(text, { lang });
  expect(read.ok, `${where} が読めない: ${read.ok ? "" : JSON.stringify(read.errors)}`).toBe(true);
  return (read.ok
    ? read.diagram
    : { kind: "", title: "", blocks: {}, steps: [] }) as unknown as Source;
}

/** 段ごとの帯の行。段ごとの帯の見た目で並べていなければ落とす */
function rowsOf(rendered: RowsRendered, where: string): Row[] {
  const { layout } = rendered;
  expect(layout.arrangement, `${where} を段ごとの帯の見た目で並べていない`).toBe("rows");
  expect(layout.rows, `${where} に段ごとの行 (layout.rows) が無い`).toBeDefined();
  return layout.rows ?? [];
}

/** 四角 `inner` が四角 `outer` の中に在るか */
const inside = (inner: Rect, outer: Rect): boolean =>
  inner.x >= outer.x - 0.5 &&
  inner.y >= outer.y - 0.5 &&
  inner.x + inner.w <= outer.x + outer.w + 0.5 &&
  inner.y + inner.h <= outer.y + outer.h + 0.5;

/** 2 つの四角が重なるか */
const overlaps = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;

/**
 * 区画が受け持つ幅。隣の区画との間の真ん中で区切り、行の端の区画は行の端までを受け持つ。
 * 区画どうしの隙間は区画の描く四角に入れず、受け持つ幅で量と比べる
 */
function spansOf(row: Row): { id: string; left: number; right: number }[] {
  const { sections } = row;
  return sections.map((s, i) => {
    const prev = sections[i - 1];
    const next = sections[i + 1];
    return {
      id: s.id,
      left: prev ? (prev.x + prev.w + s.x) / 2 : row.x,
      right: next ? (s.x + s.w + next.x) / 2 : row.x + row.w,
    };
  });
}

/** 記法の行の、注釈と空の行を除いた並び */
const codeLines = (text: string): string[] =>
  text
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line !== "" && !line.trimStart().startsWith("//"));

/** 見本の記法と、描く原本 */
function samples(): { where: string; text: string; source: Source; lang: Lang }[] {
  return LANGS.flatMap((lang) => {
    const file = `${SAMPLE}${lang === "en" ? ".en" : ""}.dragon`;
    const text = fileText(file);
    expect(text, `${file} が packages/dragon/examples に無い`).toBeDefined();
    return text === undefined
      ? []
      : [{ where: file, text, source: parsed(text, lang, file), lang }];
  });
}

/** 見本に在る全ての量の行き先の図を、段ごとの帯の見た目で描く原本 */
function sankeySamples(): { where: string; source: Source; lang: Lang }[] {
  return readdirSync(EXAMPLES)
    .filter((file) => file.endsWith(".dragon"))
    .sort()
    .flatMap((file) => {
      const lang: Lang = file.endsWith(".en.dragon") ? "en" : "ja";
      const text = fileText(file);
      expect(text, `${file} が packages/dragon/examples に無い`).toBeDefined();
      if (text === undefined || !/^sankey /mu.test(text)) return [];
      const source = parsed(text, lang, file);
      return [{ where: file, source: { ...source, sankey: { ...source.sankey, shape: "rows" } }, lang }];
    });
}

describe("段ごとの帯の見た目の原本の JSON (#3641)", () => {
  it("schema-accepts-sankey-rows", () => {
    const validate = api("validateDiagram");
    const checked = validate(smallRows());
    expect(
      checked.ok,
      `段ごとの帯の見た目の原本が検査で落ちる: ${JSON.stringify(checked.ok ? [] : checked.errors)}`,
    ).toBe(true);
    // rows のほかの見た目は、根の sankey の欄を指して断る
    for (const shape of ["bars", "layers"]) {
      const wrong = validate(smallRows(shape));
      expect(wrong.ok, `量の行き先の図の見た目 ${shape} が検査を通る`).toBe(false);
      expect(
        pointers(wrong).some((p) => p.startsWith("/sankey")),
        `見た目 ${shape} の誤りの場所: ${pointers(wrong).join(", ")}`,
      ).toBe(true);
    }
    // 見本の記法から作った原本も検査を通る
    for (const { where, source } of samples()) {
      const sample = validate(source);
      expect(
        sample.ok,
        `${where} の原本が検査で落ちる: ${JSON.stringify(sample.ok ? [] : sample.errors)}`,
      ).toBe(true);
    }
  });
});

describe("段ごとの帯の見た目の記法 (#3641)", () => {
  it("sankey-rows-roundtrip-keeps-notation", () => {
    const parse = api("parseNotation");
    const print = api("printNotation");
    // 小さな図の記法は、読むと小さな図の原本になり、書き戻すと同じ記法に戻る
    const small = parse(SMALL_TEXT, { lang: "ja" });
    expect(
      small.ok,
      `小さな図の記法が読めない: ${small.ok ? "" : JSON.stringify(small.errors)}`,
    ).toBe(true);
    if (small.ok) {
      expect((small.diagram as unknown as Source).sankey?.shape, "小さな図の見た目").toBe("rows");
      expect(codeLines(print(small.diagram)), "小さな図を書き戻した記法が書いた記法と違う").toEqual(
        codeLines(SMALL_TEXT),
      );
    }
    const read = api("readDiagram")(smallRows());
    expect(read.ok, `小さな図の原本が読めない: ${read.ok ? "" : JSON.stringify(read.errors)}`).toBe(
      true,
    );
    if (read.ok) {
      const printed = print(read.diagram);
      expect(printed.split("\n")[0], "小さな図の原本を書き戻した頭の行").toBe(
        "sankey 小さな1日 [shape: rows]",
      );
      const again = parse(printed, { lang: "ja" });
      expect(
        again.ok ? again.diagram : undefined,
        `小さな図を往復した JSON が最初と違う\n${printed}`,
      ).toEqual(read.diagram);
    }
    for (const { where, text, source, lang } of samples()) {
      expect(source.sankey?.shape, `${where} の見た目`).toBe("rows");
      const printed = print(source);
      expect(codeLines(printed), `${where} を書き戻した記法が書いた記法と違う`).toEqual(
        codeLines(text),
      );
      expect(codeLines(printed)[0], `${where} を書き戻した頭の行`).toMatch(
        /^sankey .+ \[shape: rows\]$/u,
      );
      const second = parse(printed, { lang });
      expect(
        second.ok ? second.diagram : undefined,
        `${where} を往復した JSON が最初と違う`,
      ).toEqual(source);
    }
  });
});

describe("段ごとの帯の見た目の描き方 (#3641)", () => {
  it("sankey-rows-stack-one-row-per-step", () => {
    const rendered = render(smallRows());
    const rows = rowsOf(rendered, "小さな図");
    const steps = 4;
    expect(rows.length, "小さな図の行の数が段の数と違う").toBe(steps);
    const total = 24;
    rows.forEach((row, k) => {
      expect(row.step, `行 ${k + 1} の段`).toBe(k);
      // 行は図の幅いっぱいで、全ての行が同じ左右の端を持つ
      expect(row.x, `行 ${k + 1} の左の端が行 1 と違う`).toBeCloseTo(rows[0]?.x ?? -1, 1);
      expect(row.w, `行 ${k + 1} の幅が行 1 と違う`).toBeCloseTo(rows[0]?.w ?? -1, 1);
      expect(row.w, `行 ${k + 1} の幅が図の幅の 8 割に届かない`).toBeGreaterThan(
        rendered.layout.width * 0.8,
      );
      // 行は上から段の順に積み、重ならない
      const prev = rows[k - 1];
      if (prev)
        expect(row.y, `行 ${k + 1} が行 ${k} の下に無い`).toBeGreaterThanOrEqual(prev.y + prev.h);
      // 区画は行の中に左から並び、受け持つ幅は量を出どころの無い箱の量の和に比べた幅
      row.sections.forEach((s, i) => {
        expect(inside(s, row), `行 ${k + 1} の区画 ${s.id} が行の中に無い`).toBe(true);
        const next = row.sections[i + 1];
        if (next)
          expect(
            next.x,
            `行 ${k + 1} の区画 ${next.id} が ${s.id} の右に無い`,
          ).toBeGreaterThanOrEqual(s.x + s.w);
      });
      for (const span of spansOf(row)) {
        const s = row.sections.find((x) => x.id === span.id) as RowSection;
        expect(
          span.right - span.left,
          `行 ${k + 1} の区画 ${s.id} の受け持つ幅が量 ${s.amount} に比べた幅と違う`,
        ).toBeCloseTo((s.amount / total) * row.w, 0);
      }
    });
    // 各行の区画。段 2 で寝る時間を分けて残りを出し、段 3 で残りを起きている時間にし、段 4 で起きている時間を 3 つに分ける
    expect(
      rows.map((row) => row.sections.map((s) => s.id)),
      "行ごとの区画の並び",
    ).toEqual([
      ["day"],
      ["sleep", "rest:day"],
      ["sleep", "awake"],
      ["sleep", "work", "home", "move"],
    ]);
    // 分かれた区画は、上の行の出どころの区画の受け持つ幅の内に、線を書いた順で左から置く
    const parentSpan = spansOf(rows[2] as Row).find((s) => s.id === "awake");
    expect(parentSpan, "行 3 に起きている時間の区画が無い").toBeDefined();
    for (const span of spansOf(rows[3] as Row).filter((s) =>
      ["work", "home", "move"].includes(s.id),
    )) {
      expect(
        span.left,
        `行 4 の ${span.id} が起きている時間の区画の左の端より左に在る`,
      ).toBeGreaterThanOrEqual((parentSpan?.left ?? 0) - 0.5);
      expect(
        span.right,
        `行 4 の ${span.id} が起きている時間の区画の右の端より右に在る`,
      ).toBeLessThanOrEqual((parentSpan?.right ?? 0) + 0.5);
    }
    // 行は段を追って現れる。行 k は段 k の止め絵で見え、その前の段の止め絵では見えない
    const motion = motionFrom(rendered as unknown as Rendered);
    const { stills } = rendered.timeline;
    expect(motion.doc.querySelectorAll("[data-sankey-row]").length, "描いた行の部品の数").toBe(
      steps,
    );
    rows.forEach((_, k) => {
      const el = motion.doc.querySelector(`[data-sankey-row="${k}"]`);
      expect(el, `行 ${k + 1} の部品 (data-sankey-row="${k}") が無い`).not.toBeNull();
      if (!el) return;
      expect(
        motion.opacity(el, stills[k] ?? 0),
        `行 ${k + 1} が段 ${k + 1} の止め絵で見えない`,
      ).toBeGreaterThan(0.9);
      if (k > 0)
        expect(
          motion.opacity(el, stills[k - 1] ?? 0),
          `行 ${k + 1} が段 ${k} の止め絵で見える`,
        ).toBeLessThan(0.1);
    });
  });

  it("sankey-rows-carried-sections-stay-quiet", () => {
    for (const lang of LANGS) {
      const rendered = render(smallRows(), lang);
      const rows = rowsOf(rendered, `小さな図 (${lang})`);
      const names = new Map(SMALL_BOXES.map(([id, name]) => [id, name]));
      const labels = new Map([
        ["day", "24時間"],
        ["sleep", "8時間"],
        ["awake", "16時間"],
        ["work", "8時間"],
        ["home", "6時間"],
        ["move", "2時間"],
      ]);
      const last = rows.length - 1;
      rows.forEach((row, k) => {
        for (const s of row.sections) {
          if (s.kind === "rest") continue;
          const listed = row.names.some((n) => n.id === s.id);
          if (s.kind === "carried" && k < last) {
            // 続いている区画は、最後の行のほかでは字を書かない
            expect(
              s.name,
              `行 ${k + 1} の続いている区画 ${s.id} に名前を書く (${lang})`,
            ).toBeUndefined();
            expect(
              s.value,
              `行 ${k + 1} の続いている区画 ${s.id} に量を書く (${lang})`,
            ).toBeUndefined();
            expect(
              listed,
              `行 ${k + 1} の続いている区画 ${s.id} の名前を帯の下に並べる (${lang})`,
            ).toBe(false);
            continue;
          }
          // 新しく分かれた区画と最後の行の区画は、名前を区画の中か帯の下に書き、量を区画の中か帯の下に書く
          expect(
            s.name !== undefined || listed,
            `行 ${k + 1} の区画 ${s.id} の名前がどこにも無い (${lang})`,
          ).toBe(true);
          if (s.name) {
            expect(s.name.text, `行 ${k + 1} の区画 ${s.id} の名前 (${lang})`).toBe(
              names.get(s.box),
            );
            expect(
              inside(s.name.rect, s),
              `行 ${k + 1} の区画 ${s.id} の名前が区画からはみ出る (${lang})`,
            ).toBe(true);
          }
          if (s.value) {
            expect(s.value.text, `行 ${k + 1} の区画 ${s.id} の量 (${lang})`).toBe(
              labels.get(s.box),
            );
            expect(
              inside(s.value.rect, s),
              `行 ${k + 1} の区画 ${s.id} の量がはみ出る (${lang})`,
            ).toBe(true);
          } else {
            expect(listed, `行 ${k + 1} の区画 ${s.id} の量がどこにも無い (${lang})`).toBe(true);
          }
        }
      });
      // 描いた続いている区画 (最後の行のほか) は字の部品を持たない
      const motion = motionFrom(rendered as unknown as Rendered);
      for (let k = 0; k < last; k += 1) {
        const quiet = [
          ...motion.doc.querySelectorAll(`[data-sankey-row="${k}"] [data-sankey-kind="carried"]`),
        ];
        for (const el of quiet)
          expect(
            el.querySelectorAll("text").length,
            `行 ${k + 1} の続いている区画 ${el.getAttribute("data-sankey-section")} が字を描く (${lang})`,
          ).toBe(0);
      }
      expect(
        motion.doc.querySelectorAll('[data-sankey-row="2"] [data-sankey-kind="carried"]').length,
        `行 3 の続いている区画の部品の数 (${lang})`,
      ).toBe(1);
    }
  });

  it("sankey-rows-rest-is-a-gray-bar", () => {
    for (const [lang, want] of [
      ["ja", "残り16時間"],
      ["en", "16時間 left"],
    ] as const) {
      const rendered = render(smallRows(), lang);
      const rows = rowsOf(rendered, `小さな図 (${lang})`);
      // 残りは寝る時間を分けた段の行にだけ在り、灰色の帯に残りの量を書く
      const rests = rows.flatMap((row) =>
        row.sections.filter((s) => s.kind === "rest").map((s) => ({ row, s })),
      );
      expect(
        rests.map(({ row, s }) => `${row.step}:${s.id}`),
        `残りの区画の在る行 (${lang})`,
      ).toEqual(["1:rest:day"]);
      const rest = rests[0]?.s;
      if (!rest) continue;
      expect(rest.box, `残りの区画が表す箱 (${lang})`).toBe("day");
      expect(rest.color, `残りの区画の色 (${lang})`).toBe("slate");
      expect(rest.amount, `残りの区画の量 (${lang})`).toBe(16);
      expect(rest.value?.text, `残りの区画の字 (${lang})`).toBe(want);
      // 残りは点線の枠を描かない
      const motion = motionFrom(rendered as unknown as Rendered);
      const els = [...motion.doc.querySelectorAll("[data-sankey-rest]")];
      expect(els.length, `描いた残りの部品の数 (${lang})`).toBe(1);
      for (const el of els) {
        const dashed = [el, ...el.querySelectorAll("*")].some(
          (x) =>
            x.hasAttribute("stroke-dasharray") || /dasharray/u.test(x.getAttribute("style") ?? ""),
        );
        expect(dashed, `残りの部品が点線を描く (${lang})`).toBe(false);
        expect(el.textContent ?? "", `描いた残りの字 (${lang})`).toContain(want);
      }
    }
  });

  it("sankey-rows-drops-only-new-splits", () => {
    const rendered = render(smallRows());
    const rows = rowsOf(rendered, "小さな図");
    const drops = rendered.layout.drops ?? [];
    expect(rendered.layout.drops, "下りる帯 (layout.drops) が無い").toBeDefined();
    // 下りる帯は、2 行目からの各行で新しく分かれた区画にだけ引く
    const wanted = rows.flatMap((row, k) =>
      k === 0 ? [] : row.sections.filter((s) => s.kind === "new").map((s) => `${k}:${s.id}`),
    );
    expect(
      drops.map((d) => `${d.step}:${d.to}`),
      "下りる帯の行き先",
    ).toEqual(wanted);
    expect(wanted, "小さな図の新しく分かれた区画").toEqual([
      "1:sleep",
      "2:awake",
      "3:work",
      "3:home",
      "3:move",
    ]);
    for (const d of drops) {
      const row = rows[d.step] as Row;
      const above = rows[d.step - 1] as Row;
      const s = row.sections.find((x) => x.id === d.to) as RowSection;
      expect(d.x, `段 ${d.step + 1} の ${d.to} へ下りる帯の左の端`).toBeCloseTo(s.x, 0);
      expect(d.w, `段 ${d.step + 1} の ${d.to} へ下りる帯の幅`).toBeCloseTo(s.w, 0);
      expect(d.y1, `段 ${d.step + 1} の ${d.to} へ下りる帯の上の端`).toBeCloseTo(
        above.y + above.h,
        0,
      );
      expect(d.y2, `段 ${d.step + 1} の ${d.to} へ下りる帯の下の端`).toBeCloseTo(row.y, 0);
    }
    // 量の札は線ごとに 1 枚で、その段で新しく分かれた区画の幅の内を、上の行から下の行へ縦に渡る
    const { edges } = rendered.layout;
    expect(
      edges.map((e) => `${e.step}:${e.from}>${e.to}`),
      "量の札の道",
    ).toEqual(["1:day>sleep", "2:day>awake", "3:awake>work", "3:awake>home", "3:awake>move"]);
    for (const e of edges) {
      const row = rows[e.step] as Row;
      const above = rows[e.step - 1] as Row;
      const s = row.sections.find((x) => x.id === e.to) as RowSection;
      for (const [x, y] of e.points) {
        expect(
          x >= s.x - 0.5 && x <= s.x + s.w + 0.5,
          `段 ${e.step + 1} の ${e.to} の量の札の道が区画の幅の外を通る`,
        ).toBe(true);
        expect(
          y >= above.y - 0.5 && y <= row.y + row.h + 0.5,
          `段 ${e.step + 1} の ${e.to} の量の札の道が行の間の外を通る`,
        ).toBe(true);
      }
    }
    const motion = motionFrom(rendered as unknown as Rendered);
    expect(
      motion.doc.querySelectorAll("[data-sankey-drop]").length,
      "描いた下りる帯の部品の数",
    ).toBe(wanted.length);
  });

  it("sankey-rows-chips-stay-inside-frame", () => {
    const exampleDiagrams = sankeySamples();
    const diagrams = [
      ...exampleDiagrams,
      {
        where: "MasteryOS shape/sankey-rows",
        source: parsed(MASTERY_ROWS_TEXT, "en", "MasteryOS shape/sankey-rows"),
        lang: "en" as const,
      },
    ];
    const firstRowDrops = diagrams.filter(({ source }) =>
      source.steps[0]?.events.some((event) => event.type === "edge"),
    );
    expect(exampleDiagrams.length, "packages/dragon/examples の量の行き先の図の見本の数").toBeGreaterThan(0);
    expect(firstRowDrops.length, "1 行目に下りる帯を持つ見本の数").toBeGreaterThan(0);

    const outside: string[] = [];
    for (const { where, source, lang } of diagrams) {
      for (const width of [undefined, PHONE, 320]) {
        const top = diagramBreaks(source as never, lang, undefined, [width]).filter(
          (b) =>
            b.kind === "part-outside-frame" &&
            b.parts.some((part) => part.kind === "frame" && part.side === "top"),
        );
        outside.push(
          ...top.map((b) => `${where} (幅 ${width ?? "既定"}): ${describeBreak(b, lang)}`),
        );
      }
    }
    expect(outside, `図の枠の上端からはみ出した崩れ\n${outside.join("\n")}`).toEqual([]);
  });

  it("sankey-rows-names-below-when-narrow", () => {
    for (const lang of LANGS) {
      for (const width of [undefined, PHONE]) {
        const where = `小さな図 (${lang}、幅 ${width ?? "既定"})`;
        const rendered = render(smallRows(), lang, width);
        const rows = rowsOf(rendered, where);
        const { layout } = rendered;
        if (width !== undefined)
          expect(layout.width, `${where} の図の幅が携帯の幅を超える`).toBeLessThanOrEqual(width);
        rows.forEach((row, k) => {
          // 帯は図の幅いっぱいのまま保つ
          expect(row.w, `${where} の行 ${k + 1} の幅が図の幅の 8 割に届かない`).toBeGreaterThan(
            layout.width * 0.8,
          );
          for (const s of row.sections) {
            for (const t of [s.name, s.value])
              if (t)
                expect(
                  inside(t.rect, s),
                  `${where} の行 ${k + 1} の区画 ${s.id} の字 ${t.text} がはみ出る`,
                ).toBe(true);
          }
          // 帯の下の名前は、区画の中に名前を書かなかった区画のものだけで、区画と同じ色の印を持ち、帯の下に重ならずに並ぶ
          const next = rows[k + 1];
          for (const n of row.names) {
            const s = row.sections.find((x) => x.id === n.id);
            expect(s, `${where} の行 ${k + 1} の帯の下の名前 ${n.id} の区画が無い`).toBeDefined();
            if (!s) continue;
            expect(
              s.name,
              `${where} の行 ${k + 1} の区画 ${n.id} は名前を区画の中にも帯の下にも書く`,
            ).toBeUndefined();
            expect(n.color, `${where} の行 ${k + 1} の帯の下の名前 ${n.id} の印の色`).toBe(s.color);
            expect(
              n.name.text.startsWith(SMALL_BOXES.find(([id]) => id === s.box)?.[1] ?? "?"),
              `${where} の行 ${k + 1} の帯の下の名前 ${n.name.text}`,
            ).toBe(true);
            for (const r of [n.mark, n.name.rect]) {
              expect(
                r.y,
                `${where} の行 ${k + 1} の帯の下の名前 ${n.id} が帯の下に無い`,
              ).toBeGreaterThanOrEqual(row.y + row.h);
              expect(
                r.x >= 0 && r.x + r.w <= layout.width,
                `${where} の行 ${k + 1} の帯の下の名前 ${n.id} が図の外に在る`,
              ).toBe(true);
              if (next)
                expect(
                  overlaps(r, next),
                  `${where} の行 ${k + 1} の帯の下の名前 ${n.id} が次の行に重なる`,
                ).toBe(false);
            }
          }
          row.names.forEach((a, i) =>
            row.names
              .slice(i + 1)
              .forEach((b) =>
                expect(
                  overlaps(a.name.rect, b.name.rect),
                  `${where} の行 ${k + 1} の帯の下の名前 ${a.id} と ${b.id} が重なる`,
                ).toBe(false),
              ),
          );
        });
        // 移動の区画は狭く、名前を区画に書かずに帯の下に並べる
        const lastRow = rows.at(-1) as Row;
        const move = lastRow.sections.find((s) => s.id === "move");
        expect(move?.name, `${where} の最後の行の移動の区画に名前を書く`).toBeUndefined();
        expect(
          lastRow.names.map((n) => n.id),
          `${where} の最後の行の帯の下の名前`,
        ).toContain("move");
      }
    }
  });

  it("sankey-rows-rejects-unknown-shape", () => {
    const parse = api("parseNotation");
    const body = ["box a as 全量", "box b as 行き先", "step 流す", "  say 流す。", "  a -> b: 40%"];
    for (const shape of ["bars", "layers", "stairs"]) {
      const text = [`sankey Flow [shape: ${shape}]`, ...body].join("\n");
      for (const lang of LANGS) {
        const read = parse(text, { lang });
        const first: LineError | undefined = read.ok ? undefined : read.errors[0];
        expect(
          first?.line,
          `見た目 ${shape} の誤りの行 (${lang}): ${first?.message ?? "誤りにならない"}`,
        ).toBe(1);
        const message = first?.message ?? "";
        expect(KANA.test(message), `見た目 ${shape} の誤りの文の言葉 (${lang}): ${message}`).toBe(
          lang === "ja",
        );
        expect(
          message,
          `見た目 ${shape} の誤りの文 (${lang}) が書ける見た目 rows を名指さない`,
        ).toContain("rows");
      }
    }
    // rows は読み、見た目を書かない量の行き先の図は今の帯の図のまま読む
    const rows = parse(["sankey Flow [shape: rows]", ...body].join("\n"));
    expect(rows.ok, `[shape: rows] が読めない: ${rows.ok ? "" : JSON.stringify(rows.errors)}`).toBe(
      true,
    );
    if (rows.ok)
      expect((rows.diagram as unknown as Source).sankey?.shape, "[shape: rows] の見た目").toBe(
        "rows",
      );
    const bare = parse(["sankey Flow", ...body].join("\n"));
    expect(
      bare.ok && (bare.diagram as unknown as Source).sankey,
      "見た目を書かない量の行き先の図が見た目の欄を持つ",
    ).toBeFalsy();
  });
});

/** 量の札の道。`carry` は札の字 */
interface ChipEdge {
  step: number;
  to: string;
  points: [number, number][];
  carry: { kind: "tag"; text: string };
}

/** 描いた結果の重なり。`texts` は同じ段に見える字どうしの重なり */
interface DrawnOverlap {
  kind: string;
  step: number;
  spots: { text: string }[];
}

/** 携帯の幅。幅 326 は頁の幅 360px で左右に 16px の余白を置いた時の図の幅 */
const NARROW = [PHONE, 326] as const;

/** 量の札が止まる所。札は道の最後の点に止まり、`rect` は止まった札の四角 */
const chipsAt = (rendered: RowsRendered): { step: number; to: string; x: number; y: number; rect: Rect; edge: ChipEdge }[] =>
  (rendered.layout.edges as unknown as ChipEdge[]).map((edge) => {
    const [x, y] = edge.points.at(-1) ?? [0, 0];
    const [hx, hy] = carrierHalf(edge.carry);
    return { step: edge.step, to: edge.to, x, y, rect: { x: x - hx, y: y - hy, w: hx * 2, h: hy * 2 }, edge };
  });

/** 行の下の縁。帯の下に名前を並べた行は名前の下の縁 */
const bottomOf = (row: Row): number => Math.max(row.y + row.h, ...row.names.map((n) => n.name.rect.y + n.name.rect.h));

/** 描いた SVG の量の札の四角の大きさと字。`<字> <幅>x<高さ>` を並べ替えた並び */
const chipBoxes = (svg: string): string[] =>
  [...svg.matchAll(/<rect class="dg-car"[^>]*?width="([\d.]+)" height="([\d.]+)"[^>]*\/><text class="dg-car-t[^"]*"[^>]*>([^<]*)<\/text>/g)].map((m) => `${m[3]} ${m[1]}x${m[2]}`).sort();

/** 描いた SVG の量の札の字の見た目の規則 */
const chipRules = (svg: string): string[] => [...svg.matchAll(/\.dg-car-tj?\{[^}]*\}/g)].map((m) => m[0]);

describe("携帯の幅の量の札 (#3791)", () => {
  it("sankey-rows-chips-keep-apart-narrow", () => {
    for (const { where, source, lang } of samples()) {
      for (const width of NARROW) {
        const at = `${where} (幅 ${width})`;
        const rendered = render(source as unknown as Json, lang, width);
        // 同じ段に見える字どうしが重ならない
        const texts = (rendered as unknown as { overlaps: DrawnOverlap[] }).overlaps.filter((o) => o.kind === "texts");
        expect(
          texts.map((o) => `段 ${o.step + 1}: ${o.spots.map((spot) => spot.text).join(" と ")}`),
          `${at} で重なる字`,
        ).toEqual([]);
        // 同じ段の量の札は、止まった所で重ならない
        const chips = chipsAt(rendered);
        chips.forEach((a, i) =>
          chips
            .slice(i + 1)
            .filter((b) => b.step === a.step)
            .forEach((b) => expect(overlaps(a.rect, b.rect), `${at} の段 ${a.step + 1} で ${a.to} と ${b.to} の量の札が重なる`).toBe(false)),
        );
      }
    }
  });

  it("sankey-rows-chips-step-up-when-crowded", () => {
    const sample = samples().find((s) => s.lang === "ja");
    expect(sample, "日本語の見本 day-hours が無い").toBeDefined();
    if (!sample) return;
    // 段 4 は起きている時間を仕事と家のことと自由な時間に分け、携帯の幅では家のことと自由な時間の区画が札より狭い
    const step = 3;
    for (const width of NARROW) {
      const at = `${sample.where} (幅 ${width})`;
      const rendered = render(sample.source as unknown as Json, "ja", width);
      const rows = rowsOf(rendered, at);
      const chips = chipsAt(rendered).filter((c) => c.step === step);
      const [work, home, free] = ["work", "home", "free"].map((id) => chips.find((c) => c.to === id));
      expect(work && home && free, `${at} の段 4 に仕事と家のことと自由な時間の量の札が無い`).toBeTruthy();
      if (!work || !home || !free) continue;
      const lift = home.rect.h + SANKEY_ROWS.chip;
      // 重ならない先の 2 枚は同じ高さに止まり、家のことの札に重なる自由な時間の札は 1 段上 (札の高さと札の隙間の分) で止まる
      expect(home.y, `${at} の段 4 の家のことの札の高さ`).toBeCloseTo(work.y, 1);
      expect(free.y, `${at} の段 4 の自由な時間の札が家のことの札の 1 段上で止まらない`).toBeCloseTo(home.y - lift, 1);
      // 札は自分の区画の真ん中の真上に残る
      const row = rows[step] as Row;
      for (const chip of [work, home, free]) {
        const section = row.sections.find((s) => s.id === chip.to);
        expect(section, `${at} の段 4 に ${chip.to} の区画が無い`).toBeDefined();
        if (section) expect(chip.x, `${at} の段 4 の ${chip.to} の札が区画の真ん中に無い`).toBeCloseTo(section.x + section.w / 2, 1);
      }
      // 段 4 の上の下りる帯の間は、札の重ならない段 3 の上の間より 1 段分広い
      const gap = (k: number): number => (rows[k] as Row).y - bottomOf(rows[k - 1] as Row);
      expect(gap(step), `${at} の段 4 の上の下りる帯の間が 1 段分伸びない`).toBeCloseTo(gap(step - 1) + lift, 1);
      // 1 段上で止まる札も、道のどこでも上の行の帯の下の縁と帯の下の名前より上へ出ない
      const floor = bottomOf(rows[step - 1] as Row);
      for (const chip of chips)
        for (const [, y] of chip.edge.points)
          expect(y - chip.rect.h / 2, `${at} の段 4 の ${chip.to} の札が上の行に掛かる`).toBeGreaterThanOrEqual(floor - 0.5);
    }
  });

  it("sankey-rows-chips-keep-size-narrow", () => {
    for (const { where, source, lang } of samples()) {
      const wide = render(source as unknown as Json, lang);
      for (const width of NARROW) {
        const at = `${where} (幅 ${width})`;
        const narrow = render(source as unknown as Json, lang, width);
        // 図は携帯の幅に収まる大きさで描き、描いた後に縮めない
        expect(narrow.layout.width, `${at} の図の幅が携帯の幅を超える`).toBeLessThanOrEqual(width);
        // 量の札の四角と字の大きさは、既定の幅で描いた札と同じ
        expect(chipBoxes(narrow.svg), `${at} の量の札の大きさ`).toEqual(chipBoxes(wide.svg));
        expect(chipRules(narrow.svg), `${at} の量の札の字の見た目`).toEqual(chipRules(wide.svg));
      }
      expect(chipBoxes(wide.svg).length, `${where} の量の札の数`).toBeGreaterThan(0);
    }
  });
});
