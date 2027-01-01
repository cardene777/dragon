import {
  iconAt,
  measured,
  picture,
  pictureTop,
  prominent,
  px,
  roleOf,
  type PicturePart,
} from "../../blocks/box/picture";
import { PICTURE } from "../../look/picture";
import { READER_LOOK, typography } from "../../look/typography";
import { formatCardAmount } from "../../blocks/card/amount";
import type { Box, DiagramModel } from "../../schema";

export function layout(diagram: DiagramModel) {
  const L = PICTURE.nest;
  const reader = typography() === READER_LOOK.type;
  const margin = px(PICTURE.margin),
    inset = px(L.inset),
    gap = px(L.gap),
    pad = px(PICTURE.pad);
  const children = new Map<string | undefined, Box[]>();
  for (const box of diagram.boxes) {
    const list = children.get(box.parent) ?? [];
    list.push(box);
    children.set(box.parent, list);
  }
  function measure(box: Box): { w: number; h: number } {
    const kids = (children.get(box.id) ?? []).map(measure);
    const header =
      Math.max(measured(box.name, "name"), measured(box.sub, "note")) +
      measured(box.amount, "amount") +
      3 * pad +
      (box.icon ? px(56) : 0);
    return {
      w: Math.max(
        header,
        kids.length ? kids.reduce((n, k) => n + k.w, 0) + 2 * inset + gap * (kids.length - 1) : 0,
      ),
      h: kids.length
        ? px(L.head) + Math.max(...kids.map((k) => k.h)) + gap + pad
        : px(L.leaf) + (box.sub ? px(24) : 0),
    };
  }
  const roots = children.get(undefined) ?? [];
  const w = Math.max(
    px(reader ? READER_LOOK.comparison.nestWidth : PICTURE.width) - 2 * margin,
    ...roots.map((b) => measure(b).w),
  );
  const parts: PicturePart[] = [];
  function put(box: Box, x: number, y: number, width: number, depth = 0): number {
    const { h } = measure(box);
    const kids = children.get(box.id) ?? [];
    const cy = y + (kids.length ? px(L.head) : h) / 2;
    const beat = parts.length;
    const role = roleOf(box);
    const words: PicturePart["words"] = [
      {
        text: box.name,
        x: x + pad + (box.icon ? px(56) : 0),
        cy: cy - (box.sub ? px(10) : 0),
        style: "name",
      },
      ...(box.sub
        ? [
            {
              text: box.sub,
              x: x + pad + (box.icon ? px(56) : 0),
              cy: cy + px(12),
              style: "note",
            } as const,
          ]
        : []),
      ...(box.amount
        ? [
            {
              text: reader ? formatCardAmount(box.amount) : box.amount,
              x: x + width - pad,
              cy,
              style: "amount",
              align: "end",
            } as const,
          ]
        : []),
    ];
    parts.push({
      id: box.id,
      beat,
      box: { x, y, w: width, h },
      role,
      tone: role ? "role" : "sand",
      ...(reader
        ? {
            face: !role
              ? PICTURE.nestFaces[Math.min(depth, PICTURE.nestFaces.length - 1)]
              : prominent(box)
                ? PICTURE.nestFocus
                : undefined,
          }
        : {}),
      weight: reader
        ? prominent(box)
          ? READER_LOOK.parts.box.focus
          : READER_LOOK.parts.box.stroke
        : prominent(box)
          ? PICTURE.primary
          : PICTURE.stroke,
      glyph: iconAt(box, x + pad + px(22), cy),
      words,
    });
    let left = x + inset;
    const sizes = kids.map(measure);
    const flex = kids.length
      ? (width - 2 * inset - gap * (kids.length - 1) - sizes.reduce((n, s) => n + s.w, 0)) /
        kids.length
      : 0;
    kids.forEach((child, i) => {
      const cw = sizes[i]!.w + flex;
      put(child, left, y + px(L.head), cw, depth + 1);
      left += cw + gap;
    });
    return h;
  }
  let y = pictureTop();
  for (const root of roots) y += put(root, margin, y, w) + gap;
  return picture(diagram, w + 2 * margin, y + margin - gap, parts, parts.length);
}
