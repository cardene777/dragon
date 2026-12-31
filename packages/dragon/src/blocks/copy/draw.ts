/**
 * 当て直しの描き方 (#3164、#3347)。
 *
 * 当て直しの線は、元の commit から写しへ点線で引き、写しを積んだ時に出して繰り返す前まで残す。伸ばさずに出す。
 * この file は枝分かれの図を描く部品 (`render/git.ts`) だけが読み、見本帳を開いた時に読む塊に入れない (#3248)。
 */
import { arrowHead, pathOf } from "../../render/parts";
import { asyncDash } from "../edge/draw";
import { currentDesign, readerParts } from "../../look/design";
import { cs } from "../color/draw";
import { partInk } from "../../render/reveal";
import type { LinkLine } from "../commit/draw";

/** 元の commit から写しへの点線 */
export const copyLine: LinkLine = (l, time, ctx) => {
  const { m } = ctx;
  const ink = ctx.settled
    ? "opacity:1"
    : ctx.pagePlayback || ctx.t.reveal
      ? partInk(ctx, time.start, time.end, 0)
      : m.vis(time.start, m.last);
  const d = pathOf(l.points, ctx.corner);
  if (readerParts()) {
    const dash = asyncDash(d, currentDesign().type?.unit ?? 1);
    return `<g class="dg-a" style="${cs(l.color)};${ink}"><path class="dg-git-cp" style="stroke-dasharray:${dash}" d="${d}"/><path class="dg-h-tip" d="${arrowHead(l.points)}"/></g>`;
  }
  return `<g style="${cs(l.color)}"><path class="dg-git-cp dg-a" d="${d}" style="${ink}"/></g>`;
};
