import { expect, it } from "vitest";
import { layoutBand } from "../src/kinds/cycle/layout";
import { cycleShape } from "../src/layout/cycle/shape";
import { BAND_LOOK } from "../src/look/cycle";
import { withDesign, withReaderParts } from "../src/look/design";
import { toModel } from "../src/model";
import { parseNotation } from "../src/parser";
import { drawOverview } from "../src/render/draw";
import "../src/kind-use/cycle";
import "../src/kind-use/steps";
import "./built-globals";
import "../src/core";
import "../src/render/look-all";

function read(source: string) {
  const result = parseNotation(source, { lang: "en" });
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.diagram;
}

function overview(source: string) {
  return drawOverview(read(source), { design: "handwritten", lang: "en" });
}

function loop(count: number, shape = "ring") {
  return [
    `cycle The work [shape: ${shape}]`,
    ...Array.from({ length: count }, (_, i) => `box s${i} as Task ${i + 1}`),
    ...Array.from({ length: count }, (_, i) => [
      `step Task ${i + 1}`,
      "  say Continue to the next task.",
      `  s${i} -> s${(i + 1) % count}`,
    ]).flat(),
  ].join("\n");
}

it("keeps short rings at the same paper width and only highlights a written main", () => {
  const small = overview(loop(3));
  const large = overview(loop(8));
  expect(small.layout.width).toBeCloseTo(large.layout.width);
  expect(small.svg.includes(' data-box-focus=""')).toBe(false);
  const written = overview(loop(3).replace("as Task 1", "as Task 1 [main]"));
  expect(written.svg.includes(' data-box-focus=""')).toBe(true);
});

it("selects the same default shape from notation JSON and the model", () => {
  const diagram = read(
    loop(6, "groups")
      .replace(" [shape: groups]", "")
      .replace("step Task 2\n  say Continue to the next task.\n", "")
      .replace("step Task 4\n  say Continue to the next task.\n", ""),
  );
  expect(cycleShape(diagram)).toBe("groups");
  expect(cycleShape(toModel(diagram))).toBe("groups");
});

it("uses the line length for the gap between rows of step cards", () => {
  const { layout } = overview(
    ["steps Get ready", ...Array.from({ length: 7 }, (_, i) => `box s${i} as Task ${i + 1}`)].join(
      "\n",
    ),
  );
  const first = layout.boxes[0]!;
  const right = layout.boxes[1]!;
  const below = layout.boxes.find((box) => box.y > first.y)!;
  expect(below.y - first.y - first.h).toBeCloseTo(right.x - first.x - first.w);
});

it("fits timed bands proportionally without forcing a name into a narrow segment", () => {
  const widths = (times: number[]) => {
    const timed = loop(3, "band").replace(
      /as Task (\d)/gu,
      (_, n: string) => `as Task ${n} [time: ${times[Number(n) - 1]}min]`,
    );
    const diagram = toModel(read(timed));
    return withDesign("handwritten", () =>
      withReaderParts(() => layoutBand(diagram, "en", { figure: true })),
    )
      .segments.filter((segment) => segment.round === 0)
      .map(({ w }) => w + BAND_LOOK.gap - BAND_LOOK.point);
  };
  const [a, b, c] = widths([1, 2, 1]);
  expect(b).toBeCloseTo(2 * a!);
  expect(c).toBeCloseTo(a!);
  expect(widths([1, 120, 1]).every((w, _, all) => w === all[0])).toBe(true);
});
