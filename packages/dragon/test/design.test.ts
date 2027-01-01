import { describe, expect, it } from "vitest";
import { parseNotation, renderDiagram } from "../src/core";
import "../src/kind-use/architecture";
import "../src/kind-use/chart";
import "../src/kind-use/state";
import "./built-globals";
import "../src/render/pen-all";
import { withDesign } from "../src/look/design";
import { penSvg } from "../src/render/pen";

const source = `architecture 受付
box app as 申込画面 [icon: user]
box desk as 受付 [icon: server, color: blue]
step 送る
 app -> desk: 頼む`;

function example() {
  const parsed = parseNotation(source);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.diagram;
}

describe("図の見た目の組", () => {
  it("手書き風を既定にし、従来の組とは原本を共有する", () => {
    const original = example();
    const defaultView = renderDiagram(original);
    const handwritten = renderDiagram(original, { design: "handwritten" });
    const classic = renderDiagram(original, { design: "classic" });
    expect(defaultView.svg).toEqual(handwritten.svg);
    expect(handwritten.fonts.sans).toBe("Yusei Magic");
    expect(handwritten.svg).toContain("dg-paper-grid");
    expect(handwritten.svg).not.toContain('class="dg-bd"');
    expect(classic.svg).not.toContain("dg-paper-grid");
    expect(classic.diagram).toEqual(handwritten.diagram);
    expect(renderDiagram(original, { design: "classic" }).svg).toEqual(classic.svg);
    expect(renderDiagram(original, { stepNumbers: true }).svg).toContain('class="dg-bd"');
  });

  it("手書きの棒だけに斜線を敷き、配色で値や時刻を変えない", () => {
    const notation = `chart 注文数 [shape: bar]
item mugs as カップ [color: blue]
step 計る
 say 注文を数える
 set mugs: 80`;
    const parsed = parseNotation(notation);
    const recolored = parseNotation(notation.replace("color: blue", "color: rose"));
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    if (!recolored.ok) throw new Error(JSON.stringify(recolored.errors));
    const hand = renderDiagram(parsed.diagram);
    const classic = renderDiagram(parsed.diagram, { design: "classic" });
    const bar = hand.svg.match(/<path[^>]*data-chart-bar="mugs"[^>]*\bd="([^"]+)"[^>]*>/u);
    const hatches = [
      ...hand.svg.matchAll(/<path[^>]*data-pigment-hatch=""[^>]*\bd="([^"]+)"[^>]*>/gu),
    ];
    expect(bar).not.toBeNull();
    expect(hatches.map((hatch) => hatch[1])).toEqual([bar?.[1]]);
    expect(hand.svg).toMatch(
      /<pattern[^>]*id="dg-pigment-[^"]+"[^>]*patternTransform="rotate\(36\)"/u,
    );
    expect(classic.svg).not.toContain("dg-quantity-hatch");
    expect(hand.diagram.steps).toEqual(classic.diagram.steps);
    expect(classic.svg).toMatch(/<rect[^>]*data-chart-bar="mugs"/u);
    expect(hand.timeline.events.map(({ step, event }) => [step, event])).toEqual(
      classic.timeline.events.map(({ step, event }) => [step, event]),
    );
    expect(renderDiagram(recolored.diagram).timeline).toEqual(hand.timeline);
    expect(renderDiagram(recolored.diagram, { design: "classic" }).timeline).toEqual(
      classic.timeline,
    );
  });
  it("送り手の色と主役を分け、終了へ送った箱を強調する", () => {
    const parsed = parseNotation(`state 注文の状態
box prep as 発送準備 [color: blue, link: /prep]
box refund as 返金済み [color: rose]
step 準備
 start -> prep
step 返す
 prep -> refund
 refund -> finish`);
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const still = renderDiagram(parsed.diagram, { figure: true });
    expect(still.svg).toMatch(/<g[^>]*data-node="refund"[^>]*data-box-focus/u);
    expect(still.svg).not.toMatch(/<g[^>]*data-node="prep"[^>]*data-box-focus/u);
    expect(renderDiagram(parsed.diagram, { figure: true, focus: "/prep" }).svg).toMatch(
      /<g[^>]*data-node="prep"[^>]*data-box-focus/u,
    );
  });

  it("頁が図の題を持つ時に、手書き風の図の題だけを省く", () => {
    const still = { figure: true } as const;
    const original = example();
    expect(renderDiagram(original, still).svg).toContain(">受付</text>");
    const marked = renderDiagram(original, { ...still, titleOutside: true }).svg;
    expect(marked).not.toMatch(/<text[^>]+font-size="26"[^>]*>受付</u);
    expect(marked).toMatch(/<text[^>]+class="dg-sn"[^>]*>受付</u);
    expect(renderDiagram(original, { ...still, design: "classic", titleOutside: true }).svg).toBe(
      renderDiagram(original, { ...still, design: "classic" }).svg,
    );
  });
  it("小さい丸と札を保ち、箱の角と線の端を元の座標で描く", () => {
    const markup =
      '<svg><circle cx="12" cy="12" r="5"/><rect x="3" y="20" width="85" height="14" rx="7"/><rect x="0" y="40" width="110" height="50" rx="10"/><path d="M10 100L100 100Q110 100 110 110L110 150"/></svg>';
    const render = () => withDesign("handwritten", () => penSvg(markup));
    const svg = render();
    expect(svg).toContain('<circle cx="12" cy="12" r="5"/>');
    expect(svg).toContain('<rect x="3" y="20" width="85" height="14" rx="7"/>');
    expect(svg).toContain("A10 10 0 0 1 110,50");
    expect(svg).toMatch(/d="M10,100C[^"]*100 100Q110,100 110,110C[^"]*110 150"/u);
    expect(svg).not.toContain("undefined");
    expect(svg).toBe(render());
  });
});
