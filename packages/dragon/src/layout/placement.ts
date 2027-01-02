import type { LabelSide } from "../blocks/edge-label/block";
import { FREE_PLACEMENT } from "../look/grid-placement";
import type { Point, Rect } from "./scene";

export const PORTS = ["top", "right", "bottom", "left"] as const;
export type Port = (typeof PORTS)[number];
export type Size = { width: number; height: number };
export type Move = { x: number; y: number };
export type Gap = { across?: number; down?: number };
export type TrackGaps = {
  across: ReadonlyMap<number, number>;
  down: ReadonlyMap<number, number>;
};
export type Placement = { rows?: { cells: string[] }[]; gap?: Gap };
export type BoxPlacement = { size?: Size; move?: Move };
export type GroupPlacement = { pad?: number; move?: Move; parent?: string };
export type EdgePlacement = {
  out?: Port;
  in?: Port;
  via?: { side: LabelSide; box: string };
  along?: number;
};
export type PlacementRules = {
  ownLayout?: true;
  fitGrid?: true;
  ports?: readonly Port[];
  endpoints?: readonly string[];
  captions?: false;
  groups?: false;
};

export const sizeText = (size?: Size) => size && `${size.width}x${size.height}`;
export const moveText = (move?: Move) =>
  move &&
  [
    ...(move.x || !move.y ? [`${move.x < 0 ? "left" : "right"} ${Math.abs(move.x)}`] : []),
    ...(move.y ? [`${move.y < 0 ? "up" : "down"} ${Math.abs(move.y)}`] : []),
  ].join(" ");
export const viaText = (via?: EdgePlacement["via"]) => via && `${via.side} ${via.box}`;

export const intersects = (a: Rect, b: Rect, gap = 0) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

/** Decides only the rectangles that are explicitly overridden, or displaced by a new size. */
export function placedRects<T extends Rect & { id: string }>(
  base: readonly T[],
  settings: ReadonlyMap<string, BoxPlacement>,
  placement: Placement | undefined,
  related: readonly { from: string; to: string }[],
  unit: number,
  defaults: Omit<typeof FREE_PLACEMENT, "paper"> & { paper: number },
  endIds: readonly string[] = [],
  extra?: TrackGaps,
  reserveRowHeading = true,
): Map<string, Rect> {
  const rects = new Map<string, Rect>(base.map((box) => [box.id, box]));
  let gapX = (placement?.gap?.across ?? defaults.across) / unit;
  const gapY = (placement?.gap?.down ?? defaults.down) / unit;
  const pad = defaults.pad / unit;
  const designed = new Map(
    base.map((b) => {
      const size = settings.get(b.id)?.size;
      const w = size ? size.width / unit : b.w;
      const h = size ? size.height / unit : b.h;
      return [b.id, { x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h }] as const;
    }),
  );
  const rows = placement?.rows;
  if (rows?.length || placement?.gap) {
    const tracks =
      rows?.map(({ cells }) => cells) ??
      [...new Set(base.map((b) => b.y + b.h / 2))]
        .sort((a, b) => a - b)
        .map((y) =>
          base
            .filter((b) => b.y + b.h / 2 === y)
            .sort((a, b) => a.x - b.x)
            .map((b) => b.id),
        );
    const spans = new Map<string, { c: number; r: number; endC: number; endR: number }>();
    for (const [r, row] of tracks.entries())
      for (const [c, id] of row.entries()) {
        if (id === "-" || !designed.has(id)) continue;
        const at = spans.get(id);
        if (at) {
          at.endC = Math.max(at.endC, c);
          at.endR = r;
        } else spans.set(id, { r, c, endC: c, endR: r });
      }
    const columns = Math.max(1, ...tracks.map((r) => r.length));
    const w = Math.max(
      1,
      ...[...spans].map(
        ([id, s]) => (designed.get(id)!.w - (s.endC - s.c) * gapX) / (s.endC - s.c + 1),
      ),
    );
    const h = Math.max(
      1,
      ...[...spans].map(
        ([id, s]) => (designed.get(id)!.h - (s.endR - s.r) * gapY) / (s.endR - s.r + 1),
      ),
    );
    const width = defaults.paper / unit;
    if (rows?.length && placement?.gap?.across === undefined && columns > 1)
      gapX = Math.max(gapX, (width - (2 * defaults.rowSide) / unit - columns * w) / (columns - 1));
    const columnWidths = Array.from({ length: columns }, (_, c) => {
      const ids = tracks.map((row) => row[c]).filter((id) => id && id !== "-");
      return ids.length && ids.every((id) => endIds.includes(id!))
        ? Math.max(...ids.map((id) => designed.get(id!)?.w ?? 0)) || w
        : w;
    });
    const within = (start: number, count: number, gaps: ReadonlyMap<number, number> | undefined) =>
      Array.from({ length: count - 1 }, (_, i) => gaps?.get(start + i) ?? 0).reduce(
        (a, b) => a + b,
        0,
      );
    const spanWidth = (c: number, count: number) =>
      columnWidths.slice(c, c + count).reduce((sum, n) => sum + n, 0) +
      (count - 1) * gapX +
      within(c, count, extra?.across);
    const left = Math.max(pad, (width - spanWidth(0, columns)) / 2);
    const top = Math.max(
      rows?.length
        ? reserveRowHeading
          ? (defaults.rowTop -
              (extra?.across.size && placement?.gap?.across !== undefined
                ? defaults.bandGap / 2
                : 0)) /
            unit
          : 0
        : pad,
      Math.min(...base.map((box) => box.y)),
    );
    rects.clear();
    const cell = (r: number, c: number) => ({
      x: left + (c ? spanWidth(0, c) + gapX + (extra?.across.get(c - 1) ?? 0) : 0),
      y: top + r * (h + gapY) + within(0, r + 1, extra?.down),
      w: columnWidths[c]!,
      h,
    });
    for (const [id, s] of spans) {
      const at = cell(s.r, s.c);
      const box = designed.get(id)!;
      const ww = s.endC === s.c ? box.w : spanWidth(s.c, s.endC - s.c + 1);
      const hh =
        s.endR === s.r
          ? box.h
          : (s.endR - s.r + 1) * h +
            (s.endR - s.r) * gapY +
            within(s.r, s.endR - s.r + 1, extra?.down);
      rects.set(id, {
        x: at.x + (s.endC === s.c ? (at.w - ww) / 2 : 0),
        y: at.y + (s.endR === s.r ? (h - hh) / 2 : 0),
        w: ww,
        h: hh,
      });
    }
    for (const b of base)
      if (!rects.has(b.id)) {
        const box = designed.get(b.id)!;
        const peers = related.flatMap((e) => {
          const id = e.from === b.id ? e.to : e.to === b.id ? e.from : undefined;
          const peer = id && rects.get(id);
          return peer ? [peer] : [];
        });
        const distance = (at: Rect) =>
          Math.min(
            ...(peers.length ? peers : [cell(tracks.length, 0)]).map(
              (p) => Math.abs(at.x - p.x) + Math.abs(at.y - p.y),
            ),
          );
        const free = Array.from({ length: tracks.length + base.length }, (_, r) =>
          Array.from({ length: columns }, (_, c) => ({ ...cell(r, c), w: box.w, h: box.h })),
        )
          .flat()
          .filter((at) => ![...rects.values()].some((other) => intersects(at, other)));
        const best = free.sort((a, b) => distance(a) - distance(b))[0];
        rects.set(
          b.id,
          best ?? {
            ...box,
            x: left,
            y: Math.max(top, ...[...rects.values()].map((p) => p.y + p.h)) + gapY,
          },
        );
      }
  } else {
    for (const b of base) {
      if (!settings.get(b.id)?.size) continue;
      const grown = designed.get(b.id)!;
      rects.set(b.id, grown);
      for (const other of base) {
        const at = rects.get(other.id)!;
        if (
          other.id === b.id ||
          settings.get(other.id)?.size ||
          !intersects(grown, at) ||
          intersects(b, other)
        )
          continue;
        const alternatives = [
          { ...at, x: grown.x + grown.w + pad },
          { ...at, x: grown.x - at.w - pad },
          { ...at, y: grown.y + grown.h + pad },
          { ...at, y: grown.y - at.h - pad },
        ];
        const fitting = alternatives.filter(
          (a) =>
            a.x >= 0 &&
            a.y >= 0 &&
            ![...rects].some(([id, r]) => id !== other.id && intersects(a, r)),
        );
        const distance = (a: Rect) => Math.abs(a.x - at.x) + Math.abs(a.y - at.y);
        const target = fitting.sort((a, b) => distance(a) - distance(b))[0];
        if (target) rects.set(other.id, target);
      }
    }
  }
  for (const [id, rect] of rects) {
    const move = settings.get(id)?.move;
    if (move) rects.set(id, { ...rect, x: rect.x + move.x / unit, y: rect.y + move.y / unit });
  }
  return rects;
}

export const center = (r: Rect): Point => [r.x + r.w / 2, r.y + r.h / 2];
export function facing(a: Rect, b: Rect): Port {
  const [x, y] = center(a),
    [u, v] = center(b);
  if (a.y + a.h <= b.y) return "bottom";
  if (b.y + b.h <= a.y) return "top";
  return Math.abs(u - x) >= Math.abs(v - y)
    ? u >= x
      ? "right"
      : "left"
    : v >= y
      ? "bottom"
      : "top";
}
const vectors: Record<Port, Point> = { top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] };
export function port(r: Rect, side: Port): Point {
  const [x, y] = center(r),
    [dx, dy] = vectors[side];
  return [x + (dx * r.w) / 2, y + (dy * r.h) / 2];
}

export function placedWire(
  a: Rect,
  b: Rect,
  edge: EdgePlacement,
  unit: number,
  via: Rect | undefined,
  obstacles: readonly Rect[] = [],
  endpoints?: { start: Point; end: Point; separate?: { gap: number; outset: number; accepts: (points: Point[]) => boolean } },
): Point[] {
  const [ax, ay] = center(a),
    [bx, by] = center(b);
  const around =
    !endpoints &&
    !via &&
    !edge.out &&
    !edge.in &&
    ax > bx &&
    Math.abs(ay - by) < 0.001 &&
    obstacles.some(
      (rect) =>
        rect.x > b.x + b.w && rect.x + rect.w < a.x && rect.y <= ay && rect.y + rect.h >= ay,
    );
  const left = edge.out ?? (around ? "top" : facing(a, b)),
    right = edge.in ?? (around ? "top" : facing(b, a));
  const p = endpoints?.start ?? port(a, left),
    q = endpoints?.end ?? port(b, right);
  const [dx, dy] = vectors[left];
  const aligned = Math.abs((q[0] - p[0]) * dy - (q[1] - p[1]) * dx) < 0.001;
  const forward = (q[0] - p[0]) * dx + (q[1] - p[1]) * dy;
  const opposed = dx === -vectors[right][0] && dy === -vectors[right][1];
  const separate = endpoints?.separate;
  if (
    !via &&
    (!separate || separate.accepts([p, q])) &&
    opposed &&
    aligned &&
    forward > 0 &&
    !obstacles.some((r) =>
      intersects(
        {
          x: Math.min(p[0], q[0]),
          y: Math.min(p[1], q[1]),
          w: Math.abs(p[0] - q[0]),
          h: Math.abs(p[1] - q[1]),
        },
        r,
        FREE_PLACEMENT.routeClearance / unit,
      ),
    )
  )
    return [p, q];
  const clear =
    (opposed && forward > 0
      ? Math.min(FREE_PLACEMENT.wireClearance / unit, forward / 3)
      : FREE_PLACEMENT.wireClearance / unit) + (separate?.outset ?? 0);
  const stub = ([x, y]: Point, side: Port): Point => [
    x + vectors[side][0] * clear,
    y + vectors[side][1] * clear,
  ];
  const s = stub(p, left),
    t = stub(q, right);
  const fresh = (points: Point[]) =>
    points.filter(([x, y], i, all) => !i || x !== all[i - 1]![0] || y !== all[i - 1]![1]);
  if (via && edge.via) {
    const side = edge.via.side;
    if (side === "left" || side === "right") {
      const x =
        side === "left"
          ? Math.min(
              via.x - clear,
              left === "left" ? s[0] : Infinity,
              right === "left" ? t[0] : Infinity,
            )
          : Math.max(
              via.x + via.w + clear,
              left === "right" ? s[0] : -Infinity,
              right === "right" ? t[0] : -Infinity,
            );
      return fresh([p, s, [x, s[1]], [x, t[1]], t, q]);
    }
    const y =
      side === "above"
        ? Math.min(
            via.y - clear,
            left === "top" ? s[1] : Infinity,
            right === "top" ? t[1] : Infinity,
          )
        : Math.max(
            via.y + via.h + clear,
            left === "bottom" ? s[1] : -Infinity,
            right === "bottom" ? t[1] : -Infinity,
          );
    return fresh([p, s, [s[0], y], [t[0], y], t, q]);
  }
  const midX = (s[0] + t[0]) / 2,
    midY = (s[1] + t[1]) / 2;
  const paths: Point[][] = [
    [s, [s[0], midY], [t[0], midY], t],
    [s, [s[0], t[1]], t],
    [s, [t[0], s[1]], t],
    ...[midX, ...obstacles.flatMap((r) => [r.x - clear, r.x + r.w + clear])].map((x): Point[] => [
      s,
      [x, s[1]],
      [x, t[1]],
      t,
    ]),
    ...obstacles
      .flatMap((r) => [r.y - clear, r.y + r.h + clear])
      .map((y): Point[] => [s, [s[0], y], [t[0], y], t]),
  ];
  if (separate) {
    for (const shift of [separate.gap, -separate.gap, 2 * separate.gap, -2 * separate.gap]) {
      const x = midX + shift;
      const y = midY + shift;
      paths.push([s, [x, s[1]], [x, t[1]], t], [s, [s[0], y], [t[0], y], t]);
    }
  }
  const cost = (path: Point[]) =>
    path.slice(1).reduce((sum, v, i) => {
      const u = path[i]!;
      const length = Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]);
      if (!length) return sum;
      const prev = path[i - 1];
      const turns =
        prev !== undefined && (u[0] - prev[0]) * (v[1] - u[1]) !== (u[1] - prev[1]) * (v[0] - u[0]);
      const reverses =
        prev !== undefined &&
        (u[0] - prev[0]) * (v[0] - u[0]) + (u[1] - prev[1]) * (v[1] - u[1]) < 0;
      const segment = {
        x: Math.min(u[0], v[0]),
        y: Math.min(u[1], v[1]),
        w: Math.abs(u[0] - v[0]),
        h: Math.abs(u[1] - v[1]),
      };
      return (
        sum +
        length +
        (turns ? clear / 2 : 0) +
        (reverses ? 100000 : 0) +
        obstacles.filter((r) => intersects(segment, r, FREE_PLACEMENT.routeClearance / unit))
          .length *
          100000
      );
    }, 0);
  const returnAcross = Math.abs(p[1] - q[1]) < 0.001 && p[0] > q[0] && !edge.out && !edge.in;
  const candidates = paths.map((path) => {
    const points = fresh([p, ...path, q]);
    const acrossBelow = returnAcross && points.some(([, y]) => y > p[1] + clear);
    return { points, cost: cost(points) + (acrossBelow ? 6 * clear : 0) +
      (separate && !separate.accepts(points) ? 1000000 : 0) };
  });
  const points = candidates.reduce((best, next) =>
    next.cost < best.cost - 0.001 ? next : best,
  ).points;
  return points.filter(
    (v, i) =>
      !i ||
      i === points.length - 1 ||
      !(
        (points[i - 1]![0] === v[0] &&
          v[0] === points[i + 1]![0] &&
          (v[1] - points[i - 1]![1]) * (points[i + 1]![1] - v[1]) >= 0) ||
        (points[i - 1]![1] === v[1] &&
          v[1] === points[i + 1]![1] &&
          (v[0] - points[i - 1]![0]) * (points[i + 1]![0] - v[0]) >= 0)
      ),
  );
}

export function labelAt(
  points: readonly Point[],
  rect: Rect,
  unit: number,
  side?: LabelSide,
  along = 50,
): Point {
  return labelPlacement(points, rect, unit, side, along).at;
}

export function labelPlacement(
  points: readonly Point[],
  rect: Rect,
  unit: number,
  side?: LabelSide,
  along = 50,
): { at: Point; segment: number; side?: LabelSide } {
  let length = 0;
  const spans = points.slice(1).map((b, i) => {
    const a = points[i]!;
    const start = length;
    length += Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { a, b, start, end: length };
  });
  const target = (length * along) / 100;
  const horizontal = side === "above" || side === "below";
  const room = horizontal ? rect.w : rect.h;
  const matching = side
    ? spans.filter((s) => (s.a[1] === s.b[1]) === horizontal && s.end - s.start >= room)
    : [];
  const at = (s: (typeof spans)[number]) => {
    const inside = matching.length ? room / 2 : 0;
    return Math.max(s.start + inside, Math.min(target, s.end - inside));
  };
  const span = matching.length
    ? matching.reduce((a, b) => (Math.abs(at(a) - target) <= Math.abs(at(b) - target) ? a : b))
    : (spans.find((s) => target <= s.end) ?? spans.at(-1));
  if (!span) return { at: center(rect), segment: -1, side };
  const ratio = span.end > span.start ? (at(span) - span.start) / (span.end - span.start) : 0;
  const x = span.a[0] + ratio * (span.b[0] - span.a[0]),
    y = span.a[1] + ratio * (span.b[1] - span.a[1]);
  const near = side ?? (span.a[1] === span.b[1] ? "above" : "right");
  const d = FREE_PLACEMENT.labelClearance / unit;
  return {
    at: [
      x + (near === "right" ? rect.w / 2 + d : near === "left" ? -rect.w / 2 - d : 0),
      y + (near === "below" ? rect.h / 2 + d : near === "above" ? -rect.h / 2 - d : 0),
    ],
    segment: spans.indexOf(span),
    side: near,
  };
}
