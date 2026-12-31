/**
 * 手書き風の計算式の図。
 *
 * 白い箱を式の順に並べ、間に記号を書く。先に計算する所が在る式は、そこをかっこで囲む。
 */
import {
  linesAt,
  picture,
  type PartLayout,
  type PicturePart,
  pictureTop,
  px,
} from "../../blocks/box/picture";
import { closings } from "../../blocks/numeric-tile/formula";
import { tileRow, tilesOf } from "../../blocks/numeric-tile/draw";
import type { Point } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";

/** 式の記号。書体の字ではなく、太さをそろえた線で描く */
function operator(id: string, op: string, cx: number, cy: number, beat: number): PicturePart[] {
  const S = READER_LOOK.totals.sign;
  const d = px(S.span);
  const line = (name: string, points: Point[]): PicturePart => ({
    id: `${id}-${name}`,
    beat,
    wire: { points, ink: true, width: S.stroke },
  });
  const flat = (name: string, dy: number) =>
    line(name, [
      [cx - d, cy + dy],
      [cx + d, cy + dy],
    ]);
  const slant = (name: string, dy: number) =>
    line(name, [
      [cx - d, cy + dy],
      [cx + d, cy - dy],
    ]);
  const dot = (name: string, dy: number): PicturePart => ({
    id: `${id}-${name}`,
    beat,
    dot: { x: cx, y: cy + dy, r: px(S.dot) },
    role: "slate",
  });
  if (op === "×") return [slant("rising", d), slant("falling", -d)];
  if (op === "=") return [flat("bar", -d / 2), flat("base", d / 2)];
  if (op === "÷") return [flat("bar", 0), dot("over", -d * S.away), dot("under", d * S.away)];
  if (op === "−" || op === "-") return [flat("bar", 0)];
  if (op === "+")
    return [
      flat("bar", 0),
      line("stem", [
        [cx, cy - d],
        [cx, cy + d],
      ]),
    ];
  return [{ id, beat, words: linesAt([op], cx, cy, "large", "middle") }];
}

export function readerSum(diagram: DiagramModel): PartLayout {
  const T = READER_LOOK.totals;
  const tiles = tilesOf(diagram);
  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const gap = px(T.operatorGap);
  const bend = px(T.bracket.bend);
  const step = px(T.bracket.gap);
  const ends = closings(tiles, T.rounded);
  const lines = Math.max(1, Math.ceil(tiles.length / T.columns));
  const columns = Math.max(1, Math.ceil(tiles.length / lines));
  const parts: PicturePart[] = [];
  const bracket = (id: string, x: number, y: number, h: number, side: -1 | 1, beat: number) =>
    parts.push({
      id,
      beat,
      wire: {
        points: [
          [x, y],
          [x + side * bend, y + h / 2],
          [x, y + h],
        ],
        path: `M${x} ${y}Q${x + side * bend * 2} ${y + h / 2} ${x} ${y + h}`,
        ink: true,
        width: T.bracket.stroke,
      },
    });
  let y = pictureTop();
  for (let start = 0; start < tiles.length; start += columns) {
    const row = tiles.slice(start, start + columns);
    const opens = start === 0 ? ends.length : 0;
    const closes = ends.filter((i) => i >= start && i < start + columns).length;
    const signs = gap * (row.length - 1 + (start ? 1 : 0));
    const cell = (w - pad * 2 - signs - step * (opens + closes)) / row.length;
    const { height, draw } = tileRow(row, cell);
    let x = pad;
    for (let i = 0; i < opens; i++) {
      bracket(`open-${i}`, x + bend, y, height, -1, 0);
      x += step;
    }
    row.forEach((tile, i) => {
      const at = start + i;
      if (at) {
        const sign = tile.op ?? "+";
        parts.push(...operator(`op-${at}`, sign, x + gap / 2, y + height / 2, at * 2 - 1));
        x += gap;
      }
      parts.push(...draw(i, x, y, at * 2));
      x += cell;
      if (ends.includes(at)) {
        bracket(`close-${at}`, x + step - bend, y, height, 1, at * 2);
        x += step;
      }
    });
    y += height + px(T.rowGap);
  }
  return picture(diagram, w, y - px(T.rowGap) + pad, parts, Math.max(1, tiles.length * 2 - 1));
}
