/**
 * 手書き風の表どうしの関係の図の、線の見分け。
 *
 * 違う項目を指す線が交わる所は、横の線が縦の線を小さな弧で飛び越える。同じ項目を指す線が分かれる所には点を打つ。
 * 交わる線と、すぐ隣を並んで通る線は、違う色にする。
 */
import type { Strand } from "../shared-wires";
import type { Point } from "../scene";
import type { ColorKey } from "../../look/values";

interface Run {
  key: string;
  strand: number;
  /** 切れの中の何番目の区間か */
  at: number;
  a: Point;
  b: Point;
}

const EVEN = 0.01;

const runsOf = (strands: readonly Strand[]): Run[] =>
  strands.flatMap(({ key, points }, strand) =>
    points.slice(1).map((b, at) => ({ key, strand, at, a: points[at]!, b })),
  );

const flat = ({ a, b }: Run): boolean => Math.abs(a[1] - b[1]) < EVEN;
const between = (v: number, a: number, b: number): boolean =>
  v > Math.min(a, b) + EVEN && v < Math.max(a, b) - EVEN;

export interface Crossing {
  over: Run;
  under: Run;
  x: number;
}

/** 違う項目を指す線の交わり。`under` が縦の線、`over` が弧で飛び越える横の線 */
export function crossingsOf(strands: readonly Strand[]): Crossing[] {
  const runs = runsOf(strands);
  const across = runs.filter(flat);
  const down = runs.filter((run) => !flat(run));
  return across.flatMap((over) =>
    down.flatMap((under) =>
      over.key !== under.key &&
      between(under.a[0], over.a[0], over.b[0]) &&
      between(over.a[1], under.a[1], under.b[1])
        ? [{ over, under, x: under.a[0] }]
        : [],
    ),
  );
}

/** 交わる所の前後 `half` を弧に空けて、切れを分ける */
export function broken(
  strand: Strand,
  index: number,
  crossings: readonly Crossing[],
  half: number,
): Point[][] {
  const out: Point[][] = [[strand.points[0]!]];
  strand.points.slice(1).forEach((b, at) => {
    const a = strand.points[at]!;
    const way = b[0] > a[0] ? 1 : -1;
    crossings
      .filter(({ over }) => over.strand === index && over.at === at)
      .map(({ x }) => x)
      .sort((p, q) => (p - q) * way)
      .forEach((x) => {
        out.at(-1)!.push([x - half * way, a[1]]);
        out.push([[x + half * way, a[1]]]);
      });
    out.at(-1)!.push(b);
  });
  return out;
}

/** 混ざって見える項目の組。交わるか、`near` より近くを並んで通る */
function mixed(strands: readonly Strand[], crossings: readonly Crossing[], near: number) {
  const pairs = new Map<string, Set<string>>();
  const add = (a: string, b: string): void => {
    pairs.set(a, (pairs.get(a) ?? new Set()).add(b));
    pairs.set(b, (pairs.get(b) ?? new Set()).add(a));
  };
  for (const { over, under } of crossings) add(over.key, under.key);
  const down = runsOf(strands).filter((run) => !flat(run));
  down.forEach((p, i) => {
    for (const q of down.slice(i + 1)) {
      if (p.key === q.key || Math.abs(p.a[0] - q.a[0]) > near) continue;
      const low = Math.max(Math.min(p.a[1], p.b[1]), Math.min(q.a[1], q.b[1]));
      const high = Math.min(Math.max(p.a[1], p.b[1]), Math.max(q.a[1], q.b[1]));
      if (high > low - near) add(p.key, q.key);
    }
  });
  return pairs;
}

/**
 * 項目ごとの線の色。鍵を持つ表の色 `own` をそのまま使い、混ざって見える相手と同じ色になる時だけ、一番使っていない色へ替える。空いた色が無い時は墨の色。
 * 線の多い項目ほど先に選ぶ
 */
export function lineColors(
  strands: readonly Strand[],
  crossings: readonly Crossing[],
  own: ReadonlyMap<string, ColorKey>,
  palette: readonly ColorKey[],
  near: number,
): Map<string, ColorKey> {
  const beside = mixed(strands, crossings, near);
  const weight = (key: string): number =>
    new Set(strands.flatMap((one) => (one.key === key ? one.pairs : []))).size;
  const out = new Map<string, ColorKey>();
  for (const key of [...own.keys()].sort((a, b) => weight(b) - weight(a))) {
    const taken = new Set([...(beside.get(key) ?? [])].map((other) => out.get(other)));
    const first = own.get(key)!;
    const used = (color: ColorKey): number => [...out.values()].filter((one) => one === color).length;
    const free = palette.filter((color) => !taken.has(color)).sort((a, b) => used(a) - used(b));
    out.set(key, taken.has(first) ? (free[0] ?? "slate") : first);
  }
  return out;
}
