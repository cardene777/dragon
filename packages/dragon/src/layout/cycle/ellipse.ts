import { GRID_PLACEMENT } from "../../look/grid-placement";
import { hasRingReturns, ringDirection } from "../../blocks/ring/direction";
import { textBox, textWidth } from "../measure";
import {
  boxColors,
  edgesOf,
  gapBetween,
  type Point,
  type Rect,
  type SceneBox,
} from "../scene";
import { CYCLE_ELLIPSE_LOOK as E, CYCLE_LOOK, cycleText } from "../../look/cycle";
import { currentDesign, readerParts } from "../../look/design";
import { HANDWRITTEN_FONT_BOX } from "../../look/typography";
import { TYPE, type TextStyle } from "../../look/values";
import type { DiagramModel } from "../../schema";
import { stepOwners } from "./groups";
import type { CycleArc, CycleCentre, CycleLayout } from "../../kinds/cycle/layout";

const turn = Math.PI * 2;
type Curve = (t: number) => Point;
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const center = (box: SceneBox): Point => [box.cx, box.cy];
const ellipse =
  (rx: number, ry: number): Curve =>
  (t) => [rx * Math.sin(t), -ry * Math.cos(t)];
const points = (path: Curve, a: number, b: number, n: number = CYCLE_LOOK.ring.samples): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => path(a + ((b - a) * i) / n));
const length = (path: Curve, a: number, b: number): number => {
  const sampled = points(path, a, b);
  return sampled.slice(1).reduce((total, p, i) => total + distance(p, sampled[i]!), 0);
};
const unit = () => currentDesign().type?.unit ?? 1;
const px = (n: number) => n / unit();
const type = (style: TextStyle) => cycleText(style, unit());

function bounds([x, y]: Point, w: number, h: number): Rect {
  return { x: x - w / 2, y: y - h / 2, w, h };
}

function clearance([x, y]: Point, box: Rect): number {
  return Math.hypot(
    Math.max(box.x - x, x - box.x - box.w, 0),
    Math.max(box.y - y, y - box.y - box.h, 0),
  );
}

function trim(path: Curve, box: Rect, a: number, b: number, gap: number): number {
  let low = 0;
  let high = 1 / 64;
  while (high < 1 && clearance(path(a + (b - a) * high), box) < gap) high += 1 / 64;
  low = high - 1 / 64;
  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2;
    if (clearance(path(a + (b - a) * mid), box) < gap) low = mid;
    else high = mid;
  }
  return a + (b - a) * high;
}

function makeArc(
  path: Curve,
  a: number,
  b: number,
  from: SceneBox,
  to: SceneBox,
  curve: CycleArc["curve"],
): CycleArc {
  const gap = px(E.gap + E.inkReserve);
  const start = trim(path, from, a, b, gap);
  const end = trim(path, to, b, a, gap);
  const [x, y] = path(end);
  const [beforeX, beforeY] = path(end - Math.sign(b - a) * 0.0001);
  return {
    from: from.id,
    to: to.id,
    curve,
    points: points(path, start, end),
    head: { x, y, angle: (Math.atan2(y - beforeY, x - beforeX) * 180) / Math.PI },
    docks: [path(a), path(b)],
  };
}

function angles(path: Curve, w: number, h: number, count: number): number[] {
  const gap = px(E.gap + E.inkReserve);
  const visible = (a: number, b: number) =>
    length(
      path,
      trim(path, bounds(path(a), w, h), a, b, gap),
      trim(path, bounds(path(b), w, h), b, a, gap),
    );
  const positions = Array.from({ length: count }, (_, i) => (i * turn) / count);
  if (count === 8) {
    let lo = 0.08;
    let hi = Math.PI / 2 - lo;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (visible(0, mid) < visible(mid, Math.PI / 2)) lo = mid;
      else hi = mid;
    }
    const q = (lo + hi) / 2;
    return [0, q, Math.PI / 2, Math.PI - q, Math.PI, Math.PI + q, (3 * Math.PI) / 2, turn - q];
  }
  for (let pass = 0; pass < 45; pass++) {
    const spans = positions.map((a, i) => visible(a, positions[i + 1] ?? turn));
    for (let i = 1; i < count; i++) {
      const delta = (spans[i]! - spans[i - 1]!) / (distance(path(positions[i]!), [0, 0]) * 4);
      positions[i]! += Math.max(-0.035, Math.min(0.035, delta));
    }
  }
  return positions;
}

const cross = ([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point) =>
  (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

function intersects(a: Point[], b: Point[]): boolean {
  return a.slice(1).some((p, i) =>
    b.slice(1).some((q, j) => {
      const r = a[i]!;
      const s = b[j]!;
      return cross(r, p, s) * cross(r, p, q) < 0 && cross(s, q, r) * cross(s, q, p) < 0;
    }),
  );
}

function circularReturn(a: Point, b: Point, inward: Point, depth: number) {
  const offset = (depth ** 2 - distance(a, b) ** 2 / 4) / (2 * depth);
  const mid: Point = [
    (a[0] + b[0]) / 2 + offset * inward[0],
    (a[1] + b[1]) / 2 + offset * inward[1],
  ];
  const start = Math.atan2(a[1] - mid[1], a[0] - mid[0]);
  const end = Math.atan2(b[1] - mid[1], b[0] - mid[0]);
  const delta = Math.atan2(Math.sin(end - start), Math.cos(end - start));
  const r = distance(mid, a);
  const path: Curve = (t) => [
    mid[0] + r * Math.cos(start + delta * t),
    mid[1] + r * Math.sin(start + delta * t),
  ];
  const sweep: 0 | 1 = delta > 0 ? 1 : 0;
  return { path, curve: { rx: r, ry: r, sweep } };
}

function arrowBounds(arc: CycleArc): Point[] {
  const { x, y, angle } = arc.head;
  const back = arc.docks ? px(E.head.length) : CYCLE_LOOK.head.back + CYCLE_LOOK.head.tip;
  const half = arc.docks ? px(E.head.half) : CYCLE_LOOK.head.half;
  const a = (angle * Math.PI) / 180;
  return [-half, half].flatMap((wing) =>
    points(
      (t) => [
        x + t * (-back * Math.cos(a) - wing * Math.sin(a)),
        y + t * (-back * Math.sin(a) + wing * Math.cos(a)),
      ],
      0,
      1,
      8,
    ),
  );
}

export function labelSpot(
  text: string,
  arc: CycleArc,
  outward: Point,
  obstacles: Rect[],
  wires: CycleArc[],
  style: TextStyle,
  shiftLimit: number,
): { text: string; x: number; y: number } {
  const minRoom = px(E.clearance + 2.5);
  const { ascent, descent } = HANDWRITTEN_FONT_BOX;
  const height = (ascent + descent) * style.size;
  const width = textWidth(text, style);
  const baseline = ((ascent - descent) * style.size) / 2;
  const ink = wires.flatMap((wire) => [...wire.points, ...arrowBounds(wire)]);
  const probes = arc.points
    .slice(4, -4)
    .flatMap((point, i) => {
      const a = arc.points[i + 3]!;
      const b = arc.points[i + 5]!;
      const len = distance(a, b) || 1;
      const nx = (a[1] - b[1]) / len;
      const ny = (b[0] - a[0]) / len;
      const side = nx * outward[0] + ny * outward[1] < 0 ? -1 : 1;
      return Array.from({ length: (shiftLimit - 12) / 2 + 1 }, (_, j) => {
        const offset = 12 + j * 2;
        return {
          x: point[0] + nx * side * px(offset),
          y: point[1] + ny * side * px(offset) + baseline,
          score: offset + 110 * Math.abs((i + 4) / (arc.points.length - 1) - 0.5),
        };
      });
    })
    .sort((a, b) => a.score - b.score);
  let best = { text, x: arc.head.x, y: arc.head.y - px(24) };
  let most = -Infinity;
  for (const { x, y } of probes) {
    const rect = bounds([x, y - baseline], width, height);
    const room = Math.min(
      ...obstacles.map((box) => gapBetween(rect, box)),
      ...ink.map((point) => clearance(point, rect)),
    );
    if (room >= minRoom) return { text, x, y };
    if (room > most) {
      best = { text, x, y };
      most = room;
    }
  }
  return best;
}

function addReturns(
  diagram: DiagramModel,
  boxes: SceneBox[],
  arcs: CycleArc[],
  origin: Point,
  obstacle: Rect[],
  path?: Curve,
  ts?: number[],
  axes?: [number, number],
) {
  const ids = boxes.map(({ id }) => id);
  const labels: { arc: CycleArc; normal: Point; text: string }[] = [];
  for (const { edge, step } of edgesOf(diagram)) {
    if (ringDirection(ids, edge.from, edge.to) !== "return") continue;
    const i = ids.indexOf(edge.from);
    const j = ids.indexOf(edge.to);
    if (arcs.some((arc) => arc.from === edge.from && arc.to === edge.to && arc.back)) continue;
    const from = boxes[i]!;
    const to = boxes[j]!;
    const a = center(from);
    const b = center(to);
    const chord = distance(a, b);
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const across: Point = [-Math.sin(angle), Math.cos(angle)];
    const sign = cross(a, b, origin) >= 0 ? 1 : -1;
    const inward: Point = [sign * across[0], sign * across[1]];
    const candidates: CycleArc[] = [];
    if (path && axes && ts && i === j + 1) {
      const mirror: Curve = (t) => {
        const [x, y] = path(t);
        const delta = (x - a[0]) * across[0] + (y - a[1]) * across[1];
        return [x - 2 * delta * across[0], y - 2 * delta * across[1]];
      };
      candidates.push(
        makeArc(mirror, ts[i]!, ts[j]!, from, to, {
          rx: axes[0],
          ry: axes[1],
          sweep: 1,
          rotate: (angle * 360) / Math.PI,
        }),
      );
    }
    for (const factor of i === j + 1 ? [0.19, 0.12, 0.29] : [0.28, 0.35, 0.22, 0.42, 0.17, 0.48]) {
      const { path, curve } = circularReturn(a, b, inward, chord * factor);
      candidates.push(makeArc(path, 0, 1, from, to, curve));
    }
    const cost = (arc: CycleArc) =>
      [...arc.points, ...arrowBounds(arc)].filter((p) =>
        obstacle.some((box) => clearance(p, box) < px(E.clearance + E.inkReserve)),
      ).length +
      300 * arcs.filter((other) => intersects(arc.points, other.points)).length;
    const arc = candidates.reduce((best, candidate) =>
      cost(candidate) < cost(best) ? candidate : best,
    );
    arc.back = { step };
    if (edge.label) labels.push({ arc, normal: inward, text: edge.label });
    arcs.push(arc);
  }
  for (const { arc, normal, text } of labels) {
    const label = labelSpot(text, arc, normal, obstacle, arcs, type(E.reason), 128);
    obstacle.push(textBox(text, label.x, label.y, type(E.reason), "middle"));
    arc.back!.label = label;
  }
}

export function cycleRoutes(diagram: DiagramModel, boxes: SceneBox[], arcs: CycleArc[]) {
  const colors = new Map(boxes.map((b) => [b.id, b.color]));
  return edgesOf(diagram).flatMap(({ edge, step, event }) => {
    const arc = arcs.find((a) => a.from === edge.from && a.to === edge.to);
    return arc
      ? [
          {
            ...edge,
            step,
            event,
            points: arc.points,
            color: colors.get(edge.to) ?? ("slate" as const),
          },
        ]
      : [];
  });
}

export function squareWithReturns(diagram: DiagramModel, layout: CycleLayout): CycleLayout {
  const arcs = layout.edges.map(({ from, to, points }): CycleArc => {
    const a = layout.boxes.find((box) => box.id === from)!;
    const b = layout.boxes.find((box) => box.id === to)!;
    const straight: Curve = (t) => [a.cx + (b.cx - a.cx) * t, a.cy + (b.cy - a.cy) * t];
    const arc = makeArc(straight, 0, 1, a, b, "line");
    const [x, y] = points.at(-1)!;
    return { ...arc, points, head: { ...arc.head, x, y }, docks: undefined };
  });
  addReturns(diagram, layout.boxes, arcs, [layout.ring.cx, layout.ring.cy], [...layout.boxes]);
  return { ...layout, ownLinks: true, arcs, edges: cycleRoutes(diagram, layout.boxes, arcs) };
}

function phaseMarks(
  diagram: DiagramModel,
  ts: number[],
  boxes: SceneBox[],
  rx: number,
  ry: number,
) {
  const owners = stepOwners(edgesOf(diagram));
  const breaks = boxes.flatMap((box, i) => {
    const step = owners.get(box.id);
    if (step === undefined || step === owners.get(boxes.at(i - 1)!.id)) return [];
    return [{ step, angle: ((ts[i - 1] ?? ts.at(-1)! - turn) + ts[i]!) / 2 }];
  });
  if (breaks.length < 2 || new Set(owners.values()).size === boxes.length) return [];
  const xRadius = rx + boxes[0]!.w / 2 + px(E.phase.outX);
  const yRadius = ry + boxes[0]!.h / 2 + px(E.phase.outY);
  const path = ellipse(xRadius, yRadius);
  const inset = (a: number, b: number, space: number): number => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 20; i++) {
      const t = (lo + hi) / 2;
      if (length(path, a, a + (b - a) * t) < space) lo = t;
      else hi = t;
    }
    return a + ((b - a) * (lo + hi)) / 2;
  };
  return breaks.map(({ step, angle }, i) => {
    const next = breaks[i + 1]?.angle ?? breaks[0]!.angle + turn;
    const start = inset(angle, next, px(E.phase.gap / 2));
    const end = inset(next, angle, px(E.phase.gap / 2));
    const [x, y] = path(inset(start, end, length(path, start, end) / 2));
    const arc: CycleArc = {
      from: "",
      to: "",
      head: { x, y, angle: 0 },
      points: points(path, start, end),
      curve: { rx: xRadius, ry: yRadius, large: end - start > Math.PI ? 1 : 0, sweep: 1 },
    };
    return {
      arc,
      step,
      label: diagram.steps[step]!.title,
      ...(owners.get(boxes[0]!.id) === step ? { firstBox: boxes[0]!.id } : {}),
      x,
      y: y + type(E.phase.type).size * 0.32,
    };
  });
}

export function ellipseCycle(
  diagram: DiagramModel,
  fits: { w: number; h: number }[],
  centre: CycleCentre,
): CycleLayout {
  const colors = boxColors(diagram);
  const w = readerParts()
    ? px(GRID_PLACEMENT.box.width)
    : Math.max(
        px(E.card.width),
        ...fits.map((box) => box.w),
        ...diagram.boxes.map(
          (box) =>
            Math.max(
              textWidth(box.name, type(E.card.name)),
              textWidth(box.sub ?? "", type(E.card.note)),
            ) + px(E.card.inset * 2),
        ),
      );
  const h = readerParts()
    ? px(GRID_PLACEMENT.box.height)
    : Math.max(
        px(E.card.height),
        ...fits.map((fit, i) => (diagram.boxes[i]?.sub || diagram.boxes[i]?.block ? fit.h : 0)),
      );
  const count = fits.length;
  const density = Math.sin(Math.PI / 8) / Math.sin(Math.PI / count);
  let rx = Math.max(
    px(E.radius.x) * density,
    (count * Math.max(w, h)) / turn,
    centre.w / 2 + w / 2,
  );
  let ry = Math.max(px(E.radius.y) * density, (centre.h + h) / 2 + px(E.clearance));
  let ts: number[];
  let boxes: SceneBox[];
  let arcs: CycleArc[];
  let path: Curve;
  for (;;) {
    path = ellipse(rx, ry);
    ts = angles(path, w, h, count);
    boxes = diagram.boxes.map((box, i) => {
      const [cx, cy] = path(ts[i]!);
      return { ...box, ...bounds([cx, cy], w, h), cx, cy, color: colors.get(box.id) ?? "slate" };
    });
    arcs = boxes.map((box, i) =>
      makeArc(path, ts[i]!, ts[i + 1] ?? turn, box, boxes[(i + 1) % count]!, { rx, ry, sweep: 1 }),
    );
    if (
      arcs.every((arc) => distance(arc.points[0]!, arc.points.at(-1)!) >= px(E.shaft)) &&
      boxes.every(
        (box, i) =>
          boxes.slice(i + 1).every((other) => gapBetween(box, other) > px(E.clearance)) &&
          (!centre.w || gapBetween(box, centre) > px(E.clearance)),
      )
    )
      break;
    rx *= 1.12;
    ry *= 1.12;
  }
  const returning = hasRingReturns(diagram);
  const obstacle: Rect[] = [...boxes, ...(centre.w ? [centre] : [])];
  if (returning) addReturns(diagram, boxes, arcs, [0, 0], obstacle, path, ts, [rx, ry]);
  const phases =
    diagram.cycle?.shape === "ring" && !returning ? phaseMarks(diagram, ts, boxes, rx, ry) : [];
  for (const { step, event, edge } of edgesOf(diagram)) {
    if (edge.carry.kind !== "tag") continue;
    const arc = arcs.find((a) => a.from === edge.from && a.to === edge.to);
    if (!arc) continue;
    const [x, y] = arc.points[Math.floor(arc.points.length / 2)]!;
    const r = Math.hypot(x, y) || 1;
    const tagStyle = readerParts() ? TYPE.labelJa : type(E.tag);
    const tag = labelSpot(edge.carry.text, arc, [x / r, y / r], obstacle, arcs, tagStyle, 90);
    (arc.tags ??= []).push({ ...tag, step, event });
    obstacle.push(textBox(tag.text, tag.x, tag.y, tagStyle, "middle"));
  }
  for (const phase of phases) {
    obstacle.push(textBox(phase.label, phase.x, phase.y, type(E.phase.type), "middle"));
    obstacle.push(...phase.arc.points.map((p) => bounds(p, 0, 0)));
  }
  const side = Math.max(
    (px(E.width) * Math.max(1, density)) / 2,
    ...obstacle.map((b) => Math.max(-b.x, b.x + b.w) + px(E.pad)),
  );
  const top = Math.min(...obstacle.map((b) => b.y));
  const bottom = Math.max(...obstacle.map((b) => b.y + b.h));
  const dx = side;
  const dy = Math.max(px(E.centreY) * density, px(E.pad + E.title.y) - top);
  const move = ([x, y]: Point): Point => [x + dx, y + dy];
  for (const arc of [...arcs, ...phases.map((part) => part.arc)]) {
    arc.points = arc.points.map(move);
    if (arc.docks) arc.docks = [move(arc.docks[0]), move(arc.docks[1])];
    arc.head.x += dx;
    arc.head.y += dy;
    for (const label of [...(arc.tags ?? []), ...(arc.back?.label ? [arc.back.label] : [])]) {
      label.x += dx;
      label.y += dy;
    }
  }
  for (const phase of phases) {
    phase.x += dx;
    phase.y += dy;
  }
  const placed = boxes.map((box) => ({
    ...box,
    x: box.x + dx,
    y: box.y + dy,
    cx: box.cx + dx,
    cy: box.cy + dy,
  }));
  const edges = cycleRoutes(diagram, placed, arcs);
  return {
    kind: "cycle",
    ownLinks: true,
    choiceColumns: true,
    reveal: returning ? "serial" : "ordered",
    revealLimit: Math.max(currentDesign().reveal?.orderedLimit ?? 15, 1.3 * edges.length + 1.4),
    width: side * 2,
    height: Math.max(
      px(E.height) * density,
      bottom + dy + px(E.clearance + (E.pad - E.clearance) * Math.max(0, 1 - density)),
    ),
    boxes: placed,
    edges,
    revealContacts: edges,
    regions: [],
    lifelines: [],
    labels: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
    arcs,
    phases,
    ring: { cx: dx, cy: dy, r: rx },
    ...(centre.rows.length ? { inlineValues: true as const } : {}),
    centre: {
      ...centre,
      x: centre.x + dx,
      y: centre.y + dy,
      ...(centre.title ? { title: { ...centre.title, y: centre.title.y + dy } } : {}),
      rows: centre.rows.map((row) => ({ ...row, y: row.y + dy })),
    },
    current: diagram.steps.map(
      (step) =>
        step.events.flatMap((event) => (event.type === "edge" ? [event.to] : [])).at(-1) ??
        boxes[0]!.id,
    ),
  };
}
