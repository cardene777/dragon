/**
 * 手書き風の木の箱の席。
 *
 * 箱ごとに、下の箱を全部入れた横の持ち場を決め、持ち場を隣と重ねずに並べる。親は、子が奇数なら真ん中の子の真上に、偶数なら両端の子の真ん中に置く。
 * 紙の幅が余れば箱と間を広げる。横に並べると紙に収まらない時は、下の段から順に、子を親の下へ縦に積み、親の左から下りる線でつなぐ。
 */
import { readerUnit as px } from "../../blocks/box/reader";
import type { Point, Rect } from "../scene";
import { READER_LOOK } from "../../look/typography";
import { type TreeCard, treeCardSize } from "./reader-box";

const R = READER_LOOK.tree;

export interface Seed {
  id: string;
  name?: string;
  children: string[];
  depth: number;
  icon?: string;
  note?: string;
  value?: string;
}

export interface Seats {
  rects: Map<string, Rect>;
  cards: Map<string, TreeCard>;
  /** 子から親への線。子の名札ごと */
  wires: Map<string, Point[]>;
  /** 木の全部の幅 */
  width: number;
}

interface Plan {
  /** 子を縦に積む箱の、下の段の数の上限。0は全部を横に並べる */
  pile: number;
  /** 横に並べる葉の幅と、縦に積む塊の幅をそろえるか */
  even: boolean;
  /** 横に並べる葉の絵を、名前の左に置くか */
  inline: boolean;
  /** 紙の余りで箱と間を広げる割合 */
  grow: number;
}

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export function seatTree(seeds: readonly Seed[], rootId: string, headRoom: number): Seats {
  const byId = new Map(seeds.map((seed) => [seed.id, seed]));
  const parentOf = new Map(seeds.flatMap((seed) => seed.children.map((kid) => [kid, seed.id])));
  const kidsOf = (id: string): string[] => byId.get(id)?.children ?? [];
  const isLeaf = (id: string): boolean => !kidsOf(id).length;
  const below = new Map<string, number>();
  const countBelow = (id: string): number => {
    const n = isLeaf(id) ? 0 : 1 + Math.max(...kidsOf(id).map(countBelow));
    below.set(id, n);
    return n;
  };
  countBelow(rootId);
  const piles = (id: string, plan: Plan): boolean => !isLeaf(id) && below.get(id)! <= plan.pile;
  const inPile = (id: string, plan: Plan): boolean =>
    parentOf.has(id) && piles(parentOf.get(id)!, plan);
  const cardOf = (id: string, plan: Plan): TreeCard => {
    const { name, icon, note, value } = byId.get(id)!;
    return {
      id: name ?? id,
      ...(icon === undefined ? {} : { icon }),
      ...(note === undefined ? {} : { note }),
      ...(value === undefined ? {} : { value }),
      inline: inPile(id, plan) || (isLeaf(id) && plan.inline),
    };
  };
  const least = (id: string, plan: Plan): number => treeCardSize(cardOf(id, plan)).w;
  /** 縦に積む塊の幅。下の箱ほど右へ寄せるので、寄せた分を足す */
  const pileWidth = (id: string, plan: Plan): number =>
    Math.max(least(id, plan), ...kidsOf(id).map((kid) => px(R.pile.indent) + pileWidth(kid, plan)));

  const widthsOf = (plan: Plan): Map<string, number> => {
    const free = seeds.filter((seed) => !inPile(seed.id, plan)).map((seed) => seed.id);
    const leaves = free.filter(isLeaf);
    const heads = free.filter((id) => piles(id, plan));
    const spread = (w: number, more: number): number =>
      mix(w, Math.max(w, Math.min(px(R.widest + more), w * R.stretch)), plan.grow);
    const evenly = (ids: readonly string[], own: (id: string) => number, more: number) => {
      const widest = Math.max(0, ...ids.map(own));
      return new Map(ids.map((id) => [id, plan.even ? spread(widest, more) : own(id)]));
    };
    const leafW = evenly(leaves, (id) => least(id, plan), 0);
    const headW = evenly(heads, (id) => pileWidth(id, plan), R.pile.indent);
    // まとまりの箱の幅は、同じ深さでそろえる
    const rows = new Map<number, number>();
    const beside = Math.min(px(R.wideHead), Math.max(0, ...leafW.values()));
    for (const id of free)
      if (!isLeaf(id)) {
        const { depth } = byId.get(id)!;
        rows.set(depth, Math.max(rows.get(depth) ?? px(R.head), beside, least(id, plan)));
      }
    const out = new Map<string, number>();
    const visit = (id: string): void => {
      const parent = parentOf.get(id);
      out.set(
        id,
        parent !== undefined && piles(parent, plan)
          ? out.get(parent)! - px(R.pile.indent)
          : (leafW.get(id) ??
              Math.max(
                headW.get(id) ?? 0,
                plan.even || !headW.has(id) ? rows.get(byId.get(id)!.depth)! : 0,
              )),
      );
      kidsOf(id).forEach(visit);
    };
    visit(rootId);
    return out;
  };
  const between = (a: string, b: string, plan: Plan): number =>
    isLeaf(a) && isLeaf(b)
      ? mix(px(R.gap), px(R.widestGap), plan.grow)
      : mix(px(R.group), px(R.widestGroup), plan.grow);
  const spansOf = (plan: Plan, widths: ReadonlyMap<string, number>): Map<string, number> => {
    const out = new Map<string, number>();
    const visit = (id: string): number => {
      const kids = piles(id, plan) ? [] : kidsOf(id);
      const under = kids.reduce(
        (sum, kid, i) => sum + visit(kid) + (i ? between(kids[i - 1]!, kid, plan) : 0),
        0,
      );
      const wide = Math.max(widths.get(id)!, under);
      out.set(id, wide);
      return wide;
    };
    visit(rootId);
    return out;
  };
  const room = px(READER_LOOK.width - READER_LOOK.padding * 2);
  const total = (plan: Plan): number => spansOf(plan, widthsOf(plan)).get(rootId)!;
  // 横に並べる形を先に試し、収まらない時だけ下の段から順に縦に積む。どれも収まらない時は、一番狭い形で紙を広げる
  const tries: Plan[] = [
    { pile: 0, even: true, inline: true, grow: 0 },
    { pile: 0, even: true, inline: false, grow: 0 },
    ...Array.from({ length: below.get(rootId)! }, (_, i) => i + 1).flatMap((pile) =>
      [true, false].map((even) => ({ pile, even, inline: true, grow: 0 })),
    ),
  ];
  const fits = tries.find((plan) => total(plan) <= room);
  let plan = fits ?? tries.reduce((a, b) => (total(b) < total(a) ? b : a));
  if (fits) {
    let low = 0;
    let high = 1;
    for (let i = 0; i < 12; i++) {
      const grow = i ? (low + high) / 2 : 1;
      if (total({ ...fits, grow }) <= room) low = grow;
      else high = grow;
    }
    plan = { ...fits, grow: low };
  }

  const widths = widthsOf(plan);
  const span = spansOf(plan, widths);
  const width = span.get(rootId)!;
  const cards = new Map(seeds.map(({ id }) => [id, cardOf(id, plan)]));
  const heights = new Map(seeds.map(({ id }) => [id, treeCardSize(cards.get(id)!).h]));
  const rows: number[] = [];
  for (const { id, depth } of seeds)
    if (!inPile(id, plan)) rows[depth] = Math.max(rows[depth] ?? 0, heights.get(id)!);
  rows[0] = Math.max(rows[0] ?? 0, headRoom);
  const topOf = (depth: number): number =>
    px(READER_LOOK.artworkTop) + rows.slice(0, depth).reduce((sum, h) => sum + h + px(R.row), 0);

  const rects = new Map<string, Rect>();
  const wires = new Map<string, Point[]>();
  /** 置き終えた箱の下へ、子を縦に積む。親の左から下りる線でつなぎ、積み終えた高さを返す */
  const pileUnder = (id: string, lead = px(R.pile.lead)): number => {
    const head = rects.get(id)!;
    const rail = head.x + px(R.pile.rail);
    let y = head.y + head.h + lead;
    for (const kid of kidsOf(id)) {
      const h = heights.get(kid)!;
      const x = head.x + px(R.pile.indent);
      rects.set(kid, { x, y, w: widths.get(kid)!, h });
      wires.set(kid, [
        [x, y + h / 2],
        [rail, y + h / 2],
        [rail, head.y + head.h],
      ]);
      y = pileUnder(kid) + px(R.pile.gap);
    }
    return isLeaf(id) ? head.y + head.h : y - px(R.pile.gap);
  };
  const place = (id: string, left: number): number => {
    const seed = byId.get(id)!;
    const wide = span.get(id)!;
    const w = widths.get(id)!;
    const top = topOf(seed.depth);
    // 1段目だけは、並べる `box` の分だけ高い事がある
    const h = seed.depth ? rows[seed.depth]! : heights.get(id)!;
    const y = top + (rows[seed.depth]! - h) / 2;
    if (piles(id, plan)) {
      const x = left + (wide - w) / 2;
      rects.set(id, { x, y, w, h });
      // 隣に同じ深さの段が在る時は、積み始める高さをその段にそろえる
      const next = rows[seed.depth + 1] === undefined ? undefined : topOf(seed.depth + 1);
      pileUnder(id, next === undefined ? undefined : next - y - h);
      return x + w / 2;
    }
    const kids = seed.children;
    const under = kids.reduce(
      (sum, kid, i) => sum + span.get(kid)! + (i ? between(kids[i - 1]!, kid, plan) : 0),
      0,
    );
    let at = left + (wide - under) / 2;
    const xs = kids.map((kid, i) => {
      if (i) at += between(kids[i - 1]!, kid, plan);
      const x = place(kid, at);
      at += span.get(kid)!;
      return x;
    });
    const half = Math.floor(kids.length / 2);
    const wanted = !kids.length
      ? left + wide / 2
      : kids.length % 2
        ? xs[half]!
        : (xs[0]! + xs.at(-1)!) / 2;
    const cx = Math.min(Math.max(wanted, left + w / 2), left + wide - w / 2);
    rects.set(id, { x: cx - w / 2, y, w, h });
    const mid = top + rows[seed.depth]! + px(R.row) / 2;
    kids.forEach((kid, i) =>
      wires.set(
        kid,
        Math.abs(xs[i]! - cx) < 0.01
          ? [
              [cx, topOf(seed.depth + 1)],
              [cx, y + h],
            ]
          : [
              [xs[i]!, topOf(seed.depth + 1)],
              [xs[i]!, mid],
              [cx, mid],
              [cx, y + h],
            ],
      ),
    );
    return cx;
  };
  place(rootId, Math.max(px(READER_LOOK.padding), px(READER_LOOK.width) / 2 - width / 2));
  return { rects, cards, wires, width };
}
