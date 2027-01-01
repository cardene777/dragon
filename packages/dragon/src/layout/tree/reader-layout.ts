/**
 * 手書き風の木の箱と線を組む。
 *
 * 箱の席は `reader-seats.ts`、箱の中身は `reader-box.ts` が持つ。ここは色と、線の切れを決める。
 *
 * 色は2通り。値を持つ箱が無い木は、根の子ごとに色を配り、下の箱と線が継ぐ。まとまりの箱は塗り、葉は縁だけに色を付ける。
 * 値を持つ木は、上へ通った箱と線だけを緑にし、途中で使った値の箱を黄にする。書いた `color` はどちらでも先に使う。
 *
 * 同じ親へ上がる線は途中から1本になるので、分かれ目で切り、どの線が通るかを1切れごとに持つ。
 */
import { readerUnit as px } from "../../blocks/box/reader";
import { forksOf, piecesOf } from "../shared-wires";
import type { Layout, Point } from "../scene";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { ColorKey } from "../../look/values";
import type { NotationLang } from "../../words";
import type { TreeInside } from "./reader-box";
import { treeInside } from "./reader-box";
import { type Seed, seatTree } from "./reader-seats";
import type { Grown, TreeLink, TreePlaced } from "../../kinds/tree/layout";

const R = READER_LOOK.tree;

/** 箱の塗り方。`fill` は色で塗り、`line` は縁だけに色を付け、`plain` は色を付けない */
export type TreeTone = "fill" | "line" | "plain";

export interface TreeReaderBox extends TreeInside {
  tone: TreeTone;
}

export interface TreePiece {
  points: Point[];
  /** この切れを通る線。`<子>><親>` */
  pairs: string[];
  color: ColorKey;
  width: number;
}

export interface TreeJoint {
  at: Point;
  pairs: string[];
  color: ColorKey;
  r: number;
}

/** 上へ通った道。`climbed` は上へ通った線の子、`reached` は途中で使った値の箱、`winners` は箱へ上がって来た物の名前 */
export interface TreePath {
  winners: ReadonlyMap<string, string>;
  climbed: ReadonlySet<string>;
  reached: ReadonlySet<string>;
}

export interface TreeArt {
  nodes: TreePlaced[];
  links: TreeLink[];
  pieces: TreePiece[];
  joints: TreeJoint[];
  width: number;
}

export function readerTree(
  grown: readonly Grown[],
  parents: ReadonlyMap<string, string>,
  depth: ReadonlyMap<string, number>,
  rootId: string,
  path: TreePath,
  headRoom: number,
): TreeArt {
  const within = new Set<string>([rootId]);
  for (const id of within)
    for (const kid of grown.find((g) => g.id === id)?.children ?? []) within.add(kid);
  const inTree = grown.filter((g) => within.has(g.id));
  const seeds = inTree.map((g): Seed => {
    const value = g.hash ?? path.winners.get(g.id);
    return {
      id: g.id,
      ...(g.name === undefined ? {} : { name: g.name }),
      children: g.children,
      depth: depth.get(g.id)!,
      ...(g.icon ? { icon: g.icon } : {}),
      ...(g.note ? { note: g.note } : {}),
      ...(value === undefined ? {} : { value }),
    };
  });
  const valued = seeds.some((seed) => seed.value !== undefined);
  const seats = seatTree(seeds, rootId, headRoom);
  const byId = new Map(inTree.map((g) => [g.id, g]));

  // 色。根の子に書いた順に配り、下へ継ぐ
  const own = (id: string): ColorKey | undefined => paintColorOf(byId.get(id)?.color);
  const colors = new Map<string, ColorKey>();
  const first = byId.get(rootId)?.children ?? [];
  const taken = new Set(first.flatMap((id) => own(id) ?? []));
  const palette = READER_LOOK.mind.branches;
  const free = palette.filter((color) => !taken.has(color));
  const deal = free.length ? free : palette;
  let dealt = 0;
  const paint = (id: string, from: ColorKey): void => {
    const color = own(id) ?? from;
    colors.set(id, color);
    for (const kid of byId.get(id)?.children ?? []) paint(kid, color);
  };
  for (const id of first) paint(id, own(id) ?? (valued ? "slate" : deal[dealt++ % deal.length]!));
  colors.set(rootId, own(rootId) ?? "blue");

  const lookOf = (g: Grown): { color: ColorKey; tone: TreeTone } => {
    if (g.id === rootId || g.main) return { color: own(g.id) ?? "blue", tone: "fill" };
    if (own(g.id) === undefined && path.climbed.has(g.id)) return { color: "blue", tone: "fill" };
    if (own(g.id) === undefined && path.reached.has(g.id)) return { color: "amber", tone: "fill" };
    const color = colors.get(g.id)!;
    if (color === "slate") return { color, tone: "plain" };
    return { color, tone: g.children.length || g.color ? "fill" : "line" };
  };

  const nodes = inTree.map((g): TreePlaced => {
    const rect = seats.rects.get(g.id)!;
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const inside = treeInside(seats.cards.get(g.id)!, cx, cy);
    const look = lookOf(g);
    const parent = parents.get(g.id);
    return {
      id: g.id,
      ...(g.name === undefined ? {} : { name: g.name }),
      kind: g.kind,
      depth: depth.get(g.id)!,
      ...(parent === undefined ? {} : { parent }),
      children: g.children,
      step: g.step,
      event: g.event,
      ...(g.hash === undefined ? {} : { hash: g.hash }),
      root: g.id === rootId,
      ...(g.icon ? { icon: g.icon } : {}),
      ...(g.main ? { main: true as const } : {}),
      ...rect,
      cx,
      cy,
      color: look.color,
      lines: inside.texts.map((line) => line.text),
      baselines: inside.texts.map((line) => line.y),
      styles: inside.texts.map((line) => line.style),
      reader: { ...inside, tone: look.tone },
    };
  });

  const links = inTree.flatMap((g) =>
    g.children.map((id): TreeLink => {
      const child = byId.get(id)!;
      const later =
        child.step > g.step || (child.step === g.step && child.event > g.event) ? child : g;
      return {
        from: id,
        to: g.id,
        step: later.step,
        event: later.event,
        points: seats.wires.get(id)!,
      };
    }),
  );
  const pieces: TreePiece[] = [];
  const joints: TreeJoint[] = [];
  for (const g of inTree) {
    const pairOf = (id: string): string => `${id}>${g.id}`;
    const strands = piecesOf(
      g.id,
      links.filter((l) => l.to === g.id).map((l) => ({ points: l.points, pair: pairOf(l.from) })),
    );
    const climbed = new Set(g.children.filter((id) => path.climbed.has(id)).map(pairOf));
    const used = new Set(g.children.filter((id) => path.reached.has(id)).map(pairOf));
    const wire = (pairs: readonly string[]): { color: ColorKey; width: number } => {
      if (pairs.some((pair) => climbed.has(pair)))
        return { color: "blue", width: READER_LOOK.treeTrail.stroke };
      if (pairs.some((pair) => used.has(pair))) return { color: "amber", width: R.trunk };
      return g.id === rootId
        ? { color: "slate", width: R.trunk }
        : { color: colors.get(g.id)!, width: R.twig };
    };
    for (const { points, pairs } of strands) pieces.push({ points, pairs, ...wire(pairs) });
    for (const { at, pairs } of forksOf(strands)) {
      const { color, width } = wire(pairs);
      joints.push({ at, pairs, color, r: px(width) / 2 });
    }
  }
  // 上へ通った線を、ほかの線の上に描く
  pieces.sort((a, b) => a.width - b.width);
  return { nodes, links, pieces, joints, width: seats.width };
}

/** 右上の見分け方。帯 (`strip`) の題が在れば、その言葉を道の名前に使う */
export function pathLegend(
  path: TreePath,
  title: string | undefined,
  lang: NotationLang,
): NonNullable<Layout["wireLegend"]> {
  const ja = lang === "ja";
  return [
    ...(path.climbed.size
      ? [
          {
            label: title
              ? ja
                ? `${title}の道`
                : `${title} path`
              : ja
                ? "通った道"
                : "The path taken",
            color: "blue" as const,
            width: READER_LOOK.treeTrail.stroke,
          },
        ]
      : []),
    ...(path.reached.size
      ? [{ label: ja ? "途中で使った値" : "Values used on the way", swatch: "amber" as const }]
      : []),
  ];
}
