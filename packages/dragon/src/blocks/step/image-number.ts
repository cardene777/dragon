import {
  badgeBlocked,
  besideSameSpot,
  cornerOf,
  crossesRect,
  gapBetween,
  type Layout,
  type Point,
  type Rect,
  type SceneBox,
  type SceneEdge,
  type SceneLabel,
} from "../../layout/scene";
import { currentDesign } from "../../look/design";
import { READER_LOOK } from "../../look/typography";
import { LOOK, TYPE } from "../../look/values";
import { exactWidth } from "../../layout/measure";
import type { DiagramModel } from "../../schema";
import { GRID_PLACEMENT as GRID } from "../../look/grid-placement";
import { wordBoundary } from "../../layout/word-break";
import { receiptEntries } from "../strip/receipt-entries";
import {
  hasStepNumbers,
  type ImageNumber,
  type ImageNumbering,
  numberLook,
} from "./number-artwork";

export {
  drawImageNumber,
  type ImageNumber,
  type ImageNumbering,
  numberLook,
  serialNumbers,
} from "./number-artwork";

export function captionWallClearance(width: number) {
  const design = currentDesign();
  const paint = design.composition!.architecture.grid;
  const unit = design.type?.unit ?? 1;
  const imageRatio = Math.max(1, (width * unit) / numberLook().referenceWidth);
  return (numberLook().captionWallSpace * imageRatio + paint.roomWall / 2 + 1) / unit;
}

export function captionCorridor(
  layout: Layout,
  [a, b]: [Point, Point],
  partial = false,
  single = false,
) {
  const vertical = a[0] === b[0];
  if (!vertical && a[1] !== b[1]) return;
  const axis = vertical ? 1 : 0;
  const boundaries = [
    ...new Set(
      layout.regions.flatMap((r) =>
        vertical
          ? a[0] > r.x && a[0] < r.x + r.w
            ? [r.y, r.y + r.h]
            : []
          : a[1] > r.y && a[1] < r.y + r.h
            ? [r.x, r.x + r.w]
            : [],
      ),
    ),
  ]
    .filter((x) => x > Math.min(a[axis], b[axis]) && x < Math.max(a[axis], b[axis]))
    .sort((x, y) => x - y);
  if (boundaries.length === 2) return [boundaries[0]!, boundaries[1]!] as const;
  if (vertical || !partial) return;
  if (single && boundaries.length === 1) {
    const boundary = boundaries[0]!;
    const low = Math.min(a[0], b[0]);
    const high = Math.max(a[0], b[0]);
    return boundary - low >= high - boundary
      ? ([low, boundary] as const)
      : ([boundary, high] as const);
  }
  const regions = layout.regions
    .filter((r) => a[1] > r.y && a[1] < r.y + r.h)
    .sort((left, right) => left.x - right.x);
  const [lo, hi] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])];
  return regions.slice(1).flatMap((region, i) => {
    const before = regions[i]!;
    const left = before.x + before.w;
    const right = region.x;
    return right > left && hi > left && lo < right && (left >= lo || right <= hi)
      ? [[left, right] as const]
      : [];
  })[0];
}

export function captionTextWidth(label: SceneLabel) {
  const style = label.family === "sans" ? TYPE.labelJa : TYPE.label;
  return Math.max(
    ...(label.wrappedText ?? [label.text]).map((line) => exactWidth(line, style.size)),
  );
}

export function numberedCaptionWidth(label: SceneLabel) {
  const { radius, stroke, captionSpace } = numberLook();
  const unit = currentDesign().type?.unit ?? 1;
  return 2 * radius + stroke + captionSpace / unit + captionTextWidth(label);
}

function twoCaptionLines(label: SceneLabel): SceneLabel | undefined {
  if (label.wrappedText?.length === 2) return label;
  const chars = [...label.text];
  const pairs = chars.flatMap((char, i) =>
    i && chars.slice(i).join("").trim().length > 1 && wordBoundary(chars[i - 1]!, char)
      ? [[chars.slice(0, i).join("").trim(), chars.slice(i).join("").trim()]]
      : [],
  );
  const wrap = pairs
    .filter((lines) => lines.every(Boolean))
    .map((wrappedText) => ({ ...label, wrappedText }))
    .sort((a, b) => numberedCaptionWidth(a) - numberedCaptionWidth(b))[0];
  if (!wrap) return;
  const style = label.family === "sans" ? TYPE.labelJa : TYPE.label;
  return { ...wrap, h: Math.max(wrap.h, style.size * 2.4) };
}

export function minCaptionWidth(text: string, family: SceneLabel["family"]): number {
  const label = {
    text,
    family,
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    step: 0,
    event: 0,
    color: "slate" as const,
  };
  return numberedCaptionWidth(twoCaptionLines(label) ?? label);
}

const segments = (points: Point[]): [Point, Point][] =>
  points.slice(1).map((p, i) => [points[i]!, p]);

const length = ([a, b]: [Point, Point]) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = ([a, b]: [Point, Point], t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

function pointAlongPath(points: Point[], fraction: number): { leg: [Point, Point]; at: Point } {
  const legs = segments(points);
  let remaining = legs.reduce((sum, leg) => sum + length(leg), 0) * fraction;
  for (const leg of legs) {
    const span = length(leg);
    if (remaining <= span && span > 0) return { leg, at: lerp(leg, remaining / span) };
    remaining -= span;
  }
  return { leg: [points[0]!, points[0]!], at: points[0]! };
}

function sectionKey(step: number, points: Point[]) {
  return (
    step +
    ":" +
    [points[0]!, points.at(-1)!]
      .map((p) => p.map((n) => n.toFixed(2)).join(","))
      .sort()
      .join("/")
  );
}

function sharedSections(edges: SceneEdge[]) {
  const counts = new Map<string, number>();
  for (const edge of edges)
    for (const section of edge.sections ?? []) {
      const key = sectionKey(edge.step, section);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  return counts;
}

function trunkOf(edge: SceneEdge, counts: ReadonlyMap<string, number>) {
  return (edge.sections ?? [])
    .map((points) => ({ points, key: sectionKey(edge.step, points) }))
    .filter(({ key }) => (counts.get(key) ?? 0) > 1)
    .sort(
      (a, b) =>
        counts.get(b.key)! - counts.get(a.key)! ||
        length([b.points[0]!, b.points.at(-1)!]) - length([a.points[0]!, a.points.at(-1)!]),
    )[0];
}

export function numberBounds({ at: [x, y] }: ImageNumber): Rect {
  const { radius, stroke } = numberLook();
  const rim = radius + stroke / 2;
  return { x: x - rim, y: y - rim, w: rim * 2, h: rim * 2 };
}

function onBox(box: SceneBox, value: number): ImageNumber {
  const { x, y } = cornerOf(box, value - 1);
  const inset = numberLook().radius / 2;
  return { value, box: box.id, at: [x + inset, y + inset] };
}

function captionCandidate(
  label: SceneLabel,
  leg: [Point, Point],
  t: number,
  side: NonNullable<SceneLabel["side"]>,
): { label: SceneLabel; at: Point; fits: boolean } {
  const design = currentDesign();
  const { radius, stroke, captionSpace } = numberLook();
  const rim = radius + stroke / 2;
  const fontGap = captionSpace / (design.type?.unit ?? 1);
  const grid = design.composition!.architecture.grid;
  const total = numberedCaptionWidth(label);
  const gap = label.captionGap ?? grid.verticalCaptionGap;
  const [x, y] = lerp(leg, t);
  const across = side === "above" || side === "below";
  const left = across ? x - total / 2 : side === "left" ? x - gap - total : x + gap;
  const baseline =
    side === "above"
      ? y - grid.captionGap - label.h / 2
      : side === "below"
        ? y + grid.captionGap + label.h / 2
        : y;
  const extent = across ? total : Math.max(label.h, 2 * rim);
  return {
    label: {
      ...label,
      x: left + 2 * rim + fontGap - LOOK.label.padX,
      y: baseline - label.h / 2,
      w: captionTextWidth(label) + 2 * LOOK.label.padX,
      numbered: true,
      ...(label.side ? { side } : {}),
    },
    at: [left + rim, baseline],
    fits: extent / 2 <= Math.min(t, 1 - t) * length(leg) + 0.01,
  };
}

/** Keep the leg reserved for the caption and center the text within the space without its badge. */
export function unnumberedCaptions(layout: Layout): SceneLabel[] {
  const captions = new Map(
    layout.imageNumbers?.flatMap(({ edge }) =>
      edge?.caption ? [[`${edge.step}:${edge.event}`, edge.leg] as const] : [],
    ),
  );
  const gap = currentDesign().composition!.architecture.grid.verticalCaptionGap;
  return layout.labels.map((label) => {
    const leg = captions.get(`${label.step}:${label.event}`);
    if (!leg) return label;
    const vertical = leg[0][0] === leg[1][0];
    return {
      ...label,
      x: vertical
        ? label.side === "left"
          ? leg[0][0] - gap - label.w + LOOK.label.padX
          : leg[0][0] + gap - LOOK.label.padX
        : label.x - (numberedCaptionWidth(label) - captionTextWidth(label)) / 2,
    };
  });
}

export function placeEdgeNumbers(
  diagram: DiagramModel,
  layout: Layout,
  force = false,
  allowOtherSide = false,
  detailOverview = false,
  preserveRegions?: ReadonlySet<string>,
): { labels: SceneLabel[]; imageNumbers: ImageNumber[] } | undefined {
  const counts = sharedSections(layout.edges);
  const ordered = [...layout.edges].sort((a, b) => a.step - b.step || a.event - b.event);
  const done = new Set<string>();
  const labels: SceneLabel[] = [];
  const imageNumbers: ImageNumber[] = [];
  const entries = new Map<string, SceneLabel>();
  for (const label of layout.labels) entries.set(label.step + ":" + label.event, label);
  const stops = [...layout.boxes, ...layout.regions.map((region) => region.header)];
  const receipts = layout.receipts ?? [];
  const unit = currentDesign().type?.unit ?? 1;
  const glowClearance = detailOverview
    ? GRID.caption.litWire / Math.min(unit, READER_LOOK.width / layout.width)
    : 0;
  const compact = layout.readerTypography === true;
  const membership = new Map(diagram.boxes.map((box) => [box.id, box.region]));
  const stamp = READER_LOOK.parts.stamp;
  const stamps = compact
    ? receiptEntries(diagram, false, diagram.boxes[0]?.id).flatMap((entry) => {
        const box = layout.boxes.find((box) => box.id === entry.owner);
        if (!box) return [];
        const tag = [...entry.fields].reverse().find((field) => field.tag)?.tag ?? "";
        const w = Math.max(stamp.height, [...tag].length * stamp.type + 2 * stamp.padding) / unit;
        return [
          { x: box.x + box.w - w * 0.8, y: box.y - stamp.rise / unit, w, h: stamp.height / unit },
        ];
      })
    : [];
  const walls = layout.regions.flatMap<Point[]>(
    ({ x, y, w, h, walls }) =>
      walls ?? [
        [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
          [x, y],
        ],
      ],
  );
  const clearance = numberLook().wireSpace / (currentDesign().type?.unit ?? 1);
  const labelBox = ({ x, y, w, h }: SceneLabel): Rect => ({
    x: x + LOOK.label.padX,
    y,
    w: w - 2 * LOOK.label.padX,
    h,
  });
  const free = (shape: Rect, wires: SceneEdge[]) =>
    [shape.x, shape.y, layout.width - shape.x - shape.w, layout.height - shape.y - shape.h].every(
      (n) => n >= 0,
    ) &&
    [...stops, ...labels.map(labelBox), ...imageNumbers.map(numberBounds)].every(
      (stop) => gapBetween(stop, shape) >= 2,
    ) &&
    stamps.every((stamp) => gapBetween(stamp, shape) >= GRID.caption.stamp / unit) &&
    walls.every(
      (line) =>
        !crossesRect(
          line,
          shape,
          -(compact ? GRID.caption.wall / unit : captionWallClearance(layout.width)),
        ),
    ) &&
    wires.every((wire) => !crossesRect(wire.points, shape, -clearance));
  for (const edge of ordered) {
    const trunk = trunkOf(edge, counts);
    if (trunk && done.has(trunk.key)) continue;
    if (trunk) done.add(trunk.key);
    const related = trunk ? ordered.filter((e) => trunkOf(e, counts)?.key === trunk.key) : [edge];
    const labelled = related.find((e) => entries.has(e.step + ":" + e.event)) ?? edge;
    const label = entries.get(labelled.step + ":" + labelled.event);
    const points = trunk?.points ?? edge.points;
    const metadata = (leg: [Point, Point], caption: boolean) => ({
      step: labelled.step,
      event: labelled.event,
      leg,
      caption,
    });
    if (!label) {
      const wires = ordered.filter((wire) => !related.includes(wire));
      const numberAt = (fraction: number): ImageNumber => {
        const { at, leg } = pointAlongPath(points, fraction);
        return { value: edge.step + 1, at, onWire: true, edge: metadata(leg, false) };
      };
      const middle = numberAt(0.5);
      if (free(numberBounds(middle), wires)) {
        imageNumbers.push(middle);
        continue;
      }
      if (!force) return;
      const nearby = [0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7]
        .map(numberAt)
        .find((number) => free(numberBounds(number), wires));
      imageNumbers.push(nearby ?? middle);
      continue;
    }
    if (edge.from === edge.to) {
      const x = label.x + label.w / 2;
      const y = Math.max(...points.map((point) => point[1]));
      const half = numberedCaptionWidth(label) / 2;
      const leg: [Point, Point] = [
        [x - half, y],
        [x + half, y],
      ];
      const placed = captionCandidate(label, leg, 0.5, "below");
      const number = { value: edge.step + 1, at: placed.at, edge: metadata(leg, true) };
      if (
        !force &&
        (!free(numberBounds(number), ordered) || !free(labelBox(placed.label), ordered))
      )
        return;
      labels.push(placed.label);
      imageNumbers.push(number);
      continue;
    }
    const candidates = segments(points).sort((a, b) => {
      const score = (leg: [Point, Point]) => {
        const [x, y] = lerp(leg, 0.5);
        const vertical = leg[0][0] === leg[1][0];
        const normal = vertical
          ? Math.min(Math.abs(label.x - x), Math.abs(label.x + label.w - x))
          : Math.abs(label.y + label.h - y);
        return normal;
      };
      return score(a) - score(b) || length(b) - length(a);
    });
    const region = membership.get(edge.from);
    const panel =
      region && preserveRegions?.has(region) && membership.get(edge.to) === region
        ? layout.regions.find(({ id }) => id === region)
        : undefined;
    const ink = labelBox(label);
    const overflowsPanel =
      panel &&
      ink.x < panel.x + panel.w &&
      ink.x + ink.w >= panel.x + panel.w &&
      ink.y >= panel.y &&
      ink.y + ink.h <= panel.y + panel.h;
    const inside = (shape: Rect) => {
      if (!panel || !overflowsPanel) return true;
      const gap = GRID.caption.wall / unit;
      return (
        shape.x >= panel.x + gap &&
        shape.x + shape.w <= panel.x + panel.w - gap &&
        shape.y >= panel.y + gap &&
        shape.y + shape.h <= panel.y + panel.h - gap
      );
    };
    const options = candidates.flatMap((leg) => {
      const vertical = leg[0][0] === leg[1][0];
      const axis = vertical ? 1 : 0;
      const side: NonNullable<SceneLabel["side"]> = vertical
        ? label.side === "left" || label.side === "right"
          ? label.side
          : "right"
        : label.side === "below"
          ? "below"
          : "above";
      const corridor =
        points.length === 2 || compact ? captionCorridor(layout, leg, compact) : undefined;
      const fractions = [0.5, 0.38, 0.62, 0.26, 0.74, 0.15, 0.85];
      const positions = corridor
        ? [((corridor[0] + corridor[1]) / 2 - leg[0][axis]) / (leg[1][axis] - leg[0][axis])]
        : fractions;
      if (corridor && vertical && overflowsPanel && receipts.length) {
        positions.push(
          ...fractions.filter((t) => {
            const along = lerp(leg, t)[axis];
            return along >= corridor[0] && along <= corridor[1];
          }),
        );
      }
      const peer =
        compact && layout.edges.some((peer) => peer.from === edge.to && peer.to === edge.from);
      const opposite = { left: "right", right: "left", above: "below", below: "above" } as const;
      const source = diagram.steps[labelled.step]?.events[labelled.event];
      const requested = source?.type === "edge" ? source.labelSide : undefined;
      const sides =
        (compact || allowOtherSide) &&
        !peer &&
        (detailOverview || requested !== side || overflowsPanel)
          ? [side, opposite[side]]
          : [side];
      const wrapped = compact ? twoCaptionLines(label) : undefined;
      const variants =
        !allowOtherSide && wrapped && label.wrappedText?.length !== 2 ? [label, wrapped] : [label];
      // Across a full-width band, use the free side of a direct vertical connection first.
      const preferFullLine =
        allowOtherSide &&
        compact &&
        vertical &&
        points.length === 2 &&
        !peer &&
        membership.get(edge.to) === region &&
        diagram.boxes.some((box) => !box.region) &&
        layout.regions.some(
          (band) => band.id === region && band.w >= layout.width - (2 * GRID.stage.padding) / unit,
        );
      const choices =
        preferFullLine && label.wrappedText
          ? [{ ...label, wrappedText: undefined, h: LOOK.label.h }, label].flatMap((variant) =>
              sides.map((side) => ({ side, variant })),
            )
          : sides.flatMap((side) => variants.map((variant) => ({ side, variant })));
      return choices.flatMap(({ side, variant }) =>
        positions.map((t) => {
          const preferred =
            allowOtherSide && side !== "above" && side !== "right" ? { ...variant, side } : variant;
          const placed = captionCandidate(
            vertical && glowClearance
              ? {
                  ...preferred,
                  captionGap: Math.max(
                    glowClearance,
                    preferred.captionGap ??
                      currentDesign().composition!.architecture.grid.verticalCaptionGap,
                  ),
                }
              : preferred,
            leg,
            t,
            side,
          );
          const inCorridor =
            !compact ||
            !corridor ||
            vertical ||
            numberedCaptionWidth(variant) + (2 * GRID.caption.corridor) / unit <=
              corridor[1] - corridor[0] + 0.01;
          return {
            ...placed,
            fits: corridor && compact && !vertical ? inCorridor : placed.fits && inCorridor,
            number: { value: edge.step + 1, at: placed.at, edge: metadata(leg, true) },
          };
        }),
      );
    });
    const fitting = overflowsPanel
      ? options.filter(
          ({ label: moved, number }) => inside(labelBox(moved)) && inside(numberBounds(number)),
        )
      : options;
    const conflicts = (shape: Rect) =>
      walls.filter((wall) => crossesRect(wall, shape, -GRID.caption.wall / unit)).length +
      stops.filter((stop) => gapBetween(stop, shape) < 2).length +
      stamps.filter((stamp) => gapBetween(stamp, shape) < GRID.caption.stamp / unit).length +
      ordered.filter((wire) => crossesRect(wire.points, shape, -clearance)).length +
      labels.filter((entry) => gapBetween(labelBox(entry), shape) < 2).length +
      imageNumbers.filter((number) => gapBetween(numberBounds(number), shape) < 2).length;
    const score = ({ fits, number, label: moved }: (typeof options)[number]) =>
      conflicts(numberBounds(number)) + conflicts(labelBox(moved)) + (fits ? 0 : 0.1);
    const clear = ({ fits, number, label: moved }: (typeof options)[number]) =>
      fits && free(numberBounds(number), ordered) && free(labelBox(moved), ordered);
    const leavesReceipts =
      overflowsPanel &&
      receipts.length &&
      fitting.find(
        (candidate) =>
          clear(candidate) &&
          receipts.every(
            (receipt) =>
              gapBetween(receipt, candidate.label) > 0 &&
              gapBetween(receipt, numberBounds(candidate.number)) > 0,
          ),
      );
    const prior = allowOtherSide
      ? layout.imageNumbers?.find(
          ({ edge: previous }) =>
            previous?.caption &&
            previous.step === labelled.step &&
            previous.event === labelled.event &&
            candidates.some((leg) => leg.every((p, i) => length([p, previous.leg[i]!]) < 0.01)),
        )
      : undefined;
    const unwrapped =
      allowOtherSide &&
      label.wrappedText &&
      fitting.find((candidate) => !candidate.label.wrappedText && clear(candidate));
    const priorX = prior?.edge?.leg[0][0];
    const priorGap =
      prior && priorX !== undefined && priorX === prior.edge?.leg[1][0]
        ? Math.max(numberBounds(prior).x - priorX, priorX - labelBox(label).x - labelBox(label).w)
        : Infinity;
    const choice =
      unwrapped ||
      (prior &&
      priorGap >= glowClearance &&
      (!overflowsPanel || (inside(numberBounds(prior)) && inside(labelBox(label)))) &&
      free(numberBounds(prior), ordered) &&
      free(labelBox(label), ordered)
        ? { label, number: prior }
        : undefined) ||
      leavesReceipts ||
      fitting.find(clear) ||
      (force && !overflowsPanel ? options.sort((a, b) => score(a) - score(b))[0] : undefined);
    if (!choice) return;
    const leg = choice.number.edge?.leg;
    if (detailOverview && leg && leg[0][1] === leg[1][1]) {
      const bounds = numberBounds(choice.number);
      const direction = Math.sign(leg[0][1] - choice.number.at[1]);
      const clearance = (GRID.caption.numberWall + GRID.caption.wallStroke) / unit;
      let shift = 0;
      for (const { x, y, w, h } of layout.regions) {
        if (bounds.x + bounds.w <= x || bounds.x >= x + w) continue;
        for (const wallY of [y, y + h]) {
          const gap = direction < 0 ? wallY - bounds.y - bounds.h : bounds.y - wallY;
          if (gap >= 0 && gap < clearance) shift = Math.max(shift, clearance - gap);
        }
      }
      choice.label = { ...choice.label, y: choice.label.y + direction * shift };
      choice.number = {
        ...choice.number,
        at: [choice.number.at[0], choice.number.at[1] + direction * shift],
      };
    }
    labels.push(choice.label);
    imageNumbers.push(choice.number);
  }
  const corners: ImageNumber[] = [];
  let previous: string | undefined;
  for (const [i, step] of diagram.steps.entries()) {
    const edge = step.events.find((event) => event.type === "edge");
    const action = step.events.find((event) => event.type === "action");
    const owner: string | undefined = edge?.to ?? action?.box ?? previous;
    previous = owner;
    if (edge) continue;
    const target = layout.boxes.find((box) => box.id === owner);
    if (target) corners.push({ ...onBox(target, i + 1), exact: true });
  }
  const blocked = badgeBlocked(layout, imageNumbers.map(numberBounds));
  const spaced = besideSameSpot(
    corners.map(({ at: [x, y], value }) => ({ x, y, step: value - 1, color: "slate" })),
    blocked,
  );
  imageNumbers.push(
    ...corners.map((number, i) => ({ ...number, at: [spaced[i]!.x, spaced[i]!.y] as Point })),
  );
  imageNumbers.sort((a, b) => a.value - b.value);
  return { labels, imageNumbers };
}

function reseatWireNumbers(layout: Layout, numbers: ImageNumber[]): ImageNumber[] {
  const { radius, stroke } = numberLook();
  const clearance = radius + stroke / 2 + 2;
  const fixed = numbers.filter((number) => !number.onWire);
  const stops: Rect[] = [
    ...layout.boxes,
    ...layout.labels,
    ...layout.regions.map(({ header }) => header),
    ...(layout.receipts ?? []),
    ...fixed.map(numberBounds),
  ];
  const clear = (bounds: Rect) => stops.every((stop) => gapBetween(stop, bounds) >= 2 - 0.001);
  const moved = new Map<ImageNumber, ImageNumber>();
  const wireOf = ({ edge: at }: ImageNumber) =>
    at && layout.edges.find((edge) => edge.step === at.step && edge.event === at.event);
  // 既に自分の線の上に在り、何にも触れていない番号は動かさない
  for (const number of numbers) {
    const edge = number.onWire ? wireOf(number) : undefined;
    if (!edge || !clear(numberBounds(number))) continue;
    const seated = segments(edge.points).some(([a, b]) => {
      const axis = a[0] === b[0] ? 1 : 0;
      return (
        Math.abs(number.at[1 - axis]! - a[1 - axis]!) < 0.01 &&
        Math.abs(number.at[1 - axis]! - b[1 - axis]!) < 0.01 &&
        number.at[axis]! >= Math.min(a[axis], b[axis]) + clearance &&
        number.at[axis]! <= Math.max(a[axis], b[axis]) - clearance
      );
    });
    if (!seated) continue;
    moved.set(number, number);
    stops.push(numberBounds(number));
  }
  for (const number of numbers) {
    if (!number.onWire || !number.edge || moved.has(number)) continue;
    const edge = wireOf(number);
    if (!edge) continue;
    const legs = segments(edge.points).sort((a, b) => length(b) - length(a));
    for (const leg of legs) {
      const [a, b] = leg;
      const axis = a[0] === b[0] ? 1 : 0;
      if (a[1 - axis] !== b[1 - axis] || length(leg) < 2 * clearance) continue;
      const midpoint = (a[axis] + b[axis]) / 2;
      const low = Math.min(a[axis], b[axis]) + clearance;
      const high = Math.max(a[axis], b[axis]) - clearance;
      const positions = [midpoint, low, high];
      for (const stop of stops) {
        const [start, end] = axis === 0 ? [stop.x, stop.x + stop.w] : [stop.y, stop.y + stop.h];
        positions.push(start - clearance, end + clearance);
      }
      positions.sort((x, y) => Math.abs(x - midpoint) - Math.abs(y - midpoint));
      const at = positions
        .filter((position) => position >= low && position <= high)
        .map((position) => lerp(leg, (position - a[axis]) / (b[axis] - a[axis])))
        .find((at) => clear(numberBounds({ ...number, at })));
      if (!at) continue;
      const placed = { ...number, at, edge: { ...number.edge, leg } };
      moved.set(number, placed);
      stops.push(numberBounds(placed));
      break;
    }
  }
  return numbers.flatMap((number) => (number.onWire ? (moved.get(number) ?? []) : number));
}

export function imageNumbers(
  diagram: DiagramModel,
  layout: Layout,
  mode: ImageNumbering,
): ImageNumber[] {
  if (mode === "edge-step") {
    if (!hasStepNumbers(diagram)) return [];
    const numbers = layout.imageNumbers ?? placeEdgeNumbers(diagram, layout, true)?.imageNumbers;
    return numbers ? reseatWireNumbers(layout, numbers) : [];
  }
  const boxes = new Map(layout.boxes.map((box) => [box.id, box]));
  return diagram.boxes.flatMap(({ id }, i) => {
    const box = boxes.get(id);
    return box ? [onBox(box, i + 1)] : [];
  });
}
