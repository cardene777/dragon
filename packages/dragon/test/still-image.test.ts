import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import "./built-globals";
import { parseNotation } from "../src/core";
import "../src/kind-use/architecture";
import "../src/kind-use/cycle";
import "../src/kind-use/sequence";
import "../src/render/pen-all";
import { crossesRect, gapBetween, type Layout } from "../src/layout/scene";
import { LOOK, resolvePalette } from "../src/look/values";
import { withDesign } from "../src/look/design";
import { captionCorridor, numberBounds } from "../src/blocks/step/image-number";
import { fitExportReceipts, placeReceipts, receiptEntries } from "../src/blocks/strip/receipts";
import { toModel } from "../src/model";
import { renderDiagram } from "../src/render/draw";
import { stillFigureHtml } from "../src/still-figure";
import { chooseView } from "../src/view";

const source = (name: string) =>
  readFileSync(new URL(`../examples/${name}.dragon`, import.meta.url), "utf8");
const read = (text: string) => {
  const result = parseNotation(text, { lang: "ja" });
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.diagram;
};
const options = { design: "handwritten", lang: "ja" } as const;
const figure = (text: string) => renderDiagram(read(text), { ...options, figure: true });

function checkReceipts(layout: Layout) {
  const receipts = layout.receipts ?? [];
  for (const [i, r] of receipts.entries()) {
    expect(r.x).toBeGreaterThan(0);
    expect(r.y).toBeGreaterThan(0);
    expect(r.x + r.w).toBeLessThan(layout.width);
    expect(r.y + r.h).toBeLessThan(layout.height);
    expect(
      [...layout.labels, ...layout.boxes, ...receipts.slice(i + 1)].every(
        (b) => gapBetween(r, b) > 0,
      ),
    ).toBe(true);
    expect(layout.edges.every((edge) => !crossesRect(edge.points, r))).toBe(true);
  }
}

describe("構成と循環を番号付きの画像にする", () => {
  it("画像で札どうしが重なる時は先の札を残して次の札を置き直す", () => {
    const { layout } = figure(source("shop"));
    const [first, next, ...rest] = layout.receipts ?? [];
    if (!first || !next) throw new Error("置き直す札が2つ無い");
    const obscured = { ...next, x: first.x, y: first.y };
    expect(gapBetween(first, obscured)).toBeLessThan(0);
    const placed = withDesign("handwritten", () =>
      fitExportReceipts({ ...layout, receipts: [first, obscured, ...rest] }),
    );
    expect(placed.receipts?.[0]).toEqual(first);
    checkReceipts(placed);
  });

  it.each([
    ["shop", ""],
    ["shop", " [shape: layers]"],
    ["shop", " [shape: rooms]"],
    ["ccip", ""],
    ["video", ""],
  ])("%s%s の画像と再生は箱・線・囲み・題の座標を共有する", (name, shape) => {
    const model = read(source(name).replace(/^(architecture .+)$/mu, "$1" + shape));
    const moving = renderDiagram(model, options);
    const still = renderDiagram(model, { ...options, figure: true });
    const sheet = (svg: string) => svg.match(/^<svg[^>]+/)?.[0]?.match(/\bviewBox="([^"]+)"/)?.[1];
    const artwork = (svg: string) =>
      svg.match(/<g transform="translate\([^"]+\) scale\([^"]+\)">/)?.[0];
    expect(sheet(moving.svg)).toEqual(sheet(still.svg));
    expect(artwork(moving.svg)).toBeDefined();
    expect(artwork(moving.svg)).toEqual(artwork(still.svg));
    expect(moving.layout.boxes).toEqual(still.layout.boxes);
    expect(moving.layout.regions).toEqual(still.layout.regions);
    expect(moving.layout.edges).toEqual(still.layout.edges);
    expect(chooseView(moving, 390, 230).mode).toBe("fixed");
    expect(moving.svg).toContain(`>${model.title}</text>`);
    expect(moving.svg).not.toContain('data-dragon="image-number"');
    if (name === "shop" && !shape) {
      const label = moving.layout.labels.find((item) => item.text === "ページを頼む")!;
      const [left, right] = moving.layout.regions;
      const first = left!.x + left!.w;
      const second = right!.x;
      const toPx = 1600 / moving.layout.width;
      expect(label.x + label.w / 2).toBeCloseTo((first + second) / 2, 5);
      expect((label.x - first) * toPx).toBeGreaterThanOrEqual(10);
      expect((second - label.x - label.w) * toPx).toBeGreaterThanOrEqual(10);
    }
    if (name === "video")
      expect(
        moving.layout.receipts
          ?.flatMap((receipt) => receipt.cells)
          .find((cell) => cell.name === "画質")?.lines,
      ).toEqual(["1080p, 720p, 480p"]);
  });

  it("循環図は狭い枠でも画像と同じ全体図を再生する", () => {
    const model = read(
      "cycle お店 [shape: ring]\nbox order as 発注\nbox stock as 在庫\nbox sell as 販売\n" +
        "step 発注\n  say 注文する。\n  order -> stock\n" +
        "step 販売\n  say 品物を売る。\n  stock -> sell\n" +
        "step 記録\n  say 数を記録する。\n  sell -> order",
    );
    const moving = renderDiagram(model, options);
    const still = renderDiagram(model, { ...options, figure: true });
    expect(moving.layout.boxes).toEqual(still.layout.boxes);
    expect(moving.layout.edges).toEqual(still.layout.edges);
    expect(chooseView(moving, 390).mode).toBe("fixed");
    expect(chooseView(renderDiagram(model, { ...options, design: "classic" }), 1).mode).toBe(
      "follow",
    );
    expect(moving.svg).toContain("scale(1.04)");
  });

  it("到着する箱は紙の下地と一緒に拡大し、元の寸法へ戻る", () => {
    const { svg } = renderDiagram(read(source("shop")), options);
    const shell = [
      ...svg.matchAll(
        /<g data-box-motion="" class="dg-a" style="([^"]+)">(<path[^>]+|<rect[^>]+)>/gu,
      ),
    ];
    expect(shell.length).toBeGreaterThan(0);
    expect(shell.every(([, , base]) => base?.includes('class="dg-box-paper"'))).toBe(true);
    const tracks = shell.map(([, style]) => style?.match(/animation-name:([^;]+)/u)?.[1]);
    const timed = [...svg.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]+\{[^{}]*\})+)\}/gu)].filter(
      ([, name, frames]) => tracks.includes(name) && frames?.includes("scale(1.04)"),
    );
    expect(timed.length).toBeGreaterThan(0);
    for (const [, , frames] of timed) {
      const peak = frames!.indexOf("scale(1.04)");
      expect(frames!.slice(0, peak)).toContain("scale(1)");
      expect(frames!.slice(peak)).toContain("scale(1)");
      expect(frames).not.toContain("opacity:");
    }
  });
  it.each(["handwritten", "hand-dark-green", "hand-dark-charcoal", "hand-dark-navy"])(
    "札と番号の背景と字を同じ色味で描く %s",
    (palette) => {
      const svg = renderDiagram(read(source("shop")), {
        ...options,
        palette,
        theme: "dark",
        figure: true,
      }).svg;
      const colors = resolvePalette(palette).dark;
      for (const role of [
        "receipt-paper",
        "receipt-outline",
        "receipt-key",
        "receipt-value",
        "receipt-rule",
        "receipt-stamp",
        "receipt-stamp-text",
        "number-paper",
        "number-ink",
        "number-outline",
      ]) {
        expect(svg).toContain("--" + role + ":" + colors[role]);
        expect(svg).toContain("var(--" + role + ",");
      }
      expect(svg).not.toContain('fill="#f9fbf4"');
    },
  );

  it("札は下の横ずらしも試した後に上、右、左の順で置く", () => {
    withDesign("handwritten", () => {
      const owner = {
        id: "owner",
        x: 300,
        y: 215,
        cx: 400,
        cy: 270,
        w: 200,
        h: 110,
      } as Layout["boxes"][number];
      const entry = { step: 0, owner: owner.id, fields: [{ name: "状態", value: "確認済" }] };
      const partial = { x: 380, y: 325, w: 40, h: 185 };
      const south = { x: 0, y: 325, w: 800, h: 185 };
      const north = { x: 0, y: 0, w: 800, h: 215 };
      const east = { x: 500, y: 215, w: 300, h: 110 };
      const blockers = [[partial], [south], [south, north], [south, north, east]];
      const sides = blockers.map(
        (avoid) =>
          placeReceipts(
            [entry],
            [owner],
            [],
            [],
            [],
            new Map(),
            0,
            true,
            true,
            { x: 0, y: 0, w: 800, h: 520 },
            avoid,
          )?.[0]?.leader,
      );
      expect(
        sides.map((leader) => {
          const [a, b] = leader!;
          return b[1] > a[1] ? "下" : b[1] < a[1] ? "上" : b[0] > a[0] ? "右" : "左";
        }),
      ).toEqual(["下", "上", "右", "左"]);
      expect(sides[0]?.[0][0]).not.toBe(owner.cx);
    });
  });
  it.each(["", " [shape: layers]", " [shape: rooms]"])(
    "注文の全段の札を同時に置く %s",
    (header) => {
      const text = source("shop").replace(/^architecture .+$/mu, (line) => line + header);
      const model = read(text);
      const live = renderDiagram(model, options);
      const rendered = figure(text);
      const { layout, svg } = rendered;
      expect(layout.boxes).toEqual(live.layout.boxes);
      expect(layout.receipts?.map(({ step, owner }) => [step + 1, owner])).toEqual([
        [2, "API"],
        [3, "在庫"],
        [4, "決済"],
        [5, "待ち"],
        [6, "在庫"],
      ]);
      expect(live.layout.receipts?.find((r) => r.step === 2)?.owner).toBe("在庫");
      expect(svg.match(/data-dragon="image-number"/gu)?.length).toBeGreaterThan(6);
      expect(live.svg).not.toContain('data-dragon="image-number"');
      if (!header) {
        expect(renderDiagram(model, { ...options, still: true }).svg).not.toContain(
          'data-dragon="image-number"',
        );
        expect(stillFigureHtml(model, options)).toContain('data-dragon="image-number"');
      }
      checkReceipts(layout);
      expect(layout.receipts?.every((r) => r.cells.every((cell) => cell.lines.length === 1))).toBe(
        true,
      );
      if (!header.includes("rooms")) {
        const label = layout.labels.find((l) => l.text === "ページを頼む")!;
        const marker = layout.imageNumbers!.find(
          (n) => n.edge?.step === label.step && n.edge?.event === label.event,
        )!;
        const [a, b] = captionCorridor(layout, marker.edge!.leg)!;
        const radius = withDesign("handwritten", () => numberBounds(marker));
        const horizontal = marker.edge!.leg[0][1] === marker.edge!.leg[1][1];
        const centre = horizontal
          ? (radius.x + label.x + label.w - LOOK.label.padX) / 2
          : marker.at[1];
        expect(centre).toBeCloseTo((a + b) / 2, 6);
      }
    },
  );

  it("束ねた線には段の番号を一つずつ付ける", () => {
    const output = figure(
      "architecture Orders\nstep Receive\na -> c: Order\nb -> c: Order\nstep Send\nc -> d\nc -> e",
    );
    expect(output.layout.imageNumbers?.map((n) => n.value)).toEqual([1, 2]);
    const [merge, split] = output.layout.imageNumbers!;
    const trunk = split!.edge!.leg;
    expect(split!.at).toEqual([(trunk[0][0] + trunk[1][0]) / 2, (trunk[0][1] + trunk[1][1]) / 2]);
    expect(split!.onWire).toBe(true);
    expect(
      output.layout.edges
        .filter((edge) => edge.step === 1)
        .every((edge) =>
          edge.sections?.some(
            (points) =>
              points[0]![0] === trunk[0][0] &&
              points[0]![1] === trunk[0][1] &&
              points.at(-1)![0] === trunk[1][0] &&
              points.at(-1)![1] === trunk[1][1],
          ),
        ),
    ).toBe(true);
    expect(merge!.edge?.caption).toBe(true);
    expect(output.svg).toMatch(/data-number="2"[^>]*><circle\b[^>]*\bfill="var\(--bg\)"/u);
  });

  it.each(["shop", "ccip", "video", "bridge", "photo-delivery"])(
    "番号を言葉の左に揃え、字のない線は中心を通す %s",
    (name) => {
      const { layout, svg } = figure(source(name));
      checkReceipts(layout);
      const scale = Number(svg.match(/<g transform="translate\([\d. -]+\) scale\(([\d.]+)\)/u)![1]);
      for (const number of layout.imageNumbers!) {
        if (!number.edge) continue;
        const {
          leg: [a, b],
          caption,
          event,
          step,
        } = number.edge;
        const vertical = a[0] === b[0];
        const distance = Math.abs(vertical ? number.at[0] - a[0] : number.at[1] - a[1]);
        if (!caption) {
          expect(distance).toBeCloseTo(0, 6);
          continue;
        }
        const word = layout.labels.find((label) => label.step === step && label.event === event)!;
        const ring = withDesign("handwritten", () => numberBounds(number));
        expect((word.x + LOOK.label.padX - ring.x - ring.w) * scale).toBeCloseTo(6, 6);
        expect(number.at[1]).toBeCloseTo(word.y + word.h / 2, 6);
        if (vertical) {
          const clearance = word.side === "left" ? a[0] - (ring.x + ring.w) : ring.x - a[0];
          expect(clearance).toBeGreaterThan(8 / scale);
        } else {
          expect(number.at[1]).toBeLessThan(a[1]);
          expect(ring.x).toBeGreaterThanOrEqual(Math.min(a[0], b[0]) - 0.01);
          expect(word.x + word.w - LOOK.label.padX).toBeLessThanOrEqual(
            Math.max(a[0], b[0]) + 0.01,
          );
        }
      }
    },
  );

  it("線の無い段の番号は番号のある箱と同じ角に重ねる", () => {
    const { layout } = figure(source("ccip"));
    const box = layout.boxes.find(({ id }) => id === "ブロック")!;
    expect(layout.imageNumbers?.find(({ value }) => value === 6)).toMatchObject({
      box: box.id,
      at: [box.x + 6, box.y + 6],
    });
  });

  it("札は段の線をたどり、分岐と引き返しと連続する線を区別する", () => {
    const owners = (name: string) => receiptEntries(toModel(read(source(name))));
    expect(
      owners("shop")
        .filter(({ step }) => step === 2 || step === 3)
        .map(({ owner }) => owner),
    ).toEqual(["在庫", "決済"]);
    expect(owners("ccip").find(({ step }) => step === 12)?.owner).toBe("受けるアプリ");
    expect(
      renderDiagram(read(source("ccip")), options).layout.receipts?.find(({ step }) => step === 12)
        ?.owner,
    ).toBe("受けるアプリ");
  });

  it("同じ行の線を揃え、署名の札をその下に置く", () => {
    const { layout } = figure(source("ccip"));
    const proof = layout.edges.find((edge) => edge.from === "Verifier" && edge.to === "Indexer")!;
    const next = layout.edges.find((edge) => edge.from === "Indexer" && edge.to === "Executor")!;
    expect(proof.points).toHaveLength(2);
    expect(next.points).toHaveLength(2);
    expect(proof.points[0]![1]).toBeCloseTo(next.points[0]![1], 4);
    expect(layout.receipts?.find((r) => r.owner === "Verifier")?.y).toBeGreaterThan(
      proof.points[0]![1],
    );
    expect(layout.receipts).toHaveLength(6);
    checkReceipts(layout);
  });

  it("循環の絵は箱にだけ番号を付け、値の変更を札で見せる", () => {
    const output = figure(source("pdca"));
    expect(output.layout.imageNumbers?.map((n) => [n.value, n.box])).toEqual([
      [1, "plan"],
      [2, "run"],
      [3, "check"],
      [4, "fix"],
    ]);
    expect(output.layout.strip).toBeUndefined();
    expect(output.layout.receipts?.map((r) => r.step + 1)).toEqual([1, 3, 5]);
    expect(output.svg.match(/data-dragon="image-number"/gu)).toHaveLength(4);
    checkReceipts(output.layout);
  });

  it("他の種類と従来の組には画像の番号を足さない", () => {
    expect(figure("sequence Messages\na -> b: Send").svg).not.toContain(
      'data-dragon="image-number"',
    );
    expect(
      renderDiagram(read(source("shop")), { design: "classic", figure: true }).svg,
    ).not.toContain('data-dragon="image-number"');
  });
});
