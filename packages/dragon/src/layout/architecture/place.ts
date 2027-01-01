/** Deterministic placement of related boxes, with shared routing costs across groups. */
import { GRID_PLACEMENT as W } from "../../look/grid-placement";
import type { Point } from "../scene";

type Segment = [Point, Point];
type Pair = [string, string];
type Mode = "rows" | "cols";
type Cells = Record<string, Point>;
type Group = { id: string; nodes: string[]; outside?: true };
type Option = { depth: number; cells: Point[]; own: number };
type Placement = { score: number; mode: Mode; order: string[]; cells: Cells; wide: number };
export type GridPlacement = Placement & { lines: { pair: Pair; path: Point[] }[] };
const KEEP = W.shortlist;

// n個の箱を cols×rows のマスへ置く全部の形 (多い時は端から順に絞る)
const layouts = (n: number, cols: number, rows: number, limit: number): number[][] => {
  const out: number[][] = [],
    used = new Set<number>(),
    cur: number[] = [];
  const go = () => {
    if (out.length >= limit) return;
    if (cur.length === n) {
      out.push(cur.map((c) => c));
      return;
    }
    for (let c = 0; c < cols * rows; c++)
      if (!used.has(c)) {
        used.add(c);
        cur.push(c);
        go();
        cur.pop();
        used.delete(c);
      }
  };
  go();
  return out;
};

// 2つのマスを結ぶ折れ線の候補。真っすぐ、1回折れ、2回折れ (間の通り道を使う)
const routes = ([ax, ay]: Point, [bx, by]: Point): Point[][] => {
  if (ax === bx || ay === by)
    return [
      [
        [ax, ay],
        [bx, by],
      ],
    ];
  const mx = ax + Math.sign(bx - ax) * 0.5,
    nx = bx - Math.sign(bx - ax) * 0.5,
    my = ay + Math.sign(by - ay) * 0.5,
    ny = by - Math.sign(by - ay) * 0.5;
  return [
    [
      [ax, ay],
      [bx, ay],
      [bx, by],
    ],
    [
      [ax, ay],
      [ax, by],
      [bx, by],
    ],
    [
      [ax, ay],
      [mx, ay],
      [mx, by],
      [bx, by],
    ],
    [
      [ax, ay],
      [nx, ay],
      [nx, by],
      [bx, by],
    ],
    [
      [ax, ay],
      [ax, my],
      [bx, my],
      [bx, by],
    ],
    [
      [ax, ay],
      [ax, ny],
      [bx, ny],
      [bx, by],
    ],
  ];
};
const segs = (p: Point[]): Segment[] => p.slice(1).map((q, i) => [p[i]!, q]);
const on = ([a, b]: Segment, [x, y]: Point) =>
  a[0] === b[0]
    ? x === a[0] && y > Math.min(a[1], b[1]) && y < Math.max(a[1], b[1])
    : y === a[1] && x > Math.min(a[0], b[0]) && x < Math.max(a[0], b[0]);
const hits = (s: Segment, t: Segment) => {
  const [a, b] = s,
    [c, d] = t,
    sv = a[0] === b[0],
    tv = c[0] === d[0];
  if (sv === tv) {
    const k = sv ? 0 : 1,
      o = sv ? 1 : 0;
    if (a[k] !== c[k]) return 0;
    const lo = Math.max(Math.min(a[o], b[o]), Math.min(c[o], d[o])),
      hi = Math.min(Math.max(a[o], b[o]), Math.max(c[o], d[o]));
    return hi - lo > 0.01 ? 2 : 0;
  }
  const v = sv ? s : t,
    h = sv ? t : s;
  return v[0][0] > Math.min(h[0][0], h[1][0]) &&
    v[0][0] < Math.max(h[0][0], h[1][0]) &&
    h[0][1] > Math.min(v[0][1], v[1][1]) &&
    h[0][1] < Math.max(v[0][1], v[1][1])
    ? 1
    : 0;
};

const scoreOf = (
  cells: Cells,
  pairs: Pair[],
  size: number,
  stop: number,
  keep?: GridPlacement["lines"],
) => {
  const at = Object.values(cells);
  const laid: { p: Pair; g: Segment[] }[] = [];
  let s = size;
  // 近い相手から順に線を引き、置いた線を避ける
  const list = pairs
    .map((p) => [p, cells[p[0]]!, cells[p[1]]!] as const)
    .sort(
      (a, b) =>
        Math.abs(a[1][0] - a[2][0]) +
        Math.abs(a[1][1] - a[2][1]) -
        (Math.abs(b[1][0] - b[2][0]) + Math.abs(b[1][1] - b[2][1])),
    );
  for (const [p, a, b] of list) {
    let best = Infinity,
      pick: Segment[] = [];
    for (const r of routes(a, b)) {
      const g = segs(r);
      const len = g.reduce((n, [u, v]) => n + Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]), 0);
      let c = (g.length - 1) * W.bend + len * W.len + Math.max(0, len - 1) * W.far;
      for (const x of g) {
        for (const q of at) if (on(x, q)) c += W.through;
        // 折れる角が、ほかの箱の上に来る時も通り抜けと同じ
      }
      for (const q of r.slice(1, -1))
        if (at.some((z) => z[0] === q[0] && z[1] === q[1])) c += W.through;
      for (const l of laid) {
        const near = l.p[0] === p[0] || l.p[1] === p[1] || l.p[0] === p[1] || l.p[1] === p[0];
        for (const x of g)
          for (const y of l.g) {
            const h = hits(x, y);
            if (h === 1) c += W.cross;
            if (h === 2) c += near ? W.share / 3 : W.share;
          }
      }
      if (c < best) {
        best = c;
        pick = g;
      }
    }
    // 流れは左から右、上から下が読みやすい
    if (b[0] < a[0] && b[1] <= a[1]) best += W.back;
    if (b[0] === a[0] && b[1] < a[1]) best += W.back;
    laid.push({ p, g: pick });
    s += best;
    if (s >= stop) return Infinity;
  }
  if (keep)
    keep.push(...laid.map((l) => ({ pair: l.p, path: [l.g[0]![0], ...l.g.map((x) => x[1])] })));
  return s;
};

const solve = (groups: Group[], pairs: Pair[], mode: Mode, wide: number): Placement | undefined => {
  // rows … 囲みを上から下へ積み、横に wide 列。cols … 囲みを左から右へ並べ、縦に wide 段
  const search =
    groups.length > W.externalGroupThreshold && groups.some((group) => group.outside)
      ? wide === 4
        ? W.bandSearch.wide
        : W.bandSearch.narrow
      : { permutations: W.permutations, shortlist: KEEP };
  const opts = groups.map((g) => {
    const n = g.nodes.length,
      out: Option[] = [];
    for (let depth = 1; depth <= 3; depth++) {
      if (depth * wide < n) continue;
      if (depth > 1 && depth * wide > n + wide + 1) break;
      for (const l of layouts(
        n,
        mode === "rows" ? wide : depth,
        mode === "rows" ? depth : wide,
        search.permutations,
      )) {
        const cols = mode === "rows" ? wide : depth;
        const cells = l.map((c): Point => [c % cols, Math.floor(c / cols)]);
        const k = mode === "rows" ? 1 : 0,
          used = new Set(cells.map((c) => c[k]));
        if (used.size === depth) out.push({ depth, cells, own: 0 });
      }
      if (n <= wide && depth === 1 && n < 3) break;
    }
    const mine = pairs.filter(([a, b]) => g.nodes.includes(a) && g.nodes.includes(b));
    for (const o of out)
      o.own =
        scoreOf(Object.fromEntries(g.nodes.map((id, j) => [id, o.cells[j]!])), mine, 0, Infinity) +
        o.depth * (mode === "rows" ? 1 : 0.4) * W.size * 2;
    return out.sort((a, b) => a.own - b.own).slice(0, search.shortlist);
  });
  if (opts.some((options) => !options.length)) return;
  const build = (order: number[], pick: number[]) => {
    const cells: Cells = Object.create(null);
    let base = 0;
    for (const i of order) {
      const o = opts[i]![pick[i]!]!;
      groups[i]!.nodes.forEach((id, j) => {
        cells[id] =
          mode === "rows"
            ? [o.cells[j]![0], o.cells[j]![1] + base]
            : [o.cells[j]![0] + base, o.cells[j]![1]];
      });
      base += o.depth;
    }
    return { cells, base };
  };
  const cost = (order: number[], pick: number[], stop = Infinity) => {
    const { cells, base } = build(order, pick);
    if (mode === "cols" && base > 4) return Infinity;
    const slots = base * wide,
      n = Object.keys(cells).length;
    return scoreOf(
      cells,
      pairs,
      base * (mode === "rows" ? 1 : 0.4) * W.size * 2 +
        (mode === "cols" ? wide * W.size * 2 : 0) +
        (slots - n) * W.hole,
      stop,
    );
  };
  // 囲みの順は、書いた順と、線の向きから出した順の2つから始める
  const orders = [groups.map((_, i) => i)];
  const rank = new Map<number, number>();
  groups.forEach((g, i) => {
    const first = pairs.findIndex(([a, b]) => g.nodes.includes(a) || g.nodes.includes(b));
    rank.set(i, first < 0 ? 99 : first);
  });
  const other = [...orders[0]!].sort((a, b) => rank.get(a)! - rank.get(b)!);
  if (other.some((v, i) => v !== i)) orders.push(other);
  let best: Placement | undefined;
  for (const order of orders) {
    for (const start of [0, 0.15, 0.4]) {
      const pick = opts.map((o) => Math.floor(o.length * start) % o.length);
      let now = cost(order, pick);
      for (let round = 0; round < 8; round++) {
        let moved = false;
        for (let i = 0; i < groups.length; i++) {
          let bi = pick[i]!;
          for (let k = 0; k < opts[i]!.length && opts[i]![k]!.own < now; k++) {
            const old = pick[i]!;
            pick[i] = k;
            const c = cost(order, pick, now);
            if (c < now - 1e-9) {
              now = c;
              bi = k;
              moved = true;
            }
            pick[i] = old;
          }
          pick[i] = bi;
        }
        // 2つの囲みを一緒に左右へ動かさないと抜けられない所は、列の入れ替えで抜ける
        if (!moved) break;
      }
      if (now < (best?.score ?? Infinity) - 1e-9)
        best = {
          score: now,
          mode,
          order: order.map((i) => groups[i]!.id),
          cells: build(order, pick).cells,
          wide,
        };
    }
  }
  return best;
};

export function placeGrid(
  groups: Group[],
  edges: Pair[],
  only?: Mode,
  columns?: number,
): GridPlacement | undefined {
  groups = groups.filter((group) => group.nodes.length);
  const seen = new Set<string>();
  const pairs: Pair[] = [];
  const known = new Set(groups.flatMap((group) => group.nodes));
  for (const [from, to] of edges) {
    const key = JSON.stringify([from, to].sort());
    if (from === to || !known.has(from) || !known.has(to) || seen.has(key)) continue;
    seen.add(key);
    pairs.push([from, to]);
  }
  let best: Placement | undefined;
  let bestScore = Infinity;
  const containsOutside = groups.some((group) => group.outside);
  const modes = ["rows", "cols"] as const;
  for (const mode of modes) {
    if ((only && only !== mode) || (mode === "cols" && groups.length > 4)) continue;
    for (const wide of columns === undefined ? [2, 3, 4] : [columns]) {
      const result = solve(groups, pairs, mode, wide);
      if (!result) continue;
      if (mode === "cols") result.score *= W.columnsBias;
      const rows = Math.max(...Object.values(result.cells).map(([, row]) => row)) + 1;
      const height =
        rows * W.box.height +
        (rows - 1) * W.stage.rowGap +
        groups.filter((group) => !group.outside).length * W.stage.header;
      const aspect = containsOutside ? Math.max(0, height / W.stage.width - W.readableAspect) : 0;
      const score = result.score + aspect * W.aspectCost;
      if (score < bestScore - 1e-9) {
        best = result;
        bestScore = score;
      }
    }
  }
  if (!best) return;
  const bandRows = groups.flatMap((group) => {
    if (group.outside) return [];
    const rows = group.nodes.map((id) => best.cells[id]![1]);
    return [[Math.min(...rows), Math.max(...rows)] as const];
  });
  const occupied = (point: Point) =>
    Object.values(best.cells).some(([col, row]) => col === point[0] && row === point[1]);
  if (best.mode === "rows")
    for (const group of groups.filter((group) => group.outside)) {
      for (const id of group.nodes) {
        const linked = pairs.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []));
        const saved = best.cells[id]!;
        if (linked.some((peer) => best.cells[peer]![1] === saved[1])) continue;
        const available = linked.flatMap((peer) => {
          const [col, row] = best.cells[peer]!;
          if (bandRows.some(([top, bottom]) => row >= top && row <= bottom)) return [];
          return Array.from({ length: best.wide }, (_, c): Point => [c, row])
            .filter((point) => !occupied(point))
            .sort((a, b) => Math.abs(a[0] - col) - Math.abs(b[0] - col));
        });
        let lowest = Infinity;
        let at = saved;
        for (const point of available) {
          best.cells[id] = point;
          const cost = scoreOf(best.cells, pairs, 0, lowest);
          if (cost < lowest) {
            lowest = cost;
            at = point;
          }
        }
        best.cells[id] = at;
      }
    }
  const lines: GridPlacement["lines"] = [];
  scoreOf(best.cells, pairs, 0, Infinity, lines);
  return { ...best, lines };
}

/** Connected cells without region boundaries. The same cost discourages blocked or shared wires. */
export function placeUngrouped(ids: string[], pairs: Pair[], columns: number): Cells {
  const slots = Array.from({ length: Math.ceil(ids.length / columns) * columns }, (_, i): Point => [
    i % columns,
    Math.floor(i / columns),
  ]);
  const local = new Map(
    ids.map((id) => [
      id,
      pairs
        .filter((pair) => pair.includes(id))
        .flatMap((pair) => pair.filter((peer) => peer !== id)),
    ]),
  );
  const degree = [...ids].sort((a, b) => local.get(b)!.length - local.get(a)!.length);
  const initial = [ids, degree, [...degree].reverse()];
  let best: Cells = {};
  let bestCost = Infinity;
  for (const seed of initial) {
    const cells: Cells = Object.fromEntries(seed.map((id, i) => [id, slots[i]!]));
    for (let pass = 0; pass < 8; pass++) {
      let moved = false;
      for (const id of seed) {
        const before = cells[id]!;
        let cost = scoreOf(cells, pairs, 0, Infinity);
        for (const candidate of slots) {
          if (candidate === cells[id]) continue;
          const peer = ids.find((other) => cells[other] === candidate);
          const previous = cells[id]!;
          cells[id] = candidate;
          if (peer) cells[peer] = previous;
          const next = scoreOf(cells, pairs, 0, cost);
          if (next < cost) cost = next;
          else {
            cells[id] = previous;
            if (peer) cells[peer] = candidate;
          }
        }
        moved ||= before !== cells[id];
      }
      if (!moved) break;
    }
    const cost = scoreOf(cells, pairs, 0, bestCost);
    if (cost < bestCost) {
      best = cells;
      bestCost = cost;
    }
  }
  return best;
}
