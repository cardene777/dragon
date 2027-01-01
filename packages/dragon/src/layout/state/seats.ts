/**
 * 状態の箱を置く所を決める。
 *
 * 一番長く進む道を本筋にして、`columns` 個ごとに向きを替えて折り返す。
 * 本筋に無い状態は、本筋の行と行の間か、下か、最後の行の空いた所に置く。
 * どこに置くかは、線を実際に引いて、交わりと曲がりと長さが一番少ない所を選ぶ。
 */
import { foldedSlot } from "../rows";

export interface Seat {
  /** 本筋の行は整数、本筋の行の後に足した行は小数 */
  row: number;
  col: number;
}

/** 覚えておく置き方の数。多いほど良い置き方を見つけるが、図を開く時の計算が増える */
const KEPT = 8;

/** 進む向きの線だけを辿った時の、一番長い道 */
export function longestPath(
  ids: readonly string[],
  links: readonly { from: string; to: string }[],
): string[] {
  const order = new Map(ids.map((id, i) => [id, i]));
  const from = new Map<string, string[]>();
  for (const id of [...ids].reverse()) {
    const next = links
      .filter((link) => link.from === id && (order.get(link.to) ?? -1) > order.get(id)!)
      .map((link) => from.get(link.to) ?? [])
      .sort((a, b) => b.length - a.length)[0];
    from.set(id, [id, ...(next ?? [])]);
  }
  return ids.map((id) => from.get(id)!).sort((a, b) => b.length - a.length)[0] ?? [];
}

/** 本筋に無い状態を置ける所 */
function openSeats(main: number, columns: number, extra: number): Seat[] {
  const rows = Math.ceil(main / columns);
  const taken = new Set(
    Array.from({ length: main }, (_, i) => {
      const { row, col } = foldedSlot(i, columns);
      return `${row}/${col}`;
    }),
  );
  const levels = Math.ceil(extra / columns);
  const lines = [
    ...(rows > 1 ? [rows - 1] : []),
    ...Array.from({ length: rows - 1 }, (_, row) => row + 0.5),
    ...Array.from({ length: levels }, (_, i) => rows - 1 + (i + 1) / (levels + 1)),
  ];
  return lines
    .flatMap((row) => Array.from({ length: columns }, (_, col) => ({ row, col })))
    .filter(({ row, col }) => !taken.has(`${row}/${col}`));
}

/** `weigh` が一番軽くなる置き方。1 つずつ置き、途中の軽い置き方だけを残して先へ進む */
export function seatStates(
  main: readonly string[],
  rest: readonly string[],
  columns: number,
  weigh: (seats: ReadonlyMap<string, Seat>) => number,
  rows?: readonly { cells: readonly string[] }[],
): Map<string, Seat> {
  const spine = new Map<string, Seat>();
  if (rows?.length) {
    for (const [row, { cells }] of rows.entries())
      for (const [col, id] of cells.entries())
        if (id !== "-" && !spine.has(id)) spine.set(id, { row, col });
  } else {
    for (const [i, id] of main.entries()) spine.set(id, foldedSlot(i, columns));
  }
  const pending = rows?.length ? [...main, ...rest].filter((id) => !spine.has(id)) : rest;
  const reserved = new Set(
    rows?.flatMap(({ cells }, row) =>
      cells.flatMap((id, col) => (id === "-" ? [] : [`${row}/${col}`])),
    ),
  );
  const open = rows?.length
    ? Array.from({ length: rows.length + Math.ceil(pending.length / columns) }, (_, row) =>
        Array.from({ length: columns }, (_, col) => ({ row, col })),
      )
        .flat()
        .filter(({ row, col }) => !reserved.has(`${row}/${col}`))
    : openSeats(main.length, columns, pending.length);
  let kept = [{ seats: spine, cost: 0 }];
  for (const id of pending) {
    kept = kept
      .flatMap(({ seats }) => {
        const used = new Set([...seats.values()].map(({ row, col }) => `${row}/${col}`));
        return open
          .filter(({ row, col }) => !used.has(`${row}/${col}`))
          .map((seat) => {
            const next = new Map(seats).set(id, seat);
            return { seats: next, cost: weigh(next) };
          });
      })
      .sort((a, b) => a.cost - b.cost)
      .slice(0, KEPT);
  }
  return kept[0]?.seats ?? spine;
}

/** Keep authored spans, including explicitly placed terminals, when filling the empty seats. */
export function fillStateRows(
  rows: readonly { cells: readonly string[] }[],
  seats: ReadonlyMap<string, Seat>,
  columns: number,
): { cells: string[] }[] {
  const supplied = new Set(rows.flatMap(({ cells }) => cells));
  const tracks = Array.from(
    { length: Math.max(rows.length, ...[...seats.values()].map(({ row }) => row + 1)) },
    (_, row) => ({
      cells: Array.from({ length: columns }, (_, col) => rows[row]?.cells[col] ?? "-"),
    }),
  );
  for (const [id, { row, col }] of seats) if (!supplied.has(id)) tracks[row]!.cells[col] = id;
  return tracks;
}
