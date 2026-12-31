import { expect, it } from "vitest";
import { parseNotation, printJson, printNotation, readDiagram } from "../src/core";
import "../src/kind-use/stat";
import "../src/kind-use/sum";
import { closings } from "../src/blocks/numeric-tile/formula";
import { readAmount } from "../src/blocks/numeric-tile/amount";
import { readerFacts } from "../src/blocks/pop/reader-fields";
import type { NumericTile } from "../src/blocks/numeric-tile/block";
import { toModel } from "../src/model";
import "./built-globals";

const stat = (past: string) => `stat 今月
step 集計
  say 合計を出す。
  metric sales as 売上: 728万円 [past: ${past}]`;

it.each(["480", "480 x", "-3 4", Array.from({ length: 25 }, () => 1).join(" ")])(
  "reports an invalid history on the metric line (%s)",
  (past) => {
    const result = parseNotation(stat(past), { lang: "ja" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]).toMatchObject({ line: 4, message: expect.stringContaining("0以上") });
    expect(result.errors[0]!.column).toBeGreaterThan(1);
  },
);

it("preserves metric history in notation, JSON and detail facts", () => {
  const source = stat("480 510 498 562 607 728");
  const read = parseNotation(source, { lang: "ja" });
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  const original = read.diagram;
  const json = JSON.parse(printJson(original));
  expect(readDiagram(json, { lang: "ja" })).toMatchObject({ ok: true, diagram: original });
  expect(parseNotation(printNotation(original), { lang: "ja" })).toMatchObject({
    ok: true,
    diagram: original,
  });
  expect(readerFacts(toModel(original), "ja").get("sales")?.fields).toContainEqual({
    name: "これまで",
    value: "480 → 510 → 498 → 562 → 607 → 728",
  });
});

it("does not accept history on a formula term", () => {
  const source = "sum 合計\nstep 計算\n  say 足す。\n  term a: 3 [past: 2 3]";
  expect(parseNotation(source, { lang: "ja" })).toMatchObject({ ok: false, errors: [{ line: 4 }] });
});

type Term = [NumericTile["op"], string];
const terms = (values: Term[]): NumericTile[] =>
  values.map(([op, value], i) => ({
    type: "numeric-tile",
    id: String(i),
    name: String(i),
    value,
    op,
  }));

it.each<[Term[], number[]]>([
  [
    [
      [undefined, "12000円"],
      ["+", "1200円"],
      ["−", "1200円"],
      ["÷", "3人"],
      ["=", "4000円"],
    ],
    [2],
  ],
  [
    [
      [undefined, "800"],
      ["+", "500"],
      ["×", "3"],
      ["=", "2300"],
    ],
    [],
  ],
  [
    [
      [undefined, "10"],
      ["+", "2"],
      ["×", "3"],
      ["+", "4"],
      ["÷", "2"],
      ["=", "20"],
    ],
    [1, 3],
  ],
  [
    [
      [undefined, "10"],
      ["+", "2"],
      ["×", "3"],
      ["=", "25"],
    ],
    [],
  ],
  [
    [
      [undefined, "1万円"],
      ["+", "2万円"],
      ["×", "50%"],
      ["=", "1.5万円"],
    ],
    [1],
  ],
  [
    [
      [undefined, "$72,800"],
      ["+", "-$12"],
      ["×", "50%"],
      ["=", "$36,394"],
    ],
    [1],
  ],
])("groups only an answer that needs left-to-right evaluation (%j)", (input, answer) => {
  expect(closings(terms(input), 0.01)).toEqual(answer);
});

const amounts = [
  "$72,800",
  "-$12",
  "¥8,800",
  "€1.5M",
  "+12%",
  "728万円",
  "3.2日",
  "£2",
  "₩500",
  "₿0.1",
];

it.each([
  ["stat", "metric"],
  ["sum", "term"],
])("%s preserves currency amounts in notation and JSON", (kind, word) => {
  const source =
    `${kind} Amounts\nstep Read\n  say Show the amounts.\n` +
    amounts.map((value, i) => `  ${word} amount${i}: ${value}`).join("\n");
  const read = parseNotation(source, { lang: "en" });
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  expect(read.diagram.steps[0]?.events.map((event) => (event as NumericTile).value)).toEqual(
    amounts,
  );
  expect(parseNotation(printNotation(read.diagram), { lang: "en" })).toMatchObject(read);
  const json = JSON.parse(printJson(read.diagram));
  expect(readDiagram(json, { lang: "en" })).toMatchObject({ ok: true, diagram: read.diagram });
});

it.each(["abc", "$", "$x"])("rejects %s in notation and JSON", (value) => {
  const source = "stat Amount\nstep Read\n  say Show the amount.\n  metric a: ";
  expect(parseNotation(source + value, { lang: "en" })).toMatchObject({
    ok: false,
    errors: [{ line: 4 }],
  });
  const valid = parseNotation(source + "$1", { lang: "en" });
  if (!valid.ok) throw new Error(JSON.stringify(valid.errors));
  const json = JSON.parse(printJson(valid.diagram, { formatVersion: 2 }));
  json.steps[0].events[0].value = value;
  expect(readDiagram(json, { lang: "en" }).ok).toBe(false);
});

it("separates the sign, leading currency, numeric value and unit", () => {
  expect(readAmount("-$72,800")).toEqual({ value: -72800, symbol: "$", unit: "", group: true });
  expect(readAmount("€1.5M")).toEqual({ value: 1.5, symbol: "€", unit: "M", group: false });
  expect(readAmount("728万円")).toEqual({ value: 728, symbol: "", unit: "万円", group: false });
});
