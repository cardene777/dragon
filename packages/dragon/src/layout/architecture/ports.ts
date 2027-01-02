import {
  crossesRect,
  gapBetween,
  labelStyle,
  labelText,
  labelWidth,
  LOOP_ROOM,
  loopLabelBase,
  loopUnder,
  pathLength,
  type EdgeEvent,
  type Point,
  type Rect,
  type SceneBox,
  type SceneEdge,
  type SceneLabel,
  type SceneRegion,
} from "../scene";
import { LOOK } from "../../look/values";

export type Connection = { edge: EdgeEvent; step: number; event: number };
export type Metrics = {
  port: number;
  clearance: number;
  labelGap: number;
  main: number;
  bend: number;
  approach: number;
  rail: number;
  verticalGap: number;
  receiptLanes?: Rect[];
  loopSpace?: Rect[];
  captionSpace?: Rect[];
  preferred?: ReadonlyMap<Connection, Point[]>;
  separateRails?: { gap: number; boxClearance: number; close: number; span: number };
  paperRails?: readonly [left: number, right: number];
  wrapObstacles?: true;
  preserveStraight?: true;
  bridge?: { layers: boolean; returnPort: number; branchPort: number; hasReceipts: boolean };
};
type Side = 0 | 1 | 2 | 3;
type Segment = [Point, Point];
const directed = ({ from, to }: { from: string; to: string }) => JSON.stringify([from, to]);

export function parallelConnections<T>(
  items: readonly T[],
  ends: (item: T) => { from: string; to: string },
): Set<T> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const edge = ends(item);
    if (edge.from === edge.to) continue;
    const key = directed(edge);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return new Set([...groups.values()].flatMap((group) => (group.length > 1 ? group : [])));
}

type Wire = { points: Point[]; label?: SceneLabel };
type Routed = { link: Connection; pair: number; edge: SceneEdge; wire: Wire };
const sides = [0, 1, 2, 3] as const;
const opposite: Record<Side, Side> = { 0: 2, 1: 3, 2: 0, 3: 1 };
const horizontal = (s: Side): boolean => s % 2 === 0;
const axis = (s: Side): 0 | 1 => (horizontal(s) ? 0 : 1);
const sign = (s: Side): number => (s < 2 ? -1 : 1);
const same = (a: Point, b: Point): boolean => a[0] === b[0] && a[1] === b[1];
const segments = (points: Point[]): Segment[] => points.slice(1).map((p, i) => [points[i]!, p]);
const occupied = (a: number, b: number, x: number): boolean =>
  x > Math.min(a, b) && x < Math.max(a, b);
const insideRails = (points: Point[], rails: Metrics["paperRails"]): boolean =>
  !rails || points.every(([x]) => x >= rails[0] && x <= rails[1]);

function port(box: SceneBox, side: Side, offset = 0): Point {
  return horizontal(side)
    ? [box.cx + (sign(side) * box.w) / 2, box.cy + offset]
    : [box.cx + offset, box.cy + (sign(side) * box.h) / 2];
}

function leaves(a: Point, b: Point, side: Side, minimum: number): boolean {
  const v = axis(side);
  return Math.abs(a[1 - v]! - b[1 - v]!) < 0.001 && (b[v] - a[v]) * sign(side) >= minimum;
}

function simplify(points: Point[]): Point[] {
  const unique = points.filter((point, i) => i === 0 || !same(point, points[i - 1]!));
  return unique.filter((point, i) => {
    const a = unique[i - 1];
    const b = unique[i + 1];
    return (
      !a ||
      !b ||
      !((a[0] === point[0] && point[0] === b[0]) || (a[1] === point[1] && point[1] === b[1]))
    );
  });
}

export function crossing([a, b]: Segment, [p, q]: Segment): Point | undefined {
  if (a[0] === b[0] && p[1] === q[1] && occupied(a[1], b[1], p[1]) && occupied(p[0], q[0], a[0]))
    return [a[0], p[1]];
  if (a[1] === b[1] && p[0] === q[0] && occupied(a[0], b[0], p[0]) && occupied(p[1], q[1], a[1]))
    return [p[0], a[1]];
  return undefined;
}

function parallelSpan([a, b]: Segment, [p, q]: Segment): [number, number] {
  const v = a[0] === b[0] ? 1 : 0;
  if (p[1 - v] !== q[1 - v]) return [0, Infinity];
  const overlap =
    Math.min(Math.max(a[v], b[v]), Math.max(p[v], q[v])) -
    Math.max(Math.min(a[v], b[v]), Math.min(p[v], q[v]));
  return [overlap, Math.abs(a[1 - v]! - p[1 - v]!)];
}

export function collinearOverlap(a: Segment, b: Segment): boolean {
  const [span, distance] = parallelSpan(a, b);
  return span > 0.01 && distance < 0.01;
}

export function sharesWirePath(points: readonly Point[], other: readonly Point[]): boolean {
  return points.slice(1).some((end, i) =>
    other.slice(1).some((last, j) => collinearOverlap([points[i]!, end], [other[j]!, last])),
  );
}

export function sameWireEnds(
  a: { from: string; to: string },
  b: { from: string; to: string },
): boolean {
  return (a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from);
}

function contains(rect: Rect, [x, y]: Point): boolean {
  return x >= rect.x && y >= rect.y && x <= rect.x + rect.w && y <= rect.y + rect.h;
}

function captions(
  link: Connection,
  points: Point[],
  metrics: Metrics,
  pair = 0,
  leg?: number,
  allowShort = false,
): SceneLabel[] {
  const { edge, step, event } = link;
  if (edge.label === undefined) return [];
  const w = labelWidth(edge.label) + LOOK.label.padX * 2;
  const h = LOOK.label.h;
  if (edge.from === edge.to)
    return [
      {
        ...loopLabelBase(points, w),
        step,
        event,
        w,
        h,
        text: labelText(edge.label),
        family: labelStyle(edge.label).family,
        color: "slate",
        centered: true,
        side: "below",
      },
    ];
  const result: SceneLabel[] = [];
  const legs = segments(points)
    .map((value, i) => ({ value, i }))
    .filter(({ i }) => leg === undefined || i === leg)
    .sort((a, b) => pathLength(b.value) - pathLength(a.value));
  for (const {
    i,
    value: [a, b],
  } of legs) {
    const vertical = a[0] === b[0];
    const gap = vertical ? metrics.verticalGap : metrics.labelGap;
    const span = Math.abs(vertical ? a[1] - b[1] : a[0] - b[0]);
    const length = vertical ? h : w;
    if (!span || (span < length + gap && !metrics.preferred && !allowShort)) continue;
    const requested = edge.labelSide;
    const side = vertical
      ? requested === "left" || requested === "right"
        ? requested
        : pair < 0
          ? "left"
          : "right"
      : requested === "above" || requested === "below"
        ? requested
        : metrics.preferred && pair > 0
          ? "below"
          : "above";
    const attachment = [0.5, 0.38, 0.62, 0.25, 0.75];
    if (metrics.captionSpace) attachment.push(length / 2 / span, 1 - length / 2 / span);
    for (const t of attachment) {
      const lead = i > 0 && leg === undefined ? Math.min(metrics.bend, span / 4) : 0;
      const tail =
        i < points.length - 2 && leg === undefined ? Math.min(metrics.bend, span / 4) : 0;
      if (
        !metrics.preferred &&
        !allowShort &&
        (span * t < length / 2 + lead || span * (1 - t) < length / 2 + tail)
      )
        continue;
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      result.push({
        step,
        event,
        w,
        h,
        text: labelText(edge.label),
        family: labelStyle(edge.label).family,
        color: "slate",
        centered: true,
        ...(metrics.preferred || requested === side ? { side } : {}),
        x: side === "left" ? x - w - gap : side === "right" ? x + gap : x - w / 2,
        y: side === "above" ? y - h - gap : side === "below" ? y + gap : y - h / 2,
      });
    }
  }
  return result;
}

function hosts(
  rect: Rect,
  others: readonly Rect[],
  routes: readonly Wire[],
  clearance: number,
): boolean {
  return (
    others.every((b) => gapBetween(b, rect) >= clearance) &&
    routes.every(
      (route) =>
        (!route.label || gapBetween(route.label, rect) >= clearance) &&
        !crossesRect(route.points, rect, -clearance),
    )
  );
}

/** Select the shortest clear orthogonal route, with a separate port for each direction. */
function findWire(
  link: Connection,
  a: SceneBox,
  b: SceneBox,
  boxes: SceneBox[],
  regions: SceneRegion[],
  body: Map<string, string>,
  routes: Wire[],
  metrics: Metrics,
  pair: number,
): Wire | undefined {
  const { clearance, port: spacing, bend } = metrics;
  const headers = regions.map((region) => region.header);
  const frames = regions.flatMap(({ x, y, w, h }) => [
    { x, y, w, h: 0.01 },
    { x, y: y + h, w, h: 0.01 },
    { x, y, w: 0.01, h },
    { x: x + w, y, w: 0.01, h },
  ]);
  const own = regions.find((r) => r.id === body.get(a.id) && r.id === body.get(b.id));
  const crossedPanels = regions.filter((r) => r.id !== body.get(a.id) && r.id !== body.get(b.id));
  const repel = boxes.filter((box) => box !== a && box !== b);
  const stops = [...repel, ...headers, ...(metrics.loopSpace ?? [])];
  const centerX = (a.cx + b.cx) / 2;
  const centerY = (a.cy + b.cy) / 2;
  const channels = (v: 0 | 1): number[] => {
    const bounds = [...boxes, ...(metrics.loopSpace ?? [])].flatMap((rect) =>
      v === 0
        ? [rect.x - clearance * 2, rect.x + rect.w + clearance * 2]
        : [rect.y - clearance * 2, rect.y + rect.h + clearance * 2],
    );
    const m = v === 0 ? centerX : centerY;
    const approaches = [
      v === 0 ? b.x - metrics.approach : b.y - metrics.approach,
      v === 0 ? b.x + b.w + metrics.approach : b.y + b.h + metrics.approach,
      v === 0 ? b.x - metrics.approach - clearance / 2 : b.y - metrics.approach - clearance / 2,
      v === 0
        ? b.x + b.w + metrics.approach + clearance / 2
        : b.y + b.h + metrics.approach + clearance / 2,
    ];
    const panelLanes = regions.flatMap((rect) =>
      v === 0
        ? [rect.x - metrics.rail, rect.x + rect.w + metrics.rail]
        : [rect.y - metrics.rail, rect.y + rect.h + metrics.rail],
    );
    const clearanceLanes = boxes.flatMap((rect) =>
      v === 0
        ? [rect.x - metrics.rail, rect.x + rect.w + metrics.rail]
        : [rect.y - metrics.rail, rect.y + rect.h + metrics.rail],
    );
    const occupiedLanes = routes.flatMap(({ points }) =>
      segments(points).flatMap(([a, b]) =>
        a[v] === b[v] ? [a[v] - metrics.rail, a[v] + metrics.rail] : [],
      ),
    );
    return [
      ...new Set([
        m,
        m - spacing,
        m + spacing,
        ...approaches,
        ...bounds,
        ...panelLanes,
        ...clearanceLanes,
        ...occupiedLanes,
        ...(v === 0 && metrics.paperRails ? metrics.paperRails : []),
        ...(v === 1 ? (metrics.receiptLanes ?? []).map((r) => r.y + r.h) : []),
      ]),
    ];
  };
  const axisChannels = [channels(0), channels(1)] as const;
  const direct = a.cx === b.cx || a.cy === b.cy;
  const neighbors =
    direct &&
    !repel.some((box) =>
      crossesRect(
        [
          [a.cx, a.cy],
          [b.cx, b.cy],
        ],
        box,
      ),
    );
  const pool: { points: Point[]; score: number }[] = [];
  const rims: Segment[] = [...repel, ...regions].flatMap(({ x, y, w, h }) => [
    [
      [x, y],
      [x + w, y],
    ],
    [
      [x + w, y],
      [x + w, y + h],
    ],
    [
      [x + w, y + h],
      [x, y + h],
    ],
    [
      [x, y + h],
      [x, y],
    ],
  ]);
  const accepts = (points: Point[], from: Side, to: Side, offset: number): void => {
    const clean = simplify(points);
    const head = clean[1],
      tail = clean.at(-2);
    if (
      !head ||
      !tail ||
      !leaves(clean[0]!, head, from, clearance) ||
      !leaves(clean.at(-1)!, tail, to, clearance)
    )
      return;
    if (
      clean.length > 2 &&
      (crossesRect(clean.slice(1), a, 1) || crossesRect(clean.slice(0, -1), b, 1))
    )
      return;
    if (!insideRails(clean, metrics.paperRails)) return;
    if (stops.some((rect) => crossesRect(clean, rect, -clearance))) return;
    const allSegments = segments(clean);
    const crossed = routes.reduce(
      (count, route) =>
        count +
        segments(route.points).reduce(
          (n, leg) =>
            n +
            allSegments.reduce((sum, mine) => sum + Number(crossing(mine, leg) !== undefined), 0),
          0,
        ),
      0,
    );
    const overlaps = routes.reduce(
      (count, route) =>
        count +
        segments(route.points).reduce(
          (n, leg) =>
            n +
            allSegments.reduce((sum, mine) => {
              const [span, distance] = parallelSpan(mine, leg);
              return (
                sum +
                (span > 0.01 && distance < 0.01
                  ? 16
                  : 10 * Number(span > metrics.rail && distance < metrics.rail - 0.01))
              );
            }, 0),
          0,
        ),
      0,
    );
    const labelCut = routes.filter(
      (r) => r.label && crossesRect(clean, r.label, -clearance),
    ).length;
    const closePorts = routes.reduce((count, route) => {
      const ends = [route.points[0]!, route.points.at(-1)!];
      return (
        count +
        [clean[0]!, clean.at(-1)!].filter((p) =>
          ends.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < spacing * 0.75),
        ).length
      );
    }, 0);
    const cramped = allSegments.reduce(
      (sum, segment) =>
        sum +
        rims.filter((border) => {
          const [span, distance] = parallelSpan(segment, border);
          return span > metrics.rail && distance < metrics.rail - 0.01;
        }).length,
      0,
    );
    const outside = own !== undefined && !clean.every((p) => contains(own, p));
    const panels = crossedPanels.filter((r) => crossesRect(clean, r, 1)).length;
    const receiptCuts = allSegments.filter(
      ([p, q]) =>
        p[1] === q[1] && metrics.receiptLanes?.some((rect) => crossesRect([p, q], rect, 0.01)),
    ).length;
    const leftToRight =
      (link.edge.labelSide === "above" || link.edge.labelSide === "below") && !horizontal(from);
    pool.push({
      points: clean,
      score:
        pathLength(clean) +
        (clean.length - 2) * 90 +
        crossed * 4200 +
        overlaps * 480 +
        closePorts * 780 +
        cramped * 1100 +
        receiptCuts * 1250 +
        Math.max(0, metrics.approach - pathLength([tail, clean.at(-1)!])) * 3200 +
        labelCut * 1600 +
        Number(outside) * 1600 +
        panels * 850 +
        Number(leftToRight) * 8 +
        offset * 0.3 +
        Number(neighbors && clean.length > 2) * 1800,
    });
  };
  const offsets = [0, -spacing / 2, spacing / 2, -spacing, spacing, -1.5 * spacing, 1.5 * spacing];
  for (const from of sides)
    for (const to of sides) {
      const extent = (node: SceneBox, s: Side) =>
        (horizontal(s) ? node.h : node.w) / 2 - bend - clearance;
      const usable = (node: SceneBox, s: Side) =>
        offsets.filter((k) => Math.abs(k) <= extent(node, s) + 0.01);
      for (const u of usable(a, from))
        for (const v of usable(b, to)) {
          const p = port(a, from, u),
            q = port(b, to, v);
          const bias = pair && neighbors ? (pair * spacing) / 2 : 0;
          const offset = Math.abs(u - bias) + Math.abs(v - bias);
          if (opposite[from] === to && p[1 - axis(from)] === q[1 - axis(from)])
            accepts([p, q], from, to, offset);
          if (axis(from) !== axis(to)) {
            const turn: Point = horizontal(from) ? [q[0], p[1]] : [p[0], q[1]];
            accepts([p, turn, q], from, to, offset);
            if (metrics.wrapObstacles && u === 0 && v === 0) {
              const pick = (side: Side, point: Point) => {
                const direction = axis(side);
                const lanes = axisChannels[direction].filter(
                  (value) => (value - point[direction]) * sign(side) >= clearance,
                );
                lanes.sort(
                  (a, b) => Math.abs(a - point[direction]) - Math.abs(b - point[direction]),
                );
                return [...new Set([...lanes.slice(0, 4), ...lanes.slice(-2)])];
              };
              for (const f of pick(from, p))
                for (const t of pick(to, q)) {
                  const a: Point = horizontal(from) ? [f, p[1]] : [p[0], f];
                  const b: Point = horizontal(to) ? [t, q[1]] : [q[0], t];
                  const middle: Point = horizontal(from) ? [f, t] : [t, f];
                  accepts([p, a, middle, b, q], from, to, offset);
                }
            }
            continue;
          }
          if (u !== 0 && v !== 0 && u !== v) continue;
          for (const middle of axisChannels[axis(from)]) {
            const pp: Point = horizontal(from) ? [middle, p[1]] : [p[0], middle];
            const qq: Point = horizontal(from) ? [middle, q[1]] : [q[0], middle];
            if (!leaves(p, pp, from, clearance) || !leaves(q, qq, to, clearance)) continue;
            accepts([p, pp, qq, q], from, to, offset);
          }
        }
    }
  pool.sort((x, y) => x.score - y.score);
  let backup: Wire | undefined;
  for (const candidate of pool) {
    if (!link.edge.label) return candidate;
    const trials = captions(link, candidate.points, metrics, pair);
    const clear = trials.filter((rect) =>
      hosts(rect, [...boxes, ...headers, ...(metrics.captionSpace ?? [])], routes, clearance / 2),
    );
    const label =
      clear.find((rect) => frames.every((frame) => gapBetween(rect, frame) >= clearance / 2)) ??
      clear[0];
    if (label) return { points: candidate.points, label };
    if (!backup && trials[0]) backup = { points: candidate.points, label: trials[0] };
  }
  return backup ?? pool[0];
}

function record(
  link: Connection,
  wire: Wire,
  out: SceneEdge[],
  labels: SceneLabel[],
  main: number,
): void {
  const { edge, step, event } = link;
  out.push({
    ...edge,
    step,
    event,
    points: wire.points,
    color: "slate",
    ...(edge.main ? { width: main } : {}),
  });
  if (wire.label) labels.push(wire.label);
}

function conflicts(wire: Wire, others: readonly Wire[], rail: number): number {
  const legs = segments(wire.points);
  return others.reduce(
    (total, other) =>
      total +
      segments(other.points).reduce(
        (n, leg) =>
          n +
          legs.reduce((sum, mine) => {
            const [span, distance] = parallelSpan(mine, leg);
            return (
              sum +
              Number(Boolean(crossing(mine, leg))) +
              4 * Number(collinearOverlap(mine, leg)) +
              Number(span > rail && distance < rail - 0.01)
            );
          }, 0),
        0,
      ) +
      Number(Boolean(other.label && crossesRect(wire.points, other.label, 1))) * 3 +
      Number(Boolean(wire.label && crossesRect(other.points, wire.label, 1))) * 3,
    0,
  );
}

function splitCrowdedRails(
  routed: Routed[],
  boxes: SceneBox[],
  regions: SceneRegion[],
  labels: SceneLabel[],
  metrics: Metrics,
): void {
  const rule = metrics.separateRails;
  if (!rule) return;
  const rails = routed.flatMap((item) =>
    segments(item.edge.points).flatMap(([a, b], leg) => {
      const before = item.edge.points[leg - 1];
      const after = item.edge.points[leg + 2];
      const axis = a[0] === b[0] ? 0 : 1;
      const along = axis === 0 ? 1 : 0;
      return a[axis] === b[axis] && before?.[along] === a[along] && after?.[along] === b[along]
        ? [{ item, leg, axis, along } as const]
        : [];
    }),
  );
  const section = ({ item, leg }: (typeof rails)[number]): Segment => [
    item.edge.points[leg]!,
    item.edge.points[leg + 1]!,
  ];
  for (const [i, first] of rails.entries()) {
    for (const second of rails.slice(i + 1)) {
      const a = first.item.edge;
      const b = second.item.edge;
      if (first.axis !== second.axis || a === b || (a.from === b.to && a.to === b.from)) continue;
      const { axis, along } = first;
      const [span, distance] = parallelSpan(section(first), section(second));
      if (span <= rule.span || distance >= rule.close) continue;
      const range = (rail: (typeof rails)[number]): [number, number] => {
        const [p, q] = section(rail);
        const coordinate = p[axis];
        const start = Math.min(p[along], q[along]);
        const end = Math.max(p[along], q[along]);
        let lo = -Infinity;
        let hi = Infinity;
        for (const r of boxes) {
          const [near, far, startOfBox, endOfBox] =
            axis === 0 ? [r.x, r.x + r.w, r.y, r.y + r.h] : [r.y, r.y + r.h, r.x, r.x + r.w];
          if (startOfBox >= end || endOfBox <= start) continue;
          if (far <= coordinate) lo = Math.max(lo, far + rule.boxClearance);
          else if (near >= coordinate) hi = Math.min(hi, near - rule.boxClearance);
        }
        for (const point of [
          rail.item.edge.points[rail.leg - 1]!,
          rail.item.edge.points[rail.leg + 2]!,
        ]) {
          const [x, y] = point;
          const endBox = boxes.find(
            (box) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h,
          );
          const lead = endBox ? metrics.approach : rule.boxClearance;
          if (point[axis] < coordinate) lo = Math.max(lo, point[axis] + lead);
          else hi = Math.min(hi, point[axis] - lead);
        }
        return [lo, hi];
      };
      const order =
        section(first)[0][axis] - section(second)[0][axis] ||
        first.item.link.step - second.item.link.step ||
        first.item.link.event - second.item.link.event;
      const ordered = order <= 0 ? [first, second] : [second, first];
      const allowed = ({ rail, points }: { rail: (typeof rails)[number]; points: Point[] }) =>
        insideRails(points, metrics.paperRails) &&
        !regions.some((region) => crossesRect(points, region.header)) &&
        !metrics.loopSpace?.some((zone) => crossesRect(points, zone, -metrics.clearance)) &&
        routed.every(({ edge }) => {
          if (
            edge === a ||
            edge === b ||
            (edge.from === rail.item.edge.to && edge.to === rail.item.edge.from)
          )
            return true;
          return segments(points).every((segment) =>
            segments(edge.points).every((other) => {
              const [length, gap] = parallelSpan(segment, other);
              return length <= rule.span || gap >= rule.close - 1e-6;
            }),
          );
        });
      const changes = [rule.gap, rule.close]
        .flatMap((gap) =>
          [ordered, [...ordered].reverse()].flatMap(([left, right]) => {
            const [leftMin, leftMax] = range(left!);
            const [rightMin, rightMax] = range(right!);
            const lo = Math.max(leftMin, rightMin - gap);
            const hi = Math.min(leftMax, rightMax - gap);
            if (hi < lo) return [];
            const x = section(left!)[0][axis];
            const y = section(right!)[0][axis];
            const clamp = (at: number) => Math.max(lo, Math.min(hi, at));
            return [...new Set([(lo + hi) / 2, clamp(x), clamp(y - gap), lo, hi])]
              .filter(Number.isFinite)
              .map((start) =>
                [left!, right!].map((rail, index) => ({
                  rail,
                  points: rail.item.edge.points.map((point, k): Point => {
                    const p: Point = [...point];
                    if (k === rail.leg || k === rail.leg + 1) p[axis] = start + index * gap;
                    return p;
                  }),
                })),
              );
          }),
        )
        .find((pair) => pair.every(allowed));
      if (!changes) continue;
      for (const [index, { rail, points }] of changes.entries()) {
        rail.item.edge.points = points;
        const label = labels.find(
          ({ step, event }) => step === rail.item.link.step && event === rail.item.link.event,
        );
        if (!label) continue;
        const leg = rail.leg;
        const blockers = [
          ...boxes,
          ...regions.map((region) => region.header),
          ...labels.filter((p) => p !== label),
        ];
        const candidates = captions(rail.item.link, points, metrics, index ? 1 : -1, leg);
        const clear = candidates.find((p) =>
          blockers.every((obstacle) => gapBetween(obstacle, p) >= metrics.clearance),
        );
        const next = clear ?? candidates[0];
        if (next) Object.assign(label, next);
      }
    }
  }
}

/** Combine a one-to-many or many-to-one corridor once, retaining each authored arrival. */
function trunk(
  links: Connection[],
  byId: Map<string, SceneBox>,
  obstacles: Rect[],
  regions: SceneRegion[],
  metrics: Metrics,
  merge: boolean,
): { points: Point[]; sections: Point[][]; label?: SceneLabel }[] | undefined {
  const pivot = byId.get(merge ? links[0]!.edge.to : links[0]!.edge.from);
  const branches = links.map(({ edge }) => byId.get(merge ? edge.from : edge.to));
  if (!pivot || branches.some((box) => !box)) return;
  const nodes = branches as SceneBox[];
  if (new Set(nodes.map((box) => box.id)).size !== nodes.length) return;
  const direction = (["cx", "cy"] as const).find(
    (v) => nodes.every((box) => box[v] === nodes[0]![v]) && nodes[0]![v] !== pivot[v],
  );
  if (!direction) return;
  const v = direction === "cx" ? 0 : 1,
    branchAxis = v === 0 ? "cy" : "cx";
  const signTo = nodes[0]![direction] > pivot[direction] ? 1 : -1;
  const side: Side = v === 0 ? (signTo > 0 ? 2 : 0) : signTo > 0 ? 3 : 1;
  const start = port(pivot, side);
  const extremes = nodes.map((box) => port(box, opposite[side])[v]);
  const stop = signTo > 0 ? Math.min(...extremes) : Math.max(...extremes);
  const labelRoom =
    merge && links[0]?.edge.label
      ? labelWidth(links[0].edge.label) + LOOK.label.padX * 2 + metrics.labelGap
      : 0;
  const clear = Math.abs(stop - start[v]);
  const min = Math.max(labelRoom, metrics.approach);
  const max = clear - metrics.approach;
  if (max < min) return;
  const fences = regions
    .flatMap((r) => (v === 0 ? [r.x, r.x + r.w] : [r.y, r.y + r.h]))
    .map((x) => (x - start[v]) * signTo)
    .filter((n) => n > 0 && n < clear);
  const middle = Math.min(max, Math.max(min, clear / 2));
  const choices = [
    middle,
    min,
    max,
    ...fences.flatMap((n) => [n - metrics.rail, n + metrics.rail]),
  ].filter((n) => n >= min && n <= max);
  const blocked = (n: number) =>
    fences.filter((fence) => Math.abs(n - fence) < metrics.rail - 0.01).length;
  const shift = choices.sort(
    (a, b) => blocked(a) - blocked(b) || Math.abs(a - middle) - Math.abs(b - middle),
  )[0]!;
  const center = start[v] + signTo * shift;
  const hub: Point = v === 0 ? [center, start[1]] : [start[0], center];
  if (Math.abs(stop - start[v]) < metrics.bend * 3) return;
  const joints = [pivot[branchAxis], ...nodes.map((box) => box[branchAxis])];
  const survivors = obstacles.filter(
    (rect) => rect !== pivot && !nodes.some((node) => node === rect),
  );
  const result = links.map((link, i) => {
    const end = port(nodes[i]!, opposite[side]);
    const sweep = joints
      .filter((k) => occupied(hub[1 - v]!, end[1 - v]!, k))
      .sort((a, b) => (end[1 - v]! > hub[1 - v]! ? 1 : -1) * (a - b));
    const turn = (k: number): Point => (v === 0 ? [center, k] : [k, center]);
    const points = simplify([start, hub, turn(end[1 - v]!), end]);
    const pieces = [start, hub, ...sweep.map(turn), turn(end[1 - v]!), end].filter(
      (p, k, arr) => k === 0 || !same(p, arr[k - 1]!),
    );
    if (merge) {
      points.reverse();
      pieces.reverse();
    }
    const label = i === 0 ? captions(link, [start, hub], metrics)[0] : undefined;
    return { points, sections: segments(pieces), label };
  });
  return result.some(
    ({ points }) =>
      !insideRails(points, metrics.paperRails) ||
      survivors.some((r) => crossesRect(points, r, -metrics.clearance)),
  )
    ? undefined
    : result;
}

function bridgeWire(
  link: Connection,
  a: SceneBox,
  b: SceneBox,
  metrics: Metrics,
  hub: string,
  service: string,
  queue: string,
): Wire {
  const { layers, returnPort: r, branchPort: s } = metrics.bridge!;
  const outbound = a.id === hub;
  const payment = (outbound && b.id === service) || (a.id === service && b.id === hub);
  let p: Point;
  let q: Point;
  let via: Point[] = [];
  let leg = 0;
  if (payment && !layers) {
    p = port(a, outbound ? 3 : 2, outbound ? -s : r);
    q = port(b, outbound ? 2 : 3, outbound ? -r : 0);
    via = [[outbound ? p[0] : q[0], outbound ? q[1] : p[1]]];
    leg = outbound ? 1 : 0;
  } else if (outbound && b.id === queue) {
    p = port(a, layers ? 2 : 1, layers ? r : 0);
    q = port(b, 0);
    const lane = metrics.bridge!.hasReceipts
      ? p[0] + metrics.rail + metrics.clearance
      : (a.cx + b.cx) / 2;
    via = layers
      ? [
          [lane, p[1]],
          [lane, q[1]],
        ]
      : [[p[0], q[1]]];
    leg = layers && metrics.bridge!.hasReceipts ? 2 : 1;
  } else if (a.cy === b.cy) {
    const offset = layers && outbound ? -r : 0;
    p = port(a, a.cx < b.cx ? 2 : 0, offset);
    q = port(b, a.cx < b.cx ? 0 : 2, offset);
  } else if (a.cx === b.cx) {
    const offset = payment ? (outbound ? -r : r) : 0;
    p = port(a, a.cy < b.cy ? 3 : 1, offset);
    q = port(b, a.cy < b.cy ? 1 : 3, offset);
  } else {
    p = port(a, 3, s);
    q = port(b, 0);
    via = [[p[0], q[1]]];
    leg = 1;
  }
  const points = [p, ...via, q];
  return { points, label: captions(link, points, metrics, payment && outbound ? -1 : 0, leg)[0] };
}

function orderParallelEntries(
  routed: Routed[],
  boxes: Map<string, SceneBox>,
  regions: SceneRegion[],
  labels: SceneLabel[],
  metrics: Metrics,
  parallel: ReadonlySet<Connection>,
): void {
  const groups = new Map<string, { target: SceneBox; side: Side; items: Routed[] }>();
  for (const item of routed) {
    const { edge } = item;
    if (edge.from === edge.to) continue;
    const target = boxes.get(edge.to)!;
    const end = edge.points.at(-1)!;
    const near = edge.points.at(-2)!;
    const side = sides.find((side) => {
      const normal = axis(side);
      return Math.abs(port(target, side)[normal] - end[normal]) < 0.01 &&
        end[normal] !== near[normal] && end[1 - normal] === near[1 - normal];
    });
    if (side === undefined) continue;
    const key = JSON.stringify([edge.to, side]);
    const group = groups.get(key);
    if (group) group.items.push(item);
    else groups.set(key, { target, side, items: [item] });
  }
  for (const { target, side, items } of groups.values()) {
    if (!items.some(({ link }) => parallel.has(link))) continue;
    if (new Set(items.map(({ edge }) => edge.from)).size < 2) continue;
    const normal = axis(side);
    const lane = normal === 0 ? 1 : 0;
    const middle = port(target, side)[lane];
    const gap = metrics.port;
    const half = (lane === 0 ? target.w : target.h) / 2 - metrics.bend;
    const span = (items.length - 1) * gap;
    if (span > 2 * half) continue;
    const current = items.map(({ edge }) => edge.points.at(-1)![lane]);
    const centered = current.reduce((sum, value) => sum + value, 0) / current.length - span / 2;
    const first = Math.min(middle + half - span, Math.max(middle - half, centered));
    const sourceAt = (item: Routed) => {
      const { cx, cy } = boxes.get(item.edge.from)!;
      return lane === 0 ? cx : cy;
    };
    const sourceDistance = (item: Routed) => {
      const { cx, cy } = boxes.get(item.edge.from)!;
      return Math.abs((normal === 0 ? cx : cy) - port(target, side)[normal]);
    };
    const approach = (item: Routed) => Math.abs(
      item.edge.points.at(-2)![normal] - item.edge.points.at(-1)![normal],
    );
    // 遠い箱の経路を外へ回し、近い箱の折れ線を横切らない順に入口を並べる。
    items.sort((a, b) =>
      sourceAt(a) - sourceAt(b) ||
      (sourceAt(a) < middle ? 1 : -1) *
        (a.edge.from === b.edge.from ? approach(a) - approach(b) : sourceDistance(a) - sourceDistance(b)) ||
      (a.edge.from === b.edge.from ? 0 : a.edge.from < b.edge.from ? -1 : 1) ||
      a.link.step - b.link.step || a.link.event - b.link.event,
    );
    const changed = items.flatMap((item, i) => {
      const { edge } = item;
      const source = boxes.get(edge.from)!;
      const laneAt = first + i * gap;
      const straight = edge.points.length === 2;
      const points = edge.points.map((point, j): Point => {
        const next: Point = [...point];
        if (j >= edge.points.length - 2) next[lane] = laneAt;
        return next;
      });
      const start = points[0]![lane];
      const startAt = lane === 0 ? source.x : source.y;
      const startSpan = lane === 0 ? source.w : source.h;
      if (straight && (start < startAt + metrics.bend || start > startAt + startSpan - metrics.bend))
        return [];
      if (!insideRails(points, metrics.paperRails) ||
        [...boxes.values()].some((box) =>
          box !== source && box !== target && crossesRect(points, box),
        ) || regions.some(({ header }) => crossesRect(points, header)))
        return [];
      return [{ item, points }];
    });
    if (changed.length !== items.length) continue;
    const intersections = (routes: Point[][]) =>
      routes.reduce((sum, points, i) =>
        sum + routes.slice(i + 1).reduce((count, other) =>
          count + segments(points).filter((leg) =>
            segments(other).some((peer) => crossing(leg, peer) || collinearOverlap(leg, peer)),
          ).length,
        0),
      0);
    if (intersections(changed.map(({ points }) => points)) >
        intersections(items.map(({ edge }) => edge.points))) continue;
    for (const { item, points } of changed) {
      item.edge.points = points;
      const i = labels.findIndex(({ step, event }) => step === item.link.step && event === item.link.event);
      const label = labels[i];
      if (!label || !crossesRect(points, label, 1)) continue;
      const next = captions(item.link, points, metrics, item.pair, undefined, true).find((caption) =>
        !crossesRect(points, caption, 1) &&
        !labels.some((other) => other !== label && gapBetween(other, caption) < metrics.clearance),
      );
      if (next) labels[i] = next;
    }
  }
}

export function routeArchitecture(
  links: Connection[],
  boxes: SceneBox[],
  regions: SceneRegion[],
  body: Map<string, string>,
  metrics: Metrics,
): { edges: SceneEdge[]; labels: SceneLabel[] } | undefined {
  const byId = new Map(boxes.map((box) => [box.id, box]));
  const loopOwners = new Set(
    links.filter(({ edge }) => edge.from === edge.to).map(({ edge }) => edge.from),
  );
  const loopSpace = boxes
    .filter(({ id }) => loopOwners.has(id))
    .map(({ x, y, w, h }) => ({ x, y: y + h, w, h: LOOP_ROOM }));
  if (loopSpace.length) metrics = { ...metrics, loopSpace };
  const edges: SceneEdge[] = [];
  const labels: SceneLabel[] = [];
  const routes: Wire[] = [];
  const taken = new Set<Connection>();
  const parallel = parallelConnections(links, ({ edge }) => edge);
  for (const merge of [true, false]) {
    const batches = new Map<string, Connection[]>();
    for (const link of links) {
      const { edge } = link;
      if (
        taken.has(link) ||
        parallel.has(link) ||
        edge.from === edge.to ||
        (merge ? !edge.label : edge.label !== undefined) ||
        edge.block
      )
        continue;
      const key = JSON.stringify([
        merge ? edge.to : edge.from,
        edge.label,
        !!edge.main,
        !!edge.async,
      ]);
      const batch = batches.get(key) ?? [];
      batch.push(link);
      batches.set(key, batch);
    }
    for (const batch of batches.values()) {
      if (batch.length < 2) continue;
      const solution = trunk(
        batch,
        byId,
        [...boxes, ...regions.map((r) => r.header), ...loopSpace],
        regions,
        metrics,
        merge,
      );
      if (!solution) continue;
      batch.forEach((link, i) => {
        const wire = solution[i]!;
        record(link, wire, edges, labels, metrics.main);
        edges.at(-1)!.sections = wire.sections;
        routes.push(wire);
        taken.add(link);
      });
    }
  }
  const pending = links.filter((link) => !taken.has(link));
  const bridgePair =
    metrics.bridge &&
    pending.find(
      ({ edge }) =>
        body.get(edge.from) !== body.get(edge.to) &&
        pending.some(({ edge: back }) => back.to === edge.from && back.from === edge.to),
    );
  const bridgeEnds = bridgePair
    ? [bridgePair.edge.from, bridgePair.edge.to].sort(
        (a, b) =>
          pending.filter(({ edge }) => edge.from === b || edge.to === b).length -
          pending.filter(({ edge }) => edge.from === a || edge.to === a).length,
      )
    : [];
  const [hub, service] = bridgeEnds;
  const branches = pending
    .filter(({ edge }) => edge.from === hub && edge.to !== service)
    .map(({ edge }) => edge.to);
  const queue = pending.find(
    ({ edge }) => branches.includes(edge.from) && branches.includes(edge.to),
  )?.edge.from;
  const reroutable: Routed[] = [];
  const adjacency = (link: Connection) => {
    const a = byId.get(link.edge.from),
      b = byId.get(link.edge.to);
    return a && b && (a.cx === b.cx || a.cy === b.cy) ? 0 : 1;
  };
  pending.sort((a, b) => adjacency(a) - adjacency(b));
  for (const link of pending) {
    const a = byId.get(link.edge.from),
      b = byId.get(link.edge.to);
    if (!a || !b) return;
    const reverse = pending.find(
      (other) => other.edge.from === link.edge.to && other.edge.to === link.edge.from,
    );
    const pair =
      reverse && reverse !== link ? (pending.indexOf(reverse) > pending.indexOf(link) ? -1 : 1) : 0;
    const planned = metrics.preferred?.get(link);
    const labelsFor = planned ? captions(link, planned, metrics, pair) : [];
    const clearLabel = (candidate: SceneLabel) =>
      !boxes.some((box) => gapBetween(box, candidate) < metrics.clearance) &&
      !regions.some((region) => gapBetween(region.header, candidate) < metrics.clearance);
    const label = labelsFor.find(clearLabel) ?? (planned?.length === 2 ? labelsFor[0] : undefined);
    const preferred =
      planned &&
      insideRails(planned, metrics.paperRails) &&
      (label || link.edge.label === undefined || planned.length === 2) &&
      !loopSpace.some((zone) => crossesRect(planned, zone, -metrics.clearance)) &&
      !boxes.some((box) => box !== a && box !== b && crossesRect(planned, box)) &&
      !routes.some((route) =>
        segments(route.points).some((before) =>
          segments(planned).some((after) => collinearOverlap(before, after)),
        ),
      )
        ? { points: planned, label }
        : undefined;
    const wire =
      a === b
        ? { points: loopUnder(a) }
        : (preferred ??
          (hub && service && queue && !loopSpace.length
            ? bridgeWire(link, a, b, metrics, hub, service, queue)
            : findWire(link, a, b, boxes, regions, body, routes, metrics, pair)));
    if (!wire) return;
    if (link.edge.label !== undefined && !wire.label)
      wire.label = captions(link, wire.points, metrics, pair, undefined, parallel.has(link))[0];
    record(link, wire, edges, labels, metrics.main);
    reroutable.push({ link, pair, edge: edges.at(-1)!, wire });
    routes.push(wire);
  }
  for (const item of reroutable) {
    const { link, wire, edge, pair } = item;
    if (
      edge.from === edge.to ||
      queue ||
      (metrics.preserveStraight &&
        metrics.preferred?.get(link) === wire.points &&
        wire.points.length === 2)
    )
      continue;
    const others = routes.filter((route) => route !== wire);
    const before = conflicts(wire, others, metrics.rail);
    if (!before) continue;
    const next = findWire(
      link,
      byId.get(edge.from)!,
      byId.get(edge.to)!,
      boxes,
      regions,
      body,
      others,
      metrics,
      pair,
    );
    if (!next || conflicts(next, others, metrics.rail) >= before || (wire.label && !next.label))
      continue;
    edge.points = next.points;
    routes[routes.indexOf(wire)] = next;
    if (wire.label) labels.splice(labels.indexOf(wire.label), 1);
    if (next.label) labels.push(next.label);
  }
  splitCrowdedRails(reroutable, boxes, regions, labels, metrics);
  if (parallel.size) orderParallelEntries(reroutable, byId, regions, labels, metrics, parallel);
  const order = (a: { step: number; event: number }, b: { step: number; event: number }) =>
    a.step - b.step || a.event - b.event;
  return { edges: edges.sort(order), labels: labels.sort(order) };
}
