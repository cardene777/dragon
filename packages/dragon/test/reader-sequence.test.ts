import { describe, expect, it } from "vitest";
import "../src/kind-use/sequence";
import "./built-globals";
import "../src/core";
import { READER_LOOK } from "../src/look/typography";
import { parseNotation } from "../src/parser";
import { drawReaderPlayback, renderDiagram } from "../src/render/draw";

const example = `sequence 注文の確認
box customer as お客さん
box shop as お店
strip 注文: 状態
about customer->shop: 注文を送る。
step 注文
  customer -> shop: 注文する
  set 状態: 受付
step 返信
  shop -> customer: 受け付けた
step お知らせ
  shop -> customer: 出荷した
`;

function diagram() {
  const parsed = parseNotation(example, { lang: "ja" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.diagram;
}

describe("頁のやりとり", () => {
  it("往復を一組だけ破線にして、値の帯を置かない", () => {
    const { layout, svg } = renderDiagram(diagram(), { figure: true, reader: true });
    expect(layout.strip).toBeUndefined();
    expect(layout.edges.map((edge) => Boolean(edge.dashed))).toEqual([false, true, false]);
    expect(svg).toMatch(/class="dg-h-wire dg-a"[^>]*style="[^"]*stroke-dasharray:/u);
  });

  it("最後の線の下に生存線と紙の余白を別々に取る", () => {
    const { layout } = renderDiagram(diagram(), { figure: true, reader: true });
    const last = layout.edges.at(-1)!.points[0]![1];
    const end = layout.lifelines[0]!.y2;
    expect((end - last) * READER_LOOK.type.unit).toBeCloseTo(20);
    expect((layout.height - end) * READER_LOOK.type.unit).toBeCloseTo(24);
  });

  it.each(["light", "dark"] as const)("頁と再生が紙と箱と線を共有する (%s)", (theme) => {
    const pair = drawReaderPlayback(diagram(), { design: "handwritten", theme })!;
    const { overview, playback } = pair;
    const paper = (svg: string) =>
      svg.match(/viewBox="[^"]+"[^>]+data-paper-x="[^"]+" data-paper-y="[^"]+"/u)?.[0];
    expect(paper(overview.svg)).toBeDefined();
    expect(paper(playback.svg)).toBe(paper(overview.svg));
    expect(playback.layout.boxes).toBe(overview.layout.boxes);
    expect(playback.layout.edges).toBe(overview.layout.edges);
    expect(playback.layout.strip).toBeUndefined();
    expect(playback.layout.receipts?.map((receipt) => receipt.step)).toEqual([0]);
    expect(playback.svg).toContain("data-pen-wing=");
  });
});
