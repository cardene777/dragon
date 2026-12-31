/**
 * 手書き風の、内訳を外側の輪に持つ円グラフ。
 *
 * 内側の輪に大きな項目、外側の輪に内訳を置く。輪の両側に項目ごとの表を並べ、輪と表を墨の線でつなぐ。
 */
import { panel, panelRoom } from "../../blocks/box/panel";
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
import type { Point } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { apart } from "../apart";
import { chartTable, distinctColors, secondRound, valueFace, valueWeave } from "./reader-values";
import { holds, percent, ringCenter, ringName, slice, spotOn } from "./ring-shape";

const sumOf = (list: readonly number[]) => list.reduce((sum, n) => sum + n, 0);

export function readerNestedDonut(diagram: DiagramModel, lang: NotationLang): PartLayout {
  const R = READER_LOOK.rounds;
  const headH = px(READER_LOOK.panel.head);
  const { unitLabel = "" } = diagram.chart!;
  const table = chartTable(diagram, lang);
  const { items } = table;
  const valueOf = new Map(items.map((item, i) => [item.id, table.rows.at(-1)![i]!]));
  const tops = items.filter((item) => item.in === undefined);
  const colors = distinctColors(tops);
  const repeated = secondRound(colors);
  const unit = chartUnit(unitLabel);
  // 値がそのまま割合の図は、値を書かずに割合だけを出す
  const counted = unit !== "" && unit !== "%";
  const shown = (value: number) => table.text(value) + unit;

  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const [hole, wall, outer] = [px(R.hole), px(R.wall), px(R.outer)];
  const [inset, gap, between] = [px(R.inset), px(R.gap), px(R.between)];
  const cardW = (w - pad * 2 - outer * 2 - px(R.apart) * 2) / 2;
  const shareW = measured("100%", "note") + gap;
  const cards = tops
    .map((item, i) => {
      const rows = items
        .filter((one) => one.in === item.id)
        .map((one) => {
          const amount = valueOf.get(one.id)!;
          const value = counted ? shown(amount) : "";
          const lines = rowsOf(
            one.name,
            "note",
            cardW - inset * 2 - shareW - measured(value, "note") - gap,
          );
          return {
            id: one.id,
            name: one.name,
            pattern: one.pattern,
            amount,
            value,
            lines,
            h: px(R.row + (lines.length - 1) * R.line),
          };
        })
        .sort((a, b) => b.amount - a.amount);
      const amount = rows.length ? sumOf(rows.map((row) => row.amount)) : valueOf.get(item.id)!;
      const h = headH + (rows.length ? px(R.foot * 2) + sumOf(rows.map((row) => row.h)) : 0);
      const { id, name, pattern } = item;
      return { id, name, pattern, again: repeated[i], color: colors[i]!, rows, amount, h };
    })
    .sort((a, b) => b.amount - a.amount);
  const total = sumOf(cards.map((card) => card.amount));
  const stack = (list: typeof cards) =>
    sumOf(list.map((card) => card.h)) + between * Math.max(0, list.length - 1);
  // 輪の右を上から下へ、左を下から上へ回る。左右の高さが一番近くなる所で分ける
  const uneven = (k: number) => Math.abs(stack(cards.slice(0, k)) - stack(cards.slice(k)));
  const cut = cards.map((_, i) => i + 1).reduce((best, k) => (uneven(k) < uneven(best) ? k : best));
  const sides = [cards.slice(0, cut), cards.slice(cut).reverse()];
  const h = Math.max(outer * 2, ...sides.map(stack));
  const at: Point = [w / 2, top + h / 2];
  const frame = { x: at[0] - outer, y: at[1] - outer, w: outer * 2, h: outer * 2 };

  const parts: PicturePart[] = [];
  const ring: PicturePart[] = [];
  const chips: PicturePart[] = [];
  const spans = new Map<string, readonly [number, number]>();
  let turn = 0;
  cards.forEach((card, beat) => {
    const next = turn + card.amount / (total || 1);
    spans.set(card.id, [turn, next]);
    const lines = [card.name, percent(card.amount, total)];
    const size = [Math.max(...lines.map((line) => measured(line, "note"))), px(R.label)] as const;
    const [mx, my] = spotOn(at, (hole + wall) / 2, (turn + next) / 2);
    if (card.amount > 0)
      ring.push({
        id: card.id,
        beat,
        share: { name: ringName(card.name, hole), text: lines[1]! },
        ...valueFace(card.color),
        ...valueWeave(diagram.chart!, { pattern: "none" }),
        weight: R.edge,
        box: frame,
        area: slice(at, hole, card.rows.length ? wall : outer, turn, next),
      });
    const inside = holds(hole, wall, turn, next, size) ? lines : lines.slice(1);
    if (holds(hole, wall, turn, next, [measured(inside.at(-1), "note"), px(R.line)]))
      chips.push({
        id: "name-" + card.id,
        detailId: card.id,
        beat,
        words: linesAt(inside, mx, my, "note", "middle"),
      });
    let from = turn;
    for (const row of card.rows) {
      const to = from + row.amount / (total || 1);
      const text = percent(row.amount, total);
      const own = { detailParent: card.id, beat };
      if (row.amount > 0)
        ring.push({
          id: row.id,
          ...own,
          share: { name: ringName(row.name, hole), text },
          ...valueFace(card.color),
          ...valueWeave(diagram.chart!, row.pattern ? row : card, card.again),
          weight: R.edge,
          box: frame,
          area: slice(at, wall, outer, from, to),
        });
      const chip = [measured(text, "note") + px(R.chipPad * 2), px(R.chip)] as const;
      const [cx, cy] = spotOn(at, (wall + outer) / 2, (from + to) / 2);
      if (holds(wall, outer, from, to, chip))
        chips.push({
          id: "chip-" + row.id,
          detailId: row.id,
          ...own,
          tone: "paper",
          weight: 0,
          radius: R.chip / 2,
          box: { x: cx - chip[0] / 2, y: cy - chip[1] / 2, w: chip[0], h: chip[1] },
          words: linesAt([text], cx, cy, "note", "middle"),
        });
      from = to;
    }
    turn = next;
  });

  // 線は、その項目の弧の中で表に一番近い所から引く。輪の上を通さない
  const nearest = ([from, to]: readonly [number, number], [x, y]: Point): Point =>
    Array.from({ length: R.tries + 1 }, (_, i) =>
      spotOn(at, outer, from + (to - from) * (0.1 + (0.8 * i) / R.tries)),
    ).reduce((best, spot) =>
      Math.hypot(spot[0] - x, spot[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? spot : best,
    );

  sides.forEach((list, left) => {
    const x = left ? pad : w - pad - cardW;
    const edge = left ? pad + cardW : x;
    // 表は、輪のその項目の高さに合わせて置く
    const middles = apart(
      list.map(({ id }) => spotOn(at, outer, (spans.get(id)![0] + spans.get(id)![1]) / 2)[1]),
      list.map((card) => card.h),
      between,
      top,
      top + h,
    );
    for (const [k, card] of list.entries()) {
      const middle = middles[k]!;
      const y = middle - card.h / 2;
      const beat = cards.indexOf(card);
      const share = percent(card.amount, total);
      const role = card.color === "slate" ? undefined : card.color;
      const head = { id: "card-" + card.id, name: card.name, side: share };
      const whole = counted ? shown(card.amount) : "";
      const cy = y + headH / 2;
      parts.push(
        ...panel(head, { x, y, w: cardW, h: card.h }, { role, beat }).map((part) => ({
          ...part,
          detailId: card.id,
        })),
      );
      if (panelRoom(head) + measured(whole, "note") + gap <= cardW)
        parts.push({
          id: "whole-" + card.id,
          detailId: card.id,
          beat,
          words: linesAt([whole], x + cardW - inset - shareW, cy, "note", "end"),
        });
      const [sx, sy] = nearest(spans.get(card.id)!, [edge, middle]);
      const bend = (sx + edge) / 2;
      if (card.amount > 0)
        parts.push({
          id: "leader-" + card.id,
          detailId: card.id,
          beat,
          wire: {
            ink: true,
            points: [
              [sx, sy],
              [edge, middle],
            ],
            path: `M${sx} ${sy}C${bend} ${sy} ${bend} ${middle} ${edge} ${middle}`,
            width: R.leader,
          },
        });
      let rowY = y + headH + px(R.foot);
      for (const row of card.rows) {
        const mid = rowY + row.h / 2;
        parts.push({
          id: "row-" + row.id,
          detailId: row.id,
          detailParent: card.id,
          beat,
          touch: { x, y: rowY, w: cardW, h: row.h },
          words: [
            ...linesAt(row.lines, x + inset, mid, "note"),
            ...linesAt([row.value], x + cardW - inset - shareW, mid, "note", "end"),
            ...linesAt([percent(row.amount, total)], x + cardW - inset, mid, "note", "end"),
          ],
        });
        rowY += row.h;
      }
    }
  });
  const biggest = cards[0]!;
  parts.push(
    ...ring,
    ...chips,
    counted
      ? ringCenter(at, hole, shown(total), lang === "ja" ? "合計" : "Total")
      : ringCenter(at, hole, percent(biggest.amount, total), biggest.name),
  );
  return picture(diagram, w, top + h + pad, parts, cards.length + 1);
}
