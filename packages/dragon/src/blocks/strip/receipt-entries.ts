import type { DiagramModel } from "../../schema";

export interface ReceiptField {
  name: string;
  value: string;
  tag?: string;
}

export interface Entry {
  step: number;
  owner: string;
  fields: ReceiptField[];
}

function arrival(
  edges: Extract<DiagramModel["steps"][number]["events"][number], { type: "edge" }>[],
) {
  const first = edges[0];
  if (!first) return undefined;
  const bySource = new Map(edges.map((edge) => [edge.from, edge]));
  if (bySource.size !== edges.length) return first.to;
  const visited = new Set([first.from, first.to]);
  let owner = first.to;
  for (let next = bySource.get(owner); next && !visited.has(next.to); next = bySource.get(owner)) {
    owner = next.to;
    visited.add(owner);
  }
  return owner;
}

export function receiptEntries(
  diagram: DiagramModel,
  reservation = false,
  initialOwner?: string,
  includeRepeatedTags = false,
): Entry[] {
  if (!diagram.strip) return [];
  const values = new Map<string, ReceiptField>();
  let previous = initialOwner;
  return diagram.steps.flatMap(({ events }, step) => {
    const edges = events.filter((event) => event.type === "edge");
    const first = reservation
      ? edges
          .filter(
            (edge, i) =>
              !edges.slice(0, i).some((other) => other.from === edge.to && other.to === edge.from),
          )
          .at(-1)
      : edges[0];
    const actions = events.filter((event) => event.type === "action");
    const act = reservation ? actions.at(-1) : actions[0];
    const owner: string | undefined =
      (reservation ? first?.to : arrival(edges)) ?? act?.box ?? previous;
    previous = owner;
    const initial = new Map(values);
    const names = new Set<string>();
    for (const event of events) {
      if (event.type !== "strip") continue;
      names.add(event.field);
      values.set(event.field, {
        name: event.field,
        value: event.value ?? values.get(event.field)?.value ?? "",
        ...(event.tag !== undefined ? { tag: event.tag } : {}),
      });
    }
    const fields = [...names].flatMap((name) => {
      const field = values.get(name)!;
      const old = initial.get(name);
      return field.value !== old?.value ||
        field.tag !== old?.tag ||
        (includeRepeatedTags && field.tag)
        ? [field]
        : [];
    });
    return owner && fields.length ? [{ step, owner, fields }] : [];
  });
}
