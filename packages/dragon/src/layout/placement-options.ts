import type { DiagramEvent, DiagramModel } from "../schema";
import type { BoxPlacement } from "./placement";

type Edge = Extract<DiagramEvent, { type: "edge" }>;

export const geometryAsked = (
  diagram: DiagramModel,
  boxes: readonly BoxPlacement[] = diagram.boxes,
) =>
  !!diagram.placement ||
  boxes.some((b) => b.size || b.move) ||
  !!diagram.regions?.some((r) => r.move || r.pad !== undefined || r.parent);

export const edgeOf = (diagram: DiagramModel, s: number, e: number): Edge | undefined => {
  const event = diagram.steps[s]?.events[e];
  return event?.type === "edge" ? event : undefined;
};

/** A caption override never participates in the automatic placement or routing. */
export function withoutPlacementSides(diagram: DiagramModel): DiagramModel {
  if (!diagram.steps.some((s) => s.events.some((e) => e.type === "edge" && e.labelSide)))
    return diagram;
  return {
    ...diagram,
    steps: diagram.steps.map((step) => ({
      ...step,
      events: step.events.map((e) => {
        if (e.type !== "edge" || !e.labelSide) return e;
        const { labelSide: _, ...rest } = e;
        return rest;
      }),
    })),
  };
}
