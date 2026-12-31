import { formatCardAmount } from "../../blocks/card/amount";
import {
  operationBoard,
  operationTile,
  operationWire,
  type OperationLink,
} from "../../blocks/box/operation";
import { panel, panelRoom } from "../../blocks/box/panel";
import { linesAt, measured, pictureTop, px, type PicturePart } from "../../blocks/box/picture";
import type { Point, Rect } from "../scene";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { StockSpec } from "../../stock/types";
import type { NotationLang } from "../../words";
import type { Story } from "../../kinds/stock/layout";

const middle = (r: Rect) => r.y + r.h / 2;
const right = (r: Rect) => r.x + r.w;

export function chainReader(
  diagram: DiagramModel,
  spec: StockSpec,
  story: Story,
  lang: NotationLang,
) {
  const transactions = [...(spec.events ?? [])].sort(
    (a, b) => (story.first.get(a.id) ?? 0) - (story.first.get(b.id) ?? 0),
  );
  const lives = [...story.lives.values()];
  const pool = spec.pool;
  if (!transactions.length || !lives.length || !pool) return undefined;
  const available = lives.filter((output) => output.used === undefined);
  const look = READER_LOOK;
  const inset = px(look.parts.box.padding);
  const gap = px(look.operation.columnGap);
  const pad = px(look.padding);
  const top = pictureTop();
  const eventH = px(look.parts.box.noteHeight);
  const outH = px(look.parts.box.height);
  const frame = look.panel;
  const rowH = px(frame.row);
  const head = px(frame.head);
  const amount = (value?: string) => (value === undefined ? undefined : formatCardAmount(value));
  const widthOf = (name: string, value?: string) =>
    Math.max(measured(name, "name"), measured(value, "note")) + inset * 2;
  const eventW = Math.max(...transactions.map((event) => widthOf(event.name)));
  const outW = Math.max(...lives.map((output) => widthOf(output.name, amount(output.amount))));
  const poolW = Math.max(
    panelRoom(pool),
    ...available.map(
      (output) =>
        measured(output.name, "name") + measured(amount(output.amount), "note") + inset * 3,
    ),
  );
  const cols = new Map(transactions.map((event, column) => [event.id, column * 2 + 1]));
  const outputs = new Map<number, typeof lives>();
  for (const output of lives) {
    const col = (output.madeBy === undefined ? -1 : (cols.get(output.madeBy) ?? -1)) + 1;
    const stacked = outputs.get(col) ?? [];
    stacked.push(output);
    outputs.set(col, stacked);
  }
  const rows = Math.max(1, ...[...outputs.values()].map((column) => column.length));
  const center = top + (rows * outH + (rows - 1) * pad) / 2;
  const last = diagram.steps.length - 1;
  const parts: PicturePart[] = [];
  const links: OperationLink[] = [];
  const seats = new Map<string, Rect>();
  let x = pad;
  for (let col = 0; col <= transactions.length * 2; col++) {
    if (col % 2) {
      const event = transactions[(col - 1) / 2]!;
      const box = { x, y: center - eventH / 2, w: eventW, h: eventH };
      seats.set(event.id, box);
      parts.push(
        ...operationTile(event, box, { center: true, beat: story.first.get(event.id) ?? 0 }),
      );
      x += eventW + gap;
      continue;
    }
    const stacked = outputs.get(col) ?? [];
    stacked.forEach((output, row) => {
      const box = {
        x,
        y: center - (stacked.length * outH + (stacked.length - 1) * pad) / 2 + row * (outH + pad),
        w: outW,
        h: outH,
      };
      seats.set(output.id, box);
      parts.push(
        ...operationTile({ ...output, sub: amount(output.amount) }, box, {
          center: true,
          textLeading: look.operation.titleRow,
          ...(output.used === undefined ? { role: paintColorOf("green") } : {}),
          beat: Math.max(0, output.made),
        }).map((part) => (output.used === undefined ? part : { ...part, dashed: true })),
      );
    });
    if (stacked.length) x += outW + gap;
  }
  const connect = (from: string, to: string, points: Point[], step: number, dashed = false) => {
    const link = { from, to, points, step, event: links.length };
    links.push(link);
    parts.unshift(operationWire(link, step, { dashed }));
  };
  const between = (from: string | undefined, to: string | undefined, step: number) => {
    if (!from || !to) return;
    const a = seats.get(from);
    const b = seats.get(to);
    if (!a || !b) return;
    const start: Point = [right(a), middle(a)];
    const end: Point = [b.x, middle(b)];
    const lane = (start[0] + end[0]) / 2;
    const points: Point[] =
      start[1] === end[1] ? [start, end] : [start, [lane, start[1]], [lane, end[1]], end];
    connect(from, to, points, step);
  };
  for (const output of lives) {
    between(output.madeBy, output.id, Math.max(0, output.made));
    between(output.id, output.usedBy, output.used ?? last);
  }
  const poolBox = {
    x,
    y: top,
    w: poolW,
    h: head + Math.max(available.length, 1) * rowH + px(frame.foot),
  };
  parts.push(...panel(pool, poolBox, { beat: last }));
  const bottom = Math.max(poolBox.y + poolBox.h, ...[...seats.values()].map((r) => r.y + r.h));
  available.forEach((output, i) => {
    const row = { x: poolBox.x, y: poolBox.y + head + i * rowH, w: poolBox.w, h: rowH };
    const rowId = pool.id + "/" + output.id;
    parts.push({
      id: rowId,
      detailId: output.id,
      beat: last,
      touch: row,
      words: [
        ...linesAt([output.name], row.x + inset, middle(row), "name"),
        ...linesAt([amount(output.amount) ?? ""], right(row) - inset, middle(row), "note", "end"),
      ],
    });
    const from = seats.get(output.id)!;
    const end: Point = [row.x, middle(row)];
    const railX = end[0] - gap / 2;
    const fromX = right(from) + gap / 3;
    const cruise = bottom + pad * (i + 1);
    const start: Point = [right(from), middle(from)];
    connect(
      output.id,
      rowId,
      fromX < railX - gap / 2
        ? [start, [fromX, start[1]], [fromX, cruise], [railX, cruise], [railX, end[1]], end]
        : [start, [railX, start[1]], [railX, end[1]], end],
      last,
      true,
    );
  });
  const facts = [
    ...transactions.map((event) => ({ id: event.id, name: event.name })),
    ...lives.map((output) => ({ id: output.id, name: output.name, note: amount(output.amount) })),
    {
      id: pool.id,
      name: pool.name,
      neighbors: [
        {
          heading: lang === "ja" ? "使える出力" : "Available outputs",
          ids: available.map((output) => output.id),
        },
      ],
    },
  ];
  const board = operationBoard(
    diagram,
    Math.max(px(look.width), right(poolBox) + pad),
    Math.max(bottom, ...links.flatMap((link) => link.points.map((point) => point[1]))) + pad,
    parts,
    diagram.steps.length,
    facts,
    links,
  );
  return {
    ...board,
    wireLegend: [
      {
        label: lang === "ja" ? "使った出力" : "Spent output",
        swatch: "paper" as const,
        dashed: true as const,
      },
      { label: lang === "ja" ? "使える出力" : "Available output", swatch: paintColorOf("green") },
    ],
  };
}
