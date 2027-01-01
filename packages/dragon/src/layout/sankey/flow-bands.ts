/**
 * 手書き風のサンキー図の、帯の太さで量を見せる形。
 *
 * 細い柱を帯でつなぎ、名前と量は柱の外に書く。帯の上に来る名前だけ、白い札に入れる。
 */
import {
  iconAt,
  linesAt,
  measured,
  type PartLayout,
  picture,
  type PicturePart,
  px,
  roleOf,
} from "../../blocks/box/picture";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import { flowHeights, flowPlan, type Leg, sumOf } from "./flow-plan";

export function flowBands(diagram: DiagramModel): PartLayout {
  const { band: B, card: C } = READER_LOOK.flows;
  const P = READER_LOOK.parts.box;
  const plan = flowPlan(diagram);
  const { text, flows, legs, into, out, nodes, columns, order, heaviest } = plan;
  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const scale = px(B.height) / heaviest;
  const pillar = px(B.pillar);

  const lead = (icon: string | undefined) => (icon ? px(P.icon + C.iconGap) : 0);
  const nameW = new Map(
    diagram.boxes.map((box) => [box.id, lead(box.icon) + measured(box.name, "name")]),
  );
  const tagW = (id: string) =>
    Math.max(nameW.get(id)!, measured(text(nodes.get(id)!.amount), "name")) + px(B.tagPad * 2);
  const widest = (c: number) =>
    Math.max(0, ...columns[c]!.filter((node) => node.box).map((node) => tagW(node.id)));

  const stacked = (list: Leg[], other: (leg: Leg) => number) =>
    [...list].sort((a, b) => other(a) - other(b));
  const { middle, top, height } = flowHeights(
    plan,
    ({ amount, box }) => Math.max(box ? px(B.tag) : 0, amount * scale),
    px(B.gap),
    (leg, at) => {
      const list = stacked(out(leg.from), (one) => order.get(one.to)!);
      const above = sumOf(list.slice(0, list.indexOf(leg)));
      return at.get(leg.from)! + (above + leg.flow.amount / 2 - sumOf(list) / 2) * scale;
    },
  );
  const last = columns.length - 1;
  const x0 = pad + widest(0) + px(B.beside);
  const x1 = w - pad - widest(last) - px(B.beside) - pillar;
  const left = (id: string) => x0 + ((x1 - x0) * nodes.get(id)!.column) / Math.max(1, last);

  // 柱の辺での帯の並び。相手の高さの順に、柱の真ん中へ寄せて積む
  const starts = new Map<string, number>();
  for (const { id } of nodes.values())
    for (const [side, list, other] of [
      ["in", into(id), (leg: Leg) => middle.get(leg.from)!],
      ["out", out(id), (leg: Leg) => middle.get(leg.to)!],
    ] as const) {
      let y = middle.get(id)! - (sumOf(list) * scale) / 2;
      for (const leg of stacked(list, other)) {
        starts.set(side + leg.flow.key + leg.from, y);
        y += leg.flow.amount * scale;
      }
    }

  const parts: PicturePart[] = flows.map((flow) => {
    const role = roleOf(plan.painter(flow));
    const thick = Math.max(px(1), flow.amount * scale - px(B.apart));
    const own = legs.filter((leg) => leg.flow === flow);
    const spans = own.map((leg) => ({
      l: left(leg.from) + (nodes.get(leg.from)!.box ? pillar + px(B.off) : 0),
      r: left(leg.to) - (nodes.get(leg.to)!.box ? px(B.off) : 0),
      a: starts.get("out" + flow.key + leg.from)! + px(B.apart / 2),
      b: starts.get("in" + flow.key + leg.from)! + px(B.apart / 2),
    }));
    const upper = spans.map(
      ({ l, r, a, b }) => `C${(l + r) / 2} ${a} ${(l + r) / 2} ${b} ${r} ${b}`,
    );
    const lower = [...spans]
      .reverse()
      .map(
        ({ l, r, a, b }) =>
          `C${(l + r) / 2} ${b + thick} ${(l + r) / 2} ${a + thick} ${l} ${a + thick}`,
      );
    const [from, to] = [spans[0]!, spans.at(-1)!];
    const ys = spans.flatMap(({ a, b }) => [a, b]);
    return {
      id: "flow-" + flow.beat,
      edgeTarget: flow.key,
      beat: flow.beat,
      ...(role ? { role, tone: "role" as const } : { tone: "sand" as const }),
      weight: 0,
      box: {
        x: from.l,
        y: Math.min(...ys),
        w: to.r - from.l,
        h: Math.max(...ys) - Math.min(...ys) + thick,
      },
      area: `M${from.l} ${from.a}${upper.join("")}L${to.r} ${to.b + thick}${lower.join("")}Z`,
    };
  });
  for (const box of diagram.boxes) {
    const { amount, column } = nodes.get(box.id)!;
    const y = middle.get(box.id)!;
    const x = left(box.id);
    const h = Math.max(px(B.least), amount * scale);
    const role = roleOf(box);
    const beat = plan.beatOf(box.id);
    parts.push({
      id: "pillar-" + box.id,
      detailId: box.id,
      beat,
      ...(role ? { role, tone: "role" as const } : { tone: "paper" as const }),
      rim: "ink",
      weight: P.stroke,
      radius: B.radius,
      box: { x, y: y - h / 2, w: pillar, h },
    });
    const wide = tagW(box.id);
    const tagX = column === 0 ? x - px(B.beside) - wide : x + pillar + px(B.beside);
    const cx = tagX + wide / 2;
    const covers = column > 0 && out(box.id).length > 0;
    parts.push({
      id: box.id,
      beat,
      box: { x: tagX, y: y - px(B.tag) / 2, w: wide, h: px(B.tag) },
      tone: covers ? "paper" : "outline",
      weight: covers ? B.tagEdge : 0,
      radius: B.tagRadius,
      glyph: iconAt(box, cx - nameW.get(box.id)! / 2 + px(P.icon / 2), y - px(B.rise)),
      words: [
        ...linesAt([box.name], cx + lead(box.icon) / 2, y - px(B.rise), "name", "middle"),
        ...linesAt([text(amount)], cx, y + px(B.rise), "name", "middle"),
      ],
    });
  }
  return picture(diagram, w, top + height + pad, parts, flows.length + 1);
}
