import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { parseNotation, printNotation, validateDiagram } from "../src/core";
import { drawDiagram, drawOverview } from "../src/render/draw";
import type { PartLayout } from "../src/blocks/box/picture";
import "../src/kind-use/layers";
import "../src/kind-use/match";
import "../src/kind-use/nest";
import "../src/kind-use/net";
import "../src/kind-use/plan";
import "../src/kind-use/steps";
import "../src/kind-use/compare";
import "../src/kind-use/table";
import "../src/kind-use/er";

const kinds = ["layers", "match", "nest", "net", "steps", "compare", "table"] as const;
const example = (kind: string, lang: "ja" | "en") =>
  readFileSync(
    new URL(`../examples/field-${kind}${lang === "en" ? ".en" : ""}.dragon`, import.meta.url),
    "utf8",
  );

describe.each(kinds)("%s", (kind) => {
  test.each(["ja", "en"] as const)(
    "reads and rewrites %s notation and renders both designs",
    (lang) => {
      const parsed = parseNotation(example(kind, lang), { lang });
      if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
      expect(parsed.diagram.kind).toBe(kind);
      const raw = validateDiagram(JSON.parse(JSON.stringify(parsed.diagram)), { lang });
      expect(raw.ok).toBe(true);
      expect(parseNotation(printNotation(parsed.diagram), { lang })).toEqual(parsed);
      for (const design of ["classic", "handwritten"] as const) {
        const drawing = drawDiagram(parsed.diagram, { design, figure: true, lang });
        expect(drawing.svg).toContain("data-picture-part");
      }
      const live = drawDiagram(parsed.diagram, { design: "handwritten", lang, still: true });
      expect(live.svg).toContain("data-reveal");
    },
  );
});

test("allows explanatory text and an alternate scene on table rows", () => {
  const lines = [
    "table Plans [scenes: pick]",
    "column standard as Standard",
    "column express as Express [main]",
    "step Today",
    "  say The published prices.",
    "  row Price: 500 yen, 800 yen",
    "scene Holiday",
    "  step Holiday price",
    "    say Prices on holidays.",
    "    row Price: 600 yen, 900 yen",
    "end",
  ];
  const parsed = parseNotation(lines.join(String.fromCharCode(10)), { lang: "en" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  expect(parsed.diagram.scenes?.list[0]?.steps[0]?.body).toBe("Prices on holidays.");
  expect(parseNotation(printNotation(parsed.diagram), { lang: "en" })).toEqual(parsed);
  expect(drawDiagram(parsed.diagram, { design: "handwritten", lang: "en" }).scenes).toHaveLength(1);
});

test("reports the row with the wrong number of cells", () => {
  const parsed = parseNotation(
    "compare A\ncolumn a\ncolumn b\nstep Compare\n  row Fields: 1, 2, 3",
    { lang: "en" },
  );
  expect(parsed.ok).toBe(false);
  if (!parsed.ok)
    expect(parsed.errors[0]).toMatchObject({
      line: 5,
      message: expect.stringContaining("2 comma-separated"),
    });
});

test("preserves a comma in a quoted cell", () => {
  const parsed = parseNotation(
    'compare A\ncolumn a\ncolumn b\nstep Compare\n  row Cost: "1,000 yen", 500 yen',
  );
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  expect(parsed.diagram.steps[0]?.events[0]).toMatchObject({ cells: ["1,000 yen", "500 yen"] });
});

test("reports an unresolved or circular scope", () => {
  for (const source of ["nest A\nbox a [in: b]", "nest A\nbox a [in: b]\nbox b [in: a]"]) {
    const parsed = parseNotation(source);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.errors[0]?.line).toBe(2);
  }
});

test("keeps the ER table declaration separate from the table heading", () => {
  const source =
    "er Data\ntable order as Order\n  field id: 1 [key]\nstep Read\n  say Read the key.\n  pick order.id";
  const parsed = parseNotation(source, { lang: "en" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  expect(parsed.diagram.blocks.table?.[0]?.id).toBe("order");
  expect(parsed.diagram.blocks.comparison).toBeUndefined();
});

test("raises the selection on match wires and marks network count levels", () => {
  const match = parseNotation(example("match", "ja"));
  if (!match.ok) throw new Error(JSON.stringify(match.errors));
  const matching = drawOverview(match.diagram, { design: "handwritten", lang: "ja" });
  expect(matching.svg).toContain('data-wire-layer="top"');

  const notation = `net Counts
box a [main]
box b
box c
box d
box e
step Calls
  say Count the calls.
  a -> b: 0.8 calls
  a -> c: 0.6 calls
  a -> d: 0.4 calls
  a -> e: 0.2 calls`;
  const draw = (text: string) => {
    const parsed = parseNotation(text);
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    return drawOverview(parsed.diagram, { design: "handwritten", lang: "en" }).layout as PartLayout;
  };
  const network = draw(notation);
  expect(network.wireLegend).toBeUndefined();
  const lines = network.picture.filter((part) => part.wire);
  expect(new Set(lines.map((part) => part.wire!.width)).size).toBe(1);
  for (const [i, count] of [4, 3, 2, 1].entries()) {
    const levels = network.picture.filter((part) => part.id.startsWith(`level-${i}-`));
    expect(levels).toHaveLength(4);
    expect(levels.filter((part) => part.face === "var(--ink)")).toHaveLength(count);
  }
  const mixed = draw(notation.replace("0.2 calls", "Few calls"));
  expect(mixed.picture.some((part) => part.id.startsWith("level-"))).toBe(false);
});

test("keeps explicit box colors and hatches reused network group colors", () => {
  const parsed = parseNotation(`net Groups
group g1 as First [color: blue]
  box a
end
group g2 as Second [color: amber]
  box b
end
group g3 as Third [color: violet]
  box c
end
group g4 as Fourth [color: green]
  box d
end
group g5 as Fifth
  box e
  box f [color: rose]
end
step Connections
  say Connect the boxes.
  a -> b: Sends
  a -> c: Sends
  a -> d: Sends
  a -> e: Sends
  a -> f: Sends`);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  expect(parseNotation(printNotation(parsed.diagram))).toEqual(parsed);
  const layout = drawOverview(parsed.diagram, { design: "handwritten", lang: "en" })
    .layout as PartLayout;
  expect(layout.wireLegend?.at(-1)).toMatchObject({ label: "Fifth", hatched: true });
  expect(layout.picture.find((part) => part.id === "e")?.quantity).toBe("face");
  expect(layout.picture.find((part) => part.id === "f")?.role).toBe("rose");
  expect(layout.picture.find((part) => part.id === "f")?.quantity).toBeUndefined();
});

test("uses hatched swatches for the three states of a calendar plan", () => {
  const parsed = parseNotation(`plan Release
scale 2027-02-01 2027-02-28
task first as Prepare 2027-02-01 2027-02-04
task next as Test 2027-02-05 2027-02-19
task last as Publish 2027-02-20 2027-02-25
step Today
  say Work in progress.
  now -> 2027-02-12`);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const plan = drawOverview(parsed.diagram, { design: "handwritten", lang: "en" });
  expect(plan.layout.wireLegend).toEqual([
    { label: "Done", swatch: "sand", hatched: true },
    { label: "In progress", swatch: "blue", hatched: true },
    { label: "Coming up", swatch: "paper", hatched: true },
  ]);
  expect(plan.svg).toContain('data-picture-part="row-first"');
});
