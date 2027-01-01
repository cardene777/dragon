/**
 * 手書き風のファネル図の、漏斗の形。
 *
 * 真ん中にそろえた棒を上から下へ並べ、段の間をすぼまる面でつなぐ。面の真ん中に残った割合、右に去った数を書く。
 */
import {
  linesAt,
  measured,
  type PartLayout,
  picture,
  type PicturePart,
  pictureTop,
  px,
  rowsOf,
} from "../../blocks/box/picture";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { FunnelValues } from "./funnel-values";
import { valueFace, valueWeave } from "./reader-values";

export function funnelCenter(diagram: DiagramModel, given: FunnelValues): PartLayout {
  const { center: C, ...R } = READER_LOOK.funnel;
  const { items, values, colors, say, shown, percent } = given;
  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const [inset, gap, clear] = [px(C.inset), px(C.gap), px(C.clear)];
  const names = items.map((item) => rowsOf(item.name, "name", px(R.name)));
  const nameW = Math.max(...names.flat().map((line) => measured(line, "name")));
  const valueW = Math.max(...values.map((value) => measured(shown(value), "name")));
  const lost = values.map((value, i) => (i > 0 && values[i - 1]! > value ? say.left(shown(values[i - 1]! - value)) : ""));
  const valueX = pad + inset + nameW + gap + valueW;
  const x0 = valueX + gap;
  const x1 = w - pad - inset - Math.max(...lost.map((text) => measured(text, "note"))) - clear;
  const cx = (x0 + x1) / 2;
  const most = Math.max(1, ...values);
  const wide = (value: number) => Math.max(px(R.least), ((x1 - x0) * value) / most);

  const necks: PicturePart[] = [];
  const bars: PicturePart[] = [];
  let y = top + inset;
  items.forEach((item, i) => {
    const h = px(C.bar + (names[i]!.length - 1) * R.line);
    const long = wide(values[i]!);
    const cy = y + h / 2;
    if (i > 0) {
      const before = wide(values[i - 1]!);
      const y0 = y - px(C.neck);
      const [bend, rise] = [y0 + px(C.neck) * C.bend, y - px(C.neck) * C.bend];
      const [l0, r0, l1, r1] = [cx - before / 2, cx + before / 2, cx - long / 2, cx + long / 2];
      necks.push({
        id: "neck-" + item.id,
        detailId: item.id,
        beat: i,
        tone: "sand",
        weight: 0,
        box: { x: l0, y: y0, w: before, h: px(C.neck) },
        area: `M${l0} ${y0}C${l0} ${bend} ${l1} ${rise} ${l1} ${y}L${r1} ${y}C${r1} ${rise} ${r0} ${bend} ${r0} ${y0}Z`,
      });
      const kept = percent(values[i]!, values[i - 1]!);
      const tagW = measured(kept, "note") + px(C.tagPad * 2);
      const mid = (y0 + y) / 2;
      bars.push({
        id: "kept-" + item.id,
        detailId: item.id,
        beat: i,
        tone: "paper",
        weight: C.tagEdge,
        radius: C.tag / 2,
        box: { x: cx - tagW / 2, y: mid - px(C.tag) / 2, w: tagW, h: px(C.tag) },
        words: linesAt([kept], cx, mid, "note", "middle"),
      });
      if (lost[i])
        bars.push({
          id: "lost-" + item.id,
          detailId: item.id,
          beat: i,
          role: "rose",
          words: linesAt([lost[i]], cx + Math.max(before, tagW) / 2 + clear, mid, "note"),
        });
    }
    bars.push({
      id: item.id,
      beat: i,
      ...valueFace(colors[i]),
      ...valueWeave(diagram.chart!, item),
      weight: R.edge,
      radius: R.barRadius,
      box: { x: cx - long / 2, y, w: long, h },
    });
    bars.push({
      id: "text-" + item.id,
      detailId: item.id,
      beat: i,
      words: [
        ...linesAt(names[i]!, pad + inset, cy, "name"),
        ...linesAt([shown(values[i]!)], valueX, cy, "name", "end"),
      ],
    });
    y += h + px(C.neck);
  });
  const bottom = y - px(C.neck) + inset;
  const cy = bottom + px(C.foot) / 2;
  const [first, last] = [values[0]!, values.at(-1)!];
  const whole = percent(last, first);
  const parts: PicturePart[] = [
    {
      id: "sheet",
      beat: 0,
      tone: "paper",
      weight: 0,
      radius: R.radius,
      box: { x: pad, y: top, w: w - pad * 2, h: bottom - top },
    },
    ...necks,
    ...bars,
    {
      id: "whole",
      beat: items.length,
      words: [
        ...linesAt([say.all], pad + inset, cy, "name"),
        ...linesAt([whole], cx, cy, "name", "middle"),
        ...linesAt([say.of(shown(first), shown(last))], cx + measured(whole, "name") / 2 + clear, cy, "note"),
      ],
    },
  ];
  return picture(diagram, w, bottom + px(C.foot) + pad / 4, parts, items.length + 1);
}
