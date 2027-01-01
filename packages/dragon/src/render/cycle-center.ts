import { glyph } from "../blocks/icon/draw";
import { drawArcs } from "../blocks/ring/draw";
import type { CenterLayout } from "../layout/cycle/center";
import { CYCLE_CENTER_LOOK as C, CYCLE_ELLIPSE_LOOK as E, cycleText } from "../look/cycle";
import { currentDesign } from "../look/design";
import type { DiagramModel } from "../schema";
import { CYCLE_CSS } from "./cycle";
import type { Frame } from "./motion";
import { esc, r1, write, type Ctx } from "./parts";
import { revealObject } from "./reveal";

type Item = CenterLayout["items"][number];
type Visit = { item: Item; at: number };
const ink = "var(--ink)";
const face = (main: boolean) => (main ? "var(--face-blue,var(--surf))" : "var(--surf)");

function visits(layout: CenterLayout, ctx: Ctx): Visit[] {
  const list: Visit[] = [{ item: layout.items[0]!, at: 0 }];
  for (const time of ctx.t.edges) {
    const edge = layout.edges.find((e) => e.step === time.step && e.event === time.event);
    const item = layout.items.find(({ box }) => box.id === edge?.to);
    if (item && list.at(-1)?.item !== item) list.push({ item, at: time.drawn });
  }
  const resting = layout.items.find(({ box }) => box.id === layout.resting)!;
  if (list.at(-1)!.item !== resting) {
    const restLead = C.change.restLead * ctx.m.clockScale;
    const earliest = list.at(-1)!.at + restLead;
    list.push({
      item: resting,
      at: Math.max(earliest, ctx.m.finish - restLead),
    });
  }
  return list;
}

export function drawCenter(layout: CenterLayout, diagram: DiagramModel, ctx: Ctx) {
  const design = currentDesign();
  const unit = design.type?.unit ?? 1;
  const px = (size: number) => size / unit;
  const { cx, cy } = layout.ring;
  const { panel } = layout;
  const { m } = ctx;
  const paper = design.surface;
  const pattern = `${ctx.id}-center-paper`;
  const cell = paper ? px(paper.grid) : 0;
  const background = paper
    ? `<defs><pattern id="${pattern}" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse"><rect width="${cell}" height="${cell}" fill="var(--bg)"/><path d="M0 ${cell}V0H${cell}" fill="none" stroke="var(--hair)" stroke-opacity="${E.grid.opacity}" stroke-width="${px(E.grid.stroke)}"/></pattern></defs><rect width="${layout.width}" height="${layout.height}" fill="url(#${pattern})"/>`
    : "";
  const styles = { title: E.title, name: C.name, stage: C.stage, detail: C.detail, note: C.note };
  const css = Object.entries(styles)
    .map(
      ([key, value]) =>
        `.dg-center-${key}{font-weight:${value.weight};font-size:${px(value.size)}px;font-family:var(--sans);fill:${key === "stage" ? "var(--c-amber)" : ink}}`,
    )
    .join("");
  const title = ctx.titleOutside
    ? ""
    : write(
        ctx.ink,
        "dg-center-title",
        px(E.title.x),
        px(E.title.y),
        diagram.title,
        cycleText(E.title, unit),
      );
  const nodes = layout.items
    .map(({ box, label }, i) => {
      const main = box.id === layout.main;
      const labelMarkup = write(
        ctx.ink,
        "dg-center-name",
        ...label,
        box.name,
        cycleText(C.name, unit),
        undefined,
        "middle",
      );
      const mark = glyph(box.icon, box.cx, box.cy, px(C.icon.small) / 24);
      const geometry = `cx="${r1(box.cx)}" cy="${r1(box.cy)}" r="${px(C.dot)}"`;
      const circle = `<circle ${geometry} fill="${face(main)}" stroke="${ink}" stroke-width="${px(main ? (paper?.focusStroke ?? 4) : (paper?.boxStroke ?? 3))}"/>`;
      return revealObject(
        ctx,
        `<g data-center-node="${esc(box.id)}">${circle}<g style="--ct:${ink}">${mark}</g>${labelMarkup}</g>`,
        [box.id],
        undefined,
        i === 0,
        paper ? `<circle class="dg-box-paper" ${geometry}/>` : undefined,
      );
    })
    .join("");

  const list = visits(layout, ctx);
  const contents = (item: Item) => {
    const rows = [
      ...(item.stage ? [{ name: "stage" as const, text: item.stage, height: C.stage.size }] : []),
      ...(item.box.icon
        ? [{ name: "icon" as const, text: item.box.icon, height: C.icon.large }]
        : []),
      { name: "detail" as const, text: item.box.name, height: C.detail.size },
      ...(item.note ? [{ name: "note" as const, text: item.note, height: C.note.size }] : []),
    ];
    const height =
      rows.reduce((total, row) => total + row.height, 0) + (rows.length - 1) * C.panel.gap;
    const complete = rows.length === Object.keys(C.panel.rows).length;
    let y = cy - px(height / 2);
    return rows
      .map(({ name, text, height }) => {
        const mid = complete ? cy + px(C.panel.rows[name]) : y + px(height / 2);
        y += px(height + C.panel.gap);
        return name === "icon"
          ? `<g style="--ct:${ink}">${glyph(text, cx, mid, px(C.icon.large) / 24)}</g>`
          : write(
              undefined,
              `dg-center-${name}`,
              cx,
              mid,
              text,
              cycleText(styles[name], unit),
              undefined,
              "middle",
              complete ? undefined : "central",
            );
      })
      .join("");
  };
  const motion = (frames: Frame[]) =>
    `class="dg-a" style="animation-fill-mode:both;${m.kf(frames)}"`;
  const duration = C.change.duration * m.clockScale;
  const firstFade = duration * 0.4;
  const translate = (y: number) => (y ? `translateY(${r1(px(y))}px)` : "none");
  const transitions = list
    .map(({ item, at }, i) => {
      const before = i === 0;
      const next = list[i + 1]?.at;
      const fade =
        next === undefined
          ? []
          : ([
              [next, { opacity: 1, transform: "none" }],
              [next + firstFade, { opacity: 0, transform: translate(-C.change.travel) }],
            ] satisfies Frame[]);
      const hiddenBelow = { opacity: 0, transform: translate(C.change.travel) };
      const frames: Frame[] = before
        ? [[0, { opacity: 1, transform: "none" }], ...fade]
        : [
            [0, hiddenBelow, "step-end"],
            [at + firstFade, hiddenBelow, "ease-out"],
            [at + duration, { opacity: 1, transform: "none" }],
            ...fade,
          ];
      return `<g data-center-content="${esc(item.box.id)}" ${motion(frames)}>${contents(item)}</g>`;
    })
    .join("");
  const frames: Frame[] = [[0, { fill: face(list[0]!.item.box.id === layout.main) }]];
  for (const visit of list.slice(1)) {
    const switchAt = visit.at + firstFade;
    frames.push(
      [switchAt - 0.002, frames.at(-1)![1]],
      [switchAt, { fill: face(visit.item.box.id === layout.main) }],
    );
  }
  const rectangle = `<rect x="${r1(panel.x)}" y="${r1(panel.y)}" width="${r1(panel.w)}" height="${r1(panel.h)}" rx="${px(paper?.corner ?? 12)}" ${motion(frames)} stroke="${ink}" stroke-width="${px(paper?.focusStroke ?? 4)}"/>`;
  const arcs = drawArcs(layout, ctx);
  return {
    base: background + title + arcs.base,
    node: nodes,
    top: `<g data-center-card="">${rectangle}${transitions}</g>` + arcs.top,
    css: CYCLE_CSS + css,
    ownBoxes: true as const,
    stepTitleInside: true,
  };
}
