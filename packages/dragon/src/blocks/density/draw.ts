/**
 * 手書き風のヒートマップ。
 *
 * 白い紙の上に行と列の箱を並べ、値が大きいほど緑を濃くする。いちばん大きい箱だけに墨の縁を付け、
 * 右上の見分け方に、最小と最大の値をその濃さの見本と並べる。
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
} from "../box/picture";
import { PICTURE } from "../../look/picture";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";

export function readerHeat(diagram: DiagramModel, lang: NotationLang): PartLayout {
  const R = READER_LOOK.heat;
  const axes = diagram.density ?? [];
  const columns = axes.filter((axis) => axis.side === "column");
  const rows = axes.filter((axis) => axis.side === "row");
  const values = new Map(
    diagram.steps
      .flatMap((step) => step.events.filter((event) => event.type === "density-value"))
      .map((event) => [`${event.row}.${event.column}`, event.value]),
  );
  const low = Math.min(0, ...values.values());
  const high = Math.max(0, ...values.values());
  const depth = (value: number) =>
    Math.round(R.faint + ((R.deep - R.faint) * (value - low)) / (high - low || 1));
  const shown = (value: number | undefined) =>
    value === undefined ? "–" : value.toLocaleString("en-US");

  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const label =
    Math.max(px(R.label), ...rows.map((row) => measured(row.name, "name"))) + px(R.labelGap);
  const texts = [...values.values()].map(shown);
  const least = Math.max(px(R.least), ...texts.map((text) => measured(text, "note") + px(R.clear)));
  const cellW = Math.max(
    least,
    (px(READER_LOOK.width) - pad * 2 - px(R.inset * 2) - label) / Math.max(1, columns.length),
  );
  const fits = texts.every((text) => measured(text, "name") + px(R.clear) <= cellW);
  const heads = columns.map((column) => rowsOf(column.name, "name", cellW - px(R.gap)));
  const head = px(R.head + (Math.max(1, ...heads.map((lines) => lines.length)) - 1) * R.line);
  const rowH = px(R.row);
  const left = pad + px(R.inset) + label;
  const w = left + cellW * columns.length + px(R.inset) + pad;
  const bottom = top + head + rowH * rows.length + px(R.inset);

  const parts: PicturePart[] = [
    {
      id: "panel",
      beat: 0,
      tone: "paper",
      weight: 0,
      radius: READER_LOOK.waterfall.radius,
      box: { x: pad, y: top, w: w - pad * 2, h: bottom - top },
    },
  ];
  columns.forEach((column, i) =>
    parts.push({
      id: "label-" + column.id,
      detailId: column.id,
      beat: 0,
      words: linesAt(heads[i]!, left + (i + 0.5) * cellW, top + head / 2, "name", "middle"),
    }),
  );
  rows.forEach((row, j) => {
    const y = top + head + j * rowH;
    parts.push({
      id: "row-" + row.id,
      detailId: row.id,
      beat: j,
      words: linesAt([row.name], pad + px(R.inset), y + rowH / 2, "name"),
    });
    columns.forEach((column, i) => {
      const value = values.get(`${row.id}.${column.id}`);
      const most = value === high && high > low;
      const box = {
        x: left + i * cellW + px(R.gap / 2),
        y: y + px(R.gap / 2),
        w: cellW - px(R.gap),
        h: rowH - px(R.gap),
      };
      parts.push({
        id: `cell-${j}-${i}`,
        detailId: `${row.id}.${column.id}`,
        beat: j,
        tone: value === undefined ? "sand" : "heat",
        weight: most ? READER_LOOK.parts.box.focus : 0,
        radius: R.radius,
        ...(value === undefined ? {} : { density: depth(value) }),
        box,
        words: linesAt(
          [shown(value)],
          left + (i + 0.5) * cellW,
          y + rowH / 2,
          fits ? "name" : "note",
          "middle",
        ),
      });
      parts.push({
        id: `picked-${j}-${i}`,
        detailId: `${row.id}.${column.id}`,
        beat: j,
        tone: "outline",
        weight: READER_LOOK.parts.box.focus,
        radius: R.radius,
        selectionOutline: "on-select",
        box,
      });
    });
  });
  const words = lang === "ja" ? ["最小", "最大"] : ["Lowest", "Highest"];
  const ends = values.size ? [Math.min(...values.values()), Math.max(...values.values())] : [];
  return {
    ...picture(diagram, w, bottom + pad, parts, rows.length + 1),
    lead: PICTURE.density.lead,
    ...(ends.length
      ? {
          wireLegend: ends.map((value, i) => ({
            label: `${words[i]!} ${shown(value)}`,
            depth: depth(value),
          })),
        }
      : {}),
  };
}
