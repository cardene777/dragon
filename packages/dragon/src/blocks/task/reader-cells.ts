/** 手書き風の予定の図の、目盛りごとの升と、節目から節目までの矢印 */
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import { linesAt, measured, type PicturePart, px } from "../box/picture";
import type { Row } from "./reader-rows";

const R = READER_LOOK.schedule;

/** 目盛りごとの升。針が通った所を塗り、これからの所は破線、空きの所は何も置かない */
export function cellsOf(
  diagram: DiagramModel,
  row: Row,
  x: (offset: number) => number,
  cy: number,
  beat: number,
): PicturePart[] {
  const { scale, rows } = diagram.time!;
  const events = [...diagram.steps.flatMap((step) => step.events)].reverse();
  const now = events.find((e) => e.type === "now");
  const reached = now?.type === "now" ? now.to : scale.count - 1;
  const empty = new Set(rows.find((one) => one.id === row.id)?.empty ?? []);
  const marks = events.flatMap((e) => (e.type === "mark" && e.row === row.id ? [e] : []));
  const h = px(R.cell);
  const w = Math.min(h, (x(1) - x(0)) * R.cellShare);
  return Array.from({ length: scale.count }, (_, i) => i).flatMap((i): PicturePart[] => {
    if (empty.has(i)) return [];
    const mark = marks.find((e) => e.from <= i && i <= e.to);
    const role = paintColorOf(mark?.color) ?? row.color ?? "blue";
    const passed = i <= reached;
    return [
      {
        id: `${row.id}-${i}`,
        detailId: row.id,
        beat,
        ...(passed ? { role, tone: "role" as const } : { tone: "paper" as const, dashed: true }),
        weight: R.rule,
        radius: (R.cellRadius * w) / h,
        box: { x: x(i + 0.5) - w / 2, y: cy - h / 2, w, h },
      },
    ];
  });
}

/** 節目から節目までの矢印と、真ん中の長さの字 */
export function gapOf(row: Row, a: number, b: number, cy: number, beat: number): PicturePart[] {
  const wide = row.text ? measured(row.text, "note") + px(R.cell) : 0;
  const mid = (a + b) / 2;
  const points: [number, number][] = [
    [a, cy],
    [b, cy],
  ];
  const wire: PicturePart = {
    id: row.id,
    beat,
    wire: { points, arrow: true, ink: true, width: READER_LOOK.parts.wire.stroke },
  };
  if (!row.text) return [wire];
  return [
    wire,
    {
      id: `${row.id}-text`,
      detailId: row.id,
      beat,
      tone: "paper",
      weight: 0,
      box: { x: mid - wide / 2, y: cy - px(R.bar) / 2, w: wide, h: px(R.bar) },
      words: linesAt([row.text], mid, cy, "note", "middle"),
    },
  ];
}
