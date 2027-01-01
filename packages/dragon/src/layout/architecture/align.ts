import {
  crossesRect,
  unionRect,
  type Layout,
  type Point,
  type SceneEdge,
} from "../scene";
import { currentDesign } from "../../look/design";
import { GRID_PLACEMENT } from "../../look/grid-placement";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import { collinearOverlap } from "./ports";

type End = { edge: SceneEdge; first: boolean; axis: 0 | 1; offset: number; straight: boolean };
const key = ([x, y]: Point) => `${x},${y}`;
const legs = (points: Point[]) => points.slice(1).map((p, i): [Point, Point] => [points[i]!, p]);

/** Refine the existing routing without choosing a different order or size for the boxes. */
export function alignArchitecture(diagram: DiagramModel, layout: Layout): Layout {
  const unit = currentDesign().type?.unit ?? 1;
  const spacing = currentDesign().composition!.architecture.grid.portGap / unit;
  const scale = Math.min(unit, READER_LOOK.width / layout.width);
  const shifts = new Map<string, number>();
  const membership = new Map(diagram.boxes.map((box) => [box.id, box.region]));
  const stacked =
    layout.regions.length > 1 &&
    layout.regions.some((a, i) =>
      layout.regions
        .slice(i + 1)
        .some(
          (b) =>
            (a.y + a.h <= b.y || b.y + b.h <= a.y) &&
            Math.min(a.x + a.w, b.x + b.w) > Math.max(a.x, b.x),
        ),
    );
  if (!stacked)
    for (const region of layout.regions) {
      const members = layout.boxes.filter((box) => membership.get(box.id) === region.id);
      if (!members.length || members.some((b) => Math.abs(b.cx - members[0]!.cx) > 0.01)) continue;
      const { x, w } = unionRect(members);
      const dx = region.x + region.w / 2 - x - w / 2;
      if (Math.abs(dx) > 0.01) for (const box of members) shifts.set(box.id, dx);
    }
  const old = new Map(layout.boxes.map((box) => [box.id, box]));
  const boxes = layout.boxes.map((box) => {
    const dx = shifts.get(box.id);
    return dx === undefined
      ? box
      : {
          ...box,
          x: box.x + dx,
          cx: box.cx + dx,
          ...(box.slot ? { slot: { ...box.slot, x: box.slot.x + dx } } : {}),
          ...(box.iconX === undefined ? {} : { iconX: box.iconX + dx }),
        };
  });
  const byId = new Map(boxes.map((box) => [box.id, box]));
  const groups = new Map<string, End[]>();
  for (const edge of layout.edges)
    for (const first of [true, false]) {
      const id = first ? edge.from : edge.to;
      const box = old.get(id);
      const other = old.get(first ? edge.to : edge.from);
      const p = first ? edge.points[0] : edge.points.at(-1);
      const q = first ? edge.points[1] : edge.points.at(-2);
      if (!box || !other || !p || !q || edge.from === edge.to) continue;
      const axis = p[0] === q[0] ? 0 : 1;
      const normal = 1 - axis;
      const mid = axis === 0 ? box.cx : box.cy;
      const side = Math.sign(p[normal]! - q[normal]!);
      const group = `${id}:${axis}:${side}`;
      const batch = groups.get(group) ?? [];
      batch.push({
        edge,
        first,
        axis,
        offset: p[axis] - mid,
        straight:
          edge.points.length === 2 && Math.abs(mid - (axis === 0 ? other.cx : other.cy)) < 0.01,
      });
      groups.set(group, batch);
    }
  const targets = new Map<SceneEdge, { first?: End; last?: End }>();
  for (const group of groups.values()) {
    group.sort((a, b) => a.offset - b.offset);
    // A shared trunk touches the box once, even if the model records several routes.
    const ports: End[][] = [];
    for (const end of group) {
      const prior = ports.at(-1);
      if (
        end.edge.sections &&
        prior?.[0]?.edge.sections &&
        Math.abs(prior[0].offset - end.offset) < 0.01
      )
        prior.push(end);
      else ports.push([end]);
    }
    const direct = ports.flatMap((batch, i) => (batch.some((end) => end.straight) ? [i] : []));
    const half = (ports.length - 1) / 2;
    const center = direct.length === 1 ? direct[0]! : half;
    const width = Math.max(...group.map((end) => Math.abs(end.offset)));
    const reach = Math.max(center, ports.length - 1 - center);
    const [ahead, back] = group;
    const verticalPair =
      group.length === 2 &&
      ahead?.axis === 0 &&
      ahead.straight &&
      back?.straight &&
      ahead.edge.from === back.edge.to &&
      ahead.edge.to === back.edge.from;
    const step = verticalPair
      ? GRID_PLACEMENT.port.pairedHeadingGap / scale
      : ports.length < 2
        ? 0
        : width > 0.01
          ? width / reach
          : spacing;
    for (const [i, batch] of ports.entries())
      for (const end of batch) {
        const record = targets.get(end.edge) ?? {};
        record[end.first ? "first" : "last"] = { ...end, offset: (i - center) * step };
        targets.set(end.edge, record);
      }
  }
  const endPoint = (edge: SceneEdge, end: End | undefined, first: boolean): Point => {
    const id = first ? edge.from : edge.to;
    const prior = first ? edge.points[0]! : edge.points.at(-1)!;
    const point: Point = [prior[0] + (shifts.get(id) ?? 0), prior[1]];
    const box = byId.get(id);
    if (end && box) {
      const span = (end.axis === 0 ? box.w : box.h) / 2;
      const room = Math.max(0, span - GRID_PLACEMENT.port.cornerGap / scale);
      const center = end.axis === 0 ? box.cx : box.cy;
      point[end.axis] = center + Math.max(-room, Math.min(room, end.offset));
    }
    return point;
  };
  const fit = (edge: SceneEdge, first: Point, last: Point): Point[] => {
    const { points } = edge;
    if (points.length < 2) return points;
    const end = points.length - 1;
    const axis = points[0]![0] === points[1]![0] ? 0 : 1;
    if (end === 1) {
      if (Math.abs(first[axis] - last[axis]) < 0.01) return [first, last];
      const normal = 1 - axis;
      const mid = (first[normal]! + last[normal]!) / 2;
      return axis === 0
        ? [first, [first[0], mid], [last[0], mid], last]
        : [first, [mid, first[1]], [mid, last[1]], last];
    }
    const next = points.map((p): Point => [...p]);
    next[0] = first;
    next[end] = last;
    next[1]![axis] = first[axis];
    const tail = points[end]![0] === points[end - 1]![0] ? 0 : 1;
    next[end - 1]![tail] = last[tail];
    return next;
  };
  const candidates = layout.edges.map((edge) => {
    const ends = targets.get(edge);
    const from = shifts.get(edge.from) ?? 0;
    const to = shifts.get(edge.to) ?? 0;
    const a = endPoint(edge, ends?.first, true);
    const b = endPoint(edge, ends?.last, false);
    const points = fit(edge, a, b);
    return { edge, points, a, b, from, to };
  });
  const shared = (a: SceneEdge, b: SceneEdge) =>
    a.sections &&
    b.sections &&
    a.sections.some((p) => b.sections!.some((q) => p.map(key).join("/") === q.map(key).join("/")));
  const obstructed = (edge: SceneEdge, points: Point[], paths: Point[][]) =>
    boxes.some((box) => box.id !== edge.from && box.id !== edge.to && crossesRect(points, box)) ||
    paths.some((path, j) => {
      const other = candidates[j]!.edge;
      return (
        other !== edge &&
        !shared(edge, other) &&
        legs(points).some((leg) => legs(path).some((peer) => collinearOverlap(leg, peer)))
      );
    });
  const requested = candidates.map(({ points }) => points);
  const accepted = candidates.map(({ edge, a, b, points }) => {
    const left = endPoint(edge, undefined, true);
    const right = endPoint(edge, undefined, false);
    return (
      [points, fit(edge, a, right), fit(edge, left, b)].find(
        (path) => !obstructed(edge, path, requested),
      ) ?? fit(edge, left, right)
    );
  });
  for (const [i, { edge, points }] of candidates.entries()) {
    if (accepted[i] !== points && !edge.sections && !obstructed(edge, points, accepted))
      accepted[i] = points;
  }
  const edges = candidates.map(({ edge, from, to }, i) => {
    const points = accepted[i]!;
    const positions = new Map(edge.points.map((point, k) => [key(point), points[k]!]));
    if (
      points.length === edge.points.length &&
      points.every((p, k) => key(p) === key(edge.points[k]!))
    )
      return edge;
    return {
      ...edge,
      points,
      ...(edge.sections
        ? {
            sections:
              points.length === edge.points.length
                ? edge.sections.map((run) => run.map((p) => positions.get(key(p)) ?? p))
                : undefined,
          }
        : {}),
      ...(edge.wait && from ? { wait: [edge.wait[0] + from, edge.wait[1]] as Point } : {}),
      ...(edge.settle && to ? { settle: [edge.settle[0] + to, edge.settle[1]] as Point } : {}),
    };
  });
  return { ...layout, boxes, edges };
}
