import { expect, it } from "vitest";
import { parseNotation, printJson, printNotation, readDiagram } from "../src/core";
import "../src/kind-use/pairs";
import "../src/kind-use/compare";
import "../src/kind-use/judge";
import "../src/kind-use/matrix";
import { readerPairedRows } from "../src/blocks/comparison/draw";
import { comparisonFacts, rowKeys } from "../src/blocks/pop/comparison-fields";
import { withDesign, withReaderParts } from "../src/look/design";
import { toModel } from "../src/model";
import "./built-globals";

const pairs = `pairs 対応
side a as 仕組み1
side b as 仕組み2
part one as 店 in a [icon: cart]
part two as 窓口 in b
step 置く
  say 同じ役目。
  pair one = two: 受付`;
const matrix = `matrix 点数
axis 売上 [from: 少ない, to: 多い]
axis 費用 [from: 少ない, to: 多い]
item one [icon: no-such-icon]`;

function read(source: string) {
  const r = parseNotation(source, { lang: "ja" });
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.diagram;
}

it.each([
  [pairs.replace("icon: cart", "icon: no-such-icon"), 4],
  [matrix, 4],
] as const)("rejects an unknown icon at its declaration", (source, line) => {
  const r = parseNotation(source, { lang: "ja" });
  expect(r.ok).toBe(false);
  if (r.ok) return;
  expect(r.errors[0]).toMatchObject({
    line,
    message: expect.stringContaining("icon は"),
  });
  expect(r.errors[0]!.column).toBeGreaterThan(1);
});

it("preserves the icon in both representations of a paired part", () => {
  const diagram = read(pairs);
  const json = JSON.parse(printJson(diagram));
  expect(readDiagram(json, { lang: "ja" })).toMatchObject({ ok: true, diagram });
  expect(read(printNotation(diagram))).toEqual(diagram);
  expect(diagram.pairs?.parts[0]?.icon).toBe("cart");
});

it.each([
  ["2円, 8個", false],
  ["在る, 8円", false],
  ["0円, 0円", true],
  ["1,234円, 2,468円", true],
] as const)(
  "draws comparative bars for numeric rows with a common unit (%s)",
  (values, hasBars) => {
    const pair = values === "1,234円, 2,468円" ? '"1,234円", "2,468円"' : values;
    const diagram = read(`compare 値 [shape: side]
column left as 左
column right as 右
step 比べる
  row 値: ${pair}`);
    const layout = withDesign("handwritten", () =>
      withReaderParts(() => readerPairedRows(toModel(diagram))),
    );
    const bars = layout.picture.filter(({ id }) => id.startsWith("bar-"));
    expect(bars).toHaveLength(hasBars ? 2 : 0);
    if (pair.startsWith('"')) expect(bars[0]?.box?.w).toBeCloseTo((bars[1]?.box?.w ?? 0) / 2);
  },
);

it("opens duplicate judge rows under separate keys", () => {
  const diagram = read(`judge 送れるか
rule stock as 在庫
case 注文 [note: 先]
case 注文 [note: 後]
  fail stock: なし`);
  expect(rowKeys([{ name: "注文" }, { name: "注文" }])).toEqual(["注文#1", "注文#2"]);
  const details = comparisonFacts(toModel(diagram), "checks", "ja");
  expect(details.get("注文#1")?.note).toBe("先");
  expect(details.get("注文#2")?.note).toBe("後");
});

it("uses different default colors for the columns of a side comparison", () => {
  const diagram = read(`compare 候補 [shape: side]
column a as 一
column b as 二
column c as 三
column d as 四
row 代金: 1円, 2円, 3円, 4円`);
  const layout = withDesign("handwritten", () =>
    withReaderParts(() => readerPairedRows(toModel(diagram))),
  );
  expect(layout.picture.slice(0, 4).map(({ role }) => role)).toEqual([
    "slate",
    "green",
    "amber",
    "violet",
  ]);
  expect(readDiagram(JSON.parse(printJson(diagram))).ok).toBe(true);
});
