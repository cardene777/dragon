/**
 * 折れ線の図の、値の置き場。点の上を近い順に探し、無ければ下を探す。ほかの線と点と、先に置いた値に当たらない所を選ぶ。
 */
import { px } from "../../blocks/box/picture";
import type { LineLook } from "../../blocks/chart-shape/block";
import type { Point } from "../scene";
import { READER_LOOK } from "../../look/typography";
import { heightAt } from "./trend-path";

interface Field {
  curve: NonNullable<LineLook["curve"]>;
  /** 線で描く項目の点。棒の項目は `undefined` */
  lines: readonly (readonly Point[] | undefined)[];
  /** 線の太さの半分。細い線は0 */
  halves: readonly number[];
  top: number;
  foot: number;
}

export function valueSeats({ curve, lines, halves, top, foot }: Field) {
  const R = READER_LOOK.trend;
  const taken: { x: number; y: number; halfW: number; halfH: number }[] = [];
  const over = (a: number, b: number, room: number) => Math.abs(a - b) < room;

  /** `who` 番目の項目の点 `at` の値を置く高さ。どこにも置けない時は `undefined` */
  return (
    who: number,
    [cx, cy]: Point,
    halfW: number,
    halfH: number,
    rises: readonly number[],
  ): number | undefined => {
    const free = (y: number) =>
      y - halfH > top + px(R.touch) &&
      (y === cy || y + halfH < foot - px(R.touch)) &&
      y + halfH <= foot + halfH / 2 &&
      taken.every(
        (one) => !over(one.x, cx, one.halfW + halfW + px(R.touch)) || !over(one.y, y, one.halfH + halfH + px(R.touch)),
      ) &&
      lines.every((points, i) => {
        if (!points) return true;
        const here = heightAt(curve, points, cx);
        if (y === cy) return i === who || !over(here, y, halfH + px(R.dot + R.touch));
        if (i !== who && here >= Math.min(y, cy) - 1 && here <= Math.max(y, cy) + 1) return false;
        const across = Array.from({ length: 9 }, (_, n) => cx - halfW + (halfW * n) / 4)
          .filter((x) => x >= points[0]![0] && x <= points.at(-1)![0])
          .map((x) => heightAt(curve, points, x));
        const room = halfH + px(R.touch) + (i === who ? halves[i]! : Math.max(halves[i]!, px(R.dot)));
        return Math.max(...across) < y - room || Math.min(...across) > y + room;
      });
    const y = [...rises.map((rise) => cy - rise), ...rises.map((rise) => cy + rise)].find(free);
    if (y !== undefined) taken.push({ x: cx, y, halfW, halfH });
    return y;
  };
}
