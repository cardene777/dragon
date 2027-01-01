import { describe, expect, it } from "vitest";
import { pageHtml } from "../src/export/html";
import { planPage } from "../src/export/page";
import { figuresIn, readFigure, writeFigure } from "../src/html-form/figure";
import { parseHtml } from "../src/html-form/html";
import { parseNotation } from "../src/parser";
import { printNotation } from "../src/printer";
import { fromModel } from "../src/model";
import { drawDiagram, renderDiagram } from "../src/render/draw";
import type { PartLayout } from "../src/blocks/box/picture";
import { readDiagram } from "../src/version";
import "../src/kind-use/architecture";
import "../src/kind-use/time";
import "../src/core";
import "../src/render/pen-all";
import "../src/render/look-all";
import "./built-globals";

const source = `blocks 1
block +paint
  base box
  icon pool
  color blue
  fill head
  pattern stripes
  border rose
end
pipe Transfer
layout across
numbers side [plus: blue, minus: amber]
+paint first as Sender [color: green, fill: all, pattern: dots, border: violet dashed]
+paint second as Receiver
box coin as USDC
hold first: 20 USDC
hold second: 0 USDC
step Send
  say Send five USDC.
  move coin: 5 first -> second
step Return
  say Return two USDC.
  move coin: 2 second -> first
`;

function parse(text: string) {
  const read = parseNotation(text, { lang: "ja" });
  if (!read.ok) throw Error(JSON.stringify(read.errors));
  return read.diagram;
}

describe("box appearance across the input formats", () => {
  it("holds only the written values and keeps them through JSON and notation", () => {
    const diagram = parse(source);
    expect(diagram).toMatchObject({
      layout: "across",
      numbers: { place: "side", plus: "blue", minus: "amber" },
      blocks: {
        box: [{ fill: "all", pattern: "dots", border: { color: "violet", dashed: true } }, {}, {}],
      },
    });
    expect(diagram.blocks.box?.[1]).not.toHaveProperty("fill");
    expect(diagram.blocks.box?.[2]).not.toHaveProperty("color");
    expect(readDiagram(JSON.parse(JSON.stringify(diagram)))).toMatchObject({ ok: true });
    expect(parse(printNotation(diagram))).toEqual(diagram);
  });

  it.each(["side", "under", "table"])("round-trips numbers %s", (place) => {
    const diagram = parse(source.replace("numbers side", "numbers " + place));
    expect(parse(printNotation(diagram))).toEqual(diagram);
  });

  it("points to the unknown value and suggests the nearest known value", () => {
    expect(parseNotation(source.replace("fill: all", "fill: haed"), { lang: "ja" })).toMatchObject({
      ok: false,
      errors: [{ line: 13, message: "fill は none、head、all のどれか。haed は head のことか" }],
    });
    expect(parseNotation(source.replace("fill: all", "flll: all"), { lang: "ja" })).toMatchObject({
      ok: false,
      errors: [{ line: 13, message: expect.stringContaining("flll は fill のことか") }],
    });
  });

  it("writes and reads the same keys as dg-box attributes", () => {
    const diagram = parse(source);
    const html = writeFigure({ ...diagram });
    expect(html).toContain('border="violet dashed"');
    const figure = figuresIn(parseHtml(html))[0]!;
    const read = readFigure(figure, "en");
    expect(read).toMatchObject({ ok: true, figure: { diagram } });
  });

  it("uses the box line ahead of its block, and its block ahead of the icon", () => {
    const diagram = parse(source);
    const rendered = renderDiagram(diagram, { design: "handwritten", lang: "en" });
    const parts = rendered.layout.presentation!.picture;
    expect(parts.find(({ id }) => id === "first-head")).toMatchObject({
      role: "blue",
      pattern: "dots",
    });
    expect(parts.find(({ id }) => id === "first-edge")).toMatchObject({
      rim: "violet",
      rimDashed: true,
    });
    expect(parts.find(({ id }) => id === "second-head")).toMatchObject({
      role: "green",
      pattern: "stripes",
    });
    expect(parts.find(({ id }) => id === "second-edge")).toMatchObject({ rim: "rose" });
  });

  it("keeps written colors through page export and repeated drawing", () => {
    const notation = source.replace(
      "+paint second as Receiver",
      "+paint second as Receiver [color: blue, border: blue]",
    );
    const diagram = parse(notation);
    const options = { design: "handwritten", lang: "en", theme: "light" } as const;
    const plan = planPage(diagram, options);
    const page = pageHtml(plan, "", "");
    const embedded = JSON.parse(
      page.match(/<script type="application\/json" id="dragon-diagram">([^<]+)<\/script>/u)![1]!,
    );
    const reopened = renderDiagram(embedded, options);
    const headColors = (drawn: ReturnType<typeof renderDiagram>) =>
      drawn.layout
        .presentation!.picture.filter(({ id }) => id === "first-head" || id === "second-head")
        .map(({ role }) => role);
    // The handwritten palette's green slot contains the blue pigment and vice versa.
    expect(headColors(reopened)).toEqual(["blue", "green"]);
    expect(embedded.blocks.box.map(({ color }: { color?: string }) => color)).toEqual([
      "green",
      "blue",
      undefined,
    ]);
    expect(reopened.diagram.boxes.map(({ color }) => color)).toEqual(["green", "blue", undefined]);
    const second = fromModel(reopened.diagram, 2);
    const written = parse(printNotation(second));
    expect(written.blocks.box?.map(({ color }) => color)).toEqual(["green", "blue", undefined]);
    expect(written.define?.blocks[0]?.color).toBe("blue");
    expect(headColors(renderDiagram(second, options))).toEqual(headColors(reopened));
    expect(reopened.layout.presentation!.picture.find(({ id }) => id === "second-edge")?.rim).toBe(
      "green",
    );
  });

  it("uses named colors for the schedule's task and point without changing the source", () => {
    const diagram = parse(`time Delivery
scale Day 1d 5
task travel as Travel 1-2 [color: blue]
point arrival at 4
step Arrive
  say The parcel arrives.
  now -> 4
  note arrival: Delivered [color: green]`);
    const plan = planPage(diagram, { design: "handwritten", lang: "en" });
    const painted = drawDiagram(plan.source, { design: "handwritten", lang: "en", reader: true });
    const parts = (painted.layout as PartLayout).picture;
    expect(parts.find(({ id }) => id === "travel")?.role).toBe("green");
    expect(parts.find(({ id }) => id === "arrival")?.role).toBe("blue");
    expect(plan.source.blocks.task?.[0]?.color).toBe("blue");
    expect(plan.source.steps[0]?.events.at(-1)).toMatchObject({ color: "green" });
  });
});
