/**
 * 手書き風の縦の棒グラフ。
 *
 * 項目が1段だけの図は、項目ごとの帯に棒と値と名前を下から置く。
 * 段が2つ以上の図は、段ごとの帯に項目の棒を横に並べ、右上に色の見分け方を出す。
 * 値が棒の幅に入らない図は、帯を1枚の紙にまとめ、棒の上の値の代わりに左へ目盛りを出す。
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
  type TextKind,
} from "../../blocks/box/picture";
import { chartUnit } from "../../blocks/chart-set/unit";
import type { Rect } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import {
  chartTable,
  legendSwatch,
  scaleTicks,
  secondRound,
  seriesColors,
  patternOf,
  valueFace,
  valueWeave,
} from "./reader-values";

/** 0の線に立つ棒。線に付かない側の角だけを丸める */
export function standing({ x, y, w, h }: Rect, corner: number, below: boolean): string {
  const r = Math.min(corner, w / 4, h);
  const [foot, head, turn] = below ? [y, y + h, -r] : [y + h, y, r];
  return `M${x} ${foot}V${head + turn}Q${x} ${head} ${x + r} ${head}H${x + w - r}Q${x + w} ${head} ${x + w} ${head + turn}V${foot}Z`;
}

export function readerColumns(diagram: DiagramModel, lang: NotationLang): PartLayout {
  const R = READER_LOOK.columns;
  const { unitLabel = "" } = diagram.chart!;
  const { items, titles, rows: table, text } = chartTable(diagram, lang);
  const single = table.length === 1;
  const colors = seriesColors(items, single);
  const second = single ? items.map(() => false) : secondRound(colors);
  const groups = single
    ? items.map((item, i) => ({ id: item.id, name: item.name, bars: [i], step: 0 }))
    : titles.map((name, step) => ({
        id: `step-${step}`,
        name,
        bars: items.map((_, i) => i),
        step,
      }));
  const each = groups[0]!.bars.length;
  const values = table.flat();
  const unit = chartUnit(unitLabel);
  const shown = (value: number) => text(value) + unit;

  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const between = px(R.between);
  const spread = (left: number, right: number, apart: number) => {
    const pitch = (right - left + apart) / groups.length;
    const room = (pitch - apart) * R.share;
    const gap = each > 1 ? Math.min(px(R.gap), room / each / 4) : 0;
    const wide = Math.min(px(single ? R.widest : R.thin), (room - gap * (each - 1)) / each);
    return { left, right, apart, pitch, gap, wide };
  };

  const strips = spread(pad, w - pad, between);
  const labelRoom = each > 1 ? strips.wide + strips.gap : strips.pitch - between - px(R.clear);
  const fits = (style: TextKind) =>
    Math.max(...values.map((value) => measured(shown(value), style))) <= labelRoom;
  const style: TextKind | undefined =
    single && fits("name") ? "name" : fits("note") ? "note" : undefined;

  const ticks = scaleTicks(values, R.ticks);
  const tickText = (value: number) => value.toLocaleString("en-US") + (value ? unit : "");
  const tickW = Math.max(...ticks.map((value) => measured(tickText(value), "note")));
  const { left, right, apart, pitch, gap, wide } = style
    ? strips
    : spread(pad + px(R.inset + R.tickGap) + tickW, w - pad - px(R.inset), 0);

  const low = style ? Math.min(0, ...values) : ticks[0]!;
  const high = style ? Math.max(0, ...values) : ticks.at(-1)!;
  // 折り返しても入らない名前が在る時は、入る数まで飛ばして1行で書く
  const wrapped = groups.map((group) => rowsOf(group.name, "name", pitch - apart - px(R.clear)));
  const skipped = wrapped.some(
    (lines) =>
      lines.length > R.nameLines ||
      lines.some((line) => measured(line, "name") > pitch - px(R.clear / 2)),
  );
  const every = skipped
    ? Math.ceil(
        (Math.max(...groups.map((group) => measured(group.name, "note"))) + px(R.clear)) / pitch,
      )
    : 1;
  const names = skipped ? groups.map((group) => [group.name]) : wrapped;
  const nameLines = Math.max(1, ...names.map((lines) => lines.length));

  const y0 = top + px(style ? R.head : R.inset);
  const y1 = y0 + px(R.height);
  const y = (value: number) => y1 - ((value - low) / (high - low || 1)) * (y1 - y0);
  const under = low < 0 && style ? px(R.valueRise * 2) : 0;
  const bottom = y1 + under + px(R.foot + nameLines * R.line);
  const middle = (i: number) => left + pitch * i + (pitch - apart) / 2;

  const parts: PicturePart[] = [];
  const marks: PicturePart[] = [];
  const sheet = { beat: 0, tone: "paper", weight: 0, radius: R.radius } as const;
  if (!style)
    parts.push({ id: "panel", ...sheet, box: { x: pad, y: top, w: w - pad * 2, h: bottom - top } });
  let beat = 0;
  for (const [i, group] of groups.entries()) {
    parts.push({
      id: "column-" + group.id,
      ...(single ? { detailId: group.id } : {}),
      beat: 0,
      ...(style
        ? { ...sheet, box: { x: left + pitch * i, y: top, w: pitch - apart, h: bottom - top } }
        : {}),
      ...(i % every
        ? {}
        : {
            words: linesAt(
              names[i]!,
              middle(i),
              y1 + under + px((R.foot + nameLines * R.line) / 2),
              skipped ? "note" : "name",
              "middle",
            ),
          }),
    });
    const first = middle(i) - (wide * each + gap * (each - 1)) / 2;
    for (const [k, item] of group.bars.entries()) {
      const value = table[group.step]![item]!;
      const tall = value === 0 ? 0 : Math.max(px(R.least), Math.abs(y(value) - y(0)));
      const upper = value < 0 ? y(0) : y(0) - tall;
      const { id } = items[item]!;
      const color = colors[item];
      const cx = first + k * (wide + gap) + wide / 2;
      const box = { x: cx - wide / 2, y: upper, w: wide, h: tall };
      marks.push({
        id: single ? id : `${id}-${group.step}`,
        detailId: id,
        beat: beat++,
        ...valueFace(color),
        ...valueWeave(diagram.chart!, items[item]!, second[item]),
        weight: R.edge,
        ...(tall ? { box, area: standing(box, px(R.barRadius), value < 0) } : {}),
        ...(style
          ? {
              words: linesAt(
                [shown(value)],
                cx,
                value < 0 ? upper + tall + px(R.valueRise) : upper - px(R.valueRise),
                style,
                "middle",
              ),
            }
          : {}),
      });
    }
  }
  if (!style)
    for (const [i, value] of ticks.entries()) {
      if (value !== 0)
        parts.push({
          id: "tick-" + i,
          beat: 0,
          wire: {
            points: [
              [left, y(value)],
              [right, y(value)],
            ],
            quiet: true,
            width: R.rule,
          },
        });
      parts.push({
        id: "tick-text-" + i,
        beat: 0,
        words: linesAt([tickText(value)], left - px(R.tickGap), y(value), "note", "end"),
      });
    }
  marks.push({
    id: "zero",
    beat: 0,
    wire: {
      points: [
        [left, y(0)],
        [right, y(0)],
      ],
      ink: true,
      width: R.zero,
    },
  });
  return {
    ...picture(diagram, w, bottom + pad, [...parts, ...marks], beat + 1),
    ...(single || items.length === 1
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
