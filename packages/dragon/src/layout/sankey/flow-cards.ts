/**
 * 手書き風のサンキー図の、箱を線でつなぐ形。
 *
 * 白い箱に絵と名前と量を書き、量の多さは箱の中の割合の棒かマスの数で見せる。線の太さはどれも同じ。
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
  rowsOf,
} from "../../blocks/box/picture";
import type { Point, Rect } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { flowHeights, flowPlan, type FlowNode } from "./flow-plan";

const NOTE = {
  ja: (amount: string) => `1マスが${amount}を表す`,
  en: (amount: string) => `One square is ${amount}`,
} satisfies Record<NotationLang, unknown>;

/** 全体が `most` 個に収まる、1と2と5で始まるきりのよい1マスの量 */
function squareOf(total: number, most: number, whole: boolean) {
  const base = 10 ** Math.floor(Math.log10(total / most));
  const found = [1, 2, 5, 10].map((n) => n * base).find((n) => total / n <= most + 1e-9)!;
  return whole ? Math.max(1, found) : found;
}

/** `crowded` は、ほかの線と札を避けて置けない札が在る図。線が多すぎて、帯で描くほうが読める */
export function flowCards(
  diagram: DiagramModel,
  lang: NotationLang,
  squares: boolean,
): { layout: PartLayout; crowded: boolean } {
  const R = READER_LOOK.flows;
  const { card: C, share: H, square: Q } = R;
  const T = READER_LOOK.net.chip;
  const P = READER_LOOK.parts.box;
  const plan = flowPlan(diagram);
  const { text, flows, nodes, columns, heaviest } = plan;
  const pad = px(READER_LOOK.padding);

  // 量が、出どころの箱にも行き先の箱にも書かれない流れだけ、線に札を付ける
  const hidden = flows.filter(
    ({ from, to, amount }) =>
      nodes.get(from)!.amount !== amount && nodes.get(to)!.amount !== amount,
  );
  const chipW = (amount: number) => measured(text(amount), "edge") + px(T.pad * 2);
  const between = Math.max(
    px(C.between),
    ...hidden.map(({ amount }) => chipW(amount) + px(C.chipClear * 2)),
  );
  const last = columns.length - 1;
  const minimum = Math.max(
    px(C.pad * 2 + Q.pitch),
    ...diagram.boxes.map(
      (box) => measured(text(nodes.get(box.id)!.amount), "name") + px(C.pad * 2),
    ),
  );
  const w = Math.max(px(READER_LOOK.width), pad * 2 + between * last + minimum * columns.length);
  const cardW = Math.min(px(C.width), (w - pad * 2 - between * last) / columns.length);
  const pitch = last > 0 ? (w - pad * 2 - cardW) / last : 0;
  const left = (node: FlowNode) => (last > 0 ? pad + pitch * node.column : (w - cardW) / 2);

  const lead = (icon: string | undefined) => (icon ? px(P.icon + C.iconGap) : 0);
  const names = new Map(
    diagram.boxes.map((box) => [
      box.id,
      rowsOf(box.name, "name", cardW - px(C.pad * 2) - lead(box.icon)),
    ]),
  );
  const per = Math.min(Q.across, Math.floor((cardW - px(C.pad * 2)) / px(Q.pitch)));
  const each = squareOf(
    heaviest,
    Q.most,
    flows.every(({ amount }) => Number.isInteger(amount)),
  );
  const rowsIn = (amount: number) => Math.max(1, Math.ceil(amount / each / per - 1e-9));
  const headH = (id: string) => px(C.head + (names.get(id)!.length - 1) * C.line);
  const sizeOf = ({ id, amount, box }: FlowNode) =>
    !box
      ? px(hidden.some((flow) => flow.way.includes(id)) ? T.height : C.lane)
      : headH(id) + (squares ? rowsIn(amount) * px(Q.pitch) + px(Q.foot) : px(H.height + H.foot));
  const { middle, top, height } = flowHeights(plan, sizeOf, px(C.gap), (leg, at) =>
    at.get(leg.from)!,
  );

  const parts: PicturePart[] = [];
  const chips: PicturePart[] = [];
  const set: Rect[] = [];
  let crowded = false;
  const ways = flows.map((flow) => {
    const stops = flow.way.map((id) => ({ x: left(nodes.get(id)!), y: middle.get(id)! }));
    const start = stops[0]!;
    let path = `M${start.x + cardW} ${start.y}`;
    /** 札を置いてみる場所。列を飛ばす線は、通り道の真ん中から試す */
    const seats: Point[] = stops.slice(1, -1).map(({ x, y }) => [x + cardW / 2, y]);
    const line: Point[] = stops
      .slice(1, -1)
      .flatMap(({ x, y }) => Array.from({ length: 9 }, (_, i): Point => [x + (cardW * i) / 8, y]));
    stops.slice(1).forEach((to, i) => {
      const from = stops[i]!;
      const l = from.x + cardW;
      const mid = (l + to.x) / 2;
      const at = (t: number): Point => [
        l + (to.x - l) * (1.5 * t * (1 - t) + t ** 3),
        from.y + (to.y - from.y) * (3 * (1 - t) * t * t + t ** 3),
      ];
      path += `C${mid} ${from.y} ${mid} ${to.y} ${to.x} ${to.y}`;
      if (i < stops.length - 2) path += `H${to.x + cardW}`;
      seats.push(...T.slide.map(at));
      line.push(...Array.from({ length: 33 }, (_, k) => at(k / 32)));
    });
    const end = stops.at(-1)!;
    return {
      flow,
      path,
      seats,
      line,
      ends: [
        [start.x + cardW, start.y],
        [end.x, end.y],
      ] as Point[],
    };
  });
  const cards = diagram.boxes.map((box): Rect => {
    const h = sizeOf(nodes.get(box.id)!);
    return { x: left(nodes.get(box.id)!), y: middle.get(box.id)! - h / 2, w: cardW, h };
  });
  const apartFrom = (at: Rect) => (other: Rect) =>
    at.x > other.x + other.w ||
    at.x + at.w < other.x ||
    at.y > other.y + other.h ||
    at.y + at.h < other.y;
  for (const { flow, path, seats, ends } of ways) {
    parts.push({
      id: "flow-" + flow.beat,
      edgeTarget: flow.key,
      beat: flow.beat,
      wire: { points: ends, path, ink: true, width: READER_LOOK.parts.wire.stroke },
    });
    if (!hidden.includes(flow)) continue;
    const wide = chipW(flow.amount);
    const tries = seats.map(([x, y]): Rect => ({
      x: x - wide / 2,
      y: y - px(T.height) / 2,
      w: wide,
      h: px(T.height),
    }));
    const clear = (at: Rect) => [...cards, ...set].every(apartFrom(at));
    const lone = (at: Rect) =>
      ways.every(
        (other) =>
          other.flow === flow ||
          other.line.every(([x, y]) => x < at.x || x > at.x + at.w || y < at.y || y > at.y + at.h),
      );
    const alone = tries.find((at) => clear(at) && lone(at));
    crowded ||= alone === undefined;
    const box = alone ?? tries.find(clear) ?? tries[0]!;
    set.push(box);
    chips.push({
      id: "amount-" + flow.beat,
      edgeTarget: flow.key,
      beat: flow.beat,
      tone: "paper",
      weight: T.stroke,
      radius: px(T.radius),
      box,
      words: linesAt([text(flow.amount)], box.x + wide / 2, box.y + box.h / 2, "edge", "middle"),
    });
  }

  for (const box of diagram.boxes) {
    const node = nodes.get(box.id)!;
    const h = sizeOf(node);
    const [x, y] = [left(node), middle.get(box.id)! - h / 2];
    const cx = x + cardW / 2;
    const name = names.get(box.id)!;
    const wide = lead(box.icon) + Math.max(...name.map((line) => measured(line, "name")));
    const nameY = y + px(C.name + ((name.length - 1) * C.line) / 2);
    const role = roleOf(box);
    const face = role ? { role, tone: "role" as const } : { tone: "sand" as const };
    const own = { detailId: box.id, beat: plan.beatOf(box.id) };
    parts.push({
      id: box.id,
      beat: own.beat,
      box: { x, y, w: cardW, h },
      tone: "paper",
      weight: box.main ? P.focus : P.stroke,
      glyph: iconAt(box, cx - wide / 2 + px(P.icon / 2), nameY),
      words: [
        ...linesAt(name, cx + lead(box.icon) / 2, nameY, "name", "middle"),
        ...linesAt([text(node.amount)], cx, y + headH(box.id) - px(C.amount), "name", "middle"),
      ],
    });
    const bodyY = y + headH(box.id);
    if (!squares) {
      const at = { x: x + px(C.pad), y: bodyY, h: px(H.height) };
      const full = cardW - px(C.pad * 2);
      parts.push(
        {
          id: "track-" + box.id,
          ...own,
          tone: "ground",
          weight: 0,
          radius: H.radius,
          box: { ...at, w: full },
        },
        {
          id: "share-" + box.id,
          ...own,
          ...face,
          rim: "ink",
          weight: H.edge,
          radius: H.radius,
          box: { ...at, w: Math.max(px(H.least), (full * node.amount) / heaviest) },
        },
      );
      continue;
    }
    const many = node.amount / each;
    const x0 = cx - (per * px(Q.pitch)) / 2 + px((Q.pitch - Q.size) / 2);
    for (let k = 0; k < many - 1e-9; k++)
      parts.push({
        id: `square-${box.id}-${k}`,
        ...own,
        ...face,
        rim: "ink",
        weight: Q.edge,
        radius: Q.radius,
        box: {
          x: x0 + (k % per) * px(Q.pitch),
          y: bodyY + Math.floor(k / per) * px(Q.pitch),
          w: Math.max(px(Q.least), px(Q.size) * Math.min(1, many - k)),
          h: px(Q.size),
        },
      });
  }
  parts.push(...chips);
  if (squares)
    parts.push({
      id: "note",
      beat: 0,
      words: linesAt([NOTE[lang](text(each))], w / 2, top + height + px(R.note), "note", "middle"),
    });
  const layout = picture(
    diagram,
    w,
    top + height + (squares ? px(R.note) : 0) + pad,
    parts,
    flows.length + 1,
  );
  return { layout, crowded };
}
