import { expect, it } from "vitest";
import { parseNotation, printJson, printNotation, readDiagram } from "../src/core";
import "../src/kind-use/sankey";
import { flowCards } from "../src/layout/sankey/flow-cards";
import { flowPlan } from "../src/layout/sankey/flow-plan";
import { readerSankey } from "../src/layout/sankey/reader-layout";
import { withDesign, withReaderParts } from "../src/look/design";
import { toModel } from "../src/model";
import "./built-globals";

const source = `sankey 配り先
box a as 店 [icon: cart, color: blue]
box b as 仮置き
box c as 届け先 [color: green]
step 分ける
  say 荷物を分ける。
  a -> b: 12個
  a -> c: 4個
  b -> c: 8個`;

const read = (text: string) => {
  const parsed = parseNotation(text, { lang: "ja" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.diagram;
};
const handheld = <T>(draw: () => T) => withDesign("handwritten", () => withReaderParts(draw));

it.each(["cards", "squares", "bands"] as const)(
  "round-trips Sankey %s and its box icon",
  (shape) => {
    const diagram = read(source.replace("配り先", `配り先 [shape: ${shape}]`));
    const versionless = JSON.parse(printJson(diagram));
    expect(versionless.shape).toBe(shape);
    expect(diagram.blocks.box?.[0]?.icon).toBe("cart");
    const restored = readDiagram(versionless, { lang: "ja" });
    expect(restored.ok && restored.diagram).toEqual(diagram);
    expect(read(printNotation(diagram))).toEqual(diagram);
  },
);

it("draws cards, proportion bars, squares and bands and reserves an intermediate lane", () => {
  const model = toModel(read(source));
  const plan = flowPlan(model);
  expect(plan.columns).toHaveLength(3);
  expect(plan.flows.find((flow) => flow.from === "a" && flow.to === "c")?.way).toHaveLength(3);
  const cards = handheld(() => flowCards(model, "ja", false));
  expect(cards.layout.picture.find((part) => part.id === "a")?.glyph?.name).toBe("cart");
  expect(cards.layout.picture.find((part) => part.id === "share-a")?.box?.w).toBeGreaterThan(0);
  expect(cards.layout.picture.find((part) => part.id === "amount-1")?.words?.[0]?.text).toBe("4個");
  const squares = handheld(() => readerSankey(model, "ja", "squares"));
  expect(squares.picture.some((part) => part.id === "square-a-0")).toBe(true);
  expect(squares.picture.find((part) => part.id === "note")?.words?.[0]?.text).toMatch(
    /^1マスが.*個を表す$/u,
  );
  const band = handheld(() => readerSankey(model, "ja", "bands"));
  expect(band.picture.find((part) => part.id === "flow-1")?.area).toMatch(/^M.*Z$/u);
});

it("uses bands when amount chips cannot fit and preserves explicit cards", () => {
  const targets = ["x", "y", "z", "u", "v", "w"];
  const starts = ["a", "b", "c", "d", "e", "f"];
  const model = toModel(
    read(
      [
        "sankey 配り先",
        ...[...starts, ...targets].map((id) => `box ${id}`),
        "step 流す",
        "  say 荷物を流す。",
        ...starts.flatMap((id) => targets.map((to) => `  ${id} -> ${to}: 100個`)),
      ].join("\n"),
    ),
  );
  handheld(() => {
    expect(flowCards(model, "ja", false).crowded).toBe(true);
    expect(readerSankey(model, "ja").picture.some((part) => part.id === "pillar-a")).toBe(true);
    expect(readerSankey(model, "ja", "cards").picture.some((part) => part.id === "share-a")).toBe(
      true,
    );
  });
});

it.each([
  ["配り先 [shape: band]", "配り先", 1, "bands"],
  ["[icon: cart, color: blue, note: 荷物]", "[icon: cart, color: blue]", 2, "note"],
  ["配り先 [pattern: none]", "配り先", 1, "pattern"],
  ["[icon: cart, color: blue, pattern: none]", "[icon: cart, color: blue]", 2, "pattern"],
])("rejects invalid Sankey notation at the right line", (bad, good, line, word) => {
  const parsed = parseNotation(source.replace(good, bad), { lang: "ja" });
  if (parsed.ok) throw new Error("Unexpected valid notation");
  expect(parsed.errors[0]).toMatchObject({ line, message: expect.stringContaining(word) });
  expect(parsed.errors[0]?.column).toBeGreaterThan(1);
});
