import { wrap } from "../wrap";
import { captionObstructions, captionRoom } from "../caption-room";
import { placeGrid } from "./place";
import { GRID_PLACEMENT as P } from "../../look/grid-placement";
import { textWidth } from "../measure";
import {
  placeReceipts,
  receiptEntries,
  receiptSizes,
  unnumberedReceipt,
} from "../../blocks/strip/receipts";
import {
  captionCorridor,
  captionWallClearance,
  minCaptionWidth,
  numberBounds,
  numberedCaptionWidth,
  numberLook,
  placeEdgeNumbers,
  unnumberedCaptions,
} from "../../blocks/step/image-number";
import {
  badgeBlocked,
  besideSameSpot,
  boxColors,
  boxWidth,
  cornerBadge,
  crossesRect,
  edgesOf,
  gapBetween,
  labelStyle,
  labelText,
  labelWidth,
  LOOP_ROOM,
  loopBadge,
  placeSlot,
  regionColors,
  seatCarriers,
  shiftContent,
  shapedSize,
  slotBoxWidth,
  slotRooms,
  unionRect,
  type Layout,
  type Point,
  type Rect,
  type SceneBox,
  type SceneEdge,
  type SceneLabel,
  type SceneRegion,
} from "../scene";
import { boxLook, currentDesign, readerParts, withReaderParts } from "../../look/design";
import { APART, LOOK, TYPE } from "../../look/values";
import type { DiagramModel, Region } from "../../schema";
import { READER_LOOK } from "../../look/typography";
import { collinearOverlap, crossing, routeArchitecture, type Connection } from "./ports";

type Cell = { col: number; row: number };
type Cells = Map<string, Cell>;
type Block = { region?: Region; ids: string[] };

function hasStackText(diagram: DiagramModel, box: DiagramModel["boxes"][number]): boolean {
  return Boolean(
    box.icon &&
    (box.sub ||
      diagram.steps.some((step) =>
        step.events.some(
          (event) => (event.type === "swap" || event.type === "action") && event.box === box.id,
        ),
      )),
  );
}

/** Preserve declaration order, including runs outside the named regions. */
function blocks(diagram: DiagramModel): Block[] {
  const out: Block[] = [];
  const regions = new Map<string, Block>(
    diagram.regions?.map((region) => [region.id, { region, ids: [] }]),
  );
  for (const box of diagram.boxes) {
    const group = box.region && regions.get(box.region);
    if (group) {
      if (!group.ids.length) out.push(group);
      group.ids.push(box.id);
    } else {
      const last = out.at(-1);
      if (last && !last.region) last.ids.push(box.id);
      else out.push({ ids: [box.id] });
    }
  }
  out.push(...[...regions.values()].filter((group) => !group.ids.length));
  return out;
}

function graphRanks(ids: string[], links: Connection[]): Map<string, number> {
  const ranks = new Map(ids.map((id) => [id, 0]));
  const pairs = new Set(links.map(({ edge }) => JSON.stringify([edge.from, edge.to])));
  const order = new Map(ids.map((id, i) => [id, i]));
  const outgoing = new Map<string, string[]>();
  const incoming = new Map(ids.map((id) => [id, 0]));
  for (const {
    edge: { from, to },
  } of links) {
    if (!ranks.has(from) || !ranks.has(to) || from === to) continue;
    if (pairs.has(JSON.stringify([to, from])) && order.get(from)! > order.get(to)!) continue;
    const next = outgoing.get(from) ?? [];
    if (next.includes(to)) continue;
    next.push(to);
    outgoing.set(from, next);
    incoming.set(to, incoming.get(to)! + 1);
  }
  const remaining = new Set(ids);
  while (remaining.size) {
    const id =
      [...remaining].find((key) => incoming.get(key) === 0) ?? remaining.values().next().value!;
    remaining.delete(id);
    for (const target of outgoing.get(id) ?? []) {
      if (!remaining.has(target)) continue;
      ranks.set(target, Math.max(ranks.get(target)!, ranks.get(id)! + 1));
      incoming.set(target, incoming.get(target)! - 1);
    }
  }
  return ranks;
}

/** An entry path and an opposite-side service can share a row without burying their return lines. */
function bridgeCells(
  groups: Block[],
  links: Connection[],
  layers: boolean,
  limit: number,
): Cells | undefined {
  const active = groups.filter((g) => g.ids.length);
  if (active.length !== 2 || !active.every((g) => g.region)) return;
  const [outer, inner] = active.map((g) => new Set(g.ids)) as [Set<string>, Set<string>];
  const pairs = links.filter(
    ({ edge: e }) =>
      inner.has(e.from) &&
      outer.has(e.to) &&
      links.some(({ edge: r }) => r.from === e.to && r.to === e.from),
  );
  if (pairs.length !== 1) return;
  const { from: gateway, to: service } = pairs[0]!.edge;
  const entries = links.filter(
    ({ edge: e }) => outer.has(e.from) && inner.has(e.to) && e.from !== service,
  );
  if (entries.length !== 1) return;
  const { from: exit, to: entry } = entries[0]!.edge;
  const outside = [exit];
  while (true) {
    const prev = links.find(
      ({ edge: e }) =>
        e.to === outside[0] && outer.has(e.from) && !outside.includes(e.from) && e.from !== service,
    );
    if (!prev) break;
    outside.unshift(prev.edge.from);
  }
  const path = [entry];
  while (path.at(-1) !== gateway) {
    const next = links.find(
      ({ edge: e }) => e.from === path.at(-1) && inner.has(e.to) && !path.includes(e.to),
    );
    if (!next) return;
    path.push(next.edge.to);
  }
  const rest = new Set([...inner].filter((id) => !path.includes(id)));
  const downstream = links
    .filter(({ edge: e }) => e.from === gateway && rest.has(e.to))
    .map(({ edge }) => edge.to);
  const chain = links.find(
    ({ edge: e }) => downstream.includes(e.from) && downstream.includes(e.to),
  );
  if (!chain) return;
  const terminal = downstream.filter((id) => id !== chain.edge.from && id !== chain.edge.to);
  if (
    outside.length + 1 !== outer.size ||
    rest.size !== new Set(downstream).size ||
    terminal.length !== 1
  )
    return;

  const cells: Cells = new Map();
  const put = (id: string, col: number, row: number) => cells.set(id, { col, row });
  const center = layers ? 1 : outside.length - 1;
  const first = layers ? outside.length - 1 : 1;
  outside.forEach((id, i) => (layers ? put(id, i, 0) : put(id, 0, i)));
  put(service, layers ? first + path.length - 1 : 0, layers ? 0 : center + 1);
  path.forEach((id, i) => put(id, first + i, center));
  const end = first + path.length;
  put(chain.edge.from, end, layers ? center + 1 : center - 1);
  put(chain.edge.to, end, center);
  put(terminal[0]!, layers ? end - 1 : end, center + 1);
  return end < limit ? cells : undefined;
}

function fanCells(diagram: DiagramModel, links: Connection[], limit: number): Cells | undefined {
  const ids = diagram.boxes.map((box) => box.id);
  const ranks = graphRanks(ids, links);
  const columns = new Map<number, string[]>();
  for (const id of ids) {
    const k = ranks.get(id)!;
    const list = columns.get(k) ?? [];
    list.push(id);
    columns.set(k, list);
  }
  if (columns.size > limit || columns.size < 2) return;
  if (links.some(({ edge: e }) => ranks.get(e.to)! !== ranks.get(e.from)! + 1)) return;
  const regions = new Map<string, number>();
  for (const box of diagram.boxes) {
    if (!box.region) continue;
    const col = ranks.get(box.id)!;
    const prior = regions.get(box.region);
    if (prior !== undefined && prior !== col) return;
    regions.set(box.region, col);
  }
  if ([...columns.values()].every((ids) => ids.length === 1)) return;
  const count = Math.max(...[...columns.values()].map((ids) => ids.length));
  const out: Cells = new Map();
  for (const [col, members] of columns)
    members.forEach((id, i) => {
      const row =
        members.length === 1
          ? Math.floor(count / 2)
          : Math.round((i * (count - 1)) / (members.length - 1));
      out.set(id, { col, row });
    });
  return out;
}

function rankedCells(groups: Block[], links: Connection[], layers: boolean, limit: number): Cells {
  const slots: Cells = new Map();
  const columnsFor = (group: Block, space: number) => {
    const ranks = graphRanks(group.ids, links);
    return Math.max(1, Math.min(space, Math.max(1, ...ranks.values()) + 1, group.ids.length));
  };
  let row = 0,
    col = 0,
    height = 0;
  for (const group of groups) {
    if (!group.ids.length) continue;
    const room = columnsFor(group, group.region ? Math.max(1, limit - 1) : limit);
    if (layers || col + room > limit) {
      row += height;
      col = 0;
      height = 0;
    }
    const known = new Set(group.ids);
    const occupied = new Set<string>();
    const ranks = graphRanks(group.ids, links);
    const ordered = [...group.ids].sort((a, b) => ranks.get(a)! - ranks.get(b)!);
    let end = 0;
    for (const id of ordered) {
      const incoming = links.flatMap(({ edge }) =>
        edge.to === id && slots.has(edge.from) ? [slots.get(edge.from)!] : [],
      );
      const peer = incoming[0];
      const internal =
        peer &&
        links.some(
          ({ edge }) => edge.to === id && known.has(edge.from) && slots.get(edge.from) === peer,
        );
      const c = layers && peer && !internal ? peer.col : col + (ranks.get(id)! % room);
      let r = internal && peer.col !== c ? peer.row : row + Math.floor(ranks.get(id)! / room);
      while (occupied.has(`${c}:${r}`)) r++;
      occupied.add(`${c}:${r}`);
      slots.set(id, { col: c, row: r });
      end = Math.max(end, r - row + 1);
    }
    col += room;
    height = Math.max(height, end);
  }
  return slots;
}

/** Fold by group. Keep the internal forward chain on the first row and place terminal branches below it. */
function tierCells(groups: Block[], links: Connection[], limit: number): Cells {
  const out: Cells = new Map();
  let row = 0;
  let lead: string | undefined;
  for (const [index, group] of groups.entries()) {
    const following = groups[index + 1];
    if (
      !group.region &&
      group.ids.length === 1 &&
      following?.region &&
      following.ids.length < limit * 2
    ) {
      const id = group.ids[0]!;
      if (links.some(({ edge }) => edge.from === id && following.ids.includes(edge.to))) {
        lead = id;
        continue;
      }
    }
    const ranks = graphRanks(group.ids, links);
    const next = new Map<string, { chain: string[]; score: number }>();
    const ordered = [...group.ids].sort((a, b) => ranks.get(b)! - ranks.get(a)!);
    for (const id of ordered) {
      const choices = links.filter(({ edge }) => edge.from === id && next.has(edge.to));
      const continues = links.some(({ edge }) => edge.from === id && !ranks.has(edge.to));
      const tails = choices
        .map(({ edge }) => {
          const candidate = next.get(edge.to)!;
          return { ...candidate, score: candidate.score + (edge.label === undefined ? 0.1 : 0) };
        })
        .sort((a, b) => b.score - a.score);
      next.set(id, {
        chain: [id, ...(tails[0]?.chain ?? [])],
        score: 1 + (continues ? 2 : 0) + (tails[0]?.score ?? 0),
      });
    }
    const spine = [...next.values()].sort((a, b) => b.score - a.score)[0]?.chain ?? [];
    const occupied = new Set<string>();
    let rows = 0;
    const put = (id: string, col: number, level: number) => {
      while (occupied.has(`${col}:${level}`)) level++;
      occupied.add(`${col}:${level}`);
      out.set(id, { col, row: row + level });
      rows = Math.max(rows, level + 1);
    };
    const outsideIn = links.find(({ edge }) => edge.to === spine[0] && out.has(edge.from));
    const start = lead
      ? 1
      : outsideIn && spine.length === 1
        ? out.get(outsideIn.edge.from)!.col
        : 0;
    const occupiedBefore = [...out.values()];
    if (!group.region && spine.length === 1 && outsideIn) {
      const predecessor = out.get(outsideIn.edge.from)!;
      const neighbors = [predecessor.col + 1, predecessor.col - 1];
      const at = neighbors.find(
        (col) =>
          col >= 0 &&
          col < limit &&
          !occupiedBefore.some((point) => point.col === col && point.row === predecessor.row),
      );
      if (
        at !== undefined &&
        !groups.slice(0, index).some(
          (g) =>
            g.region &&
            g.ids.some((id) => {
              const q = out.get(id);
              return (
                q &&
                q.row === predecessor.row &&
                (at > predecessor.col ? q.col > predecessor.col : q.col < predecessor.col)
              );
            }),
        )
      ) {
        out.set(spine[0]!, { col: at, row: predecessor.row });
        continue;
      }
    }
    if (lead) put(lead, 0, 0);
    lead = undefined;
    spine.forEach((id, i) => put(id, (i + start) % limit, Math.floor((i + start) / limit)));
    for (const id of ordered.reverse())
      if (!out.has(id)) {
        const parent = links.find(
          ({ edge }) => edge.to === id && out.has(edge.from) && ranks.has(edge.from),
        );
        const at = parent ? out.get(parent.edge.from) : undefined;
        put(id, at?.col ?? 0, at ? at.row - row + 1 : 0);
      }
    row += rows;
  }
  return out;
}

/** Try aligning known neighbours across region boundaries as well as within each region. */
function preferredRoutes(
  placement: NonNullable<ReturnType<typeof placeGrid>>,
  links: Connection[],
  boxes: Map<string, SceneBox>,
  xs: number[],
  ys: number[],
  unit: number,
): Map<Connection, Point[]> {
  const pick = (values: number[], k: number) => {
    const a = Math.floor(k);
    return values[a]! + (k - a) * ((values[a + 1] ?? values[a]!) - values[a]!);
  };
  const paths = links.flatMap((link) => {
    const { from, to } = link.edge;
    const line = placement.lines.find(
      ({ pair: [a, b] }) => (from === a && to === b) || (from === b && to === a),
    );
    if (!line) return [];
    const path = line.pair[0] === from ? line.path : [...line.path].reverse();
    return [{ link, path, offset: [0, 0] }];
  });
  const slots = new Map<string, { entry: (typeof paths)[number]; end: 0 | 1; far: number }[]>();
  const side = (a: Point, b: Point): [0 | 1, number] =>
    a[0] === b[0] ? [1, Math.sign(b[1] - a[1])] : [0, Math.sign(b[0] - a[0])];
  for (const entry of paths) {
    const { path } = entry;
    for (const end of [0, 1] as const) {
      const vertex = end === 0 ? path[0]! : path.at(-1)!;
      const next = end === 0 ? path[1]! : path.at(-2)!;
      const [axis, sign] = side(vertex, next);
      const id = end === 0 ? entry.link.edge.from : entry.link.edge.to;
      const key = JSON.stringify([id, axis, sign]);
      const batch = slots.get(key) ?? [];
      batch.push({ entry, end, far: (end === 0 ? path.at(-1)! : path[0]!)[1 - axis]! });
      slots.set(key, batch);
    }
  }
  for (const batch of slots.values()) {
    batch.sort((a, b) => a.far - b.far || a.entry.link.step - b.entry.link.step);
    for (const [i, { entry, end }] of batch.entries()) {
      const { path } = entry;
      const [axis] = side(end === 0 ? path[0]! : path.at(-1)!, end === 0 ? path[1]! : path.at(-2)!);
      const room = axis === 0 ? P.port.horizontal : P.port.vertical;
      entry.offset[end] = ((i - (batch.length - 1) / 2) * (2 * room)) / unit;
    }
  }
  return new Map(
    paths.map(({ link, path, offset }) => {
      const points = path.map(([x, y]): Point => [pick(xs, x), pick(ys, y)]);
      const last = points.length - 1;
      const reverse = paths.some(
        (other) => other.link.edge.from === link.edge.to && other.link.edge.to === link.edge.from,
      );
      for (const end of [0, 1] as const) {
        const i = end === 0 ? 0 : last;
        const j = end === 0 ? 1 : last - 1;
        const [axis, sign] = side(path[i]!, path[j]!);
        const other = axis === 0 ? 1 : 0;
        const box = boxes.get(end === 0 ? link.edge.from : link.edge.to)!;
        const along = axis === 0 ? box.w : box.h;
        const width = axis === 0 ? box.h : box.w;
        const delta = Math.max(-width / 3, Math.min(width / 3, offset[end]!));
        points[i]![axis] += (along * sign) / 2;
        if (last > 1) {
          points[i]![other] += delta;
          points[j]![other] += delta;
        } else if (end === 0 && reverse) {
          points[i]![other] += delta;
          points[j]![other] += delta;
        }
      }
      return [link, points];
    }),
  );
}

const expand = (r: Rect, dx: number, dy: number): Rect => ({
  x: r.x - dx,
  y: r.y - dy,
  w: r.w + dx * 2,
  h: r.h + dy * 2,
});

function routeCost(layout: Layout): number {
  const legs = layout.edges.map((edge) =>
    edge.points.slice(1).map((point, i): [Point, Point] => [edge.points[i]!, point]),
  );
  return legs.reduce(
    (sum, line, i) =>
      sum +
      legs
        .slice(i + 1)
        .reduce(
          (count, other) =>
            count +
            line.reduce(
              (n, a) =>
                n +
                other.filter(
                  (b) => crossing(a, b) || (!layout.edges[i]!.sections && collinearOverlap(a, b)),
                ).length,
              0,
            ),
          0,
        ),
    0,
  );
}

function wallSegments(
  region: SceneRegion,
  links: Layout["edges"],
  labels: Layout["labels"],
  opening: number,
): Point[][] {
  const { x, y, w, h } = region;
  const corners: Point[] = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
    [x, y],
  ];
  const wall = corners.slice(1).map((end, i): [Point, Point] => [corners[i]!, end]);
  return wall.flatMap(([a, b]) => {
    const axis = a[0] === b[0] ? 1 : 0;
    const start = Math.min(a[axis], b[axis]),
      end = Math.max(a[axis], b[axis]);
    const holes = links
      .flatMap((link) =>
        link.points.slice(1).flatMap((p, i) => {
          const meet = crossing([a, b], [link.points[i]!, p]);
          return meet ? [meet[axis]] : [];
        }),
      )
      .sort((u, v) => u - v);
    const gaps: [number, number][] = holes.map((hole) => [hole - opening / 2, hole + opening / 2]);
    const across = 1 - axis;
    const border = a[across]!;
    for (const label of labels) {
      const fixed = axis === 0 ? label.y : label.x;
      const width = axis === 0 ? label.h : label.w;
      if (border < fixed || border > fixed + width) continue;
      const lo = axis === 0 ? label.x : label.y;
      const hi = lo + (axis === 0 ? label.w : label.h);
      const openingNear = gaps.find((g) => lo <= g[1] + opening / 2 && hi >= g[0] - opening / 2);
      if (openingNear) {
        openingNear[0] = Math.min(openingNear[0], lo - opening / 6);
        openingNear[1] = Math.max(openingNear[1], hi + opening / 6);
      }
    }
    gaps.sort((u, v) => u[0] - v[0]);
    const spans: [number, number][] = [];
    let at = start;
    for (const [lo, hi] of gaps) {
      if (lo - at >= opening * 0.6) spans.push([at, lo]);
      at = Math.max(at, hi);
    }
    if (end - at >= (holes.length ? opening * 0.6 : 1)) spans.push([at, end]);
    return spans.map(([i, j]): Point[] =>
      axis === 0
        ? [
            [i, a[1]],
            [j, a[1]],
          ]
        : [
            [a[0], i],
            [a[0], j],
          ],
    );
  });
}

function alignRowPorts(
  edges: SceneEdge[],
  labels: SceneLabel[],
  boxes: SceneBox[],
  regions: SceneRegion[],
  clearance: number,
) {
  const nodes = new Map(boxes.map((box) => [box.id, box]));
  for (const [index, edge] of edges.entries()) {
    const [a, b] = edge.points;
    const from = nodes.get(edge.from),
      to = nodes.get(edge.to);
    if (
      !from ||
      !to ||
      !a ||
      !b ||
      edge.points.length !== 2 ||
      edge.sections ||
      Math.abs(a[1] - b[1]) > 0.001 ||
      Math.abs(from.cy - to.cy) > 0.001 ||
      Math.abs(from.cy - a[1]) < 0.001
    )
      continue;
    const row = from.cy;
    const continuation = edges.some(
      (other) =>
        other !== edge &&
        (other.from === edge.to || other.to === edge.from) &&
        other.points.length === 2 &&
        other.points.every((point) => Math.abs(point[1] - row) < 0.001),
    );
    if (!continuation) continue;
    const port: [Point, Point] = [
      [a[0], row],
      [b[0], row],
    ];
    const others = edges.filter((other) => other !== edge);
    const obstacle = [
      ...boxes.filter((box) => box !== from && box !== to),
      ...regions.map((r) => r.header),
    ];
    const labelIndex = labels.findIndex(
      (item) => item.step === edge.step && item.event === edge.event,
    );
    const original = labels[labelIndex];
    const changed = original && { ...original, y: original.y + row - a[1] };
    if (
      obstacle.some((rect) => crossesRect(port, rect, -clearance / 2)) ||
      others.some((other) =>
        other.points.slice(1).some((point, i) => {
          const span: [Point, Point] = [other.points[i]!, point];
          return crossing(port, span) || collinearOverlap(port, span);
        }),
      ) ||
      labels.some((label) => label !== original && crossesRect(port, label, -clearance / 2)) ||
      (changed &&
        ([...boxes, ...regions.map((r) => r.header), ...labels.filter((l) => l !== original)].some(
          (rect) => gapBetween(rect, changed) < clearance / 2,
        ) ||
          others.some((other) => crossesRect(other.points, changed, -clearance / 2))))
    )
      continue;
    edges[index] = { ...edge, points: port };
    if (changed) labels[labelIndex] = changed;
  }
}

function spaceNumberedReturns(edges: SceneEdge[], labels: SceneLabel[], boxes: SceneBox[]) {
  const { verticalCaptionGap, captionGap } = currentDesign().composition!.architecture.grid;
  const { wireSpace, radius, stroke } = numberLook();
  const unit = currentDesign().type?.unit ?? 1;
  for (const [i, edge] of edges.entries()) {
    const [a, b] = edge.points;
    if (edge.points.length !== 2 || edge.sections) continue;
    const axis = a![0] === b![0] ? 0 : 1;
    const j = edges.findIndex(
      (other, index) =>
        index !== i &&
        other.from === edge.to &&
        other.to === edge.from &&
        other.points.length === 2 &&
        !other.sections &&
        other.points[0]![axis] === other.points[1]![axis],
    );
    if (j < 0 || a![axis] >= edges[j]!.points[0]![axis]) continue;
    const reply = edges[j]!;
    const inward = axis === 0 ? edge : reply;
    const caption = labels.find((l) => l.step === inward.step && l.event === inward.event);
    if (!caption) continue;
    const span =
      axis === 0
        ? numberedCaptionWidth(caption) + verticalCaptionGap
        : caption.h / 2 + captionGap + radius + stroke / 2;
    const separation = span + wireSpace / unit + 1;
    if (reply.points[0]![axis] - a![axis] >= separation) continue;
    const ends = boxes.filter((b) => b.id === edge.from || b.id === edge.to);
    const left = Math.max(...ends.map((b) => (axis === 0 ? b.x : b.y) + radius));
    const right = Math.min(...ends.map((b) => (axis === 0 ? b.x + b.w : b.y + b.h) - radius));
    if (right - left < separation) continue;
    const origin = (left + right - separation) / 2;
    const shifted = [edge, reply].map((route, k) => {
      const coordinate = origin + k * separation;
      return {
        ...route,
        points: route.points.map(([x, y]): Point =>
          axis === 0 ? [coordinate, y] : [x, coordinate],
        ),
      };
    });
    if (
      shifted.some(
        (route) =>
          boxes.some(
            (b) => b.id !== route.from && b.id !== route.to && crossesRect(route.points, b),
          ) ||
          edges.some(
            (other) =>
              other !== edge &&
              other !== reply &&
              other.points
                .slice(1)
                .some((point, k) =>
                  crossing([route.points[0]!, route.points[1]!], [other.points[k]!, point]),
                ),
          ),
      )
    )
      continue;
    edges[i] = shifted[0]!;
    edges[j] = shifted[1]!;
  }
}

function spaceVerticalCaptions(
  edges: SceneEdge[],
  labels: SceneLabel[],
  boxes: SceneBox[],
  regions: SceneRegion[],
  width: number,
) {
  const { verticalCaptionGap, arrowApproach } = currentDesign().composition!.architecture.grid;
  const { radius, wireSpace } = numberLook();
  const unit = currentDesign().type?.unit ?? 1;
  const approach = (currentDesign().surface!.arrow * arrowApproach) / unit;
  const clearance = wireSpace / unit + 2;
  const cells = new Map(boxes.map((box) => [box.id, box]));
  const safe = (edge: SceneEdge, points: Point[]) =>
    boxes.every((box) => box.id === edge.from || box.id === edge.to || !crossesRect(points, box)) &&
    edges.every(
      (other) =>
        other === edge ||
        points.slice(1).every((p, i) =>
          other.points.slice(1).every((q, j) => {
            const a: [Point, Point] = [points[i]!, p];
            const b: [Point, Point] = [other.points[j]!, q];
            return !crossing(a, b) && !collinearOverlap(a, b);
          }),
        ),
    );
  for (const [i, edge] of edges.entries()) {
    const [a, b] = edge.points;
    if (edge.points.length !== 2 || a![0] !== b![0] || edge.sections) continue;
    const label = labels.find((l) => l.step === edge.step && l.event === edge.event);
    if (!label) continue;
    const ends = [cells.get(edge.from)!, cells.get(edge.to)!];
    if (ends.some((end) => !end)) continue;
    const reserve = numberedCaptionWidth(label) + verticalCaptionGap + clearance;
    let x = a![0];
    const y = (a![1] + b![1]) / 2;
    const region = regions
      .filter((r) =>
        ends.every(
          (end) => end.cx > r.x && end.cx < r.x + r.w && end.cy > r.y && end.cy < r.y + r.h,
        ),
      )
      .sort((u, v) => u.w - v.w)[0];
    const wallReserve =
      numberedCaptionWidth(label) + verticalCaptionGap + captionWallClearance(width) + 0.1;
    if (region && x + wallReserve > region.x + region.w) {
      const shifted = region.x + region.w - wallReserve;
      const within = ends.every(
        (end) => shifted >= end.x + radius && shifted <= end.x + end.w - radius,
      );
      const points: [Point, Point] = [
        [shifted, a![1]],
        [shifted, b![1]],
      ];
      if (within && safe(edge, points)) {
        x = shifted;
        edges[i] = { ...edge, points };
      }
    }
    for (const [index, other] of edges.entries()) {
      if (index === i || other.sections) continue;
      const points = other.points;
      for (let j = 1; j < points.length - 2; j++) {
        const [p, q, r, s] = points.slice(j - 1, j + 3) as [Point, Point, Point, Point];
        if (
          p[1] !== q[1] ||
          q[0] !== r[0] ||
          r[1] !== s[1] ||
          q[0] <= x ||
          q[0] >= x + reserve ||
          y + label.h / 2 < Math.min(q[1], r[1]) ||
          y - label.h / 2 > Math.max(q[1], r[1])
        )
          continue;
        const shifted = x + reserve;
        if (shifted < Math.min(p[0], s[0]) + approach || shifted > Math.max(p[0], s[0]) - approach)
          continue;
        const moved = points.map((point, k): Point =>
          k === j || k === j + 1 ? [shifted, point[1]] : point,
        );
        if (safe(other, moved)) edges[index] = { ...other, points: moved };
      }
    }
  }
}

function captionHeadroom(
  regions: SceneRegion[],
  edges: SceneEdge[],
  labels: SceneLabel[],
  width: number,
) {
  const { radius, stroke } = numberLook();
  const { captionGap, stackedGap } = currentDesign().composition!.architecture.grid;
  const unit = currentDesign().type?.unit ?? 1;
  const clearance = captionWallClearance(width);
  return regions.map((region) => {
    if (region.walls) return region;
    const floor = Math.max(
      0,
      ...regions
        .filter(
          (other) =>
            other !== region &&
            other.y + other.h < region.y &&
            other.x < region.x + region.w &&
            other.x + other.w > region.x,
        )
        .map((other) => other.y + other.h + stackedGap / unit),
    );
    let y = region.y;
    for (const label of labels) {
      const cx = label.x + label.w / 2;
      const line = label.y + label.h + captionGap;
      if (
        cx <= region.x ||
        cx >= region.x + region.w ||
        line <= region.y ||
        line >= region.y + region.h
      )
        continue;
      const edge = edges.find((e) => e.step === label.step && e.event === label.event);
      if (
        !edge?.points
          .slice(1)
          .some(
            (p, i) => Math.abs(p[1] - line) < 0.01 && Math.abs(edge.points[i]![1] - line) < 0.01,
          )
      )
        continue;
      y = Math.min(
        y,
        line - captionGap - label.h / 2 - Math.max(label.h / 2, radius + stroke / 2) - clearance,
      );
    }
    y = Math.max(y, floor);
    return y < region.y
      ? {
          ...region,
          y,
          h: region.h + region.y - y,
          header: { ...region.header, y: region.header.y + y - region.y },
        }
      : region;
  });
}

export function fitArchitectureReceipts(
  diagram: DiagramModel,
  laid: Layout,
  image: boolean,
  allowOutside = !image,
  allowWrapped = true,
): Layout | undefined {
  const look = currentDesign().composition?.architecture.grid;
  if (!look) return;
  if (laid.readerTypography && !readerParts())
    return withReaderParts(() =>
      fitArchitectureReceipts(diagram, laid, image, allowOutside, allowWrapped),
    );
  const entries = receiptEntries(diagram);
  const retained = image
    ? []
    : (laid.receipts ?? []).filter((r) =>
        entries.some((entry) => entry.step === r.step && entry.owner === r.owner),
      );
  const pending = entries.filter((entry) => !retained.some((r) => r.step === entry.step));
  if (!image && !pending.length) return laid;
  const edges = [...laid.edges];
  let labels = [...laid.labels];
  let regions = laid.regions;
  if (image) {
    if (!laid.readerTypography) {
      alignRowPorts(edges, labels, laid.boxes, laid.regions, look.clearance);
      spaceNumberedReturns(edges, labels, laid.boxes);
    }
    if (!laid.readerTypography) regions = captionHeadroom(regions, edges, labels, laid.width);
    if (!laid.readerTypography)
      spaceVerticalCaptions(edges, labels, laid.boxes, regions, laid.width);
  }
  const numbered = image
    ? placeEdgeNumbers(diagram, { ...laid, edges, labels, regions }, laid.readerTypography === true)
    : undefined;
  if (image && !numbered) return;
  if (numbered) labels = numbered.labels;
  const body = new Map(
    blocks(diagram).flatMap((g) =>
      g.region ? g.ids.map((id) => [id, g.region!.id] as const) : [],
    ),
  );
  const margin = look.receipts.gap;
  const limits = {
    x: margin,
    y: look.panelHeading + margin,
    w: laid.width - 2 * margin,
    h: laid.height - look.panelHeading - 2 * margin,
  };
  const place = (outside: boolean, oneLine = false) =>
    placeReceipts(
      pending,
      laid.boxes,
      edges,
      labels,
      regions,
      body,
      limits.y,
      outside,
      image,
      limits,
      numbered?.imageNumbers.map(numberBounds),
      true,
      oneLine,
    );
  const fitted =
    place(false, true) ??
    (allowOutside ? place(true, true) : undefined) ??
    (allowWrapped ? (place(false) ?? (allowOutside ? place(true) : undefined)) : undefined);
  if (!fitted) return;
  const receipts = [...retained, ...fitted].sort((a, b) => a.step - b.step);
  return {
    ...laid,
    edges,
    labels,
    regions,
    ...(numbered ? { imageNumbers: numbered.imageNumbers } : {}),
    ...(receipts.length ? { receipts } : {}),
  };
}

export function unnumberedLayout(diagram: DiagramModel, numbered: Layout): Layout {
  const { imageNumbers: _numbers, receipts, ...frame } = numbered;
  const layout = { ...frame, labels: unnumberedCaptions(numbered) };
  return (
    fitArchitectureReceipts(diagram, layout, false) ?? {
      ...layout,
      ...(receipts && { receipts: receipts.map(unnumberedReceipt) }),
    }
  );
}

/** Open unused rails without changing the box order or the wire topology. */
export function openImageRails(
  layout: Layout,
  columns: number,
  rows: number,
  localColumns: { at: number; extra: number }[] = [],
  rowCuts: { at: number; extra: number }[] = [],
): Layout {
  const axis = (
    size: number,
    spans: [number, number][],
    extra: number,
    local: { at: number; extra: number }[] = [],
    fixed: { at: number; extra: number }[] = [],
  ) => {
    const cuts = [...fixed];
    let right = -Infinity;
    for (const [a, b] of spans.sort((x, y) => x[0] - y[0])) {
      if (right > -Infinity && a > right + 0.01) {
        const requested = local.filter((r) => r.at >= right && r.at <= a);
        cuts.push({
          at: (right + a) / 2,
          extra: Math.max(extra, ...requested.map((r) => r.extra)),
        });
      }
      right = Math.max(right, b);
    }
    const at = (n: number) => n + cuts.reduce((sum, cut) => sum + (cut.at < n ? cut.extra : 0), 0);
    return { at, size: at(size) };
  };
  const horizontal = axis(
    layout.width,
    layout.boxes.map((b) => [b.x, b.x + b.w]),
    columns,
    localColumns,
  );
  const vertical = axis(
    layout.height,
    layout.boxes.map((b) => [b.y, b.y + b.h]),
    rows,
    [],
    rowCuts,
  );
  const point = ([x, y]: Point): Point => [horizontal.at(x), vertical.at(y)];
  const box = <R extends Rect>(r: R): R => {
    const [cx, cy] = point([r.x + r.w / 2, r.y + r.h / 2]);
    return { ...r, x: cx - r.w / 2, y: cy - r.h / 2 };
  };
  const regions = layout.regions.map((region) => {
    const [baseX, y] = point([region.x, region.y]);
    const [baseRight, bottom] = point([region.x + region.w, region.y + region.h]);
    const members = localColumns.length
      ? layout.boxes.filter(
          (box) =>
            box.cx > region.x &&
            box.cx < region.x + region.w &&
            box.cy > region.y &&
            box.cy < region.y + region.h,
        )
      : [];
    const shifts = members.map((box) => horizontal.at(box.cx) - box.cx);
    const x = shifts.length ? region.x + Math.min(...shifts) : baseX;
    const right = shifts.length ? region.x + region.w + Math.max(...shifts) : baseRight;
    return {
      ...region,
      x,
      y,
      w: right - x,
      h: bottom - y,
      header: { ...box(region.header), x: region.header.x + x - region.x },
      ...(region.walls ? { walls: region.walls.map((path) => path.map(point)) } : {}),
    };
  });
  return {
    ...layout,
    width: horizontal.size,
    height: vertical.size,
    regions,
    boxes: layout.boxes.map((b) => {
      const r = box(b);
      const dx = r.x - b.x,
        dy = r.y - b.y;
      return {
        ...r,
        cx: b.cx + dx,
        cy: b.cy + dy,
        ...(b.slot ? { slot: { ...b.slot, x: b.slot.x + dx, y: b.slot.y + dy } } : {}),
        ...(b.iconX === undefined ? {} : { iconX: b.iconX + dx }),
      };
    }),
    edges: layout.edges.map((edge) => ({
      ...edge,
      points: edge.points.map(point),
      ...(edge.sections ? { sections: edge.sections.map((path) => path.map(point)) } : {}),
      ...(edge.settle ? { settle: point(edge.settle) } : {}),
      ...(edge.wait ? { wait: point(edge.wait) } : {}),
    })),
    labels: layout.labels.map(box),
    ...(rowCuts.length && {
      badges: layout.badges.map((badge) => ({ ...badge, y: vertical.at(badge.y) })),
      ...(layout.receipts && {
        receipts: layout.receipts.map((receipt) => ({
          ...box(receipt),
          leader: [point(receipt.leader[0]), point(receipt.leader[1])],
        })),
      }),
    }),
  };
}

/** Give crowded parallel routes separate tracks before placing the labels. */
export function openCrowdedRowRails(layout: Layout): Layout {
  if (layout.regions.length) return layout;
  const rowTops = [...new Set(layout.boxes.map(({ y }) => y))].sort((a, b) => a - b);
  const bands = rowTops.slice(1).flatMap((bottom, index) => {
    const top = Math.max(
      ...layout.boxes.filter(({ y }) => y === rowTops[index]).map(({ y, h }) => y + h),
    );
    const rails = layout.edges.flatMap((edge) =>
      edge.points.slice(1, -2).flatMap((a, i) => {
        const b = edge.points[i + 2]!;
        return a[1] > top && a[1] < bottom && a[1] === b[1] && a[0] !== b[0]
          ? [
              {
                edge,
                index: i + 1,
                at: a[1],
                left: Math.min(a[0], b[0]),
                right: Math.max(a[0], b[0]),
              },
            ]
          : [];
      }),
    );
    const crowded = rails.some((a, i) =>
      rails
        .slice(i + 1)
        .some(
          (b) =>
            a.edge !== b.edge &&
            !(a.edge.from === b.edge.to && a.edge.to === b.edge.from) &&
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > APART.line &&
            Math.abs(a.at - b.at) < APART.line - 0.01,
        ),
    );
    if (!crowded) return [];
    rails.sort((a, b) => a.at - b.at || a.edge.step - b.edge.step || a.edge.event - b.edge.event);
    const span = LOOK.margin * 2 + (rails.length - 1) * APART.line;
    return [{ top, bottom, rails, extra: Math.max(0, span - (bottom - top)) }];
  });
  if (!bands.length) return layout;
  const cuts = bands.map(({ bottom, extra }) => ({ at: bottom - 0.01, extra }));
  const room = openImageRails(layout, 0, 0, [], cuts);
  for (const { top, bottom, rails } of bands) {
    const offset = cuts.filter(({ at }) => at < top).reduce((sum, cut) => sum + cut.extra, 0);
    for (const [i, rail] of rails.entries()) {
      const edge = room.edges.find(
        ({ from, to, step, event }) =>
          from === rail.edge.from &&
          to === rail.edge.to &&
          step === rail.edge.step &&
          event === rail.edge.event,
      );
      if (!edge || edge.sections) continue;
      const y = top + offset + LOOK.margin + i * APART.line;
      const label = room.labels.find(
        ({ step, event }) => step === edge.step && event === edge.event,
      );
      if (
        label &&
        label.x < rail.right &&
        label.x + label.w > rail.left &&
        label.y + label.h > top &&
        label.y < bottom
      )
        label.y += y - edge.points[rail.index]![1];
      edge.points[rail.index] = [edge.points[rail.index]![0], y];
      edge.points[rail.index + 1] = [edge.points[rail.index + 1]![0], y];
    }
  }
  for (const { label } of captionObstructions(room)) {
    const edge = room.edges.find(({ step, event }) => step === label.step && event === label.event);
    if (!edge) continue;
    const center = label.y + label.h / 2;
    const next = edge.points
      .slice(1)
      .flatMap(([x, y], i) => {
        const [u, v] = edge.points[i]!;
        if (x !== u || Math.abs(y - v) < label.h) return [];
        if (label.x < x && label.x + label.w > x) return [];
        const top = Math.min(y, v);
        const span = Math.abs(y - v);
        return [label.x, x * 2 - label.x - label.w].flatMap((left) =>
          [0.25, 0.5, 0.75].map((part) => ({
            ...label,
            x: left,
            y: top + span * part - label.h / 2,
          })),
        );
      })
      .sort((a, b) => Math.abs(a.y + label.h / 2 - center) - Math.abs(b.y + label.h / 2 - center))
      .find(
        (candidate) =>
          !captionObstructions({
            ...room,
            labels: [candidate, ...room.labels.filter((other) => other !== label)],
          }).some((hit) => hit.label === candidate),
      );
    if (next) Object.assign(label, next);
  }
  return room;
}

export function openHeadingRoom(layout: Layout): Layout {
  const unit = currentDesign().type?.unit ?? 1;
  const scale = Math.min(unit, READER_LOOK.width / layout.width);
  const minimum =
    (P.headings.wireGap + P.headings.lineGap / 2) / scale +
    currentDesign().surface!.wire / (2 * unit);
  const cuts = new Map<number, number>();
  for (const { header } of layout.regions) {
    const bottom = header.y + header.h;
    const line = Math.min(
      ...layout.edges.flatMap(({ points }) =>
        points.slice(1).flatMap(([x, y], i) => {
          const [u, v] = points[i]!;
          return y === v &&
            y >= bottom &&
            y - bottom < minimum &&
            Math.max(x, u) > header.x &&
            Math.min(x, u) < header.x + header.w
            ? [y]
            : [];
        }),
      ),
    );
    if (!Number.isFinite(line)) continue;
    const at = (bottom + line) / 2;
    if (layout.boxes.some((b) => b.y < at && b.y + b.h > at)) continue;
    cuts.set(at, Math.max(cuts.get(at) ?? 0, minimum - (line - bottom)));
  }
  return cuts.size
    ? openImageRails(
        layout,
        0,
        0,
        [],
        [...cuts].map(([at, extra]) => ({ at, extra })),
      )
    : layout;
}

export function captionColumns(layout: Layout, all = false) {
  const unit = currentDesign().type?.unit ?? 1;
  const minimum = captionWallClearance(layout.width);
  return layout.labels.flatMap((label) => {
    const edge = layout.edges.find((e) => e.step === label.step && e.event === label.event);
    if (!edge || edge.points.length !== 2) return [];
    if (edge.points[0]![1] !== edge.points[1]![1]) return [];
    const [a, b] = edge.points as [Point, Point];
    const corridor = captionCorridor(layout, [a, b]);
    if (!corridor && !all) return [];
    const lo = Math.min(a[0], b[0]);
    const hi = Math.max(a[0], b[0]);
    const inset = (end: number, direction: number) => {
      const region = layout.regions.find(
        (r) =>
          end - direction * 0.1 > r.x &&
          end - direction * 0.1 < r.x + r.w &&
          a[1] > r.y &&
          a[1] < r.y + r.h,
      );
      return region ? (direction === 1 ? region.x + region.w - end : end - region.x) : 0;
    };
    const [left, right] =
      corridor ??
      (all &&
      inset(lo, 1) &&
      inset(hi, -1) &&
      !layout.regions.some((r) => lo > r.x && hi < r.x + r.w && a[1] > r.y && a[1] < r.y + r.h)
        ? [lo + inset(lo, 1), hi - inset(hi, -1)]
        : all && (inset(lo, 1) || inset(hi, -1))
          ? (captionCorridor(layout, [a, b], true, true) ?? [lo, hi])
          : [lo, hi]);
    const need = all
      ? Math.max(
          captionRoom(numberedCaptionWidth(label), unit),
          numberedCaptionWidth(label) + minimum * 2,
        )
      : numberedCaptionWidth(label) + minimum * 2;
    const short = need - (right - left);
    return short > 0 ? [{ at: (lo + hi) / 2, extra: Math.ceil(short) }] : [];
  });
}

export function architectureGrid(
  diagram: DiagramModel,
  image = false,
  reservation = false,
  compactPaper?: number,
): Layout | undefined {
  const design = currentDesign();
  const grid = design.composition?.architecture.grid;
  if (!grid || !diagram.boxes.length) return;
  const unit = design.type?.unit ?? 1;
  const links = edgesOf(diagram);
  const loopOwners = new Set(
    links.filter(({ edge }) => edge.from === edge.to).map(({ edge }) => edge.from),
  );
  const groups = blocks(diagram);
  const body = new Map(
    groups.flatMap((g) => (g.region ? g.ids.map((id) => [id, g.region!.id] as const) : [])),
  );
  const layers = diagram.architecture?.shape === "layers";
  const rooms = diagram.architecture?.shape === "rooms";
  const colors = boxColors(diagram);
  const levelColors = regionColors(diagram);
  const seats = slotRooms({
    ...diagram,
    steps: diagram.steps.map((step) => ({
      ...step,
      events: step.events.filter(
        (event) =>
          event.type !== "edge" || event.carry.kind === "coin" || event.carry.kind === "icon",
      ),
    })),
  });
  const strong = new Set(links.flatMap(({ edge }) => (edge.main ? [edge.from, edge.to] : [])));
  const entries = receiptEntries(diagram, reservation);
  const byId = new Map(diagram.boxes.map((box) => [box.id, box]));
  const pad = grid.panelPad / unit;
  const heading = grid.panelHeading / unit;
  const margin = design.composition!.margin / unit;
  const bridge = bridgeCells(groups, links, layers, grid.columns);
  const sizes = new Map(
    diagram.boxes.map((box) => {
      const w = Math.max(
        (bridge ? grid.noteBox : grid.box) / unit,
        boxWidth(diagram, box.id, true) - 2 * boxLook().padX + grid.textPad / unit,
        slotBoxWidth(seats.get(box.id), false, boxLook().padX) +
          (box.icon && seats.has(box.id) ? boxLook().icon + LOOK.slot.gap : 0),
      );
      return [box.id, shapedSize(diagram, box.id, w, true, seats)] as const;
    }),
  );
  const maxWidth = Math.max(...[...sizes.values()].map((fit) => fit.w));
  const h = Math.max(grid.height / unit, ...[...sizes.values()].map((fit) => fit.h));
  const gap = Math.ceil(
    Math.max(
      grid.columnGap / unit,
      ...links.flatMap(({ edge }) =>
        edge.label ? [labelWidth(edge.label) + grid.labelRoom / unit] : [],
      ),
    ),
  );
  const limit = Math.max(
    2,
    Math.min(
      grid.columns,
      Math.floor(((1600 * TYPE.boxName.size) / 26 - 2 * (margin + pad) + gap) / (maxWidth + gap)),
    ),
  );
  const fans = layers ? undefined : fanCells(diagram, links, limit);
  const bridgeGap = bridge
    ? Math.min(
        gap,
        Math.floor(
          ((1600 * TYPE.boxName.size) / 26 -
            grid.columns * maxWidth -
            2 * (grid.bridgeMargin / unit + pad)) /
            (grid.columns - 1),
        ),
      )
    : 0;
  const neededGap = (cells: Cells | undefined) =>
    cells
      ? Math.max(
          grid.columnGap / unit,
          ...links.flatMap(({ edge }) => {
            const a = cells.get(edge.from),
              b = cells.get(edge.to);
            return a &&
              b &&
              a.row === b.row &&
              Math.abs(a.col - b.col) === 1 &&
              edge.label !== undefined
              ? [labelWidth(edge.label) + grid.labelRoom / unit]
              : [];
          }),
        )
      : 0;
  const folded =
    bridge && !layers && !rooms && bridgeGap < neededGap(bridge)
      ? bridgeCells(groups, links, true, grid.columns)
      : undefined;
  const tiers =
    groups.length >= 3 &&
    diagram.boxes.length >= 8 &&
    groups.every(
      (g) =>
        g.region ||
        g.ids.every(
          (id) =>
            !links.some(({ edge }) => edge.from === id && edge.label === undefined) ||
            !links.some(({ edge }) => edge.to === id && edge.label !== undefined),
        ),
    )
      ? tierCells(groups, links, grid.columns)
      : undefined;
  const activeGroups = groups.filter((g) => g.ids.length);
  const namedGroups = activeGroups.filter((group) => group.region);
  const placeOutside = namedGroups.length >= P.externalGroupThreshold;
  const selectable =
    !layers &&
    !rooms &&
    !bridge &&
    (activeGroups.every((g) => g.region) || placeOutside) &&
    (activeGroups.length > 2 ||
      (activeGroups.length === 2 && diagram.boxes.length >= P.columnLayoutMinBoxes)) &&
    !diagram.steps.some((step) => step.events.some((event) => event.type === "action"));
  if (selectable && !readerParts())
    return withReaderParts(() => architectureGrid(diagram, image, reservation));
  const placement = selectable
    ? placeGrid(
        activeGroups.map((group, index) => ({
          id: group.region?.id ?? `\0${index}`,
          nodes: group.ids,
          ...(group.region ? {} : { outside: true }),
        })),
        links.map(({ edge }) => [edge.from, edge.to]),
      )
    : undefined;
  const chosen: Cells | undefined =
    placement &&
    new Map(Object.entries(placement.cells).map(([id, [col, row]]) => [id, { col, row }]));
  const seeds = [
    chosen,
    bridgeGap >= neededGap(bridge) ? bridge : undefined,
    bridgeGap >= neededGap(folded) ? folded : undefined,
    fans,
    tiers,
    rankedCells(groups, links, layers, limit),
    ...(!layers ? [rankedCells(groups, links, true, limit)] : []),
  ];
  const widerBridge = bridge && !seeds.includes(bridge) ? bridge : undefined;
  // A width limit may choose a folded seed first, but must not rule out a clear bridge.
  if (widerBridge) seeds.unshift(widerBridge);
  let placedFallback: Layout | undefined;
  let placedCost = Infinity;
  let best: Layout | undefined;
  let fewest = Infinity;
  let fewestCaptions = Infinity;
  const compactOptions = [
    0,
    grid.receipts.clearance,
    LOOK.label.h,
    LOOK.label.h + grid.verticalCaptionGap,
  ];
  for (const { cells, receiptRoom, innerSlack, outside } of [
    0,
    ...(entries.length
      ? [
          grid.receipts.outset / 2,
          grid.receipts.outset,
          grid.receipts.outset * 2,
          grid.receipts.outset * 3,
        ]
      : []),
  ]
    .flatMap((receiptRoom) =>
      seeds.flatMap((cells) =>
        (cells && cells === tiers ? compactOptions : [0]).map((innerSlack) => ({
          cells,
          receiptRoom,
          innerSlack,
          outside: false,
        })),
      ),
    )
    .concat(
      entries.length
        ? seeds.map((cells) => ({ cells, receiptRoom: 0, innerSlack: 0, outside: true }))
        : [],
    )) {
    if (!cells) continue;
    const selected = cells === chosen && placement;
    if (placedFallback && !selected) continue;
    const tiered = cells === tiers || (selected && placement.mode === "rows");
    const columnRegions = selected && placement.mode === "cols";
    const height = selected ? P.box.height / unit : h;
    const rows = Math.max(...[...cells.values()].map((cell) => cell.row)) + 1;
    const pad =
      (selected
        ? P.stage.panelPad
        : cells === fans && rows <= 3
          ? grid.fanPanelPad
          : grid.panelPad) / unit;
    const rowGap =
      Math.max(
        (cells === fans && rows <= 3 ? grid.fanRows : grid.rowGap) / unit,
        entries.length ? grid.receipts.rowGap / unit : 0,
        tiered ? grid.stackedLane / unit + heading + pad : 0,
        cells === fans && rows > 3
          ? (grid.stackedGap + grid.panelHeading + grid.panelPad * 2) / unit
          : 0,
      ) + receiptRoom;
    const lane =
      cells === bridge || cells === folded
        ? bridgeGap
        : cells === fans
          ? grid.columnGap / unit
          : tiered
            ? grid.columnGap / unit
            : gap;
    const columns = Math.max(...[...cells.values()].map((cell) => cell.col)) + 1;
    const widths = Array.from({ length: columns }, (_, c) =>
      Math.max(
        grid.box / unit,
        ...[...cells].flatMap(([id, cell]) => (cell.col === c ? [sizes.get(id)!.w] : [])),
      ),
    );
    const consistent = maxWidth * columns + lane * (columns - 1) + (pad + margin) * 2;
    if (bridge === cells || cells === folded || consistent <= (1600 * TYPE.boxName.size) / 26)
      widths.fill(maxWidth);
    if (cells === fans && columns === 3 && rows <= 3)
      widths.fill(Math.max(maxWidth, grid.fanHub / unit));
    if (selected) widths.fill(P.box.width / unit);
    const headingWidth = (region: Region, compact = false) =>
      textWidth(region.name, {
        ...TYPE.regionName,
        size: compact ? P.text.headingName / unit : grid.headingName,
      }) +
      (region.note
        ? grid.labelGap / unit +
          textWidth(region.note, {
            ...TYPE.regionNote,
            size: compact ? P.text.headingNote / unit : grid.headingNote,
          })
        : 0) +
      (region.icon
        ? (compact ? P.text.headingIcon / unit : LOOK.region.icon) + grid.labelGap / unit
        : 0);
    const groupInset = (id: string) => {
      const group = groups.find((group) => group.ids.includes(id));
      if (!group?.region) return 0;
      return pad + Math.max(0, headingWidth(group.region) - widths[cells.get(id)!.col]!);
    };
    const gaps = widths.slice(1).map((_, col) =>
      tiered || columnRegions || cells === fans || cells === widerBridge
        ? Math.max(
            lane,
            ...links.flatMap(({ edge }) => {
              const a = cells.get(edge.from),
                b = cells.get(edge.to);
              return a &&
                b &&
                (a.row === b.row || cells === fans) &&
                Math.min(a.col, b.col) === col &&
                Math.abs(a.col - b.col) === 1 &&
                edge.label
                ? [
                    cells === widerBridge && body.get(edge.from) !== body.get(edge.to)
                      ? captionRoom(
                          labelWidth(edge.label) + 2 * numberLook().radius,
                          unit,
                          groupInset(edge.from) + groupInset(edge.to),
                        )
                      : labelWidth(edge.label) +
                        Math.max(
                          grid.labelRoom / unit,
                          cells === fans
                            ? LOOK.label.padX * 2 +
                                grid.captionGap +
                                Math.max(
                                  (design.surface!.arrow * grid.arrowApproach + grid.clearance) /
                                    unit,
                                  pad + grid.railClearance / unit,
                                )
                            : 0,
                        ),
                  ]
                : [];
            }),
          )
        : lane,
    );
    const stagePad = (P.stage.padding + P.stage.panelPad) / unit;
    const panelAt = (key: "row" | "col", index: number) =>
      activeGroups.find((g) => g.ids.some((id) => cells.get(id)?.[key] === index));
    const weights = Array.from({ length: columns - 1 }, (_, c) =>
      columnRegions && panelAt("col", c) !== panelAt("col", c + 1) ? 1.25 : 1,
    );
    const free =
      (P.stage.width / unit - 2 * stagePad - (columns * P.box.width) / unit) /
      Math.max(
        1,
        weights.reduce((a, b) => a + b, 0),
      );
    const plain = weights.map((weight) => free * weight);
    const minimums = plain.map((original, col) => {
      if (!columnRegions) return original;
      const boundary = panelAt("col", col) !== panelAt("col", col + 1);
      return Math.max(
        grid.clearance / unit,
        ...links.flatMap(({ edge }) => {
          const a = cells.get(edge.from),
            b = cells.get(edge.to);
          return edge.label &&
            a &&
            b &&
            Math.min(a.col, b.col) === col &&
            Math.abs(a.col - b.col) === 1 &&
            a.row === b.row
            ? [
                minCaptionWidth(labelText(edge.label), labelStyle(edge.label).family) +
                  (2 *
                    (P.caption.corridor +
                      (boundary ? P.stage.panelPad + P.caption.wallStroke : 0))) /
                    unit,
              ]
            : [];
        }),
      );
    });
    const need = plain.reduce((sum, gap, i) => sum + Math.max(0, minimums[i]! - gap), 0);
    const excess = plain.reduce((sum, gap, i) => sum + Math.max(0, gap - minimums[i]!), 0);
    const spaces =
      need > 0 && excess >= need
        ? plain.map((gap, i) =>
            Math.max(minimums[i]!, gap - (Math.max(0, gap - minimums[i]!) * need) / excess),
          )
        : plain;
    const tierSide = P.stage.rowGap / unit;
    const tierGap =
      (P.stage.width / unit - 2 * (stagePad + tierSide) - (columns * P.box.width) / unit) /
      Math.max(1, columns - 1);
    const useOuterSpace = placeOutside && activeGroups.some((group) => !group.region);
    const adjacentCaptions = links.flatMap(({ edge }) => {
      const a = cells.get(edge.from),
        b = cells.get(edge.to);
      if (!(a && b && a.row === b.row && Math.abs(a.col - b.col) === 1 && edge.label)) return [];
      const text = labelText(edge.label);
      const style = labelStyle(edge.label);
      const column = Math.min(a.col, b.col);
      if (useOuterSpace)
        return [
          {
            column,
            space:
              numberedCaptionWidth({
                text,
                family: style.family,
                x: 0,
                y: 0,
                w: 0,
                h: 0,
                step: 0,
                event: 0,
                color: "slate",
              }) +
              (2 * P.caption.corridor) / unit,
          },
        ];
      return /^[\p{Script=Latin}\p{Number}]/u.test(edge.label)
        ? [{ column, space: captionRoom(labelWidth(edge.label), unit) }]
        : [];
    });
    const tierMinimum = Math.max(tierGap, ...adjacentCaptions.map(({ space }) => space));
    const headingInset = useOuterSpace
      ? Math.max(
          0,
          ...namedGroups.flatMap(({ region, ids }) => {
            if (!region) return [];
            const top = Math.min(...ids.map((id) => cells.get(id)!.row));
            const crossesHeader = links.some(({ edge }) => {
              const a = cells.get(edge.from),
                b = cells.get(edge.to);
              return (
                a?.col === 0 &&
                b?.col === 0 &&
                Math.min(a.row, b.row) < top &&
                Math.max(a.row, b.row) >= top
              );
            });
            if (!crossesHeader) return [];
            const name =
              textWidth(region.name, { ...TYPE.regionName, size: P.text.headingName / unit }) +
              (region.icon ? (P.text.headingIcon + grid.labelGap) / unit : 0);
            const note = textWidth(region.note ?? "", {
              ...TYPE.regionNote,
              size: P.text.headingNote / unit,
            });
            return [Math.max(name, note) + P.caption.wall / unit - P.box.width / (2 * unit)];
          }),
        )
      : 0;
    const tierInset =
      selected && tiered
        ? Math.max(headingInset, tierSide - ((tierMinimum - tierGap) * (columns - 1)) / 2)
        : tierSide;
    const tierWidth =
      (P.stage.width / unit - 2 * (stagePad + tierInset) - P.box.width / unit) /
        Math.max(1, columns - 1) -
      P.box.width / unit;
    const tierRooms = Array.from({ length: columns - 1 }, (_, i) =>
      Math.max(
        tierGap,
        ...adjacentCaptions.filter(({ column }) => column === i).map(({ space }) => space),
      ),
    );
    const extra = tierRooms.reduce((sum, room) => sum + Math.max(0, room - tierWidth), 0);
    const spare = tierRooms.reduce((sum, room) => sum + Math.max(0, tierWidth - room), 0);
    const tierSpaces =
      useOuterSpace && extra && spare >= extra
        ? tierRooms.map((room) => Math.max(room, tierWidth - ((tierWidth - room) * extra) / spare))
        : tierRooms.map(() => tierWidth);
    const xpos = widths.map((w, c) => {
      if (selected) {
        const side = tiered ? tierInset : 0;
        return (
          stagePad +
          w / 2 +
          (tiered
            ? side +
              (useOuterSpace
                ? w * c + tierSpaces.slice(0, c).reduce((a, b) => a + b, 0)
                : c *
                  ((P.stage.width / unit - 2 * (stagePad + side) - w) / Math.max(1, columns - 1)))
            : w * c + spaces.slice(0, c).reduce((a, b) => a + b, 0))
        );
      }
      return (
        margin +
        pad +
        widths.slice(0, c).reduce((sum, value, i) => sum + value + gaps[i]!, 0) +
        w / 2
      );
    });
    const contentTop = selected
      ? (P.stage.padding + P.stage.header) / unit
      : margin +
        heading +
        pad +
        (cells === bridge ? grid.bridgeInset : cells === fans ? -grid.fanInset : 0) / unit;
    const innerRows = new Set<number>();
    const footerByRegion = new Map<string, number>();
    const footerByRow = new Map<number, number>();
    const r = grid.receipts;
    const byRow = new Map<number, number>();
    if (tiered) {
      const sizes = new Map(entries.map((entry) => [entry, receiptSizes(entry)]));
      for (const group of groups) {
        if (!group.region || !group.ids.length) continue;
        const members = group.ids.map((id) => cells.get(id)!);
        const last = Math.max(...members.map(({ row }) => row));
        const left = Math.min(...members.map(({ col }) => xpos[col]! - widths[col]! / 2));
        const right = Math.max(...members.map(({ col }) => xpos[col]! + widths[col]! / 2));
        for (let row = Math.min(...members.map((cell) => cell.row)); row < last; row++)
          innerRows.add(row);
        let footer = 0;
        for (const entry of entries) {
          if (!group.ids.includes(entry.owner)) continue;
          const { row, col } = cells.get(entry.owner)!;
          const cards = sizes.get(entry)!;
          const cardHeight = Math.min(...cards.map((card) => card.h));
          if (cardHeight <= r.wrapLimit * r.line + 2 * r.pad)
            for (const adjacent of [row - 1, row])
              byRow.set(adjacent, Math.max(byRow.get(adjacent) ?? 0, cardHeight + 2 * r.gap));
          if (row !== last) continue;
          const beside = [...cells.values()].filter((cell) => cell.row === row);
          const start = xpos[col]! - widths[col]! / 2;
          const end = xpos[col]! + widths[col]! / 2;
          const before = Math.max(
            left,
            ...beside.filter((c) => c.col < col).map((c) => xpos[c.col]! + widths[c.col]! / 2),
          );
          const after = Math.min(
            right,
            ...beside.filter((c) => c.col > col).map((c) => xpos[c.col]! - widths[c.col]! / 2),
          );
          const alongside = Math.max(start - before, after - end);
          const required = Math.min(
            ...cards.map((card) =>
              alongside >= card.w + r.gap
                ? Math.max(0, card.h - h) + r.gap
                : card.h + 2 * r.gap - pad,
            ),
          );
          footer = Math.max(footer, Math.min(receiptRoom, required));
        }
        footerByRegion.set(group.region.id, footer);
        footerByRow.set(last, Math.max(footerByRow.get(last) ?? 0, footer));
      }
    }
    const loopRows = new Set(
      [...loopOwners].flatMap((id) => {
        const cell = cells.get(id);
        return cell ? [cell.row] : [];
      }),
    );
    const ypos = [contentTop];
    for (let row = 0; row < rows - 1; row++) {
      const inside = innerRows.has(row);
      const innerGap = Math.max(grid.rowGap / unit, byRow.get(row) ?? 0) + innerSlack;
      ypos.push(
        ypos[row]! +
          height +
          (loopRows.has(row) ? LOOP_ROOM : 0) +
          (selected
            ? (tiered && panelAt("row", row) !== panelAt("row", row + 1)
                ? Math.max(
                    P.stage.between,
                    P.headings.twoLines + P.stage.panelPad + P.caption.rowCorridor,
                  )
                : P.stage.rowGap) /
                unit +
              receiptRoom
            : inside
              ? innerGap
              : rowGap - receiptRoom + (footerByRow.get(row) ?? 0)),
      );
    }
    const boxes: SceneBox[] = [...cells].map(([id, cell]) => {
      const box = byId.get(id)!;
      const fit = sizes.get(id)!;
      const w = widths[cell.col]!;
      const cx = xpos[cell.col]!;
      const loopSpace = [...loopRows].filter((row) => row < cell.row).length * LOOP_ROOM;
      const cy =
        selected || tiered
          ? ypos[cell.row]! + height / 2
          : contentTop + h / 2 + cell.row * (h + rowGap) + loopSpace;
      return {
        ...box,
        ...fit,
        x: cx - w / 2,
        y: cy - height / 2,
        cx,
        cy,
        w,
        h: height,
        color: colors.get(id) ?? "slate",
        solidNote: true,
        ...(hasStackText(diagram, box) ||
        (!box.icon &&
          box.sub &&
          diagram.boxes.some(
            (other) =>
              other.block && cells.get(other.id)?.row === cell.row && hasStackText(diagram, other),
          ))
          ? { centeredStack: true as const }
          : {}),
        ...(strong.has(id) ? { strong: true as const } : {}),
      };
    });
    const boxMap = new Map(boxes.map((box) => [box.id, box]));
    for (const box of boxes) {
      placeSlot(box, seats.get(box.id));
      if (box.slot && box.icon) {
        box.slot.x = box.cx + boxLook().icon / 2 + LOOK.slot.gap;
        if (box.centeredStack) box.slot.y = box.cy + grid.iconAt - box.slot.h / 2;
      }
    }
    const withLoop = (box: SceneBox): Rect =>
      loopOwners.has(box.id) ? { ...box, h: box.h + LOOP_ROOM } : box;
    const bounds = unionRect(boxes.map(withLoop));
    const regions: SceneRegion[] = groups.flatMap((g, i) => {
      const r = g.region;
      if (!r) return [];
      const text = headingWidth(r, Boolean(selected));
      const area = g.ids.length
        ? unionRect(g.ids.map((id) => withLoop(boxMap.get(id)!)))
        : { x: bounds.x, y: bounds.y + bounds.h + (i + 1) * (heading + pad * 2), w: text, h: 0 };
      const stack = layers || (tiered && boxes.every((node) => body.has(node.id)));
      const tierMembers = tiered ? boxes.filter((node) => body.has(node.id)) : [];
      const stackBounds = tierMembers.length ? unionRect(tierMembers) : bounds;
      const left =
        selected && tiered ? P.stage.padding / unit + pad : stack ? stackBounds.x : area.x;
      const right =
        selected && tiered
          ? (P.stage.width - P.stage.padding) / unit - pad
          : stack
            ? stackBounds.x + stackBounds.w
            : area.x + area.w;
      const extent = columnRegions ? { y: bounds.y, h: bounds.h } : area;
      let rect = expand({ x: left, y: extent.y, w: right - left, h: extent.h }, pad, pad);
      if (cells === tiers) rect.h += footerByRegion.get(r.id) ?? 0;
      else if (receiptRoom && entries.some((entry) => g.ids.includes(entry.owner)))
        rect.h += receiptRoom;
      if (cells === bridge && cells !== widerBridge && !layers && !rooms && area.x === bounds.x)
        rect.w += grid.bridgeEndPad / unit;
      const noteBelow = Boolean(selected && columnRegions && r.note && text + 2 * pad > rect.w);
      const extraHead =
        columnRegions &&
        activeGroups.some((group) => {
          const groupRect = unionRect(group.ids.map((id) => boxMap.get(id)!));
          const name = group.region;
          if (!name) return false;
          return (
            name.note &&
            textWidth(name.name, { ...TYPE.regionName, size: READER_LOOK.type.name / unit }) +
              textWidth(name.note, { ...TYPE.regionNote, size: READER_LOOK.type.note / unit }) +
              (name.icon ? LOOK.region.icon : 0) +
              grid.labelGap / unit >
              groupRect.w
          );
        })
          ? READER_LOOK.type.note / unit
          : 0;
      const headerRoom = selected
        ? (extraHead ? P.stage.tallHeader : P.stage.header) / unit - pad
        : tiered
          ? Math.max(heading, heading + grid.railClearance + (2 * grid.clearance) / unit - pad)
          : heading;
      rect = {
        ...rect,
        y: rect.y - headerRoom,
        w: selected ? rect.w : Math.max(rect.w, text + pad * 2),
        h: rect.h + headerRoom,
      };
      let header = {
        x: rect.x + pad,
        y: rect.y + grid.labelGap / unit,
        w: noteBelow ? rect.w - 2 * pad : text,
        h: noteBelow ? headerRoom : heading - grid.labelGap / unit,
      };
      if (layers && area.x >= left + text + pad) {
        header = { ...header, y: area.y };
        rect = { ...rect, y: rect.y + heading, h: rect.h - heading };
      } else if (layers && cells === bridge && g.ids.some((id) => cells.get(id)?.row === 0)) {
        const lead = boxMap.get(g.ids[0]!)!;
        header = { ...header, x: lead.x, y: rect.y + grid.labelGap / unit };
      } else if (cells === fans && rows <= 3) {
        rect.y += grid.fanHeading / unit;
        rect.h -= grid.fanHeading / unit;
        header = {
          ...header,
          x: rect.x + grid.panelPad / unit,
          y: header.y + grid.fanHeading / unit,
        };
      }
      if (rooms && bridge === cells && g.ids.length) {
        const sep = (xpos[0]! + xpos[1]!) / 2;
        rect =
          area.x === bounds.x
            ? { ...rect, w: sep - rect.x }
            : { ...rect, w: rect.x + rect.w - sep, x: sep };
        header = { ...header, x: rect.x + pad };
      }
      return [
        {
          ...rect,
          id: r.id,
          lines: [r.name],
          icon: r.icon,
          note: r.note,
          color: levelColors.get(r.id) ?? "slate",
          inlineHeading: true,
          ...(noteBelow ? { noteBelow: true } : {}),
          ...(selected ? { compactHeading: true as const } : {}),
          stayLit: true,
          header,
          ...(rooms && r.color ? { floor: true } : {}),
        },
      ];
    });
    const receiptLanes =
      cells === tiers && receiptRoom
        ? regions.flatMap((region) => {
            const members = boxes.filter((box) => body.get(box.id) === region.id);
            const last = Math.max(...members.map((box) => box.y + box.h));
            if (
              !members.some(
                (box) => box.y + box.h === last && entries.some((entry) => entry.owner === box.id),
              )
            )
              return [];
            const r = grid.receipts;
            return [{ x: region.x, y: last, w: region.w, h: 2 * (r.line + r.pad + r.clearance) }];
          })
        : [];
    const routing = {
      port: grid.portGap / unit,
      clearance: grid.clearance / unit,
      labelGap: grid.captionGap,
      verticalGap: grid.verticalCaptionGap,
      bend: design.surface!.corner / unit,
      approach:
        (design.surface!.arrow * grid.arrowApproach +
          (cells === tiers ? design.surface!.corner : 0)) /
        unit,
      rail: cells === tiers ? grid.railClearance : Math.max(APART.line, grid.railClearance / unit),
      separateRails: {
        gap: P.rails.gap / unit,
        boxClearance: P.rails.boxClearance / unit,
        close: selected ? P.rails.close / unit : APART.line,
        span: P.rails.span / unit,
      },
      ...(receiptLanes.length ? { receiptLanes } : {}),
      ...(selected && tiered && useOuterSpace
        ? {
            paperRails: [
              (P.rails.paperClearance + grid.clearance) / unit,
              (P.stage.width - P.rails.paperClearance - grid.clearance) / unit,
            ] as const,
          }
        : {}),
      main: grid.mainStroke,
      ...(selected
        ? {
            preferred: preferredRoutes(
              placement,
              links,
              boxMap,
              xpos,
              ypos.map((y) => y + height / 2),
              unit,
            ),
          }
        : {}),
      ...(cells === bridge || cells === folded
        ? {
            bridge: {
              layers: layers || cells === folded,
              returnPort: grid.returnPort,
              branchPort: grid.branchPort,
              hasReceipts: entries.length > 0,
            },
          }
        : {}),
    };
    const place = (result: NonNullable<ReturnType<typeof routeArchitecture>>, outside: boolean) =>
      placeReceipts(
        entries,
        boxes,
        result.edges,
        result.labels,
        regions,
        body,
        margin + heading,
        outside,
        image,
      );
    let result = routeArchitecture(links, boxes, regions, body, routing);
    if (!result) continue;
    if (image && !selected)
      alignRowPorts(result.edges, result.labels, boxes, regions, routing.clearance);
    let receipts = place(result, outside);
    if (!receipts && cells === tiers && !outside) {
      const space = place({ ...result, labels: [] }, false);
      if (space) {
        const updated = routeArchitecture(links, boxes, regions, body, {
          ...routing,
          captionSpace: space,
        });
        const direct = new Set(
          result.edges
            .filter((edge) => edge.points.length === 2)
            .map((edge) => `${edge.step}:${edge.event}`),
        );
        const detour = updated?.edges.some(
          (edge) => edge.points.length > 2 && direct.has(`${edge.step}:${edge.event}`),
        );
        if (image && updated)
          alignRowPorts(updated.edges, updated.labels, boxes, regions, routing.clearance);
        const fitted = updated && !detour && place(updated, false);
        if (updated && fitted) {
          result = updated;
          receipts = fitted;
        }
      }
    }
    if (!receipts && !selected) continue;
    receipts ??= [];
    const { edges, labels } = result;
    if (selected && columnRegions) {
      const paired = new Set<SceneEdge>();
      const labeled = new Set(labels.map(({ step, event }) => `${step}:${event}`));
      for (const edge of edges) {
        const a = boxMap.get(edge.from);
        if (
          !a ||
          paired.has(edge) ||
          edge.points.length !== 2 ||
          edge.points[0]![0] !== edge.points[1]![0]
        )
          continue;
        const other = edges.find(
          (peer) =>
            peer.from === edge.to &&
            peer.to === edge.from &&
            peer.points.length === 2 &&
            peer.points[0]![0] === peer.points[1]![0],
        );
        if (
          !other ||
          !labeled.has(`${edge.step}:${edge.event}`) ||
          !labeled.has(`${other.step}:${other.event}`)
        )
          continue;
        const left = [edge, other].sort((u, v) => u.points[0]![0] - v.points[0]![0]);
        const x = a.cx + (P.port.pairedHeadingShift - P.port.pairedHeadingGap / 2) / unit;
        for (const [i, route] of left.entries()) {
          route.points = route.points.map(([, y]) => [x + (P.port.pairedHeadingGap * i) / unit, y]);
          const label = labels.find(
            (label) => label.step === route.step && label.event === route.event,
          );
          if (label) label.captionGap = P.caption.pairedGap / unit;
          paired.add(route);
        }
      }
    }
    if (selected)
      for (const label of labels) {
        const edge = edges.find((e) => e.step === label.step && e.event === label.event);
        if (!edge || edge.points.length !== 2) continue;
        const [a, b] = edge.points as [Point, Point];
        const vertical = a[0] === b[0];
        const peer = edges.find(
          (e) => e.from === edge.to && e.to === edge.from && e.points.length === 2,
        );
        const margin = P.stage.padding / unit;
        const room = numberedCaptionWidth(label) + grid.verticalCaptionGap;
        const source = diagram.steps[label.step]?.events[label.event];
        const side = source?.type === "edge" ? source.labelSide : undefined;
        if (
          side &&
          (vertical ? side === "left" || side === "right" : side === "above" || side === "below")
        )
          label.side = side;
        else if (peer)
          label.side = vertical
            ? a[0] < peer.points[0]![0]
              ? "left"
              : "right"
            : a[1] < peer.points[0]![1]
              ? "above"
              : "below";
        else if (vertical)
          label.side = a[0] + room > P.stage.width / unit - margin ? "left" : "right";
        const region = regions.find((region) =>
          [boxMap.get(edge.from), boxMap.get(edge.to)].every(
            (box) =>
              box &&
              box.cx > region.x &&
              box.cx < region.x + region.w &&
              box.cy > region.y &&
              box.cy < region.y + region.h,
          ),
        );
        const rightWall = Math.min(
          region ? region.x + region.w : Infinity,
          P.stage.width / unit - margin,
        );
        const wrapRight = vertical && label.side === "right" && a[0] + room > rightWall;
        if (vertical && ((label.side === "left" && a[0] - room < margin) || wrapRight)) {
          const style = label.family === "sans" ? TYPE.labelJa : TYPE.label;
          const numberWidth = numberedCaptionWidth({ ...label, text: "" });
          const inset = (P.stage.padding - P.stage.panelPad) / unit;
          label.captionGap = READER_LOOK.parts.wire.labelOffset / unit;
          const width =
            (wrapRight ? rightWall - a[0] : a[0] - inset) - numberWidth - label.captionGap;
          const lines = wrap(label.text, style, Math.max(style.size, width), 0);
          const atPaperEdge = wrap(label.text, style, Math.max(style.size, width + inset), 0);
          const fits =
            !wrapRight &&
            numberedCaptionWidth({ ...label, wrappedText: atPaperEdge }) + label.captionGap <= a[0];
          const wrapped = fits && atPaperEdge.length < lines.length ? atPaperEdge : lines;
          const rows = wrapped.at(-1)?.length === 1 ? [label.text] : wrapped;
          if (rows.length > 1) {
            label.wrappedText = rows;
            label.h = style.size * 1.2 * rows.length;
            label.w = Math.max(...rows.map((line) => textWidth(line, style))) + 2 * LOOK.label.padX;
          }
        }
        if (wrapRight) {
          const clearance = captionWallClearance(P.stage.width / unit);
          const needed =
            a[0] + numberedCaptionWidth(label) + (label.captionGap ?? grid.labelGap) + clearance;
          const shift = Math.max(0, needed - rightWall);
          if (
            shift > 0 &&
            [edge, ...(peer ? [peer] : [])].every((route) =>
              [route.from, route.to].every(
                (id) => route.points[0]![0] - shift >= boxMap.get(id)!.x + clearance,
              ),
            )
          ) {
            for (const route of [edge, ...(peer ? [peer] : [])])
              route.points = route.points.map(([x, y]) => [x - shift, y]);
          }
        }
        if (!vertical) {
          const style = label.family === "sans" ? TYPE.labelJa : TYPE.label;
          const room = Math.abs(a[0] - b[0]) - grid.labelGap / unit;
          const prefix = numberedCaptionWidth({ ...label, text: "", wrappedText: undefined });
          if (numberedCaptionWidth(label) > room && room > prefix + style.size) {
            const wrapped = wrap(label.text, style, room - prefix, 0);
            if (wrapped.length > 1 && wrapped.at(-1)!.length > 1) {
              label.wrappedText = wrapped;
              label.h = style.size * 1.2 * wrapped.length;
              label.w =
                Math.max(...wrapped.map((line) => textWidth(line, style))) + 2 * LOOK.label.padX;
            }
          }
        }
      }
    const stamp = READER_LOOK.parts.stamp;
    const stampRooms = selected
      ? entries.flatMap((entry) => {
          const box = boxMap.get(entry.owner);
          if (!box) return [];
          const tag = [...entry.fields].reverse().find((field) => field.tag)?.tag ?? "";
          const w = Math.max(stamp.height, [...tag].length * stamp.type + 2 * stamp.padding) / unit;
          return [
            {
              x: box.x + box.w - w,
              y: box.y - stamp.height / unit,
              w: w * 2,
              h: stamp.height / unit,
            },
          ];
        })
      : [];
    if (selected)
      for (const region of regions) {
        const headingClearance = grid.captionGap + grid.labelGap / unit;
        const busy = (header: Rect) =>
          edges.some((edge) => crossesRect(edge.points, header, -headingClearance)) ||
          [...labels, ...stampRooms].some((part) => gapBetween(part, header) < grid.captionGap);
        if (busy(region.header)) {
          const alternatives = [
            region.x + region.w - region.header.w - pad,
            ...edges.flatMap((edge) =>
              edge.points.flatMap(([x]) => [
                x + headingClearance + pad,
                x - headingClearance - pad - region.header.w,
              ]),
            ),
          ].filter((x) => x >= region.x + pad && x + region.header.w <= region.x + region.w - pad);
          const clear = alternatives.find((x) => !busy({ ...region.header, x }));
          if (clear !== undefined) region.header.x = clear;
        }
      }
    seatCarriers(edges, boxMap, seats);
    if (cells === tiers) {
      for (const region of regions) {
        const members = boxes.filter((box) => body.get(box.id) === region.id);
        if (!members.length) continue;
        const bottom = Math.max(
          ...members.map((box) => box.y + withLoop(box).h + pad),
          ...receipts.flatMap((receipt) =>
            body.get(receipt.owner) === region.id ? [receipt.y + receipt.h + r.gap] : [],
          ),
          ...edges.flatMap((edge) =>
            body.get(edge.from) === region.id && body.get(edge.to) === region.id
              ? edge.points.map(([, y]) => y + grid.railClearance)
              : [],
          ),
        );
        region.h = Math.min(region.h, bottom - region.y);
      }
    }
    const spread = unionRect([
      ...boxes.map((box) =>
        expand(box, box.w * (design.reveal!.scale - 1), box.h * (design.reveal!.scale - 1)),
      ),
      ...regions,
      ...labels,
      ...receipts,
      ...receipts.flatMap((receipt) => receipt.leader.map(([x, y]) => ({ x, y, w: 0, h: 0 }))),
      ...edges.flatMap((edge) => edge.points.map(([x, y]) => ({ x, y, w: 0, h: 0 }))),
    ]);
    const bottom = spread.y + spread.h;
    const dy = Math.max(0, margin - spread.y);
    const width = Math.max(
      spread.w + (cells === bridge ? grid.bridgeMargin / unit : margin) * 2,
      selected ? P.stage.width / unit : cells === fans ? grid.fanSheet / unit : 0,
      cells === tiers ? ((bottom + dy + margin) * 4) / 3 : 0,
      diagram.placement || (!regions.length && boxes.length <= P.stage.compactUngroupedLimit)
        ? (compactPaper ?? P.stage.width) / unit
        : 0,
    );
    const layout: Layout = {
      kind: diagram.kind,
      width: selected ? P.stage.width / unit : width,
      ...(selected
        ? {
            readerTypography: true as const,
            artworkTop: Math.min(...regions.map((region) => region.y)),
            ...(regions.some((region) => region.noteBelow) && {
              headingRise: (P.stage.tallHeader - P.stage.header) / (2 * unit),
            }),
          }
        : {}),
      height: bottom + dy + margin,
      regions,
      boxes,
      edges,
      labels,
      badges: [],
      lifelines: [],
      actions: [],
      paths: [],
      ends: [],
      reveal: "parallel",
      ...(receipts.length ? { receipts } : {}),
    };
    const dx = selected ? 0 : (width - spread.w) / 2 - spread.x;
    shiftContent(layout, dx, dy);
    if (columnRegions && !regions.some((region) => region.noteBelow))
      layout.artworkTop =
        Math.min(...regions.map((region) => region.y)) -
        (P.stage.singleLineColumnTop - READER_LOOK.artworkTop) / unit;
    for (const region of regions) region.x += dx;
    for (const edge of edges)
      if (edge.sections)
        edge.sections = edge.sections.map((section) =>
          section.map(([x, y]): Point => [x + dx, y + dy]),
        );
    if (rooms) {
      const seen = new Set<string>();
      for (const region of regions)
        region.walls = wallSegments(region, edges, labels, grid.door / unit).filter((points) => {
          const key = JSON.stringify(points);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
    }
    layout.badges = besideSameSpot(
      diagram.steps.map((step, i) => {
        const loop = edges.find((edge) => edge.step === i && edge.from === edge.to);
        if (!loop) return cornerBadge(step.events, i, layout);
        const [x, y] = loopBadge(loop.points);
        return { step: i, x, y, color: loop.color };
      }),
      badgeBlocked(layout),
    );
    const cost = routeCost(layout) + (tiers && cells !== tiers ? 24 : 0) + Number(outside) * 12;
    const captionCost = widerBridge ? captionObstructions(layout).length : 0;
    if (selected) {
      const missing = entries.length - receipts.length;
      const heightCost =
        Math.max(0, layout.height / layout.width - P.readableAspect) * P.aspectCost;
      const score = cost + heightCost + missing * P.missingReceiptCost;
      if (score < placedCost) {
        placedFallback = layout;
        placedCost = score;
      }
      if (missing === 0) return placedFallback;
      continue;
    }
    if (cost === 0 && captionCost === 0) return layout;
    if (captionCost < fewestCaptions || (captionCost === fewestCaptions && cost < fewest)) {
      fewestCaptions = captionCost;
      fewest = cost;
      best = layout;
    }
  }
  return placedFallback ?? best;
}
