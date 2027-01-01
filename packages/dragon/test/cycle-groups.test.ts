import { describe, expect, it } from "vitest";
import { parseNotation, printNotation, validateDiagram } from "../src/core";
import "../src/kind-use/cycle";
import "./built-globals";
import { drawDiagram } from "../src/render/draw";
import { withDesign } from "../src/look/design";
import { layoutGroups, prefersCycleGroups } from "../src/layout/cycle/groups";
import { toModel } from "../src/model";

function source(sizes: number[], carry = false): string {
  const count = sizes.reduce((a, b) => a + b, 0);
  let used = 0;
  return [
    `cycle 一巡する [shape: groups${carry ? ", carry: package" : ""}]`,
    ...Array.from({ length: count }, (_, i) => `box n${i} as 手順${i + 1}の確認`),
    ...sizes.flatMap((size, i) => [
      `step 作業をまとめる${i + 1}`,
      "  say 担当の作業を進める。",
      ...Array.from({ length: size }, () => {
        const from = used++;
        return `  n${from} -> n${used % count}`;
      }),
    ]),
    "",
  ].join("\n");
}

describe("循環図の段ごとの囲み", () => {
  it.each(
    [
      [1, 2],
      [3, 3, 3, 3],
      [3, 3, 3, 3, 3],
    ].map((sizes) => ({ sizes })),
  )("$sizes", ({ sizes }) => {
    const parsed = parseNotation(source(sizes));
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    const json = JSON.parse(JSON.stringify(parsed.diagram));
    expect(validateDiagram(json)).toEqual({ ok: true });
    expect(parseNotation(printNotation(json))).toEqual(parsed);
    const layout = withDesign("handwritten", () => layoutGroups(toModel(parsed.diagram)));
    const overlaps = (a: (typeof layout.boxes)[number], b: (typeof layout.boxes)[number]) =>
      a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (const [i, panel] of layout.panels.entries()) {
      expect(panel.members.length).toBe(sizes[i]);
      for (const other of layout.panels.slice(i + 1))
        expect(overlaps(panel.box, other.box)).toBe(false);
      const members = layout.boxes.filter((box) => panel.members.includes(box.id));
      for (const [j, box] of members.entries()) {
        expect(box.x).toBeGreaterThan(panel.box.x);
        expect(box.x + box.w).toBeLessThan(panel.box.x + panel.box.w);
        expect(box.y).toBeGreaterThan(panel.box.y + 48);
        expect(box.y + box.h).toBeLessThan(panel.box.y + panel.box.h);
        for (const other of members.slice(j + 1)) expect(overlaps(box, other)).toBe(false);
      }
    }
    const rendered = drawDiagram(parsed.diagram, { still: true, picture: true });
    expect(rendered.overlaps).toHaveLength(0);
    expect(rendered.svg.match(/data-cycle-panel=/gu)).toHaveLength(sizes.length);
    expect(rendered.svg.match(/data-pen-wing="0"/gu)).toHaveLength(layout.edges.length);
    for (const [i, edge] of rendered.timeline.edges.entries()) {
      if (i) expect(edge.start).toBeGreaterThanOrEqual(rendered.timeline.edges[i - 1]!.drawn);
      expect(edge.drawn - edge.start).toBeLessThan(1.801);
    }
  });

  it("囲みの境界も同じ荷物を運ぶ", () => {
    const parsed = parseNotation(source([3, 3, 2], true));
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    const { svg } = drawDiagram(parsed.diagram, { still: true, picture: true });
    expect(svg.match(/data-travel-dock=/gu)).toHaveLength(8);
    expect(svg.match(/data-pen-wing=/gu)).toBeNull();
  });

  it("輪でも指定した硬貨と札が動く", () => {
    const notation = source([3, 2])
      .replace("shape: groups", "shape: ring")
      .replace("n0 -> n1", "n0 -> n1 [carry: coin]")
      .replace("n1 -> n2", "n1 -> n2 [tag: 注文番号]");
    const parsed = parseNotation(notation);
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    const { svg } = drawDiagram(parsed.diagram, { still: true, picture: true });
    expect(svg.match(/data-reveal="carrier"/gu)).toHaveLength(2);
    expect(svg).toContain('class="dg-coin"');
    expect(svg).toContain(">注文番号</text>");
    expect(svg.match(/data-pen-wing="0"/gu)).toHaveLength(3);
  });

  it.each([
    { sizes: [3, 2], shape: undefined, groups: true },
    { sizes: [1, 1, 1, 1, 1], shape: undefined, groups: false },
    { sizes: [2, 1, 1, 1, 1, 1], shape: undefined, groups: false },
    { sizes: [2, 2], shape: undefined, groups: false },
    { sizes: [3, 2], shape: "ring", groups: false },
  ])("$sizes $shape の配置", ({ sizes, shape, groups }) => {
    const input = source(sizes).replace(" [shape: groups]", shape ? ` [shape: ${shape}]` : "");
    const parsed = parseNotation(input);
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    expect(validateDiagram(parsed.diagram)).toEqual({ ok: true });
    expect(parseNotation(printNotation(parsed.diagram))).toEqual(parsed);
    if (!shape) expect(prefersCycleGroups(toModel(parsed.diagram))).toBe(groups);
    expect(
      drawDiagram(parsed.diagram, { still: true, picture: true }).svg.includes("data-cycle-panel"),
    ).toBe(groups);
  });

  it("絵を持たない短い名前を箱の中心に置く", () => {
    const input = source([3, 2]).replace("手順1の確認", "確認する [icon: package]");
    const parsed = parseNotation(input);
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    const { svg } = drawDiagram(parsed.diagram, { still: true, picture: true });
    expect(svg.match(/class="dg-cycle-group-name"[^>]+dominant-baseline="central"/gu)).toHaveLength(
      4,
    );
    expect(svg.match(/class="dg-cycle-group-name"[^>]+>確認する<\/text>/u)?.[0]).not.toContain(
      "dominant-baseline",
    );
  });
});
