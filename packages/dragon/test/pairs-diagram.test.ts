// @vitest-environment jsdom
/**
 * 部品の対応の図 (`pairs`、#4178)。
 *
 * 2 つの仕組みの部品を左右の列に並べ、同じ役の部品を 1 組ずつ結び、最後に違う所を並べる。原本の JSON の `kind` は `pairs`。
 * 既定の見え方は、2 つの列を両端に丸の印の付いた矢印の無い線で結び、線の中ほどに対の中身を出す形 (step 2 の案D)。
 * 頭の行の `[look: middle]` で、対の中身を真ん中の列の札に置く形 (案E) を選べる。
 * 記法の細部と、描いた結果が持つ物 (並べた所の欄と SVG の印) は `docs/design/specs/stock-pairs.md` が持つ。
 * 原本の形、見本、手引き、1 file の再生の script、軽い入口は、物の集まりの図と共に `stock-diagram.test.ts` が確かめる。
 * 種類の登録の file がまだ無い間も、この file を読み込んだ所で落とさず、無い物を名指して落とす。
 */
import { expect, it } from "vitest";
import { api, type Json, type LineError } from "./diagram-support";
import { type Motion, motionFrom } from "./motion-support";
import { draw, gap, type Rect, type Rendered } from "./render-support";
import {
  allAt,
  centerOf,
  codeLines,
  columnOf,
  flat,
  KANA,
  type Lang,
  LANGS,
  lineOf,
  MIDDLE,
  near,
  oneAt,
  overlapX,
  PAIR_ROWS,
  PAIRS,
  type Point,
  rectKey,
  shade,
  SMALL_PAIRS,
  textAt,
  withinWidth,
} from "./stock-pairs-support";

/** 部品の対応の図の種類の登録の file。まだ無い間もこの file を読み込めるよう、名前を字で持って読む */
const PAIRS_USE = "../src/kind-use/pairs";
await import(/* @vite-ignore */ PAIRS_USE).catch(() => undefined);

/** 描いた結果の並べた所 (`layout`) が持つ欄。`docs/design/specs/stock-pairs.md` の約束 */
interface PairsSide extends Rect {
  id: string;
  /** 列の見出し */
  head: Rect;
}
interface PairsPart extends Rect {
  id: string;
  side: string;
}
interface PairsJoin {
  left: string;
  right: string;
  step: number;
  /** 対の線。最初の点が左の部品、最後の点が右の部品の側で、両端に丸の印を描く */
  points: Point[];
  /** 対の中身の札 */
  label: Rect;
}
interface PairsExample {
  part: string;
  step: number;
  before: Rect;
  after: Rect;
}
interface PairsDiffer extends Rect {
  name: string;
  step: number;
  of: string;
  /** 違う所の帯から関わる対の線へ引く細い線 */
  link: Point[];
}
interface PairsLayout {
  kind?: string;
  look?: string;
  width: number;
  height: number;
  sides?: PairsSide[];
  parts?: PairsPart[];
  pairs?: PairsJoin[];
  middle?: Rect;
  examples?: PairsExample[];
  differs?: PairsDiffer[];
}
interface PairsRendered extends Omit<Rendered, "layout"> {
  layout: PairsLayout;
}

/** 記法を読んだ原本。読めなければ誤りを名指して落とす */
function parsed(text: string, lang: Lang = "ja", what = "部品の対応の図"): Json {
  const read = api("parseNotation")(text, { lang });
  expect(read.ok, `${what}の記法が読めない: ${read.ok ? "" : JSON.stringify(read.errors)}`).toBe(
    true,
  );
  return read.ok ? read.diagram : {};
}

interface Drawn {
  layout: PairsLayout;
  motion: Motion;
  doc: Document;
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
      ...(options.width === undefined ? {} : { width: options.width }),
    });
  } catch (error) {
    refusal = String(error);
  }
  expect(refusal, "部品の対応の図を描けない").toBe("");
  const layout = (rendered as unknown as PairsRendered | undefined)?.layout;
  expect(layout?.kind, "描いた図が部品の対応の図 (layout.kind が pairs) でない").toBe("pairs");
  const motion = motionFrom(rendered as Rendered);
  expect(
    motion.doc.documentElement.getAttribute("data-diagram"),
    '描いた SVG の根に data-diagram="pairs" が無い',
  ).toBe("pairs");
  return { layout: layout as PairsLayout, motion, doc: motion.doc };
}

const sideOf = (layout: PairsLayout, id: string): PairsSide => {
  const side = (layout.sides ?? []).find((s) => s.id === id);
  expect(side, `${id}の列 (layout.sides) が無い`).toBeDefined();
  return side as PairsSide;
};

const partOf = (layout: PairsLayout, id: string): PairsPart => {
  const part = (layout.parts ?? []).find((p) => p.id === id);
  expect(part, `${id}の部品 (layout.parts) が無い`).toBeDefined();
  return part as PairsPart;
};

const joinOf = (layout: PairsLayout, left: string): PairsJoin => {
  const join = (layout.pairs ?? []).find((p) => p.left === left);
  expect(join, `${left}から結ぶ対 (layout.pairs) が無い`).toBeDefined();
  return join as PairsJoin;
};

/** 図 5 の部品。列ごとに書いた順 */
const UTXO_PARTS = ["out", "lock", "spend", "uset", "urule"];
const DAML_PARTS = ["contract", "party", "exercise", "acs", "crule"];

it("pairs-roundtrip-and-refusals", () => {
  const print = api("printNotation");
  const readDiagram = api("readDiagram");
  for (const [where, text] of [
    ["図5", PAIRS],
    ["図5の真ん中の列の見え方", MIDDLE],
    ["SQL と NoSQL の用語", SMALL_PAIRS],
  ] as const) {
    const diagram = parsed(text, "ja", where);
    expect((diagram as { kind?: string }).kind, `${where}の原本の種類`).toBe("pairs");
    // 書き戻した形の記法は、読んで書き戻すと同じ行に戻り、読み直すと同じ原本になる
    const printed = print(diagram);
    expect(codeLines(printed), `${where}を読んで書き戻した記法が元と違う`).toEqual(codeLines(text));
    expect(
      parsed(printed, "ja", `${where}を書き戻した記法`),
      `${where}を書き戻した記法から読んだ原本が元と違う`,
    ).toEqual(diagram);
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
  // 列がちょうど 2 つでない記法は、列の数を名指して断る。1 つ以下は頭の行を、3 つ目は 3 つ目の列の行を指す
  const oneSide = SMALL_PAIRS.replace("side nosql as NoSQL\n", "")
    .replace(/ in nosql/gu, " in sql")
    .replace(/ {2}pair .*\n/gu, "");
  const noSide = oneSide.replace("side sql as SQL\n", "").replace(/^part .*\n/gmu, "");
  const threeSides = SMALL_PAIRS.replace(
    "side nosql as NoSQL\n",
    "side nosql as NoSQL\nside kv as Key-value\n",
  );
  /** 名前、記法、誤りの行、名指す語、誤りの列 (0 は列を問わない) */
  const cases: [string, string, number, string, number][] = [
    ["列が 1 つの記法", oneSide, 1, "side", 0],
    ["列が無い記法", noSide, 1, "side", 0],
    ["列が 3 つの記法", threeSides, lineOf(threeSides, "side kv as Key-value"), "side", 0],
  ];
  // 宣言していない部品を結ぶ記法は、その部品の名札を名指して断る
  for (const [name, bad] of [
    ["宣言していない右の部品を結ぶ対", "pair table = zz: 同じ種類の記録の集まり"],
    ["宣言していない左の部品を結ぶ対", "pair zz = collection: 同じ種類の記録の集まり"],
  ] as const) {
    const text = SMALL_PAIRS.replace("pair table = collection: 同じ種類の記録の集まり", bad);
    const line = lineOf(text, bad);
    cases.push([name, text, line, "zz", columnOf(text, line, "zz")]);
  }
  for (const [name, bad] of [
    ["宣言していない部品に添える例", "example zz: AliceのIOU -> BobのIOU"],
    [
      "宣言していない部品を指す違う所",
      "differ 物の中身 [left: 金額と条件付きのpubkey script, right: templateが決めるdata, of: zz]",
    ],
  ] as const) {
    const text = PAIRS.replace(
      bad.startsWith("example")
        ? "example exercise: AliceのIOU -> BobのIOU"
        : "differ 物の中身 [left: 金額と条件付きのpubkey script, right: templateが決めるdata, of: out]",
      bad,
    );
    const line = lineOf(text, bad);
    cases.push([name, text, line, "zz", columnOf(text, line, "zz")]);
  }
  for (const [name, text, line, word, column] of cases) {
    expect(line, `${name}を記法に書けていない`).toBeGreaterThan(0);
    for (const lang of LANGS) {
      const read = api("parseNotation")(text, { lang });
      expect(read.ok, `${name}を書いた記法が読めてしまう (${lang})`).toBe(false);
      const error: LineError | undefined = read.ok ? undefined : read.errors[0];
      const message = error?.message ?? "";
      expect(error?.line, `${name}の誤りの行 (${lang}): ${message}`).toBe(line);
      if (column > 0) expect(error?.column, `${name}の誤りの列 (${lang}): ${message}`).toBe(column);
      expect(message, `${name}の誤りの文 (${lang}) が ${word} を名指さない`).toContain(word);
      expect(KANA.test(message), `${name}の誤りの文の言葉 (${lang}): ${message}`).toBe(
        lang === "ja",
      );
    }
  }
});

it("pairs-default-draws-joined-columns", () => {
  const d = drawn(PAIRS);
  const { layout } = d;
  expect(layout.look, "既定の見え方の名前 (layout.look)").toBe("lines");
  expect(layout.middle, "既定の見え方が真ん中の列 (layout.middle) を持つ").toBeUndefined();
  // 2 つの列を左右に並べ、見出しを上に出す
  expect(
    (layout.sides ?? []).map((s) => s.id),
    "列の並び",
  ).toEqual(["utxo", "daml"]);
  const left = sideOf(layout, "utxo");
  const right = sideOf(layout, "daml");
  expect(left.x + left.w, "左の列が右の列の左に無い").toBeLessThanOrEqual(right.x + 0.5);
  for (const [side, ids, name] of [
    [left, UTXO_PARTS, "UTXO(Bitcoin)"],
    [right, DAML_PARTS, "Daml(Canton)"],
  ] as const) {
    expect(
      textAt(d.doc.querySelector(`[data-pairs-side="${side.id}"]`), 0),
      `${side.id}の列の見出しの字`,
    ).toContain(name);
    // 部品は列ごとに書いた順に上から並び、見出しの下に在る
    const parts = ids.map((id) => partOf(layout, id));
    parts.forEach((part, k) => {
      expect(part.side, `${part.id}の部品の列`).toBe(side.id);
      expect(overlapX(part, side), `${part.id}の部品が${side.id}の列の幅に無い`).toBe(true);
      expect(part.y, `${part.id}の部品が見出しの下に無い`).toBeGreaterThanOrEqual(
        side.head.y + side.head.h - 0.5,
      );
      const above = parts[k - 1];
      if (above)
        expect(part.y, `${part.id}の部品が${above.id}の下に無い`).toBeGreaterThanOrEqual(
          above.y + above.h - 0.5,
        );
    });
  }
  // 対の 2 つの部品は同じ高さに揃い、矢印の無い横の線で結ばれ、線の中ほどに中身の札が在る
  for (const [l, r, words] of PAIR_ROWS) {
    const [a, b] = [partOf(layout, l), partOf(layout, r)];
    expect(centerOf(b)[1], `${l}と${r}の部品の高さが揃わない`).toBeCloseTo(centerOf(a)[1], 0);
    const join = joinOf(layout, l);
    expect(join.right, `${l}から結ぶ対の右の部品`).toBe(r);
    const first = join.points[0];
    const last = join.points.at(-1);
    expect(
      near(first, a, 4) && near(last, b, 4),
      `${l}と${r}の対の線が 2 つの部品を結ばない: ${JSON.stringify(join.points)}`,
    ).toBe(true);
    const y = first?.[1] ?? Number.NaN;
    expect(
      join.points.every(([, py]) => Math.abs(py - y) < 0.5),
      `${l}と${r}の対の線が横の線でない`,
    ).toBe(true);
    const [x0, x1] = [first?.[0] ?? 0, last?.[0] ?? 0];
    const [lx, ly] = centerOf(join.label);
    expect(
      lx > x0 + (x1 - x0) / 3 && lx < x1 - (x1 - x0) / 3,
      `${l}と${r}の中身の札が線の中ほどに無い`,
    ).toBe(true);
    expect(
      join.label.y <= y && y <= join.label.y + join.label.h,
      `${l}と${r}の中身の札が線の上に無い`,
    ).toBe(true);
    expect(Math.abs(ly - y), `${l}と${r}の中身の札が線の高さに無い`).toBeLessThanOrEqual(
      join.label.h / 2,
    );
    // 描いた線は両端に丸の印を持ち、矢印の印を持たない
    const line = oneAt(d.doc, `[data-pairs-line="${l}"]`, 4, `${l}と${r}の対の線`);
    expect(line?.querySelectorAll("circle").length, `${l}と${r}の対の線の両端の丸の印の数`).toBe(2);
    expect(
      line
        ? [line, ...line.querySelectorAll("*")].filter(
            (el) => el.hasAttribute("marker-end") || el.hasAttribute("marker-start"),
          ).length
        : -1,
      `${l}と${r}の対の線が矢印の印を持つ`,
    ).toBe(0);
    expect(
      textAt(oneAt(d.doc, `[data-pairs-label="${l}"]`, 4, `${l}と${r}の中身の札`), 4),
      `${l}と${r}の中身の札の字`,
    ).toBe(flat(words));
  }
});

it("pairs-middle-look-draws-center-column", () => {
  const { layout } = drawn(MIDDLE);
  expect(layout.look, "真ん中の列の見え方の名前 (layout.look)").toBe("middle");
  const middle = layout.middle;
  expect(middle, "真ん中の列 (layout.middle) が無い").toBeDefined();
  if (!middle) return;
  // 真ん中の列は左右の列の間に在る
  const [left, right] = [sideOf(layout, "utxo"), sideOf(layout, "daml")];
  expect(
    left.x + left.w <= middle.x + 0.5 && middle.x + middle.w <= right.x + 0.5,
    `真ん中の列が左右の列の間に無い: ${rectKey(left)} / ${rectKey(middle)} / ${rectKey(right)}`,
  ).toBe(true);
  // 対の中身の札は真ん中の列の中で、対の 2 つの部品と同じ高さに在る
  for (const [l, r] of PAIR_ROWS) {
    const label = joinOf(layout, l).label;
    expect(
      label.x >= middle.x - 0.5 && label.x + label.w <= middle.x + middle.w + 0.5,
      `${l}と${r}の中身の札が真ん中の列の中に無い`,
    ).toBe(true);
    expect(centerOf(label)[1], `${l}と${r}の中身の札が部品の高さに無い`).toBeCloseTo(
      centerOf(partOf(layout, l))[1],
      0,
    );
    expect(centerOf(partOf(layout, r))[1], `${l}と${r}の部品の高さが揃わない`).toBeCloseTo(
      centerOf(partOf(layout, l))[1],
      0,
    );
  }
  // 既定の見え方は真ん中の列を持たない
  expect(drawn(PAIRS).layout.middle, "既定の見え方が真ん中の列を持つ").toBeUndefined();
});

it("pairs-steps-join-examples-and-differences", () => {
  for (const lang of LANGS) {
    const d = drawn(PAIRS, { lang });
    const { layout } = d;
    // 段 1 から 5 で、対を上から 1 組ずつ結ぶ。結んだ部品は濃く、まだ対になっていない部品は薄い
    for (let step = 0; step < PAIR_ROWS.length; step++) {
      const joined = PAIR_ROWS.slice(0, step + 1);
      const lines = allAt(d.doc, "[data-pairs-line]", step).map(
        (el) => el.getAttribute("data-pairs-line") ?? "",
      );
      expect(lines.sort(), `段${step + 1}に見える対の線 (${lang})`).toEqual(
        joined.map(([l]) => l).sort(),
      );
      expect(
        (layout.pairs ?? []).find((p) => p.left === PAIR_ROWS[step]?.[0])?.step,
        `${PAIR_ROWS[step]?.[0]}の対を結ぶ段 (${lang})`,
      ).toBe(step);
      const paired = new Set<string>(joined.flatMap(([l, r]) => [l, r]));
      for (const id of [...UTXO_PARTS, ...DAML_PARTS]) {
        const el = oneAt(d.doc, `[data-pairs-part="${id}"]`, step, `${id}の部品`);
        if (!el) continue;
        expect(
          el.getAttribute("data-state"),
          `段${step + 1}の${id}の部品の data-state (${lang})`,
        ).toBe(paired.has(id) ? "paired" : "waiting");
        if (paired.has(id))
          expect(
            shade(d.motion, el, step),
            `段${step + 1}で結んだ${id}が薄い (${lang})`,
          ).toBeGreaterThanOrEqual(0.9);
        else
          expect(
            shade(d.motion, el, step),
            `段${step + 1}でまだ対になっていない${id}が薄くない (${lang})`,
          ).toBeLessThan(0.9);
      }
    }
    // 段 3 で、消費するchoiceの実行の横に例の札の組を出す。前の札は取り消し線付きで薄く、後の札が現れる
    expect(
      allAt(d.doc, '[data-pairs-example="exercise"]', 1).length,
      `例を出す前の段に例の札が在る (${lang})`,
    ).toBe(0);
    const example = oneAt(d.doc, '[data-pairs-example="exercise"]', 2, "例の札の組");
    expect(textAt(example, 2), `例の札の組の見出し (${lang})`).toMatch(
      lang === "ja" ? /例/u : /example/iu,
    );
    const before = example ? oneAt(example, "[data-pairs-before]", 2, "例の前の札") : undefined;
    const after = example ? oneAt(example, "[data-pairs-after]", 2, "例の後の札") : undefined;
    expect(textAt(before, 2), `例の前の札の字 (${lang})`).toBe(flat("AliceのIOU"));
    expect(textAt(after, 2), `例の後の札の字 (${lang})`).toBe(flat("BobのIOU"));
    expect(
      before ? allAt(before, "[data-pairs-strike]", 2).length : 0,
      `例の前の札に取り消し線 ([data-pairs-strike]) が無い (${lang})`,
    ).toBeGreaterThan(0);
    expect(
      after ? allAt(after, "[data-pairs-strike]", 2).length : -1,
      `例の後の札に取り消し線が在る (${lang})`,
    ).toBe(0);
    expect(before ? shade(d.motion, before, 2) : 1, `例の前の札が薄くない (${lang})`).toBeLessThan(
      0.9,
    );
    const placed = (layout.examples ?? []).find((e) => e.part === "exercise");
    expect(placed?.step, `例の札の組の段 (layout.examples、${lang})`).toBe(2);
    if (placed) {
      const part = partOf(layout, "exercise");
      expect(
        Math.min(gap(placed.before, part), gap(placed.after, part)),
        `例の札の組が部品の横に無い (${lang})`,
      ).toBeLessThanOrEqual(24);
    }
    // 段 6 と 7 で、違う所を 1 つずつ、対の行の下に左右の列に跨る帯として出し、関わる対へ細い線で結ぶ
    const bottom = Math.max(...(layout.parts ?? []).map((p) => p.y + p.h));
    const [left, right] = [sideOf(layout, "utxo"), sideOf(layout, "daml")];
    for (const [step, name, of, words] of [
      [5, "物の中身", "out", ["金額と条件付きのpubkey script", "templateが決めるdata"]],
      [
        6,
        "誰が状態を持つか",
        "uset",
        ["full nodeは検証したブロックチェーンを持つ", "参加者のnodeは関わる当事者のdataだけを持つ"],
      ],
    ] as const) {
      const shownNames = allAt(d.doc, "[data-pairs-differ]", step).map(
        (el) => el.getAttribute("data-pairs-differ") ?? "",
      );
      expect(shownNames.sort(), `段${step + 1}に見える違う所 (${lang})`).toEqual(
        step === 5 ? ["物の中身"] : ["物の中身", "誰が状態を持つか"].sort(),
      );
      const band = oneAt(d.doc, `[data-pairs-differ="${name}"]`, step, `違う所「${name}」の帯`);
      const said = textAt(band, step);
      for (const word of [...words, "≠"])
        expect(said, `違う所「${name}」の帯の字 (${lang}) に ${word} が無い`).toContain(flat(word));
      const differ = (layout.differs ?? []).find((x) => x.name === name);
      expect(
        differ && { step: differ.step, of: differ.of },
        `違う所「${name}」の段と関わる対 (layout.differs、${lang})`,
      ).toEqual({ step, of });
      if (!differ) continue;
      expect(differ.y, `違う所「${name}」の帯が対の行の下に無い (${lang})`).toBeGreaterThanOrEqual(
        bottom - 0.5,
      );
      expect(
        differ.x <= centerOf(left)[0] && differ.x + differ.w >= centerOf(right)[0],
        `違う所「${name}」の帯が左右の列に跨らない (${lang})`,
      ).toBe(true);
      const join = joinOf(layout, of);
      const end = differ.link.at(-1);
      const lineY = join.points[0]?.[1] ?? Number.NaN;
      const [x0, x1] = [join.points[0]?.[0] ?? 0, join.points.at(-1)?.[0] ?? 0];
      expect(
        end !== undefined &&
          Math.abs(end[1] - lineY) <= 6 &&
          end[0] >= Math.min(x0, x1) - 6 &&
          end[0] <= Math.max(x0, x1) + 6,
        `違う所「${name}」から関わる対の線へ引く線 (${lang}): ${JSON.stringify(differ.link)}`,
      ).toBe(true);
      // 関わる対の線が光る
      expect(
        oneAt(d.doc, `[data-pairs-line="${of}"]`, step, `${of}の対の線`)?.getAttribute(
          "data-state",
        ),
        `段${step + 1}の${of}の対の線の data-state (${lang})`,
      ).toBe("lit");
    }
    expect(
      oneAt(d.doc, '[data-pairs-line="out"]', 4, "out の対の線")?.getAttribute("data-state"),
      `違う所を出す前の out の対の線の data-state (${lang})`,
    ).toBe("joined");
  }
});

it("pairs-fits-phone-width", () => {
  const { layout } = drawn(PAIRS, { width: 390 });
  expect(layout.width, "幅 390 の部品の対応の図の幅").toBeLessThanOrEqual(390);
  // 左右の列を上下に重ねる
  const [top, under] = [sideOf(layout, "utxo"), sideOf(layout, "daml")];
  expect(top.y + top.h, "幅 390 で左の列が右の列の上に無い").toBeLessThanOrEqual(under.y + 0.5);
  // どの部品も札も横にはみ出さない
  const rects: [string, Rect][] = [
    ...(layout.sides ?? []).map((s): [string, Rect] => [`${s.id}の列`, s]),
    ...(layout.parts ?? []).map((p): [string, Rect] => [`${p.id}の部品`, p]),
    ...(layout.pairs ?? []).map((p): [string, Rect] => [`${p.left}の対の中身の札`, p.label]),
    ...(layout.examples ?? []).flatMap((e): [string, Rect][] => [
      [`${e.part}の例の前の札`, e.before],
      [`${e.part}の例の後の札`, e.after],
    ]),
    ...(layout.differs ?? []).map((x): [string, Rect] => [`違う所「${x.name}」`, x]),
  ];
  expect(rects.length, "幅 390 の部品の対応の図の部品を数えられない").toBeGreaterThan(
    UTXO_PARTS.length + DAML_PARTS.length,
  );
  expect(
    rects.filter(([, r]) => !withinWidth(r, 390)).map(([name, r]) => `${name} ${rectKey(r)}`),
    "幅 390 で横にはみ出す部品",
  ).toEqual([]);
  // 対の線は縦になり、上の列の部品から下の列の部品へ結ぶ
  for (const [l, r] of PAIR_ROWS) {
    const join = joinOf(layout, l);
    const [first, last] = [join.points[0], join.points.at(-1)];
    expect(
      near(first, partOf(layout, l), 4) && near(last, partOf(layout, r), 4),
      `幅 390 の${l}と${r}の対の線が 2 つの部品を結ばない`,
    ).toBe(true);
    const [dx, dy] = [
      Math.abs((last?.[0] ?? 0) - (first?.[0] ?? 0)),
      Math.abs((last?.[1] ?? 0) - (first?.[1] ?? 0)),
    ];
    expect(dy > dx, `幅 390 の${l}と${r}の対の線が縦でない: ${JSON.stringify(join.points)}`).toBe(
      true,
    );
    for (const [x] of join.points)
      expect(x >= -0.5 && x <= 390.5, `幅 390 の${l}と${r}の対の線が横にはみ出す`).toBe(true);
  }
});
