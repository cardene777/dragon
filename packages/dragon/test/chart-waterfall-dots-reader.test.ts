import { expect, it } from "vitest";
import { parseNotation, printJson, printNotation, readDiagram } from "../src/core";
import "../src/kind-use/chart";
import { readerFacts } from "../src/blocks/pop/reader-fields";
import { readerDots } from "../src/layout/chart/reader-dots";
import { readerWaterfall } from "../src/layout/chart/reader-waterfall";
import { withDesign, withReaderParts } from "../src/look/design";
import { toModel } from "../src/model";
import "./built-globals";

const waterfall = `chart 残り [shape: waterfall, pattern: none]
item start as 始め [icon: cart]
item spend as 出費 [pattern: dots]
item earn as 収入
item end as 終わり
step 数える
  say 始めから終わりまで数える。
  set start: 100
  set spend: -130
  set earn: 60
  set end: 30`;

const dots = `chart 使った人 [shape: dots, mark: person, unit-label: 人]
item a
item b
item c
item d
item e
item f
step 数える
  say 人数を数える。
  set a: 40
  set b: 20
  set c: 15
  set d: 10
  set e: 10
  set f: 5`;

const read = (text: string) => {
  const parsed = parseNotation(text, { lang: "ja" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.diagram;
};

function roundTrip(text: string) {
  const diagram = read(text);
  const back = readDiagram(JSON.parse(printJson(diagram)), { lang: "ja" });
  expect(back.ok && back.diagram).toEqual(diagram);
  expect(read(printNotation(diagram))).toEqual(diagram);
  return toModel(diagram);
}

const reader = <T>(draw: () => T) => withDesign("handwritten", () => withReaderParts(draw));

it.each(["rows", "line", "arrows"] as const)(
  "keeps the waterfall form %s and draws its own parts",
  (form) => {
    const model = roundTrip(waterfall.replace("pattern: none", `pattern: none, form: ${form}`));
    const result = reader(() => readerWaterfall(model, "ja"));
    const parts = result.picture;
    if (form === "rows") {
      const row = parts.find((part) => part.id === "row-start");
      expect(row?.glyph?.name).toBe("cart");
      expect(parts.find((part) => part.id === "spend")?.pattern).toBe("dots");
      expect(parts.some((part) => part.id === "zero")).toBe(true);
      expect(parts.some((part) => part.id === "kept-spend")).toBe(false);
    } else if (form === "line") {
      expect(parts.find((part) => part.id === "step-1")?.wire?.path).toContain("C");
    } else {
      expect(parts.find((part) => part.id === "spend")?.area).toMatch(/^M.*Z$/u);
      expect(parts.find((part) => part.id === "step-1")?.wire?.dashed).toBe(true);
    }
    const detail = readerFacts(model, "ja");
    expect(detail.get("start")?.fields?.map((field) => field.name)).toEqual(["値"]);
    expect(detail.get("end")?.fields?.map((field) => field.name)).toEqual(["値"]);
    expect(detail.get("spend")?.fields?.map((field) => field.name)).toEqual(["減少", "累計"]);
  },
);

it("preserves dots, uses a hollow person and omits duplicate shares for a total of 100", () => {
  const model = roundTrip(dots);
  const parts = reader(() => readerDots(model, "ja")).picture;
  expect(parts.find((part) => part.id === "dot-a-0")?.dot?.shape).toBe("person");
  expect(parts.find((part) => part.id === "dot-f-0")?.dot?.hollow).toBe(true);
  expect(parts.find((part) => part.id === "row-a")?.words?.map((word) => word.text)).toEqual([
    "a",
    "40人",
  ]);
  const plain = reader(() =>
    readerDots(toModel(read(dots.replace(", mark: person", ""))), "ja"),
  ).picture;
  expect(plain.find((part) => part.id === "dot-f-0")?.dot?.shape).toBe("square");
});

it("shows an exact fractional unit even when the item counts are whole numbers", () => {
  const model = toModel(read(dots.replace("unit-label: 人", "unit: 0.5")));
  const parts = reader(() => readerDots(model, "ja")).picture;
  expect(parts.find((part) => part.id === "sheet")?.words?.[0]?.text).toBe("1つの絵が0.5を表す");
});

it("includes unassigned dots when computing the plotted and detail shares", () => {
  const model = toModel(read(dots + "\n  set none: 100"));
  const parts = reader(() => readerDots(model, "ja")).picture;
  expect(parts.find((part) => part.id === "row-none")?.words?.map((word) => word.text)).toEqual([
    "どれにも入らない",
    "100人",
    "50%",
  ]);
  const details = readerFacts(model, "ja");
  expect(details.get("a")?.fields?.find((field) => field.name === "割合")?.value).toBe("20%");
  expect(details.get("none")?.fields?.find((field) => field.name === "割合")?.value).toBe("50%");
});

it.each([
  [waterfall.replace("pattern: none", "form: bars"), /rows.*line.*arrows/u],
  [dots.replace("mark: person", "mark: star"), /circle.*person/u],
  [dots.replace("mark: person", "form: rows"), /form.*waterfall/u],
  [waterfall.replace("pattern: none", "mark: person"), /mark.*dots/u],
] as const)("reports an invalid header with a location and valid choices", (text, message) => {
  const parsed = parseNotation(text, { lang: "ja" });
  if (parsed.ok) throw new Error("Unexpected valid notation");
  expect(parsed.errors[0]?.line).toBe(1);
  expect(parsed.errors[0]?.column).toBeGreaterThan(1);
  expect(parsed.errors[0]?.message).toMatch(message);
});
