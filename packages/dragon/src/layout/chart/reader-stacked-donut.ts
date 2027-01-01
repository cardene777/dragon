/**
 * 手書き風の、段ごとに輪を重ねた円グラフ。
 *
 * 内側を最初の段、外側を最後の段にして、輪の始まりに段の名前の札を置く。右の表に段ごとの割合と、最初の段からの差を並べる。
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
import type { Point } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { chartTable, distinctColors, secondRound, valueFace, valueWeave } from "./reader-values";
import { percent, ringCenter, ringName, slice } from "./ring-shape";

export function readerStackedDonut(
  diagram: DiagramModel,
  lang: NotationLang,
  finalRingOnly = false,
): PartLayout {
  const R = READER_LOOK.rounds;
  const D = READER_LOOK.donut;
  const { items, titles, rows } = chartTable(diagram, lang);
  const colors = distinctColors(items);
  const second = secondRound(colors);
  const last = rows.length - 1;
  const totals = rows.map((row) => row.reduce((sum, value) => sum + value, 0));
  const order = items.map((_, i) => i).sort((a, b) => rows[last]![b]! - rows[last]![a]!);

  const w = px(READER_LOOK.width);
  const top = pictureTop();
  const [outer, hole, ringGap] = [px(R.outer), px(R.hole), px(R.ringGap)];
  const thick = finalRingOnly ? outer - hole : (outer - hole - ringGap * last) / rows.length;
  const names = items.map((item) => rowsOf(item.name, "name", px(D.name)));
  const nameW = Math.max(px(R.leastName), ...names.flat().map((line) => measured(line, "name")));
  const changeHeading = lang === "ja" ? "差" : "Change";
  const headings = (steps: readonly number[]) => [
    ...steps.map((step) => titles[step]!),
    changeHeading,
  ];
  const widthOf = (heads: readonly string[]) =>
    Math.max(measured("100%", "name"), ...heads.map((title) => measured(title, "note"))) +
    px(R.column);
  const evenSteps = (count: number) =>
    Array.from({ length: count }, (_, i) => Math.round((i * last) / (count - 1)));
  const available =
    w -
    outer * 2 -
    px(D.apart + READER_LOOK.padding * 2 + D.inset * 2 + D.swatch + D.gap) -
    nameW;
  let shown = rows.map((_, index) => index);
  if (finalRingOnly) {
    for (let count = shown.length; count >= 2; count--) {
      shown = evenSteps(count);
      const heads = headings(shown);
      if (widthOf(heads) * heads.length <= available) break;
    }
  }
  const heads = headings(shown);
  const columnW = finalRingOnly
    ? Math.min(widthOf(heads), available / heads.length)
    : widthOf(heads);
  const headLines = heads.map((title) => finalRingOnly
    ? rowsOf(title, "note", columnW - px(R.column))
    : [title]);
  const inset = px(D.inset);
  const lead = inset + px(D.swatch + D.gap);
  const listW = lead + nameW + columnW * heads.length + inset;
  const headH = px(R.listHead + (Math.max(...headLines.map((lines) => lines.length)) - 1) * D.line);
  const heights = names.map((lines) => px(D.row + (Math.max(1, lines.length) - 1) * D.line));
  const listH = headH + heights.reduce((sum, h) => sum + h, 0) + px(D.between) * (items.length - 1);
  const h = Math.max(outer * 2, listH);
  const left = (w - (outer * 2 + px(D.apart) + listW)) / 2;
  const at: Point = [left + outer, top + h / 2];
  const listX = left + outer * 2 + px(D.apart);

  const parts: PicturePart[] = [];
  const labels: PicturePart[] = [];
  rows.forEach((row, step) => {
    if (finalRingOnly && step !== last) return;
    const inner = finalRingOnly ? hole : hole + step * (thick + ringGap);
    let turn = 0;
    for (const [beat, i] of order.entries()) {
      const next = turn + row[i]! / (totals[step] || 1);
      const { id, name } = items[i]!;
      if (row[i]! > 0)
        parts.push({
          id: step === last ? id : `${id}-${step}`,
          detailId: id,
          beat,
          ...(step === last
            ? { share: { name: ringName(name, hole), text: percent(row[i]!, totals[step]!) } }
            : {}),
          ...valueFace(colors[i]),
          ...valueWeave(diagram.chart!, items[i]!, second[i]),
          weight: R.edge,
          box: { x: at[0] - outer, y: at[1] - outer, w: outer * 2, h: outer * 2 },
          area: slice(at, inner, inner + thick, turn, next),
        });
      turn = next;
    }
    const wide = measured(titles[step], "note") + px(R.chipPad * 2);
    const cy = at[1] - inner - thick / 2;
    labels.push({
      id: "ring-" + step,
      beat: 0,
      tone: "paper",
      weight: R.edge,
      radius: R.chip / 2,
      box: { x: at[0] - wide / 2, y: cy - px(R.chip) / 2, w: wide, h: px(R.chip) },
      words: linesAt([titles[step]!], at[0], cy, "note", "middle"),
    });
  });

  let y = top + (h - listH) / 2;
  const columnAt = (k: number) => listX + listW - inset - columnW * (heads.length - 1 - k);
  parts.push({
    id: "heads",
    beat: 0,
    words: headLines.flatMap((lines, k) => linesAt(lines, columnAt(k), y + headH / 2, "note", "end")),
  });
  y += headH;
  for (const [beat, i] of order.entries()) {
    const own = { detailId: items[i]!.id, beat };
    const rowH = heights[i]!;
    const mid = y + rowH / 2;
    const shares = rows.map((row, step) => Math.round((100 * row[i]!) / (totals[step] || 1)));
    const change = shares[last]! - shares[0]!;
    const cells = [...shown.map((step) => `${shares[step]}%`), `${change > 0 ? "+" : ""}${change}`];
    parts.push({
      id: "row-" + items[i]!.id,
      ...own,
      tone: "paper",
      weight: 0,
      radius: D.radius,
      box: { x: listX, y, w: listW, h: rowH },
      words: [
        ...linesAt(names[i]!, listX + lead, mid, "name"),
        ...cells.flatMap((text, k) => linesAt([text], columnAt(k), mid, "name", "end")),
      ],
    });
    parts.push({
      id: "swatch-" + items[i]!.id,
      ...own,
      ...valueFace(colors[i]),
      ...valueWeave(diagram.chart!, items[i]!, second[i]),
      weight: R.edge,
      radius: D.swatchRadius,
      box: {
        x: listX + inset,
        y: mid - px(D.swatchHeight) / 2,
        w: px(D.swatch),
        h: px(D.swatchHeight),
      },
    });
    y += rowH + px(D.between);
  }
  const first = order[0]!;
  const share = percent(rows[last]![first]!, totals[last]!);
  parts.push(...labels, ringCenter(at, hole, share, items[first]!.name));
  return picture(diagram, w, top + h + px(READER_LOOK.padding), parts, items.length + 1);
}
