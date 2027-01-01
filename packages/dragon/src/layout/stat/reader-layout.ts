/** 手書き風の数字のカード。白い箱を同じ幅で並べ、1行に入りきらない時は次の行へ送る */
import {
  picture,
  type PartLayout,
  type PicturePart,
  pictureTop,
  px,
} from "../../blocks/box/picture";
import { tileRow, tilesOf } from "../../blocks/numeric-tile/draw";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";

export function readerStat(diagram: DiagramModel): PartLayout {
  const T = READER_LOOK.totals;
  const tiles = tilesOf(diagram);
  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const gap = px(T.boardGap);
  const lines = Math.max(1, Math.ceil(tiles.length / T.maxColumns));
  const columns = Math.max(1, Math.ceil(tiles.length / lines));
  const parts: PicturePart[] = [];
  let y = pictureTop();
  for (let start = 0; start < tiles.length; start += columns) {
    const row = tiles.slice(start, start + columns);
    const gaps = gap * (row.length - 1);
    // カードが1枚か2枚の時は、横に伸ばしすぎずに真ん中へ寄せる
    const cell = Math.min(px(T.widest), (w - pad * 2 - gaps) / row.length);
    const left = (w - cell * row.length - gaps) / 2;
    const { height, draw } = tileRow(row, cell);
    row.forEach((_, i) => parts.push(...draw(i, left + i * (cell + gap), y, start + i)));
    y += height + gap;
  }
  return picture(diagram, w, y - gap + pad, parts, tiles.length);
}
