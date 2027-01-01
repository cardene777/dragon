import { describe, expect, it } from "vitest";
import { parseNotation, printNotation, validateDiagram } from "../src/core";
import "../src/kind-use/cycle";
import "./built-globals";
import { layoutCenter } from "../src/layout/cycle/center";
import { gapBetween } from "../src/layout/scene";
import { withDesign } from "../src/look/design";
import { toModel } from "../src/model";
import { drawDiagram } from "../src/render/draw";

function input(count = 5, shape = "center") {
  const ids = Array.from({ length: count }, (_, i) => `s${i}`);
  return [
    `cycle 図書館で本が戻るまで [shape: ${shape}]`,
    ...ids.map(
      (id, i) =>
        `box ${id} as ${i === 2 ? "傷みを細かく確かめる" : `手順${i + 1}`}${i === 2 ? " [main, note: 修理が必要な本を分ける]" : i === 0 ? " [icon: notebook]" : ""}`,
    ),
    "step 返却する",
    "  say 受け付けから整理へ進む。",
    ...ids.flatMap((id, i) => [
      ...(i === 2 ? ["step 整理する", "  say 分類して棚へ戻す。"] : []),
      `  ${id} -> ${ids[(i + 1) % count]}`,
    ]),
  ].join("\n");
}

describe("循環図の中央表示", () => {
  it.each([3, 5, 8])("%s手順の記法を往復し、丸と弧を同じ輪に置く", (count) => {
    const parsed = parseNotation(input(count));
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    expect(validateDiagram(parsed.diagram)).toEqual({ ok: true });
    expect(parseNotation(printNotation(parsed.diagram))).toEqual(parsed);
    const layout = withDesign("handwritten", () => layoutCenter(toModel(parsed.diagram)));
    const { cx, cy, r } = layout.ring;
    expect(layout.resting).toBe("s2");
    expect(layout.items[2]?.box.icon).toBeUndefined();
    expect(layout.items[2]?.note).toBe("修理が必要な本を分ける");
    expect(layout.arcs).toHaveLength(count);
    const gaps = layout.arcs.flatMap((arc, i) => {
      const from = layout.boxes[i]!;
      const to = layout.boxes[(i + 1) % count]!;
      for (const [x, y] of arc.points) expect(Math.hypot(x - cx, y - cy)).toBeCloseTo(r, 6);
      const [x, y] = arc.points[0]!;
      const [a, b] = arc.points.at(-1)!;
      return [
        Math.hypot(x - from.cx, y - from.cy) - from.w / 2,
        Math.hypot(a - to.cx, b - to.cy) - to.w / 2,
      ];
    });
    expect(Math.min(...gaps)).toBeGreaterThan(9);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.001);
    expect(layout.boxes.every((box) => gapBetween(box, layout.panel) >= 10 / 1.5)).toBe(true);
  });

  it("主役が無ければ最初の手順を止め絵にし、絵の無い手順には丸だけを出す", () => {
    const parsed = parseNotation(input().replace("main, ", ""));
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    const layout = withDesign("handwritten", () => layoutCenter(toModel(parsed.diagram)));
    expect(layout.resting).toBe("s0");
    for (const design of ["handwritten", "classic"] as const) {
      const { svg } = drawDiagram(parsed.diagram, { picture: true, design });
      expect(svg).toContain("data-center-card");
      expect(svg.match(/data-center-node="s2">.*?<\/g><text/u)?.[0]).not.toContain('class="dg-gl"');
    }
  });

  it("線ごとに荷物と札を使える", () => {
    const parsed = parseNotation(
      input()
        .replace("s0 -> s1", "s0 -> s1 [carry: package]")
        .replace("s1 -> s2", "s1 -> s2 [tag: 本の番号]"),
    );
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    const { svg } = drawDiagram(parsed.diagram, { picture: true });
    expect(svg).toContain("data-travel-dock");
    expect(svg).toContain(">本の番号</text>");
  });

  it.each([2, 9])("%s手順は読み込み時に断る", (count) => {
    expect(parseNotation(input(count)).ok).toBe(false);
  });

  it.each(["ja", "en"] as const)("%s の誤りで輪への書き換えを示す", (lang) => {
    for (const malformed of [
      input().replace("step 返却する", "strip 返却: 冊数\nstep 返却する"),
      input().replace("  s2 -> s3", "  s2 -> s1: 返却を確認し直す\n  s2 -> s3"),
    ]) {
      const parsed = parseNotation(malformed, { lang });
      expect(parsed.ok).toBe(false);
      expect(JSON.stringify(parsed)).toContain("[shape: ring]");
    }
  });
});
