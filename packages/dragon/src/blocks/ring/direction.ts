import type { DiagramModel } from "../../schema";

/** The wrap from the final task to the first belongs to the ordinary loop. */
export function ringDirection(
  ids: readonly string[],
  from: string,
  to: string,
): "next" | "return" | "invalid" {
  const a = ids.indexOf(from),
    b = ids.indexOf(to);
  if (a < 0 || b < 0 || a === b) return "invalid";
  if ((a + 1) % ids.length === b) return "next";
  return b < a ? "return" : "invalid";
}

export function hasRingReturns(diagram: DiagramModel): boolean {
  const ids = diagram.boxes.map(({ id }) => id);
  return diagram.steps.some((step) => step.events.some((event) =>
    event.type === "edge" && ringDirection(ids, event.from, event.to) === "return",
  ));
}
