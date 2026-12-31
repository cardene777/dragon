/**
 * 手書き風のドットグラフ。
 *
 * 左の白い紙に点を10個ずつの列で並べ、右に項目ごとの帯を置く。1点が2つ以上を表す時は、紙の下に1点の数を書く。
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
import { chartUnit } from "../../blocks/chart-set/unit";
import { dotsOf, unitOf } from "../../dot-count";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { chartTable, distinctColors, secondRound } from "./reader-values";

export function readerDots(diagram: DiagramModel, lang: NotationLang): PartLayout {
  const R = READER_LOOK.dots;
  const L = READER_LOOK.donut;
  const { unit: given, unitLabel = "" } = diagram.chart!;
  const table = chartTable(diagram, lang);
  const { items } = table;
  const values = table.rows.at(-1)!;
  const colors = distinctColors(items);
  const mark = diagram.chart!.mark ?? "circle";
  // 色が一回りした後の項目は、丸なら四角に、人なら中を塗らない形に替えて見分ける
  const looks = secondRound(colors).map((again) => {
    const shape = again && mark === "circle" ? ("square" as const) : mark;
    return {
      shape,
      hollow: again && mark === "person",
      r: px(R.dot) * R.scale[shape],
      ring: "ink" as const,
    };
  });
  const totals = table.rows.map((row) => row.reduce((sum, value) => sum + value, 0));
  const total = totals.at(-1)!;
  const each = unitOf(totals, given);
  const counts = values.map((value) => dotsOf(value, each));
  const all = counts.reduce((sum, count) => sum + count, 0);
  const rowsOfDots = Math.max(1, Math.ceil(all / R.columns));

  const top = pictureTop();
  const sheetW = px(R.pitch * R.columns + R.inset * 2);
  const amount =
    each.toLocaleString("en-US", { maximumSignificantDigits: 16 }) + chartUnit(unitLabel);
  const note =
    each === 1
      ? ""
      : lang === "ja"
        ? `1つの${mark === "person" ? "絵" : "点"}が${amount}を表す`
        : `One ${mark === "person" ? "figure" : "dot"} is ${amount}`;
  const sheetH = px(R.pitch * rowsOfDots + R.inset * 2 + (note ? R.note : 0));
  const names = items.map((item) => rowsOf(item.name, "name", px(L.name)));
  const shown = values.map((value) => table.text(value) + chartUnit(unitLabel));
  // 全体が100の図は、数がそのまま割合なので書かない
  const shares =
    total === 100 || total === 0
      ? undefined
      : values.map((value) => `${Number(((value / total) * 100).toFixed(1))}%`);
  const shareRoom = shares ? px(L.gap) + Math.max(...shares.map((text) => measured(text, "note"))) : 0;
  const nameW = Math.max(px(L.leastName), ...names.flat().map((line) => measured(line, "name")));
  const valueW = Math.max(...shown.map((text) => measured(text, "name")));
  const listW = px(L.inset * 2 + R.key + L.gap * 2) + nameW + valueW + shareRoom;
  const w = Math.max(px(READER_LOOK.width), sheetW + px(R.apart + READER_LOOK.padding * 2) + listW);
  const heights = names.map((lines) => px(L.row + (Math.max(1, lines.length) - 1) * L.line));
  const listH = heights.reduce((sum, h) => sum + h, 0) + px(L.between) * (heights.length - 1);
  const h = Math.max(sheetH, listH);
  const left = (w - (sheetW + px(R.apart) + listW)) / 2;
  const sheetY = top + (h - sheetH) / 2;

  const parts: PicturePart[] = [
    {
      id: "sheet",
      beat: 0,
      tone: "paper",
      weight: 0,
      radius: L.radius,
      box: { x: left, y: sheetY, w: sheetW, h: sheetH },
      words: note
        ? linesAt(
            [note],
            left + sheetW / 2,
            sheetY + sheetH - px(R.inset / 2 + R.note / 2),
            "note",
            "middle",
          )
        : [],
    },
  ];
  let at = 0;
  let y = top + (h - listH) / 2;
  const listX = left + sheetW + px(R.apart);
  const pitch = px(R.pitch);
  items.forEach((item, i) => {
    const role = colors[i]!;
    for (let k = 0; k < counts[i]!; k++, at++) {
      const x = left + px(R.inset + R.pitch * (at % R.columns));
      const y = sheetY + px(R.inset + R.pitch * Math.floor(at / R.columns));
      parts.push({
        id: `dot-${item.id}-${k}`,
        detailId: item.id,
        beat: i,
        role,
        touch: { x, y, w: pitch, h: pitch },
        dot: {
          x: x + pitch / 2,
          y: y + pitch / 2,
          ...looks[i]!,
        },
      });
    }
    const rowH = heights[i]!;
    const mid = y + rowH / 2;
    parts.push({
      id: "row-" + item.id,
      detailId: item.id,
      beat: i,
      tone: "paper",
      weight: 0,
      radius: L.radius,
      box: { x: listX, y, w: listW, h: rowH },
      words: [
        ...linesAt(names[i]!, listX + px(L.inset + R.key + L.gap), mid, "name"),
        ...linesAt([shown[i]!], listX + listW - px(L.inset) - shareRoom, mid, "name", "end"),
        ...(shares ? linesAt([shares[i]!], listX + listW - px(L.inset), mid, "note", "end") : []),
      ],
    });
    parts.push({
      id: item.id,
      beat: i,
      role,
      dot: {
        x: listX + px(L.inset + R.key / 2),
        y: mid,
        ...looks[i]!,
      },
    });
    y += rowH + px(L.between);
  });
  return picture(diagram, w, top + h + px(READER_LOOK.padding), parts, items.length + 1);
}
