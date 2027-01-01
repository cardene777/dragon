/**
 * 手書き風の表どうしの関係の図の、線の道。
 *
 * 表は列に積んであり、線は列の間の縦の道だけで上下に動く。同じ項目を指す線は1本の縦の道にまとまり、
 * 違う項目を指す線は別の道を持つ。道の並びは、交わる所と、横の線どうしの重なりが少ない順に選ぶ。
 * 間に列が1つ在る線は、その列の表の上か間か下を横に通る。どこを通るかも同じ数で選ぶ。
 */
import type { Point, Rect } from "../scene";

type Side = -1 | 1;

/** 結び1本。`from` は結びを書いた表の番号、`to` は指した表の番号、`key` は指した項目 */
export interface Join {
  from: number;
  to: number;
  fromY: number;
  toY: number;
  key: string;
}

export interface Seat extends Rect {
  col: number;
}

export interface Room {
  /** 列の左の端 */
  lefts: readonly number[];
  w: number;
  /** 表の縁から、図の外側の最初の縦の道まで */
  side: number;
  lane: number;
  /** 表の間を横に通る道の間 */
  channel: number;
  /** 一番上の表から、その上を通る道まで */
  clear: number;
}

/** 縦の道1本。`ends` は道へ入る横の線の高さと、来る側 */
interface Lane {
  net: string;
  ends: { y: number; side: Side }[];
}

interface Plan {
  points: Point[][];
  cost: number;
  /** 違う項目を指す線の交わりの数 */
  crosses: number;
  /** 列の間ごとの道の数。最初と最後は図の外側 */
  lanes: number[];
}

const NEAR = 11;
const CROSS = 6;
/** 重なった線1か所の重さ。これより軽い置き方には重なりが無い */
export const TOUCH = 1000;

/** 道 `p` を `q` の左に置いた時の、交わる数と重なる数 */
function clash(p: Lane, q: Lane): number {
  const inside = (y: number, lane: Lane): number => {
    const ys = lane.ends.map((end) => end.y);
    const low = Math.min(...ys);
    const high = Math.max(...ys);
    if (y <= low - NEAR || y >= high + NEAR) return 0;
    return Math.min(Math.abs(y - low), Math.abs(y - high)) < NEAR ? TOUCH : CROSS;
  };
  let sum = 0;
  for (const end of p.ends) if (end.side === 1) sum += inside(end.y, q);
  for (const end of q.ends) if (end.side === -1) sum += inside(end.y, p);
  // 右へ出る線と左から来る線が同じ高さなら、2つの道の間で重なる
  for (const a of p.ends)
    for (const b of q.ends)
      if (a.side === 1 && b.side === -1 && Math.abs(a.y - b.y) < NEAR) sum += TOUCH;
  return sum;
}

interface Order {
  /** 左から並べる道の番号 */
  list: number[];
  cost: number;
}

/** 全部の並びを試す道の数の上限。これより多い時は、隣どうしの入れ替えで良くする */
const EXACT = 7;

/** 交わりが一番少ない道の並び。全部の並びを、置いた道の組ごとに1度だけ数える */
function order(lanes: readonly Lane[]): Order {
  const n = lanes.length;
  if (n < 2) return { list: lanes.map((_, i) => i), cost: 0 };
  const table = lanes.map((p) => lanes.map((q) => (p === q ? 0 : clash(p, q))));
  if (n > EXACT) return shuffle(table);
  const best = new Float64Array(1 << n).fill(Number.POSITIVE_INFINITY);
  const last = new Int8Array(1 << n).fill(-1);
  best[0] = 0;
  for (let set = 0; set < 1 << n; set++)
    for (let next = 0; next < n; next++) {
      if (set & (1 << next)) continue;
      let cost = best[set]!;
      for (let k = 0; k < n; k++) if (set & (1 << k)) cost += table[k]![next]!;
      const into = set | (1 << next);
      if (cost < best[into]!) {
        best[into] = cost;
        last[into] = next;
      }
    }
  const list: number[] = [];
  for (let set = (1 << n) - 1; set;) {
    const at = last[set]!;
    list.unshift(at);
    set &= ~(1 << at);
  }
  return { list, cost: best[(1 << n) - 1]! };
}

/** 道を1本ずつ抜いて、一番良い所へ入れ直す */
function shuffle(table: readonly (readonly number[])[]): Order {
  let list: number[] = [];
  const place = (at: number, from: readonly number[]): number[] => {
    let cost = from.reduce((sum, k) => sum + table[at]![k]!, 0);
    let best = { k: 0, cost };
    from.forEach((other, k) => {
      cost += table[other]![at]! - table[at]![other]!;
      if (cost < best.cost - 1e-9) best = { k: k + 1, cost };
    });
    return [...from.slice(0, best.k), at, ...from.slice(best.k)];
  };
  table.forEach((_, at) => (list = place(at, list)));
  for (let round = 0; round < 3; round++)
    table.forEach((_, at) => (list = place(at, list.filter((k) => k !== at))));
  let cost = 0;
  list.forEach((p, i) => list.slice(i + 1).forEach((q) => (cost += table[p]![q]!)));
  return { list, cost };
}

/** 線1本の道の選び方。同じ列の線は出る側、1列またぐ線は表の間の番号 */
const choices = (join: Join, seats: readonly Seat[]): number[] => {
  const gap = Math.abs(seats[join.from]!.col - seats[join.to]!.col);
  if (gap === 1) return [0];
  if (gap === 0) return [1, -1];
  const between = Math.min(seats[join.from]!.col, seats[join.to]!.col) + 1;
  return Array.from(
    { length: seats.filter((seat) => seat.col === between).length + 1 },
    (_, i) => i,
  );
};

function plan(
  joins: readonly Join[],
  seats: readonly Seat[],
  room: Room,
  picks: readonly number[],
  seen: Map<string, Order>,
): Plan {
  const columns = room.lefts.length;
  const gutters: Lane[][] = Array.from({ length: columns + 1 }, () => []);
  const enter = (gutter: number, net: string, ends: Lane["ends"]): Lane => {
    const list = gutters[gutter]!;
    let lane = list.find((one) => one.net === net);
    if (!lane) list.push((lane = { net, ends: [] }));
    lane.ends.push(...ends);
    return lane;
  };
  const crossing = new Map<string, number>();
  const used = new Map<string, number>();
  /** `col` の列の `slot` 番目の間を通る高さ。同じ項目を指す線は同じ高さを使う */
  const channel = (col: number, slot: number, net: string): number => {
    const id = `${col}/${slot}/${net}`;
    const seen = crossing.get(id);
    if (seen !== undefined) return seen;
    const stack = seats.filter((seat) => seat.col === col).sort((a, b) => a.y - b.y);
    const above = stack[slot - 1];
    const below = stack[slot];
    const count = used.get(`${col}/${slot}`) ?? 0;
    used.set(`${col}/${slot}`, count + 1);
    const y =
      above && below
        ? (above.y + above.h + below.y) / 2 +
          room.channel * (count % 2 ? -(count + 1) / 2 : count / 2)
        : above
          ? above.y + above.h + room.clear + room.channel * count
          : below!.y - room.clear - room.channel * count;
    crossing.set(id, y);
    return y;
  };
  const routes = joins.map((join, i) => {
    const a = seats[join.from]!;
    const b = seats[join.to]!;
    const net = join.key;
    if (a.col === b.col) {
      const side = picks[i] as Side;
      const gutter = side === 1 ? a.col + 1 : a.col;
      const from = -side as Side;
      return {
        legs: [
          {
            gutter,
            lane: enter(gutter, net, [
              { y: join.fromY, side: from },
              { y: join.toY, side: from },
            ]),
          },
        ],
        ys: [join.fromY, join.toY],
        out: side,
        into: side,
      };
    }
    const right = b.col > a.col;
    const out: Side = right ? 1 : -1;
    const from: Side = right ? -1 : 1;
    const first = right ? a.col + 1 : a.col;
    if (Math.abs(a.col - b.col) === 1)
      return {
        legs: [
          {
            gutter: first,
            lane: enter(first, net, [
              { y: join.fromY, side: from },
              { y: join.toY, side: -from as Side },
            ]),
          },
        ],
        ys: [join.fromY, join.toY],
        out,
        into: -out as Side,
      };
    const middle = right ? a.col + 1 : a.col - 1;
    const y = channel(middle, picks[i]!, net);
    const second = right ? b.col : b.col + 1;
    return {
      legs: [
        {
          gutter: first,
          lane: enter(first, net, [
            { y: join.fromY, side: from },
            { y, side: -from as Side },
          ]),
        },
        {
          gutter: second,
          lane: enter(second, net, [
            { y, side: from },
            { y: join.toY, side: -from as Side },
          ]),
        },
      ],
      ys: [join.fromY, y, join.toY],
      out,
      into: -out as Side,
    };
  });
  let cost = 0;
  let crosses = 0;
  const xs = new Map<Lane, number>();
  gutters.forEach((lanes, g) => {
    // 1本だけ道を替えた時に、ほかの間の並びを数え直さない
    const id = lanes.map(({ ends }) => ends.map(({ y, side }) => y * side).join()).join("|");
    const placed = seen.get(id) ?? order(lanes);
    seen.set(id, placed);
    cost += placed.cost;
    crosses += Math.round((placed.cost % TOUCH) / CROSS);
    const n = placed.list.length;
    placed.list.forEach((at, k) => {
      const lane = lanes[at]!;
      const x =
        g === 0
          ? room.lefts[0]! - room.side - (n - 1 - k) * room.lane
          : g === columns
            ? room.lefts[columns - 1]! + room.w + room.side + k * room.lane
            : (room.lefts[g - 1]! + room.w + room.lefts[g]!) / 2 + (k - (n - 1) / 2) * room.lane;
      xs.set(lane, x);
    });
  });
  const points = routes.map((route, i): Point[] => {
    const a = seats[joins[i]!.from]!;
    const b = seats[joins[i]!.to]!;
    const path: Point[] = [[route.out === 1 ? a.x + a.w : a.x, route.ys[0]!]];
    route.legs.forEach((leg, k) => {
      const x = xs.get(leg.lane)!;
      path.push([x, route.ys[k]!], [x, route.ys[k + 1]!]);
    });
    path.push([route.into === 1 ? b.x + b.w : b.x, route.ys.at(-1)!]);
    for (let k = 1; k < path.length; k++)
      cost +=
        (Math.abs(path[k]![0] - path[k - 1]![0]) + Math.abs(path[k]![1] - path[k - 1]![1])) / 220;
    return path;
  });
  return {
    points,
    crosses,
    cost:
      cost +
      joins.reduce((sum, join) => sum + (seats[join.from]!.col === seats[join.to]!.col ? 1 : 0), 0),
    lanes: gutters.map((lanes) => lanes.length),
  };
}

/** 選べる道を1本ずつ替え、一番良くなる組を選ぶ */
export function wire(joins: readonly Join[], seats: readonly Seat[], room: Room): Plan {
  const options = joins.map((join) => choices(join, seats));
  const picks = options.map((list) => list[0]!);
  const seen = new Map<string, Order>();
  let best = plan(joins, seats, room, picks, seen);
  for (let round = 0; round < 3; round++) {
    const before = best.cost;
    options.forEach((list, i) => {
      if (list.length < 2) return;
      for (const pick of list) {
        const kept = picks[i]!;
        if (pick === kept) continue;
        picks[i] = pick;
        const next = plan(joins, seats, room, picks, seen);
        if (next.cost < best.cost - 1e-6) best = next;
        else picks[i] = kept;
      }
    });
    if (best.cost > before - 1e-6) break;
  }
  return best;
}
