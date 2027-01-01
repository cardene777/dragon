import {
  iconAt,
  linesAt,
  measured,
  rowsOf,
  picture,
  pictureTop,
  prominent,
  px,
  roleOf,
  type PicturePart,
} from "../box/picture";
import { PICTURE } from "../../look/picture";
import { READER_LOOK, typography } from "../../look/typography";
import { cellId } from "../pop/comparison-fields";
import type { DiagramModel } from "../../schema";
import type { ColorKey } from "../../look/values";
import type { GridColumn } from "./block";
import { paintColorOf } from "../../look/color-role";

type Mode = "paired" | "columns";
const markOf = (value: string): "pass" | "fail" | undefined =>
  /^(ある|在る|送れる|はい|yes)$/iu.test(value)
    ? "pass"
    : /^(ない|無い|送れない|いいえ|no)$/iu.test(value)
      ? "fail"
      : undefined;

export function comparisonLayout(diagram: DiagramModel, mode: Mode) {
  const G = PICTURE.grid;
  const columns = diagram.columns ?? [];
  const rows = [
    ...new Map(
      diagram.steps
        .flatMap((step) => step.events.filter((e) => e.type === "grid-row"))
        .map((row) => [row.name, row]),
    ).values(),
  ];
  const margin = px(PICTURE.margin),
    pad = px(PICTURE.pad);
  const dense = mode === "columns";
  const side = diagram.compare?.shape === "side";
  const reader = typography() === READER_LOOK.type;
  const look = READER_LOOK.comparison;
  const rowLabel = Math.max(
    px(reader ? look.label : G.label),
    ...rows.map((r) => measured(r.name, "name") + pad * 2),
  );
  const needed = Math.max(
    px(dense ? (PICTURE.width - PICTURE.margin * 2 - G.label) / columns.length : G.compareWidth),
    ...columns.map(
      (col, i) =>
        Math.max(
          measured(col.name, "name"),
          measured(col.sub, "note"),
          ...rows.map((r) => measured(r.cells[i], !dense && !side && i === 1 ? "large" : "edge")),
        ) +
        pad * 2,
    ),
  );
  const colWidth =
    reader && columns.length
      ? Math.max(
          dense ? px(G.colLimit) : needed,
          (px(READER_LOOK.width) - 2 * margin - rowLabel - px(dense ? 0 : look.gutter)) /
            columns.length,
        )
      : dense
        ? Math.min(px(G.colLimit), needed)
        : needed;
  const captionWidth = colWidth - pad * 2;
  const maxCaption = Math.max(0, ...columns.map((c) => rowsOf(c.sub, "note", captionWidth).length));
  const gap = dense ? 0 : px(reader ? look.gutter : G.compareGap);
  const right = margin + rowLabel + columns.length * colWidth + gap * (columns.length - 1);
  const top = pictureTop();
  const iconRoom = columns.some((c) => c.icon) ? 43 : 0;
  const head = px(
    (reader
      ? dense
        ? look.cell
        : look.header + look.rowGap
      : dense
        ? G.header
        : G.compareHeader) +
      (maxCaption ? maxCaption * 19 + G.captionBottom : 0) +
      iconRoom,
  );
  const rowHeight = px(reader ? look.cell : dense ? G.row : G.compareRow);
  const rowGap = dense ? 0 : px(reader ? look.rowGap : G.compareRowGap);
  const parts: PicturePart[] = [];
  const cx = (i: number) => margin + rowLabel + i * (colWidth + gap);
  const colors = READER_LOOK.versus.sideColors;
  const color = (c: GridColumn): ColorKey | undefined =>
    roleOf(c) ?? (side ? paintColorOf(colors[columns.indexOf(c) % colors.length]) : undefined);
  const shape = (col: GridColumn, i: number) => ({
    x: cx(i) + px(2),
    y: top,
    w: colWidth - px(4),
    h: head + rows.length * rowHeight,
  });
  columns.forEach((col, i) => {
    const left = cx(i),
      x = left + colWidth / 2,
      role = color(col);
    const caption = rowsOf(col.sub, "note", captionWidth);
    const nameY =
      top +
      ((dense || reader) && !maxCaption
        ? reader && !dense
          ? px(look.header / 2 + look.bandBaseline)
          : head / 2
        : px(G.compareText + iconRoom));
    const captionY = nameY + px(G.captionGap + (caption.length - 1) * 9.5);
    parts.push({
      id: col.id,
      beat: 0,
      end: 1,
      ...(reader && !dense
        ? {
            box: { x: left, y: top, w: colWidth, h: head - px(look.rowGap) },
            square: true,
            weight: 0,
            tone: "heading" as const,
          }
        : dense && role
          ? {
              box: { ...shape(col, i), h: head },
              square: true,
              ...(reader ? { topRounded: true } : {}),
              weight: 0,
              tone: "selected" as const,
            }
          : {}),
      role,
      glyph: iconAt(col, x, top + px(19)),
      words: [
        {
          text: col.name,
          x: reader && !dense ? left + pad : x,
          cy: nameY,
          style: "name",
          ...(reader && !dense ? {} : { align: "middle" }),
        },
        ...linesAt(caption, x, captionY, "note", "middle"),
      ],
    });
  });
  rows.forEach((row, r) => {
    const beat = dense ? r + 1 : 2 * r + 1;
    const y = top + head + r * (rowHeight + rowGap);
    const cy = y + rowHeight / 2;
    parts.push({
      id: `label-${r}`,
      ...(reader ? { detailId: row.name } : {}),
      beat,
      words: [{ text: row.name, x: margin + px(8), cy, style: "name" }],
    });
    row.cells.forEach((value, i) => {
      const col = columns[i]!;
      const role = color(col);
      const x = cx(i);
      const mark = dense && (reader || !/^(はい|いいえ)$/u.test(value)) ? markOf(value) : undefined;
      const show = dense ? beat : beat + i;
      const tile = {
        x: x + (dense ? px(2) : 0),
        y,
        w: colWidth - (dense ? px(4) : 0),
        h: rowHeight,
      };
      if (!mark || role || reader)
        parts.push({
          id: `cell-${r}-${i}`,
          ...(reader ? { detailId: cellId(row.name, col.id), touch: tile } : {}),
          beat: show,
          role,
          ...(!dense || role
            ? {
                box: tile,
                tone: role ? "role" : "sand",
                square: dense,
                weight: dense
                  ? 0
                  : reader
                    ? i && prominent(col)
                      ? READER_LOOK.parts.box.focus
                      : READER_LOOK.parts.box.stroke
                    : i
                      ? prominent(col)
                        ? PICTURE.primary
                        : PICTURE.stroke
                      : PICTURE.hair,
              }
            : {}),
          words: mark
            ? []
            : linesAt(
                rowsOf(value, dense ? "edge" : !side && i ? "large" : "name", captionWidth),
                x + colWidth / 2,
                cy,
                dense ? "edge" : !side && i ? "large" : "name",
                "middle",
              ),
        });
      if (mark) {
        const mid = x + colWidth / 2,
          s = px(G.mark);
        const points: [number, number][] =
          mark === "pass"
            ? [
                [mid - s, cy],
                [mid - s / 3, cy + s / 2],
                [mid + s, cy - s],
              ]
            : [
                [mid - s, cy - s],
                [mid + s, cy + s],
              ];
        parts.push({
          id: `mark-${r}-${i}`,
          ...(reader ? { detailId: cellId(row.name, col.id) } : {}),
          beat: show,
          role: mark === "pass" ? "green" : "rose",
          wire: { points },
        });
        if (mark === "fail")
          parts.push({
            id: `cross-${r}-${i}`,
            ...(reader ? { detailId: cellId(row.name, col.id) } : {}),
            beat: show,
            role: "rose",
            wire: {
              points: [
                [mid + s, cy - s],
                [mid - s, cy + s],
              ],
            },
          });
      }
    });
    if (dense)
      parts.push({
        id: `rule-${r}`,
        beat,
        wire: {
          points: [
            [margin, y + rowHeight],
            [right, y + rowHeight],
          ],
          width: G.ruling,
          quiet: true,
        },
      });
    else if (!side)
      parts.push({
        id: `arrow-${r}`,
        ...(reader ? { detailId: row.name } : {}),
        beat,
        wire: {
          points: [
            [cx(0) + colWidth, cy],
            [cx(1) - (reader ? px(READER_LOOK.parts.wire.tipGap) : 0), cy],
          ],
          arrow: true,
          ...(reader ? { width: READER_LOOK.parts.wire.stroke } : {}),
        },
      });
  });
  if (dense && reader)
    parts.push({
      id: "rule-header",
      beat: 0,
      wire: {
        points: [
          [margin, top + head],
          [right, top + head],
        ],
        width: G.ruling,
        quiet: true,
      },
    });
  if (dense)
    columns.forEach((col, i) => {
      if (reader || prominent(col))
        parts.push({
          id: `outline-${i}`,
          beat: 0,
          end: 1,
          box: shape(col, i),
          tone: "outline",
          ...(reader
            ? {
                detailId: col.id,
                selectionOutline: prominent(col) ? ("initial" as const) : ("on-select" as const),
              }
            : { square: true }),
          weight: reader ? READER_LOOK.parts.box.focus : PICTURE.primary,
          role: color(col),
        });
    });
  return picture(
    diagram,
    right + margin,
    top + head + rows.length * (rowHeight + rowGap) + margin,
    parts,
    dense ? rows.length + 1 : rows.length * 2 + 1,
  );
}
