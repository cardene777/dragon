import { describe, expect, it } from "vitest";
import { parseNotation, printJson, printNotation, readDiagram } from "../src/core";
import "../src/kind-use/chart";
import { parts } from "../src/kinds/chart";
import { chartOverview, layoutChart } from "../src/kinds/chart/layout";
import { patternOf } from "../src/layout/chart/reader-values";
import { withDesign, withReaderParts } from "../src/look/design";
import { toModel } from "../src/model";
import "./built-globals";

const nested = `chart Budget [shape: donut, pattern: none]
item daily as Daily [pattern: grid]
item food as Food [in: daily, pattern: dots]
item travel as Travel [in: daily]
item savings as Savings
step Allocate
  say Split the budget.
  set food: 30
  set travel: 20
  set savings: 50`;

function read(notation: string) {
  const result = parseNotation(notation);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.diagram;
}

function expectError(notation: string, line: number, word: string) {
  for (const lang of ["ja", "en"] as const) {
    const result = parseNotation(notation, { lang });
    if (result.ok) throw new Error(`Unexpected valid notation: ${notation}`);
    expect(result.errors[0]).toMatchObject({ line, message: expect.stringContaining(word) });
    expect(result.errors[0]?.column).toBeGreaterThan(1);
  }
}

describe("nested rings and chart patterns", () => {
  it("round-trips chart patterns and the nested items", () => {
    const diagram = read(nested);
    const json = JSON.parse(printJson(diagram));
    const result = readDiagram(json);
    expect(result.ok && result.diagram).toEqual(diagram);
    expect(read(printNotation(diagram))).toEqual(diagram);
    const missingParent = structuredClone(json);
    missingParent.items[1].in = "unknown";
    expect(readDiagram(missingParent)).toMatchObject({
      ok: false,
      errors: [
        expect.objectContaining({
          pointer: "/items/1/in",
          message: expect.stringMatching(/unknown.*food.*top-level item declared earlier/u),
        }),
      ],
    });
    const invalidSet = JSON.parse(printJson(diagram, { formatVersion: 2 }));
    invalidSet.steps[0].events[0].item = "daily";
    expect(readDiagram(invalidSet)).toMatchObject({
      ok: false,
      errors: expect.arrayContaining([
        expect.objectContaining({ pointer: "/steps/0/events/0/item" }),
      ]),
    });
  });

  it("reports invalid parents, the third level, non-ring nesting and values on totals", () => {
    expectError(nested.replace("shape: donut", "shape: bar"), 3, "in");
    expectError(
      nested.replace("in: daily, pattern: dots", "in: unknown, pattern: dots"),
      3,
      "unknown",
    );
    expectError(
      nested.replace("item travel as Travel [in: daily]", "item travel as Travel [in: food]"),
      4,
      "food",
    );
    expectError(nested.replace("set food: 30", "set daily: 30"), 8, "daily");
  });

  it("rejects both pattern locations for dots", () => {
    const header = "chart Budget [shape: dots]";
    const steps = "step Allocate\n  say Count the budget.\n  set food: 30";
    expectError(header.replace("]", ", pattern: none]") + "\nitem food\n" + steps, 1, "pattern");
    expectError(header + "\nitem food [pattern: none]\n" + steps, 2, "pattern");
  });

  it("resolves item overrides and reverses the inherited pattern for repeated colors", () => {
    expect(patternOf({}, {})).toBe("stripes");
    expect(patternOf({ pattern: "none" }, {})).toBe("none");
    expect(patternOf({ pattern: "none" }, {}, true)).toBe("stripes");
    expect(patternOf({ pattern: "grid" }, {}, true)).toBe("none");
    expect(patternOf({ pattern: "none" }, { pattern: "dots" }, true)).toBe("dots");
  });

  it("draws unpatterned parent segments and keeps the classic view on one ring", () => {
    const diagram = toModel(read(nested));
    const chart = diagram.chart!;
    const leaves = {
      ...diagram,
      chart: { ...chart, items: chart.items.filter(({ id }) => id !== "daily") },
    };
    expect(parts.layout(diagram, "en", {})).toEqual(layoutChart(leaves, { lang: "en" }));
    withDesign("handwritten", () =>
      withReaderParts(() => {
        const drawn = parts.layout(diagram, "en", { figure: true });
        if (!("picture" in drawn)) throw new Error("Expected a picture");
        const legacy = layoutChart(leaves, { lang: "en", figure: true });
        expect(parts.overview?.(drawn)).toEqual(chartOverview(legacy));
        const pattern = (id: string) => drawn.picture.find((part) => part.id === id)?.pattern;
        expect(pattern("daily")).toBe("none");
        expect(pattern("food")).toBe("dots");
        expect(pattern("travel")).toBe("grid");
        expect(pattern("savings")).toBe("none");
      }),
    );
  });
});
