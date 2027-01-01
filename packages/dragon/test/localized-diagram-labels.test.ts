import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parseNotation } from "../src/core";
import "../src/kind-use/architecture";
import "../src/kind-use/chart";
import "../src/kind-use/time";
import "./built-globals";
import { drawOverview } from "../src/render/draw";
import { svgTexts } from "../src/export/page";
import { displayDate, displayMonth, englishAxisValue } from "../src/blocks/scale/calendar";
import { captionObstructions } from "../src/layout/caption-room";
import { isTechnologyInfo } from "../src/blocks/pop/info-logos";

const draw = (source: string) => {
  const parsed = parseNotation(source, { lang: "en" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return drawOverview(parsed.diagram, { lang: "en" });
};

for (const name of ["return-check", "photo-delivery"]) {
  it(`fits English captions in ${name}`, () => {
    const source = readFileSync(new URL(`../examples/${name}.en.dragon`, import.meta.url), "utf8");
    expect(captionObstructions(draw(source).layout)).toEqual([]);
  });
}

it("fits the same shop captions with authored rows and inferred rows", () => {
  const example = readFileSync(new URL("../examples/shop.en.dragon", import.meta.url), "utf8");
  const manual = readFileSync(
    new URL("./fixtures/routed-rows/en-row.dragon", import.meta.url),
    "utf8",
  );
  expect(manual).toMatch(/^row /mu);
  for (const input of [example, manual]) {
    const { layout } = draw(input);
    expect(captionObstructions(layout)).toEqual([]);
    expect(new Set(layout.boxes.map(({ cx }) => Math.round(cx))).size).toBe(4);
  }
});

it("adds amounts to a donut only when its notation names a unit", () => {
  const source = `chart Spending [shape: donut]
item rent as Rent
item other as Other
step Total
  say Monthly spending.
  set rent: 32000
  set other: 68000`;
  expect(svgTexts(draw(source).svg)).not.toContain("32,000円");
  const amounts = svgTexts(draw(source.replace("shape: donut", "shape: donut, unit: 円")).svg);
  expect(amounts).toEqual(expect.arrayContaining(["32,000円", "32%"]));
});

it("writes English calendar dates and distinguishes axis words from suffixes", () => {
  expect(displayDate("2027-01-10", "en")).toBe("Jan 10");
  expect(displayDate("2027-01-10", "ja")).toBe("1月10日");
  expect(displayMonth("2027-01-10", true)).toBe("Jan 2027");
  expect(englishAxisValue("day", "8-11")).toBe("day 8-11");
  expect(englishAxisValue("min", "3")).toBe("3min");
});

it("uses the same technology heading names without case distinctions", () => {
  for (const heading of ["技術", "使っている技術", "Technology", "tech", "Built with"])
    expect(isTechnologyInfo({ title: heading })).toBe(true);
  expect(isTechnologyInfo({ title: "Hosted by" })).toBe(false);
});

it("keeps the full history beside a four-stage donut", () => {
  const { svg } = draw(`chart Sales [shape: donut, unit: $]
item a as Shoes
item b as Boots
step January
  say Share in January.
  set a: 32
  set b: 68
step February
  say Share in February.
  set a: 40
  set b: 60
step March
  say Share in March.
  set a: 54
  set b: 46
step April
  say Share in April.
  set a: 64
  set b: 36`);
  expect(svgTexts(svg)).toEqual(expect.arrayContaining(["January", "April", "64%"]));
});
