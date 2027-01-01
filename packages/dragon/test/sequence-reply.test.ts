import { expect, it } from "vitest";
import { parseNotation, printJson, printNotation, readDiagram } from "../src/core";
import "../src/kind-use/sequence";
import { drawOverview } from "../src/render/draw";
import "./built-globals";

const source = `sequence Order
box a as Customer
box b as Shop
step Order
  a -> b: Checkout [reply]
step Confirm
  b -> a: Accepted [send]`;

it("lets explicit reply and send override inferred direction, and round-trips both flags", () => {
  const parsed = parseNotation(source);
  expect(parsed.ok).toBe(true);
  if (!parsed.ok) return;
  expect(drawOverview(parsed.diagram).layout.edges.map((edge) => !!edge.dashed)).toEqual([
    true,
    false,
  ]);
  expect(printNotation(parsed.diagram)).toContain("[reply]");
  expect(printNotation(parsed.diagram)).toContain("[send]");
  const json = JSON.parse(printJson(parsed.diagram));
  expect(json.steps.map((step: { lines: object[] }) => step.lines[0])).toEqual([
    expect.objectContaining({ reply: true }),
    expect.objectContaining({ send: true }),
  ]);
  expect(readDiagram(json)).toMatchObject({ ok: true, diagram: parsed.diagram });
});

it("rejects writing both flags on the same line", () => {
  expect(parseNotation(source.replace("[reply]", "[reply, send]"))).toMatchObject({ ok: false });
});
