import { placedRects, placedWire, labelAt } from "../../layout/placement";
import { geometryAsked } from "../../layout/placement-options";
import { FREE_PLACEMENT } from "../../look/grid-placement";
import { unit } from "../../blocks/box/picture";
import {
  edgeEvents,
  centeredBox,
  iconAt,
  measured,
  rowsOf,
  writing,
  picture,
  pictureTop,
  prominent,
  px,
  roleOf,
  type PicturePart,
} from "../../blocks/box/picture";
import type { Point, Rect } from "../../layout/scene";
import { PICTURE } from "../../look/picture";
import type { Box, DiagramModel } from "../../schema";
import { readerNet } from "../../layout/net/reader-layout";

type Link = ReturnType<typeof edgeEvents>[number];
type Node = { box: Box; children: Node[]; size: number; depth: number };
type Tile = Rect & { node: Box };
const linkValue = (edge: Link) =>
  Number(edge.label?.replaceAll(",", "").match(/\d+(?:\.\d+)?/u)?.[0] ?? 0);

function spanning(root: Box, boxes: Box[], edges: Link[]): Node {
  const byId = new Map(boxes.map((box) => [box.id, box]));
  const seen = new Set<string>([root.id]);
  function branch(box: Box, depth: number): Node {
    const children: Node[] = [];
    for (const edge of edges) {
      const id = edge.from === box.id ? edge.to : edge.to === box.id ? edge.from : undefined;
      if (!id || seen.has(id) || !byId.has(id)) continue;
      seen.add(id);
      children.push(branch(byId.get(id)!, depth + 1));
    }
    return {
      box,
      depth,
      children,
      size: Math.max(
        1,
        children.reduce((sum, kid) => sum + kid.size, 0),
      ),
    };
  }
  return branch(root, 0);
}

const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const cross = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];
const distance = (p: Point, r: Rect) =>
  Math.hypot(Math.max(r.x - p[0], p[0] - r.x - r.w, 0), Math.max(r.y - p[1], p[1] - r.y - r.h, 0));
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const distanceBetween = (a: Rect, b: Rect) =>
  Math.hypot(
    Math.max(a.x - b.x - b.w, b.x - a.x - a.w, 0),
    Math.max(a.y - b.y - b.h, b.y - a.y - a.h, 0),
  );
function route(link: Link, p: Point, c: Point, d: Point, q: Point) {
  const samples: Point[] = Array.from({ length: 33 }, (_, i) => {
    const t = i / 32,
      u = 1 - t;
    return [0, 1].map(
      (k) => u ** 3 * p[k]! + 3 * u * u * t * c[k]! + 3 * u * t * t * d[k]! + t ** 3 * q[k]!,
    ) as Point;
  });
  return {
    link,
    points: [p, q],
    samples,
    curve: `M${p.join(" ")}C${[...c, ...d, ...q].join(" ")}`,
    label: samples[16]!,
  };
}
function port(a: Rect, b: Rect): Point {
  const m: Point = [a.x + a.w / 2, a.y + a.h / 2];
  const delta: Point = [b.x + b.w / 2 - m[0], b.y + b.h / 2 - m[1]];
  const cap = Math.min(a.w / 2 / Math.abs(delta[0]), a.h / 2 / Math.abs(delta[1]));
  return add(m, [delta[0] * cap, delta[1] * cap]);
}

/** Order groups around their most connected neighbor. Optimize proper crossings before length. */
function around(root: Box, boxes: Box[], links: Link[]): Map<string, Point> {
  const adjacent = new Map(boxes.map((box) => [box.id, [] as string[]]));
  for (const { from, to } of links) {
    adjacent.get(from)!.push(to);
    adjacent.get(to)!.push(from);
  }
  const groupOf = new Map([[root.id, -1]]);
  function visit(id: string, group: number) {
    if (groupOf.has(id)) return;
    groupOf.set(id, group);
    for (const to of adjacent.get(id)!) visit(to, group);
  }
  boxes.forEach((box, i) => visit(box.id, i));
  const direct = new Set(adjacent.get(root.id));
  const around = boxes
    .filter((box) => box !== root)
    .map((box) => box.id)
    .sort((a, b) => groupOf.get(a)! - groupOf.get(b)!);
  const points = (order: string[]) =>
    new Map<string, Point>([
      [root.id, [0, 0]],
      ...order.map((id, i): [string, Point] => {
        const angle = (i / order.length - 0.25) * Math.PI * 2;
        const r = direct.has(id) ? 1 : PICTURE.net.outer;
        return [id, [Math.cos(angle) * r, Math.sin(angle) * r]];
      }),
    ]);
  function score(order: string[]) {
    const map = points(order);
    const edges = links.map((l) => ({ l, p: map.get(l.from)!, q: map.get(l.to)! }));
    let cost = 0;
    for (const [i, { l, p, q }] of edges.entries()) {
      const v = sub(q, p);
      cost += Math.hypot(...v);
      for (const other of edges.slice(i + 1)) {
        if ([other.l.from, other.l.to].some((id) => id === l.from || id === l.to)) continue;
        const w = sub(other.q, other.p),
          d = cross(v, w),
          diff = sub(other.p, p);
        if (Math.abs(d) < 1e-8) continue;
        const t = cross(diff, w) / d,
          u = cross(diff, v) / d;
        if (t > 0 && t < 1 && u > 0 && u < 1) cost += 1000;
      }
      for (const [id, r] of map) {
        if (l.from === id || l.to === id) continue;
        const relative = sub(r, p),
          t = (relative[0] * v[0] + relative[1] * v[1]) / (v[0] ** 2 + v[1] ** 2);
        if (t > 0 && t < 1)
          cost += 100 * Math.max(0, 0.25 - Math.abs(cross(relative, v)) / Math.hypot(...v));
      }
    }
    return cost;
  }
  let best = around,
    bestCost = score(best);
  const starts = Math.min(around.length, PICTURE.net.seeds);
  for (let seed = 0; seed < starts; seed++) {
    const order = [...around.slice(seed), ...around.slice(0, seed)];
    if (seed % 2) order.reverse();
    let value = score(order);
    for (let pass = 0; pass < PICTURE.net.reorderPasses; pass++) {
      let changed = false;
      for (let i = 0; i < order.length; i++)
        for (let j = i + 1; j < order.length; j++) {
          if (groupOf.get(order[i]!) !== groupOf.get(order[j]!)) continue;
          [order[i], order[j]] = [order[j]!, order[i]!];
          const candidate = score(order);
          if (candidate + 1e-6 < value) {
            value = candidate;
            changed = true;
          } else [order[i], order[j]] = [order[j]!, order[i]!];
        }
      if (!changed) break;
    }
    if (value < bestCost) {
      best = order;
      bestCost = value;
    }
  }
  return points(best);
}

export function layout(diagram: DiagramModel) {
  if (readerParts()) return readerNet(diagram);
  const L = PICTURE.net,
    margin = px(PICTURE.margin),
    top = pictureTop();
  const tiles = new Map<string, Tile>();
  const edges = edgeEvents(diagram).filter((edge) => edge.from !== edge.to);
  const ids = new Set(diagram.boxes.map((box) => box.id));
  const links = edges.filter((edge) => ids.has(edge.from) && ids.has(edge.to));
  const byDegree = (id: string) =>
    links.filter((link) => link.from === id || link.to === id).length;
  const root =
    diagram.boxes.find((box) => box.main) ??
    [...diagram.boxes].sort((a, b) => byDegree(b.id) - byDegree(a.id))[0]!;
  const hub = spanning(root, diagram.boxes, links);
  const reader = readerParts();
  const measuredLinks = links.every((link) => /^[+−-]?\d/u.test(link.label?.trim() ?? ""));
  const look = READER_LOOK.compact;
  const w = reader
    ? Math.max(
        px(look.netWidth),
        ...diagram.boxes.map(
          (b) =>
            measured(b.name, "name") +
            px(READER_LOOK.parts.box.padding * 2 + (b.icon ? READER_LOOK.parts.box.icon : 0)),
        ),
      )
    : px(L.width);
  const h = reader
    ? px(READER_LOOK.parts.box.height)
    : Math.max(
        px(L.height),
        ...diagram.boxes.map((box) => {
          const room = w - 2 * px(L.treePad);
          return (
            px(box.icon ? 56 : 0) +
            rowsOf(box.name, "name", room).length * writing("name").size * PICTURE.lineSpace +
            rowsOf(box.sub, "note", room).length * writing("note").size * PICTURE.lineSpace +
            px(16)
          );
        }),
      );
  const pitch = h + px(L.rowGap);
  const sumTree = (n: Node): number => 1 + n.children.reduce((s, b) => s + sumTree(b), 0);
  const heightTree = (n: Node): number => Math.max(n.depth, ...n.children.map(heightTree));
  const degree = heightTree(hub);
  const tree =
    sumTree(hub) === diagram.boxes.length &&
    links.length === diagram.boxes.length - 1 &&
    degree <= L.maxTreeDepth;
  const routes: { link: Link; points: Point[]; curve: string; samples: Point[]; label: Point }[] =
    [];

  const put = (node: Box, cx: number, cy: number) => {
    const height = reader && node !== root ? px(look.list) : h;
    return tiles.set(node.id, { node, x: cx - w / 2, y: cy - height / 2, w, h: height });
  };
  let width = px(reader ? READER_LOOK.width : PICTURE.width),
    bottom = top;
  if (tree && (!reader || measuredLinks)) {
    const split = Math.ceil(hub.children.length / 2);
    const sides = [hub.children.slice(0, split), hub.children.slice(split)];
    const depths = sides.map((children) => Math.max(0, ...children.map(heightTree)));
    const sizes = sides.map((children) => children.reduce((s, p) => s + p.size, 0));
    const gap = px(reader ? look.netGutter : L.gutter);
    width = Math.max(
      px(reader ? READER_LOOK.width : PICTURE.width),
      2 * margin + w + (depths[0]! + depths[1]!) * (w + gap),
    );
    const x0 = (width - (depths[0]! + depths[1]!) * (w + gap)) / 2 + depths[0]! * (w + gap);
    const slots = Math.max(1, ...sizes);
    const y0 = top + (slots * pitch) / 2;
    put(root, x0, y0);
    function tile(branch: Node, side: number, y: number) {
      put(branch.box, x0 + side * branch.depth * (w + gap), y + (branch.size * pitch) / 2);
      for (const child of branch.children) {
        tile(child, side, y);
        y += child.size * pitch;
      }
    }
    sides.forEach((children, side) => {
      let y = y0 - (sizes[side]! * pitch) / 2;
      for (const child of children) {
        tile(child, side === 0 ? -1 : 1, y);
        y += child.size * pitch;
      }
    });
    const port = (tile: Tile, other: Tile) => {
      const sign = Math.sign(other.x - tile.x);
      const neighbors = links
        .flatMap((link) =>
          link.from === tile.node.id
            ? [tiles.get(link.to)!]
            : link.to === tile.node.id
              ? [tiles.get(link.from)!]
              : [],
        )
        .filter((b) => Math.sign(b.x - tile.x) === sign)
        .sort((a, b) => a.y - b.y);
      return (
        tile.y +
        tile.h / 2 +
        (neighbors.indexOf(other) - (neighbors.length - 1) / 2) * px(L.portGap)
      );
    };
    for (const link of links) {
      const a = tiles.get(link.from)!,
        b = tiles.get(link.to)!;
      const sign = Math.sign(b.x - a.x);
      const p: Point = [a.x + (sign > 0 ? w : 0), port(a, b)],
        q: Point = [b.x + (sign < 0 ? w : 0), port(b, a)];
      const mid = (p[0] + q[0]) / 2;
      routes.push(route(link, p, [mid, p[1]], [mid, q[1]], q));
    }
    bottom = top + slots * pitch;
  } else {
    const positions = around(root, diagram.boxes, links);
    // Grow the same connected layout until an edge can pass every unrelated box.
    const radius = px(Math.max(L.ring, L.ringPerNode * (diagram.boxes.length - 1)));
    const maxRadius = radius * 3;
    for (let size = radius; size <= maxRadius; size += px(L.ringStep)) {
      tiles.clear();
      routes.length = 0;
      width = reader && !measuredLinks ? px(READER_LOOK.width) : 2 * (size * L.outer + w + margin);
      bottom = top + 2 * (size * L.outer + h);
      const radiusX = Math.min(size, Math.max(0, width / 2 - w / 2 - margin));
      for (const box of diagram.boxes) {
        const [x, y] = positions.get(box.id)!;
        put(box, width / 2 + x * radiusX, top + (bottom - top) / 2 + y * size);
      }
      for (const link of links) {
        const a = tiles.get(link.from)!,
          b = tiles.get(link.to)!;
        const p = port(a, b),
          q = port(b, a);
        const x = q[0] - p[0],
          y = q[1] - p[1],
          length = Math.hypot(x, y);
        const bend = Math.min(px(L.curve), length / 10);
        routes.push(
          route(
            link,
            p,
            [p[0] + x / 3 - (y / length) * bend, p[1] + y / 3 + (x / length) * bend],
            [p[0] + (x * 2) / 3 - (y / length) * bend, p[1] + (y * 2) / 3 + (x / length) * bend],
            q,
          ),
        );
      }
      if (
        !routes.some((r) =>
          [...tiles.values()].some(
            (t) =>
              t.node.id !== r.link.from &&
              t.node.id !== r.link.to &&
              r.samples.some((p) => distance(p, t) < px(L.labelGap)),
          ),
        )
      )
        break;
    }
  }
  const strongest = Math.max(1, ...links.map(linkValue));
  const thickness = (link: Link) => L.weightMin + (linkValue(link) / strongest) * L.weightRange;
  const taken: Rect[] = [];
  for (const r of routes) {
    if (!r.link.label) continue;
    const labelWidth = measured(r.link.label, "note"),
      height = writing("note").size * PICTURE.lineSpace;
    const candidates: Point[] = [];
    for (const offset of L.labelOffsets)
      for (const i of [16, 12, 20, 9, 23, 6, 26, 4, 28]) {
        const p = r.samples[i]!,
          a = r.samples[i - 1]!,
          b = r.samples[i + 1]!;
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const dx = (b[1] - a[1]) / d,
          dy = -(b[0] - a[0]) / d;
        for (const sign of [1, -1]) {
          const gap =
            px(offset + L.labelGap) +
            (Math.abs(dx) * labelWidth) / 2 +
            (Math.abs(dy) * height) / 2 +
            px(thickness(r.link)) / 2;
          candidates.push([p[0] + sign * dx * gap, p[1] + sign * dy * gap]);
        }
      }
    const bounds = ([x, y]: Point) => ({
      x: x - labelWidth / 2,
      y: y - height / 2,
      w: labelWidth,
      h: height,
    });
    const penalty = (p: Point) => {
      const rect = bounds(p);
      if (
        rect.x < margin ||
        rect.y < top ||
        rect.x + rect.w > width - margin ||
        rect.y + rect.h > bottom
      )
        return Infinity;
      return (
        [...tiles.values()].reduce(
          (v, box) =>
            v +
            (reader && !measuredLinks
              ? 10000 * Math.max(0, px(look.netLabelClearance) - distanceBetween(rect, box))
              : overlaps(box, rect)
                ? 10000
                : 0),
          0,
        ) +
        taken.reduce(
          (v, prior) => v + 1000 * Math.max(0, px(L.labelGap) - distanceBetween(rect, prior)),
          0,
        ) +
        routes.reduce(
          (v, other) =>
            v +
            other.samples.reduce(
              (sum, point) =>
                sum +
                Math.max(
                  0,
                  px(L.labelGap + 2) + px(thickness(other.link)) / 2 - distance(point, rect),
                ),
              0,
            ),
          0,
        )
      );
    };
    let best = Infinity;
    for (const point of candidates) {
      const cost = penalty(point);
      if (cost < best) {
        r.label = point;
        best = cost;
      }
      if (!cost) break;
    }
    taken.push(bounds(r.label));
  }
  const changed = new Set<string>();
  const placementUnit = reader ? FREE_PLACEMENT.paper / width : unit();
  if (geometryAsked(diagram)) {
    const positioned = placedRects(
      [...tiles].map(([id, tile]) => ({ ...tile, id })),
      new Map(diagram.boxes.map((box) => [box.id, box])),
      diagram.placement,
      links,
      placementUnit,
      FREE_PLACEMENT,
    );
    for (const [id, at] of positioned) {
      const tile = tiles.get(id)!;
      if (at.x !== tile.x || at.y !== tile.y || at.w !== tile.w || at.h !== tile.h) {
        Object.assign(tile, at);
        changed.add(id);
      }
    }
    width = Math.max(width, ...[...tiles.values()].map((t) => t.x + t.w + margin));
    bottom = Math.max(bottom, ...[...tiles.values()].map((t) => t.y + t.h));
  }
  for (const route of routes) {
    const link = route.link;
    if (link.out || link.in || link.via || changed.has(link.from) || changed.has(link.to)) {
      const others = [...tiles]
        .filter(([id]) => id !== link.from && id !== link.to)
        .map(([, tile]) => tile);
      route.points = placedWire(
        tiles.get(link.from)!,
        tiles.get(link.to)!,
        link,
        placementUnit,
        link.via ? tiles.get(link.via.box) : undefined,
        others,
      );
      route.curve = route.points.map(([x, y], i) => (i ? "L" : "M") + x + "," + y).join(" ");
    } else if (link.labelSide === undefined && link.along === undefined) continue;
    if (
      link.label &&
      (link.labelSide || link.along !== undefined || changed.has(link.from) || changed.has(link.to))
    ) {
      route.label = labelAt(
        route.points,
        { x: 0, y: 0, w: measured(link.label, "note"), h: writing("note").size },
        placementUnit,
        link.labelSide,
        link.along,
      );
    }
  }
  const ordered = [...routes].sort(
    (a, b) =>
      Number(b.link.from === root.id) - Number(a.link.from === root.id) ||
      linkValue(b.link) - linkValue(a.link),
  );
  const touches = new Map<string, number[]>();
  const parts = ordered.map(({ link, points, curve, label }, beat): PicturePart => {
    for (const id of [link.from, link.to]) touches.set(id, [...(touches.get(id) ?? []), beat + 1]);
    return {
      id: `link-${beat}`,
      beat,
      wire: {
        ...(reader ? { detail: link.from + ">" + link.to, ink: true } : {}),
        points,
        path: curve,
        width: L.weightMin + (linkValue(link) / strongest) * L.weightRange,
        ...(link.label
          ? {
              label: {
                text: link.label,
                x: label[0],
                cy: label[1],
                style: "note",
                align: "middle",
              },
            }
          : {}),
      },
    };
  });
  for (const [id, tile] of tiles) {
    const node = tile.node,
      peek = touches.get(id);
    const list = peek;
    parts.push({
      id,
      beat: id === root.id ? 0 : (list?.[0] ?? 0),
      activities: id === root.id ? [0, ...(list ?? [])] : list,
      box: tile,
      role: roleOf(node),
      tone: roleOf(node) ? "role" : "paper",
      weight: prominent(node) ? PICTURE.primary : PICTURE.stroke,
      ...(reader && node !== root
        ? {
            glyph: iconAt(
              node,
              tile.x + px(READER_LOOK.parts.box.padding + READER_LOOK.parts.box.icon / 2),
              tile.y + tile.h / 2,
            ),
            words: [
              {
                text: node.name,
                x: node.icon
                  ? tile.x +
                    px(
                      READER_LOOK.parts.box.padding +
                        READER_LOOK.parts.box.icon +
                        READER_LOOK.parts.box.gap,
                    )
                  : tile.x + tile.w / 2,
                cy: tile.y + tile.h / 2,
                style: "name",
                ...(node.icon ? {} : { align: "middle" as const }),
              },
            ],
          }
        : reader
          ? centeredBox(node, tile, READER_LOOK.parts.box.icon)
          : centeredBox(node, tile)),
    });
  }
  if (reader && links.length && measuredLinks) {
    const sorted = [...links].sort((a, b) => linkValue(a) - linkValue(b)),
      samples = [sorted[0]!, sorted.at(-1)!];
    const y = bottom + px(look.legendGap),
      label = "線が太いほど多い";
    let x = Math.max(margin, width - margin - px(360));
    parts.push({ id: "weight-legend", beat: 0, words: [{ text: label, x, cy: y, style: "note" }] });
    x += measured(label, "note") + px(look.legendGap);
    samples.forEach((link, i) => {
      const size = px(look.axis),
        text = link.label ?? String(linkValue(link));
      parts.push({
        id: "weight-" + i,
        beat: 0,
        wire: {
          points: [
            [x, y],
            [x + size, y],
          ],
          ink: true,
          width: thickness(link),
        },
        words: [{ text, x: x + size + px(look.legendGap), cy: y, style: "note" }],
      });
      x += size + measured(text, "note") + 2 * px(look.legendGap);
    });
    bottom = y + px(look.legendGap);
  }
  const artworkBottom =
    reader && !measuredLinks
      ? Math.max(
          ...[...tiles.values()].map((tile) => tile.y + tile.h),
          ...taken.map((label) => label.y + label.h),
        )
      : bottom;
  const events = diagram.steps.flatMap((step, s) =>
    step.events.flatMap((event, e) => (event.type === "edge" ? [{ event, s, e }] : [])),
  );
  const segments = ordered.flatMap((route) => {
    const match = events.find(({ event }) => event === route.link);
    return match ? [{ route, step: match.s, event: match.e }] : [];
  });
  return {
    ...picture(diagram, width, artworkBottom + margin, parts, links.length + 1),
    placementInspection: {
      boxes: [...tiles].map(([id, tile]) => ({ ...tile, id })),
      edges: segments.map(({ route, step, event }) => ({
        from: route.link.from,
        to: route.link.to,
        step,
        event,
        points: route.points,
      })),
      labels: segments.flatMap(({ route, step, event }) => {
        const text = route.link.label;
        if (!text) return [];
        const w = measured(text, "note"),
          h = writing("note").size;
        return [{ text, step, event, w, h, x: route.label[0] - w / 2, y: route.label[1] - h / 2 }];
      }),
    },
  };
}
import { readerParts } from "../../look/design";
import { READER_LOOK } from "../../look/typography";
