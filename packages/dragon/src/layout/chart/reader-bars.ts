/**
 * 手書き風の棒グラフ。
 *
 * 項目が1段だけの図は、項目ごとの帯に名前と棒と値を置く。
 * 段が2つ以上の図は、段ごとの帯に項目の棒を重ねて並べ、右上に色の見分け方を出す。棒の長さは全部の段で同じ物差しにする。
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
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import {
  chartTable,
  legendSwatch,
  patternOf,
  secondRound,
  seriesColors,
  valueFace,
  valueWeave,
} from "./reader-values";

export function readerBars(
  diagram: DiagramModel,
  lang: NotationLang,
  compactPaper?: number,
): PartLayout {
  const R = READER_LOOK.bars;
  const { unitLabel = "" } = diagram.chart!;
  const { items, titles, rows: table, text } = chartTable(diagram, lang);
  const single = table.length === 1;
  const colors = seriesColors(items, single);
  const second = single ? items.map(() => false) : secondRound(colors);

  const w = px(compactPaper ?? READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const inset = px(R.inset);
  const rows = single
    ? items.map((item, i) => ({ id: item.id, name: item.name, bars: [i], step: 0 }))
    : titles.map((name, step) => ({
        id: `step-${step}`,
        name,
        bars: items.map((_, i) => i),
        step,
      }));
  const names = rows.map((row) => rowsOf(row.name, "name", px(R.name)));
  const nameW = Math.max(px(R.leastName), ...names.flat().map((line) => measured(line, "name")));
  const shown = (value: number) => text(value) + chartUnit(unitLabel);
  const valueW = Math.max(...table.flat().map((value) => measured(shown(value), "name")));

  // 0より小さい値が在る時は、0の線を右へずらし、左へ伸ばす
  const low = Math.min(0, ...table.flat());
  const high = Math.max(0, ...table.flat());
  const x0 = pad + inset + nameW + px(R.gap);
  const x1 = w - pad - inset - valueW - px(R.valueGap);
  const from = low < 0 ? x0 + valueW + px(R.valueGap) : x0;
  const scale = (x1 - from) / (high - low || 1);
  const zero = from - low * scale;

  const bar = px(single ? R.bar : R.thin);
  const step = bar + px(R.thinGap);
  const heightOf = (count: number, lines: number) =>
    Math.max(
      count * step - px(R.thinGap) + px(R.room * 2),
      px(R.row + (Math.max(1, lines) - 1) * R.line),
    );
  let y = pictureTop();
  const top = y;
  const parts: PicturePart[] = [];
  const marks: PicturePart[] = [];
  let beat = 0;
  for (const [i, row] of rows.entries()) {
    const lines = names[i]!;
    const h = heightOf(row.bars.length, lines.length);
    parts.push({
      id: "row-" + row.id,
      ...(single ? { detailId: row.id } : {}),
      beat: 0,
      tone: "paper",
      weight: 0,
      radius: R.radius,
      box: { x: pad, y, w: w - pad * 2, h },
      words: linesAt(lines, pad + inset, y + h / 2, "name"),
    });
    const first = y + h / 2 - (row.bars.length * step - px(R.thinGap)) / 2;
    for (const [k, item] of row.bars.entries()) {
      const value = table[row.step]![item]!;
      const long = value === 0 ? 0 : Math.max(px(R.least), Math.abs(value) * scale);
      const x = value < 0 ? zero - long : zero;
      const cy = first + k * step + bar / 2;
      const { id } = items[item]!;
      const color = colors[item];
      marks.push({
        id: single ? id : `${id}-${row.step}`,
        detailId: id,
        beat: beat++,
        ...valueFace(color),
        ...valueWeave(diagram.chart!, items[item]!, second[item]),
        weight: R.edge,
        radius: single ? R.barRadius : R.thinRadius,
        ...(long ? { box: { x, y: cy - bar / 2, w: long, h: bar } } : {}),
        words: [
          {
            text: shown(value),
            x: value < 0 ? x - px(R.valueGap) : x + long + px(R.valueGap),
            cy,
            style: single ? "name" : "note",
            ...(value < 0 ? { align: "end" as const } : {}),
          },
        ],
      });
    }
    y += h + px(R.between);
  }
  const bottom = y - px(R.between);
  parts.push({
    id: "zero",
    beat: 0,
    wire: {
      points: [
        [zero, top],
        [zero, bottom],
      ],
      quiet: true,
      width: R.rule,
    },
  });
  return {
    ...picture(diagram, w, bottom + pad, [...parts, ...marks], beat + 1),
    ...(single
      ? {}
      : {
          wireLegend: items.map((item, i) => ({
            label: item.name,
            swatch: legendSwatch(colors[i]),
            hatched: true as const,
            pattern: patternOf(diagram.chart!, item, second[i]),
          })),
        }),
  };
}
