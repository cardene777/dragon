import { drawOverview } from "../render/draw";
import { KIND_FOLDERS } from "../kinds";
import { toModel } from "../model";
import { FREE_PLACEMENT } from "../look/grid-placement";
import { attrs } from "../print-kit";
import type { Diagram } from "../schema";
import type { UserBlocks } from "../user-blocks";
import type { NotationLang } from "../words";
import { edgeOf, geometryAsked } from "./placement-options";
import { intersects } from "./placement";
import { crossesRect, type Layout, type Rect, type SceneEdge } from "./scene";

type Fix = { text: string; diagram: Diagram };
type Target = { from: string; to: string };
type Issue = { id: string; step: number; message: string; target?: Target; fixes: () => Fix[] };
type Caption = NonNullable<Layout["placementInspection"]>["labels"][number];
const sides = ["above", "below", "left", "right"] as const;
const edgeKey = ({ step, event }: { step: number; event: number }) => `${step}:${event}`;
const rect = ({ x, y, w, h }: Rect) => ({ x, y, w, h });
const collides = (a: Rect, b: Rect) =>
  a.x + 1 < b.x + b.w && b.x + 1 < a.x + a.w && a.y + 1 < b.y + b.h && b.y + 1 < a.y + a.h;

function changeEdge(
  diagram: Diagram,
  edge: Pick<SceneEdge, "step" | "event">,
  fields: object,
): Diagram {
  return {
    ...diagram,
    steps: diagram.steps.map((step, s) =>
      s === edge.step
        ? {
            ...step,
            events: step.events.map((event, e) =>
              e === edge.event ? { ...event, ...fields } : event,
            ),
          }
        : step,
    ),
  };
}

function captionFixes(diagram: Diagram, label: Caption): Fix[] {
  return [50, 40, 60, 30, 70, 20, 80, 10, 90].flatMap((along) =>
    sides.map((labelSide) => ({
      text: attrs([
        ["side", labelSide],
        ["along", `${along}%`],
      ]).trim(),
      diagram: changeEdge(diagram, label, { labelSide, along }),
    })),
  );
}

function boxFixes(diagram: Diagram, id: string): Fix[] {
  const field = (["box", "choice", "table"] as const).find((key) =>
    diagram.blocks[key]?.some((box) => box.id === id),
  );
  if (!field) return [];
  return [40, 80, 120].flatMap((distance) =>
    (["right", "down", "left", "up"] as const).map((side) => {
      const move = {
        x: side === "right" ? distance : side === "left" ? -distance : 0,
        y: side === "down" ? distance : side === "up" ? -distance : 0,
      };
      return {
        text: `[move: ${side} ${distance}]`,
        diagram: {
          ...diagram,
          blocks: {
            ...diagram.blocks,
            [field]: diagram.blocks[field]?.map((box) => (box.id === id ? { ...box, move } : box)),
          },
        },
      };
    }),
  );
}

function gapFixes(diagram: Diagram): Fix[] {
  const current = diagram.placement?.gap;
  return [24, 48, 72, 96, 144, 192, 256].map((extra) => {
    const gap = {
      across: (current?.across ?? FREE_PLACEMENT.across) + extra,
      down: (current?.down ?? FREE_PLACEMENT.down) + extra,
    };
    return {
      text: `gap across ${gap.across}, down ${gap.down}`,
      diagram: { ...diagram, placement: { ...diagram.placement, gap } },
    };
  });
}

function issuesOf(layout: Layout, diagram: Diagram, lang: NotationLang): Issue[] {
  const issues: Issue[] = [];
  const { boxes, edges, labels } = layout.placementInspection ?? {
    boxes: layout.boxes.filter((box) => !box.ghost),
    edges: layout.edges,
    labels: layout.labels,
  };
  const model = toModel(diagram);
  const modelBoxes = new Map(model.boxes.map((box) => [box.id, box]));
  const regions = new Map(model.regions?.map((group) => [group.id, group]) ?? []);
  const captionConflicts = new Map(
    layout.placementCaptionConflicts?.map((item) => [edgeKey(item), item.obstacle]),
  );
  const message = (english: string, japanese: string) => (lang === "ja" ? japanese : english);
  const explicit = (label: Caption) => {
    const edge = edgeOf(model, label.step, label.event);
    return !!(edge?.labelSide || edge?.along !== undefined);
  };
  for (const label of labels.filter(
    (label) => explicit(label) || captionConflicts.has(edgeKey(label)),
  )) {
    const obstacle = captionConflicts.get(edgeKey(label));
    const hitBox = boxes.find((box) => intersects(label, box, FREE_PLACEMENT.labelClearance));
    const hitCaption = labels.find((other) => other !== label && collides(label, other));
    const hitLine = edges.find((edge) => crossesRect(edge.points, label, 1));
    const hitHeading = layout.regions.find((group) => collides(label, group.header));
    if (!(obstacle || hitBox || hitCaption || hitLine || hitHeading)) continue;
    const hit =
      obstacle ??
      hitBox?.id ??
      hitCaption?.text ??
      hitHeading?.id ??
      `${hitLine!.from} → ${hitLine!.to}`;
    const source = edgeOf(model, label.step, label.event);
    issues.push({
      id: `caption:${edgeKey(label)}`,
      step: label.step + 1,
      ...(source ? { target: { from: source.from, to: source.to } } : {}),
      message: message(
        `Caption “${label.text}” overlaps ${hit}`,
        `「${label.text}」が ${hit} と重なる`,
      ),
      fixes: () => [...captionFixes(diagram, label), ...(obstacle ? gapFixes(diagram) : [])],
    });
  }
  for (const [i, box] of boxes.entries()) {
    for (const other of boxes.slice(i + 1)) {
      if (!intersects(box, other)) continue;
      issues.push({
        id: `boxes:${box.id}:${other.id}`,
        step: 1,
        message: message(`${box.id} overlaps ${other.id}`, `${box.id} と ${other.id} が重なる`),
        fixes: () => [
          ...boxFixes(diagram, box.id),
          ...boxFixes(diagram, other.id),
          ...gapFixes(diagram),
        ],
      });
    }
    for (const group of layout.regions) {
      let owner = modelBoxes.get(box.id)?.region;
      while (owner && owner !== group.id) owner = regions.get(owner)?.parent;
      if (owner === group.id || !collides(box, group)) continue;
      // A border may wrap an empty cell. Only warn if it actually cuts through the box.
      if (
        box.x >= group.x &&
        box.y >= group.y &&
        box.x + box.w <= group.x + group.w &&
        box.y + box.h <= group.y + group.h
      )
        continue;
      issues.push({
        id: `group:${group.id}:${box.id}`,
        step: 1,
        message: message(
          `Border of ${group.id} crosses ${box.id}`,
          `${group.id} の枠が ${box.id} と重なる`,
        ),
        fixes: () => [...boxFixes(diagram, box.id), ...gapFixes(diagram)],
      });
    }
    for (const edge of edges) {
      if (edge.from === box.id || edge.to === box.id || !crossesRect(edge.points, box, 1)) continue;
      issues.push({
        id: `wire:${edgeKey(edge)}:${box.id}`,
        step: edge.step + 1,
        target: edgeOf(model, edge.step, edge.event) ?? edge,
        message: message(
          `${edge.from} → ${edge.to} crosses ${box.id}`,
          `${edge.from} → ${edge.to} が ${box.id} と重なる`,
        ),
        fixes: () => [
          ...sides.map((side) => ({
            text: `[via: ${side} ${box.id}]`,
            diagram: changeEdge(diagram, edge, { via: { side, box: box.id } }),
          })),
          ...boxFixes(diagram, box.id),
          ...gapFixes(diagram),
        ],
      });
    }
  }
  return issues;
}

export function placementCheck(
  diagram: Diagram,
  lang: NotationLang,
  blocks?: UserBlocks,
  rendered?: Layout,
) {
  const draw = (input: Diagram) => drawOverview(input, { lang, blocks }).layout;
  const layout = rendered ?? draw(diagram);
  const { boxes, edges, labels } = layout.placementInspection ?? layout;
  const coordinates = {
    width: layout.width,
    height: layout.height,
    boxes: boxes.map((box) => ({ id: box.id, ...rect(box) })),
    groups: layout.regions.map((group) => ({
      id: group.id,
      ...rect(group),
      heading: rect(group.header),
    })),
    lines: [...edges, ...layout.paths].map((edge) => ({
      from: edge.from,
      to: edge.to,
      points: edge.points,
      ...("step" in edge ? { step: edge.step + 1, event: edge.event + 1 } : {}),
    })),
    labels: labels.map((label) => ({
      text: label.text,
      step: label.step + 1,
      event: label.event + 1,
      ...rect(label),
    })),
  };
  if (!KIND_FOLDERS[diagram.kind].notation?.placement)
    return { coordinates, issues: [], authored: false };
  const model = toModel(diagram);
  const authored =
    geometryAsked(model, [
      ...model.boxes,
      ...(model.flow?.choices ?? []),
      ...(model.er?.tables ?? []),
    ]) ||
    diagram.steps.some((step) =>
      step.events.some(
        (e) => e.type === "edge" && (e.out || e.in || e.via || e.along !== undefined),
      ),
    );
  if (!authored) return { coordinates, issues: [], authored };
  const issues = issuesOf(layout, diagram, lang);
  const before = new Set(issues.map((issue) => issue.id));
  const tried = new Map<string, ReadonlySet<string> | undefined>();
  return {
    coordinates,
    authored,
    issues: [
      ...issues.map((issue) => {
        const good = issue.fixes().find((fix) => {
          const key = JSON.stringify(fix.diagram);
          if (!tried.has(key)) {
            try {
              tried.set(
                key,
                new Set(issuesOf(draw(fix.diagram), fix.diagram, lang).map(({ id }) => id)),
              );
            } catch {
              tried.set(key, undefined);
            }
          }
          const after = tried.get(key);
          return after && !after.has(issue.id) && [...after].every((id) => before.has(id));
        });
        return {
          step: issue.step,
          message: issue.message,
          ...(issue.target ? { target: issue.target } : {}),
          ...(good ? { fix: good.text } : {}),
        };
      }),
    ],
  };
}
