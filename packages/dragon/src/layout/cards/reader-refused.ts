/** 断られた操作の赤い箱。理由は箱の幅で折る */
import { linesAt, type PicturePart, px, rowsOf } from "../../blocks/box/picture";
import type { Rect } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { NotationLang } from "../../words";

const inset = () => px(READER_LOOK.parts.box.padding);
const line = () => px(READER_LOOK.type.note * 1.4);
const linesOf = (reason: string, width: number): string[] =>
  rowsOf(reason, "note", width - inset() * 3);

export const refusedHeight = (reason: string, width: number): number =>
  inset() * 1.5 + (1 + linesOf(reason, width).length) * line();

export function refusedTile(
  id: string,
  reason: string,
  frame: Rect,
  lang: NotationLang,
): Omit<PicturePart, "beat"> {
  const first = frame.y + inset() * 0.75;
  return {
    id,
    box: frame,
    role: "rose",
    tone: "role",
    weight: READER_LOOK.parts.box.stroke,
    mark: { type: "fail", x: frame.x + inset() * 1.4, y: first + line() / 2 },
    words: [lang === "ja" ? "断られた" : "Refused", ...linesOf(reason, frame.w)].flatMap((text, n) =>
      linesAt([text], frame.x + inset() * 2.6, first + (n + 0.5) * line(), n ? "note" : "edge"),
    ),
  };
}
