import type { FillPattern } from "../blocks/chart-item/block";
import { currentDesign } from "../look/design";
import type { ColorKey } from "../look/values";
import { cs } from "../blocks/color/draw";
import { EASE } from "../look/values";
import { r1, type Ctx } from "./parts";
import type { Rect } from "../layout/scene";
import { partReveal } from "./reveal";
import { quantityValueInk } from "../look/hand-drawing";

export function orderedRanges(ctx: Ctx, count: number): [number, number][] {
  const look = currentDesign().reveal!;
  const first = look.lead * ctx.m.clockScale;
  const available = Math.max(0, ctx.m.restoring - first);
  const gap = Math.min(look.gap * ctx.m.clockScale, available / Math.max(1, count * 6));
  const move = (available - gap * Math.max(0, count - 1)) / Math.max(1, count);
  return Array.from({ length: count }, (_, i) => {
    const start = first + i * (move + gap);
    return [start, start + move];
  });
}

/** The full shape stays faint until its turn. Only the clip moves, preserving the pen width and hatch. */
export function paintAcross(
  ctx: Ctx,
  id: string,
  bounds: Rect,
  shape: string,
  range: [number, number],
  vertical = false,
  reverse = false,
  done?: number,
  waiting?: number,
): string {
  const [start, end] = range;
  const attr = vertical ? "scaleY" : "scaleX";
  const origin = vertical
    ? reverse
      ? "center top"
      : "center bottom"
    : reverse
      ? "right center"
      : "left center";
  const motion = ctx.m.kf([
    [0, { transform: `${attr}(0)` }, "step-end"],
    [start, { transform: `${attr}(0)` }, EASE.inOut],
    [end, { transform: `${attr}(1)` }],
  ]);
  const trace = `<rect class="dg-a" x="${r1(bounds.x)}" y="${r1(bounds.y)}" width="${r1(bounds.w)}" height="${r1(bounds.h)}" fill="white" style="transform-box:fill-box;transform-origin:${origin};${motion}"/>`;
  return paintReveal(ctx, id, shape, range, trace, done, waiting);
}

/** Compositing the mask preserves one outline and one hatch, including the undrawn part. */
export function paintReveal(
  ctx: Ctx,
  id: string,
  shape: string,
  [start, end]: [number, number],
  trace: string,
  done = end + 0.002,
  waiting?: number,
): string {
  const { faint } = currentDesign().reveal!;
  const { clockScale } = ctx.m;
  const area = 'x="-100%" y="-100%" width="300%" height="300%"';
  const ink = ctx.m.kf([
    [0, { opacity: 1 }, "step-end"],
    [start, { opacity: waiting ?? faint }, "step-end"],
    [end, { opacity: 1 }],
  ]);
  const mask = `<mask id="${id}" maskUnits="userSpaceOnUse" ${area}><rect class="dg-a" ${area} fill="white" data-grow-ground="" data-grow-start="${start / clockScale}" data-grow-end="${end / clockScale}" style="${ink}"/>${trace}</mask>`;
  const paint = ctx.pagePlayback
    ? `<g class="dg-a" style="${ctx.m.kf([
        [0, { mask: `url(#${id})` }, "step-end"],
        [end, { mask: "none" }],
      ])}">${shape}</g>`
    : `<g mask="url(#${id})">${shape}</g>`;
  return mask + partReveal(ctx, "surface", paint, start, done, waiting);
}

export function quantityColor(
  color: ColorKey,
  ctx: Ctx,
  options: { pigment?: string; outline?: string; alpha?: number } = {},
): string {
  const pigment = currentDesign().composition?.quantity.pigment;
  if (!ctx.quantityPigment || !pigment) return cs(color);
  const value =
    ctx.paints?.[`quantity-pigment-${color}`] ??
    (pigment as Partial<Record<ColorKey, string>>)[color];
  return `${cs(color)};--pigment:${options.pigment ?? value ?? "var(--c)"}${options.outline ? `;--pigment-edge:${options.outline}` : ""}${options.alpha === undefined ? "" : `;--pigment-alpha:${options.alpha}`}`;
}

export function categoryPigments(colors: readonly ColorKey[], paints?: Ctx["paints"]): string[] {
  const q = currentDesign().composition!.quantity;
  const pigment = q.pigment as Partial<Record<ColorKey, string>>;
  const used = new Set<string>();
  const extras = q.distinctPigments.map(
    (fallback, i) => paints?.[`quantity-extra-${i}`] ?? fallback,
  );
  return colors.map((color) => {
    const first = paints?.[`quantity-pigment-${color}`] ?? pigment[color];
    const next = first && !used.has(first) ? first : extras.find((paint) => !used.has(paint));
    const result = next ?? first ?? q.pigment.slate;
    used.add(result);
    return result;
  });
}

export function bandPigment(color: ColorKey): string {
  const design = currentDesign();
  const { shade, roleShade, contrast, boost } = design.composition!.sankey;
  const q = design.composition!.quantity;
  const rgbChannels = (hex: string) =>
    hex
      .slice(1)
      .match(/../gu)!
      .map((byte) => parseInt(byte, 16));
  const paper = rgbChannels(q.paper);
  const pigment = q.pigment as Partial<Record<ColorKey, string>>;
  const source = rgbChannels(color === "slate" ? q.ink : (pigment[color] ?? q.pigment.slate));
  const amount = color === "slate" ? shade : Math.max(shade, roleShade);
  const mixed = paper.map((value, i) => Math.round(value * (1 - amount) + source[i]! * amount));
  const darken = Math.hypot(...mixed.map((value, i) => value - paper[i]!)) < contrast;
  return (
    "#" +
    mixed
      .map((value) =>
        Math.round(value * (darken ? boost : 1))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

export function pigmentArtwork(
  content: string,
  id: string,
  unit: number,
  paints?: Ctx["paints"],
  swatches: readonly (FillPattern | undefined)[] = [],
) {
  const q = currentDesign().composition?.quantity;
  if (
    !q ||
    !(
      content.includes("data-quantity-pigment") ||
      content.includes("url(#dg-pigment-") ||
      swatches.some((value) => value && value !== "none")
    )
  )
    return { defs: "", css: "" };
  const scope = `.dg-${id}`;
  const size = q.spacing / unit;
  const pattern = `dg-pigment-${id}`;
  const hatch = paints?.["quantity-hatch"] ?? "var(--ink)";
  const neutral = `var(--quantity-pigment-slate,${q.pigment.slate})`;
  const stripes = `<pattern id="${pattern}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(${q.angle})" viewBox="0 0 ${q.spacing} ${q.spacing}" preserveAspectRatio="none"><path d="M0 -1C.22 2 -.22 5 0 9" fill="none" stroke="${hatch}" opacity="${q.hatchAlpha}" stroke-width="${q.hatchStroke}" stroke-linecap="round"/></pattern>`;
  /** 斜線の間 `spacing` に比べた、模様の間の広さ `wide` と濃さ `alpha` */
  const tile = (
    name: string,
    wide: number,
    alpha: number,
    body: (half: number, side: number) => string,
    angle = 0,
  ) =>
    `<pattern id="${pattern}-${name}" width="${size * wide}" height="${size * wide}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})" viewBox="0 0 ${q.spacing * wide} ${q.spacing * wide}" preserveAspectRatio="none"><g fill="none" stroke="${hatch}" stroke-width="${q.hatchStroke}" opacity="${q.hatchAlpha * alpha}">${body((q.spacing * wide) / 2, q.spacing * wide)}</g></pattern>`;
  // 書いた模様だけを出し、斜線だけの図の字を変えない
  const weaves = {
    dots: tile(
      "dots",
      1.15,
      1,
      (half) =>
        `<circle cx="${half}" cy="${half}" r="${q.hatchStroke}" fill="${hatch}" stroke="none"/>`,
      45,
    ),
    grid: tile(
      "grid",
      1.75,
      0.72,
      (half, side) => `<path d="M${half} 0V${side}M0 ${half}H${side}"/>`,
      45,
    ),
    lines: tile("lines", 1.3, 0.72, (half, side) => `<path d="M0 ${half}H${side}"/>`),
  };
  const defs =
    stripes +
    Object.entries(weaves)
      .filter(
        ([name]) =>
          content.includes(`data-pigment-hatch="${name}"`) ||
          content.includes(`${pattern}-${name}`) ||
          swatches.some((value) => value === name),
      )
      .map(([, tag]) => tag)
      .join("");
  const css = [
    `${scope} [data-quantity-pigment="fill"][data-quantity-pigment]{vector-effect:none;fill:var(--pigment,${neutral});fill-opacity:var(--pigment-alpha,${q.alpha});stroke:none}`,
    `${scope} [data-quantity-pigment="stroke"]{stroke:color-mix(in srgb,var(--pigment,${neutral}) ${q.alpha * 100}%,var(--bg));stroke-opacity:1}`,
    `${scope} [data-pigment-hatch][data-quantity="fill"]{vector-effect:none;fill:url(#${pattern});stroke:none}`,
    ...["dots", "grid", "lines"].map(
      (name) =>
        `${scope} [data-pigment-hatch="${name}"][data-quantity="fill"]{fill:url(#${pattern}-${name})}`,
    ),
    `${scope} [data-pigment-hatch="none"][data-quantity="fill"]{fill:none}`,
    `${scope} [data-pigment-hatch][data-quantity="stroke"]{fill:none;stroke:url(#${pattern})}`,
    `${scope} [data-pigment-outline][data-pigment-outline]{vector-effect:none;fill:none;stroke:var(--pigment-edge,var(--ink));stroke-opacity:1;stroke-width:${q.outline / unit};stroke-linecap:round;stroke-linejoin:round}`,
    `${scope} [data-pigment-outline="band"][data-pigment-outline]{stroke-width:${q.bandOutline / unit}}`,
    `${scope} [data-pigment-outline="thick"][data-pigment-outline]{stroke-width:${currentDesign().composition!.time.taskStroke / unit}}`,
    `${scope} [data-pigment-value]{fill:${quantityValueInk}}`,
  ].join("");
  return { defs, css };
}
