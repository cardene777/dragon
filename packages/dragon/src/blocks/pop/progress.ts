import { receiptEntries } from "../strip/receipt-entries";
import type { DiagramModel } from "../../schema";
import { derivedBody } from "../../short-form";

export type DetailTarget =
  | { kind: "box"; id: string }
  | { kind: "group"; id: string }
  | { kind: "edge"; step: number; event: number };

export function sentences(text: string) {
  const output: string[] = [];
  let start = 0,
    depth = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === "(" || char === "（") depth++;
    if (char === ")" || char === "）") depth = Math.max(0, depth - 1);
    if (
      !depth &&
      (char === "。" || (char === "." && (i === text.length - 1 || /\s/u.test(text[i + 1]!))))
    ) {
      const sentence = text.slice(start, i + 1).trim();
      if (sentence) output.push(sentence);
      start = i + 1;
    }
  }
  const rest = text.slice(start).trim();
  if (rest) output.push(rest);
  return output;
}

export function progress(diagram: DiagramModel, target: DetailTarget, includeState = false) {
  const finalField = diagram.strip?.fields.at(-1);
  if (target.kind === "group" || (!finalField && !includeState)) return [];
  const about = new Map(diagram.about?.map(({ id, text }) => [id, text]));
  const names = new Map(diagram.boxes.map(({ id, name }) => [id, name]));
  const ownNote = target.kind === "box" ? diagram.boxes.find((box) => box.id === target.id)?.sub : undefined;
  const entries = new Map(
    receiptEntries(diagram, false, diagram.boxes[0]?.id).map((entry) => [entry.step, entry]),
  );
  return diagram.steps.flatMap((stage, step) => {
    const edges = stage.events.filter((e) => e.type === "edge");
    const connected =
      target.kind === "box" ? edges.filter((e) => e.from === target.id || e.to === target.id) : [];
    const named = new Set(stage.events.flatMap((e) => ("box" in e ? [e.box] : [])));
    const namedOnly =
      target.kind === "box" && edges.length === 0 && named.size === 1 && named.has(target.id);
    const entry = entries.get(step);
    const state =
      includeState && target.kind === "box"
        ? stage.events.flatMap((event) =>
            event.type === "swap" && event.box === target.id && event.text !== ownNote ? [event.text] : [],
          )
        : [];
    if (!entry && !namedOnly && !state.length) return [];
    const { owner, fields } = entry ?? { owner: undefined, fields: [] };
    const here =
      target.kind === "edge"
        ? step === target.step
        : connected.length > 0 || owner === target.id || namedOnly || state.length > 0;
    const single = connected[0];
    const line = single && about.get(single.from + "->" + single.to);
    const generated = derivedBody(stage.events, (id) => names.get(id) ?? id)?.join("\n");
    const say = stage.body === generated ? undefined : stage.body;
    const text =
      !here || target.kind === "edge"
        ? ""
        : (sentences((connected.length === 1 ? line : say) ?? "")[0] ?? "");
    const last = fields.find((field) => field.name === finalField);
    const status = last ?? (fields.length < 3 ? fields[0] : undefined);
    return [
      {
        step,
        title: stage.title,
        here,
        text,
        state,
        status,
        labelStatus: status !== undefined && status !== last,
        values:
          here && (target.kind === "edge" || owner === target.id)
            ? fields.filter((field) => field !== status)
            : [],
      },
    ];
  });
}
