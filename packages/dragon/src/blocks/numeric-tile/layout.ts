import {
  iconAt,
  measured,
  rowsOf,
  linesAt,
  picture,
  pictureTop,
  px,
  roleOf,
  prominent,
  writing,
  type PaperWord,
  type PicturePart,
} from "../box/picture";
import { PICTURE } from "../../look/picture";
import { READER_LOOK, typography } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import { readAmount } from "./amount";

type Mode = "formula" | "dashboard";
export function tileLayout(diagram: DiagramModel, mode: Mode) {
  const formula = mode === "formula";
  const reader = typography() === READER_LOOK.type;
  const T = PICTURE[formula ? "sum" : "stat"],
    F = PICTURE.sum;
  const tiles = [
    ...new Map(
      diagram.steps
        .flatMap((s) => s.events.filter((e) => e.type === "numeric-tile"))
        .map((t) => [t.id, t]),
    ).values(),
  ];
  const width = reader ? READER_LOOK.width : PICTURE.width;
  const margin = px(reader ? READER_LOOK.padding : PICTURE.margin),
    inside = px(width) - 2 * margin;
  const gap = px(reader && formula ? READER_LOOK.totals.operatorGap : T.gap),
    pad = px(T.pad);
  const readCols = Math.max(
    1,
    Math.ceil(
      tiles.length /
        Math.max(
          1,
          Math.ceil(
            tiles.length / (formula ? READER_LOOK.totals.columns : READER_LOOK.totals.maxColumns),
          ),
        ),
    ),
  );
  const tile =
    (inside - (readCols - 1 + Number(formula && tiles.length > readCols)) * gap) / readCols;
  const widths = tiles.map((t) =>
    reader
      ? Math.min(inside, Math.max(tile, measured(t.name, "name") + 2 * pad))
      : formula
        ? Math.max(
            px(F.width),
            Math.min(
              px(F.limit),
              Math.max(
                measured(t.name, "name"),
                measured(t.value, "amount"),
                measured(t.sub, "note"),
              ) +
                2 * pad,
            ),
          )
        : (inside - (Math.min(tiles.length, PICTURE.stat.cols) - 1) * gap) /
          Math.min(tiles.length, PICTURE.stat.cols),
  );
  const dashboardSize = tiles.length
    ? Math.min(
        px(PICTURE.metric),
        ...tiles.map(
          (t, i) =>
            (writing("metric").size * (widths[i]! - 2 * pad)) /
            Math.max(1, measured(t.value, "metric")),
        ),
      )
    : px(PICTURE.metric);
  const rows: number[][] = [[]];
  let x = 0;
  for (const [i, w] of widths.entries()) {
    const lead = formula ? (i > 0 ? gap : 0) : rows.at(-1)!.length ? gap : 0;
    const fullDashboardRow = reader && !formula && rows.at(-1)!.length === readCols;
    if (rows.at(-1)!.length && (fullDashboardRow || x + w + lead > inside + px(0.05))) {
      rows.push([]);
      x = 0;
    }
    const row = rows.at(-1)!;
    x += w + (formula ? lead : row.length ? gap : 0);
    row.push(i);
  }
  const parts: PicturePart[] = [];
  let y = pictureTop();
  let beat = 0;
  const rowGap = px(reader && formula ? READER_LOOK.totals.rowGap : T.rowGap);
  for (const row of rows) {
    if (reader && !formula && tiles.length > readCols) {
      const cell = (inside - gap * (row.length - 1)) / row.length;
      row.forEach((index) => (widths[index] = cell));
    }
    const nameRows = row.map((i) => rowsOf(tiles[i]!.name, "name", widths[i]! - 2 * pad));
    const noteRows = row.map((i) => rowsOf(tiles[i]!.sub, "note", widths[i]! - 2 * pad));
    const names = Math.max(1, ...nameRows.map((n) => n.length)) * writing("name").size * 1.2;
    const notes = Math.max(0, ...noteRows.map((n) => n.length)) * writing("note").size * 1.2;
    const icons = row.some((i) => tiles[i]!.icon)
      ? px(reader ? READER_LOOK.parts.box.icon : 52)
      : 0;
    const h = px(T.height) + names + notes + icons - (formula ? px(24) : 0);
    const style = formula ? ("amount" as const) : ("metric" as const);
    const tilePadding = px(READER_LOOK.totals.pad);
    const verticalGap = px(READER_LOOK.totals.gap);
    const amountHeight = px(READER_LOOK.type.large * 1.2);
    const stack =
      icons +
      names +
      amountHeight +
      notes +
      verticalGap * (1 + Number(icons > 0) + Number(notes > 0));
    const height = reader ? Math.max(px(READER_LOOK.totals.tile), stack + 2 * tilePadding) : h;
    x =
      margin +
      (formula ? (inside - row.reduce((sum, i) => sum + widths[i]! + (i ? gap : 0), 0)) / 2 : 0);
    for (const [j, i] of row.entries()) {
      const t = tiles[i]!,
        w = widths[i]!;
      const look = roleOf(t);
      if (formula && i > 0) {
        const op = t.op ?? "+",
          cx = x + gap / 2,
          cy = y + height / 2,
          d = px(F.operatorSpan);
        const stroke = (suffix: string, points: [number, number][]) =>
          parts.push({
            id: `op-${i}-${suffix}`,
            beat,
            wire: { points, ink: true, width: F.operator },
          });
        if (op === "×") {
          stroke("rising", [
            [cx - d, cy + d],
            [cx + d, cy - d],
          ]);
          stroke("falling", [
            [cx - d, cy - d],
            [cx + d, cy + d],
          ]);
        } else if (op === "+" || op === "−" || op === "-" || op === "=" || op === "÷") {
          stroke("bar", [
            [cx - d, cy - (op === "=" ? d / 2 : 0)],
            [cx + d, cy - (op === "=" ? d / 2 : 0)],
          ]);
          if (op === "+")
            stroke("stem", [
              [cx, cy - d],
              [cx, cy + d],
            ]);
          if (op === "=")
            stroke("base", [
              [cx - d, cy + d / 2],
              [cx + d, cy + d / 2],
            ]);
          if (op === "÷") {
            for (const sign of [-1, 1]) {
              parts.push({
                id: `op-${i}-dot-${sign}`,
                beat,
                dot: { x: cx, y: cy + sign * (d * F.operatorDotOffset), r: px(F.operatorDot) },
                role: "slate",
              });
            }
          }
        } else
          parts.push({
            id: `op-${i}`,
            beat,
            words: [{ text: op, x: cx, cy, style: "amount", align: "middle" }],
          });
        beat++;
        x += gap;
      } else if (!formula && j) x += gap;
      const tx = formula ? x + w / 2 : x + pad,
        align = formula ? ("middle" as const) : undefined;
      const top = y + (height - stack) / 2;
      const nameTop = top + icons + (icons ? verticalGap : 0);
      const said = readAmount(t.value);
      const valueSize = formula
        ? Math.max(
            px(PICTURE.valueFloor),
            Math.min(
              px(reader ? READER_LOOK.type.large : PICTURE.amount),
              (writing("amount").size * (w - 2 * pad)) / Math.max(1, measured(t.value, "amount")),
            ),
          )
        : reader
          ? Math.min(px(READER_LOOK.type.large), dashboardSize)
          : dashboardSize;
      const vy =
        y +
        (reader
          ? nameTop - y + names + verticalGap + amountHeight / 2
          : pad + icons + names + valueSize * 0.63 + px(formula ? 11 : 10));
      const words: PaperWord[] = [
        ...linesAt(
          nameRows[j]!,
          tx,
          reader ? nameTop + names / 2 : y + pad + icons + names / 2,
          "name",
          align,
        ),
        ...linesAt(
          noteRows[j]!.map((line) =>
            reader && /増えた/u.test(line)
              ? "↑ " + line
              : reader && /減った/u.test(line)
                ? "↓ " + line
                : line,
          ),
          tx,
          reader ? vy + amountHeight / 2 + verticalGap + notes / 2 : y + height - pad - notes / 2,
          "note",
          align,
        ),
        {
          text: t.value,
          x: tx,
          cy: vy,
          style,
          size: valueSize,
          align,
          ...(said && !said.symbol && Number.isFinite(said.value)
            ? { count: { to: said.value, unit: said.unit, group: said.group } }
            : {}),
        },
      ];
      parts.push({
        id: `tile-${t.id}`,
        ...(reader ? { detailId: t.id } : {}),
        beat,
        box: { x, y, w, h: height },
        role: look,
        tone: look ? "role" : formula ? "group" : "sand",
        weight: prominent(t) ? PICTURE.primary : PICTURE.stroke,
        glyph: iconAt(
          t,
          reader ? tx + (formula ? 0 : icons / 2) : x + (formula ? w / 2 : pad + px(22)),
          reader ? top + icons / 2 : y + pad + px(22),
        ),
        words,
      });
      beat++;
      x += w;
    }
    y += height + rowGap;
  }
  return picture(diagram, px(width), Math.max(y, pictureTop()) + margin - rowGap, parts, beat);
}
