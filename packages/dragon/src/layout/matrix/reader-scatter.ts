/**
 * 手書き風の散布図。
 *
 * 4枚の白い紙の上に点を打って名前を添え、右に点数の一覧を置く。
 * 名前は、点と区画の名前とほかの名前に重ならない所を選んで置く。
 */
import {
  linesAt,
  measured,
  type PartLayout,
  picture,
  type PicturePart,
  pictureTop,
  px,
  roleOf,
  rowsOf,
} from "../../blocks/box/picture";
import { SCORE_MAX, SCORE_SPLIT } from "../../blocks/matrix-item/spot";
import type { Rect } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import { axisParts, sideOf } from "./reader-axes";

const over = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

const cheapest = <T>(list: T[], cost: (one: T, i: number) => number): T => {
  const costs = list.map(cost);
  return list[costs.indexOf(Math.min(...costs))]!;
};

export function readerScatter(diagram: DiagramModel): PartLayout {
  const R = READER_LOOK.quarters;
  const S = READER_LOOK.scatter;
  const { axes, items, table } = diagram.matrix!;
  const [across, up] = axes;
  const dots = items.flatMap((item) =>
    item.x === undefined || item.y === undefined ? [] : [{ item, vx: item.x, vy: item.y }],
  );

  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const line = px(R.line);
  const inset = px(R.inset);
  const marks = [0, SCORE_SPLIT, SCORE_MAX];
  const markW = Math.max(...marks.map((mark) => measured(String(mark), "note"))) + px(S.markGap);
  const side = sideOf(up, markW);
  const names = items.map((item) => rowsOf(item.name, "name", px(S.name)));
  const nameW = Math.max(0, ...names.flat().map((text) => measured(text, "name")));
  const heads = [across?.name ?? "", up?.name ?? ""];
  const valueW = heads.map((head) => Math.max(measured(head, "note"), measured("10.5", "name")));
  const listed = table !== "none" && items.length > 0;
  const listW = listed ? inset * 2 + px(S.columnGap * 2) + nameW + valueW[0]! + valueW[1]! : 0;
  const right = w - pad - (listed ? listW + px(S.apart) : 0);
  const gap = px(S.gap);
  const frame = { x: side.start, y: top, w: right - side.start, h: px(S.height) };
  const x = (value: number) =>
    frame.x + ((across?.reverse ? SCORE_MAX - value : value) / SCORE_MAX) * frame.w;
  const y = (value: number) =>
    frame.y + (1 - (up?.reverse ? SCORE_MAX - value : value) / SCORE_MAX) * frame.h;
  const [cx, cy] = [frame.x + frame.w / 2, frame.y + frame.h / 2];

  const reach = (item: { icon?: string }) => px(item.icon ? S.badge : S.dot);
  const taken: Rect[] = dots.map(({ item, vx, vy }) => ({
    x: x(vx) - reach(item),
    y: y(vy) - reach(item),
    w: reach(item) * 2,
    h: reach(item) * 2,
  }));
  const blocked = (spot: Rect) => taken.reduce((sum, one) => sum + over(spot, one), 0);

  const parts: PicturePart[] = [];
  diagram.boxes.slice(0, 4).forEach((area, i) => {
    const box = {
      x: i % 2 ? cx + gap / 2 : frame.x,
      y: i < 2 ? frame.y : cy + gap / 2,
      w: frame.w / 2 - gap / 2,
      h: frame.h / 2 - gap / 2,
    };
    const role = roleOf(area);
    const title = rowsOf(area.name, "name", box.w - inset * 2);
    const titleW = Math.max(...title.map((text) => measured(text, "name")));
    const titleH = title.length * line;
    const corners = [0, 1, 2, 3].map((corner) => ({
      x: corner % 2 ? box.x + box.w - inset - titleW : box.x + inset,
      y: corner < 2 ? box.y + inset / 2 : box.y + box.h - inset / 2 - titleH,
      w: titleW,
      h: titleH,
    }));
    const best = cheapest(corners, blocked);
    taken.push(best);
    parts.push({
      id: area.id,
      beat: 0,
      ...(role ? { role, tone: "role" as const } : { tone: "paper" as const }),
      weight: role ? READER_LOOK.parts.box.stroke : 0,
      radius: R.radius,
      box,
      words: linesAt(title, best.x, best.y + titleH / 2, "name"),
    });
  });
  const below = frame.y + frame.h + px(R.lineGap + S.markDrop);
  for (const mark of marks)
    parts.push({
      id: "mark-" + mark,
      beat: 0,
      words: [
        ...linesAt([String(mark)], side.line - px(S.markGap), y(mark), "note", "end"),
        ...linesAt([String(mark)], x(mark), below, "note", "middle"),
      ],
    });
  parts.push(...axisParts(diagram, frame, side, { left: markW, below: px(S.markDrop) }));

  dots.forEach(({ item, vx, vy }, i) => {
    const [dx, dy] = [x(vx), y(vy)];
    const wide = measured(item.name, "name");
    const away = reach(item) + px(S.labelGap);
    const [after, before, center] = [dx + away, dx - away - wide, dx - wide / 2];
    const spots = [
      [after, dy - line / 2],
      [before, dy - line / 2],
      [center, dy - away - line],
      [center, dy + away],
      [after, dy - away - line * 0.6],
      [after, dy + away - line * 0.4],
      [before, dy - away - line * 0.6],
      [before, dy + away - line * 0.4],
    ].map(([left, up]) => ({ x: left!, y: up!, w: wide, h: line }));
    const best = cheapest(spots, (spot, k) => {
      const out =
        spot.x < frame.x ||
        spot.x + wide > frame.x + frame.w ||
        spot.y < frame.y ||
        spot.y + line > frame.y + frame.h;
      const crosses = (spot.x < cx && spot.x + wide > cx) || (spot.y < cy && spot.y + line > cy);
      return k + (out ? 1e6 : 0) + (crosses ? 1e3 : 0) + 1e2 * blocked(spot);
    });
    taken.push(best);
    parts.push({
      id: item.id,
      beat: i + 1,
      role: S.color,
      dot: { x: dx, y: dy, r: reach(item), ring: "ink" },
      ...(item.icon ? { glyph: { name: item.icon, x: dx, y: dy, scale: S.glyph } } : {}),
    });
    parts.push({
      id: "label-" + item.id,
      detailId: item.id,
      beat: i + 1,
      words: linesAt([item.name], best.x, best.y + line / 2, "name"),
    });
  });

  let bottom = below + px(R.axisDrop + R.line / 2);
  if (listed) {
    const left = w - pad - listW;
    const last = left + listW - inset;
    const ends = [last - valueW[1]! - px(S.columnGap), last];
    parts.push({
      id: "list-head",
      beat: 0,
      words: heads.flatMap((head, i) =>
        linesAt([head], ends[i]!, top + px(S.head / 2), "note", "end"),
      ),
    });
    let at = top + px(S.head);
    // 項目が多い時は、図の高さに収まる所まで行を詰める
    const fair = (bottom - at) / items.length - px(S.between);
    const rowH = Math.max(px(S.leastRow), Math.min(px(S.row), fair));
    items.forEach((item, i) => {
      const h = rowH + (names[i]!.length - 1) * line;
      const mid = at + h / 2;
      parts.push({
        id: "row-" + item.id,
        detailId: item.id,
        beat: i + 1,
        tone: "paper",
        weight: 0,
        radius: S.radius,
        box: { x: left, y: at, w: listW, h },
        words: [
          ...linesAt(names[i]!, left + inset, mid, "name"),
          ...[item.x, item.y].flatMap((value, k) =>
            value === undefined ? [] : linesAt([String(value)], ends[k]!, mid, "name", "end"),
          ),
        ],
      });
      at += h + px(S.between);
    });
    bottom = Math.max(bottom, at);
  }
  return picture(diagram, w, bottom + pad / 2, parts, items.length + 1);
}
