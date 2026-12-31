/**
 * 手書き風の円グラフ。
 *
 * 左に輪、右に項目ごとの帯を大きい順に並べる。輪の真ん中には一番大きい項目を書き、押した時はその項目へ替わる。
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
import type { NotationLang } from "../../words";
import { readerNestedDonut } from "./reader-nested-donut";
import { readerStackedDonut } from "./reader-stacked-donut";
import { chartUnit } from "../../blocks/chart-set/unit";
import { chartTable, distinctColors, secondRound, valueFace, valueWeave } from "./reader-values";

/** 段ごとに輪を重ねる図の、段の数の上限。それより多い段は最後の段だけを描く */
const RINGS_MOST = 3;

export function readerDonut(diagram: DiagramModel, lang: NotationLang): PartLayout {
  if (diagram.chart!.items.some((item) => item.in !== undefined))
    return readerNestedDonut(diagram, lang);
  const { items, rows, text } = chartTable(diagram, lang);
  const steps = rows.length;
  if (steps > 1) return readerStackedDonut(diagram, lang, steps > RINGS_MOST);
  const R = READER_LOOK.donut;
  const values = rows.at(-1)!;
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  const colors = distinctColors(items);
  const second = secondRound(colors);
  const ranked = items
    .map((item, i) => ({ item, value: values[i]!, color: colors[i]!, again: second[i]! }))
    .sort((a, b) => b.value - a.value)
    .map((one) => ({ ...one, share: `${Math.round((100 * one.value) / total)}%` }));
  const unit = chartUnit(diagram.chart?.unitLabel ?? "");
  const amounts = unit
    ? ranked.map(({ value }) => `${text(value)}${unit}`)
    : [];
  const amountW = amounts.length
    ? Math.max(...amounts.map((amount) => measured(amount, "name"))) + px(R.gap)
    : 0;

  const names = ranked.map(({ item }) => rowsOf(item.name, "name", px(R.name)));
  const nameW = Math.max(px(R.leastName), ...names.flat().map((line) => measured(line, "name")));
  const shareW = Math.max(...ranked.map(({ share }) => measured(share, "name")));
  const listW = px(R.inset * 2 + R.swatch + R.gap * 2) + nameW + shareW + amountW;
  const heights = names.map((lines) => px(R.row + (Math.max(1, lines.length) - 1) * R.line));
  const listH = heights.reduce((sum, h) => sum + h, 0) + px(R.between) * (heights.length - 1);
  const outer = px(R.outer);
  const inner = px(R.inner);
  const w = px(READER_LOOK.width);
  const top = pictureTop();
  const h = Math.max(outer * 2, listH);
  const left = (w - (outer * 2 + px(R.apart) + listW)) / 2;
  const cx = left + outer;
  const cy = top + h / 2;

  const at = (radius: number, turn: number) => {
    const angle = (turn - 0.25) * 2 * Math.PI;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]
      .map((n) => n.toFixed(2))
      .join(" ");
  };
  // 輪の真ん中に入らない名前は書かず、割合だけを出す
  const middle = (name: string) =>
    measured(name, "note") <= (inner - px(R.inset)) * 2 ? name : "";
  const parts: PicturePart[] = [];
  let turn = 0;
  let y = top + (h - listH) / 2;
  const listX = left + outer * 2 + px(R.apart);
  ranked.forEach(({ item, value, color, share, again }, i) => {
    const next = turn + value / total;
    const reported = { name: middle(item.name), text: share };
    if (value > 0) {
      // 1つで全部を占める時は、弧の始まりと終わりが重ならないようわずかに手前で止める
      const end = Math.min(next, turn + 0.9999);
      const large = end - turn > 0.5 ? 1 : 0;
      parts.push({
        id: item.id,
        beat: i,
        share: reported,
        ...valueFace(color),
        ...valueWeave(diagram.chart!, item, again),
        weight: R.edge,
        box: { x: cx - outer, y: cy - outer, w: outer * 2, h: outer * 2 },
        area: `M${at(outer, turn)}A${outer} ${outer} 0 ${large} 1 ${at(outer, end)}L${at(inner, end)}A${inner} ${inner} 0 ${large} 0 ${at(inner, turn)}Z`,
      });
    }
    turn = next;
    const rowH = heights[i]!;
    const mid = y + rowH / 2;
    parts.push({
      id: "row-" + item.id,
      detailId: item.id,
      beat: i,
      tone: "paper",
      weight: 0,
      radius: R.radius,
      box: { x: listX, y, w: listW, h: rowH },
      words: [
        ...linesAt(names[i]!, listX + px(R.inset + R.swatch + R.gap), mid, "name"),
        ...linesAt(
          amounts[i] ? [amounts[i]] : [],
          listX + listW - px(R.inset + R.gap) - shareW,
          mid,
          "name",
          "end",
        ),
        ...linesAt([share], listX + listW - px(R.inset), mid, "name", "end"),
      ],
    });
    parts.push({
      id: "swatch-" + item.id,
      detailId: item.id,
      beat: i,
      ...valueFace(color),
      ...valueWeave(diagram.chart!, item, again),
      weight: R.edge,
      radius: R.swatchRadius,
      box: {
        x: listX + px(R.inset),
        y: mid - px(R.swatchHeight) / 2,
        w: px(R.swatch),
        h: px(R.swatchHeight),
      },
    });
    y += rowH + px(R.between);
  });
  const first = ranked[0]!;
  parts.push({
    id: "center",
    beat: 0,
    words: [
      {
        text: first.share,
        x: cx,
        cy: cy - px(R.centerRise),
        style: "amount",
        size: px(R.centerSize),
        align: "middle",
        mirror: "share",
      },
      {
        text: middle(first.item.name),
        x: cx,
        cy: cy + px(R.centerDrop),
        style: "note",
        align: "middle",
        mirror: "name",
      },
    ],
  });
  return picture(diagram, w, top + h + px(READER_LOOK.padding), parts, ranked.length + 1);
}
