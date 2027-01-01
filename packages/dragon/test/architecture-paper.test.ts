import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import "./built-globals";
import { parseNotation, printNotation, validateDiagram } from "../src/core";
import "../src/kind-use/architecture";
import { drawDiagram, drawReaderPlayback } from "../src/render/draw";
import { crossesRect, gapBetween, type SceneEdge } from "../src/layout/scene";
import { collinearOverlap, crossing } from "../src/layout/architecture/ports";
import { fittedAsyncDash } from "../src/blocks/edge/async-dash";
import { placeGrid } from "../src/layout/architecture/place";

it("独立した箱を、つながる箱と同じ囲みの行へ移さない", () => {
  const groups = [
    { id: "source", nodes: ["a", "b"] },
    { id: "receiver", nodes: ["c", "d"] },
    { id: "jobs", nodes: ["e", "f"] },
    { id: "store", nodes: ["g", "h"] },
    { id: "outside", nodes: ["service"], outside: true as const },
  ];
  const placed = placeGrid(
    groups,
    [
      ["a", "c"],
      ["b", "d"],
      ["c", "e"],
      ["d", "f"],
      ["e", "g"],
      ["f", "h"],
      ["f", "service"],
    ],
    "rows",
    4,
  )!;
  const outsideRow = placed.cells.service![1];
  for (const group of groups.filter(({ outside }) => !outside)) {
    const rows = group.nodes.map((id) => placed.cells[id]![1]);
    expect(outsideRow < Math.min(...rows) || outsideRow > Math.max(...rows)).toBe(true);
  }
});

it("待たない線の両端を描き、短い線も点の間隔を指定範囲に保つ", () => {
  for (const length of [61.9, 119.8, 307.7]) {
    for (const scale of [0.6, 1]) {
      const pattern = fittedAsyncDash(length / scale, scale)
        .split(" ")
        .map((n) => Number(n) * scale);
      expect(pattern[0]).toBeCloseTo(9);
      expect(pattern.at(-1)).toBe(0);
      expect(pattern.at(-2)).toBeGreaterThan(0);
      expect(pattern.reduce((sum, distance) => sum + distance, 0)).toBeCloseTo(length);
      expect(
        pattern
          .slice(1, -1)
          .filter((_, index) => index % 2 === 0)
          .every((gap) => gap >= 5.5 - 1e-8 && gap <= 8.5 + 1e-8),
      ).toBe(true);
    }
  }
});

const shop = readFileSync(new URL("../examples/shop.dragon", import.meta.url), "utf8");
const itWith = (header: string) => shop.replace(/^architecture .+$/mu, (title) => title + header);
const split = (edge: SceneEdge) =>
  edge.points.slice(1).map((point, i) => [edge.points[i]!, point] as const);
function read(source: string) {
  const result = parseNotation(source);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.diagram;
}
const picture = (source: string) =>
  drawDiagram(read(source), {
    design: "handwritten",
    picture: true,
    still: true,
  });

describe("紙の上の構成図", () => {
  it("縦一列の箱を囲みの中央に置き、線の代わりに言葉の側を替える", () => {
    const { overview } = drawReaderPlayback(read(shop), { design: "handwritten" })!;
    const { boxes, regions, edges, labels } = overview.layout;
    const panel = regions.find(({ id }) => id === "外")!;
    const outside = boxes.find(({ id }) => id === "CDN")!;
    expect(outside.cx).toBeCloseTo(panel.x + panel.w / 2);
    const edge = edges.find(({ from, to }) => from === "待ち" && to === "在庫")!;
    for (const [id, point] of [
      [edge.from, edge.points[0]!],
      [edge.to, edge.points.at(-1)!],
    ] as const)
      expect(point[0]).toBeCloseTo(boxes.find((box) => box.id === id)!.cx);
    expect(labels.find(({ step, event }) => step === edge.step && event === edge.event)?.side).toBe(
      "left",
    );
  });

  it.each(["", " [shape: layers]", " [shape: rooms]"])(
    "変わった値を受け手の札に置く %s",
    (shape) => {
      const { layout, timeline, svg } = picture(itWith(shape));
      expect(layout.strip).toBeUndefined();
      expect(layout.receipts?.map(({ step, owner }) => [step, owner])).toEqual([
        [1, "API"],
        [2, "在庫"],
        [3, "決済"],
        [4, "待ち"],
        [5, "在庫"],
      ]);
      expect(
        layout.receipts?.[2]?.cells.map(({ name, lines, tag }) => [name, lines.join(" "), tag]),
      ).toContainEqual(["代金", "8,800円", "払った"]);
      for (const receipt of layout.receipts ?? []) {
        expect(layout.boxes.every((box) => gapBetween(box, receipt) > 0)).toBe(true);
        expect(layout.labels.every((label) => gapBetween(label, receipt) > 0)).toBe(true);
        expect(layout.edges.every((edge) => !crossesRect(edge.points, receipt))).toBe(true);
        expect(
          timeline.steps[receipt.step]!.end -
            Math.max(
              ...timeline.edges
                .filter((edge) => edge.step === receipt.step)
                .map((edge) => edge.drawn),
            ),
        ).toBeGreaterThan(0.5);
      }
      expect(svg).toContain('data-dragon="receipt"');
      expect(
        drawDiagram(read(itWith(shape)), { design: "classic", picture: true }).layout.strip,
      ).toBeDefined();
    },
  );

  it("線の無い段の札は作業の箱、作業も無ければ直前の箱に付く", () => {
    const source = [
      "architecture 注文",
      "box a as 受付",
      "box b as 支払い",
      "strip 注文: 代金",
      "step 受け付ける",
      "set 代金: 8800円",
      "a -> b: 渡す",
      "step 記録する",
      "say 金額を控える",
      "act a: 記録",
      "set 代金: 1200円",
      "step 済ませる",
      "say 支払いの印を付ける",
      "set 代金 [tag: 済]",
    ].join("\n");
    const { layout } = picture(source);
    expect(layout.receipts?.map(({ owner }) => owner)).toEqual(["b", "a", "a"]);
    expect(layout.receipts?.at(-1)?.cells[0]).toMatchObject({ lines: ["1200円"], tag: "済" });
  });
  it("折り返した囲み内の経路を重ねず、下の帯も左から右へ読む", () => {
    const source = readFileSync(new URL("../examples/ccip.dragon", import.meta.url), "utf8");
    const { layout } = picture(source);
    for (const [i, edge] of layout.edges.entries()) {
      for (const other of layout.edges.slice(i + 1)) {
        expect(
          split(edge).some(([a, b]) =>
            split(other).some(
              ([p, q]) => collinearOverlap([a, b], [p, q]) || crossing([a, b], [p, q]),
            ),
          ),
        ).toBe(false);
      }
    }
    const panels = [...layout.regions].sort((a, b) => a.y - b.y);
    expect(panels.every((panel) => panel.header.x < panel.x + panel.w / 2)).toBe(true);
    expect(layout.width / layout.height).toBeGreaterThanOrEqual(4 / 3 - 0.002);
  });
  it.each(["layers", "rooms"])("shape %s を原本に残し記法へ戻す", (shape) => {
    const source = itWith(` [shape: ${shape}]`);
    const diagram = read(source);
    expect(diagram.architecture).toEqual({ shape });
    expect(validateDiagram(diagram).ok).toBe(true);
    expect(read(printNotation(diagram))).toEqual(diagram);
  });

  it("他の形と、他の種類の線に書いた main を断る", () => {
    expect(parseNotation(itWith(" [shape: ring]")).ok).toBe(false);
    expect(parseNotation("sequence Messages\na -> b: send [main]").ok).toBe(false);
    expect(parseNotation("architecture System\na -> b: send [main: true]").ok).toBe(false);
  });

  it("主線は両端の縁だけを太くし、主役に色を付けるのは箱の main だけ", () => {
    const plain = picture("architecture System\na -> b: request\nb -> c: reply");
    expect(plain.svg).not.toContain(' data-box-focus=""');
    expect(plain.layout.edges.every((edge) => edge.width === undefined)).toBe(true);
    const source = "architecture System\na -> b: request [main]\nb -> c: reply";
    expect(read(printNotation(read(source)))).toEqual(read(source));
    const marked = picture(source);
    expect(marked.layout.boxes.filter((box) => box.strong).map((box) => box.id)).toEqual([
      "a",
      "b",
    ]);
    expect(marked.layout.edges.filter((edge) => edge.width).map((edge) => edge.from)).toEqual([
      "a",
    ]);
    expect(marked.svg).not.toContain(' data-box-focus=""');
    expect(picture(shop.replace("icon: code]", "icon: code, main]")).svg).toContain(
      ' data-box-focus=""',
    );
  });

  it("左右の配置では隣の箱を直進し、離れた箱は1回まで曲がる", () => {
    const { layout } = picture(shop);
    expect(layout.regions.every((region) => region.inlineHeading)).toBe(true);
    const pairs = layout.edges.flatMap((edge, i) =>
      layout.edges
        .slice(i + 1)
        .flatMap((other) =>
          split(edge).flatMap(([a, b]) =>
            split(other).filter(([p, q]) => crossing([a, b], [p, q])),
          ),
        ),
    );
    expect(pairs).toEqual([]);
    expect(layout.edges.filter((edge) => edge.points.length > 3)).toEqual([]);
    for (const edge of layout.edges) {
      expect(split(edge).every(([a, b]) => a[0] === b[0] || a[1] === b[1])).toBe(true);
      expect(
        layout.boxes.some(
          (box) => box.id !== edge.from && box.id !== edge.to && crossesRect(edge.points, box),
        ),
      ).toBe(false);
    }
    expect(layout.labels).toHaveLength(layout.edges.length);
  });

  it("横の帯、戸口のある区画、作品の元の見た目を分ける", () => {
    const { layout: layers } = picture(itWith(" [shape: layers]"));
    expect(layers.regions[0]?.w).toBe(layers.regions[1]?.w);
    expect(layers.regions[0]!.y).toBeLessThan(layers.regions[1]!.y);
    const { layout: rooms } = picture(itWith(" [shape: rooms]"));
    const [left, right] = rooms.regions;
    expect(left?.floor && right?.floor).toBe(true);
    const divider = left!.x + left!.w;
    expect(right!.x).toBe(divider);
    const jambs = rooms.regions.flatMap((region) =>
      region.walls!.filter((segment) =>
        segment.every((point) => Math.abs(point[0] - divider) < 0.001),
      ),
    );
    expect(jambs).toHaveLength(3);
    const classic = (source: string) => drawDiagram(read(source), { design: "classic" }).layout;
    expect(classic(shop).boxes).toEqual(classic(itWith(" [shape: rooms]")).boxes);
  });

  it("同じ言葉で集まる線と名のない分岐は、幹の区間を共有する", () => {
    const { layout } = picture("architecture Orders\na -> c: Order\nb -> c: Order\nc -> d\nc -> e");
    const [a, b, c, d] = layout.edges;
    expect(a?.sections?.at(-1)).toEqual(b?.sections?.at(-1));
    expect(c?.sections?.[0]).toEqual(d?.sections?.[0]);
    expect(a?.sections?.length).toBeGreaterThan(1);
    expect(c?.sections?.length).toBeGreaterThan(1);
    expect(layout.labels.map((label) => label.text)).toEqual(["Order"]);
  });
});
