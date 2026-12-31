import { ringDirection } from "../../blocks/ring/direction";
import type { Diagram, DiagramModel } from "../../schema";

type ShapeInput =
  Pick<Diagram, "blocks" | "cycle" | "steps"> | Pick<DiagramModel, "boxes" | "cycle" | "steps">;

export function prefersCycleGroups(diagram: ShapeInput): boolean {
  const boxes = "blocks" in diagram ? (diagram.blocks.box ?? []) : diagram.boxes;
  if (diagram.steps.length < 2 || diagram.steps.length > 5 || boxes.length < 5) return false;
  const ids = boxes.map(({ id }) => id);
  const owners = new Map<string, number>();
  for (const [step, stage] of diagram.steps.entries()) {
    for (const event of stage.events) {
      if (event.type !== "edge") continue;
      if (ringDirection(ids, event.from, event.to) === "return") return false;
      if (!owners.has(event.from)) owners.set(event.from, step);
    }
  }
  return owners.size > new Set(owners.values()).size;
}

export function cycleShape(diagram: ShapeInput) {
  return diagram.cycle?.shape ?? (prefersCycleGroups(diagram) ? "groups" : "ring");
}
