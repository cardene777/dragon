/** 手書き風の4象限マトリクスと散布図が使う、左と下の軸の矢印と字 */
import { linesAt, measured, type PicturePart, px, rowsOf } from "../../blocks/box/picture";
import type { MatrixAxis } from "../../blocks/axis/block";
import type { Rect } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";

/** 軸の両端の字を、左から右 (縦の軸は下から上) の順に返す */
const endsOf = (axis: MatrixAxis | undefined): [string, string] => {
  const ends: [string, string] = [axis?.from ?? "", axis?.to ?? ""];
  return axis?.reverse ? [ends[1], ends[0]] : ends;
};

/** 左の軸の字の行と、縦の線の場所と、区画の左の端。`extra` は線と字の間に置く目盛りの幅 */
export function sideOf(axis: MatrixAxis | undefined, extra = 0) {
  const R = READER_LOOK.quarters;
  const names = rowsOf(axis?.name, "name", px(R.axisName));
  const wide = Math.max(0, ...[...names, ...endsOf(axis)].map((text) => measured(text, "name")));
  const line = px(READER_LOOK.padding) + wide + px(R.axisGap) + extra;
  return { names, line, start: line + px(R.lineGap) };
}

export function axisParts(
  diagram: DiagramModel,
  frame: Rect,
  side: ReturnType<typeof sideOf>,
  extra: { left: number; below: number },
): PicturePart[] {
  const R = READER_LOOK.quarters;
  const [across, up] = diagram.matrix!.axes;
  const y = frame.y + frame.h + px(R.lineGap);
  const textY = y + px(R.axisDrop) + extra.below;
  const textX = side.line - px(R.axisGap) - extra.left;
  const [left, right] = endsOf(across);
  const [bottom, top] = endsOf(up);
  const wire = (
    id: string,
    from: [number, number],
    to: [number, number],
    turn?: boolean,
  ): PicturePart => ({
    id,
    beat: 0,
    wire: {
      points: turn ? [to, from] : [from, to],
      arrow: true,
      ink: true,
      width: READER_LOOK.parts.wire.stroke,
    },
  });
  const half = px(R.line / 2);
  return [
    wire("axis-x", [frame.x, y], [frame.x + frame.w, y], across?.reverse),
    wire("axis-y", [side.line, frame.y + frame.h], [side.line, frame.y], up?.reverse),
    {
      id: "axis-words",
      beat: 0,
      words: [
        ...linesAt([left], frame.x, textY, "name"),
        ...linesAt([across?.name ?? ""], frame.x + frame.w / 2, textY, "name", "middle"),
        ...linesAt([right], frame.x + frame.w, textY, "name", "end"),
        ...linesAt([top], textX, frame.y + half, "name", "end"),
        ...linesAt(side.names, textX, frame.y + frame.h / 2, "name", "end"),
        ...linesAt([bottom], textX, frame.y + frame.h - half, "name", "end"),
      ].filter((word) => word.text),
    },
  ];
}
