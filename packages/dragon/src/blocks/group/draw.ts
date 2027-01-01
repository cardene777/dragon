import { GRID_PLACEMENT } from "../../look/grid-placement";
/**
 * 区画の描き方 (#3345)。
 *
 * 区画は場所か系統を表す横の帯で、名前を左上に絵柄と 2 行まで置き、その下に添え書きを置く。
 */
import type { SceneRegion } from "../../layout/scene";
import { currentDesign } from "../../look/design";
import { type Corner, LOOK, TYPE } from "../../look/values";
import { textWidth } from "../../layout/measure";
import { frameShape, partRadius } from "../../render/corner";
import type { Ink } from "../../render/ink";
import { nodeAttr, pathOf, r1, write } from "../../render/parts";
import { cs } from "../color/draw";
import { drawsIcon, glyph } from "../icon/draw";

/** 区画を描く。`corner` は色味の角の形で、角を落とす色味では帯の右上と左下を落とし、絵柄の枠を丸めない (#3344) */
export function band(region: SceneRegion, ink: Ink[], corner: Corner): string {
  const { radius: legacyRadius, icon, iconRadius, iconScale, nameY, line } = LOOK.region;
  const design = currentDesign();
  const radius = design.surface ? design.surface.corner / (design.type?.unit ?? 1) : legacyRadius;
  const { x, y } = region.header;
  if (region.inlineHeading && design.composition) {
    const grid = design.composition.architecture.grid;
    const unit = design.type?.unit ?? 1;
    const gap = grid.labelGap / unit;
    const hasIcon = drawsIcon(region.icon);
    const markSize = region.compactHeading ? GRID_PLACEMENT.text.headingIcon / unit : icon;
    const start = x + (hasIcon ? markSize + gap : 0);
    const cy = region.headingLineHeight
      ? y + region.headingLineHeight / 2
      : y + region.header.h / (region.noteBelow ? 3 : 2);
    const name = region.lines.join(" ");
    const titleStyle = {
      ...TYPE.regionName,
      size: region.compactHeading ? GRID_PLACEMENT.text.headingName / unit : grid.headingName,
    };
    const noteStyle = {
      ...TYPE.regionNote,
      size: region.compactHeading ? GRID_PLACEMENT.text.headingNote / unit : grid.headingNote,
    };
    const noteX = region.noteBelow ? x : start + textWidth(name, titleStyle) + gap;
    const nameMark = write(
      ink,
      "dg-bz",
      start,
      cy,
      name,
      titleStyle,
      undefined,
      "start",
      "central",
    ).replace("<text ", `<text style="font-size:${titleStyle.size}px;fill:var(--ink)" `);
    const noteMark = region.note
      ? write(
          ink,
          "dg-bx",
          noteX,
          region.noteBelow ? cy + (region.headingLineHeight ?? titleStyle.size) : cy,
          region.note,
          noteStyle,
          undefined,
          "start",
          "central",
        ).replace("<text ", `<text style="font-size:${noteStyle.size}px;fill:var(--ink)" `)
      : "";
    const art = hasIcon
      ? `<g stroke="var(--ct)">${glyph(region.icon, x + markSize / 2, cy, region.compactHeading ? markSize / 24 : iconScale)}</g>`
      : "";
    const { x: left, y: top, w, h } = region;
    const geometry = `x="${r1(left)}" y="${r1(top)}" width="${r1(w)}" height="${r1(h)}" rx="${radius}"`;
    const frame = region.walls
      ? (region.floor
          ? `<rect ${geometry} fill="var(--face)" fill-opacity="${grid.floorAlpha}"/>`
          : "") +
        region.walls
          .map(
            (points) =>
              `<path d="${pathOf(points, corner)}" fill="none" stroke="var(--group-line)" stroke-width="${grid.roomWall / unit}" stroke-linecap="round"/>`,
          )
          .join("")
      : `<rect class="dg-band" ${geometry}/>`;
    return `<g${nodeAttr(region.id)}${region.panel ? ' data-compact-panel=""' : ""} style="${cs(region.color)}">${frame}<g data-region-heading="">${art}${nameMark}${noteMark}</g></g>`;
  }
  const top = region.panel ? y + TYPE.regionName.size * 0.84 : region.y + nameY;
  const lines = region.lines
    .map((t, k) => write(ink, "dg-bz", x, top + k * line, t, TYPE.regionName))
    .join("");
  const note = region.note
    ? write(
        ink,
        "dg-bx",
        x,
        region.y + nameY + region.lines.length * line + 1,
        region.note,
        TYPE.regionNote,
      )
    : "";
  const mark = drawsIcon(region.icon)
    ? `<rect class="dg-bi" x="${r1(x)}" y="${r1(y)}" width="${icon}" height="${icon}" rx="${partRadius(corner, iconRadius)}"/>${glyph(region.icon, x + icon / 2, y + icon / 2, iconScale)}`
    : "";
  const frame = frameShape(
    corner,
    ' class="dg-band"',
    { x: region.x + 0.5, y: region.y + 0.5, w: region.w - 1, h: region.h - 1 },
    `<rect class="dg-band" x="${r1(region.x + 0.5)}" y="${r1(region.y + 0.5)}" width="${r1(region.w - 1)}" height="${r1(region.h - 1)}" rx="${radius}"/>`,
  );
  return `<g${nodeAttr(region.id)}${region.panel ? ' data-compact-panel=""' : ""} style="${cs(region.color)}">${frame}${mark}${lines}${note}</g>`;
}
