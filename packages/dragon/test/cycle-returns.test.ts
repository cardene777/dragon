import { describe, expect, it } from "vitest";
import { parseNotation, printNotation, validateDiagram } from "../src/core";
import "../src/kind-use/cycle";
import "./built-globals";
import { toModel } from "../src/model";
import { drawDiagram } from "../src/render/draw";
import { ringDirection } from "../src/blocks/ring/direction";
import { resolveCarry } from "../src/blocks/carry/block";
import { layoutCycle } from "../src/kinds/cycle/layout";
import { withDesign } from "../src/look/design";

function input(shape = "", count = 5, returnLine = "  c -> a: 在庫を確かめ直す") {
  const attrs = [shape && `shape: ${shape}`, "carry: package"].filter(Boolean);
  const ids = Array.from({ length: count }, (_, i) => String.fromCharCode(97 + i));
  return [
    `cycle 入荷を見直す [${attrs.join(", ")}]`,
    ...ids.map((id) =>
      `box ${id} as 手順${id} [time: 1min]`.replace(
        shape === "clock" || shape === "band" ? /$^/u : / \[time: 1min\]/u,
        "",
      ),
    ),
    "step 仕入れる",
    "  say 入荷を確かめる。",
    ...ids.flatMap((id, i) => [
      ...(id === "c" ? ["step 検品する", "  say 必要なら仕入れを見直す。", returnLine] : []),
      `  ${id} -> ${ids[(i + 1) % count]}`,
    ]),
    "",
  ].join("\n");
}

describe("循環図の戻る線", () => {
  it("直前、途中を飛ばして戻る線、輪を閉じる線を区別する", () => {
    const ids = ["a", "b", "c", "d"];
    expect(ringDirection(ids, "c", "b")).toBe("return");
    expect(ringDirection(ids, "c", "a")).toBe("return");
    expect(ringDirection(ids, "d", "a")).toBe("next");
    expect(ringDirection(ids, "a", "c")).toBe("invalid");
    expect(ringDirection(ids, "c", "c")).toBe("invalid");
  });

  it.each(["", "ring"])("記法と原本を往復して段の順に描く %s", (shape) => {
    const parsed = parseNotation(input(shape));
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    const json = JSON.parse(JSON.stringify(parsed.diagram));
    expect(validateDiagram(json)).toEqual({ ok: true });
    expect(parseNotation(printNotation(json))).toEqual(parsed);
    const edges = resolveCarry(toModel(parsed.diagram)).steps.flatMap((step) => step.events);
    expect(edges).toContainEqual({
      type: "edge",
      from: "c",
      to: "a",
      label: "在庫を確かめ直す",
      carry: { kind: "envelope" },
    });
    const { svg, timeline } = drawDiagram(parsed.diagram, { picture: true });
    expect(svg.match(/data-return=""/gu)).toHaveLength(1);
    expect(svg).not.toContain("data-cycle-panel");
    expect(svg).not.toContain("data-cycle-phase");
    expect(svg.match(/data-travel-dock=/gu)).toHaveLength(5);
    expect(
      timeline.edges.every((edge, i) => i === 0 || edge.start >= timeline.edges[i - 1]!.drawn),
    ).toBe(true);
  });

  it("線に直接指定した運ぶ絵を戻る線に残す", () => {
    const parsed = parseNotation(input("ring", 5, "  c -> a: 確認 [carry: mail]"));
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    const { svg } = drawDiagram(parsed.diagram, { picture: true });
    expect(svg.match(/data-travel-dock=/gu)).toHaveLength(6);
  });

  it.each(["clock", "band", "groups"])("%s に戻る線を書けない", (shape) => {
    for (const lang of ["ja", "en"] as const) {
      const result = parseNotation(input(shape), { lang });
      expect(result.ok).toBe(false);
      expect(JSON.stringify(result)).toContain("[shape: ring]");
    }
  });

  it("9箱、先へ飛ぶ線、自分への線、行きの理由を断る", () => {
    for (const notation of [
      input("ring", 9),
      input("ring", 5, "  c -> e"),
      input("ring", 5, "  c -> c"),
      input("ring", 5, "  c -> d: 理由"),
    ])
      expect(parseNotation(notation).ok).toBe(false);
  });
});

describe("手書き風の輪", () => {
  it.each([3, 5, 6, 7, 8])("%s 箱の中心と矢印を同じ楕円に置く", (count) => {
    const parsed = parseNotation(input("ring", count).replace(/^ {2}c -> a:.*\n/m, ""));
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    const model = toModel(parsed.diagram);
    const layout = withDesign("handwritten", () => layoutCycle(model));
    const first = layout.arcs[0]!.curve;
    if (typeof first !== "object" || !("rx" in first)) throw Error("Missing ellipse");
    const { rx, ry } = first;
    const { cx, cy } = layout.ring;
    for (const box of layout.boxes)
      expect(((box.cx - cx) / rx) ** 2 + ((box.cy - cy) / ry) ** 2).toBeCloseTo(1, 6);
    for (const arc of layout.arcs) expect(arc.curve).toEqual(first);
    expect(layout.phases).toHaveLength(2);
  });

  it("従来の輪は円上に置く", () => {
    const parsed = parseNotation(input("ring").replace(/^ {2}c -> a:.*\n/m, ""));
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors));
    const layout = withDesign("classic", () => layoutCycle(toModel(parsed.diagram)));
    expect(layout.phases).toBeUndefined();
    for (const box of layout.boxes)
      expect(Math.hypot(box.cx - layout.ring.cx, box.cy - layout.ring.cy)).toBeCloseTo(
        layout.ring.r,
        6,
      );
  });
});
