import { textWidth } from "../../layout/measure";
import { boxLook } from "../../look/design";
import { LOOK, TYPE } from "../../look/values";

export function ghostContent(name: string, note: string | undefined, icon: string | undefined) {
  const G = LOOK.state.ghost;
  const lead = icon === undefined ? 0 : boxLook().icon + G.gap;
  const text = Math.max(textWidth(name, TYPE.boxName), textWidth(note ?? "", TYPE.boxSub));
  const pad = Math.max(G.pad, boxLook().padX);
  return { lead, text, pad, width: lead + text + pad * 2,
    height: Math.max(G.h, icon === undefined ? 0 : boxLook().icon + G.pad * 2) };
}
