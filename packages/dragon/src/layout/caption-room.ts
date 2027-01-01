import { LOOK } from "../look/values";
import { FREE_PLACEMENT } from "../look/grid-placement";
import { crossesRect, type Layout, type Rect, type SceneLabel } from "./scene";

/** The caption includes its step number when the reader draws one. */
export const captionRoom = (width: number, unit: number, inset = 0) =>
  width + (2 * FREE_PLACEMENT.labelClearance) / unit + inset;

const overlaps = (a: Rect, b: Rect) =>
  a.x + 1 < b.x + b.w && b.x + 1 < a.x + a.w && a.y + 1 < b.y + b.h && b.y + 1 < a.y + a.h;

export function captionObstructions({
  boxes,
  edges,
  labels,
  regions,
}: Pick<Layout, "boxes" | "edges" | "labels" | "regions">) {
  const ink = (label: SceneLabel): Rect =>
    label.numbered
      ? { ...label, x: label.x + LOOK.label.padX, w: label.w - 2 * LOOK.label.padX }
      : label;
  return labels.flatMap((label, i) => {
    const drawn = ink(label);
    const box = boxes.find((box) => !box.ghost && overlaps(drawn, box));
    const heading = regions.find((region) => overlaps(drawn, region.header));
    const border = regions.find(
      (r) =>
        overlaps(drawn, r) &&
        !(
          drawn.x >= r.x &&
          drawn.x + drawn.w <= r.x + r.w &&
          drawn.y >= r.y &&
          drawn.y + drawn.h <= r.y + r.h
        ),
    );
    const other = labels.slice(i + 1).find((other) => overlaps(drawn, ink(other)));
    const wire = edges.find(
      (edge) =>
        (edge.step !== label.step || edge.event !== label.event) &&
        crossesRect(edge.points, drawn, 1),
    );
    const hits: { label: SceneLabel; obstacle: string; fix: "gap" | "side" | "via" }[] = [];
    if (box) hits.push({ label, obstacle: box.name, fix: "gap" });
    if (heading) hits.push({ label, obstacle: heading.lines.join(" "), fix: "side" });
    if (border) hits.push({ label, obstacle: border.lines.join(" "), fix: "side" });
    if (other) hits.push({ label, obstacle: other.text, fix: "side" });
    if (wire) hits.push({ label, obstacle: `${wire.from} → ${wire.to}`, fix: "via" });
    return hits;
  });
}
