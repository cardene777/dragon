/**
 * 手書き風のウォーターフォール図の、数を線でつなぐ形。
 *
 * 始めと終わりの箱の間を墨の線でつなぎ、線の上に、増えた分と減った分の札と、その時の合計の点を置く。
 */
import {
  linesAt,
  measured,
  type PartLayout,
  picture,
  type PicturePart,
  pictureTop,
  px,
  writing,
} from "../../blocks/box/picture";
import type { Rect } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import { valueFace, valueWeave } from "./reader-values";
import type { WaterfallStep, WaterfallValues } from "./waterfall-values";

/** 札と点が横に入りきらない図は `undefined` */
export function waterfallLine(
  diagram: DiagramModel,
  { steps, shown, change }: WaterfallValues,
): PartLayout | undefined {
  const R = READER_LOOK.waterfall;
  const L = R.path;
  const inner = steps.slice(1, -1);
  if (inner.length === 0) return undefined;
  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const chart = diagram.chart!;
  const pattern = (item: WaterfallStep["item"]) =>
    item.pattern !== undefined || chart.pattern !== undefined ? valueWeave(chart, item) : {};

  const textW = ({ item }: WaterfallStep, text: string, kind: "name" | "note") =>
    Math.max(measured(item.name, kind), measured(text, "name")) + px(L.pad * 2);
  const [first, last] = [steps[0]!, steps.at(-1)!];
  const endW = Math.max(
    px(L.end),
    textW(first, shown(first.value), "name"),
    textW(last, shown(last.value), "name"),
  );
  const tagW = inner.map((step) => textW(step, change(step.value), "note"));
  const dot = px(L.dot * 2);
  const used =
    endW * 2 + tagW.reduce((sum, wide) => sum + wide, 0) + dot * Math.max(0, inner.length - 1);
  const space = Math.min(px(L.most), (w - pad * 2 - px(R.inset * 2) - used) / (inner.length * 2));
  if (space < px(L.clear)) return undefined;

  const reached = steps.map(({ to }) => to);
  const [low, high] = [Math.min(...reached), Math.max(...reached)];
  const y0 = top + px(L.head);
  const y1 = y0 + px(L.height);
  const bottom = y1 + px(L.foot);
  const y = (value: number) => y1 - ((value - low) / (high - low || 1)) * (y1 - y0);

  const wires: PicturePart[] = [];
  const cards: PicturePart[] = [];
  const totals: Rect[] = [];
  const end = ({ item, index, value, color }: WaterfallStep, x: number) => {
    const [cx, cy] = [x + endW / 2, y(value)];
    cards.push({
      id: item.id,
      beat: index,
      ...valueFace(color),
      ...pattern(item),
      weight: R.edge,
      radius: L.radius,
      box: { x, y: cy - px(L.card / 2), w: endW, h: px(L.card) },
      words: [
        ...linesAt([item.name], cx, cy - px(L.rise), "name", "middle"),
        ...linesAt([shown(value)], cx, cy + px(L.rise), "name", "middle"),
      ],
    });
  };
  let x = (w - used - space * inner.length * 2) / 2;
  end(first, x);
  x += endW;
  inner.forEach((step, i) => {
    const { item, index, from, to, value, color } = step;
    const wide = tagW[i]!;
    const nx = x + space * 2 + wide;
    const [m, cy, ny] = [(x + nx) / 2, y(from), y(to)];
    wires.push({
      id: "step-" + index,
      beat: index,
      wire: {
        points: [
          [x, cy],
          [nx, ny],
        ],
        path: `M${x} ${cy}C${m} ${cy} ${m} ${ny} ${nx} ${ny}`,
        ink: true,
        width: READER_LOOK.parts.wire.stroke,
      },
    });
    const my = (cy + ny) / 2;
    cards.push({
      id: item.id,
      beat: index,
      ...valueFace(color),
      ...pattern(item),
      weight: L.tagEdge,
      radius: L.tagRadius,
      box: { x: m - wide / 2, y: my - px(L.tag / 2), w: wide, h: px(L.tag) },
      words: [
        ...linesAt([item.name], m, my - px(L.tagRise), "note", "middle"),
        ...linesAt([change(value)], m, my + px(L.tagRise), "name", "middle"),
      ],
    });
    x = nx;
    if (i === inner.length - 1) return;
    const amount = shown(to);
    const amountX = x + dot / 2;
    const amountY = ny - px(L.over);
    const amountW = measured(amount, "note");
    const amountH = writing("note").size;
    totals.push({ x: amountX - amountW / 2, y: amountY - amountH / 2, w: amountW, h: amountH });
    cards.push({
      id: "stop-" + item.id,
      detailId: item.id,
      beat: index,
      role: "blue",
      dot: { x: x + dot / 2, y: ny, r: dot / 2, ring: "ink" },
      words: linesAt([amount], amountX, amountY, "note", "middle"),
    });
    x += dot;
  });
  end(last, x);
  const tagBoxes = cards.flatMap(({ box }) => (box ? [box] : []));
  const overlaps = (a: Rect, b: Rect) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  if (
    totals.some((total, i) =>
      [...tagBoxes, ...totals.slice(0, i)].some((box) => overlaps(total, box)),
    )
  )
    return undefined;
  const panel: PicturePart = {
    id: "panel",
    beat: 0,
    tone: "paper",
    weight: 0,
    radius: L.radius,
    box: { x: pad, y: top, w: w - pad * 2, h: bottom - top },
  };
  return picture(diagram, w, bottom + pad, [panel, ...wires, ...cards], steps.length + 1);
}
