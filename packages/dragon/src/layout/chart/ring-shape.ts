/** 手書き風の円グラフの輪の形と、輪に収まる字の計算 */
import { measured, type PicturePart, px, writing } from "../../blocks/box/picture";
import type { Point } from "../scene";
import { READER_LOOK } from "../../look/typography";

const angleOf = (turn: number) => (turn - 0.25) * 2 * Math.PI;

export const spotOn = ([cx, cy]: Point, radius: number, turn: number): Point => [
  cx + radius * Math.cos(angleOf(turn)),
  cy + radius * Math.sin(angleOf(turn)),
];

/** 輪の一切れ。1つで全部を占める時は、弧の始まりと終わりが重ならないようわずかに手前で止める */
export function slice(at: Point, inner: number, outer: number, from: number, next: number): string {
  const to = Math.min(next, from + 0.9999);
  const large = to - from > 0.5 ? 1 : 0;
  const spot = (radius: number, turn: number) =>
    spotOn(at, radius, turn)
      .map((n) => n.toFixed(2))
      .join(" ");
  return `M${spot(outer, from)}A${outer} ${outer} 0 ${large} 1 ${spot(outer, to)}L${spot(inner, to)}A${inner} ${inner} 0 ${large} 0 ${spot(inner, from)}Z`;
}

/** 幅と高さ `size` の字の四角が、輪の一切れの真ん中に収まるか */
export function holds(
  inner: number,
  outer: number,
  from: number,
  to: number,
  [w, h]: readonly [number, number],
): boolean {
  if (to - from > 0.999) return true;
  const middle = angleOf((from + to) / 2);
  const [x, y] = spotOn([0, 0], (inner + outer) / 2, (from + to) / 2);
  return [-1, 0, 1].every((i) =>
    [-1, 0, 1].every((j) => {
      const [ax, ay] = [x + (i * w) / 2, y + (j * h) / 2];
      const turned = Math.atan2(ay, ax) - middle;
      const off = Math.abs(Math.atan2(Math.sin(turned), Math.cos(turned)));
      const radius = Math.hypot(ax, ay);
      return radius >= inner && radius <= outer && off <= (to - from) * Math.PI;
    }),
  );
}

export const percent = (value: number, total: number) =>
  `${Math.round((100 * value) / (total || 1))}%`;

export const ringName = (name: string, inner: number) =>
  measured(name, "note") <= (inner - px(READER_LOOK.donut.inset)) * 2 ? name : "";

/** 輪の真ん中の大きな字と小さな字。押した時は、押した項目の割合と名前に替わる */
export function ringCenter(
  [cx, cy]: Point,
  inner: number,
  text: string,
  name: string,
): PicturePart {
  const R = READER_LOOK.donut;
  const room = (inner - px(R.inset)) * 2;
  const size = Math.min(
    px(R.centerSize),
    (writing("amount").size * room) / measured(text, "amount"),
  );
  const middle = { x: cx, align: "middle" } as const;
  return {
    id: "center",
    beat: 0,
    words: [
      { ...middle, text, cy: cy - px(R.centerRise), style: "amount", size, mirror: "share" },
      {
        ...middle,
        text: ringName(name, inner),
        cy: cy + px(R.centerDrop),
        style: "note",
        mirror: "name",
      },
    ],
  };
}
