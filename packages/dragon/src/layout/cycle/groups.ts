import {
  boxColors,
  boxWidth,
  edgesOf,
  pathLength,
  shapedSize,
  type Layout,
  type Point,
  type SceneBox,
} from "../scene";
import { currentDesign } from "../../look/design";
import { textWidth } from "../measure";
import { CYCLE_GROUP_LOOK as G } from "../../look/cycle";
import type { DiagramModel } from "../../schema";
export { prefersCycleGroups } from "./shape";

export interface CycleGroupsLayout extends Layout {
  kind: "cycle";
  shape: "groups";
  panels: { box: SceneBox; members: string[] }[];
}

export function stepOwners(moves: ReturnType<typeof edgesOf>): Map<string, number> {
  const owners = new Map<string, number>();
  for (const { step, edge } of moves) if (!owners.has(edge.from)) owners.set(edge.from, step);
  return owners;
}

export function layoutGroups(diagram: DiagramModel): CycleGroupsLayout {
  const design = currentDesign();
  const unit = design.type?.unit ?? 1;
  const px = (value: number) => value / unit;
  const moves = edgesOf(diagram);
  const owners = stepOwners(moves);
  const rows = diagram.steps.map(() => [] as DiagramModel["boxes"]);
  const colors = boxColors(diagram);
  for (const [index, box] of diagram.boxes.entries()) {
    const step = owners.get(box.id) ?? Math.floor((index * rows.length) / diagram.boxes.length);
    rows[step]!.push(box);
  }
  const cardWidth = Math.max(
    G.boxWidth,
    ...diagram.boxes.map((box) =>
      Math.max(boxWidth(diagram, box.id, true) * unit, textWidth(box.name, G.name) + 42),
    ),
  );
  const cardHeight = Math.max(
    G.boxHeight,
    ...diagram.boxes.map((box) => shapedSize(diagram, box.id, px(cardWidth), true).h * unit),
  );
  const pitch = Math.max(G.pitch, cardHeight + G.pitch - G.boxHeight);
  const panelWidth = Math.max(
    G.panelWidth,
    cardWidth + 2 * G.panelInset,
    ...diagram.steps.map((step) => textWidth(step.title, G.heading) + 2 * G.panelInset),
  );
  const bottom = Math.max(
    G.bottom,
    G.top +
      2 * G.panelInset +
      cardHeight +
      (Math.max(...rows.map((row) => row.length)) - 1) * pitch,
  );
  const width = Math.max(
    G.width,
    2 * G.margin + rows.length * panelWidth + (rows.length - 1) * G.gap,
  );
  const gap = (width - 2 * G.margin - rows.length * panelWidth) / Math.max(1, rows.length - 1);
  const center = (G.top + bottom) / 2;
  const boxes: SceneBox[] = [];
  const place = (
    id: string,
    name: string,
    x: number,
    y: number,
    w: number,
    h: number,
  ): SceneBox => ({
    id,
    name,
    color: "slate",
    x: px(x - w / 2),
    y: px(y - h / 2),
    w: px(w),
    h: px(h),
    cx: px(x),
    cy: px(y),
  });
  const panels = rows.map((row, i) => {
    const x = G.margin + panelWidth / 2 + i * (panelWidth + gap);
    for (const [j, box] of row.entries()) {
      const rect = place(
        box.id,
        box.name,
        x,
        center + (j - (row.length - 1) / 2) * pitch,
        cardWidth,
        cardHeight,
      );
      boxes.push({ ...box, ...rect, color: colors.get(box.id) ?? "slate" });
    }
    return {
      box: place(`group-${i}`, diagram.steps[i]!.title, x, center, panelWidth, bottom - G.top),
      members: row.map((box) => box.id),
    };
  });
  const panelOf = new Map(
    panels.flatMap((panel) => panel.members.map((id) => [id, panel.box] as const)),
  );
  const byId = new Map(boxes.map((box) => [box.id, box]));
  const returnY = px(bottom + G.returnGap);
  const edges = moves.map(({ step, event, edge }) => {
    const from = byId.get(edge.from)!,
      to = byId.get(edge.to)!;
    const a = panelOf.get(edge.from)!,
      b = panelOf.get(edge.to)!;
    const bridge = a !== b;
    let points: Point[];
    if (bridge && a.cx > b.cx)
      points = [
        [a.cx, a.y + a.h],
        [a.cx, returnY],
        [b.cx, returnY],
        [b.cx, b.y + b.h],
      ];
    else if (bridge)
      points = [
        [a.x + a.w, a.cy + px(7.5)],
        [b.x, b.cy + px(7.5)],
      ];
    else
      points = [
        [from.cx, from.y + from.h],
        [to.cx, to.y],
      ];
    const length = pathLength(points) * unit;
    return {
      ...edge,
      step,
      event,
      points,
      color: "slate" as const,
      width: bridge ? G.bridge : G.wire,
      ...(bridge
        ? {
            docks: [
              { ...a, id: edge.from },
              { ...b, id: edge.to },
            ],
            revealWeight: Math.max(1, Math.sqrt(length / G.gap)),
          }
        : {}),
    };
  });
  return {
    kind: "cycle",
    shape: "groups",
    panels,
    width: px(width),
    height: px(bottom + G.returnGap + G.height - G.returnY),
    reveal: "serial",
    revealLimit: Math.max(14, moves.length * 1.28 + 1.5),
    revealMaxMove: G.longestBridge,
    boxes,
    edges,
    regions: [],
    lifelines: [],
    labels: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
  };
}
