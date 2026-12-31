import type { Rect } from "../../layout/scene";
import { READER_LOOK } from "../../look/typography";
import type { ColorKey } from "../../look/values";
import { painted } from "./operation";
import { iconAt, linesAt, measured, px, type PaperWord, type PicturePart } from "./picture";

export interface PanelItem {
  id: string;
  name: string;
  /** 見出しの右の端に置く、数や持ち主の名前 */
  side?: string;
  icon?: string;
}

const lead = (item: Pick<PanelItem, "icon">) =>
  item.icon ? px(READER_LOOK.parts.box.icon + READER_LOOK.panel.iconGap) : 0;

/** 見出しの字が収まる幅 */
export const panelRoom = (item: PanelItem): number =>
  lead(item) +
  measured(item.name, "name") +
  (item.side ? measured(item.side, "note") + px(READER_LOOK.panel.sideGap) : 0) +
  px(READER_LOOK.panel.inset * 2);

/**
 * 中に物を並べる箱。白い紙の上の端に、名前の段の色の帯を敷く。
 * 色を書かない箱の帯は砂色で描く
 */
export function panel(
  item: PanelItem,
  rect: Rect,
  options: { role?: ColorKey; beat?: number; side?: Partial<PaperWord> } = {},
): PicturePart[] {
  const look = READER_LOOK.panel;
  const beat = options.beat ?? 0;
  const inset = px(look.inset);
  const head = px(look.head);
  const cy = rect.y + head / 2;
  const tile: PicturePart = {
    id: item.id,
    beat,
    box: rect,
    touch: rect,
    tone: "paper",
    weight: READER_LOOK.parts.box.stroke,
    glyph: iconAt(item, rect.x + inset + px(READER_LOOK.parts.box.icon / 2), cy),
    words: [
      ...linesAt([item.name], rect.x + inset + lead(item), cy, "name"),
      ...(item.side
        ? linesAt([item.side], rect.x + rect.w - inset, cy, "note", "end").map((word) => ({
            ...word,
            ...options.side,
          }))
        : []),
    ],
  };
  const [face, band, ...rest] = painted(tile, rect, head, { role: options.role, mode: "head" });
  return [
    { ...face!, weight: tile.weight },
    band!,
    {
      id: item.id + "-rule",
      detailId: item.id,
      beat,
      wire: {
        points: [
          [rect.x, rect.y + head],
          [rect.x + rect.w, rect.y + head],
        ],
        quiet: true,
        width: READER_LOOK.operation.groupStroke,
      },
    },
    ...rest,
  ];
}
