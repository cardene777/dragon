import { drawsIcon } from "../../blocks/icon/draw";
import { textBox, textWidth } from "../measure";
import {
  boxColors,
  edgesOf,
  gapBetween,
  type Point,
  type Rect,
  type SceneBox,
} from "../scene";
import {
  CYCLE_CENTER_LOOK as C,
  CYCLE_ELLIPSE_LOOK as E,
  CYCLE_LOOK,
  cycleText,
} from "../../look/cycle";
import { currentDesign } from "../../look/design";
import type { DiagramModel } from "../../schema";
import { cycleRoutes, labelSpot } from "./ellipse";
import { stepOwners } from "./groups";
import type { CycleArc, CycleLayout } from "../../kinds/cycle/layout";

export interface CenterLayout extends CycleLayout {
  shape: "center";
  panel: Rect;
  items: { box: SceneBox; stage?: string; note?: string; label: Point }[];
  resting: string;
  main?: string;
}

const fullCircle = 2 * Math.PI;

export function layoutCenter(diagram: DiagramModel): CenterLayout {
  const unit = currentDesign().type?.unit ?? 1;
  const px = (size: number) => size / unit;
  const name = cycleText(C.name, unit);
  const tagStyle = cycleText(E.tag, unit);
  const colors = boxColors(diagram);
  const moves = edgesOf(diagram);
  const owners = stepOwners(moves);
  const stages = [...owners.values()];
  const hasStages = stages.some((stage, i) => stages.indexOf(stage) !== i);
  const count = diagram.boxes.length;
  const theta = fullCircle / count;
  const dot = px(C.dot);
  const gap = px(E.gap + E.inkReserve);
  const main = diagram.boxes.find((box) => box.main)?.id;
  const details = diagram.boxes.map((box) => ({
    ...box,
    icon: drawsIcon(box.icon) ? box.icon : undefined,
    stage: hasStages ? diagram.steps[owners.get(box.id) ?? 0]?.title : undefined,
  }));
  const panelWidth = Math.max(
    px(C.panel.width),
    ...details.flatMap((box) => [
      textWidth(box.name, cycleText(C.detail, unit)) + px(2 * C.panel.pad),
      textWidth(box.sub ?? "", cycleText(C.note, unit)) + px(2 * C.panel.pad),
      textWidth(box.stage ?? "", cycleText(C.stage, unit)) + px(2 * C.panel.pad),
    ]),
  );
  const panelHeight = px(details.some((box) => box.icon) ? C.panel.height : C.panel.shortHeight);
  let radius = Math.max(
    px(C.radius),
    Math.hypot(panelWidth / 2, panelHeight / 2) + px(E.clearance),
    (dot + gap + px(E.shaft) / 2) / Math.sin(theta / 2),
  );
  const at = (angle: number, r = radius): Point => [r * Math.sin(angle), -r * Math.cos(angle)];
  const centered = (x: number, y: number, w: number, h: number): Rect => ({
    x: x - w / 2,
    y: y - h / 2,
    w,
    h,
  });
  const panel = centered(0, 0, panelWidth, panelHeight);
  const labelOffset = dot + px(C.label.gap);
  const boxesAtRadius = () =>
    details.map((box, i) => {
      const angle = i * theta;
      const [cx, cy] = at(angle);
      const [lx, ly] = at(
        angle,
        radius +
          labelOffset +
          (textWidth(box.name, name) * Math.abs(Math.sin(angle))) / 2 +
          px(C.label.halfHeight) * Math.abs(Math.cos(angle)),
      );
      const label: Point = [lx, ly + px(C.label.baseline)];
      return {
        box: {
          ...box,
          ...centered(cx, cy, 2 * dot, 2 * dot),
          cx,
          cy,
          color: colors.get(box.id) ?? "slate",
        },
        stage: box.stage,
        note: box.sub,
        label,
      };
    });
  let items = boxesAtRadius();
  const bounds = () => items.map(({ box, label }) => textBox(box.name, ...label, name, "middle"));
  let labels = bounds();
  while (
    items.some(
      ({ box }, i) =>
        gapBetween(box, panel) < px(E.clearance) ||
        labels.slice(i + 1).some((label) => gapBetween(label, labels[i]!) < px(E.clearance)),
    )
  ) {
    radius *= 1.12;
    items = boxesAtRadius();
    labels = bounds();
  }
  const trim = 2 * Math.asin((dot + gap) / (2 * radius));
  const arcs: CycleArc[] = items.map(({ box }, i) => {
    const start = i * theta + trim;
    const end = (i + 1) * theta - trim;
    const [x, y] = at(end);
    return {
      from: box.id,
      to: items[(i + 1) % count]!.box.id,
      points: Array.from({ length: CYCLE_LOOK.ring.samples + 1 }, (_, j) =>
        at(start + ((end - start) * j) / CYCLE_LOOK.ring.samples),
      ),
      docks: [at(i * theta), at((i + 1) * theta)],
      roundDocks: true,
      curve: { rx: radius, ry: radius, sweep: 1 },
      head: { x, y, angle: (end * 180) / Math.PI },
    };
  });
  const obstacle: Rect[] = [panel, ...items.map(({ box }) => box), ...labels];
  for (const { step, event, edge } of moves) {
    if (edge.carry.kind !== "tag") continue;
    const arc = arcs.find((a) => a.from === edge.from && a.to === edge.to);
    if (!arc) continue;
    const [x, y] = arc.points[Math.floor(arc.points.length / 2)]!;
    const tag = labelSpot(
      edge.carry.text,
      arc,
      [x / radius, y / radius],
      obstacle,
      arcs,
      tagStyle,
      90,
    );
    (arc.tags ??= []).push({ ...tag, step, event });
    obstacle.push(textBox(tag.text, tag.x, tag.y, tagStyle, "middle"));
  }
  const cx = Math.max(
    px(C.width / 2),
    ...obstacle.map((b) => Math.max(-b.x, b.x + b.w) + px(E.pad)),
  );
  const cy = Math.max(px(C.centerY), px(E.title.y + E.pad) - Math.min(...obstacle.map((b) => b.y)));
  const height = Math.max(
    px(C.height),
    cy + Math.max(...obstacle.map((b) => b.y + b.h)) + px(E.pad),
  );
  const move = ([x, y]: Point): Point => [x + cx, y + cy];
  for (const item of items) {
    const { box } = item;
    [box.x, box.y] = move([box.x, box.y]);
    [box.cx, box.cy] = move([box.cx, box.cy]);
    item.label = move(item.label);
  }
  [panel.x, panel.y] = move([panel.x, panel.y]);
  for (const arc of arcs) {
    arc.points = arc.points.map(move);
    if (arc.docks) arc.docks = [move(arc.docks[0]), move(arc.docks[1])];
    [arc.head.x, arc.head.y] = move([arc.head.x, arc.head.y]);
    for (const tag of arc.tags ?? []) [tag.x, tag.y] = move([tag.x, tag.y]);
  }
  const boxes = items.map(({ box }) => box);
  const edges = cycleRoutes(diagram, boxes, arcs);
  return {
    kind: "cycle",
    shape: "center",
    ownLinks: true,
    reveal: "ordered",
    revealHold: C.change.restLead * 2,
    revealLimit: Math.max(currentDesign().reveal?.orderedLimit ?? 15, 1.3 * edges.length + 1.4),
    width: 2 * cx,
    height,
    boxes,
    arcs,
    edges,
    items,
    panel,
    main,
    resting: main ?? boxes[0]!.id,
    ring: { cx, cy, r: radius },
    centre: { ...panel, rows: [] },
    current: [],
    regions: [],
    lifelines: [],
    labels: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
  };
}
