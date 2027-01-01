/**
 * 手書き風の木の箱と線の描き方。
 *
 * 線は分かれ目で切った切れごとに描き、通る線を `data-links` で持つ。押した時に、通る線の所だけが光る。
 * 分かれ目には線と同じ太さの丸を置き、角の欠けを埋める。
 */
import type { TreePlaced } from "../../kinds/tree/layout";
import type { TreeArt } from "../../layout/tree/reader-layout";
import { currentDesign } from "../../look/design";
import { READER_LOOK } from "../../look/typography";
import type { ColorKey } from "../../look/values";
import { ALWAYS } from "../../render/ink";
import { type Ctx, esc, pathOf, r1 } from "../../render/parts";
import { readerUnit as px } from "../box/reader";
import { cs } from "../color/draw";
import { glyph } from "../icon/draw";
import { outline, text } from "../table/draw";

export function readerTreeBox(n: TreePlaced): (ctx: Ctx) => string {
  const { icon, texts, tone } = n.reader!;
  return (ctx) => {
    const frame = { name: n.name ?? n.id, rect: { x: n.x, y: n.y, w: n.w, h: n.h } };
    const scale = icon
      ? (currentDesign().box.iconScale * icon.size) / READER_LOOK.parts.box.icon
      : 0;
    return [
      outline(ctx.corner, n, "dg-st dg-tree-box", ` data-tone="${tone}"`),
      icon ? glyph(icon.name, icon.x, icon.y, scale) : "",
      ...texts.map(({ text: value, x, y, style, word }) =>
        text(ctx, `dg-tree-w dg-tree-${word}-w`, x, y, value, style, frame, ALWAYS, "middle"),
      ),
    ].join("");
  };
}

const attr = (pairs: readonly string[], color: ColorKey): string =>
  ` data-links="${esc(JSON.stringify(pairs))}" data-link-color="${color}" style="${cs(color)}"`;

export function readerTreeWires({ pieces, joints }: Pick<TreeArt, "pieces" | "joints">, ctx: Ctx) {
  const wires = pieces.map(
    ({ points, pairs, color, width }) =>
      `<g${attr(pairs, color)}><path class="dg-h-wire" style="stroke-width:${r1(px(width))};stroke-linecap:butt" d="${pathOf(points, ctx.corner)}"/></g>`,
  );
  const dots = joints.map(
    ({ at, pairs, color, r }) =>
      `<g${attr(pairs, color)}><circle data-fork="" cx="${r1(at[0])}" cy="${r1(at[1])}" r="${r1(r)}"/></g>`,
  );
  return `<g data-wire-layer="">${wires.join("")}${dots.join("")}</g>`;
}
