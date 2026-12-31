/**
 * 手書き風の、全体を割っていく図。`[shape: rows]` は段ごとの行、`[shape: treemap]` は面積で割る四角。
 *
 * どちらも白い箱に細い墨の縁を引き、色は名前の札だけに付ける。大きな面を色で塗らない。
 */
import { amountOf } from "../../blocks/band/limits";
import { amountWriter } from "../../blocks/band/writer";
import {
  edgeEvents,
  linesAt,
  measured,
  type PartLayout,
  picture,
  type PicturePart,
  pictureTop,
  px,
  rowsOf,
  writing,
} from "../../blocks/box/picture";
import type { Rect } from "../scene";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { ColorKey } from "../../look/values";
import type { Box, DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";

const R = READER_LOOK.shares;

interface Share {
  id: string;
  name: string;
  amount: number;
  /** 分けた後に残った分 */
  rest?: true;
  color?: ColorKey;
  children: Share[];
}

/** 出どころから分けていく木。2つの出どころから量を受ける箱が在れば木にならない */
function sharesOf(diagram: DiagramModel, lang: NotationLang) {
  const known = new Map(diagram.boxes.map((box) => [box.id, box]));
  const edges = edgeEvents(diagram).filter(
    ({ from, to }) => from !== to && known.has(from) && known.has(to),
  );
  const text = amountWriter(edges.map((edge) => edge.label ?? ""));
  const parent = new Map<string, string>();
  const amounts = new Map<string, number>();
  for (const { from, to, label } of edges) {
    if (parent.has(to) && parent.get(to) !== from) return;
    parent.set(to, from);
    amounts.set(to, (amounts.get(to) ?? 0) + (amountOf(label ?? "") ?? 0));
  }
  const grow = (box: Box, passed: readonly string[]): Share | undefined => {
    if (passed.includes(box.id)) return;
    const kids = [...new Set(edges.filter((edge) => edge.from === box.id).map((edge) => edge.to))];
    const children: Share[] = [];
    for (const id of kids) {
      const child = grow(known.get(id)!, [...passed, box.id]);
      if (!child) return;
      children.push(child);
    }
    const spent = children.reduce((sum, child) => sum + child.amount, 0);
    const amount = amounts.get(box.id) ?? spent;
    const left = amount - spent;
    if (children.length && left > amount * 1e-6)
      children.push({
        id: `${box.id}-rest`,
        name: lang === "ja" ? "残り" : "Rest",
        amount: left,
        rest: true,
        children: [],
      });
    return { id: box.id, name: box.name, amount, color: paintColorOf(box.color), children };
  };
  const roots = diagram.boxes.filter(
    (box) => !parent.has(box.id) && edges.some((edge) => edge.from === box.id),
  );
  const trees = roots.map((box) => grow(box, []));
  if (!trees.length || trees.some((tree) => !tree || tree.amount <= 0)) return;
  return { trees: trees as Share[], text };
}

const percent = (part: number, whole: number): string =>
  `${Number(((part / whole) * 100).toFixed(1))}%`;

/** 名前の色の札と、その下の量と割合。入り切らない時は、量だけか名前だけにする */
function cell(
  share: Share,
  frame: Rect,
  beat: number,
  amount: string,
  part: string,
): PicturePart[] {
  const cx = frame.x + frame.w / 2;
  const cy = frame.y + frame.h / 2;
  const pad = px(R.pad);
  const inner = Math.max(0, frame.w - pad * 2);
  const names = rowsOf(share.name, "name", inner);
  const line = px(R.line);
  const full = measured(amount, "name") + px(R.near) + measured(part, "note") <= inner;
  const chipH = names.length * line + px(R.chip - R.line);
  const wordWidth = Math.max(0, ...names.map((one) => measured(one, "name")));
  const chipW = Math.min(inner, wordWidth + px(R.chipPad) * 2);
  const wordSize =
    wordWidth > chipW && chipW > 0 ? writing("name").size * (chipW / wordWidth) : undefined;
  const second = full || measured(amount, "name") <= inner;
  const below = second && frame.h >= chipH + line + pad;
  const third = !full && measured(part, "note") <= inner && frame.h >= chipH + line * 2 + pad;
  const h = chipH + (below ? line + px(R.near / 2) : 0) + (below && third ? line : 0);
  const top = cy - h / 2;
  const valueY = top + chipH + px(R.near / 2) + line / 2;
  const wide = measured(amount, "name") + px(R.near) + measured(part, "note");
  return [
    {
      id: share.id,
      beat,
      box: frame,
      touch: frame,
      tone: "paper",
      weight: READER_LOOK.parts.box.stroke,
      radius: R.radius,
      dashed: share.rest,
      words: below
        ? full
          ? [
              ...linesAt([amount], cx - wide / 2, valueY, "name"),
              ...linesAt([part], cx + wide / 2, valueY, "note", "end"),
            ]
          : [
              ...linesAt([amount], cx, valueY, "name", "middle"),
              ...(third ? linesAt([part], cx, valueY + line, "note", "middle") : []),
            ]
        : [],
    },
    {
      id: `${share.id}-name`,
      detailId: share.id,
      beat,
      box: { x: cx - chipW / 2, y: top, w: chipW, h: chipH },
      ...(share.color ? { role: share.color, tone: "role" as const } : { tone: "sand" as const }),
      weight: 0,
      radius: R.radius,
      words:
        chipW > 0
          ? linesAt(names, cx, top + chipH / 2, "name", "middle").map((word) => ({
              ...word,
              size: wordSize,
            }))
          : [],
    },
  ];
}

/** 上の行の箱を、すぐ下の行で割っていく */
export function readerRows(diagram: DiagramModel, lang: NotationLang): PartLayout | undefined {
  const found = sharesOf(diagram, lang);
  if (!found) return;
  const { trees, text } = found;
  const pad = px(READER_LOOK.padding);
  const width = px(READER_LOOK.width);
  const top = pictureTop();
  const gap = px(R.gap);
  const h = px(R.row);
  const whole = trees.reduce((sum, tree) => sum + tree.amount, 0);
  const parts: PicturePart[] = [];
  let deepest = 0;
  const place = (list: readonly Share[], x: number, w: number, depth: number): void => {
    deepest = Math.max(deepest, depth);
    const all = list.reduce((sum, one) => sum + one.amount, 0);
    const room = w - gap * (list.length - 1);
    let left = x;
    for (const share of list) {
      const wide = (room * share.amount) / all;
      const frame = { x: left, y: top + depth * (h + gap), w: wide, h };
      parts.push(...cell(share, frame, depth, text(share.amount), percent(share.amount, whole)));
      if (share.children.length) place(share.children, left, wide, depth + 1);
      left += wide + gap;
    }
  };
  place(trees, pad, width - pad * 2, 0);
  return picture(diagram, width, top + (deepest + 1) * (h + gap) - gap + pad, parts, deepest + 2);
}

/** 四角を、縦横の比が1に近くなるように分ける */
function squares(list: readonly Share[], area: Rect): Map<string, Rect> {
  const out = new Map<string, Rect>();
  const sorted = [...list].sort((a, b) => b.amount - a.amount);
  let left = { ...area };
  let sum = sorted.reduce((all, one) => all + one.amount, 0);
  const worst = (row: readonly Share[], side: number, scale: number): number => {
    const size = row.reduce((all, one) => all + one.amount, 0) * scale;
    const deep = size / side;
    return Math.max(
      ...row.map((one) => {
        const long = (one.amount * scale) / deep;
        return Math.max(long / deep, deep / long);
      }),
    );
  };
  while (sorted.length) {
    const scale = (left.w * left.h) / sum;
    const side = Math.min(left.w, left.h);
    const row = [sorted.shift()!];
    while (sorted.length && worst([...row, sorted[0]!], side, scale) <= worst(row, side, scale))
      row.push(sorted.shift()!);
    const amount = row.reduce((all, one) => all + one.amount, 0);
    const deep = (amount * scale) / side;
    const upright = left.w >= left.h;
    let at = upright ? left.y : left.x;
    for (const one of row) {
      const long = (one.amount * scale) / deep;
      out.set(
        one.id,
        upright ? { x: left.x, y: at, w: deep, h: long } : { x: at, y: left.y, w: long, h: deep },
      );
      at += long;
    }
    left = upright
      ? { x: left.x + deep, y: left.y, w: left.w - deep, h: left.h }
      : { x: left.x, y: left.y + deep, w: left.w, h: left.h - deep };
    sum -= amount;
  }
  return out;
}

export function readerTreemap(diagram: DiagramModel, lang: NotationLang): PartLayout | undefined {
  const found = sharesOf(diagram, lang);
  if (!found) return;
  const { trees, text } = found;
  const pad = px(READER_LOOK.padding);
  const width = px(READER_LOOK.width);
  const top = pictureTop();
  const half = px(R.gap) / 2;
  const height = px(R.height);
  const whole = trees.reduce((sum, tree) => sum + tree.amount, 0);
  const parts: PicturePart[] = [];
  let beats = 0;
  const place = (list: readonly Share[], area: Rect, depth: number): void => {
    beats = Math.max(beats, depth);
    const seats = squares(list, area);
    for (const share of list) {
      const seat = seats.get(share.id)!;
      const frame = {
        x: seat.x + half,
        y: seat.y + half,
        w: Math.max(1, seat.w - half * 2),
        h: Math.max(1, seat.h - half * 2),
      };
      const amount = text(share.amount);
      const part = percent(share.amount, whole);
      const head = px(R.head);
      if (!share.children.length || frame.h < head * 2) {
        parts.push(...cell(share, frame, depth, amount, part));
        continue;
      }
      // 分けた箱は、名前と量を上の帯に書き、下を中の箱に使う
      const inset = px(R.pad);
      const cy = frame.y + head / 2;
      const chipW = measured(share.name, "name") + px(R.chipPad) * 2;
      parts.push(
        {
          id: share.id,
          beat: depth,
          box: frame,
          touch: frame,
          tone: "paper",
          weight: READER_LOOK.parts.box.stroke,
          radius: R.radius,
          words: [
            ...linesAt([amount], frame.x + inset + chipW + px(R.near), cy, "name"),
            ...linesAt([part], frame.x + frame.w - inset, cy, "note", "end"),
          ],
        },
        {
          id: `${share.id}-name`,
          detailId: share.id,
          beat: depth,
          box: { x: frame.x + inset, y: cy - px(R.chip) / 2, w: chipW, h: px(R.chip) },
          ...(share.color
            ? { role: share.color, tone: "role" as const }
            : { tone: "sand" as const }),
          weight: 0,
          radius: R.radius,
          words: linesAt([share.name], frame.x + inset + chipW / 2, cy, "name", "middle"),
        },
      );
      place(
        share.children,
        {
          x: frame.x + inset - half,
          y: frame.y + head - half,
          w: frame.w - inset * 2 + half * 2,
          h: frame.h - head - inset + half * 2,
        },
        depth + 1,
      );
    }
  };
  // 出どころが1つの図は、その箱で紙を囲まず、名前と量を題の行の右へ出す
  const single = trees.length === 1 ? trees[0]! : undefined;
  const rowH = single ? px(R.head) : 0;
  if (single) {
    const cy = top + rowH / 2 - px(R.near / 2);
    const chipW = measured(single.name, "name") + px(R.chipPad) * 2;
    parts.push({
      id: single.id,
      beat: 0,
      box: { x: pad, y: cy - px(R.chip) / 2, w: chipW, h: px(R.chip) },
      ...(single.color ? { role: single.color, tone: "role" as const } : { tone: "sand" as const }),
      weight: 0,
      radius: R.radius,
      words: [
        ...linesAt([single.name], pad + chipW / 2, cy, "name", "middle"),
        ...linesAt([text(single.amount)], pad + chipW + px(R.near), cy, "name"),
      ],
    });
  }
  place(
    single ? single.children : trees,
    { x: pad - half, y: top + rowH - half, w: width - pad * 2 + half * 2, h: height + half * 2 },
    single ? 1 : 0,
  );
  return picture(diagram, width, top + rowH + height + pad, parts, beats + 2);
}
