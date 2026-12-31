import {
  measured,
  rowsOf,
  linesAt,
  picture,
  pictureTop,
  px,
  type PicturePart,
} from "../../blocks/box/picture";
import { PICTURE } from "../../look/picture";
import { READER_LOOK, typography } from "../../look/typography";
import type { DiagramModel } from "../../schema";

export function layout(diagram: DiagramModel) {
  const reader = typography() === READER_LOOK.type;
  const D = PICTURE.density,
    axes = diagram.density ?? [];
  const columns = axes.filter((a) => a.side === "column"),
    rows = axes.filter((a) => a.side === "row");
  const values = new Map(
    diagram.steps
      .flatMap((s) => s.events.filter((e) => e.type === "density-value"))
      .map((e) => [`${e.row}.${e.column}`, e.value]),
  );
  const max = Math.max(0, ...values.values());
  const margin = px(PICTURE.margin),
    top = pictureTop();
  const label = Math.max(px(D.label), ...rows.map((r) => measured(r.name, "name") + px(12)));
  const w = Math.max(
    (px(reader ? READER_LOOK.width : PICTURE.width) - 2 * margin - label) / columns.length,
    px(D.minCell),
    ...[...values.values()].map((v) => measured(String(v), "note") + px(D.cellGap * 3)),
  );
  const widths = columns.map((c) => rowsOf(c.name, "note", w - px(D.cellGap)));
  const head = px(D.head + Math.max(0, ...widths.map((r) => r.length - 1)) * 18);
  const rowH = px(D.row);
  const parts: PicturePart[] = [];
  let focus: { x: number; y: number; w: number; h: number } | undefined;
  columns.forEach((column, i) =>
    parts.push({
      id: `label-${column.id}`,
      ...(reader ? { detailId: column.id } : {}),
      beat: 0,
      words: linesAt(widths[i]!, margin + label + (i + 0.5) * w, top + head / 2, "note", "middle"),
    }),
  );
  rows.forEach((row, j) => {
    const y = top + head + j * rowH,
      beat = j;
    parts.push({
      id: `row-${row.id}`,
      ...(reader ? { detailId: row.id } : {}),
      beat,
      words: [{ text: row.name, x: margin, cy: y + rowH / 2, style: "name" }],
    });
    columns.forEach((col, i) => {
      const x = margin + label + i * w,
        value = values.get(`${row.id}.${col.id}`);
      const gap = px(D.cellGap),
        box = { x: x + gap / 2, y: y + gap / 2, w: w - gap, h: rowH - gap };
      if (focus === undefined && value === max && max > 0) focus = box;
      parts.push({
        id: `cell-${j}-${i}`,
        ...(reader ? { detailId: `${row.id}.${col.id}` } : {}),
        beat,
        box,
        role: value === max && max > 0 ? "blue" : undefined,
        tone: "density",
        square: true,
        weight: 0,
        density: D.faint + (D.deep * (value ?? 0)) / (max || 1),
        words: [
          {
            text: value === undefined ? "–" : String(value),
            x: x + w / 2,
            cy: y + rowH / 2,
            style: "note",
            align: "middle",
          },
        ],
      });
    });
  });
  if (focus && !reader)
    parts.push({
      id: "maximum",
      beat: rows.length,
      box: focus,
      tone: "outline",
      square: true,
      weight: PICTURE.primary,
    });
  const width = 2 * margin + label + columns.length * w;
  const bottom = top + head + rows.length * rowH;
  const legend = READER_LOOK.compact;
  if (reader && values.size) {
    const y = bottom + px(legend.legendGap);
    const size = px(legend.swatch);
    const gap = px(legend.legendGap);
    const ticks = [Math.min(...values.values()), max];
    let x =
      width -
      margin -
      size * 2 -
      gap * 3 -
      ticks.reduce((sum, n) => sum + measured(String(n), "note"), 0);
    ticks.forEach((n, i) => {
      parts.push({
        id: "density-key-" + i,
        beat: rows.length,
        box: { x, y, w: size, h: size },
        tone: "density",
        weight: 0,
        density: D.faint + (D.deep * n) / (max || 1),
        words: linesAt([String(n)], x + size + gap, y + size / 2, "note"),
      });
      x += size + gap * 2 + measured(String(n), "note");
    });
  }
  return {
    ...picture(
      diagram,
      width,
      bottom + margin + (reader && values.size ? px(legend.swatch + legend.legendGap) : 0),
      parts,
      rows.length + 1,
    ),
    lead: D.lead,
  };
}
