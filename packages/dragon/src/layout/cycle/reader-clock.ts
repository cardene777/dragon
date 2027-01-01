/**
 * 手書き風の、時計の文字盤の見た目 (`[shape: clock]`)。
 *
 * 1周を手順の長さで分けた輪に、切り替わる時刻を外に書く。右に、手順の名前と長さを回る順に並べる。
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
  writing,
} from "../../blocks/box/picture";
import { elapsedText, TIME_UNITS, timeOf, type TimeUnit } from "../../blocks/ring/limits";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { ringCenter, slice, spotOn } from "../chart/ring-shape";

export function readerClock(diagram: DiagramModel, lang: NotationLang): PartLayout {
  const R = READER_LOOK.donut;
  const { boxes } = diagram;
  const times = boxes.map((box) => timeOf(box.time ?? "") ?? { value: 1, unit: "s" as const });
  const seconds = times.map((time) => time.value * TIME_UNITS[time.unit]);
  const total = seconds.reduce((sum, one) => sum + one, 0);
  const order = Object.keys(TIME_UNITS) as TimeUnit[];
  const ranks = times.map((time) => order.indexOf(time.unit));
  const [least, most] = [order[Math.min(...ranks)]!, order[Math.max(...ranks)]!];
  const said = (value: number, top = most): string => elapsedText(value, top, least, lang);
  const wide = order[Math.min(order.length - 1, order.indexOf(most) + 1)]!;
  const left = diagram.cycle?.turn === "left";

  // 色を1つも書かない図は、書いた順に色を配る
  const palette = READER_LOOK.mind.branches;
  const colored = boxes.some((box) => box.color);
  const colors = boxes.map((box, i) =>
    colored ? paintColorOf(box.color) : palette[i % palette.length],
  );
  const faceOf = (i: number) =>
    colors[i] ? { role: colors[i], tone: "role" as const } : { tone: "sand" as const };

  const names = boxes.map((box) => rowsOf(box.name, "name", px(R.name)));
  const shown = seconds.map((one) => said(one));
  const nameW = Math.max(px(R.leastName), ...names.flat().map((line) => measured(line, "name")));
  const timeW = Math.max(...shown.map((text) => measured(text, "name")));
  const listW = px(R.inset * 2 + R.swatch + R.gap * 2) + nameW + timeW;
  const heights = names.map((lines) => px(R.row + (Math.max(1, lines.length) - 1) * R.line));
  const listH = heights.reduce((sum, one) => sum + one, 0) + px(R.between) * (heights.length - 1);
  const [outer, inner] = [px(R.outer), px(R.inner)];
  const rim = px(R.rim);
  const width = px(READER_LOOK.width);
  const h = Math.max((outer + rim) * 2, listH);
  const top = pictureTop();
  const start = (width - ((outer + rim) * 2 + px(R.apart) + listW)) / 2;
  const at: [number, number] = [start + rim + outer, top + h / 2];

  const parts: PicturePart[] = [];
  const listX = start + (outer + rim) * 2 + px(R.apart);
  let passed = 0;
  let y = top + (h - listH) / 2;
  boxes.forEach((box, i) => {
    const from = passed / total;
    passed += seconds[i]!;
    const to = passed / total;
    const [a, b] = left ? [1 - to, 1 - from] : [from, to];
    // 字の四角が輪に掛からない所まで、向きに合わせて外へ出す
    const mark = said(passed - seconds[i]!);
    const turn = left ? 1 - from : from;
    const away =
      Math.abs(Math.sin(turn * 2 * Math.PI)) * (measured(mark, "note") / 2) +
      Math.abs(Math.cos(turn * 2 * Math.PI)) * (writing("note").size / 2);
    const [x, cy] = spotOn(at, outer + px(R.rimGap) + away, turn);
    const row = heights[i]!;
    const middle = y + row / 2;
    parts.push(
      {
        id: box.id,
        beat: i,
        ...faceOf(i),
        share: { name: box.name, text: shown[i]! },
        quantity: "face",
        weight: R.edge,
        box: { x: at[0] - outer, y: at[1] - outer, w: outer * 2, h: outer * 2 },
        area: slice(at, inner, outer, a, b),
      },
      {
        id: `${box.id}-from`,
        detailId: box.id,
        beat: i,
        words: linesAt([mark], x, cy, "note", "middle"),
      },
      {
        id: `row-${box.id}`,
        detailId: box.id,
        beat: i,
        tone: "paper",
        weight: 0,
        radius: R.radius,
        box: { x: listX, y, w: listW, h: row },
        words: [
          ...linesAt(names[i]!, listX + px(R.inset + R.swatch + R.gap), middle, "name"),
          ...linesAt([shown[i]!], listX + listW - px(R.inset), middle, "name", "end"),
        ],
      },
      {
        id: `swatch-${box.id}`,
        detailId: box.id,
        beat: i,
        ...faceOf(i),
        quantity: "face",
        weight: R.edge,
        radius: R.swatchRadius,
        box: {
          x: listX + px(R.inset),
          y: middle - px(R.swatchHeight) / 2,
          w: px(R.swatch),
          h: px(R.swatchHeight),
        },
      },
    );
    y += row + px(R.between);
  });
  parts.push(ringCenter(at, inner, said(total, wide), lang === "ja" ? "1周" : "One round"));
  return picture(diagram, width, top + h + px(READER_LOOK.padding), parts, boxes.length + 1);
}
