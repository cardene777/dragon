import { READER_LOOK } from "../../look/typography";
import { TYPE } from "../../look/values";
import { textWidth } from "../../layout/measure";

export const readerUnit = (px: number) => px / READER_LOOK.type.unit;
const box = READER_LOOK.parts.box;

export function readerBoxSize(name: string, note?: string, minWidth: number = box.minWidth) {
  return {
    w: Math.max(
      readerUnit(minWidth),
      Math.max(textWidth(name, TYPE.boxName), textWidth(note ?? "", TYPE.boxSub)) +
        readerUnit(box.padding * 2),
    ),
    h: readerUnit(note ? box.noteHeight : box.height),
  };
}

export function readerWireGap(caption: number) {
  const wire = READER_LOOK.parts.wire;
  return caption ? caption + readerUnit(wire.labelRoom) : readerUnit(wire.gap);
}
