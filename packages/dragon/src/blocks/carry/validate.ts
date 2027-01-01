import { KIND_FOLDERS } from "../../kinds/index";
import type { Diagram, FieldError, Step } from "../../schema";
import type { NotationLang } from "../../words";
import { ICON_MESSAGES, iconError } from "../icon/read";
import { fits } from "../usable";
import { block, type Carry } from "./block";
import { reading } from "./read";

export function carryErrors(input: unknown, lang: NotationLang): FieldError[] {
  if (!input || typeof input !== "object") return [];
  const diagram = input as Diagram;
  const kind = KIND_FOLDERS[diagram.kind];
  const messages = reading.messages[lang];
  const errors: FieldError[] = [];
  const icon = (carry: Carry | undefined, pointer: string) => {
    if (
      !carry ||
      carry.kind !== "icon" ||
      typeof carry.name !== "string" ||
      carry.name.startsWith("+")
    )
      return;
    const message = iconError(carry.name, ICON_MESSAGES[lang]);
    if (message) errors.push({ pointer: pointer + "/name", message });
  };
  if (diagram.carry) {
    if (kind && !fits(block, kind))
      errors.push({ pointer: "/carry", message: messages.carryHeader });
    icon(diagram.carry, "/carry");
  }
  const boxes = diagram.blocks?.box ?? (input as { boxes?: Diagram["blocks"]["box"] }).boxes;
  const steps = (items: Step[] | undefined, pointer: string) => {
    if (!Array.isArray(items)) return;
    items.forEach((step, i) => {
      if (!Array.isArray(step?.events)) return;
      step.events.forEach((e, j) => {
        if (e?.type !== "edge") return;
        const path = `${pointer}/${i}/events/${j}/carry`;
        icon(e.carry, path);
        const carry = e.carry?.kind === "envelope" ? diagram.carry : e.carry;
        if (
          carry?.kind === "from" &&
          (!Array.isArray(boxes) || !boxes.find((b) => b?.id === e.from)?.icon)
        )
          errors.push({ pointer: path, message: messages.carrySourceIcon(e.from) });
      });
    });
  };
  steps(diagram.steps, "/steps");
  if (Array.isArray(diagram.scenes?.list))
    diagram.scenes.list.forEach((scene, i) => steps(scene?.steps, `/scenes/list/${i}/steps`));
  return errors;
}
