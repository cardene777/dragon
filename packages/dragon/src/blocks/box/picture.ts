import { LOOK, MOTION } from "../../look/values";
import { CHECK_MARK_PATHS } from "../check/mark";
import { penHead, penTipTime } from "../edge/draw";
import { glyph } from "../icon/draw";
import { cs } from "../color/draw";
import { currentDesign } from "../../look/design";
import { paintBoxColor } from "../../look/color-role";
import { HANDWRITTEN_FONT_BOX, READER_LOOK, typography } from "../../look/typography";
import type { FillPattern } from "../chart-item/block";
import { LAYER_PAGE, PICTURE } from "../../look/picture";
import { PIPE_PAPER } from "../../look/pipe-paper";
import { type ColorKey, EASE, type TextStyle } from "../../look/values";
import type { Layout, Point, Rect } from "../../layout/scene";
import { wrap } from "../../layout/wrap";
import { textWidth } from "../../layout/measure";
import type { Box, DiagramModel } from "../../schema";
import { countTo, numberVisible } from "../chart-set/draw";
import { paintAcross, quantityColor } from "../../render/quantity";
import type { Ctx } from "../../render/parts";
import {
  arrowHead,
  arrowHeadPoints,
  esc,
  nodeAttr,
  pathOf,
  quantitySurface,
  r1,
  svgIdPart,
  write,
} from "../../render/parts";
import type { Frame } from "../../render/motion";
import type { Shown } from "../../render/ink";
import { activityInk, partReveal, penMask, sceneInk } from "../../render/reveal";
import type { Timeline } from "../../timeline";
import type { KindDrawn } from "../../kinds/kind-parts";

export type TextKind = "name" | "note" | "edge" | "large" | "amount" | "metric" | "symbol";
export type Tone =
  | "paper"
  | "ground"
  | "sand"
  | "role"
  | "selected"
  | "outline"
  | "group"
  | "density"
  | "heading"
  | "heat";
export interface PaperWord {
  text: string;
  x: number;
  cy: number;
  style: TextKind;
  align?: "middle" | "end";
  mirror?: "name" | "share";
  count?: { to: number; unit: string; group?: boolean };
  size?: number;
  faint?: boolean;
  /** 字の色。色の表の名前で書く */
  tint?: ColorKey;
  strike?: boolean;
  overviewOnly?: true;
  replayValues?: { step: number; text: string; atStart?: true; atEnd?: true }[];
}
export interface PicturePart {
  id: string;
  detailId?: string;
  edgeTarget?: string;
  relatedTo?: string;
  detailParent?: string;
  touch?: Rect;
  selectSurface?: true;
  selectWire?: true;
  selectionOutline?: "initial" | "on-select";
  face?: string;
  beat: number;
  delay?: number;
  end?: number;
  replay?: {
    step: number;
    beat?: number;
    until?: number;
    untilBeat?: number;
    after?: boolean;
    fraction?: number;
    untilAfter?: boolean;
    from?: Point;
  };
  replayOnly?: true;
  overviewOnly?: true;
  activities?: number[];
  replayActivity?: number[];
  steady?: boolean;
  activationOwner?: string;
  detailOwner?: string;
  box?: Rect;
  /** 箱の外接枠の中に描く輪郭。 */
  area?: string;
  share?: { name: string; text: string };
  role?: ColorKey;
  tone?: Tone;
  weight?: number;
  dashed?: boolean;
  square?: boolean;
  topRounded?: boolean;
  /** 枠線の色、字と絵の色、斜線の色。色の表の名前で書く */
  rim?: ColorKey | "ink";
  wordInk?: ColorKey;
  stripes?: ColorKey;
  pattern?: FillPattern;
  rimDashed?: boolean;
  opaque?: true;
  mark?: { type: keyof typeof CHECK_MARK_PATHS; x: number; y: number };
  badge?: { x: number; y: number; number: number; main?: boolean; replayStep?: number };
  radius?: number;
  dot?: {
    x: number;
    y: number;
    r: number;
    ring?: "ink";
    shape?: "circle" | "square" | "person";
    hollow?: boolean;
  };
  quantity?: "pigment" | "face" | "soft";
  density?: number;
  slide?: number;
  words?: PaperWord[];
  glyph?: { name: string; x: number; y: number; scale?: number };
  logo?: { href: string; x: number; y: number; size: number };
  wire?: {
    points: Point[];
    detail?: string;
    penEnd?: Point;
    path?: string;
    /** The crossing arc lifts over the wire beneath it. */
    bridge?: true;
    arrow?: boolean;
    width?: number;
    label?: PaperWord;
    quiet?: boolean;
    paint?: string;
    pattern?: FillPattern;
    dashed?: boolean;
    ink?: boolean;
    timing?: { step: number; event: number };
  };
}
export interface PartLayout extends Layout {
  exclusiveOutline?: true;
  picture: PicturePart[];
  beats: number;
  /** 端を分け合う線が在る。押した線の光を、ほかの線の上に出す */
  sharedWireEnds?: true;
  lead?: number;
}
export const unit = () => currentDesign().type?.unit ?? 1;
export const px = (n: number) => n / unit();
export const pictureTop = () =>
  px(
    (typography() === READER_LOOK.type ? READER_LOOK.padding : PICTURE.bodyTop) +
      (currentDesign().type ? 0 : PICTURE.classic.name + PICTURE.pad),
  );

export function writing(key: TextKind): TextStyle {
  const look = typography();
  return {
    size: px(
      key === "large"
        ? look === READER_LOOK.type
          ? look.large
          : PICTURE.number
        : key === "amount"
          ? look === READER_LOOK.type
            ? look.large
            : PICTURE.amount
          : key === "metric"
            ? look === READER_LOOK.type
              ? look.large
              : PICTURE.metric
            : key === "symbol"
              ? PICTURE.symbol
              : (look?.[key] ?? PICTURE.classic[key]),
    ),
    weight: key === "note" || key === "edge" ? 400 : 700,
    family: "sans",
  };
}
export const measured = (text: string | undefined, key: TextKind) =>
  textWidth(text ?? "", writing(key));
type PictureColor = Pick<Box, "color" | "main"> & Partial<Pick<Box, "id">>;
export const roleOf = (box: PictureColor): ColorKey | undefined => {
  const color = paintBoxColor(box);
  return box.main && !currentDesign().surface
    ? color === "rose"
      ? "rose"
      : "blue"
    : (color ?? (box.main ? "blue" : undefined));
};
export const prominent = (box: PictureColor) => !!box.main || paintBoxColor(box) === "blue";
export const named = (box: Box, x: number, cy: number): PaperWord[] => [
  { text: box.name, x, cy: cy - (box.sub ? px(11) : 0), style: "name", align: "middle" },
  ...(box.sub
    ? [{ text: box.sub, x, cy: cy + px(13), style: "note", align: "middle" } as const]
    : []),
];
export const rowsOf = (text: string | undefined, style: TextKind, width: number): string[] =>
  text ? wrap(text, writing(style), width, PICTURE.minimumWord) : [];

export function linesAt(
  lines: string[],
  x: number,
  cy: number,
  style: TextKind,
  align?: PaperWord["align"],
): PaperWord[] {
  const pitch = writing(style).size * PICTURE.lineSpace;
  return lines.map((text, i) => ({
    text,
    x,
    cy: cy + (i - (lines.length - 1) / 2) * pitch,
    style,
    align,
  }));
}

export function centeredBox(
  box: Box,
  tile: Rect,
  iconSize: number = currentDesign().type?.icon ?? PICTURE.classic.icon,
): Pick<PicturePart, "glyph" | "words"> {
  const room = tile.w - 2 * px(PICTURE.net.treePad);
  const names = rowsOf(box.name, "name", room);
  const notes = rowsOf(box.sub, "note", room);
  const nameHeight = names.length * writing("name").size * 1.2;
  const noteHeight = notes.length * writing("note").size * 1.2;
  const iconHeight = box.icon ? px(iconSize + PICTURE.iconGap) : 0;
  const x = tile.x + tile.w / 2;
  const noteGap = notes.length ? px(PICTURE.noteGap) : 0;
  const y = tile.y + (tile.h - iconHeight - nameHeight - noteHeight - noteGap) / 2;
  return {
    glyph: iconAt(box, x, y + (iconHeight - px(PICTURE.iconGap)) / 2),
    words: [
      ...linesAt(names, x, y + iconHeight + nameHeight / 2, "name", "middle"),
      ...linesAt(
        notes,
        x,
        y + iconHeight + nameHeight + noteGap + noteHeight / 2,
        "note",
        "middle",
      ),
    ],
  };
}
export function iconAt(box: Pick<Box, "icon">, x: number, y: number): PicturePart["glyph"] {
  return box.icon ? { name: box.icon, x, y } : undefined;
}
export function picture(
  diagram: DiagramModel,
  width: number,
  height: number,
  parts: PicturePart[],
  beats: number,
): PartLayout {
  const artworkTop = Math.min(
    ...parts.flatMap((part) => [
      ...(part.box ? [part.box.y - px((part.weight ?? PICTURE.stroke) / 2)] : []),
      ...(part.dot ? [part.dot.y - part.dot.r] : []),
      ...(part.glyph ? [part.glyph.y - px(READER_LOOK.parts.box.icon / 2)] : []),
      ...(part.wire?.points.map(([, y]) => y - px((part.wire?.width ?? PICTURE.stroke) / 2)) ?? []),
      ...(part.words?.map(
        (word) =>
          word.cy -
          (word.size ?? writing(word.style).size) *
            (HANDWRITTEN_FONT_BOX.ascent - PICTURE.textBaseline),
      ) ?? []),
    ]),
  );
  return {
    kind: diagram.kind,
    width,
    height,
    picture: parts,
    ...(typography() === READER_LOOK.type && Number.isFinite(artworkTop) ? { artworkTop } : {}),
    beats,
    regions: [],
    boxes: [],
    lifelines: [],
    edges: [],
    labels: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
  };
}
export const edgeEvents = (diagram: DiagramModel) =>
  diagram.steps.flatMap((step) => step.events.filter((event) => event.type === "edge"));

export function pictureTimes(
  diagram: DiagramModel,
  t: Timeline,
  pacing?: { beats: number; lead: number; beat: number },
): Timeline {
  const look = currentDesign().reveal;
  if (!look) return t;
  const count = diagram.steps.reduce((sum, step) => sum + step.events.length, 0);
  const beats = Math.max(
    1,
    count,
    diagram.boxes.length,
    (diagram.time?.tasks?.length ?? 0) + (diagram.time?.points?.length ?? 0),
    diagram.density?.filter((a) => a.side === "row").length ?? 0,
  );
  const total = Math.max(
    look.shortest,
    Math.min(
      look.longest,
      (pacing?.lead ?? look.lead) +
        (pacing?.beats ?? beats) * (pacing?.beat ?? look.minimum + look.minGap) +
        look.restore,
    ),
  );
  const ratio = total / Math.max(t.total, 0.001);
  const steps = t.steps.map((step, i) => ({
    start: step.start * ratio,
    end: i === t.steps.length - 1 ? total : step.end * ratio,
  }));
  return {
    ...t,
    total,
    last: total,
    steps,
    stills: steps.map((s, i) => (i === steps.length - 1 ? total : s.end - 0.005)),
    edges: [],
    labels: [],
    carriers: [],
    marks: [],
    badges: [],
    reveal: { waves: [], restore: total - look.restore },
  };
}

function word(ctx: Ctx, o: PaperWord, timing?: [number, number], shown?: Shown[]): string {
  if (ctx.pagePlayback && o.overviewOnly) return "";
  if (ctx.pagePlayback && o.replayValues?.length) {
    const at = ({ step, atStart, atEnd }: NonNullable<PaperWord["replayValues"]>[number]) => {
      const span = ctx.t.steps[step];
      return span
        ? atStart
          ? span.start
          : atEnd
            ? Math.max(span.start, span.end - 0.006)
            : (span.start + span.end) / 2
        : 0;
    };
    return o.replayValues
      .map((value, i, values) => {
        const next = values[i + 1];
        const span: Shown = [at(value), next ? at(next) : ctx.m.finish];
        return `<g class="dg-a" style="${sceneInk(ctx, [span])}">${word(ctx, { ...o, text: value.text, replayValues: undefined }, undefined, [span])}</g>`;
      })
      .join("");
  }
  const type = o.size === undefined ? writing(o.style) : { ...writing(o.style), size: o.size };

  const y = o.cy + type.size * PICTURE.textBaseline;
  const cls = `dg-picture-${o.style}${o.faint ? " dg-picture-faint" : ""}${o.tint ? " dg-picture-tint-" + o.tint : ""}${o.strike ? " dg-picture-strike" : ""}`;
  const settled = write(ctx.ink, cls, o.x, y, o.text, type, shown, o.align);
  const sized = (markup: string) => {
    const text =
      o.size === undefined ? markup : `<g style="--picture-font:${o.size}px">${markup}</g>`;
    return o.mirror ? `<g data-mirror="${o.mirror}">${text}</g>` : text;
  };
  if (!o.count || !timing || !ctx.paper || ctx.figure || o.count.to === 0) return sized(settled);
  const [start, end] = timing;
  const format = (n: number) =>
    (o.count!.group ? n.toLocaleString("en-US") : String(n)) + o.count!.unit;
  const ticker = countTo(ctx, {
    x: o.x,
    y,
    from: 0,
    to: o.count.to,
    cls: cls + " dg-picture-counter",
    start,
    end,
    anchor: o.align,
    format,
  });
  const result = settled.replace(
    `class="${cls}"`,
    `class="${cls} dg-a" data-picture-settled="" style="${numberVisible(ctx, end, ctx.m.total)}"`,
  );
  return sized(ticker + result);
}
function surface(p: PicturePart, ctx: Ctx): string {
  if (p.dot) {
    const { x, y, r, shape = "circle", ring, hollow } = p.dot;
    const look = `dg-picture-dot${ring ? " dg-picture-ring-ink" : ""}${hollow ? " dg-picture-hollow" : ""}`;
    const at = (dx: number, dy: number) => `${r1(x + dx * r)} ${r1(y + dy * r)}`;
    if (shape === "person") {
      const { head, headY, arm, shoulder, shoulderY, curveY, armY, footY } =
        READER_LOOK.dots.person;
      const radius = r1(head * r);
      const width = r1(head * 2 * r);
      const round = `a${radius} ${radius} 0 1 0`;
      return `<path class="${look}" d="M${at(-head, headY)}${round} ${width} 0${round} ${-width} 0ZM${at(-arm, footY)}V${r1(y + r * armY)}C${at(-arm, curveY)} ${at(-shoulder, shoulderY)} ${at(0, shoulderY)}C${at(shoulder, shoulderY)} ${at(arm, curveY)} ${at(arm, armY)}V${r1(y + r * footY)}Z"/>`;
    }
    if (shape === "square")
      return `<path class="${look}" d="M${at(-1, -1)}L${at(1, -1)}L${at(1, 1)}L${at(-1, 1)}Z"/>`;
    return `<circle class="${look}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"/>`;
  }
  if (!p.box) return "";
  const { x, y, w, h } = p.box;
  const tone = p.tone ?? "paper";
  const line = p.weight ?? PICTURE.stroke;
  const rim = p.rim === "ink" ? "--ink" : p.rim ? `--c-${p.rim}` : undefined;
  const rect = `<${p.area ? "path" : "rect"} class="dg-picture-face dg-picture-${tone}${p.weight === PICTURE.primary ? " dg-picture-focus" : ""}" data-picture-box="${esc(p.id)}"${p.area ? ` d="${p.area}"` : ` x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${p.square ? 0 : r1(px(p.radius ?? PICTURE.corner))}"`} style="stroke-width:${px(line)}${p.dashed ? `;stroke-dasharray:${PICTURE.dash.map(px).join(" ")};stroke:var(--mute)` : ""}${rim ? `;stroke:var(${rim})` : ""}${p.rimDashed ? `;stroke-dasharray:${px(7)} ${px(5)}` : ""}"/>`;
  if (p.topRounded) {
    const corner = px(p.radius ?? PICTURE.corner);
    const clip = ` clip-path="inset(0 round ${corner}px ${corner}px ${p.square ? 0 : corner}px ${p.square ? 0 : corner}px)" style=`;
    const base = rect.replace(" style=", clip);
    if (!p.stripes) return base;
    const id = `dg-stripe-${ctx.id}-${svgIdPart(p.id)}`;
    const pattern = PIPE_PAPER.pattern;
    const step = px(pattern.step);
    return (
      base +
      `<pattern id="${id}" width="${step}" height="${step}" patternUnits="userSpaceOnUse" patternTransform="rotate(${pattern.angle})">${
        p.pattern === "dots"
          ? `<circle cx="${step / 2}" cy="${step / 2}" r="${px(pattern.dot)}" style="fill:var(--c-${p.stripes});fill-opacity:${pattern.dotOpacity}"/>`
          : `<path d="M${step / 2} -1V${step + 1}" fill="none" style="stroke:var(--c-${p.stripes});stroke-width:${px(pattern.stripe)};stroke-opacity:${pattern.stripeOpacity}"/>`
      }</pattern>` +
      `<rect pointer-events="none" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"${clip.replace(" style=", "")} style="fill:url(#${id});stroke:none"/>`
    );
  }
  if (p.selectionOutline)
    return rect.replace(
      " data-picture-box",
      ` data-detail-outline="${p.selectionOutline}" pointer-events="none" data-picture-box`,
    );
  if (tone === "heading" && typography() === READER_LOOK.type)
    return (
      rect +
      `<rect class="dg-picture-accent" pointer-events="none" x="${r1(x)}" y="${r1(y)}" width="${r1(px(READER_LOOK.comparison.accent))}" height="${r1(h)}"/>`
    );
  if (!p.quantity) return rect;
  const role = p.role ?? "slate";
  const composition = currentDesign().composition?.quantity;
  const shade = p.role ? PICTURE.scale.roleShade : PICTURE.scale.shade;
  const accent = p.role ? composition?.pigment[role] : composition?.ink;
  const pigment =
    p.quantity === "face" && p.role
      ? "var(--face)"
      : p.quantity === "face"
        ? p.tone === "paper"
          ? "var(--surf)"
          : `var(--picture-neutral,${PICTURE.sand})`
        : p.quantity === "soft" && accent
          ? `color-mix(in srgb,${accent} ${shade}%,var(--bg))`
          : undefined;
  const drawing = ctx.paper ? { ...ctx, quantityPigment: true } : ctx;
  const outline = p.quantity === "face" ? "thick" : p.quantity === "soft" ? "band" : "standard";
  const painted = quantitySurface(rect, drawing, "fill", undefined, outline);
  const woven =
    p.pattern && p.pattern !== "stripes"
      ? painted.replace('data-pigment-hatch=""', `data-pigment-hatch="${p.pattern}"`)
      : painted;
  return `<g style="${quantityColor(role, drawing, { pigment })}">${woven}</g>`;
}

export function drawnLayout(layout: PartLayout, diagram: DiagramModel, ctx: Ctx): KindDrawn {
  const look = currentDesign().reveal;
  const restore = ctx.t.reveal?.restore ?? ctx.m.restoring;
  const initial = layout.lead ?? look?.lead ?? 0;
  const n = Math.max(1, layout.beats);
  const gap = look ? Math.min(look.minGap, (restore - initial) / (n * 3)) : 0;
  const move = Math.max(0.001, (restore - initial - gap * (n - 1)) / n);
  const when = (beat: number) => initial + beat * (move + gap);
  const words = (p: PicturePart, timing?: [number, number]) =>
    (p.words ?? []).map((w) => word(ctx, w, timing)).join("");
  const regular = (p: PicturePart) => {
    const logo = p.logo;
    const backing = px(LAYER_PAGE.logoPaper);
    const image = logo
      ? `<rect pointer-events="none" x="${r1(logo.x - backing)}" y="${r1(logo.y - backing)}" width="${r1(logo.size + 2 * backing)}" height="${r1(logo.size + 2 * backing)}" rx="${px(LAYER_PAGE.logoCorner)}" fill="${LAYER_PAGE.logoGround}"/><image pointer-events="none" href="${esc(logo.href)}" x="${r1(logo.x)}" y="${r1(logo.y)}" width="${r1(logo.size)}" height="${r1(logo.size)}"/>`
      : "";
    const icon = p.glyph
      ? `<g class="dg-picture-icon"${p.wordInk ? ' style="--ink:var(--picture-word)"' : ""}>${glyph(p.glyph.name, p.glyph.x, p.glyph.y, currentDesign().box.iconScale * (p.glyph.scale ?? 1))}</g>`
      : image;
    const start = when(p.beat) + move * (p.delay ?? 0);
    const grown = Math.min(restore, start + move * 0.96);
    const shape = surface(p, ctx);
    if (ctx.pagePlayback && p.replay) {
      const at = (step: number, after?: boolean) => {
        const span = ctx.t.steps[step];
        return span ? (after ? (span.start + span.end) / 2 : span.start) : 0;
      };
      const span = ctx.t.steps[p.replay.step];
      const from =
        p.replay.fraction !== undefined && span
          ? span.start + (span.end - span.start) * p.replay.fraction
          : p.replay.beat === undefined
            ? at(p.replay.step, p.replay.after)
            : when(p.replay.beat);
      const to =
        p.replay.untilBeat !== undefined
          ? when(p.replay.untilBeat)
          : p.replay.until === undefined
            ? ctx.m.finish
            : at(p.replay.until, p.replay.untilAfter);
      const dx = p.replay.from && p.box ? p.replay.from[0] - p.box.x : 0;
      const dy = p.replay.from && p.box ? p.replay.from[1] - p.box.y : 0;
      const position =
        dx || dy
          ? ctx.m.kf([
              [0, { transform: `translate(${dx}px,${dy}px)` }, "step-end"],
              [from, { transform: `translate(${dx}px,${dy}px)` }, EASE.inOut],
              [Math.min(to, from + MOTION.lineup.slide), { transform: "translate(0px,0px)" }],
            ])
          : "";
      const art =
        shape +
        icon +
        (p.words ?? []).map((label) => word(ctx, label, undefined, [[from, to]])).join("") +
        (p.mark ? mark(p.mark) : "");
      const placed = position ? `<g class="dg-a" style="${position}">${art}</g>` : art;
      return `<g class="dg-a" style="${sceneInk(ctx, [[from, to]])}">${placed}</g>`;
    }
    if (p.quantity && p.box && look) {
      const id = `dg-picture-fill-${ctx.id}-${svgIdPart(p.id)}`;
      const d = px(PICTURE.stroke + 2),
        b = p.box;
      const clip = { x: b.x - d, y: b.y - d, w: b.w + 2 * d, h: b.h + 2 * d };
      return (
        paintAcross(ctx, id, clip, shape, [start, grown], false, false, when(p.beat + 1)) +
        partReveal(ctx, "caption", icon + words(p, [start, grown]), start, when(p.beat + 1))
      );
    }
    const content = shape + icon + words(p, look ? [start, grown] : undefined);
    if (ctx.pagePlayback && p.replayActivity && look) {
      const windows = p.replayActivity.flatMap((step): [number, number][] => {
        const span = ctx.t.steps[step];
        return span ? [[span.start, span.end]] : [];
      });
      const backing =
        p.box && shape && p.tone !== "outline"
          ? shape
              .replace(/ data-picture-box="[^"]*"/u, "")
              .replace(' style="', ' style="fill:var(--bg)!important;stroke:none!important;')
          : "";
      return `${backing}<g class="dg-a" data-reveal="panel" style="${activityInk(ctx, windows)}">${content}</g>`;
    }
    if (p.activities && look) {
      const events = p.activities.map((beat): [number, number] => [
        when(beat),
        Math.min(restore, when(beat) + move + gap),
      ]);
      return `<g class="dg-a" data-reveal="panel" data-picture-activity="${esc(p.id)}" style="${activityInk(ctx, events)}">${content}</g>`;
    }
    if (!look) return content;
    const done = when(p.end ?? p.beat + 1);
    const bright = start + Math.min(look.arrive, move / 2);
    const completed = done < restore;
    const hold: Frame[] = completed ? [[done, { opacity: look.done }, "step-end"]] : [];
    const ink = ctx.m.kf([
      [0, { opacity: look.faint }, "step-end"],
      [start, { opacity: look.faint }, EASE.inOut],
      [bright, { opacity: look.full }, "step-end"],
      ...hold,
      [restore, { opacity: completed ? look.done : look.full }, EASE.inOut],
      [ctx.m.finish, { opacity: look.full }],
    ]);
    const paper =
      ctx.pagePlayback && (p.edgeTarget || p.opaque) && p.box && shape
        ? shape
            .replace(/ data-picture-box="[^"]*"/u, "")
            .replace(' style="', ' style="fill:var(--bg)!important;stroke:none!important;')
        : "";
    return `${paper}<g class="dg-a" data-reveal="panel" data-phase-start="${start}" data-phase-done="${done}" data-picture-bright="${bright}" style="${ink}">${content}</g>`;
  };
  const wiring = (p: PicturePart) => {
    const wire = p.wire!;
    const d = wire.path ?? pathOf(wire.points, ctx.corner);
    const width = px(wire.width ?? PICTURE.wire);
    const planned =
      ctx.pagePlayback && wire.timing
        ? ctx.t.edges.find(
            (time) => time.step === wire.timing!.step && time.event === wire.timing!.event,
          )
        : undefined;
    const beat = ctx.pagePlayback ? (p.replay?.beat ?? p.beat) : p.beat;
    const span =
      ctx.pagePlayback && p.replay && p.replay.beat === undefined
        ? ctx.t.steps[p.replay.step]
        : undefined;
    const start = planned?.start ?? span?.start ?? when(beat) + move * (p.delay ?? 0),
      end =
        planned?.drawn ??
        (span
          ? Math.min(restore, span.end, start + MOTION.lineup.slide)
          : start + move * (p.delay === undefined ? 0.78 : 0.34)),
      done = planned?.end ?? span?.end ?? when(beat + 1);
    const id = `dg-picture-stroke-${ctx.id}-${svgIdPart(p.id)}`;
    const drawTip = ctx.pagePlayback && wire.arrow && p.slide === undefined;
    const tipStart = drawTip ? penTipTime(start, end) : end;
    const fixed = ctx.pagePlayback && p.steady;
    const mask =
      look && p.slide === undefined && !fixed
        ? penMask(ctx, id, d, start, tipStart, width * 3)
        : "";
    const blocked = p.role === "rose" ? ' data-blocked-wire=""' : "";
    const dash = wire.dashed
      ? ` stroke-dasharray="${px(PICTURE.dash[0])} ${px(PICTURE.dash[1])}"`
      : "";
    const penEnd = wire.penEnd ? ` data-detail-pen-end="${wire.penEnd.map(r1).join(" ")}"` : "";
    const edge = `<path${dash}${blocked}${penEnd} data-picture-wire="${esc(p.id)}" class="dg-picture-wire${wire.quiet ? " dg-picture-rule" : wire.ink ? " dg-picture-ink" : ""}" d="${d}" stroke-width="${width}"${wire.paint ? ` style="stroke:${wire.paint}"` : ""}${mask ? ` mask="url(#${id})"` : ""}/>`;
    const bridge = wire.bridge
      ? `<path pointer-events="none" d="${d}" fill="none" stroke="var(--bg)" stroke-width="${width * 3}"${mask ? ` mask="url(#${id})"` : ""}/>`
      : "";
    const weaving =
      wire.pattern && wire.pattern !== "none"
        ? `<path pointer-events="none" class="dg-picture-weave" d="${d}" fill="none" stroke="url(#dg-pigment-${ctx.id}${wire.pattern === "stripes" ? "" : `-${wire.pattern}`})" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
        : "";
    const head = wire.arrow
      ? `<path${blocked} class="dg-picture-wire${wire.ink ? " dg-picture-ink" : ""}" d="${arrowHead(wire.points)}" stroke-width="${width}"/>`
      : "";
    if (fixed) return bridge + edge + weaving + head + words(p);
    const tip = drawTip
      ? penHead(ctx, id, arrowHeadPoints(wire.points), head, tipStart, end, width)
      : head;
    if (p.slide !== undefined && look) {
      const pos = ctx.m.kf([
        [0, { transform: `translateX(${p.slide}px)` }, "step-end"],
        [start, { transform: `translateX(${p.slide}px)` }, EASE.inOut],
        [end, { transform: "translateX(0px)" }],
      ]);
      const reading = `<g class="dg-a" style="${numberVisible(ctx, start, ctx.m.total)}">${words(p, [start, end])}</g>`;
      return partReveal(
        ctx,
        "wire",
        `<g class="dg-a" style="${pos}">${edge}${tip}${reading}</g>`,
        start,
        done,
      );
    }
    const drawn =
      mask +
      partReveal(ctx, "wire", bridge + edge + weaving, start, done) +
      partReveal(
        ctx,
        "arrival",
        tip + (wire.label ? word(ctx, wire.label) : "") + words(p),
        tipStart,
        done,
      );
    const stop =
      ctx.pagePlayback && p.replay?.until !== undefined
        ? ctx.t.steps[p.replay.until]?.start
        : undefined;
    return stop === undefined
      ? drawn
      : `<g class="dg-a" style="${sceneInk(ctx, [[0, stop]])}">${drawn}</g>`;
  };
  const number = (badge: NonNullable<PicturePart["badge"]>) => {
    if (ctx.pagePlayback && badge.replayStep === undefined) return "";
    const { diameter, stroke, type } = READER_LOOK.parts.number;
    const label = `<g data-picture-number="" class="${badge.main ? "dg-picture-number-main" : "dg-picture-number"}"><circle cx="${r1(badge.x)}" cy="${r1(badge.y)}" r="${px(diameter / 2)}" stroke-width="${px(stroke)}"/><text x="${r1(badge.x)}" y="${r1(badge.y)}" dy=".34em" font-size="${px(type)}" text-anchor="middle">${badge.number}</text></g>`;
    return ctx.pagePlayback
      ? `<g class="dg-a" style="${sceneInk(ctx, [[ctx.t.steps[badge.replayStep!]?.start ?? 0, ctx.m.restoring]])}">${label}</g>`
      : label;
  };
  const mark = ({ type, x, y }: NonNullable<PicturePart["mark"]>) =>
    `<path transform="translate(${r1(x - LOOK.judge.icon / 2)} ${r1(y - LOOK.judge.icon / 2)})" d="${CHECK_MARK_PATHS[type]}" fill="none" stroke="var(--c)" stroke-width="${LOOK.judge.stroke}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const markOf = (part: PicturePart) =>
    part.mark && !(ctx.pagePlayback && part.replay && !part.wire) ? mark(part.mark) : "";
  const nodes = new Set(diagram.boxes.map(({ id }) => id));
  const nodeOf = (part: PicturePart) => {
    const id = part.detailId ?? part.id;
    return !part.wire && nodes.has(id) ? nodeAttr(id) : "";
  };
  const drawn = layout.picture
    .filter((part) => (ctx.pagePlayback ? !part.overviewOnly : !part.replayOnly))
    .map((p) => ({
      wire: p.wire !== undefined,
      svg: `<g data-picture-part="${esc(p.id)}"${nodeOf(p)}${p.detailId === undefined ? "" : ` data-detail-id="${esc(p.detailId)}"`}${p.detailOwner ? ` data-detail-owner="${esc(p.detailOwner)}"` : ""}${p.detailParent ? ` data-detail-parent="${esc(p.detailParent)}"` : ""}${p.wire?.detail ? ` data-detail-wire="${esc(p.wire.detail)}"` : ""}${p.selectWire ? ' data-detail-select-wire=""' : ""}${p.edgeTarget ? ` data-detail-edge-target="${esc(p.edgeTarget)}"` : ""}${p.share ? ` data-chart-series="${esc(p.detailId ?? p.id)}" data-chart-item-name="${esc(p.share.name)}" data-chart-share="${esc(p.share.text)}"` : ""}${p.relatedTo ? ` data-detail-related="${esc(p.relatedTo)}"` : ""} style="${cs(p.role ?? "slate")}${p.role ? ";--picture-word:var(--ct)" : ""}${p.wordInk ? `;--picture-word:color-mix(in srgb,var(--c-${p.wordInk}) 74%,var(--ink))` : ""}${p.face ? `;--picture-face:${p.face}` : ""}${p.density === undefined ? "" : `;--picture-density:${p.density}%`}">${p.touch ? `<rect data-detail-row-hit=""${p.selectSurface ? ' data-detail-select-surface=""' : ""} x="${r1(p.touch.x)}" y="${r1(p.touch.y)}" width="${r1(p.touch.w)}" height="${r1(p.touch.h)}" fill="transparent" pointer-events="all"/>` : ""}${p.wire ? wiring(p) : regular(p)}${p.badge ? number(p.badge) : ""}${markOf(p)}</g>`,
    }));
  const svgOf = (list: typeof drawn) => list.map(({ svg }) => svg).join("");
  const body = layout.sharedWireEnds
    ? `<g data-wire-layer="top">${svgOf(drawn.filter(({ wire }) => wire))}</g>${svgOf(drawn.filter(({ wire }) => !wire))}`
    : svgOf(drawn);
  const title =
    !look && !ctx.titleOutside
      ? `<text x="${px(PICTURE.margin)}" y="${px(PICTURE.bodyTop)}" class="dg-picture-name">${esc(diagram.title)}</text>`
      : "";
  const css = [
    ...(["name", "edge", "note", "large", "amount", "metric", "symbol"] as const).map((key) => {
      const w = writing(key);
      return `.dg-picture-${key}{font-weight:${w.weight};font-size:var(--picture-font,${w.size}px);font-family:var(--sans);fill:var(--picture-word,var(--ink))}`;
    }),
    ".dg-picture-counter{opacity:0}",
    ...(layout.picture.some((part) => part.words?.some((word) => word.style === "symbol"))
      ? [".dg-picture-symbol{font-kerning:none;font-variant-ligatures:none}"]
      : []),
    ".dg-picture-icon{color:var(--picture-word,var(--ink))}",
    ".dg-picture-icon .dg-gl{stroke:currentColor}",
    ".dg-picture-face{stroke:var(--ink);fill:var(--surf)}",
    `[data-picture-part]{--picture-sand:${PICTURE.sand};--picture-soft:color-mix(in srgb,var(--face) ${PICTURE.scale.shade}%,var(--bg))}`,
    ".dg-picture-group{fill:var(--bg)}",
    `.dg-picture-density{fill:color-mix(in srgb,${currentDesign().composition?.quantity.pigment.blue ?? "var(--c-blue)"} var(--picture-density,0%),var(--bg));--picture-word:var(--ink)}`,
    ...(layout.picture.some((part) => part.tone === "heat")
      ? [
          `.dg-picture-heat{fill:color-mix(in srgb,var(--picture-heat,${READER_LOOK.heat.hue}) var(--picture-density,0%),var(--surf));--picture-word:var(--ink)}`,
        ]
      : []),
    ".dg-picture-dot{fill:var(--c)}",
    `.dg-picture-ring-ink{fill:var(--face,var(--surf));stroke:var(--ink);stroke-width:${px(READER_LOOK.trend.edge)}}`,
    ...(layout.picture.some((part) => part.dot?.hollow)
      ? [".dg-picture-hollow{fill:var(--surf);stroke:var(--c)}"]
      : []),
    ".dg-picture-ground{fill:var(--bg)}",
    `.dg-picture-sand{fill:${ctx.paints?.["picture-neutral"] ?? PICTURE.sand}}`,
    ".dg-picture-role{fill:var(--face,var(--surf));stroke:var(--c)}",
    ".dg-picture-selected{fill:color-mix(in srgb,var(--face,var(--surf)) 80%,var(--c));stroke:none}",
    ...(layout.picture.some((part) => part.tone === "heading" || part.face)
      ? [
          ".dg-picture-heading{fill:var(--receipt-rule,var(--face-blue));stroke:none}",
          ".dg-picture-accent{fill:var(--dt-key,var(--c-blue))}",
          "[data-picture-part][style*=picture-face] .dg-picture-face{fill:var(--picture-face,var(--surf))}",
        ]
      : []),
    ".dg-picture-outline{fill:none}",
    ...(layout.picture.some((p) => p.badge)
      ? [
          ".dg-picture-number circle{fill:var(--bg);stroke:var(--receipt-key,var(--ink))}",
          ".dg-picture-number text{fill:var(--ink);font-family:var(--sans)}",
          ".dg-picture-number-main circle{fill:var(--receipt-key,var(--ink));stroke:var(--receipt-key,var(--ink))}",
          ".dg-picture-number-main text{fill:var(--on-c,var(--bg));font-family:var(--sans)}",
        ]
      : []),
    ...(layout.picture.some((p) => p.selectionOutline)
      ? [
          '[data-detail-outline]{stroke:var(--dt-key,var(--c-blue))}[data-detail-outline="on-select"]:not([data-dt-selected-outline]){stroke:none}',
          ...(layout.exclusiveOutline
            ? [
                'svg:has([data-dt-selected-outline]) [data-detail-outline="initial"]:not([data-dt-selected-outline]){stroke:none}',
              ]
            : []),
        ]
      : []),
    ...(layout.picture.some((p) => p.words?.some((w) => w.faint))
      ? [
          ".dg-picture-faint.dg-picture-faint{fill:var(--mute)}.dg-picture-strike{text-decoration:line-through}",
        ]
      : []),
    ...[
      ...new Set(
        layout.picture.flatMap((part) =>
          [...(part.words ?? []), ...(part.wire?.label ? [part.wire.label] : [])].flatMap(
            (word) => word.tint ?? [],
          ),
        ),
      ),
    ].map((key) => `.dg-picture-tint-${key}.dg-picture-tint-${key}{fill:var(--c-${key})}`),
    ".dg-picture-wire.dg-picture-ink{stroke:var(--ink)}",
    `.dg-picture-face.dg-picture-focus{stroke:${ctx.paints?.["picture-ink"] ?? (ctx.paper ? PICTURE.focusInk : "var(--ink)")}}`,
    `.dg-picture-wire.dg-picture-rule{stroke:${ctx.paints?.["picture-rule"] ?? PICTURE.rule}}`,
    ".dg-picture-wire{stroke:var(--c);fill:none;stroke-linecap:round;stroke-linejoin:round}",
  ].join("");
  return { base: title + body, css, stepTitleInside: !!title };
}
