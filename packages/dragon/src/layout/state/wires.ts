/**
 * 状態の箱どうしをつなぐ線を引く。
 *
 * 1 本ずつ候補を全部試し、箱を通らず、ほかの線と交わらず、曲がりと長さが少ない物を選ぶ。
 */
import { readerUnit } from "../../blocks/box/reader";
import { crossesRect, gapBetween, type Point, type Rect, type SceneBox } from "../scene";
import { READER_LOOK } from "../../look/typography";
import { type Link, lengthOf, meet, portOf, shapesOf, spans, upright, type Wire } from "./wire-shapes";

export interface Page {
  left: number;
  right: number;
}

/** 線を選ぶ時の重み。長さ 100px を 1 とする。`mix` は、入る線と出る線が同じ辺に並ぶ時 */
const COST = { bend: 1.4, share: 1.8, mix: 5, cross: 7, overlap: 60, word: 9, lost: 1000 };

/** 言葉を置く所。長い区間の脇から順に、箱と線とほかの言葉に当たらない所を探す */
export function seatWord(
  wire: Wire,
  others: readonly Wire[],
  boxes: readonly Rect[],
  page: Page,
): { rect: Rect; clear: boolean } | undefined {
  const { word } = wire.link;
  if (!word) return;
  const { w, h } = word;
  const gap = readerUnit(READER_LOOK.parts.wire.labelOffset);
  const seats = spans(wire.points)
    .sort((a, b) => lengthOf(b) - lengthOf(a))
    .flatMap(([a, b]): Rect[] => {
      const at = [0.5, 0.35, 0.65, 0.25, 0.75].map((t) => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
      ]) as Point[];
      // 縦の線の言葉は右、横の線の言葉は上を先に探す
      return a[0] === b[0]
        ? at.flatMap(([x, y]) => [x + gap, x - gap - w].map((x) => ({ x, y: y - h / 2, w, h })))
        : [-h - gap, gap].flatMap((dy) => at.map(([x, y]) => ({ x: x - w / 2, y: y + dy, w, h })));
    });
  const found = seats.find(
    (rect) =>
      rect.x >= page.left &&
      rect.x + rect.w <= page.right &&
      boxes.every((box) => gapBetween(rect, box) >= readerUnit(3)) &&
      !crossesRect(wire.points, rect) &&
      others.every(
        (other) =>
          !crossesRect(other.points, rect) &&
          (!other.word || gapBetween(rect, other.word) >= readerUnit(6)),
      ),
  );
  return { rect: found ?? seats[0]!, clear: !!found };
}

const back = (a: Link, b: Link) => a.from === b.to && a.to === b.from;

/** ほかの線に当たる分の重み。行き来する縦の 2 本は、後で左右に分けるので数えない */
function crowding(wire: Wire, others: readonly Wire[]): number {
  let weight = 0;
  const straight = wire.points.length === 2;
  const ports = [`${wire.link.from}/${wire.out}`, `${wire.link.to}/${wire.into}`];
  for (const other of others) {
    if (straight && other.points.length === 2 && back(wire.link, other.link)) {
      if (!upright(wire.out)) weight += COST.overlap;
      continue;
    }
    const { crossings, overlaps } = meet(wire, other);
    weight += crossings * COST.cross + overlaps * COST.overlap;
    if (other.word && crossesRect(wire.points, other.word)) weight += COST.word;
    for (const [end, port] of [
      `${other.link.from}/${other.out}`,
      `${other.link.to}/${other.into}`,
    ].entries())
      if (ports.includes(port)) weight += ports[end] === port ? COST.share : COST.mix;
  }
  return weight;
}

/** 全部の線を引く。`cost` は線の重みの和で、箱の置き方を比べるのに使う */
export function drawWires<L extends Link>(
  links: readonly L[],
  boxes: readonly SceneBox[],
  page: Page,
): { wires: Wire<L>[]; cost: number } {
  const at = new Map(boxes.map((box) => [box.id, box]));
  const wires: Wire<L>[] = [];
  let cost = 0;
  const queue = links
    .flatMap((link) => {
      const a = at.get(link.from);
      const b = at.get(link.to);
      if (!a || !b || a === b) return [];
      const turned = a.cx !== b.cx && a.cy !== b.cy ? 1 : 0;
      return [{ link, a, b, turned, reach: Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy) }];
    })
    .sort((p, q) => p.turned - q.turned || p.reach - q.reach);
  for (const { link, a, b } of queue) {
    let best: { wire: Wire<L>; weight: number } | undefined;
    const shapes = shapesOf(a, b, boxes)
      .map((shape) => ({
        shape,
        plain:
          lengthOf(shape.points) / readerUnit(100) + (shape.points.length - 2) * COST.bend,
      }))
      .sort((p, q) => p.plain - q.plain);
    for (const { shape, plain } of shapes) {
      if (best && plain >= best.weight) break;
      const wire: Wire<L> = { link, ...shape };
      const { points } = shape;
      let weight = plain;
      if (points.some(([x]) => x < page.left || x > page.right)) continue;
      if (
        boxes.some((box) =>
          crossesRect(points, box, box === a || box === b ? readerUnit(2) : -readerUnit(8)),
        )
      )
        continue;
      weight += crowding(wire, wires);
      if (best && weight >= best.weight) continue;
      const seat = seatWord(wire, wires, boxes, page);
      if (seat) wire.word = seat.rect;
      if (seat && !seat.clear) weight += COST.word;
      if (!best || weight < best.weight) best = { wire, weight };
    }
    // 箱を避けて引ける道が無い置き方。置き方を選ぶ時に外れるよう、重くして残す
    best ??= {
      wire: { link, points: [portOf(a, "bottom"), portOf(b, "top")], out: "bottom", into: "top" },
      weight: COST.lost,
    };
    wires.push(best.wire);
    cost += best.weight;
  }
  return { wires, cost };
}
