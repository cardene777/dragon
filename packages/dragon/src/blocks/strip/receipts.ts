import { textWidth } from "../../layout/measure";
import {
  crossesRect,
  gapBetween,
  type Layout,
  type Point,
  type Rect,
  type SceneBox,
  type SceneEdge,
  type SceneLabel,
  type SceneRegion,
} from "../../layout/scene";
import { wrap } from "../../layout/wrap";
import { currentDesign } from "../../look/design";
import { READER_LOOK } from "../../look/typography";
import { TYPE } from "../../look/values";
import type { DiagramModel } from "../../schema";
import { numberBounds, type ImageNumber } from "../step/image-number";
import { type Entry, type ReceiptField, receiptEntries } from "./receipt-entries";

export { receiptEntries } from "./receipt-entries";

export interface Receipt extends Rect {
  step: number;
  owner: string;
  compact?: true;
  marker?: true;
  leader: [Point, Point];
  cells: {
    x: number;
    y: number;
    h: number;
    name: string;
    lines: string[];
    valueX: number;
    tag?: string;
    tagX: number;
    tagWidth: number;
  }[];
}

export function receiptLook(compact = false) {
  const design = currentDesign();
  const look = design.composition!.architecture.grid.receipts;
  const unit = compact ? (design.type?.unit ?? 1) : 1;
  const scale = (value: number) => value / unit;
  return {
    ...look,
    size: scale(look.size),
    name: scale(look.name),
    tag: scale(look.tag),
    line: scale(look.line),
    pad: scale(look.pad),
    column: scale(look.column),
    gap: scale(look.gap),
    outset: scale(look.outset),
    radius: scale(look.radius),
    frame: scale(look.frame),
    clearance: scale(look.clearance),
    rule: scale(look.rule),
  };
}
export const receiptStyle = (compact = false) => ({
  ...TYPE.regionNote,
  size: receiptLook(compact).size,
});

function dimensions(fields: ReceiptField[], valueWidth: number, numbered = false, compact = false) {
  const { column, gap, pad, line, name, tag, wrapLimit } = receiptLook(compact);
  const font = receiptStyle(compact);
  const nameWidth = Math.max(
    ...fields.map((field) => textWidth(field.name, { ...font, size: name })),
  );
  const badge = currentDesign().composition!.imageNumber;
  const contentX = pad + (numbered ? 2 * badge.radius + badge.labelSpace : 0);
  let y = pad;
  let w = 0;
  const cells: Receipt["cells"] = fields.map((field) => {
    const value = field.value.replace(/\s+/gu, " ");
    let width = valueWidth;
    let lines = wrap(value, font, width, 0);
    while (lines.length > wrapLimit) lines = wrap(value, font, (width += column / 4), 0);
    const valueX = contentX + nameWidth + gap;
    const tagX =
      valueX + Math.max(...lines.map((text) => textWidth(text, font))) + (value ? gap : 0);
    const tagWidth = field.tag ? textWidth(field.tag, { ...font, size: tag }) + pad * 2 : 0;
    w = Math.max(w, field.tag ? tagX + tagWidth : tagX - (value ? gap : 0));
    const h = lines.length * line;
    const cell = { ...field, x: contentX, y, h, lines, valueX, tagX, tagWidth };
    y += h;
    return cell;
  });
  return { w: w + pad, h: y + pad, cells };
}

const valueWidths = (compact = false) => [
  receiptLook(compact).column,
  receiptLook(compact).column * 0.72,
];

export function receiptSizes(entry: Entry): Pick<Receipt, "w" | "h">[] {
  return valueWidths().map((width) => {
    const { w, h } = dimensions(entry.fields, width);
    return { w, h };
  });
}

export function unnumberedReceipt(receipt: Receipt): Receipt {
  const { radius, labelSpace } = currentDesign().composition!.imageNumber;
  const inset = radius * 2 + labelSpace;
  const [start, end] = receipt.leader;
  const preferred = end[0] < start[0] ? inset : end[0] > start[0] ? 0 : inset / 2;
  const dx = Math.min(
    end[0] - receipt.x,
    Math.max(preferred, end[0] - receipt.x - receipt.w + inset),
  );
  return {
    ...receipt,
    x: receipt.x + dx,
    w: receipt.w - inset,
    cells: receipt.cells.map((cell) => ({
      ...cell,
      x: cell.x - inset,
      valueX: cell.valueX - inset,
      tagX: cell.tagX - inset,
    })),
  };
}

export function placeReceipts(
  entries: Entry[],
  boxes: SceneBox[],
  edges: SceneEdge[],
  labels: SceneLabel[],
  regions: SceneRegion[],
  body: ReadonlyMap<string, string>,
  top: number,
  outside = false,
  simultaneous = false,
  limits?: Rect,
  avoid: Rect[] = [],
  receiptBadge = true,
  oneLine = false,
  compact = false,
): Receipt[] | undefined {
  const { gap, outset, clearance } = receiptLook(compact);
  const maxLead = outset * (!outside ? 2 : simultaneous && receiptBadge ? 3 : 8);
  const frames = regions.flatMap(({ x, y, w, h }): Rect[] => [
    { x, y, w, h: 0.01 },
    { x, y: y + h, w, h: 0.01 },
    { x, y, w: 0.01, h },
    { x: x + w, y, w: 0.01, h },
  ]);
  const stops = [...boxes, ...labels, ...regions.map((panel) => panel.header), ...avoid];
  const left = Math.min(...boxes.map((box) => box.x), ...regions.map((region) => region.x));
  const right = Math.max(
    ...boxes.map((box) => box.x + box.w),
    ...regions.map((region) => region.x + region.w),
  );
  const wires = edges.map((edge) => edge.points);
  const cuts = (axis: 0 | 1) => [
    ...stops.flatMap((rect) =>
      axis === 0 ? [rect.x, rect.x + rect.w] : [rect.y, rect.y + rect.h],
    ),
    ...wires.flatMap((wire) =>
      wire.slice(1).flatMap((p, i) => (p[axis] === wire[i]![axis] ? [p[axis]] : [])),
    ),
  ];
  const rails = [[...new Set(cuts(0))], [...new Set(cuts(1))]] as const;
  const results: Receipt[] = [];
  type Candidate = { card: Receipt; cost: number; side: number };
  const batches: Candidate[][] = [];
  for (const entry of entries) {
    const box = boxes.find((node) => node.id === entry.owner);
    if (!box) continue;
    const panel = regions.find((region) => region.id === body.get(entry.owner));
    let plan: Receipt | undefined;
    let distance = Infinity;
    let bestSide = Infinity;
    const candidates: Candidate[] = [];
    const below = simultaneous
      ? edges.find(
          (edge) =>
            edge.from === entry.owner &&
            labels.some((label) => label.step === edge.step && label.event === edge.event) &&
            edge.points.length === 2 &&
            Math.abs(edge.points[0]![1] - edge.points[1]![1]) < 0.001,
        )?.points[0]?.[1]
      : undefined;
    const values = oneLine
      ? [Infinity]
      : simultaneous
        ? [...valueWidths(compact), receiptLook(compact).column / 2]
        : valueWidths(compact);
    const tried = new Set<string>();
    for (const valueWidth of values) {
      const { w, h, cells } = dimensions(
        entry.fields,
        valueWidth,
        simultaneous && receiptBadge,
        compact,
      );
      const shape = JSON.stringify([w, h, cells]);
      if (tried.has(shape)) continue;
      tried.add(shape);
      for (const vertical of entry.fields.length >= 4 ? [false, true] : [true, false])
        for (const sign of [1, -1]) {
          const side = (vertical ? 0 : 2) + Number(sign < 0);
          if (!simultaneous && side > bestSide) continue;
          const span = vertical ? box.w : box.h;
          for (const offset of [0, -span / 4, span / 4, -span * 0.37, span * 0.37]) {
            const start: Point = vertical
              ? [box.cx + offset, box.cy + (sign * box.h) / 2]
              : [box.cx + (sign * box.w) / 2, box.cy + offset];
            const axis = vertical ? 0 : 1;
            const span = vertical ? w : h;
            const anchors = new Set([
              0.5,
              0.24,
              0.76,
              0.1,
              0.9,
              ...rails[axis].flatMap((rail) => [
                (start[axis] - rail - clearance - 0.1) / span,
                (start[axis] - rail + clearance + 0.1 + span) / span,
              ]),
            ]);
            const offsetCost = Math.abs(offset) / 3;
            const orientationCost = Number(vertical === entry.fields.length >= 4) * outset;
            const options = [...anchors].flatMap((anchor) => {
              if (anchor <= 0.06 || anchor >= 0.94) return [];
              const along = start[axis] - span * anchor;
              if (
                limits &&
                (vertical
                  ? along < limits.x || along + w > limits.x + limits.w
                  : along < limits.y || along + h > limits.y + limits.h)
              )
                return [];
              if (
                !outside &&
                panel &&
                (vertical
                  ? along < panel.x + gap || along + w > panel.x + panel.w - gap
                  : along < panel.y + gap || along + h > panel.y + panel.h - gap)
              )
                return [];
              if (vertical ? !outside && (along < left || along + w > right) : along < top)
                return [];
              return [{ along, anchorCost: Math.abs(anchor - 0.5) * gap }];
            });
            if (!options.length) continue;
            for (let length = gap; length <= maxLead; length += gap / 2) {
              if (
                !simultaneous &&
                side === bestSide &&
                length + offsetCost + orientationCost > distance
              )
                break;
              const end: Point = vertical
                ? [start[0], start[1] + sign * length]
                : [start[0] + sign * length, start[1]];
              const fixed = vertical ? end[1] - (sign < 0 ? h : 0) : end[0] - (sign < 0 ? w : 0);
              if (
                limits &&
                (vertical
                  ? fixed < limits.y || fixed + h > limits.y + limits.h
                  : fixed < limits.x || fixed + w > limits.x + limits.w)
              )
                continue;
              if (
                !outside &&
                panel &&
                (vertical
                  ? fixed < panel.y + gap || fixed + h > panel.y + panel.h - gap
                  : fixed < panel.x + gap || fixed + w > panel.x + panel.w - gap)
              )
                continue;
              const leader: [Point, Point] = [start, end];
              if (vertical && fixed < top) continue;
              if (!vertical && !outside && (fixed < left || fixed + w > right)) continue;
              const guarded: Rect = {
                x: Math.min(start[0], end[0]) - 2,
                y: Math.min(start[1], end[1]) - 2,
                w: Math.abs(end[0] - start[0]) + 4,
                h: Math.abs(end[1] - start[1]) + 4,
              };
              if (
                stops.some((r) => r !== box && crossesRect(leader, r, -gap / 4)) ||
                wires.some((wire) => crossesRect(wire, guarded))
              )
                continue;
              const other = vertical ? "y" : "x";
              const extent = vertical ? h : w;
              const closeOnAxis = (r: Rect, distance: number) =>
                r[other] - distance < fixed + extent &&
                fixed - distance < r[other] + (vertical ? r.h : r.w);
              const obstacles = stops.filter((r) => closeOnAxis(r, gap / 3));
              const borders = frames.filter((r) => closeOnAxis(r, gap / 4));
              for (const { along, anchorCost } of options) {
                const x = vertical ? along : fixed;
                const y = vertical ? fixed : along;
                const rect = { x, y, w, h };
                const inside =
                  !panel ||
                  (x >= panel.x + gap &&
                    y >= panel.y + gap &&
                    x + w <= panel.x + panel.w - gap &&
                    y + h <= panel.y + panel.h - gap);
                const cost =
                  length +
                  offsetCost +
                  anchorCost +
                  Math.max(0, left - x) +
                  Math.max(0, x + w - right) +
                  Number(!inside) * outset * 8 +
                  orientationCost +
                  (below !== undefined && y < below ? outset * 4 : 0);
                if (
                  (!simultaneous && side === bestSide && cost >= distance) ||
                  y < top ||
                  (limits &&
                    (x < limits.x ||
                      y < limits.y ||
                      x + w > limits.x + limits.w ||
                      y + h > limits.y + limits.h)) ||
                  (!inside && !outside) ||
                  (!outside && (x < left || x + w > right)) ||
                  obstacles.some((r) => gapBetween(rect, r) < gap / 3) ||
                  borders.some((r) => gapBetween(rect, r) < gap / 4) ||
                  wires.some((wire) => crossesRect(wire, rect, -clearance))
                )
                  continue;
                distance = cost;
                bestSide = side;
                plan = {
                  ...rect,
                  step: entry.step,
                  owner: entry.owner,
                  leader,
                  cells,
                  ...(compact ? { compact: true as const } : {}),
                };
                if (simultaneous)
                  candidates.push({
                    card: plan,
                    cost,
                    side,
                  });
              }
            }
          }
        }
    }
    if (!plan) return;
    if (simultaneous) {
      const positions = new Set<string>();
      const bySide = [0, 0, 0, 0];
      const shortlist = candidates
        .sort((a, b) => a.cost - b.cost)
        .filter(({ card: r, side }) => {
          if (bySide[side]! >= 80) return false;
          const position = [r.x, r.y, r.w, r.h].map((v) => Math.round(v / 4)).join(",");
          if (positions.has(position)) return false;
          positions.add(position);
          bySide[side]!++;
          return true;
        });
      batches.push(shortlist.sort((a, b) => a.side - b.side || a.cost - b.cost));
    } else results.push(plan);
  }
  if (!simultaneous) return results;
  batches.sort((a, b) => a.length - b.length);
  let attempts = 0;
  const fitsTogether = (card: Receipt, r: Receipt) =>
    gapBetween(card, r) >= gap &&
    !crossesRect(card.leader, r, -clearance / 2) &&
    !crossesRect(r.leader, card, -clearance / 2);
  const fit = (remaining: Candidate[][]): boolean => {
    if (!remaining.length) return true;
    const [choices, ...rest] = remaining;
    for (const { card } of choices!) {
      if (++attempts > 25000) return false;
      const next = rest.map((batch) =>
        batch.filter((candidate) => fitsTogether(card, candidate.card)),
      );
      if (next.some((batch) => !batch.length)) continue;
      results.push(card);
      if (fit(next.sort((a, b) => a.length - b.length))) return true;
      results.pop();
    }
    return false;
  };
  return fit(batches) ? results.sort((a, b) => a.step - b.step) : undefined;
}

/** The final numbered captions and routes can move after space has been reserved for the cards. */
export function fitExportReceipts(layout: Layout): Layout {
  const receipts = layout.receipts ?? [];
  if (!receipts.length) return layout;
  const stops = [...layout.boxes, ...layout.labels, ...layout.regions.map(({ header }) => header)];
  const wires = layout.edges.map(({ points }) => points);
  const blocked = new Set(
    receipts.filter(
      (receipt, index) =>
        stops.some((stop) => gapBetween(receipt, stop) <= 0) ||
        wires.some((wire) => crossesRect(wire, receipt)) ||
        receipts.slice(0, index).some((older) => gapBetween(receipt, older) <= 0),
    ),
  );
  if (!blocked.size) return layout;
  const { gap } = receiptLook();
  const top = currentDesign().composition!.architecture.grid.panelHeading + gap;
  const walls = layout.regions.flatMap(({ x, y, w, h }) => [
    { x, y, w, h: 0 },
    { x, y: y + h, w, h: 0 },
    { x, y, w: 0, h },
    { x: x + w, y, w: 0, h },
  ]);
  const fixed = [...stops, ...(layout.imageNumbers ?? []).map(numberBounds)];
  const fitted = receipts.filter((receipt) => !blocked.has(receipt));
  for (const receipt of blocked) {
    const owner = layout.boxes.find(({ id }) => id === receipt.owner);
    if (!owner) continue;
    const avoided = [...fixed, ...fitted];
    const rails = [...avoided, ...walls];
    const clear = gap / 3;
    const { w, h } = receipt;
    const points = wires.flat();
    const xs = new Set([
      receipt.x,
      gap,
      layout.width - w - gap,
      ...rails.flatMap((r) => [r.x - w - gap, r.x + r.w + gap]),
      ...points.flatMap(([x]) => [x - w - gap, x + gap]),
    ]);
    const ys = new Set([
      receipt.y,
      top,
      layout.height - h - gap,
      ...rails.flatMap((r) => [r.y - h - gap, r.y + r.h + gap]),
      ...points.flatMap(([, y]) => [y - h - gap, y + gap]),
    ]);
    let best: Receipt | undefined;
    let cost = Infinity;
    for (const x of xs) {
      if (x < gap || x + w > layout.width - gap) continue;
      for (const y of ys) {
        if (y < top || y + h > layout.height - gap) continue;
        const shift = Math.hypot(x - receipt.x, y - receipt.y);
        if (shift >= cost) continue;
        const card = { ...receipt, x, y };
        if (
          rails.some((r) => gapBetween(card, r) < clear) ||
          wires.some((wire) => crossesRect(wire, card, -clear))
        )
          continue;
        const leader = exportReceiptLeader(owner, card);
        if (avoided.some((r) => r !== owner && crossesRect(leader, r))) continue;
        const reach = Math.hypot(leader[0][0] - leader[1][0], leader[0][1] - leader[1][1]);
        if (shift + reach < cost) {
          cost = shift + reach;
          best = { ...card, leader };
        }
      }
    }
    fitted.push(best ?? receipt);
  }
  return { ...layout, receipts: fitted.sort((a, b) => a.step - b.step) };
}

function exportReceiptLeader(owner: SceneBox, card: Rect): [Point, Point] {
  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));
  const start: Point = [
    clamp(card.x + card.w / 2, owner.x, owner.x + owner.w),
    clamp(card.y + card.h / 2, owner.y, owner.y + owner.h),
  ];
  return [
    start,
    [clamp(start[0], card.x, card.x + card.w), clamp(start[1], card.y, card.y + card.h)],
  ];
}

/** Pack the changed values around already positioned objects without resizing the objects. */
export function withImageReceipts(
  diagram: DiagramModel,
  layout: Layout,
  numbers: ImageNumber[],
): Layout {
  const entries = receiptEntries(diagram, false, diagram.boxes[0]?.id);
  if (!entries.length) return layout;
  const { radius } = currentDesign().composition!.imageNumber;
  const reserved = numbers.map(({ at: [x, y] }) => ({
    x: x - radius,
    y: y - radius,
    w: radius * 2,
    h: radius * 2,
  }));
  if (layout.strip) reserved.push(layout.strip);
  const { gap, outset } = receiptLook();
  const body = new Map(diagram.boxes.flatMap((b) => (b.region ? [[b.id, b.region] as const] : [])));
  const top = currentDesign().composition!.margin * 2;
  for (const extra of [0, outset * 2, outset * 4, outset * 8]) {
    const width = layout.width + extra,
      height = layout.height + extra;
    const bounds = { x: gap, y: top, w: width - gap * 2, h: height - top - gap };
    const receipts = placeReceipts(
      entries,
      layout.boxes,
      layout.edges,
      layout.labels,
      layout.regions,
      body,
      top,
      true,
      true,
      bounds,
      reserved,
      false,
    );
    if (receipts?.length === entries.length)
      return { ...layout, receipts, strip: undefined, width, height };
  }
  return layout;
}

/** Playback shows one receipt at a time, so successive steps can share the same space. */
export function playbackReceipts(
  diagram: DiagramModel,
  layout: Layout,
  limits: Rect,
  lettering: Rect[],
): Receipt[] {
  const entries = receiptEntries(diagram, false, diagram.boxes[0]?.id);
  const body = new Map(diagram.boxes.flatMap((box) => (box.region ? [[box.id, box.region]] : [])));
  return entries.flatMap((entry) => {
    const placed = placeReceipts(
      [entry],
      layout.boxes,
      layout.edges,
      layout.labels,
      layout.regions,
      body,
      limits.y,
      true,
      false,
      limits,
      lettering,
      false,
      false,
      true,
    );
    if (placed?.length) return placed;
    const box = layout.boxes.find((item) => item.id === entry.owner);
    if (!box) return [];
    const unit = currentDesign().type?.unit ?? 1;
    const size = READER_LOOK.parts.stamp.height / unit;
    const x = box.x + box.w - size;
    const y = Math.max(limits.y, box.y - READER_LOOK.parts.stamp.rise / unit);
    return [
      {
        x,
        y,
        w: size,
        h: size,
        step: entry.step,
        owner: entry.owner,
        leader: [
          [x, y],
          [x, y],
        ],
        cells: [],
        compact: true,
        marker: true,
      },
    ];
  });
}
