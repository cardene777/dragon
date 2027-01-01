/**
 * 手書き風の比較表と、2つを並べて比べる図。
 *
 * どちらも行ごとの白い帯に、項目の名前と値を並べる。比較表は選んだ列を上から下まで塗り、
 * 2つを比べる図は値を札にし、直す前と後の図だけ札の間に矢印を引く。
 */
import {
  iconAt,
  linesAt,
  measured,
  type PartLayout,
  picture,
  type PicturePart,
  pictureTop,
  prominent,
  px,
  roleOf,
  rowsOf,
} from "../box/picture";
import { cellId } from "../pop/comparison-fields";
import { READER_LOOK } from "../../look/typography";
import { paintColorOf } from "../../look/color-role";
import type { DiagramModel } from "../../schema";

/** 「はい」「いいえ」にあたる値は、字の代わりに印を描く */
export const markOf = (value: string): "pass" | "fail" | undefined =>
  /^(ある|在る|送れる|はい|yes)$/iu.test(value)
    ? "pass"
    : /^(ない|無い|送れない|いいえ|no)$/iu.test(value)
      ? "fail"
      : undefined;

const gridRows = (diagram: DiagramModel) => [
  ...new Map(
    diagram.steps
      .flatMap((step) => step.events.filter((event) => event.type === "grid-row"))
      .map((row) => [row.name, row]),
  ).values(),
];

export function readerTable(diagram: DiagramModel): PartLayout {
  const R = READER_LOOK.grid;
  const P = READER_LOOK.parts.box;
  const columns = diagram.columns ?? [];
  const rows = gridRows(diagram);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const names = rows.map((row) => rowsOf(row.name, "name", px(R.name)));
  const nameW =
    Math.max(px(R.leastName), ...names.flat().map((line) => measured(line, "name"))) +
    px(R.inset * 2);
  const colW = Math.max(
    px(R.leastColumn),
    (px(READER_LOOK.width) - pad * 2 - nameW - px(R.edge)) / Math.max(1, columns.length),
  );
  const room = colW - px(R.clear * 2);
  const left = pad + nameW;
  const right = left + colW * columns.length + px(R.edge);
  const w = right + pad;
  const middle = (i: number) => left + colW * (i + 0.5);

  const titles = columns.map((column) => rowsOf(column.name, "name", room));
  const subs = columns.map((column) => rowsOf(column.sub, "note", room));
  const iconH = columns.some((column) => column.icon) ? px(P.icon + R.iconGap) : 0;
  const titleH = px(R.line) * Math.max(1, ...titles.map((lines) => lines.length));
  const subH = px(R.noteLine) * Math.max(0, ...subs.map((lines) => lines.length));
  const head = iconH + titleH + subH + px(R.headPad * 2);

  const cells = rows.map((row) =>
    columns.map((_, i) => {
      const value = row.cells[i] ?? "";
      return { value, mark: markOf(value), lines: rowsOf(value, "name", room) };
    }),
  );
  const heights = rows.map((_, r) => {
    const lines = Math.max(names[r]!.length, 1, ...cells[r]!.map((cell) => cell.lines.length));
    return px(R.row + (lines - 1) * R.line);
  });
  const gap = px(R.between);
  const tops: number[] = [];
  let y = top + head;
  for (const h of heights) {
    tops.push(y);
    y += h + gap;
  }
  const bottom = y - gap;

  const parts: PicturePart[] = rows.map((row, r) => ({
    id: "band-" + r,
    detailId: row.name,
    beat: r + 1,
    tone: "paper",
    weight: 0,
    radius: R.radius,
    box: { x: pad, y: tops[r]!, w: w - pad * 2, h: heights[r]! },
    words: linesAt(names[r]!, pad + px(R.inset), tops[r]! + heights[r]! / 2, "name"),
  }));
  columns.forEach((column, i) => {
    const role = roleOf(column);
    const x = middle(i);
    const titleY = top + px(R.headPad) + iconH + titleH / 2;
    const headBox = { x: left + colW * i, y: top, w: colW, h: head };
    parts.push({
      id: column.id,
      beat: 0,
      ...(role
        ? {
            role,
            tone: "selected" as const,
            weight: 0,
            square: true,
            topRounded: true as const,
            radius: R.radius,
            box: headBox,
          }
        : { touch: headBox }),
      glyph: iconAt(column, x, top + px(R.headPad + P.icon / 2)),
      words: [
        ...linesAt(titles[i]!, x, titleY, "name", "middle"),
        ...linesAt(subs[i]!, x, titleY + titleH / 2 + subH / 2, "note", "middle"),
      ],
    });
  });
  rows.forEach((row, r) => {
    const cy = tops[r]! + heights[r]! / 2;
    columns.forEach((column, i) => {
      const { mark, lines } = cells[r]![i]!;
      const role = roleOf(column);
      const x = middle(i);
      const id = cellId(row.name, column.id);
      // 塗る列は、行の帯の間も埋めて1本の列に見せる
      const box = {
        x: left + colW * i,
        y: tops[r]! - (role ? (r === 0 ? 0 : gap / 2) : 0),
        w: colW,
        h:
          heights[r]! +
          (role ? (r === 0 ? 0 : gap / 2) + (r === rows.length - 1 ? 0 : gap / 2) : 0),
      };
      parts.push({
        id: `cell-${r}-${i}`,
        detailId: id,
        touch: box,
        beat: r + 1,
        ...(role ? { role, tone: "role" as const, weight: 0, square: true, box } : {}),
        words: mark ? [] : linesAt(lines, x, cy, "name", "middle"),
      });
      if (!mark) return;
      const s = px(R.mark);
      const strokes: [number, number][][] =
        mark === "pass"
          ? [
              [
                [x - s, cy],
                [x - s / 3, cy + s * 0.7],
                [x + s, cy - s * 0.8],
              ],
            ]
          : [
              [
                [x - s * 0.8, cy - s * 0.8],
                [x + s * 0.8, cy + s * 0.8],
              ],
              [
                [x + s * 0.8, cy - s * 0.8],
                [x - s * 0.8, cy + s * 0.8],
              ],
            ];
      strokes.forEach((points, k) =>
        parts.push({
          id: `mark-${r}-${i}-${k}`,
          detailId: id,
          beat: r + 1,
          role: mark === "pass" ? "green" : "rose",
          wire: { points, width: R.markStroke },
        }),
      );
    });
  });
  columns.forEach((column, i) =>
    parts.push({
      id: "outline-" + i,
      detailId: column.id,
      beat: 0,
      role: roleOf(column),
      tone: "outline",
      weight: P.focus,
      radius: R.radius,
      selectionOutline: prominent(column) ? "initial" : "on-select",
      box: { x: left + colW * i, y: top, w: colW, h: bottom - top },
    }),
  );
  return { ...picture(diagram, w, bottom + pad, parts, rows.length + 1), exclusiveOutline: true };
}

/** 全部の行の値が、行ごとに単位のそろった0以上の数の時だけ、比べる棒の長さ (0から1) を返す */
function shares(rows: readonly { cells: string[] }[]): number[][] | undefined {
  const read = rows.map((row) =>
    row.cells.map((value) => /^(\d[\d,]*(?:\.\d+)?)\s*(\D*)$/u.exec(value.trim())),
  );
  const same = read.every((cells) => cells.every((cell) => cell && cell[2] === cells[0]?.[2]));
  if (!rows.length || !same) return undefined;
  return read.map((cells) => {
    const values = cells.map((cell) => Number(cell![1]!.replaceAll(",", "")));
    const most = Math.max(...values) || 1;
    return values.map((value) => value / most);
  });
}

export function readerPairedRows(diagram: DiagramModel): PartLayout {
  const R = READER_LOOK.grid;
  const V = READER_LOOK.versus;
  const P = READER_LOOK.parts.box;
  const columns = diagram.columns ?? [];
  const rows = gridRows(diagram);
  const arrows = diagram.compare?.shape !== "side";
  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const inset = px(R.inset);
  const names = rows.map((row) => rowsOf(row.name, "name", px(R.name)));
  const nameW = Math.max(px(R.leastName), ...names.flat().map((line) => measured(line, "name")));
  const apart = px(arrows ? V.arrow : V.gap);
  const left = pad + inset + nameW + px(V.gap);
  const colW = (w - pad - px(V.edge) - left - apart * (columns.length - 1)) / columns.length;
  const room = colW - px(R.clear * 2);
  const x = (i: number) => left + (colW + apart) * i;

  // 数だけの短い値は大きく書く。1つでも入らない値が在れば、全部を同じ大きさの字へ下げる
  const large =
    arrows &&
    rows.every((row) =>
      row.cells.every((value) => /^[\d+−-]/u.test(value) && measured(value, "large") <= room),
    );
  const style = large ? ("large" as const) : ("name" as const);
  const cells = rows.map((row) => row.cells.map((value) => rowsOf(value, style, room)));
  const bars = shares(rows);
  const chips = cells.map((lines) =>
    px((bars ? V.barred : V.chip) + (Math.max(1, ...lines.map((one) => one.length)) - 1) * R.line),
  );
  const head = px(V.head + V.headGap);

  const titles = columns.map((column) => column.name + (column.sub ? ` ${column.sub}` : ""));
  const roles = columns.map(
    (column, i) =>
      roleOf(column) ?? (arrows ? undefined : paintColorOf(V.sideColors[i % V.sideColors.length])),
  );
  const leads = columns.map(({ icon }) => (icon ? px(P.icon + R.iconGap) : 0));
  const parts: PicturePart[] = columns.map((column, i) => ({
    id: column.id,
    beat: 0,
    role: roles[i] ?? "slate",
    tone: "selected",
    weight: 0,
    square: true,
    box: { x: x(i), y: top, w: colW, h: px(V.head) },
    glyph: iconAt(
      column,
      x(i) + (colW - leads[i]! - measured(titles[i], "name")) / 2 + px(P.icon / 2),
      top + px(V.head / 2),
    ),
    words: linesAt(
      [titles[i]!],
      x(i) + (colW + leads[i]!) / 2,
      top + px(V.head / 2),
      "name",
      "middle",
    ),
  }));
  let y = top + head;
  rows.forEach((row, r) => {
    const h = Math.max(chips[r]! + px(V.chipGap * 2), px(R.row + (names[r]!.length - 1) * R.line));
    const cy = y + h / 2;
    const beat = 2 * r + 1;
    parts.push({
      id: "band-" + r,
      detailId: row.name,
      beat,
      tone: "paper",
      weight: 0,
      radius: R.radius,
      box: { x: pad, y, w: w - pad * 2, h },
      words: linesAt(names[r]!, pad + inset, cy, "name"),
    });
    columns.forEach((column, i) => {
      const role = roles[i];
      parts.push({
        id: `cell-${r}-${i}`,
        detailId: cellId(row.name, column.id),
        beat: beat + i,
        ...(role
          ? { role, tone: "role" as const }
          : { tone: bars ? ("paper" as const) : ("sand" as const) }),
        weight: P.stroke,
        radius: V.radius,
        box: { x: x(i), y: cy - chips[r]! / 2, w: colW, h: chips[r]! },
        words: linesAt(
          cells[r]![i] ?? [],
          x(i) + colW / 2,
          cy - px(bars ? V.bar.rise : 0),
          style,
          "middle",
        ),
      });
      if (bars)
        parts.push({
          id: `bar-${r}-${i}`,
          detailId: cellId(row.name, column.id),
          beat: beat + i,
          ...(role ? { role, tone: "selected" as const } : { tone: "sand" as const }),
          rim: "ink",
          weight: V.bar.edge,
          radius: V.bar.radius,
          box: {
            x: x(i) + px(R.inset),
            y: cy + chips[r]! / 2 - px(V.bar.foot + V.bar.height),
            w: Math.max(px(V.bar.least), (colW - px(R.inset * 2)) * (bars[r]![i] ?? 0)),
            h: px(V.bar.height),
          },
        });
      if (arrows && i > 0)
        parts.push({
          id: `arrow-${r}-${i}`,
          detailId: row.name,
          beat,
          wire: {
            points: [
              [x(i) - apart + px(V.arrowGap), cy],
              [x(i) - px(V.arrowGap), cy],
            ],
            arrow: true,
            ink: true,
            width: READER_LOOK.parts.wire.stroke,
          },
        });
    });
    y += h + px(R.between);
  });
  return picture(diagram, w, y - px(R.between) + pad, parts, rows.length * 2 + 1);
}
