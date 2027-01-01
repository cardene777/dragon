/**
 * 手書き風のファネル図の、左にそろえた形。
 *
 * 段ごとの帯に、名前、数、前の段から残った割合、棒を横に並べる。去った分は、前の段の棒の端までの点線の枠で見せる。
 * 最後の帯に、始めから終わりまで残った割合を書く。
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
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { FunnelValues } from "./funnel-values";
import { valueFace, valueWeave } from "./reader-values";

export function funnelLeft(diagram: DiagramModel, given: FunnelValues): PartLayout {
  const R = READER_LOOK.funnel;
  const { items, values, colors, say, shown, percent } = given;
  const most = Math.max(1, ...values);

  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const inset = px(R.inset);
  const names = items.map((item) => rowsOf(item.name, "name", px(R.name)));
  const nameW = Math.max(
    measured(say.all, "name"),
    ...names.flat().map((line) => measured(line, "name")),
  );
  const valueW = Math.max(...values.map((value) => measured(shown(value), "name")));
  const kept = [
    ...values.slice(1).map((value, i) => percent(value, values[i]!)),
    percent(values.at(-1)!, values[0]!),
  ];
  const keptW = Math.max(
    measured(say.kept, "note"),
    ...kept.map((text) => measured(text, "name")),
  );
  const valueX = pad + inset + nameW + px(R.gap) + valueW;
  const keptX = valueX + px(R.gap) + keptW;
  const x0 = keptX + px(R.gap);
  const x1 = w - pad - inset;
  const roomy = (x1 - x0) / most;
  const lostText = (i: number) => say.left(shown(values[i - 1]! - values[i]!));
  const fitsInside = (i: number, by: number) =>
    measured(lostText(i), "note") + px(R.clear * 2) <= (values[i - 1]! - values[i]!) * by;
  // 点線の枠に入らない字は枠の右に書くので、その字が紙に収まる所まで棒を縮める
  const scale = Math.min(
    roomy,
    ...values.flatMap((value, i) =>
      i > 0 && values[i - 1]! > value && !fitsInside(i, roomy)
        ? [(x1 - x0 - px(R.clear + R.least) - measured(lostText(i), "note")) / values[i - 1]!]
        : [],
    ),
  );

  const parts: PicturePart[] = [
    {
      id: "head",
      beat: 0,
      words: linesAt([say.kept], keptX, pictureTop() + px(R.head / 2), "note", "end"),
    },
  ];
  let y = pictureTop() + px(R.head);
  items.forEach((item, i) => {
    const lines = names[i]!;
    const h = px(R.row + (lines.length - 1) * R.line);
    const cy = y + h / 2;
    const value = values[i]!;
    const before = values[i - 1];
    parts.push({
      id: "row-" + item.id,
      detailId: item.id,
      beat: i,
      tone: "paper",
      weight: 0,
      radius: R.radius,
      box: { x: pad, y, w: w - pad * 2, h },
      words: [
        ...linesAt(lines, pad + inset, cy, "name"),
        ...linesAt([shown(value)], valueX, cy, "name", "end"),
        ...(before === undefined
          ? []
          : linesAt([percent(value, before)], keptX, cy, "name", "end")),
      ],
    });
    const long = Math.max(px(R.least), value * scale);
    if (before !== undefined && before > value) {
      const text = lostText(i);
      const from = x0 + long;
      const lost = Math.max(px(R.least), before * scale - long);
      const inside = measured(text, "note") + px(R.clear * 2) <= lost;
      parts.push({
        id: "lost-" + item.id,
        detailId: item.id,
        beat: i,
        role: "rose",
        tone: "role",
        rim: "ink",
        rimDashed: true,
        weight: R.edge,
        radius: R.barRadius,
        box: { x: from, y: cy - px(R.bar) / 2, w: lost, h: px(R.bar) },
        words: linesAt(
          [text],
          inside ? from + lost / 2 : from + lost + px(R.clear),
          cy,
          "note",
          inside ? "middle" : undefined,
        ),
      });
    }
    const color = colors[i];
    parts.push({
      id: item.id,
      beat: i,
      ...valueFace(color),
      ...valueWeave(diagram.chart!, item),
      weight: R.edge,
      radius: R.barRadius,
      box: { x: x0, y: cy - px(R.bar) / 2, w: long, h: px(R.bar) },
    });
    y += h + px(R.between);
  });
  const cy = y + px(R.row) / 2;
  const [first, last] = [values[0]!, values.at(-1)!];
  parts.push({
    id: "whole",
    beat: items.length,
    tone: "outline",
    weight: 0,
    box: { x: pad, y, w: w - pad * 2, h: px(R.row) },
    words: [
      ...linesAt([say.all], pad + inset, cy, "name"),
      ...linesAt([percent(last, first)], keptX, cy, "name", "end"),
      ...linesAt([say.of(shown(first), shown(last))], x0, cy, "note"),
    ],
  });
  return picture(diagram, w, y + px(R.row) + pad / 2, parts, items.length + 1);
}
