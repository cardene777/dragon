/**
 * 手書き風のサンキー図の、流れと列と縦の位置。どの見た目で描いても同じ並びを使う。
 *
 * 列を飛ばす流れは、間の列に通り道を1つ置き、箱の後ろを通らないようにする。
 */
import { amountOf } from "../../blocks/band/limits";
import { amountWriter } from "../../blocks/band/writer";
import { edgeEvents, pictureTop } from "../../blocks/box/picture";
import { apart } from "../apart";
import type { Box, DiagramModel } from "../../schema";

export interface Flow {
  key: string;
  from: string;
  to: string;
  amount: number;
  beat: number;
  /** 出どころから行き先まで。間は列を飛ばす時の通り道 */
  way: string[];
}
/** 流れの、隣の列までの1区切り */
export interface Leg {
  flow: Flow;
  from: string;
  to: string;
}
export interface FlowNode {
  id: string;
  column: number;
  amount: number;
  box?: Box;
}

export const sumOf = (list: readonly { flow: Flow }[]) =>
  list.reduce((all, { flow }) => all + flow.amount, 0);

export function flowPlan(diagram: DiagramModel) {
  const known = new Map(diagram.boxes.map((box) => [box.id, box]));
  const keys = new Map(
    diagram.steps.flatMap((step, s) =>
      step.events.map((event, e) => [event as unknown, `edge:${s}:${e}`] as const),
    ),
  );
  const edges = edgeEvents(diagram).filter(
    ({ from, to }) => from !== to && known.has(from) && known.has(to),
  );
  const text = amountWriter(edges.map((edge) => edge.label ?? ""));

  // 出どころから一番長くたどった数を列にする
  const column = new Map(diagram.boxes.map((box) => [box.id, 0]));
  for (let turn = 0; turn < diagram.boxes.length; turn++)
    for (const { from, to } of edges)
      if (column.get(to)! <= column.get(from)! && column.get(from)! + 1 < diagram.boxes.length)
        column.set(to, column.get(from)! + 1);

  const flows: Flow[] = edges.map((edge, beat) => {
    const key = keys.get(edge)!;
    const [a, b] = [column.get(edge.from)!, column.get(edge.to)!];
    const between = Array.from({ length: Math.max(0, b - a - 1) }, (_, i) => `${key}@${a + 1 + i}`);
    between.forEach((id, i) => column.set(id, a + 1 + i));
    return {
      key,
      from: edge.from,
      to: edge.to,
      amount: amountOf(edge.label) ?? 0,
      beat,
      way: [edge.from, ...between, edge.to],
    };
  });
  const legs: Leg[] = flows.flatMap((flow) =>
    flow.way.slice(1).map((to, i) => ({ flow, from: flow.way[i]!, to })),
  );
  const into = (id: string) => legs.filter((leg) => leg.to === id);
  const out = (id: string) => legs.filter((leg) => leg.from === id);
  const nodes = new Map<string, FlowNode>(
    [...column].map(([id, at]) => [
      id,
      { id, column: at, amount: Math.max(sumOf(into(id)), sumOf(out(id))), box: known.get(id) },
    ]),
  );
  const count = Math.max(...column.values()) + 1;
  const columns = Array.from({ length: count }, (_, c) =>
    [...nodes.values()].filter((node) => node.column === c),
  );
  // 次の列は、来る流れの出どころの順に並べる。同じ出どころの中は書いた順
  for (let c = 1; c < count; c++) {
    const rank = new Map(columns[c - 1]!.map((node, i) => [node.id, i]));
    const place = (id: string) => {
      const list = into(id);
      const all = sumOf(list);
      return all === 0
        ? Infinity
        : list.reduce((at, leg) => at + (rank.get(leg.from) ?? 0) * leg.flow.amount, 0) / all;
    };
    columns[c] = columns[c]!.map((node, i) => ({ node, i, at: place(node.id) }))
      .sort((a, b) => a.at - b.at || a.i - b.i)
      .map(({ node }) => node);
  }
  const order = new Map(columns.flat().map((node, i) => [node.id, i]));
  const heaviest =
    Math.max(...columns.map((list) => list.reduce((all, node) => all + node.amount, 0)), 0) || 1;
  return {
    text,
    flows,
    legs,
    into,
    out,
    nodes,
    columns,
    order,
    heaviest,
    /** 帯と線の色を持つ箱。行き先に色が無い時は出どころ */
    painter: (flow: Flow) =>
      known.get(known.get(flow.to)!.color === undefined ? flow.from : flow.to)!,
    /** 箱が出てくる段。来る流れが無い箱は始めから出す */
    beatOf: (id: string) => flows.find((flow) => flow.to === id)?.beat ?? 0,
  };
}
export type FlowPlan = ReturnType<typeof flowPlan>;

/** 箱の真ん中の高さ。初めの列は真ん中に積み、次の列からは、流れがなるべく真っすぐになる高さに置く */
export function flowHeights(
  { columns, into }: FlowPlan,
  sizeOf: (node: FlowNode) => number,
  gap: number,
  leaves: (leg: Leg, middle: ReadonlyMap<string, number>) => number,
) {
  const top = pictureTop();
  const sizes = columns.map((list) => list.map(sizeOf));
  const tall = sizes.map((list) => list.reduce((all, h) => all + h + gap, -gap));
  const height = Math.max(...tall);
  const middle = new Map<string, number>();
  columns.forEach((list, c) => {
    let y = top + (height - tall[c]!) / 2;
    const wanted = list.map((node, i) => {
      const at = y + sizes[c]![i]! / 2;
      y += sizes[c]![i]! + gap;
      const from = into(node.id);
      const all = sumOf(from);
      return all === 0
        ? at
        : from.reduce((sofar, leg) => sofar + leaves(leg, middle) * leg.flow.amount, 0) / all;
    });
    // 望む高さが同じ箱は、書いた順に並べる
    const listed = wanted.map((at, i) => Math.max(at, ...wanted.slice(0, i)));
    apart(listed, sizes[c]!, gap, top, top + height).forEach((at, i) =>
      middle.set(list[i]!.id, at),
    );
  });
  return { middle, top, height };
}
