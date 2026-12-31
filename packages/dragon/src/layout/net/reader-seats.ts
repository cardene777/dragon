/**
 * 手書き風のネットワーク図の席決め。
 *
 * 箱をます目に置き、つながる箱どうしを隣に、中心の箱を真ん中に置く。
 * 描く時と同じ曲線と言葉の札で、線が箱を通る、線どうしが交わる、札が重なる、斜めと遠い線、の順に重く数え、
 * 席の入れ替えで一番軽い置き方を探す。重なりが残る時は、ますを増やして探し直す。
 */
import type { Point } from "../scene";

export interface Seat {
  col: number;
  row: number;
}

export interface Pair {
  from: string;
  to: string;
  /** 線の太さの割合 (0〜1)。太い線ほど近くに置く */
  weight: number;
}

/** 箱1つの大きさ、列と段の間、言葉の札の大きさ */
export interface Grid {
  w: number;
  h: number;
  gapX: number;
  gapY: number;
  chip: { w: number; h: number };
  /** 試す列の数。前の物ほど優先する */
  cols: readonly number[];
}

const COST = {
  through: 1000,
  cross: 200,
  slant: 2.6,
  upright: 1.25,
  far: 5,
  center: 3,
  column: 6,
  row: 2,
  order: 0.02,
};
/** 試す始まりの数、入れ替えを繰り返す上限、足してみる段の数、曲線を測る点の数 */
const SEARCH = { starts: 8, passes: 10, rows: 2, points: 16 };
/** 線と札が箱から空ける長さ */
const CLEAR = 5;

type Box4 = readonly [left: number, top: number, right: number, bottom: number];
type Shape = { line: Point[]; chip: Box4; hits: number[] };

const inBox = ([x, y]: Point, box: Box4): boolean =>
  x > box[0] && x < box[2] && y > box[1] && y < box[3];
const overlap = (a: Box4, b: Box4): boolean =>
  a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const turn = (a: Point, b: Point, c: Point): number =>
  Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));

const meets = (p: readonly Point[], q: readonly Point[]): boolean => {
  for (let i = 1; i < p.length; i++)
    for (let k = 1; k < q.length; k++) {
      const [a, b, c, d] = [p[i - 1]!, p[i]!, q[k - 1]!, q[k]!];
      if (
        Math.max(a[0], b[0]) >= Math.min(c[0], d[0]) &&
        Math.max(c[0], d[0]) >= Math.min(a[0], b[0]) &&
        turn(a, b, c) * turn(a, b, d) < 0 &&
        turn(c, d, a) * turn(c, d, b) < 0
      )
        return true;
    }
  return false;
};

/** 隣の列へは横向きに出て横向きに入り、同じ列へは縦に出て縦に入る曲線 */
export function curveOf(p: Point, q: Point, flat: boolean): { path: string; at(t: number): Point } {
  const mid: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const a: Point = flat ? [mid[0], p[1]] : [p[0], mid[1]];
  const b: Point = flat ? [mid[0], q[1]] : [q[0], mid[1]];
  return {
    path: `M${p.join(" ")}C${a.join(" ")} ${b.join(" ")} ${q.join(" ")}`,
    at: (t) => {
      const u = 1 - t;
      const on = (k: 0 | 1) =>
        u * u * u * p[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t * t * t * q[k];
      return [on(0), on(1)];
    },
  };
}

type Wire = { a: number; b: number; weight: number };

function search(
  n: number,
  hub: number,
  links: readonly Wire[],
  grid: Grid,
  cols: number,
  rows: number,
): { seat: number[]; cost: number } {
  const size = cols * rows;
  const colOf = (cell: number) => cell % cols;
  const rowOf = (cell: number) => Math.floor(cell / cols);
  const x = (cell: number) => colOf(cell) * (grid.w + grid.gapX);
  const y = (cell: number) => rowOf(cell) * (grid.h + grid.gapY);
  const around = (cx: number, cy: number, w: number, h: number): Box4 => [
    cx - w / 2,
    cy - h / 2,
    cx + w / 2,
    cy + h / 2,
  ];

  const shapes = new Map<number, Shape>();
  const shapeOf = (one: number, two: number): Shape => {
    const from = Math.min(one, two);
    const to = Math.max(one, two);
    const known = shapes.get(from * size + to);
    if (known) return known;
    const flat = colOf(from) !== colOf(to);
    const toward = x(to) > x(from) ? grid.w / 2 : -grid.w / 2;
    const p: Point = flat ? [x(from) + toward, y(from)] : [x(from), y(from) + grid.h / 2];
    const q: Point = flat ? [x(to) - toward, y(to)] : [x(to), y(to) - grid.h / 2];
    const curve = curveOf(p, q, flat);
    const line = Array.from({ length: SEARCH.points + 1 }, (_, i) => curve.at(i / SEARCH.points));
    const chip = around(...curve.at(0.5), grid.chip.w, grid.chip.h);
    const hits: number[] = [];
    for (let cell = 0; cell < size; cell++) {
      if (cell === from || cell === to) continue;
      const box = around(x(cell), y(cell), grid.w + CLEAR * 2, grid.h + CLEAR * 2);
      if (overlap(chip, box) || line.some((at) => inBox(at, box))) hits.push(cell);
    }
    const made = { line, chip, hits };
    shapes.set(from * size + to, made);
    return made;
  };

  const clashes = new Map<Shape, Map<Shape, boolean>>();
  const clash = (p: Shape, q: Shape, joined: boolean): boolean => {
    let row = clashes.get(p);
    if (!row) clashes.set(p, (row = new Map()));
    let found = row.get(q);
    if (found === undefined) {
      found =
        overlap(p.chip, q.chip) ||
        q.line.some((at) => inBox(at, p.chip)) ||
        p.line.some((at) => inBox(at, q.chip)) ||
        (!joined && meets(p.line, q.line));
      row.set(q, found);
    }
    return found;
  };

  const middle = [(cols - 1) / 2, (rows - 1) / 2] as const;
  /** まだ置いていない箱の席は -1 で、その箱の線は数えない */
  const cost = (seat: readonly number[], stop: number): number => {
    const home = seat[hub]!;
    let sum =
      COST.center * (Math.abs(colOf(home) - middle[0]) * 1.5 + Math.abs(rowOf(home) - middle[1]));
    seat.forEach((cell, k) => (sum += Math.max(0, cell) * COST.order * (1 + (n - k) / n)));
    const taken = new Set(seat);
    const set = links.filter(({ a, b }) => seat[a]! >= 0 && seat[b]! >= 0);
    const drawn = set.map(({ a, b }) => shapeOf(seat[a]!, seat[b]!));
    for (const [i, { a, b, weight }] of set.entries()) {
      const dc = Math.abs(colOf(seat[a]!) - colOf(seat[b]!));
      const dr = Math.abs(rowOf(seat[a]!) - rowOf(seat[b]!));
      const near = dc + dr === 1;
      const length = near ? (dc ? 1 : COST.upright) : dc * dr === 1 ? COST.slant : COST.far + dc + dr;
      sum += length * (1 + weight);
      for (const cell of drawn[i]!.hits) if (taken.has(cell)) sum += COST.through;
      for (let k = i + 1; k < set.length; k++) {
        const other = set[k]!;
        const joined = [a, b].some((end) => end === other.a || end === other.b);
        if (clash(drawn[i]!, drawn[k]!, joined)) sum += COST.cross;
      }
      if (sum >= stop) return sum;
    }
    return sum;
  };

  const away = (cell: number) =>
    Math.hypot((colOf(cell) - middle[0]) * 1.4, rowOf(cell) - middle[1]);
  const center = Array.from({ length: size }, (_, i) => i).sort(
    (p, q) => away(p) - away(q) || p - q,
  )[0]!;
  /** 中心の箱から線をたどり、1つずつ一番軽いますへ置く。`start` でたどる順を変える */
  const lay = (start: number): number[] => {
    const turned = [...links.slice(start % links.length || 0), ...links.slice(0, start % links.length || 0)];
    if (start % 2) turned.reverse();
    const order = [hub];
    for (const at of order)
      for (const { a, b } of turned)
        for (const next of a === at ? [b] : b === at ? [a] : [])
          if (!order.includes(next)) order.push(next);
    for (let i = 0; i < n; i++) if (!order.includes(i)) order.push(i);
    const seat = Array.from({ length: n }, () => -1);
    for (const who of order) {
      if (who === hub) {
        seat[who] = center;
        continue;
      }
      let place = -1;
      let light = Infinity;
      for (let cell = 0; cell < size; cell++) {
        if (seat.includes(cell)) continue;
        const trial = [...seat];
        trial[who] = cell;
        const value = cost(trial, light);
        if (value < light) [light, place] = [value, cell];
      }
      seat[who] = place;
    }
    return seat;
  };

  let best: number[] = [];
  let least = Infinity;
  for (let start = 0; start < Math.min(SEARCH.starts, Math.max(1, n - 1)); start++) {
    const seat = lay(start);
    let value = cost(seat, Infinity);
    for (let pass = 0, moved = true; moved && pass < SEARCH.passes; pass++) {
      moved = false;
      for (let who = 0; who < n; who++)
        for (let cell = 0; cell < size; cell++) {
          const mine = seat[who]!;
          if (cell === mine) continue;
          const there = seat.indexOf(cell);
          seat[who] = cell;
          if (there >= 0) seat[there] = mine;
          const next = cost(seat, value);
          if (next + 1e-9 < value) {
            value = next;
            moved = true;
          } else {
            seat[who] = mine;
            if (there >= 0) seat[there] = cell;
          }
        }
    }
    if (value < least) {
      least = value;
      best = seat;
    }
  }
  return { seat: best, cost: least };
}

export function seatNet(
  ids: readonly string[],
  pairs: readonly Pair[],
  root: string,
  grid: Grid,
): Map<string, Seat> {
  const n = ids.length;
  const index = new Map(ids.map((id, i) => [id, i]));
  const links = pairs.map(({ from, to, weight }) => ({
    a: index.get(from)!,
    b: index.get(to)!,
    weight,
  }));
  let found: { seat: number[]; cols: number; cost: number } | undefined;
  for (const [i, cols] of grid.cols.entries()) {
    // 中心の箱を真ん中の段に置けるよう、段は3つから始める
    const first = n <= 2 ? 1 : Math.max(3, Math.ceil(n / cols));
    for (let rows = first; rows <= first + SEARCH.rows; rows++) {
      const { seat, cost } = search(n, index.get(root)!, links, grid, cols, rows);
      const used = new Set(seat.map((cell) => Math.floor(cell / cols))).size;
      const whole = cost + i * COST.column + used * COST.row;
      if (!found || whole < found.cost) found = { seat, cols, cost: whole };
      if (cost < COST.cross) break;
    }
  }
  const { seat, cols } = found!;
  // 使わない段と列を詰める
  const pack = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);
  const usedRows = pack(seat.map((cell) => Math.floor(cell / cols)));
  const usedCols = pack(seat.map((cell) => cell % cols));
  return new Map(
    ids.map((id, i) => [
      id,
      {
        col: usedCols.indexOf(seat[i]! % cols),
        row: usedRows.indexOf(Math.floor(seat[i]! / cols)),
      },
    ]),
  );
}
