import { describe, expect, it } from "vitest";
import { parseNotation, printJson, printNotation, readDiagram } from "../src/core";
import "../src/kind-use/chart";
import { parts } from "../src/kinds/chart";
import { chartOverview, layoutChart } from "../src/kinds/chart/layout";
import { chartTable } from "../src/layout/chart/reader-values";
import { withDesign, withReaderParts } from "../src/look/design";
import { toModel } from "../src/model";
import { notationJsonSchema } from "../src/notation-json-schema";
import "./built-globals";

const notation = `chart Sales [shape: column]
item shoes as Shoes [color: slate]
item hats as Hats [color: green]
step January
  say Compare the first month.
  set shoes: 10
  set hats: 15
step February
  say Compare the second month.
  set shoes: 15
  set hats: 25`;

function read(source = notation) {
  const parsed = parseNotation(source);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.diagram;
}

describe("horizontal and vertical bars", () => {
  it("round-trips authored column charts and advertises the shape", () => {
    const diagram = read();
    const json = JSON.parse(printJson(diagram));
    expect(json.shape).toBe("column");
    const restored = readDiagram(json);
    expect(restored.ok && restored.diagram).toEqual(diagram);
    if (restored.ok) expect(read(printNotation(restored.diagram))).toEqual(diagram);
    const schema = notationJsonSchema("chart");
    expect(schema.properties).toHaveProperty(["shape", "enum"], expect.arrayContaining(["column"]));
    for (const lang of ["ja", "en"] as const) {
      const bad = parseNotation(notation.replace("column", "columm"), { lang });
      expect(bad.ok).toBe(false);
      if (!bad.ok) expect(bad.errors[0]?.message).toContain("column");
    }
  });

  it("draws columns with a flat baseline and keeps the horizontal fallback", () => {
    const model = toModel(read());
    const bar = toModel(read(notation.replace("column", "bar")));
    const legacy = parts.layout(bar, "en", {});
    expect(parts.layout(model, "en", {})).toEqual(legacy);
    if (!("chart" in legacy)) throw new Error("Expected the legacy layout");
    withDesign("handwritten", () =>
      withReaderParts(() => {
        const layout = parts.layout(model, "en", { figure: true });
        if (!("picture" in layout)) throw new Error("Expected the column picture");
        const bars = layout.picture.filter((part) => part.quantity === "face");
        expect(bars).toHaveLength(4);
        expect(bars.every((part) => part.area?.endsWith("Z"))).toBe(true);
        expect(bars.filter((part) => part.tone === "sand")).toHaveLength(2);
        const old = layoutChart(bar, { lang: "en", figure: true });
        expect(parts.layout({ ...bar, view: "follow" }, "en", { figure: true })).toEqual(old);
        expect(parts.overview?.(layout)).toEqual(chartOverview(old));
      }),
    );
  });

  it("includes values outside the named items and retains the earlier values", () => {
    const model = toModel(read(notation.replace("set hats: 15", "set hats: 15\n  set none: 3")));
    const table = chartTable(model, "en");
    expect(table.items.at(-1)).toEqual({ id: "none", name: "In none", color: "slate" });
    expect(table.rows).toEqual([
      [10, 15, 3],
      [15, 25, 3],
    ]);
  });
});
