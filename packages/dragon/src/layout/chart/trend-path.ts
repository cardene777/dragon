/**
 * 折れ線の形。点を行き過ぎない滑らかな線、まっすぐな線、階段と、その線の途中の高さを出す。
 */
import type { LineLook } from "../../blocks/chart-shape/block";
import type { Point } from "../scene";

export type Curve = NonNullable<LineLook["curve"]>;

/** 点ごとの傾き。両端は水平で、山と谷では0にして値を行き過ぎない */
const slopes = (points: readonly Point[]) => {
  const slope = points.slice(1).map(([x, y], i) => (y - points[i]![1]) / (x - points[i]![0]));
  return points.map((_, i) => {
    const [a, b] = [slope[i - 1], slope[i]];
    return a === undefined || b === undefined || a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
};

const straight = (points: readonly Point[]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");

/** 前の点と次の点のちょうど中間で段が替わる */
const steps = (points: readonly Point[]) =>
  points.map(([x, y], i) => (i ? `H${(points[i - 1]![0] + x) / 2}V${y}` : `M${x} ${y}`)).join("") +
  (points.length > 1 ? `H${points.at(-1)![0]}` : "");

function smooth(points: readonly Point[]): string {
  const turn = slopes(points);
  return points
    .map(([x, y], i) => {
      if (i === 0) return `M${x} ${y}`;
      const [px, py] = points[i - 1]!;
      const third = (x - px) / 3;
      return `C${px + third} ${py + turn[i - 1]! * third} ${x - third} ${y - turn[i]! * third} ${x} ${y}`;
    })
    .join("");
}

const PATHS: Record<Curve, (points: readonly Point[]) => string> = { smooth, straight, steps };
export const curvePath = (curve: Curve, points: readonly Point[]) => PATHS[curve](points);

/** 横の位置 `x` での線の高さ。初めの点より左と終わりの点より右は、その点の高さ */
export function heightAt(curve: Curve, points: readonly Point[], x: number): number {
  const next = points.findIndex(([at]) => at >= x);
  if (next < 0) return points.at(-1)![1];
  if (next === 0) return points[0]![1];
  const [[ax, ay], [bx, by]] = [points[next - 1]!, points[next]!];
  if (curve === "steps") return x < (ax + bx) / 2 ? ay : by;
  const t = (x - ax) / (bx - ax);
  if (curve === "straight") return ay + (by - ay) * t;
  const turn = slopes(points);
  const third = (bx - ax) / 3;
  const [p, q] = [ay + turn[next - 1]! * third, by - turn[next]! * third];
  const u = 1 - t;
  return u ** 3 * ay + 3 * u * u * t * p + 3 * u * t * t * q + t ** 3 * by;
}

/** 右の名札まで、水平に出て水平に入る線。前の線の続きに書く */
export const joinPath = ([ax, ay]: Point, [bx, by]: Point) => {
  const turn = (ax + bx) / 2;
  return `L${ax} ${ay}C${turn} ${ay} ${turn} ${by} ${bx} ${by}`;
};
