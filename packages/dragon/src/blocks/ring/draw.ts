/**
 * 輪の弧の描き方 (#3623)。
 *
 * 隣どうしの手順を結ぶ弧は、輪の線のうち両端の箱の外に見える所を細い灰の線で描き、弧の真ん中に右回りを指す山形の矢じりを置く。
 * 段の中の線の札が弧を走ると、弧と矢じりはその段から受ける側の手順の色で光り、後の段でも光ったまま残る。札が走る段の間は、弧を太く描く。
 * 弧の所と矢じりの向きは並べ方 (`kinds/cycle/layout.ts`) が持つ。
 * この file は回り続ける図の描く部品 (`kinds/cycle.ts`) が出し、見本帳を開いた時に読む塊に入れない
 */
import {
  atEvent,
  objectInkFrames,
  partInk,
  penMask,
  phaseFrames,
  unusedWireInk,
} from "../../render/reveal";
import { currentDesign, readerParts } from "../../look/design";
import { READER_LOOK } from "../../look/typography";
import { TYPE } from "../../look/values";
import type { CycleArc, CycleLayout } from "../../kinds/cycle/layout";
import { CYCLE_ELLIPSE_LOOK as E, CYCLE_LOOK, cycleText } from "../../look/cycle";
import type { Point } from "../../layout/scene";
import { ALWAYS } from "../../render/ink";
import { type Ctx, cssFont, esc, r1, write } from "../../render/parts";
import { cs } from "../color/draw";
import {
  arcCargo,
  arrowContacts,
  arrowGroup,
  arrowPartInk,
  drawsArrow,
  penHead,
  penStroke,
  penTipTime,
  valueCargo,
} from "../edge/draw";

/** 弧の線。輪の半径で、見える所の始まりから終わりまで右回りに引く */
function arcPath(arc: CycleArc, r: number): string {
  const first = arc.points[0] as Point;
  const last = arc.points[arc.points.length - 1] as Point;
  if (arc.curve && typeof arc.curve === "object" && "controls" in arc.curve) {
    const [a, b] = arc.curve.controls;
    return `M${r1(first[0])} ${r1(first[1])}C${r1(a[0])} ${r1(a[1])} ${r1(b[0])} ${r1(b[1])} ${r1(last[0])} ${r1(last[1])}`;
  }
  const { rx, ry, sweep } =
    arc.curve === "line" ? { rx: r, ry: r, sweep: 1 } : (arc.curve ?? { rx: r, ry: r, sweep: 1 });
  const ellipse = arc.curve && arc.curve !== "line" && "rx" in arc.curve ? arc.curve : undefined;
  const shape =
    arc.curve === "line"
      ? "L"
      : `A${r1(rx)} ${r1(ry)} ${r1(ellipse?.rotate ?? 0)} ${ellipse?.large ?? 0} ${sweep} `;

  return `M${r1(first[0])} ${r1(first[1])}${shape}${r1(last[0])} ${r1(last[1])}`;
}

/** 弧の真ん中の山形の矢じり。先が右回りの向きを指す */
function headPath(arc: CycleArc, end = false): string {
  const { x, y, angle } = arc.head;
  const { tail, half, apex, stroke } = headLook(arc, end);
  return `<path${stroke ? ` style="stroke-width:${stroke}"` : ""} d="M${tail} ${-half}L${apex} 0L${tail} ${half}" transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(angle)})"/>`;
}

function headLook(arc: CycleArc, end: boolean) {
  const { back, half, tip } = CYCLE_LOOK.head;
  const design = currentDesign();
  const unit = design.type?.unit ?? 1;
  if (end && readerParts()) {
    const wire = READER_LOOK.parts.wire;
    return { tail: -wire.head / unit, half: wire.half / unit, apex: 0, stroke: wire.stroke / unit };
  }
  if (end && arc.docks && design.composition) {
    return {
      tail: -E.head.length / unit,
      half: E.head.half / unit,
      apex: 0,
      stroke: design.composition.branchStroke / unit,
    };
  }
  return { tail: end ? -back - tip : -back, half, apex: end ? 0 : tip };
}

/**
 * 輪の弧を全て描き、描いた弧を線の記録 (`ctx.traces`) に残す。弧ごとに 1 つの部品 (`data-arc="<送る側>><受ける側>"`) にまとめ、
 * 灰の弧と矢じり、光った弧 (`dg-cy-lit`)、札が走る段の太い弧 (`dg-cy-run`) の順に重ねる
 */
export function drawArcs(layout: CycleLayout, ctx: Ctx): { base: string; top: string } {
  const { m, t } = ctx;
  const r = layout.ring.r;
  const marks = drawPhases(layout, ctx);
  const unit = currentDesign().type?.unit ?? 1;
  const after = (step: number, event: number) => {
    const plan = t.reveal;
    const wave = atEvent(plan, step, event);
    return wave && plan ? plan.waves[plan.waves.indexOf(wave) + 1]?.start : undefined;
  };
  const above: string[] = [];
  const base =
    marks +
    layout.arcs
      .map((arc) => {
        ctx.traces.push({ from: arc.from, to: arc.to, points: arc.points, shown: ALWAYS });
        const d = arcPath(arc, r);
        const dash = arc.back ? ` stroke-dasharray="${E.dash.join(" ")}"` : "";
        const compactStroke = readerParts()
          ? ` style="stroke-width:${READER_LOOK.parts.wire.stroke / unit}"`
          : "";
        const line = (attrs = "") =>
          `<path class="dg-cy-arc"${dash}${attrs}${compactStroke} d="${d}"/>`;
        const text = (
          label: NonNullable<NonNullable<CycleArc["back"]>["label"]>,
          at: number,
          done?: number,
          tag = false,
        ) => {
          const style = readerParts() ? TYPE.labelJa : cycleText(tag ? E.tag : E.reason, unit);
          const ink = write(ctx.ink, "", label.x, label.y, label.text, style, undefined, "middle");
          const animation = ctx.paper
            ? `;${partInk(ctx, at, done, ctx.settled ? undefined : 0)}`
            : "";
          return `<g class="dg-a" style="fill:var(--ink);${cssFont(style)}${animation}">${ink}</g>`;
        };
        const tags = (arc.tags ?? [])
          .map((tag) => {
            const time = t.edges.find((edge) => edge.step === tag.step && edge.event === tag.event);
            const carry = layout.edges.find(
              (edge) => edge.step === tag.step && edge.event === tag.event,
            )?.carry;
            const moves =
              ctx.paper && !ctx.settled && carry?.kind === "tag" && carry.text === tag.text;
            return text(
              tag,
              (moves ? time?.drawn : time?.start) ?? 0,
              after(tag.step, tag.event),
              true,
            );
          })
          .join("");
        const color = layout.boxes.find((b) => b.id === arc.to)?.color ?? "slate";
        const runs = layout.edges.flatMap((e) => {
          if (e.from !== arc.from || e.to !== arc.to) return [];
          const time = t.edges.find((x) => x.step === e.step && x.event === e.event);
          const span = t.steps[e.step];
          return time && span
            ? [
                {
                  start: time.start,
                  drawn: time.drawn,
                  end: span.end,
                  done: after(e.step, e.event),
                },
              ]
            : [];
        });
        const first = runs.reduce((a, run) => Math.min(a, run.start), Number.POSITIVE_INFINITY);
        if (ctx.paper) {
          const run = runs[0];
          const at = run?.start ?? m.restoring;
          const id = `${ctx.id}-cycle-${layout.arcs.indexOf(arc)}`;
          const design = currentDesign();
          const width =
            (readerParts() ? READER_LOOK.parts.wire.stroke : design.composition!.branchStroke) /
            unit;
          const edge = layout.edges.find((e) => e.from === arc.from && e.to === arc.to);
          const movingTag = !ctx.settled && edge?.carry.kind === "tag";
          const contacts = edge
            ? arrowContacts([{ ...edge, points: arc.points }], layout.boxes)
            : [];
          const waiting = ctx.settled ? undefined : 0;
          const paint = (markup: string) =>
            arrowGroup(ctx, id, markup, at, run?.done, contacts, waiting);
          const reason = arc.back?.label ? text(arc.back.label, at, run?.done) : "";
          const content = (markup: string) =>
            `<g data-arc="${esc(arc.from)}>${esc(arc.to)}"${arc.back ? ' data-return=""' : ""}>${markup}${reason}${tags}</g>`;
          if (!ctx.settled && !run)
            return content(
              `<g class="dg-a" style="${unusedWireInk(ctx)}">${line()}<g class="dg-cy-head">${headPath(arc, true)}</g></g>`,
            );
          const tipInk = (start: number, blank = movingTag) => arrowPartInk(ctx, at, start, blank);
          if (run && (!edge || drawsArrow(edge))) {
            const tipAt = penTipTime(at, run.drawn);
            const { tail, half, stroke } = headLook(arc, true);
            const angle = (arc.head.angle * Math.PI) / 180;
            const point = (x: number, y: number): Point => [
              arc.head.x + x * Math.cos(angle) - y * Math.sin(angle),
              arc.head.y + x * Math.sin(angle) + y * Math.cos(angle),
            ];
            const shaft = arc.back
              ? penMask(
                  ctx,
                  id,
                  d,
                  at,
                  tipAt,
                  width + 2,
                  ' stroke-linecap="round"',
                  design.reveal!.carrier.pen.easing,
                  0,
                ) +
                `<g class="dg-a" style="${arrowPartInk(ctx, at, at, true)}" mask="url(#${id})">${line()}</g>`
              : penStroke(
                  ctx,
                  id,
                  d,
                  "dg-cy-arc",
                  arrowPartInk(ctx, at, at, true),
                  at,
                  tipAt,
                  width,
                  "",
                  compactStroke ? `stroke-width:${width}` : "",
                );
            const arrow = penHead(
              ctx,
              id,
              [point(tail, -half), point(0, 0), point(tail, half)],
              `<g class="dg-cy-head">${headPath(arc, true)}</g>`,
              tipAt,
              run.drawn,
              stroke ?? CYCLE_LOOK.stroke.arc,
            );
            return content(
              paint(shaft + `<g class="dg-a" style="${tipInk(tipAt, true)}">${arrow}</g>`),
            );
          }
          if (run && edge?.carry.kind === "icon") {
            const glyph = arcCargo(
              ctx,
              id,
              edge,
              arc.points,
              d,
              at,
              run.drawn,
              layout.boxes,
              width,
              arc.docks,
              !!arc.back,
              arc.roundDocks,
            );
            if (glyph.cargo) {
              (ctx.drawnCargo ??= new Set()).add(`${edge.step}/${edge.event}`);
              const path = line(` data-travel-path="${id}"`);
              return content(
                glyph.mask +
                  paint(
                    `<g mask="url(#dg-pen-${id})">${path}</g><g class="dg-cy-head dg-a" style="${tipInk(run.drawn)}">${headPath(arc, true)}</g>`,
                  ) +
                  glyph.cargo,
              );
            }
          }
          const cargoCtx = movingTag
            ? { ...ctx, pagePlayback: true as const, cargoArtwork: layout }
            : ctx;
          const mid = arc.points[Math.floor(arc.points.length / 2)]!;
          const tag = arc.tags?.find((tag) => tag.step === edge?.step && tag.event === edge.event);
          const outward: Point | undefined = movingTag
            ? [
                tag ? tag.x - mid[0] : mid[0] - layout.width / 2,
                tag ? tag.y - mid[1] : mid[1] - layout.height / 2,
              ]
            : undefined;
          const cargo =
            run && edge
              ? valueCargo(
                  cargoCtx,
                  id,
                  edge,
                  { points: arc.points, d, start: at, end: run.drawn },
                  outward,
                )
              : "";
          if ((cargo || movingTag) && edge)
            (ctx.drawnCargo ??= new Set()).add(`${edge.step}/${edge.event}`);
          if (movingTag) above.push(cargo);
          const path = line();
          const shaft = run
            ? penMask(cargoCtx, id, d, at, run.drawn, width + 2) +
              `<g mask="url(#${id})">${path}</g>`
            : path;
          return content(
            paint(
              shaft +
                `<g class="dg-cy-head dg-a" style="${tipInk(run?.drawn ?? at)}">${headPath(arc, true)}</g>`,
            ) + (movingTag ? "" : cargo),
          );
        }
        const lit =
          runs.length === 0
            ? ""
            : `<g class="dg-cy-lit dg-a" style="${cs(color)};${m.vis(first)}"><path d="${d}"/>${headPath(arc, arc.roundDocks === true)}</g>` +
              runs
                .map(
                  (run) =>
                    `<g class="dg-cy-run dg-a" style="${cs(color)};${m.vis(run.start, run.end, { within: true })}"><path d="${d}"/></g>`,
                )
                .join("");
        return `<g data-arc="${arc.from}>${arc.to}">${line()}<g class="dg-cy-head">${headPath(arc, !!arc.back || arc.roundDocks === true)}</g>${lit}${arc.back?.label ? text(arc.back.label, first) : ""}${arc.roundDocks ? tags : ""}</g>`;
      })
      .join("");
  return { base, top: above.join("") };
}

function drawPhases(layout: CycleLayout, ctx: Ctx): string {
  const unit = currentDesign().type?.unit ?? 1;
  return (layout.phases ?? [])
    .map(({ arc, step, label, x, y, firstBox }, i) => {
      const id = `${ctx.id}-phase-${i}`;
      const style = cycleText(E.phase.type, unit);
      const ink = write(ctx.ink, "", x, y, label, style, undefined, "middle");
      const rect = ctx.ink.at(-1)!.rect;
      const pad = 8 / unit;
      const at = ctx.t.steps[step];
      const begin = ctx.t.edges.find((edge) => edge.step === step)?.start ?? at?.start ?? 0;
      const closing =
        firstBox &&
        layout.edges.find((edge) => edge.to === firstBox && edge.from === layout.boxes.at(-1)?.id);
      const wrap =
        closing &&
        ctx.t.edges.find((edge) => edge.step === closing.step && edge.event === closing.event)
          ?.drawn;
      const restore = ctx.t.reveal?.restore ?? ctx.m.restoring;
      const normal = ctx.paper ? phaseFrames(begin, at?.end, restore, ctx.m.finish) : [];
      const arrival =
        firstBox &&
        wrap &&
        objectInkFrames(ctx, [firstBox]).filter(([time]) => time >= wrap - 0.0001);
      const active = normal.length
        ? ctx.m.kf(
            wrap && arrival && arrival.length > 1
              ? [...normal.filter(([time]) => time < wrap), ...arrival]
              : normal,
          )
        : "";
      return `<g class="dg-a" data-cycle-phase="${step}" style="fill:var(--c-amber);${cssFont(style)};${active}"><mask maskUnits="userSpaceOnUse" id="${id}" x="0" y="0" width="${layout.width}" height="${layout.height}"><rect width="${layout.width}" height="${layout.height}" fill="white"/><rect x="${rect.x - pad}" y="${rect.y - pad}" width="${rect.w + 2 * pad}" height="${rect.h + 2 * pad}" fill="black"/></mask><path mask="url(#${id})" d="${arcPath(arc, layout.ring.r)}" fill="none" stroke="var(--group-line)" stroke-linecap="round" stroke-width="${E.phase.stroke / unit}"/>${ink}</g>`;
    })
    .join("");
}
