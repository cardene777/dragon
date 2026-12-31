import type { Color } from "../color/block";

export const BOX_FILLS = ["none", "head", "all"] as const;
export const BOX_PATTERNS = ["none", "stripes", "dots"] as const;
export const PAINT_COLORS = ["amber", "green", "blue", "violet", "rose", "slate"] as const;
export const NUMBER_PLACES = ["side", "under", "table"] as const;
export type PaintColor = (typeof PAINT_COLORS)[number];

export interface BoxAppearance {
  fill?: (typeof BOX_FILLS)[number];
  pattern?: (typeof BOX_PATTERNS)[number];
  border?: { color?: PaintColor; dashed?: true };
}

export interface PipeNumbers {
  place: (typeof NUMBER_PLACES)[number];
  plus?: PaintColor;
  minus?: PaintColor;
}

export const BOX_PAINT_KEYS = ["fill", "pattern", "border"] as const;
export type PaintKey = (typeof BOX_PAINT_KEYS)[number];

export function borderWords(border: BoxAppearance["border"]): string | undefined {
  return border && [border.color, border.dashed && "dashed"].filter(Boolean).join(" ");
}

export type ColoredBox = BoxAppearance & { color?: Color; icon?: string };
