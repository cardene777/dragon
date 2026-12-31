/**
 * 状態の箱どうしをつなぐ線の、引き方の候補と、線どうしの当たり。
 * 線は箱の辺の真ん中から出て、縦と横だけで曲がる。
 */
import { readerUnit } from "../../blocks/box/reader";
import type { Point, Rect, SceneBox } from "../scene";
import { READER_LOOK } from "../../look/typography";

export type Side = "top" | "bottom" | "left" | "right";

export interface Link {
  from: string;
  to: string;
  label?: string;
  /** 言葉の大きさ。言葉が無い線は持たない */
  word?: { w: number; h: number };
}

export interface Wire<L extends Link = Link> {
  link: L;
  points: Point[];
  out: Side;
  into: Side;
  word?: Rect;
}

const SIDES: readonly Side[] = ["bottom", "right", "left", "top"];
const OUTWARD: Record<Side, Point> = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] };
export const upright = (side: Side) => side === "top" || side === "bottom";

/** 線を並べて分ける幅 */
export const laneGap = () => readerUnit(READER_LOOK.state.returnGap);

export const portOf = (box: SceneBox, side: Side): Point => [
  box.cx + (OUTWARD[side][0] * box.w) / 2,
  box.cy + (OUTWARD[side][1] * box.h) / 2,
];

export const spans = (points: readonly Point[]): [Point, Point][] =>
  points.slice(1).map((b, i) => [points[i]!, b]);

export const lengthOf = (points: readonly Point[]) =>
  spans(points).reduce((sum, [a, b]) => sum + Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), 0);

const leaves = (from: Point, to: Point, side: Side) => {
  const [dx, dy] = OUTWARD[side];
  return (to[0] - from[0]) * dx + (to[1] - from[1]) * dy >= readerUnit(READER_LOOK.parts.wire.head);
};

/** 隣の列か行の間の真ん中。線が曲がる所に使う */
const between = (centers: number[]): number[] => {
  const sorted = [...new Set(centers.map((n) => Math.round(n * 100) / 100))].sort((a, b) => a - b);
  return sorted.slice(1).map((n, i) => (n + sorted[i]!) / 2);
};

/** `a` から `b` への引き方の候補。辺の組ごとに、真っすぐ、1 回曲がる、2 回曲がる、外を回る */
export function shapesOf(a: SceneBox, b: SceneBox, boxes: readonly SceneBox[]) {
  const shapes: Pick<Wire, "points" | "out" | "into">[] = [];
  const columns = between(boxes.map((box) => box.cx));
  const rows = between(boxes.map((box) => box.cy));
  const lane = laneGap();
  const rail = readerUnit(READER_LOOK.state.sideRail);
  const hug = readerUnit(READER_LOOK.state.rowGap) / 2;
  const [upper, lower] = [Math.min(a.cy, b.cy), Math.max(a.cy, b.cy)];
  const apart = rows.filter((y) => y > upper && y < lower).length > 1;
  const outside = [
    Math.min(...boxes.map((box) => box.x)) - rail,
    Math.max(...boxes.map((box) => box.x + box.w)) + rail,
  ];
  for (const out of SIDES)
    for (const into of SIDES) {
      const p = portOf(a, out);
      const q = portOf(b, into);
      const add = (middle: Point[]) => {
        const points = [p, ...middle, q];
        if (leaves(p, points[1]!, out) && leaves(q, points.at(-2)!, into))
          shapes.push({ points, out, into });
      };
      // 箱の列の隙間か外側を縦に抜けて、離れた行へ行く道
      const leave = OUTWARD[out];
      const arrive = OUTWARD[into];
      const from = upright(out) ? p[1] + leave[1] * hug : p[1];
      const to = upright(into) ? q[1] + arrive[1] * hug : q[1];
      if (apart && (upright(out) || upright(into)))
        for (const x of [...columns, ...outside])
          add([
            ...(upright(out) ? [[p[0], from] as Point] : []),
            [x, from],
            [x, to],
            ...(upright(into) ? [[q[0], to] as Point] : []),
          ]);
      if (upright(out) !== upright(into)) {
        add([upright(out) ? [p[0], q[1]] : [q[0], p[1]]]);
        continue;
      }
      const axis = upright(out) ? 1 : 0;
      const across = 1 - axis;
      if (out !== into && Math.abs(p[across]! - q[across]!) < 0.01) {
        add([]);
        continue;
      }
      const away = OUTWARD[out][axis];
      const turns =
        out === into
          ? [rail, rail + lane].map((d) => away * (Math.max(away * p[axis], away * q[axis]) + d))
          : (axis ? rows : columns).flatMap((n) => [0, -0.5, 0.5, -1, 1].map((k) => n + k * lane));
      for (const turn of turns)
        add(
          axis
            ? [
                [p[0], turn],
                [q[0], turn],
              ]
            : [
                [turn, p[1]],
                [turn, q[1]],
              ],
        );
    }
  return shapes;
}

/** 同じ辺に付く線の、辺に付く区間どうしか。後で左右か上下へ分けるので、重なりに数えない */
const sharesPort = (a: Wire, b: Wire, i: number, j: number) => {
  const ends = (wire: Wire, at: number) => [
    ...(at === 0 ? [`${wire.link.from}/${wire.out}`] : []),
    ...(at === wire.points.length - 2 ? [`${wire.link.to}/${wire.into}`] : []),
  ];
  return ends(a, i).some((port) => ends(b, j).includes(port));
};

/** 2 本の線の、交わる数と、同じ所を通る数 */
export function meet(a: Wire, b: Wire): { crossings: number; overlaps: number } {
  let crossings = 0;
  let overlaps = 0;
  for (const [i, [p, q]] of spans(a.points).entries())
    for (const [j, [r, s]] of spans(b.points).entries()) {
      const flat = p[1] === q[1];
      if (flat === (r[1] === s[1])) {
        const along = flat ? 0 : 1;
        const across = 1 - along;
        const shared =
          Math.min(Math.max(p[along], q[along]), Math.max(r[along], s[along])) -
          Math.max(Math.min(p[along], q[along]), Math.min(r[along], s[along]));
        const near = Math.abs(p[across]! - r[across]!) < readerUnit(9);
        if (near && shared > readerUnit(3) && !sharesPort(a, b, i, j)) overlaps++;
        continue;
      }
      const [h0, h1, v0, v1] = flat ? [p, q, r, s] : [r, s, p, q];
      if (
        v0[0] > Math.min(h0[0], h1[0]) &&
        v0[0] < Math.max(h0[0], h1[0]) &&
        h0[1] > Math.min(v0[1], v1[1]) &&
        h0[1] < Math.max(v0[1], v1[1])
      )
        crossings++;
    }
  return { crossings, overlaps };
}
