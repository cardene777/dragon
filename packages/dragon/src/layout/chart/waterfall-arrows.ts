/**
 * 手書き風のウォーターフォール図の、上げ下げの矢印の形。
 *
 * 始めと終わりを棒で、増えた分を上向き、減った分を下向きの矢印で見せる。段の間は点線で高さをそろえる。
 */
import {
  iconAt,
  linesAt,
  type PartLayout,
  picture,
  type PicturePart,
  pictureTop,
  px,
  rowsOf,
} from "../../blocks/box/picture";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import { valueFace, valueWeave } from "./reader-values";
import type { WaterfallValues } from "./waterfall-values";

export function waterfallArrows(
  diagram: DiagramModel,
  { steps, shown, change, low, high }: WaterfallValues,
): PartLayout {
  const R = READER_LOOK.waterfall;
  const A = R.arrow;
  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const pitch = (w - pad * 2 - px(R.inset * 2)) / steps.length;
  const wide = Math.min(px(A.widest), pitch * A.share);
  const names = steps.map(({ item }) => rowsOf(item.name, "name", pitch - px(A.clear)));
  const lines = Math.max(...names.map((name) => name.length));
  const iconH = steps.some(({ item }) => item.icon) ? px(A.icon) : 0;
  const y0 = top + px(A.head);
  const y1 = y0 + px(A.height);
  const y = (value: number) => y1 - ((value - low) / (high - low || 1)) * (y1 - y0);
  const bottom = y1 + iconH + px(A.foot + lines * R.line);
  const cx = (i: number) => pad + px(R.inset) + pitch * (i + 0.5);

  const parts: PicturePart[] = [
    {
      id: "panel",
      beat: 0,
      tone: "paper",
      weight: 0,
      radius: R.radius,
      box: { x: pad, y: top, w: w - pad * 2, h: bottom - top },
    },
    {
      id: "zero",
      beat: 0,
      wire: {
        points: [
          [pad + px(R.inset), y(0)],
          [w - pad - px(R.inset), y(0)],
        ],
        ink: true,
        width: R.edge,
      },
    },
  ];
  steps.forEach(({ item, index, value, whole, from, to, color }) => {
    const c = cx(index);
    const next = steps[index + 1];
    if (next)
      parts.push({
        id: "step-" + index,
        beat: index,
        wire: {
          points: [
            [c + (whole ? wide / 2 : px(A.tip)), y(to)],
            [cx(index + 1) + (next.whole ? -wide / 2 : wide / 2), y(to)],
          ],
          ink: true,
          dashed: true,
          width: A.join,
        },
      });
    const tall = Math.max(px(whole ? R.least : A.least), Math.abs(y(from) - y(to)));
    const upper = Math.min(y(from), y(to));
    const rises = to >= from;
    const [tip, tail] = rises ? [upper, upper + tall] : [upper + tall, upper];
    const neck = tip + (rises ? 1 : -1) * Math.min(px(A.point), tall * A.pointShare);
    const [half, shaft] = [wide / 2, wide / 4];
    const woven = whole || (item.pattern ?? diagram.chart!.pattern ?? "none") !== "none";
    parts.push({
      id: item.id,
      beat: index,
      ...valueFace(color),
      ...(woven ? valueWeave(diagram.chart!, item) : {}),
      rim: "ink",
      weight: R.edge,
      radius: R.barRadius,
      box: { x: c - half, y: upper, w: wide, h: tall },
      ...(whole
        ? {}
        : {
            area: `M${c} ${tip}L${c + half} ${neck}L${c + shaft} ${neck}L${c + shaft} ${tail}L${c - shaft} ${tail}L${c - shaft} ${neck}L${c - half} ${neck}Z`,
          }),
      words: linesAt(
        [whole ? shown(value) : change(value)],
        c,
        upper - px(A.over),
        "name",
        "middle",
      ),
    });
    parts.push({
      id: "name-" + item.id,
      detailId: item.id,
      beat: index,
      glyph: iconAt(item, c, y1 + px(A.iconY)),
      words: linesAt(
        names[index]!,
        c,
        y1 + iconH + px(A.foot / 2 + (lines * R.line) / 2),
        "name",
        "middle",
      ),
    });
  });
  return picture(diagram, w, bottom + pad, parts, steps.length + 1);
}
