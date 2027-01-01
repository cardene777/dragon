import { formatCardAmount } from "../../blocks/card/amount";
import {
  iconAt,
  linesAt,
  measured,
  picture,
  pictureTop,
  px,
  type PicturePart,
} from "../../blocks/box/picture";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { Box, DiagramModel } from "../../schema";

/** 外の箱が中の箱を囲む。どの段も、囲む側の左右と下に同じ余白を取る */
export function readerNest(diagram: DiagramModel) {
  const look = READER_LOOK.nest;
  const box = READER_LOOK.parts.box;
  const inset = px(look.inset);
  const gap = px(look.gap);
  const text = px(look.text);
  const children = new Map<string | undefined, Box[]>();
  for (const one of diagram.boxes)
    children.set(one.parent, [...(children.get(one.parent) ?? []), one]);
  const lead = (one: Box) => (one.icon ? px(box.icon + look.iconGap) : 0);
  const headOf = (one: Box) => px(one.sub ? look.noteHead : look.head);
  const valueOf = (one: Box) => (one.amount ? formatCardAmount(one.amount) : "");

  function measure(one: Box): { w: number; h: number } {
    const kids = (children.get(one.id) ?? []).map(measure);
    const words =
      lead(one) +
      Math.max(measured(one.name, "name"), measured(one.sub, "note")) +
      (one.amount ? measured(valueOf(one), "name") + px(look.between) : 0) +
      2 * text;
    return {
      w: Math.max(
        words,
        kids.reduce((sum, kid) => sum + kid.w, 0) + 2 * inset + gap * Math.max(0, kids.length - 1),
      ),
      h: kids.length
        ? headOf(one) + Math.max(...kids.map((kid) => kid.h)) + inset
        : px(one.sub ? look.noteLeaf : look.leaf),
    };
  }

  const roots = children.get(undefined) ?? [];
  const w = Math.max(px(look.width), ...roots.map((one) => measure(one).w));
  const width = Math.max(px(READER_LOOK.width), w + 2 * px(READER_LOOK.padding));
  const parts: PicturePart[] = [];

  function put(one: Box, x: number, y: number, wide: number, high: number) {
    const kids = children.get(one.id) ?? [];
    const cy = y + (kids.length ? headOf(one) : high) / 2;
    const role = paintColorOf(one.color) ?? (one.main ? "blue" : undefined);
    const left = x + text + lead(one);
    parts.push({
      id: one.id,
      beat: parts.length,
      box: { x, y, w: wide, h: high },
      touch: { x, y, w: wide, h: high },
      ...(role
        ? { role, tone: "role" as const }
        : { tone: "paper" as const }),
      weight: one.main ? box.focus : box.stroke,
      glyph: iconAt(one, x + text + px(box.icon / 2), cy),
      words: [
        ...linesAt([one.name], left, cy - (one.sub ? px(look.nameRise) : 0), "name"),
        ...(one.sub ? linesAt([one.sub], left, cy + px(look.noteDrop), "note") : []),
        ...(one.amount ? linesAt([valueOf(one)], x + wide - text, cy, "name", "end") : []),
      ],
    });
    if (!kids.length) return;
    const sizes = kids.map(measure);
    const spare =
      (wide - 2 * inset - gap * (kids.length - 1) - sizes.reduce((sum, kid) => sum + kid.w, 0)) /
      kids.length;
    // 並んだ箱は、中身の多い箱の高さにそろえる
    const tall = high - headOf(one) - inset;
    let at = x + inset;
    kids.forEach((kid, i) => {
      const kidW = sizes[i]!.w + spare;
      put(kid, at, y + headOf(one), kidW, tall);
      at += kidW + gap;
    });
  }

  let y = pictureTop();
  for (const root of roots) {
    const { h } = measure(root);
    put(root, (width - w) / 2, y, w, h);
    y += h + gap;
  }
  return picture(diagram, width, y - gap + px(READER_LOOK.padding), parts, parts.length);
}
