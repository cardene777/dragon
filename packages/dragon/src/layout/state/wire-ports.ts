/** 同じ辺に付く線を、辺の上で分ける。 */
import type { Point } from "../scene";
import { laneGap, upright, type Wire } from "./wire-shapes";

type End = "out" | "into";

/** 1 本だけの線と、真っすぐな 1 本は、辺の真ん中のまま。ほかの線はその外側へ並べる */
export function spreadPorts(wires: Wire[]): void {
  const groups = new Map<string, { wire: Wire; end: End }[]>();
  for (const wire of wires)
    for (const end of ["out", "into"] as const) {
      const key = `${end === "out" ? wire.link.from : wire.link.to}/${wire[end]}`;
      groups.set(key, [...(groups.get(key) ?? []), { wire, end }]);
    }
  const moves: { wire: Wire; end: End; axis: number; by: number }[] = [];
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const axis = upright(group[0]!.wire[group[0]!.end]) ? 0 : 1;
    const along = 1 - axis;
    const read = group.map(({ wire, end }) => {
      const points = end === "out" ? wire.points : [...wire.points].reverse();
      return {
        wire,
        end,
        straight: points.length === 2,
        lean: Math.sign((points[2] ?? points[1]!)[axis] - points[1]![axis]),
        depth: Math.abs(points[1]![along]! - points[0]![along]!),
        flow: Math.sign(wire.points.at(-1)![along]! - wire.points[0]![along]!),
      };
    });
    const straight = read.filter((e) => e.straight).sort((a, b) => b.flow - a.flow);
    // 浅く曲がる線を外側にすると、同じ辺から出る線どうしが交わらない
    const before = read.filter((e) => !e.straight && e.lean < 0).sort((a, b) => a.depth - b.depth);
    const after = read.filter((e) => !e.straight && e.lean >= 0).sort((a, b) => b.depth - a.depth);
    const row = [...before, ...straight, ...after];
    const middle = straight.length
      ? before.length + (straight.length - 1) / 2
      : (row.length - 1) / 2;
    for (const [i, { wire, end }] of row.entries())
      moves.push({ wire, end, axis, by: (i - middle) * laneGap() });
  }
  for (const { wire, end, axis, by } of moves) {
    const last = wire.points.length - 1;
    // 真っすぐな線は両端が一緒に動くので、片方の端の分だけを使う
    if (last === 1 && end === "into") continue;
    const near = end === "out" ? [0, 1] : [last, last - 1];
    wire.points = wire.points.map((point, i): Point => {
      if (!near.includes(i)) return point;
      return axis ? [point[0], point[1] + by] : [point[0] + by, point[1]];
    });
  }
}
