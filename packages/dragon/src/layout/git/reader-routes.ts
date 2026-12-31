/**
 * 手書き風の枝分かれの図の、帯をまたぐ線の道。
 *
 * 分かれる線 (`fork`) は、親の丸から縦に出て、枝の高さを横へ進み、枝の最初の commit に入る。
 * 取り込みと写しの線 (`along`) は、元の枝の高さを横へ進み、着く commit の丸へ縦に入る。
 * 元の枝の線がその先へ続く時は、下の枝のすぐ上の道 (`channel`) を通す。
 */
import { readerUnit } from "../../blocks/box/reader";
import { READER_LOOK } from "../../look/typography";
import type { Made, Walked } from "../../kinds/git/layout";

/** 丸の上か下。`-1` が上、`1` が下 */
export type Side = -1 | 1;

/** `out` は親の丸のどちら側から出るか、`into` は子の丸のどちら側へ入るか。横から付く時は 0 */
export interface Route {
  link: Walked["links"][number];
  a: Made;
  b: Made;
  way: "fork" | "along" | "channel";
  out: Side | 0;
  into: Side | 0;
}

export const rowOf = (walked: Walked, id: string): number =>
  Math.max(0, walked.branches.indexOf(id));

/** 下の側の帯 */
export const lowerRow = (walked: Walked, { a, b }: Route): number =>
  Math.max(rowOf(walked, a.branch), rowOf(walked, b.branch));

/** 帯をまたぐ線と、同じ帯で途中の丸を避ける線の道。 */
export function routesOf(walked: Walked): Route[] {
  const byId = new Map(walked.made.map((c) => [c.id, c]));
  const index = new Map(walked.made.map((c, i) => [c.id, i]));
  // 元の枝の高さを横へ使う線は、commit ごとに1本だけにする
  const used = new Set<string>();
  return walked.links.flatMap((link): Route[] => {
    const a = byId.get(link.from);
    const b = byId.get(link.to);
    if (link.kind === "branch" || !a || !b) return [];
    const from = index.get(a.id) ?? 0;
    const to = index.get(b.id) ?? 0;
    const between = walked.made.slice(from + 1, to).some((c) => c.branch === a.branch);
    if (a.branch === b.branch) {
      const sharesParent =
        link.kind === "copy" &&
        walked.links.some((one) => one.kind === "parent" && one.from === a.id && one.to === b.id);
      return between || sharesParent ? [{ link, a, b, way: "channel", out: -1, into: -1 }] : [];
    }
    const down: Side = rowOf(walked, b.branch) > rowOf(walked, a.branch) ? 1 : -1;
    const starts = !walked.made.slice(0, to).some((c) => c.branch === b.branch);
    if (link.kind === "parent" && starts) return [{ link, a, b, way: "fork", out: down, into: 0 }];
    // 元の枝の高さに、続きの commit か、先に出る線が在るか
    const taken =
      between ||
      walked.links.some(
        (one) =>
          one !== link &&
          one.from === a.id &&
          (byId.get(one.to)?.branch === a.branch ||
            (link.kind === "copy" && one.kind === "parent")),
      );
    const free = !taken && !used.has(a.id);
    if (free) used.add(a.id);
    return !free
      ? [{ link, a, b, way: "channel", out: down, into: -down as Side }]
      : [{ link, a, b, way: "along", out: 0, into: -down as Side }];
  });
}

/**
 * 丸の同じ側に2本付く時に、真ん中から左右へ分ける長さ。入る線が左、出る線が右で、遠い枝へ出る線ほど左。
 * 1本だけの線は丸の真ん中に付ける。`busy` は線の付く丸の側
 */
export function portsOf(walked: Walked, routes: Route[]) {
  const sides = new Map<string, { key: string; order: number }[]>();
  const add = (id: string, side: Side | 0, key: string, order: number): void => {
    if (!side) return;
    const at = `${id}\n${side}`;
    sides.set(at, [...(sides.get(at) ?? []), { key, order }]);
  };
  for (const [i, { a, b, out, into }] of routes.entries()) {
    add(a.id, out, `${i}:out`, 1000 - Math.abs(rowOf(walked, a.branch) - rowOf(walked, b.branch)));
    add(b.id, into, `${i}:into`, 0);
  }
  const shift = new Map<string, number>();
  for (const list of sides.values())
    [...list]
      .sort((x, y) => x.order - y.order)
      .forEach(({ key }, k) =>
        shift.set(key, (k - (list.length - 1) / 2) * readerUnit(READER_LOOK.git.port)),
      );
  return { shift, busy: new Set(sides.keys()) };
}

/**
 * 最後の段の枝の札。自分の枝の外を指す札が在る commit だけに出す。
 * 枝の名前は帯の左に在るので、枝の先を指すだけの札は同じ事を2度言う
 */
export function refsOn(walked: Walked): Map<string, string[]> {
  const branchOf = new Map(walked.made.map((c) => [c.id, c.branch]));
  const at = new Map<string, string[]>();
  for (const ref of walked.refs) {
    const commit = ref.at.at(-1);
    if (!commit || !walked.branches.includes(ref.name)) continue;
    at.set(commit, [...(at.get(commit) ?? []), ref.name]);
  }
  for (const [commit, names] of at)
    if (names.every((name) => name === branchOf.get(commit))) at.delete(commit);
  return at;
}
