/** 横長の帯。名前と残高をひとまとまりにして中央に置く */
import { sized, VALUE, type NumberRow } from "../../blocks/box/numbers";
import { operationTile, painted, type Paint } from "../../blocks/box/operation";
import { measured, px, type PicturePart } from "../../blocks/box/picture";
import type { Rect } from "../scene";
import { READER_LOOK } from "../../look/typography";

type Value = NumberRow;
type BandBox = { id: string; name: string; icon?: string; fill?: string; pattern?: string; border?: object };
const paintBand = (box: BandBox, tile: PicturePart, rect: Rect, head: number, paint: Paint) =>
  box.fill || box.pattern || box.border
    ? painted(tile, rect, head, { ...paint, mode: box.fill ? paint.mode : "full" })
    : [tile];

export function barTile(
  box: BandBox,
  rect: Rect,
  values: Value[],
  glyphInset: number,
  paint: Paint,
): PicturePart[] {
  const look = READER_LOOK.parts.box;
  const cy = rect.y + rect.h / 2;
  const iconRoom = box.icon ? px(look.icon + look.gap * 2) : 0;
  const gap = px(22);
  const cells = values.map((row) => ({
    ...row,
    label: measured(row.name, "note") + px(10),
    number: sized(row.value, VALUE),
  }));
  const total =
    iconRoom +
    measured(box.name, "name") +
    cells.reduce((sum, cell) => sum + gap * 2 + cell.label + cell.number, 0);
  const start = rect.x + (rect.w - total) / 2;
  const [tile, ...rest] = operationTile(box, rect, {
    header: 62,
    glyphInset,
    focus: true,
    role: paint.role,
  });
  const move = start - (rect.x + px(look.padding));
  const tileArt: PicturePart = {
      ...tile!,
      wordInk: paint.role,
      glyph: tile!.glyph && { ...tile!.glyph, x: tile!.glyph.x + move },
      words: tile!.words?.map((word) => ({ ...word, x: word.x + move })),
    };
  const out = [...paintBand(box, tileArt, rect, rect.h, paint), ...rest];
  let x = start + iconRoom + measured(box.name, "name") + gap;
  for (const [i, cell] of cells.entries()) {
    out.push(
      {
        id: box.id + "-rule-" + i,
        detailId: box.id,
        beat: 0,
        wire: {
          points: [
            [x, rect.y + px(16)],
            [x, rect.y + rect.h - px(16)],
          ],
          quiet: true,
          width: READER_LOOK.operation.groupStroke,
        },
      },
      {
        id: box.id + "-field-" + i,
        detailId: box.id,
        beat: 0,
        words: [
          { text: cell.name, x: x + gap, cy, style: "note" },
          { text: cell.value, x: x + gap + cell.label, cy, style: "name", size: px(VALUE), replayValues: cell.replayValues },
        ],
      },
    );
    x += gap * 2 + cell.label + cell.number;
  }
  return out;
}

/** 縦長の帯。絵と名前と残高をひとまとまりにして、上下と左右の中央に置く */
export function pillarTile(
  box: BandBox,
  rect: Rect,
  values: Value[],
  paint: Paint,
): PicturePart[] {
  const look = READER_LOOK.parts.box;
  const cx = rect.x + rect.w / 2;
  const row = px(36);
  const icon = box.icon ? px(30) : 0;
  const head = icon + px(32);
  const start = rect.y + (rect.h - head - row * values.length) / 2;
  const [tile] = operationTile(box, rect, { focus: true, role: paint.role });
  const tileArt: PicturePart = {
      ...tile!,
      wordInk: paint.role,
      glyph: tile!.glyph && { ...tile!.glyph, x: cx, y: start + px(look.icon / 2) },
      words: [{ text: box.name, x: cx, cy: start + icon + px(10), style: "name", align: "middle" }],
    };
  const out = paintBand(box, tileArt, rect, head, paint);
  for (const [i, cell] of values.entries()) {
    const at = start + head + row * i;
    const label = measured(cell.name, "note");
    const total = label + px(10) + sized(cell.value, VALUE);
    out.push(
      {
        id: box.id + "-rule-" + i,
        detailId: box.id,
        beat: 0,
        wire: {
          points: [
            [rect.x + px(look.padding), at],
            [rect.x + rect.w - px(look.padding), at],
          ],
          quiet: true,
          width: READER_LOOK.operation.groupStroke,
        },
      },
      {
        id: box.id + "-field-" + i,
        detailId: box.id,
        beat: 0,
        words: [
          { text: cell.name, x: cx - total / 2, cy: at + row / 2, style: "note" },
          {
            text: cell.value,
            x: cx - total / 2 + label + px(10),
            cy: at + row / 2,
            style: "name",
            size: px(VALUE),
            replayValues: cell.replayValues,
          },
        ],
      },
    );
  }
  return out;
}

/** 前の値との差。`+40`か`−0.02`の形 */
export function difference(before: string, after: string, show: (text: string) => string): string {
  const d = Number(after) - Number(before);
  return (d > 0 ? "+" : "−") + show(String(Number(Math.abs(d).toFixed(8))));
}
