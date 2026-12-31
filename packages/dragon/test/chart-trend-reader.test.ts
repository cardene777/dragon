import { describe, expect, it } from "vitest";
import { parseNotation, printJson, printNotation, readDiagram } from "../src/core";
import "../src/kind-use/chart";
import "../src/blocks/icon/sets-all";
import { parts } from "../src/kinds/chart";
import { layoutChart } from "../src/kinds/chart/layout";
import { trendFrame } from "../src/layout/chart/trend-frame";
import { withDesign, withReaderParts } from "../src/look/design";
import { toModel } from "../src/model";
import { notationJsonSchema } from "../src/notation-json-schema";
import "./built-globals";

const source = (shape = "line", head = "", item = "") => `chart Sales [shape: ${shape}${head}]
item shoes as Shoes${item}
step April
  say The shop opens.
  set shoes: 12
step May
  say Sales increase.
  set shoes: 18`;

function read(notation: string) {
  const parsed = parseNotation(notation);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.diagram;
}

describe("trend chart notation", () => {
  it("zooms a close positive range and preserves the explicit zero baseline", () => {
    const weights = (head = "") => source("line", head).replace("12", "68.1").replace("18", "72.4");
    const frame = (text: string) =>
      withDesign("handwritten", () => withReaderParts(() => trendFrame(toModel(read(text)), "en")));
    const auto = frame(weights());
    expect(auto.low).toBeGreaterThan(60);
    expect(auto.low).toBeLessThan(68.1);
    expect(frame(weights(", axis: zero")).low).toBe(0);
    expect(frame(source()).low).toBe(0);
    const roundtrip = readDiagram(JSON.parse(printJson(read(weights(", axis: zero")))));
    expect(roundtrip.ok && printNotation(roundtrip.diagram)).toContain("axis: zero");
  });
  it.each([
    [1, "curve", source("line", ", curve: smoth")],
    [1, "tag", source("line", ", tag: x")],
    [1, "axis", source("bar", ", axis: on")],
    [2, "draw", source("line", "", " [draw: ribon]")],
    [2, "mark", source("line", "", " [mark: maru]")],
    [2, "draw", source("bar", "", " [draw: line]")],
    [2, "pattern", source("line", "", " [pattern: stripe]")],
    [2, "sho", source("line", "", " [icon: tabler:sho]")],
    [2, "icon", source("bar", "", " [icon: tabler:shoe]")],
    [2, "pattern", source("dots", "", " [pattern: dots]")],
  ])("reports invalid settings at line %s for %s", (line, word, notation) => {
    for (const lang of ["ja", "en"] as const) {
      const bad = parseNotation(notation, { lang });
      if (bad.ok) throw new Error(`Accepted ${notation}`);
      const error = bad.errors[0]!;
      expect(error.line).toBe(line);
      expect(error.column).toBeGreaterThan(1);
      expect(error.message).toContain(word);
    }
  });

  it("round-trips chart and item settings and disallows them on other shapes in JSON", () => {
    const diagram = read(
      source(
        "line",
        ", curve: steps, tag: icon, back: strips, axis: off",
        " [icon: tabler:shoe, draw: ribbon, mark: circle, pattern: dots]",
      ),
    );
    const authored = JSON.parse(printJson(diagram));
    const restored = readDiagram(authored);
    if (!restored.ok) throw new Error(JSON.stringify(restored.errors));
    expect(restored.diagram).toEqual(diagram);
    expect(read(printNotation(restored.diagram))).toEqual(diagram);
    expect(readDiagram({ ...authored, shape: "bar" }).ok).toBe(false);
    const { properties } = notationJsonSchema("chart");
    expect(properties).toHaveProperty("curve");
    expect(properties.axis).toMatchObject({ enum: ["on", "off", "zero"] });
    expect(properties.items).toMatchObject({
      items: { anyOf: [expect.any(Object), { properties: { pattern: expect.any(Object) } }] },
    });
  });

  it("draws the ribbon and its weave, and keeps the previous line in classic and follow views", () => {
    const diagram = toModel(
      read(source("line", ", curve: smooth", " [draw: ribbon, pattern: grid]")),
    );
    const legacy = layoutChart(diagram, { lang: "en", figure: true });
    expect(parts.layout(diagram, "en", { figure: true })).toEqual(legacy);
    withDesign("handwritten", () =>
      withReaderParts(() => {
        const picture = parts.layout(diagram, "en", { figure: true });
        if (!("picture" in picture)) throw new Error("Expected the trend picture");
        expect(picture.picture.find((part) => part.id === "band-shoes")?.wire?.pattern).toBe(
          "grid",
        );
        const follow = { ...diagram, view: "follow" as const };
        expect(parts.layout(follow, "en", { figure: true })).toEqual(
          layoutChart(follow, { lang: "en", figure: true }),
        );
      }),
    );
  });
});
