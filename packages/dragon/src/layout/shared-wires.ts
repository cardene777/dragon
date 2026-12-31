import type { Point } from "./scene";

/** 線の1切れ。`key` は指す項目 */
export interface Strand {
  key: string;
  points: Point[];
  pairs: string[];
}

/** 折れ目だけを残す */
export const wireCorners = (points: readonly Point[]): Point[] =>
  points.filter((p, i) => {
    const a = points[i - 1];
    const b = points[i + 1];
    if (a && a[0] === p[0] && a[1] === p[1]) return false;
    return !(a && b && ((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1])));
  });

/** 同じ項目を指す線の組を、分かれ目で切る。重なる所は1切れだけ出す */
export function piecesOf(net: string, paths: { points: Point[]; pair: string }[]): Strand[] {
  const corners = paths.flatMap(({ points }) => points);
  const id = (p: Point): string => p.map((v) => v.toFixed(2)).join(",");
  const cuts = paths.map(({ points }) =>
    points.flatMap((p, i): Point[] => {
      const q = points[i + 1];
      if (!q) return [p];
      const on = corners.filter((c) =>
        Math.abs(p[0] - q[0]) < 0.01
          ? Math.abs(c[0] - p[0]) < 0.01 && (c[1] - p[1]) * (c[1] - q[1]) < 0
          : Math.abs(c[1] - p[1]) < 0.01 && (c[0] - p[0]) * (c[0] - q[0]) < 0,
      );
      const far = (c: Point): number => Math.abs(c[0] - p[0]) + Math.abs(c[1] - p[1]);
      return [p, ...on.sort((a, b) => far(a) - far(b))].filter(
        (c, k, all) => !k || id(c) !== id(all[k - 1]!),
      );
    }),
  );
  const through = new Map<string, string[]>();
  cuts.forEach((points, i) =>
    points.slice(1).forEach((q, k) => {
      const key = `${id(points[k]!)}|${id(q)}`;
      through.set(key, [...(through.get(key) ?? []), paths[i]!.pair]);
    }),
  );
  const out: Strand[] = [];
  const drawn = new Set<string>();
  for (const points of cuts) {
    let run: Strand | undefined;
    points.slice(1).forEach((q, k) => {
      const p = points[k]!;
      const key = `${id(p)}|${id(q)}`;
      const pairs = through.get(key)!;
      if (drawn.has(key)) {
        run = undefined;
        return;
      }
      drawn.add(key);
      if (run && run.pairs.join() === pairs.join()) run.points.push(q);
      else out.push((run = { key: net, points: [p, q], pairs }));
    });
  }
  return out.map((piece) => ({ ...piece, points: wireCorners(piece.points) }));
}

/** 同じ項目を指す線が分かれる所。3切れ以上の端が集まる */
export function forksOf(strands: readonly Strand[]): { at: Point; key: string; pairs: string[] }[] {
  const ends = new Map<string, { at: Point; key: string; pairs: string[]; count: number }>();
  for (const { key, points, pairs } of strands)
    for (const at of [points[0]!, points.at(-1)!]) {
      const id = `${key}|${at.map((v) => v.toFixed(1)).join()}`;
      const seen = ends.get(id) ?? { at, key, pairs: [], count: 0 };
      seen.count++;
      seen.pairs = [...new Set([...seen.pairs, ...pairs])];
      ends.set(id, seen);
    }
  return [...ends.values()].filter(({ count }) => count > 2);
}
