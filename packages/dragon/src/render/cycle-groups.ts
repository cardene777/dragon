import type { CycleGroupsLayout } from "../layout/cycle/groups";
import { currentDesign } from "../look/design";
import { CYCLE_GROUP_LOOK as G } from "../look/cycle";
import type { DiagramModel } from "../schema";
import { revealObject } from "./reveal";
import { esc, r1, write, type Ctx } from "./parts";

export function drawGroups(layout: CycleGroupsLayout, diagram: DiagramModel, ctx: Ctx) {
  const design = currentDesign();
  const unit = design.type?.unit ?? 1;
  const size = <T extends { size: number }>(style: T) => ({ ...style, size: style.size / unit });
  const label = (
    cls: string,
    value: string,
    x: number,
    y: number,
    style: ReturnType<typeof size<typeof G.title | typeof G.heading | typeof G.name>>,
    align: "start" | "middle",
  ) => write(ctx.ink, cls, x, y, value, style, undefined, align);
  ctx.boxName = (box, ink, x, y, centered) =>
    write(
      ink,
      "dg-cycle-group-name",
      x,
      centered ? y : y + G.name.offset / unit,
      box.name,
      size(G.name),
      undefined,
      "middle",
      centered ? "central" : undefined,
    );
  const title = ctx.titleOutside
    ? ""
    : label(
        "dg-cycle-group-title",
        diagram.title,
        G.title.x / unit,
        G.title.y / unit,
        size(G.title),
        "start",
      );
  const panels = layout.panels
    .map(({ box, members }) => {
      const outline = `<rect data-dg="rect" x="${r1(box.x)}" y="${r1(box.y)}" width="${r1(box.w)}" height="${r1(box.h)}" rx="${G.radius / unit}" fill="none" stroke="var(--group-line,var(--line))" stroke-width="${(design.surface?.band ?? 1.25) / unit}"/>`;
      const heading = label(
        "dg-cycle-group-heading",
        box.name,
        box.cx,
        box.y + G.heading.offset / unit,
        size(G.heading),
        "middle",
      );
      return `<g data-cycle-panel="${esc(box.id)}">${revealObject(ctx, outline + heading, members)}</g>`;
    })
    .join("");
  const css = [G.title, G.heading, G.name]
    .map(
      (style, i) =>
        `.dg-cycle-group-${["title", "heading", "name"][i]}{font-family:var(--sans);font-size:${style.size / unit}px;font-weight:${style.weight};fill:var(--${i === 1 ? "c-amber" : "ink"})}`,
    )
    .join("");
  const wires = [G.wire, G.bridge]
    .map(
      (width) =>
        `.dg-h-wire[data-edge-weight="${width}"],.dg-h-tip[data-edge-weight="${width}"]{stroke-width:${width / unit}}`,
    )
    .join("");
  return { base: title + panels, css: css + wires, stepTitleInside: true };
}
