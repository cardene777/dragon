/**
 * 手書き風の表どうしの関係の図の、表の置き場所。
 *
 * 表を3列までに積む。つながる表が隣の列に来て、線が交わらない積み方を、席を2つずつ入れ替えて探す。
 * 良かった積み方のいくつかで実際に線を引き、交わりと長さが一番少ない物を選ぶ。
 */
import { type Join, type Room, type Seat, TOUCH, wire } from "./reader-routes";

export interface Size {
  h: number;
}

/** 結び1本。高さは表の上の端から */
export interface Bond {
  from: number;
  to: number;
  fromY: number;
  toY: number;
  key: string;
}

export interface Frame {
  width: number;
  w: number;
  row: number;
  margin: number;
  rowGap: number;
  /** 列の間の、道が無くても空ける幅と、広げてよい幅 */
  gap: number;
  widest: number;
  side: number;
  lane: number;
  channel: number;
  clear: number;
}

export interface Placed {
  seats: Seat[];
  points: ReturnType<typeof wire>["points"];
  width: number;
}

/** 紙から道1本分はみ出すごとの重さ */
const OVER = 12;

/** 列ごとの、上からの表の番号 */
type Stack = number[][];

/** 列ごとに表を積み、上の端を出す。数の多い列どうしは段の頭をそろえ、少ない列は上下の真ん中に寄せる */
function tops(stack: Stack, sizes: readonly Size[], gap: number): number[] {
  const most = Math.max(...stack.map((list) => list.length));
  const full = stack.filter((list) => list.length === most);
  const rows = Array.from({ length: most }, (_, r) =>
    Math.max(...full.map((list) => sizes[list[r]!]!.h)),
  );
  const height = rows.reduce((sum, h) => sum + h, 0) + gap * (most - 1);
  const out: number[] = [];
  for (const list of stack) {
    const own = list.reduce((sum, i) => sum + sizes[i]!.h, 0);
    let y = list.length === most ? 0 : (height - own - gap * (list.length - 1)) / 2;
    list.forEach((i, r) => {
      out[i] = y;
      y += (list.length === most ? rows[r]! : sizes[i]!.h) + gap;
    });
  }
  return out;
}

/** 線を引かずに見積もる。隣の列どうしが一番良く、線の両端を結んだ直線の交わりを数える */
function guess(stack: Stack, sizes: readonly Size[], bonds: readonly Bond[], gap: number): number {
  const y = tops(stack, sizes, gap);
  const col: number[] = [];
  stack.forEach((list, c) => list.forEach((i) => (col[i] = c)));
  let cost = 0;
  const lines = bonds.map((bond) => {
    const a = col[bond.from]!;
    const b = col[bond.to]!;
    const ya = y[bond.from]! + bond.fromY;
    const yb = y[bond.to]! + bond.toY;
    const far = Math.abs(ya - yb) / 500;
    cost += far + (a === b ? 1.6 : Math.abs(a - b) === 1 ? 0 : 2.4);
    return a <= b ? { a, b, ya, yb, key: bond.key } : { a: b, b: a, ya: yb, yb: ya, key: bond.key };
  });
  lines.forEach((p, i) => {
    for (const q of lines.slice(i + 1))
      if (p.key !== q.key && p.a === q.a && p.b === q.b && (p.ya - q.ya) * (p.yb - q.yb) < 0)
        cost += 1;
  });
  stack.forEach((list, c) =>
    list.forEach((i, r) => {
      cost += Math.abs(r * stack.length + c - i) * 0.01;
    }),
  );
  return cost;
}

/** 席を2つずつ入れ替え、良くならなくなるまで進める */
function settle(cells: (number | undefined)[], columns: number, cost: (stack: Stack) => number) {
  const stackOf = (): Stack =>
    Array.from({ length: columns }, (_, c) =>
      cells.flatMap((id, k) => (id !== undefined && k % columns === c ? [id] : [])),
    );
  const priced = (): number => {
    const stack = stackOf();
    return stack.some((list) => !list.length) ? Number.POSITIVE_INFINITY : cost(stack);
  };
  let best = priced();
  for (let moved = true; moved;) {
    moved = false;
    for (let i = 0; i < cells.length; i++)
      for (let j = i + 1; j < cells.length; j++) {
        if (cells[i] === cells[j]) continue;
        [cells[i], cells[j]] = [cells[j], cells[i]];
        const next = priced();
        if (next < best - 1e-9) {
          best = next;
          moved = true;
        } else [cells[i], cells[j]] = [cells[j], cells[i]];
      }
  }
  return { stack: stackOf(), cost: best };
}

function seatsOf(
  stack: Stack,
  sizes: readonly Size[],
  lefts: readonly number[],
  frame: Frame,
  drop: readonly number[],
): Seat[] {
  const y = tops(stack, sizes, frame.rowGap);
  const seats: Seat[] = [];
  stack.forEach((list, col) =>
    list.forEach((i) => (seats[i] = { col, x: lefts[col]!, y: y[i]! + (drop[i] ?? 0), w: frame.w, h: sizes[i]!.h })),
  );
  return seats;
}

/** 積み方1つに線を引く。1度引いて道の数を知り、道が収まる幅で引き直す。`rough` は引き直さず、良し悪しだけを見る */
function draw(
  stack: Stack,
  sizes: readonly Size[],
  bonds: readonly Bond[],
  frame: Frame,
  drop: readonly number[] = [],
  rough = false,
) {
  const columns = stack.length;
  const run = (gaps: readonly number[], left: number) => {
    const lefts: number[] = [];
    let x = left;
    for (let c = 0; c < columns; c++) {
      lefts.push(x);
      x += frame.w + (gaps[c] ?? 0);
    }
    const seats = seatsOf(stack, sizes, lefts, frame, drop);
    const room: Room = {
      lefts,
      w: frame.w,
      side: frame.side,
      lane: frame.lane,
      channel: frame.channel,
      clear: frame.clear,
    };
    const joins: Join[] = bonds.map((bond) => ({
      ...bond,
      fromY: seats[bond.from]!.y + bond.fromY,
      toY: seats[bond.to]!.y + bond.toY,
    }));
    return { seats, lefts, wired: wire(joins, seats, room) };
  };
  const first = run(Array<number>(columns - 1).fill(frame.widest), 0);
  const { lanes } = first.wired;
  const outer = (n: number): number => (n ? frame.side + (n - 1) * frame.lane : 0);
  const left = outer(lanes[0]!);
  const right = outer(lanes[columns]!);
  const need = lanes
    .slice(1, -1)
    .map((n) => Math.max(frame.gap, frame.side * 2 + (n - 1) * frame.lane));
  const fixed = frame.margin * 2 + left + right + frame.w * columns;
  const spare = columns > 1 ? (frame.width - fixed) / (columns - 1) : 0;
  const even = Math.min(frame.widest, spare);
  const gaps = need.every((n) => n <= even) ? need.map(() => even) : need;
  const inner = left + right + frame.w * columns + gaps.reduce((sum, g) => sum + g, 0);
  const width = Math.max(frame.width, inner + frame.margin * 2);
  const at = (width - inner) / 2 + left;
  const last = rough ? first : run(gaps, at);
  // 紙より広い置き方は、交わりが少なくても選ばない
  const over = (width - frame.width) / frame.lane;
  return { ...last, width, cost: last.wired.cost + over * OVER };
}

/** 席の入れ替え1つと、ほかの列への移し1つで出来る積み方 */
function around(stack: Stack, rows: number): Stack[] {
  const at = stack.flatMap((list, c) => list.map((_, r) => [c, r] as const));
  const copy = (): Stack => stack.map((list) => [...list]);
  const swaps = at.flatMap(([c, r], i) =>
    at.slice(i + 1).map(([d, q]) => {
      const next = copy();
      [next[c]![r], next[d]![q]] = [next[d]![q]!, next[c]![r]!];
      return next;
    }),
  );
  const moves = at.flatMap(([c, r]) =>
    stack.flatMap((list, d) =>
      d === c || list.length >= rows || stack[c]!.length < 2
        ? []
        : Array.from({ length: list.length + 1 }, (_, q) => {
            const next = copy();
            next[d]!.splice(q, 0, ...next[c]!.splice(r, 1));
            return next;
          }),
    ),
  );
  return [...swaps, ...moves];
}

/** 実際に線を引いた結果を見ながら、交わりが減る積み方へ進める。見積もりの良い順に `TRIES` 通りだけ引く */
const TRIES = 16;
function fewer<T extends { stack: Stack; cost: number; wired: { crosses: number } }>(
  start: T,
  cost: (stack: Stack) => number,
  rows: number,
  pull: (stack: Stack) => T,
): T {
  let best = start;
  for (let round = 0; round < 4 && best.wired.crosses > 0; round++) {
    const next = around(best.stack, rows)
      .map((stack) => ({ stack, cost: cost(stack) }))
      .sort((a, b) => a.cost - b.cost)
      .slice(0, TRIES)
      .map(({ stack }) => pull(stack))
      .reduce((a, b) => (b.cost < a.cost - 1e-6 ? b : a), best);
    if (next === best) break;
    best = next;
  }
  return best;
}

function choose(sizes: readonly Size[], bonds: readonly Bond[], frame: Frame): Placed {
  const n = sizes.length;
  const columns = Math.min(3, n);
  const rows = Math.ceil(n / columns);
  const cost = (stack: Stack): number => guess(stack, sizes, bonds, frame.rowGap);
  const linked = sizes.map(
    (_, i) => bonds.filter((bond) => bond.from === i || bond.to === i).length,
  );
  const busy = sizes.map((_, i) => i).sort((a, b) => linked[b]! - linked[a]! || a - b);
  const starts = [0, 1, 2, 3, 4, 5].map((turn) => {
    const list = turn % 2 ? busy : sizes.map((_, i) => i);
    const cells: (number | undefined)[] = Array<undefined>(columns * rows).fill(undefined);
    list.forEach((id, k) => (cells[(k * (turn > 3 ? columns + 1 : 1) + turn) % cells.length] = id));
    // 席が重なった表は、空いている席へ入れる
    for (const id of list) if (!cells.includes(id)) cells[cells.indexOf(undefined)] = id;
    return settle(cells, columns, cost);
  });
  const seen = new Set<string>();
  const drawn = starts
    .sort((a, b) => a.cost - b.cost)
    .filter(({ stack }) => {
      const id = JSON.stringify(stack);
      return seen.has(id) ? false : seen.add(id);
    })
    .slice(0, 4)
    .map(({ stack }) => ({ stack, ...draw(stack, sizes, bonds, frame) }))
    .sort((a, b) => a.cost - b.cost);
  const top = drawn[0]!;
  const near = fewer({ ...top, ...draw(top.stack, sizes, bonds, frame, [], true) }, cost, rows, (stack) => ({
    stack,
    ...draw(stack, sizes, bonds, frame, [], true),
  }));
  let best = near.stack === top.stack ? top : { stack: near.stack, ...draw(near.stack, sizes, bonds, frame) };
  if (best.cost > top.cost) best = top;
  // 高さのそろった行どうしで横の線が重なる時は、列を行の半分だけ下げて外す。残る重なりは、表を1つずつ下げる
  for (const { stack } of best.wired.cost < TOUCH ? [] : [best, ...drawn.slice(0, 2)]) {
    let drop: number[] = sizes.map(() => 0);
    let own = Number.POSITIVE_INFINITY;
    for (const ids of [...stack, ...sizes.map((_, i) => [i])]) {
      if (best.wired.cost < TOUCH) break;
      const moved = drop.map((v, i) => (ids.includes(i) ? frame.row / 2 - v : v));
      const next = { stack, ...draw(stack, sizes, bonds, frame, moved) };
      if (next.wired.cost >= own) continue;
      own = next.wired.cost;
      drop = moved;
      if (own < best.wired.cost) best = next;
    }
  }
  return { seats: best.seats, points: best.wired.points, width: best.width };
}

/** 紙に収まらない時は、道の間を詰めて置き直す */
export function placeTables(
  sizes: readonly Size[],
  bonds: readonly Bond[],
  frame: Frame,
  tight: Pick<Frame, "gap" | "side" | "lane" | "channel">,
): Placed {
  // 1枚の頁が同じ図を何度も並べるので、直前の1つを使い回す
  const key = JSON.stringify([sizes, bonds, frame, tight]);
  if (kept?.key === key) return kept.placed;
  const loose = choose(sizes, bonds, frame);
  const placed = loose.width > frame.width ? choose(sizes, bonds, { ...frame, ...tight }) : loose;
  kept = { key, placed };
  return placed;
}

let kept: { key: string; placed: Placed } | undefined;
