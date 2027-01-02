import type { DiagramModel, DiagramEvent, Region } from "../schema";
import type { Layout, Point, Rect, SceneBox, SceneEdge, SceneLabel, SceneRegion } from "./scene";
import { crossesRect, gapBetween, lineGap } from "./scene";
import { currentDesign } from "../look/design";
import { FREE_PLACEMENT, GRID_PLACEMENT } from "../look/grid-placement";
import { APART, LOOK, TYPE } from "../look/values";
import { captionRoom } from "./caption-room";
import { textWidth } from "./measure";
import { crossing, sameWireEnds, sharesWirePath } from "./architecture/ports";
import { edgeOf, geometryAsked } from "./placement-options";
import { SIDES } from "../blocks/edge-label/block";
import {
  captionCorridor,
  captionTextWidth,
  numberLook,
  numberedCaptionWidth,
  type ImageNumber,
} from "../blocks/step/image-number";
import { hasStepNumbers } from "../blocks/step/number-artwork";
import {
  center,
  intersects,
  labelAt,
  labelPlacement,
  facing,
  placedRects,
  placedWire,
  port,
  type Port,
  type TrackGaps,
} from "./placement";

type Edge = Extract<DiagramEvent, { type: "edge" }>;
const routeAsked = (edge?: Edge) => !!(edge?.out || edge?.in || edge?.via);

function sharesWire(points: Point[], wires: readonly Point[][]): boolean {
  return wires.some((wire) => sharesWirePath(points, wire));
}

function closeRun(a: Point, b: Point, c: Point, d: Point, axis: 0 | 1, gap: number): boolean {
  if (a[axis] !== b[axis] || c[axis] !== d[axis] || Math.abs(a[axis] - c[axis]) >= gap)
    return false;
  const along = axis === 0 ? 1 : 0;
  return (
    Math.min(Math.max(a[along], b[along]), Math.max(c[along], d[along])) -
      Math.max(Math.min(a[along], b[along]), Math.min(c[along], d[along])) >
    2 * LOOK.badge.r
  );
}

function separateBends(
  points: Point[],
  wires: readonly Point[][],
  walls: readonly Rect[],
  avoid: readonly Rect[],
  toward: 1 | -1 = 1,
): Point[] {
  const gap = APART.line * toward;
  const wallsAlong = walls.flatMap(({ x, y, w, h }): Point[][] => [
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
      [x, y],
    ],
  ]);
  for (let i = 1; i + 2 < points.length; i++) {
    const a = points[i]!,
      b = points[i + 1]!;
    const axis = a[0] === b[0] ? 0 : a[1] === b[1] ? 1 : undefined;
    if (axis === undefined) continue;
    const conflicts = (first: Point, last: Point) =>
      [...wires, ...wallsAlong].some((wire) =>
        wire.slice(1).some((end, j) => closeRun(first, last, wire[j]!, end, axis, APART.line)),
      );
    if (!conflicts(a, b)) continue;
    for (const shift of [gap, -gap, 2 * gap, -2 * gap]) {
      const first: Point = [...a],
        last: Point = [...b];
      first[axis] += shift;
      last[axis] += shift;
      if (conflicts(first, last)) continue;
      const next = points.slice();
      next.splice(i, 2, first, last);
      if (avoid.some((rect) => crossesRect(next, rect))) continue;
      if ((a[axis] - points[i - 1]![axis]) * (first[axis] - points[i - 1]![axis]) <= 0) continue;
      if ((b[axis] - points[i + 2]![axis]) * (last[axis] - points[i + 2]![axis]) <= 0) continue;
      points = next;
      break;
    }
  }
  return points;
}

function separatePorts(
  points: Point[],
  wires: readonly Point[][],
  source: Rect,
  target: Rect,
  avoid: readonly Rect[],
): Point[] {
  if (points.length < 4) return points;
  for (const { start, box } of [
    { start: true, box: source },
    { start: false, box: target },
  ]) {
    const portAt = start ? 0 : points.length - 1;
    const bendAt = start ? 1 : portAt - 1;
    const port = points[portAt]!;
    const bend = points[bendAt]!;
    const axis = port[0] === bend[0] ? 0 : port[1] === bend[1] ? 1 : undefined;
    if (axis === undefined) continue;
    const near = (a: Point, b: Point) =>
      wires.some((wire) =>
        wire.slice(1).some((end, j) => closeRun(a, b, wire[j]!, end, axis, APART.line)),
      );
    if (!near(port, bend)) continue;
    const min = axis === 0 ? box.x : box.y;
    const max = min + (axis === 0 ? box.w : box.h);
    for (const step of [APART.line, -APART.line]) {
      const p: Point = [...port];
      const q: Point = [...bend];
      p[axis] += step;
      q[axis] += step;
      if (p[axis] <= min + LOOK.badge.r || p[axis] >= max - LOOK.badge.r || near(p, q)) continue;
      const next = points.slice();
      next[portAt] = p;
      next[bendAt] = q;
      if (avoid.some((rect) => crossesRect(next, rect))) continue;
      points = next;
      break;
    }
  }
  return points;
}

function moveEntry(points: Point[], lane: 0 | 1, position: number): Point[] {
  const last = points.at(-1)!;
  const moved: Point = [...last];
  moved[lane] = position;
  let end = points.length - 1;
  while (end >= 0 && points[end]![lane] === last[lane]) end--;
  if (end >= 0)
    return points.map((point, i): Point => {
      const next: Point = [...point];
      if (i > end) next[lane] = position;
      return next;
    });
  const start = points[0]!;
  const normal = lane === 0 ? 1 : 0;
  const bend: Point = [...start];
  bend[normal] = (start[normal] + last[normal]) / 2;
  const approach: Point = [...bend];
  approach[lane] = position;
  return [start, bend, approach, moved];
}

function oldCaptionNumber(caption: SceneLabel, unit: number): Point {
  const style = caption.family === "sans" ? TYPE.labelJa : TYPE.label;
  const w = Math.max(
    ...(caption.wrappedText ?? [caption.text]).map((line) => textWidth(line, style)),
  );
  return [
    caption.x + (caption.w - w) / 2 - numberLook().radius - FREE_PLACEMENT.labelClearance / unit,
    caption.y + caption.h / 2,
  ];
}

function resizeLoop(points: Point[], before: Rect, after: Rect): Point[] {
  return points.map(([x, y]) => [
    after.x + ((x - before.x) * after.w) / before.w,
    after.y + ((y - before.y) * after.h) / before.h,
  ]);
}
function editedRegion(
  region: Region,
  original: SceneRegion | undefined,
  members: readonly { x: number; y: number; w: number; h: number }[],
  unit: number,
): SceneRegion | undefined {
  if (!members.length) return original;
  const pad = (region.pad ?? FREE_PLACEMENT.regionPad) / unit;
  const left = Math.min(...members.map((b) => b.x)) - pad,
    top = Math.min(...members.map((b) => b.y)) - pad;
  const right = Math.max(...members.map((b) => b.x + b.w)) + pad,
    bottom = Math.max(...members.map((b) => b.y + b.h)) + pad;
  const headerH = original?.header.h || FREE_PLACEMENT.heading / unit;
  const y = top - headerH - FREE_PLACEMENT.headingGap / unit;
  const header = {
    x: left + pad / 2,
    y: y + pad / 2,
    w: original?.header.w ?? Math.max(0, right - left - pad),
    h: headerH,
  };
  const { walls: _, ...shape } = original ?? {
    id: region.id,
    lines: [region.name],
    note: region.note,
    icon: region.icon,
    color: region.color ?? "slate",
  };
  return {
    ...shape,
    x: left,
    y,
    w: Math.max(right - left, header.w + pad),
    h: bottom - y,
    header,
  };
}

/** Shared adapter for diagrams whose boxes, lines and captions use the scene model. */
export function applyScenePlacement(
  layout: Layout,
  diagram: DiagramModel,
  fitGrid = false,
  compactPaper?: number,
): Layout {
  if (layout.placedRows && diagram.placement?.rows) {
    const { rows: _, ...remaining } = diagram.placement;
    diagram = { ...diagram, placement: remaining.gap ? remaining : undefined };
    if (
      !geometryAsked(diagram) &&
      !diagram.steps.some(({ events }) =>
        events.some(
          (event) => event.type === "edge" && (routeAsked(event) || event.along !== undefined),
        ),
      )
    )
      return layout;
  }
  const initial = layoutPlacedScene(layout, diagram, fitGrid, undefined, compactPaper);
  const rows = layout.placementRows ?? diagram.placement?.rows;
  if (!diagram.placement?.rows?.length || !rows || !initial.placementCaptionConflicts?.length)
    return initial;

  const unit = placementUnit(layout, compactPaper);
  const gaps = { across: new Map<number, number>(), down: new Map<number, number>() };
  const fixed = new Set(diagram.boxes.filter(({ move }) => move).map(({ id }) => id));
  const cells = rows.flatMap(({ cells }, r) => cells.map((id, c) => ({ id, r, c })));
  let placed = initial;
  for (const conflict of initial.placementCaptionConflicts) {
    const current = placed.placementCaptionConflicts ?? [];
    if (
      !current.some((another) => another.step === conflict.step && another.event === conflict.event)
    )
      continue;
    const edge = edgeOf(diagram, conflict.step, conflict.event);
    if (!edge || fixed.has(edge.from) || fixed.has(edge.to)) continue;
    const gapsBetween = cells
      .filter(({ id }) => id === edge.from)
      .flatMap((a) =>
        cells
          .filter(({ id }) => id === edge.to)
          .flatMap<{ axis: keyof TrackGaps; track: number; limit: number }>((b) => {
            if (a.r === b.r && Math.abs(a.c - b.c) === 1)
              return [{ axis: "across" as const, track: Math.min(a.c, b.c), limit: conflict.w }];
            if (a.c === b.c && Math.abs(a.r - b.r) === 1)
              return [{ axis: "down" as const, track: Math.min(a.r, b.r), limit: conflict.h }];
            return [];
          }),
      );
    const gap = gapsBetween.find(
      ({ axis, track }) =>
        !cells.some((cell) => {
          const index = axis === "across" ? cell.c : cell.r;
          return fixed.has(cell.id) && (index === track || index === track + 1);
        }),
    );
    if (!gap) continue;
    const extras = gaps[gap.axis];
    const original = extras.get(gap.track) ?? 0;
    const prev = new Set(current.map(({ step, event }) => `${step}:${event}`));
    const limit = Math.ceil(captionRoom(gap.limit, unit) * unit);
    const step = Math.max(1, Math.floor(limit / 20));
    for (let px = 1; px <= limit + step; px += step) {
      extras.set(gap.track, original + px / unit);
      const candidate = layoutPlacedScene(layout, diagram, fitGrid, gaps, compactPaper);
      const remaining = candidate.placementCaptionConflicts ?? [];
      if (
        remaining.some(
          (another) => another.step === conflict.step && another.event === conflict.event,
        ) ||
        remaining.some(({ step, event }) => !prev.has(`${step}:${event}`))
      )
        continue;
      placed = candidate;
      break;
    }
    if (
      placed === initial ||
      placed.placementCaptionConflicts?.some(
        (another) => another.step === conflict.step && another.event === conflict.event,
      )
    )
      extras.set(gap.track, original);
  }
  return placed;
}

function placementUnit(layout: Layout, compactPaper?: number): number {
  const design = currentDesign();
  if (compactPaper !== undefined) return design.type?.unit ?? 1;
  return design.surface ? FREE_PLACEMENT.paper / layout.width : 1;
}

function layoutPlacedScene(
  layout: Layout,
  diagram: DiagramModel,
  fitGrid: boolean,
  trackGaps?: TrackGaps,
  compactPaper?: number,
): Layout {
  const place = geometryAsked(diagram, [...diagram.boxes, ...(diagram.flow?.choices ?? [])]);
  const asked = (e: SceneEdge) => edgeOf(diagram, e.step, e.event);
  if (
    !place &&
    !layout.edges.some(
      (e) => routeAsked(asked(e)) || asked(e)?.along !== undefined || asked(e)?.labelSide,
    )
  )
    return layout;
  const unit = placementUnit(layout, compactPaper);
  const originalBoxes = new Map(layout.boxes.map((b) => [b.id, b]));
  const originalRegions = new Map(layout.regions.map((r) => [r.id, r]));
  const rows = layout.placementRows ?? diagram.placement?.rows;
  const written = new Set(rows?.flatMap(({ cells }) => cells));
  const ends = layout.ends.map((e) => ({ ...e }));
  const endRects = ends.map((e, i) => ({
    id:
      !written.has(e.kind) && ends.some((other) => other !== e && other.kind === e.kind)
        ? `${e.kind}\0${i}`
        : e.kind,
    x: e.x - e.r,
    y: e.y - e.r,
    w: e.r * 2,
    h: e.r * 2,
  }));
  const rectId = (id: string, peer: string) =>
    endRects[ends.findIndex((end) => end.kind === id && end.box === peer)]?.id ?? id;
  const settings = new Map(
    [...diagram.boxes, ...(diagram.flow?.choices ?? [])].map((b) => [
      b.id,
      { size: b.size, move: b.move },
    ]),
  );
  const regions = new Map((diagram.regions ?? []).map((g) => [g.id, g]));
  const regionOf = new Map(diagram.boxes.map((b) => [b.id, b.region]));
  const bands = rows?.map(({ cells }) => new Set(cells.flatMap((id) => regionOf.get(id) ?? [])));
  const banded = bands?.some(
    (band, i) =>
      i > 0 &&
      band.size > 0 &&
      bands[i - 1]!.size > 0 &&
      ![...band].some((id) => bands[i - 1]!.has(id)),
  );
  const placement = rows?.length
    ? {
        ...diagram.placement,
        rows,
        ...(banded && diagram.placement?.gap?.down === undefined
          ? { gap: { ...diagram.placement?.gap, down: FREE_PLACEMENT.bandGap } }
          : {}),
      }
    : diagram.placement;
  const rects = place
    ? placedRects(
        [...layout.boxes, ...endRects],
        settings,
        placement,
        layout.edges.map(({ from, to }) => ({ from: rectId(from, to), to: rectId(to, from) })),
        unit,
        compactPaper === undefined ? FREE_PLACEMENT : { ...FREE_PLACEMENT, paper: compactPaper },
        endRects.map((end) => end.id),
        trackGaps,
        !fitGrid || regions.size > 0,
      )
    : new Map([...layout.boxes, ...endRects].map((b) => [b.id, b]));
  const ancestors = (id: string | undefined) => {
    const out = new Set<string>();
    while (id && !out.has(id)) {
      out.add(id);
      id = regions.get(id)?.parent;
    }
    return out;
  };
  const changed = new Set<string>();
  const boxes = layout.boxes.map((box): SceneBox => {
    const rect = rects.get(box.id)!;
    let x = rect.x,
      y = rect.y;
    for (const id of ancestors(regionOf.get(box.id))) {
      const move = regions.get(id)?.move;
      if (move) {
        x += move.x / unit;
        y += move.y / unit;
      }
    }
    if (x === box.x && y === box.y && rect.w === box.w && rect.h === box.h) return box;
    changed.add(box.id);
    const dx = x - box.x,
      dy = y - box.y;
    const next = {
      ...box,
      ...rect,
      x,
      y,
      cx: x + rect.w / 2,
      cy: y + rect.h / 2,
      ...(box.iconX !== undefined ? { iconX: box.iconX + dx } : {}),
      ...(box.slot ? { slot: { ...box.slot, x: box.slot.x + dx, y: box.slot.y + dy } } : {}),
    };
    rects.set(box.id, next);
    return next;
  });
  for (const [i, end] of ends.entries()) {
    const id = endRects[i]!.id;
    const rect = rects.get(id);
    if (!rect) continue;
    const [x, y] = center(rect);
    if (x !== end.x || y !== end.y) {
      changed.add(id);
      end.x = x;
      end.y = y;
    }
  }
  const drawnRegions = new Map(originalRegions);
  for (const region of [...regions.values()].reverse()) {
    const members = boxes.filter((b) => regionOf.get(b.id) === region.id);
    const children = [...regions.values()].filter((r) => r.parent === region.id);
    const all = [...members, ...children.flatMap((r) => drawnRegions.get(r.id) ?? [])];
    if (
      !region.move &&
      region.pad === undefined &&
      !region.parent &&
      !children.length &&
      !members.some((b) => changed.has(b.id))
    )
      continue;
    const result = editedRegion(region, originalRegions.get(region.id), all, unit);
    if (result) drawnRegions.set(region.id, result);
  }
  const rerouted = new Map<string, SceneEdge>();
  const key = ({ step, event }: { step: number; event: number }) => `${step}:${event}`;
  const endpoints = ({ from, to }: { from: string; to: string }) =>
    [rectId(from, to), rectId(to, from)] as const;
  const routeChanged = (edge: { from: string; to: string }) =>
    endpoints(edge).some((id) => changed.has(id));
  const directions = new Set(layout.edges.map(({ from, to }) => JSON.stringify([from, to])));
  const detangle =
    diagram.placement?.rows?.length &&
    layout.edges.some(({ from, to }) => from !== to && directions.has(JSON.stringify([to, from])));
  const separateRows = !!diagram.placement?.rows?.length;
  const keptWires = separateRows
    ? layout.edges
        .filter((edge) => !routeAsked(asked(edge)) && !routeChanged(edge))
        .map(({ points }) => points)
    : [];
  const edges = layout.edges.map((edge) => {
    const ref = asked(edge);
    if (!routeAsked(ref) && !routeChanged(edge)) return edge;
    const [from, to] = endpoints(edge);
    const a = rects.get(from),
      b = rects.get(to);
    if (!a || !b) return edge;
    const avoid = [
      ...[...rects].filter(([id]) => id !== from && id !== to).map(([, r]) => r),
      ...[...drawnRegions.values()].map((group) => group.header),
    ];
    const via = ref?.via;
    const viaBox = via && rects.get(via.box);
    const fromRegions = ancestors(regionOf.get(edge.from));
    const toRegions = ancestors(regionOf.get(edge.to));
    const enclosing =
      via &&
      [...ancestors(regionOf.get(via.box))]
        .filter((id) => !fromRegions.has(id) && !toRegions.has(id))
        .flatMap((id) => drawnRegions.get(id) ?? [])
        .at(-1);
    const { sections: _, docks: _d, settle: _s, wait: _w, ...kept } = edge;
    let points: Point[];
    if (a === b && !routeAsked(ref)) {
      points = resizeLoop(edge.points, originalBoxes.get(edge.from) ?? a, a);
    } else if (a === b) {
      const out = ref?.out ?? facing(a, b);
      const into = ref?.in ?? out;
      const start = port(a, out);
      const end = port(a, into);
      if (out === into) {
        const axis = out === "top" || out === "bottom" ? 0 : 1;
        const offset = (axis === 0 ? a.w : a.h) / 4;
        start[axis] += offset;
        end[axis] -= offset;
      }
      points = placedWire(
        a,
        b,
        { ...ref, out, in: into },
        unit,
        enclosing ?? viaBox,
        [...avoid, a],
        { start, end },
      );
    } else {
      points = placedWire(a, b, ref ?? {}, unit, enclosing ?? viaBox, avoid);
      if (detangle && !routeAsked(ref) && sharesWire(points, keptWires)) {
        const out = facing(a, b);
        const into = facing(b, a);
        const cross = out === "left" || out === "right" ? 1 : 0;
        const sameAxis = cross === (into === "left" || into === "right" ? 1 : 0);
        const boxSpan = cross === 1 ? Math.min(a.h, b.h) : Math.min(a.w, b.w);
        const offset = Math.min(boxSpan / 4, GRID_PLACEMENT.port.pairedHeadingGap / (2 * unit));
        if (sameAxis) {
          for (const shift of [offset, -offset]) {
            const start = port(a, out);
            const end = port(b, into);
            start[cross] += shift;
            end[cross] += shift;
            const next = placedWire(a, b, { ...ref, out, in: into }, unit, undefined, avoid, {
              start,
              end,
            });
            if (!sharesWire(next, keptWires) && !avoid.some((rect) => crossesRect(next, rect))) {
              points = next;
              break;
            }
          }
        }
      }
    }
    if (separateRows && !routeAsked(ref)) {
      points = separateBends(points, keptWires, [...drawnRegions.values()], avoid);
      points = separatePorts(points, keptWires, a, b, avoid);
    }
    if (separateRows) keptWires.push(points);
    const next = {
      ...kept,
      points,
    };
    rerouted.set(key(edge), next);
    return next;
  });
  const shiftedEntries = new Set<string>();
  if (diagram.kind === "architecture" && currentDesign().composition) {
    const gap = Math.max(APART.line, GRID_PLACEMENT.port.pairedHeadingGap / unit);
    for (const [i, edge] of edges.entries()) {
      if (edge.from === edge.to) continue;
      const [from, to] = endpoints(edge);
      const box = rects.get(to);
      const end = edge.points.at(-1);
      const before = edge.points.at(-2);
      if (!box || !end || !before) continue;
      const lane = end[0] === before[0] ? 0 : 1;
      const normal = lane === 0 ? 1 : 0;
      const outward = Math.sign(before[normal] - end[normal]);
      const peers = edges.filter((other) =>
        other.from === edge.to &&
        other.to !== other.from &&
        (asked(edge)?.in !== undefined || asked(other)?.out !== undefined) &&
        other.points[0]?.[normal] === end[normal] &&
        other.points[0]?.[lane] === other.points[1]?.[lane] &&
        Math.sign((other.points[1]?.[normal] ?? end[normal]) - end[normal]) === outward,
      );
      if (!peers.some((other) => Math.abs(other.points[0]![lane] - end[lane]) < APART.line - 0.01))
        continue;
      const min = lane === 0 ? box.x : box.y;
      const max = min + (lane === 0 ? box.w : box.h);
      const avoid = [
        ...[...rects].filter(([id]) => id !== from && id !== to).map(([, rect]) => rect),
        ...[...drawnRegions.values()].map((region) => region.header),
      ];
      const positions = peers.flatMap(({ points: [point] }) =>
        [point![lane] + gap, point![lane] - gap],
      ).sort((a, b) => Math.abs(end[lane] - a) - Math.abs(end[lane] - b));
      for (const position of positions) {
        if (position <= min + gap / 2 || position >= max - gap / 2) continue;
        if (peers.some((peer) => Math.abs(peer.points[0]![lane] - position) < gap - 0.01))
          continue;
        if (edges.some((other) => {
          const arrival = other.points.at(-1);
          const lead = other.points.at(-2);
          return other !== edge && other.to === edge.to && arrival?.[normal] === end[normal] &&
            lead?.[lane] === arrival[lane] && Math.abs(arrival[lane] - position) < gap - 0.01;
        })) continue;
        const points = moveEntry(edge.points, lane, position);
        if (avoid.some((rect) => crossesRect(points, rect))) continue;
        const next = { ...edge, points };
        edges[i] = next;
        rerouted.set(key(edge), next);
        shiftedEntries.add(key(edge));
        break;
      }
    }
  }
  const separatedPeers = new Map<string, SceneEdge[]>();
  if (diagram.kind === "architecture" && currentDesign().composition) {
    const gap = Math.max(APART.line, GRID_PLACEMENT.port.pairedHeadingGap / unit);
    for (const [i, edge] of edges.entries()) {
      const ref = asked(edge);
      if (edge.from === edge.to || (!ref?.out && !ref?.in)) continue;
      const peers = edges.slice(0, i).filter((other) => {
        const source = asked(other);
        return (source?.out || source?.in) && sameWireEnds(edge, other);
      });
      const wires = peers.map(({ points }) => points);
      if (!sharesWire(edge.points, wires)) continue;
      const [from, to] = endpoints(edge);
      const a = rects.get(from);
      const b = rects.get(to);
      if (!a || !b) continue;
      const avoid = [
        ...[...rects].filter(([id]) => id !== from && id !== to).map(([, rect]) => rect),
        ...[...drawnRegions.values()].map((region) => region.header),
      ];
      const bodies = [...avoid, a, b];
      const accepts = (points: Point[]) =>
        !sharesWire(points, wires) && !bodies.some((box) => crossesRect(points, box, 0.01));
      const crossings = (points: Point[]) =>
        points
          .slice(1)
          .flatMap((end, i) =>
            wires.flatMap((wire) =>
              wire.slice(1).filter((last, j) => crossing([points[i]!, end], [wire[j]!, last])),
            ),
          ).length;
      // 曲がり角をずらす向きは、対の線と交わらない方を選ぶ
      const bent = (points: Point[]) =>
        ([1, -1] as const)
          .map((toward) => separateBends(points, wires, [...drawnRegions.values()], avoid, toward))
          .filter(accepts)
          .sort((a, b) => crossings(a) - crossings(b))[0];
      let points = bent(edge.points);
      if (points && crossings(points) > 0) {
        // 出口と入口の左右の並びが食い違うと必ず交わるので、入口を対の線の反対側へ移す
        const end = edge.points.at(-1)!;
        const lane = end[0] === edge.points.at(-2)![0] ? 0 : 1;
        const normal = lane === 0 ? 1 : 0;
        const min = lane === 0 ? b.x : b.y;
        const max = min + (lane === 0 ? b.w : b.h);
        const ends = edges
          .filter((other) => other !== edge)
          .flatMap((other) => [other.points[0]!, other.points.at(-1)!])
          .filter((at) => Math.abs(at[normal] - end[normal]) < 0.01);
        for (const seat of ends.filter((at) => at[lane] > min && at[lane] < max)) {
          const position = 2 * seat[lane] - end[lane];
          if (position <= min + gap / 2 || position >= max - gap / 2) continue;
          if (ends.some((at) => Math.abs(at[lane] - position) < gap - 0.01)) continue;
          const next = bent(moveEntry(edge.points, lane, position));
          if (next && crossings(next) < crossings(points)) points = next;
        }
      }
      if (!points) {
        const out = ref.out ?? facing(a, b);
        const into = ref.in ?? facing(b, a);
        const seats = (box: Rect, side: Port, at: Point): Point[] => {
          const lane = side === "top" || side === "bottom" ? 0 : 1;
          const min = lane === 0 ? box.x : box.y;
          const max = min + (lane === 0 ? box.w : box.h);
          return [0, gap, -gap, 2 * gap, -2 * gap].flatMap((shift): Point[] => {
            const seat: Point = [...at];
            seat[lane] += shift;
            return seat[lane] > min + gap / 2 && seat[lane] < max - gap / 2 ? [seat] : [];
          });
        };
        const via = ref.via && (drawnRegions.get(ref.via.box) ?? rects.get(ref.via.box));
        const starts = seats(a, out, edge.points[0]!);
        const arrivals = seats(b, into, edge.points.at(-1)!);
        // 出入口が離れても折れ線の曲がる高さが揃う時は、箱から出る区間を延ばす。
        search: for (const outset of [0, gap, 2 * gap]) {
          for (const start of starts) {
            for (const end of arrivals) {
              const candidate = placedWire(a, b, { ...ref, out, in: into }, unit, via, avoid, {
                start,
                end,
                separate: { gap, outset, accepts },
              });
              if (!accepts(candidate)) continue;
              points = candidate;
              break search;
            }
          }
        }
      }
      if (!points) continue;
      const next = { ...edge, points };
      edges[i] = next;
      rerouted.set(key(edge), next);
      shiftedEntries.add(key(edge));
      for (const peer of peers) shiftedEntries.add(key(peer));
      separatedPeers.set(key(edge), peers);
      for (const peer of peers)
        separatedPeers.set(key(peer), [...(separatedPeers.get(key(peer)) ?? []), next]);
    }
  }
  const movedLabels = new Map<string, SceneLabel>();
  const movedNumbers = new Map<string, ImageNumber>();
  const keptLabels: SceneLabel[] = [];
  const captionConflicts: NonNullable<Layout["placementCaptionConflicts"]> = [];
  const numbered = new Map(
    layout.imageNumbers?.flatMap((number) =>
      number.edge?.caption ? [[key(number.edge), number] as const] : [],
    ),
  );
  const authoredRows = !!diagram.placement?.rows?.length && numbered.size > 0;
  if (authoredRows) {
    for (const label of layout.labels) {
      const edge = rerouted.get(key(label));
      const ref = edgeOf(diagram, label.step, label.event);
      if (!edge || !ref?.labelSide || !["left", "right"].includes(ref.labelSide)) continue;
      const [a, b] = edge.points;
      if (edge.points.length !== 2 || !a || !b || a[0] !== b[0]) continue;
      const id = regionOf.get(edge.from);
      const region = id && id === regionOf.get(edge.to) ? drawnRegions.get(id) : undefined;
      if (!region || region.walls) continue;
      const left = ref.labelSide === "left";
      const need =
        numberedCaptionWidth(label) +
        2 * LOOK.label.padX +
        (FREE_PLACEMENT.labelClearance +
          GRID_PLACEMENT.caption.numberWall +
          GRID_PLACEMENT.caption.wallStroke) /
          unit;
      const edgeX = left ? region.x : region.x + region.w;
      const extra = need - Math.abs(a[0] - edgeX);
      if (extra <= 0) continue;
      if (
        [...drawnRegions.values()].some(
          (other) =>
            other !== region &&
            intersects(other, {
              x: left ? edgeX - extra : edgeX,
              y: region.y,
              w: extra,
              h: region.h,
            }),
        )
      )
        continue;
      drawnRegions.set(region.id, {
        ...region,
        x: left ? region.x - extra : region.x,
        w: region.w + extra,
      });
    }
  }
  const boundaries = [...drawnRegions.values()];
  const roomForCaption = [...settings.values()].some((setting) => setting.move || setting.size);
  const labels = layout.labels.map((label) => {
    const ref = edgeOf(diagram, label.step, label.event);
    const edge = rerouted.get(key(label)) ?? edges.find((e) => key(e) === key(label));
    if (
      !edge ||
      (!ref?.labelSide && ref?.along === undefined && !routeChanged(edge) && !shiftedEntries.has(key(edge)))
    )
      return label;
    const { wrappedText, ...base } = label;
    const minWidth =
      textWidth(label.text, label.family === "sans" ? TYPE.labelJa : TYPE.label) +
      2 * LOOK.label.padX;
    const initialDimensions =
      rows?.length && wrappedText
        ? { ...base, w: Math.max(label.w, minWidth), h: LOOK.label.h }
        : label;
    const number = numbered.get(key(label));
    const precise = authoredRows && number;
    const dimensions = precise
      ? { ...initialDimensions, w: captionTextWidth(initialDimensions) + 2 * LOOK.label.padX }
      : initialDimensions;
    const rim = precise ? numberLook().radius + numberLook().stroke / 2 : 0;
    const space = precise ? numberLook().captionSpace / (currentDesign().type?.unit ?? 1) : 0;
    const oldBadge = number ? 2 * numberLook().radius + FREE_PLACEMENT.labelClearance / unit : 0;
    const badgeWidth = precise ? 2 * rim + space : oldBadge;
    const anchors = new WeakMap<SceneLabel, ReturnType<typeof labelPlacement>>();
    const locate = (
      side?: SceneLabel["side"],
      along?: number,
      shape = dimensions,
      badge = badgeWidth,
    ): SceneLabel => {
      const start = edge.points[0];
      const finish = edge.points[1];
      const corridor =
        precise &&
        along === undefined &&
        edge.points.length === 2 &&
        start &&
        finish &&
        start[1] === finish[1] &&
        start[0] !== finish[0]
          ? captionCorridor({ ...layout, regions: boundaries }, [start, finish], true, true)
          : undefined;
      const seat =
        corridor &&
        start &&
        finish &&
        corridor[1] - corridor[0] >= shape.w + badge - 2 * LOOK.label.padX
          ? (((corridor[0] + corridor[1]) / 2 - start[0]) * 100) / (finish[0] - start[0])
          : along;
      const anchor = labelPlacement(
        edge.points,
        { ...shape, w: shape.w + badge },
        unit,
        side,
        seat,
      );
      const [x, y] = anchor.at;
      const candidate = {
        ...shape,
        x: x - shape.w / 2 + badge / 2,
        y: y - shape.h / 2,
        ...(side ? { side } : {}),
      };
      anchors.set(candidate, anchor);
      return candidate;
    };
    const tooNearPeer = (rect: Rect) =>
      separatedPeers.get(key(edge))?.some((peer) =>
        lineGap(peer.points, rect) <= lineGap(edge.points, rect) + 0.01,
      );
    const legacyLabel = () => {
      const preferred = locate(ref?.labelSide, ref?.along, initialDimensions, oldBadge);
      if (ref?.labelSide || (ref?.along !== undefined && !roomForCaption)) return preferred;
      const score = (candidate: SceneLabel) => {
        const at = { ...candidate, x: candidate.x - oldBadge, w: candidate.w + oldBadge };
        const margin = FREE_PLACEMENT.routeClearance / unit;
        return (
          Number(at.x < 0 || at.y < 0 || at.x + at.w > layout.width) * 100 +
          boxes.filter((box) => intersects(at, box, FREE_PLACEMENT.labelClearance / unit)).length *
            100 +
          boundaries.filter(
            (group) =>
              intersects(at, group.header) ||
              (intersects(at, group, margin) &&
                !(
                  at.x >= group.x + margin &&
                  at.y >= group.y + margin &&
                  at.x + at.w <= group.x + group.w - margin &&
                  at.y + at.h <= group.y + group.h - margin
                )),
          ).length *
            48 +
          keptLabels.filter((other) => intersects(at, other)).length * 48 +
          edges.filter((other) => crossesRect(other.points, at, 0)).length * 24 +
          (tooNearPeer(at) ? 96 : 0)
        );
      };
      let next = preferred;
      let best = score(preferred);
      for (const along of [50, 45, 55, 40, 60, 30, 70, 20, 80, 10, 90]) {
        if (!best) break;
        for (const side of SIDES) {
          const candidate = locate(side, along, initialDimensions, oldBadge);
          const obstruction = score(candidate);
          if (obstruction < best) {
            next = candidate;
            best = obstruction;
          }
        }
      }
      return next;
    };
    const preferred = precise ? locate(ref?.labelSide, ref?.along) : legacyLabel();
    let next = preferred;
    if (precise) {
      const target = ({ x, y, h }: SceneLabel): Point => [
        x + LOOK.label.padX - space - rim,
        y + h / 2,
      ];
      const area = (candidate: SceneLabel, at = target(candidate)) => {
        const [x, y] = at;
        const halfText = captionTextWidth(candidate) / 2;
        const centerText = candidate.x + candidate.w / 2;
        const top = Math.min(candidate.y, y - rim);
        return {
          x: Math.min(x - rim, centerText - halfText),
          y: top,
          w: Math.max(x + rim, centerText + halfText) - Math.min(x - rim, centerText - halfText),
          h: Math.max(candidate.y + candidate.h, y + rim) - top,
        };
      };
      const linksAcrossRegions = regionOf.get(edge.from) !== regionOf.get(edge.to);
      const clearance =
        linksAcrossRegions && diagram.placement?.gap?.across !== undefined
          ? FREE_PLACEMENT.labelClearance
          : GRID_PLACEMENT.caption.numberWall;
      const walls = boundaries.flatMap(({ id, x, y, w, h, walls }) =>
        (
          walls ?? [
            [
              [x, y],
              [x + w, y],
              [x + w, y + h],
              [x, y + h],
              [x, y],
            ],
          ]
        ).map((line) => ({ id, line })),
      );
      const pageRight = Math.max(
        layout.width,
        ...boxes.map((box) => box.x + box.w + FREE_PLACEMENT.pad / unit),
      );
      const obstruction = (candidate: SceneLabel, at?: Point) => {
        const shape = area(candidate, at);
        const attached = anchors.get(candidate)?.segment;
        const nearOwnWire = edge.points
          .slice(1)
          .some(
            (end, i) =>
              i !== attached &&
              crossesRect(
                [edge.points[i]!, end],
                shape,
                -(GRID_PLACEMENT.caption.ownWire + GRID_PLACEMENT.caption.wallStroke) / unit,
              ),
          );
        return [
          ...(shape.x < 0 || shape.y < 0 || shape.x + shape.w > pageRight ? ["paper"] : []),
          ...boxes
            .filter((box) => gapBetween(shape, box) < (FREE_PLACEMENT.labelClearance / unit) * 0.5)
            .map(({ id }) => id),
          ...walls
            .filter(({ line }) =>
              crossesRect(line, shape, -(clearance + GRID_PLACEMENT.caption.wallStroke) / unit),
            )
            .map(({ id }) => id),
          ...boundaries.filter((region) => intersects(shape, region.header)).map(({ id }) => id),
          ...keptLabels.filter((other) => intersects(shape, other)).map(({ text }) => text),
          ...(nearOwnWire || tooNearPeer(shape) ? [`${edge.from} → ${edge.to}`] : []),
          ...edges
            .filter((line) => line !== edge && crossesRect(line.points, shape, 0))
            .map(({ from, to }) => `${from} → ${to}`),
        ];
      };
      const original = legacyLabel();
      const originalAt = oldCaptionNumber(original, unit);
      if (!obstruction(original, originalAt).length) {
        keptLabels.push(original);
        movedNumbers.set(key(label), { ...precise, at: originalAt });
        return original;
      }
      let blocked = obstruction(preferred);
      let nextAt = target(next);
      const ownWire = `${edge.from} → ${edge.to}`;
      if (
        blocked.length &&
        (ref?.along === undefined ||
          (!ref?.labelSide && (roomForCaption || blocked.includes(ownWire))))
      ) {
        const distances = [
          ref?.along ?? 50,
          50,
          45,
          55,
          40,
          60,
          35,
          65,
          30,
          70,
          25,
          75,
          20,
          80,
          15,
          85,
          10,
          90,
          5,
          95,
        ];
        const sideOf = anchors.get(preferred)?.side;
        const sides = ref?.labelSide
          ? [ref.labelSide]
          : [...new Set([sideOf, sideOf === "above" ? "below" : "above", ...SIDES] as const)];
        search: for (const side of sides) {
          for (const along of distances) {
            const fitted = locate(side, along);
            const standard = locate(side, along, initialDimensions, oldBadge);
            for (const [candidate, at] of [
              [fitted, target(fitted)],
              [standard, oldCaptionNumber(standard, unit)],
            ] as const) {
              const hit = obstruction(candidate, at);
              if (hit.length >= blocked.length) continue;
              next = candidate;
              nextAt = at;
              blocked = hit;
              if (!hit.length) break search;
            }
          }
        }
      }
      if (blocked.length)
        captionConflicts.push({
          ...area(next, nextAt),
          step: label.step,
          event: label.event,
          obstacle: blocked[0]!,
        });
      movedNumbers.set(key(label), { ...precise, at: nextAt });
    }
    keptLabels.push(next);
    movedLabels.set(key(label), next);
    return next;
  });
  const imageNumbers = layout.imageNumbers?.map((n) => {
    const positioned = n.edge?.caption && movedNumbers.get(key(n.edge));
    if (positioned) return positioned;
    const caption = n.edge?.caption && movedLabels.get(key(n.edge));
    if (!caption) return n;
    return { ...n, at: oldCaptionNumber(caption, unit) };
  });
  const placedRegions = [...drawnRegions.values()].map((region) => {
    if (originalRegions.get(region.id) === region) return region;
    const step = FREE_PLACEMENT.headingGap / unit;
    for (let x = region.header.x; x + region.header.w <= region.x + region.w; x += step) {
      const header = { ...region.header, x };
      if (!edges.some((e) => crossesRect(e.points, header, 0))) return { ...region, header };
    }
    return region;
  });
  const shapes = [
    ...boxes,
    ...placedRegions,
    ...labels,
    ...ends.map((end) => ({ x: end.x - end.r, y: end.y - end.r, w: end.r * 2, h: end.r * 2 })),
  ];
  const paths = layout.paths.map((path) => {
    if (!routeChanged(path)) return path;
    const [from, to] = endpoints(path);
    const a = rects.get(from),
      b = rects.get(to);
    if (!a || !b) return path;
    const avoid = [...rects].filter(([id]) => id !== from && id !== to).map(([, r]) => r);
    const points =
      a === b
        ? resizeLoop(path.points, originalBoxes.get(path.from) ?? a, a)
        : placedWire(a, b, {}, unit, undefined, avoid);
    if (!path.label) return { ...path, points };
    const [x, y] = labelAt(points, path.label, unit);
    return {
      ...path,
      points,
      label: { ...path.label, x: x - path.label.w / 2, y: y - path.label.h / 2 },
    };
  });
  const points = [...edges, ...paths].flatMap((line) => line.points);
  const pad = FREE_PLACEMENT.pad / unit;
  const fittedGrid = fitGrid && !!(diagram.placement?.rows?.length || diagram.placement?.gap);
  // 描かない番号と、線を引き直す前の所に残る番号の分まで紙を広げない
  const drawnNumbers = (imageNumbers ?? []).filter((number) => {
    if (!number.onWire) return true;
    if (!hasStepNumbers(diagram)) return false;
    const wire = edges.find((edge) => key(edge) === (number.edge && key(number.edge)));
    return !wire || number.at[1] <= Math.max(...wire.points.map(([, y]) => y)) + 0.01;
  });
  const bottom = Math.max(
    ...shapes.map((r) => r.y + r.h),
    ...points.map(([, y]) => y),
    ...(fittedGrid
      ? [
          ...(layout.strip ? [layout.strip.y + layout.strip.h] : []),
          ...(layout.receipts ?? []).map((r) => r.y + r.h),
          ...drawnNumbers.map((n) => n.at[1] + numberLook().radius),
        ]
      : []),
  );
  return {
    ...layout,
    boxes,
    edges,
    paths,
    labels,
    regions: placedRegions,
    ends,
    ...(imageNumbers ? { imageNumbers } : {}),
    ...(captionConflicts.length ? { placementCaptionConflicts: captionConflicts } : {}),
    ...(layout.revealContacts
      ? { revealContacts: layout.revealContacts.map((e) => rerouted.get(key(e)) ?? e) }
      : {}),
    width: Math.max(
      compactPaper === undefined ? layout.width : compactPaper / unit,
      ...shapes.map((r) => r.x + r.w + pad),
      ...points.map(([x]) => x + pad),
    ),
    height: fittedGrid ? bottom + pad : Math.max(layout.height, bottom + pad),
  };
}
