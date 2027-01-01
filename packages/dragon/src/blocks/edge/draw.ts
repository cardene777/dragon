/**
 * 線の描き方 (#3345)。
 *
 * 先に点線で道を見せ、その段で色の線を引き、流れる点で向きを見せる。済んだ線は薄く残す。
 * 道の形と曲がり角の丸め (`pathOf`) と矢じり (`arrowHead`) は、状態遷移図の通らない道と同じ下請けを使う。
 */
import { type Point, type SceneBox, type SceneEdge } from "../../layout/scene";
import { boxLook, currentDesign, readerParts } from "../../look/design";
import { paintColorOf } from "../../look/color-role";
import { fittedAsyncDash } from "./async-dash";
import { ASYNC_WIRE } from "../../look/typography";
import { EASE, LOOK } from "../../look/values";
import { ALWAYS } from "../../render/ink";
import type { Frame } from "../../render/motion";
import { arrowHead, arrowHeadPoints, type Ctx, esc, pathOf, r1 } from "../../render/parts";
import { cs } from "../color/draw";
import type { EdgeTime } from "../../timeline";
import { atEvent, penMask, phaseFrames, type RevealWave } from "../../render/reveal";
import { glyph } from "../icon/draw";
import { clipTag, exportTagTrack, freeTagTrack, tagShift } from "../carry/tag";
import { USER_DASH, userEdgeOf } from "../../user-blocks";

/** 使う人が足した線のブロックの、線の形ごとの点線の模様 (#3399)。定義は user-blocks が持ち、時系列図の描き方がここから読む (Tracelyth #93) */
export { USER_DASH };

/** Fit the dots to the rendered path, including the rounded corners. */
export function asyncDash(path: string, unit: number): string {
  let length = 0;
  let from: Point = [0, 0];
  for (const [, command, args] of path.matchAll(/([MLQC])([^MLQC]+)/gu)) {
    const values = [...args!.matchAll(/-?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?/giu)].map(([value]) =>
      Number(value),
    );
    const vertices: Point[] = [from];
    for (let i = 0; i + 1 < values.length; i += 2) vertices.push([values[i]!, values[i + 1]!]);
    const end = vertices.at(-1)!;
    if (command === "L") length += Math.hypot(end[0] - from[0], end[1] - from[1]);
    if (command === "Q" || command === "C") {
      let previous = from;
      for (let i = 1; i <= 24; i++) {
        const t = i / 24;
        const s = 1 - t;
        const weights =
          command === "Q"
            ? [s * s, 2 * s * t, t * t]
            : [s ** 3, 3 * s * s * t, 3 * s * t * t, t ** 3];
        const next = vertices.reduce<Point>(
          ([x, y], vertex, j) => [x + weights[j]! * vertex[0], y + weights[j]! * vertex[1]],
          [0, 0],
        );
        length += Math.hypot(next[0] - previous[0], next[1] - previous[1]);
        previous = next;
      }
    }
    from = end;
  }
  return fittedAsyncDash(length, unit);
}

/**
 * 線。点線で道を見せておき、その段で色の線を引いて、段の終わりまで流れる点で向きを見せる。
 * 済んだ段は薄く残し、最後の段の後に通った道を全て濃くし直す。
 * `past` を立てると (状態遷移図、#3171)、段が終わった後は色の線を消して灰の実線に替え、最後の段まで残す。
 * `since` を渡すと (木の図の後から現れる箱へ向かう線、#3240)、点線の道をその時刻から出す。
 */
export function edge(e: SceneEdge, time: EdgeTime, ctx: Ctx, past = false, since = 0): { base: string; lit: string } {
  const { m } = ctx;
  const weight = ctx.paper && ctx.edgeWeight ? ` data-edge-weight="${ctx.edgeWeight}"` : "";
  // 点線の道は `since` から最後まで見えている。`since` が 0 なら初めから見えている
  ctx.traces.push({ from: e.from, to: e.to, points: e.points, shown: since > 0 ? [[since, Number.POSITIVE_INFINITY]] : ALWAYS });
  const d = pathOf(e.points, ctx.corner);
  const head = arrowHead(e.points);
  const { start: a, drawn: b, end } = time;
  if (ctx.paper) {
    const added = userEdgeOf(e.step, e.event);
    const unit = currentDesign().type?.unit ?? 1;
    const dash = e.async
      ? asyncDash(d, currentDesign().type?.unit ?? 1)
      : added?.shape !== undefined
        ? USER_DASH[added.shape]
        : readerParts() && e.dashed
          ? `${ASYNC_WIRE.dash / unit} ${ASYNC_WIRE.gap / unit}`
          : undefined;
    const color =
      added?.color && added.color !== "slate"
        ? `${cs(paintColorOf(added.color))};stroke:var(--c)`
        : "";
    const id = `${ctx.id}-edge-${e.step}-${e.event}`;
    const dry = drawsArrow(e);
    const tipAt = dry ? penTipTime(a, b) : b;
    const line =
      dry && !dash
        ? penStroke(
            ctx,
            id,
            d,
            "dg-h-wire",
            arrowPartInk(ctx, a, a, true),
            a,
            tipAt,
            currentDesign().surface!.wire / (currentDesign().type?.unit ?? 1),
            weight,
            color,
          )
        : handWire(
            ctx,
            d,
            id,
            color,
            a,
            tipAt,
            dash,
            weight,
            undefined,
            dry,
            dry || ctx.pagePlayback,
            e.async,
          );
    const headInk = arrowPartInk(ctx, a, tipAt, dry);
    const headMarkup = `<path class="dg-h-tip dg-a" data-reveal="tip"${weight} d="${head}" style="${headInk};${color}"/>`;
    const tip = dry
      ? penHead(
          ctx,
          id,
          arrowHeadPoints(e.points),
          headMarkup,
          tipAt,
          b,
          currentDesign().surface!.tip / (currentDesign().type?.unit ?? 1),
        )
      : headMarkup;
    return { base: "", lit: arrowGroup(ctx, id, line + tip, a, end) };
  }
  const tail: Frame[] = past
    ? [
        [end, { opacity: 1 }, EASE.inOut],
        [end + 0.4, { opacity: 0 }],
        [m.total, { opacity: 0 }],
      ]
    : [
        [end, { opacity: 1 }, EASE.inOut],
        [end + 0.4, { opacity: 0.45 }],
        [ctx.end + 0.3, { opacity: 0.45 }, EASE.inOut],
        [ctx.end + 1, { opacity: 0.95 }],
        [m.last, { opacity: 0.95 }, EASE.inOut],
        [m.total, { opacity: 0 }],
      ];
  const line = m.kf([
    [0, { opacity: 0, "stroke-dashoffset": 1 }],
    [a, { opacity: 0, "stroke-dashoffset": 1 }, EASE.inOut],
    [a + 0.05, { opacity: 1 }],
    [b, { "stroke-dashoffset": 0 }],
    [m.last, { "stroke-dashoffset": 0 }],
    [m.total, { "stroke-dashoffset": 1 }],
    ...tail,
  ]);
  const hk = m.kf([[0, { opacity: 0 }], [b - 0.05, { opacity: 0 }], [b, { opacity: 1 }], ...tail]);
  const run = -(end - b) * 26;
  const flow = m.kf([
    [0, { opacity: 0, "stroke-dashoffset": 0 }],
    [b, { opacity: 0, "stroke-dashoffset": 0 }],
    [b + 0.25, { opacity: 0.9 }],
    [end - 0.1, { opacity: 0.9 }, EASE.inOut],
    [end + 0.2, { opacity: 0, "stroke-dashoffset": run }],
    [m.total, { opacity: 0, "stroke-dashoffset": run }],
  ]);
  const grey = past ? m.kf([[0, { opacity: 0 }], [end, { opacity: 0 }, EASE.inOut], [end + 0.4, { opacity: 1 }], [m.last, { opacity: 1 }, EASE.inOut], [m.total, { opacity: 0 }]]) : "";
  // 使う人が足した線のブロックの線は、その定義の色の役と点線の模様で描く。点線の線は引き終えた形で現れる (#3399)
  const added = userEdgeOf(e.step, e.event);
  const dash = e.async
    ? asyncDash(d, 1)
    : added?.shape === undefined
      ? undefined
      : USER_DASH[added.shape];
  const dashed =
    dash === undefined
      ? ""
      : ` stroke-dasharray="${dash || "none"}"${e.async ? ' data-async-wire="" stroke-linecap="butt"' : ""}`;
  // 線を起こした操作の番号 (`op`、#3720) を持つ線は、`data-op="段/番号"` で持つ。外の画面がコードの行と結ぶ
  const op = e.op === undefined ? "" : ` data-op="${e.step}/${e.op}"`;
  // お金の矢印のように、並びが呼び出しより太い線を持つ時はその太さで描く (Tracelyth #86)
  const thick =
    e.width !== undefined && e.width > LOOK.stroke.edgeOn
      ? `stroke-width:${e.width}px;stroke-linecap:round`
      : "";
  const path = `<path class="dg-e"${weight} d="${d}"${dashed}${thick ? ` style="${thick}"` : ""}${op}/><path class="dg-eh"${weight} d="${head}"/>`;
  const on =
    dash === undefined
      ? `<path class="dg-e-on dg-a"${weight} pathLength="1" d="${d}" style="${line}${thick ? `;${thick}` : ""}"/>`
      : `<path class="dg-e-on dg-a"${weight} d="${d}" style="${line};stroke-dasharray:${dash}${thick ? `;${thick}` : ""}"/>`;
  return {
    base: `${since > 0 ? `<g class="dg-a" style="${m.vis(since)}">${path}</g>` : path}${past ? `<path class="dg-e-past dg-a"${weight} d="${d}"${dashed} style="${grey}"/><path class="dg-eh-past dg-a"${weight} d="${head}" style="${grey}"/>` : ""}`,
    lit: `<g style="${cs(added?.color ?? e.color)}">${on}<path class="dg-eh-on dg-a"${weight} d="${head}" style="${hk}"/><path class="dg-flow dg-a" d="${d}" style="${flow}"/></g>`,
  };
}

interface Wire {
  points: Point[];
  d: string;
  dashed?: boolean;
  start: number;
  end: number;
  route?: SceneEdge;
}

export const drawsArrow = (edge: Pick<SceneEdge, "carry">): boolean =>
  edge.carry.kind === "none" || edge.carry.kind === "envelope";

export function penTipTime(start: number, end: number): number {
  return start + (end - start) * currentDesign().reveal!.carrier.pen.shaft;
}

function drawInk(ctx: Ctx, start: number, end: number, easing: string): string {
  return ctx.m.kf([
    [0, { opacity: 0, "stroke-dashoffset": 1 }, "step-end"],
    [start, { opacity: 1, "stroke-dashoffset": 1 }, easing],
    [end, { opacity: 1, "stroke-dashoffset": 0 }],
  ]);
}

function penBounds(points: readonly Point[], width: number): string {
  const limit = (axis: 0 | 1): [number, number] => [
    Math.min(...points.map((point) => point[axis])) - width,
    Math.max(...points.map((point) => point[axis])) + width,
  ];
  const [x, boundRight] = limit(0);
  const [y, bottom] = limit(1);
  return `x="${r1(x)}" y="${r1(y)}" width="${r1(boundRight - x)}" height="${r1(bottom - y)}"`;
}

export function penStroke(
  ctx: Ctx,
  id: string,
  d: string,
  cls: string,
  ink: string,
  start: number,
  end: number,
  width: number,
  attrs = "",
  color = "",
): string {
  const mask = `dg-pen-${id}`;
  const easing = currentDesign().reveal!.carrier.pen.easing;
  const trace = penMask(
    ctx,
    mask,
    d,
    start,
    end,
    width + 4,
    ` data-pen-trace="${id}" stroke-linecap="round"`,
    easing,
    0,
  );
  const trail = ctx.m.kf([
    [0, { "stroke-dasharray": "1 2", "stroke-dashoffset": 1 }],
    [start, { "stroke-dasharray": "1 2", "stroke-dashoffset": 1 }, easing],
    [end, { "stroke-dasharray": "1 2", "stroke-dashoffset": 0 }, "step-end"],
    [end + 0.002, { "stroke-dasharray": "none", "stroke-dashoffset": 0 }],
  ]);
  return `${trace}<g class="dg-a" style="${ink}"><path class="${cls} dg-a" data-pen-shaft="" data-travel-path="${id}"${attrs} pathLength="1" d="${d}" style="${trail};${color}"${trace ? ` mask="url(#${mask})"` : ""}/></g>`;
}

/** The arrow is dimmed as one painted shape. Only the order of its parts is local. */
export function arrowPartInk(ctx: Ctx, begin: number, part: number, blank = false): string {
  const waiting = blank || ctx.pagePlayback ? 0 : currentDesign().reveal!.faint;
  return ctx.m.kf([
    [0, { opacity: blank || ctx.pagePlayback ? 0 : 1 }, "step-end"],
    [begin, { opacity: waiting }, "step-end"],
    [part, { opacity: 1 }],
  ]);
}

export function arrowGroup(
  ctx: Ctx,
  id: string,
  markup: string,
  begin: number,
  done?: number,
  contacts: readonly SceneBox[] = [],
  waiting?: number,
): string {
  const restore = ctx.t.reveal?.restore ?? ctx.m.restoring;
  const pale = done !== undefined && done > begin && done < restore;
  // Once opaque, paint directly so the final picture uses the same rasterization as a still.
  const finish = ctx.m.finish;
  const compositing: Frame[] = [
    [0, { display: "inline" }],
    [finish - 0.002, { display: "inline" }, "step-end"],
    [finish, { display: "contents" }],
  ];
  const ink = ctx.m.kf([
    ...phaseFrames(begin, done, restore, finish, waiting ?? (ctx.pagePlayback ? 0 : undefined)),
    ...compositing,
  ]);
  const direct = "display:contents;animation-fill-mode:backwards";
  const group = `<g class="dg-a" data-reveal="arrow" style="${direct};${ink}">${markup}</g>`;
  if (!contacts.length || ctx.corner !== "round") return group;
  const surface = currentDesign().surface!;
  const unit = currentDesign().type?.unit ?? 1;
  const mask = `dg-arrow-contact-${id}`;
  const area = 'x="-100%" y="-100%" width="300%" height="300%"';
  const cutouts = contacts
    .map((box) => {
      const width = (box.id === ctx.primaryBox ? surface.focusStroke : surface.boxStroke) / unit;
      return `<rect data-dg-clip="" x="${r1(box.x)}" y="${r1(box.y)}" width="${r1(box.w)}" height="${box.h}" rx="${boxLook().radius}" fill="black" stroke="black" stroke-width="${width}"/>`;
    })
    .join("");
  const clip = ctx.m.kf([
    [0, { mask: `url(#${mask})` }, "step-end"],
    [begin, { mask: "none" }, "step-end"],
    ...(pale ? [[done, { mask: `url(#${mask})` }, "step-end"] as Frame] : []),
    [finish, { mask: "none" }],
    ...compositing,
  ]);
  return `<mask id="${mask}" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="white"/>${cutouts}</mask><g class="dg-a" style="${direct};${clip}">${group}</g>`;
}

export function arrowContacts(
  routes: readonly SceneEdge[],
  boxes: readonly SceneBox[],
): SceneBox[] {
  const sides = routes.flatMap((edge) => [
    { id: edge.from, point: edge.points[0] },
    { id: edge.to, point: edge.points.at(-1) },
  ]);
  return boxes.filter(
    (box) =>
      !box.shape &&
      sides.some(({ id, point }) => {
        if (box.id !== id || !point) return false;
        const dx = Math.abs(point[0] - box.cx),
          dy = Math.abs(point[1] - box.cy);
        const corner = boxLook().radius;
        return (
          (Math.abs(dx - box.w / 2) < 1 && dy + corner < box.h / 2) ||
          (Math.abs(dy - box.h / 2) < 1 && dx + corner < box.w / 2)
        );
      }),
  );
}

/** Reveal the unchanged arrowhead from its apex, with one mask for both wings. */
export function penHead(
  ctx: Ctx,
  id: string,
  points: [Point, Point, Point],
  markup: string,
  start: number,
  end: number,
  width: number,
): string {
  const [left, tip, right] = points;
  const wings = [left, right].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const middle = (start + end) / 2;
  const mask = `dg-pen-tip-${id}`;
  const area = penBounds(points, width);
  const format = ([x, y]: Point) => `${r1(x)} ${r1(y)}`;
  const traces = wings
    .map(
      (wing, i) =>
        `<path class="dg-a" data-pen-wing="${i}" d="M ${format(tip)} L ${format(wing)}" fill="none" stroke="white" stroke-width="${width + 1}" stroke-linecap="round" pathLength="1" stroke-dasharray="1 2" style="${drawInk(ctx, i === 1 ? middle : start, i === 0 ? middle : end, "linear")}"/>`,
    )
    .join("");
  const cover = ctx.m.kf([
    [0, { mask: `url(#${mask})` }, "step-end"],
    [end, { mask: "none" }],
  ]);
  return `<mask id="${mask}" maskUnits="userSpaceOnUse" ${area}>${traces}</mask><g class="dg-a" style="${cover}">${markup}</g>`;
}

export function arcCargo(
  ctx: Ctx,
  id: string,
  edge: SceneEdge,
  points: Point[],
  d: string,
  start: number,
  end: number,
  boxes: readonly SceneBox[],
  width: number,
  endpoints?: [Point, Point],
  dry = false,
  roundDocks = false,
): { mask: string; cargo: string } {
  if (edge.carry.kind !== "icon") return { mask: "", cargo: "" };
  const size = currentDesign().reveal!.carrier.size / (currentDesign().type?.unit ?? 1);
  const wire = { points, d, start, end, route: edge };
  const dock = dockPath(size, wire, boxes, endpoints, roundDocks);
  if (!dock) return { mask: "", cargo: "" };
  const attrs = ` data-travel-mask="${id}" data-travel-lead="${dock.lead}" data-travel-tail="${dock.tail}" stroke-linecap="butt"`;
  return {
    mask: penMask(
      ctx,
      `dg-pen-${id}`,
      dock.path,
      start,
      end,
      width + 4,
      attrs,
      DOCK_EASE,
      dry ? 0 : undefined,
    ),
    cargo: dockedGlyph(hoodedGlyph(edge.carry.name, size), size, wire, id, dock, ctx),
  };
}

const hoodedGlyph = (name: string, size: number): string => {
  const pad = size * 0.45;
  return `<rect x="${-pad}" y="${-pad}" width="${pad * 2}" height="${pad * 2}" rx="2" fill="var(--bg)" stroke="none"/>${glyph(name, 0, 0, size / 24)}`;
};

const DOCK_EASE = "linear";

function dockPath(
  size: number,
  wire: Wire,
  boxes: readonly SceneBox[],
  endpoints?: [Point, Point],
  round = false,
) {
  const from = boxes.find((box) => box.id === wire.route?.from);
  const to = boxes.find((box) => box.id === wire.route?.to);
  if (!from || !to || from === to) return undefined;
  const design = currentDesign();
  const surface = design.surface!;
  // Include the thickest box border and the maximum displacement of its ink.
  const guard =
    (surface.focusStroke / 2 + surface.curve.amplitude + 0.5) / (design.type?.unit ?? 1);
  const rounding = surface.corner / (design.type?.unit ?? 1);

  // Stop when the trailing edge of the paper meets the box.
  const inset = (a: Point, b: Point, box: SceneBox): string => {
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    const verticalSide =
      Math.abs(Math.abs(a[0] - box.cx) - box.w / 2) < Math.abs(Math.abs(a[1] - box.cy) - box.h / 2);
    const across = Math.abs(verticalSide ? a[0] - b[0] : a[1] - b[1]);
    const depth = Math.max(0, size * 0.45 - guard) / Math.max(across, length / 2);
    return `${r1(a[0] + (a[0] - b[0]) * depth)} ${r1(a[1] + (a[1] - b[1]) * depth)}`;
  };
  const format = ([x, y]: Point) => `${r1(x)} ${r1(y)}`;
  const cover = (outside: Point, inside: Point, box: SceneBox): Point => {
    const hood = size * 0.45;
    const radius = rounding + guard;
    const at = (t: number): Point => [
      outside[0] + (inside[0] - outside[0]) * t,
      outside[1] + (inside[1] - outside[1]) * t,
    ];
    let low = 0;
    let high = 1;
    for (let i = 0; i < 20; i++) {
      const mid = (low + high) / 2;
      const [x, y] = at(mid);
      const dx = Math.max(0, Math.abs(x - box.cx) + hood - box.w / 2 - guard + radius);
      const dy = Math.max(0, Math.abs(y - box.cy) + hood - box.h / 2 - guard + radius);
      const covered = round
        ? Math.hypot(Math.abs(x - box.cx) + hood, Math.abs(y - box.cy) + hood) <= box.w / 2 + guard
        : Math.hypot(dx, dy) <= radius - 0.02;
      if (covered) high = mid;
      else low = mid;
    }
    return at(high);
  };
  const lead = endpoints
    ? format(cover(wire.points[0]!, endpoints[0], from))
    : inset(wire.points[0]!, wire.points[1]!, from);
  const tail = endpoints
    ? format(cover(wire.points.at(-1)!, endpoints[1], to))
    : inset(wire.points.at(-1)!, wire.points.at(-2)!, to);
  return {
    from,
    to,
    lead,
    tail,
    guard,
    rounding,
    round,
    path: `M ${lead} L ${wire.d.slice(1).trimStart()} L ${tail}`,
  };
}

function dockedGlyph(
  ink: string,
  size: number,
  wire: Wire,
  id: string,
  dock: ReturnType<typeof dockPath>,
  ctx: Ctx,
): string {
  if (!dock) return travelling(ink, wire, id, ctx);
  const { from, to, lead, tail, guard, rounding, path, round } = dock;
  const xs = wire.points.map(([x]) => x);
  const ys = wire.points.map(([, y]) => y);
  const x = Math.min(...xs) - size * 2;
  const y = Math.min(...ys) - size * 2;
  const width = Math.max(...xs) - x + size * 2;
  const height = Math.max(...ys) - y + size * 2;
  const cover = (b: SceneBox) =>
    round
      ? `<circle cx="${r1(b.cx)}" cy="${r1(b.cy)}" r="${r1(b.w / 2 + guard)}" fill="black"/>`
      : `<rect x="${r1(b.x - guard)}" y="${r1(b.y - guard)}" width="${r1(b.w + 2 * guard)}" height="${r1(b.h + 2 * guard)}" rx="${r1(rounding + guard)}" fill="black"/>`;
  const mask = `dg-dock-${id}`;
  const frames: Frame[] = [
    [0, { opacity: 0, "offset-distance": "0%" }],
    [wire.start - 0.002, { opacity: 0 }],
    [wire.start, { opacity: 1, "offset-distance": "0%" }, DOCK_EASE],
    [wire.end - 0.002, { opacity: 1 }],
    [wire.end, { opacity: 0, "offset-distance": "100%" }],
    [ctx.m.total, { opacity: 0 }],
  ];
  return `<mask id="${mask}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${width}" height="${height}"><rect x="${x}" y="${y}" width="${width}" height="${height}" fill="white"/>${cover(from)}${cover(to)}</mask><g mask="url(#${mask})"><g class="dg-a" aria-hidden="true" data-reveal="carrier" data-travel-dock="${id}" data-travel-lead="${lead}" data-travel-tail="${tail}" style="offset-path:path('${path}');offset-rotate:0deg;${ctx.m.kf(frames)}">${ink}</g></g>`;
}

function travelling(
  ink: string,
  wire: Wire,
  id: string,
  ctx: Ctx,
  from = "0%",
  to = "100%",
  rotate = "0deg",
): string {
  const { start, end } = wire;
  const motion = ctx.m.kf([
    [0, { opacity: 0, "offset-distance": from }],
    [start - 0.002, { opacity: 0 }],
    [start, { opacity: 1, "offset-distance": from }, EASE.inOut],
    [end - 0.002, { opacity: 1 }],
    [end, { opacity: 0, "offset-distance": to }],
    [ctx.m.total, { opacity: 0 }],
  ]);
  return `<g class="dg-a" aria-hidden="true" data-reveal="carrier" data-travel-on="${id}" style="offset-path:path('${wire.d}');offset-rotate:${rotate};${motion}">${ink}</g>`;
}

/** Explicit coins and tags follow the wire even when the shaft is drawn by another layout. */
export function valueCargo(
  ctx: Ctx,
  id: string,
  edge: SceneEdge,
  wire: Wire,
  outward?: Point,
): string {
  if (edge.carry.kind === "coin") {
    const { coinR, coinIn } = LOOK.carrier;
    return travelling(
      `<circle class="dg-coin" r="${coinR}"/><circle class="dg-coin-in" r="${coinIn}"/>`,
      wire,
      id,
      ctx,
    );
  }
  if (edge.carry.kind !== "tag") return "";
  const unit = currentDesign().type?.unit ?? 1;
  const carrier = currentDesign().reveal!.carrier;
  const size = carrier.size / unit;
  const label = edge.carry.text;
  const width = Math.max(size, ((Array.from(label).length + 1) * size) / 2);
  const markup = `<rect class="dg-h-envelope" x="${r1(-width / 2)}" y="${r1(-size / 3)}" width="${r1(width)}" height="${r1((size * 2) / 3)}" rx="${r1(size * carrier.tagRadiusRatio)}"/><text class="dg-h-value" text-anchor="middle" y="${r1(size / 6)}">${esc(label)}</text>`;
  if (ctx.exportPlayback && !outward) {
    const track = exportTagTrack(ctx, edge, wire.points, [width / 2, size / 3]);
    if (!track) return "";
    const [x, y] = track.shift;
    return travelling(
      `<g transform="translate(${r1(x)} ${r1(y)})">${markup}</g>`,
      wire,
      id,
      ctx,
      track.from,
      track.to,
    );
  }
  if (outward) {
    const track = freeTagTrack(ctx, wire.points, [width / 2, size / 3], outward);
    if (!track) return "";
    const [x, y] = track.shift;
    return travelling(
      `<g transform="translate(${r1(x)} ${r1(y)})">${markup}</g>`,
      wire,
      id,
      ctx,
      track.from,
      track.to,
    );
  }
  if (!ctx.pagePlayback) return travelling(markup, wire, id, ctx);
  const [x, y] = tagShift(ctx, edge, [width / 2, size / 3]);
  return clipTag(
    ctx,
    id,
    travelling(`<g transform="translate(${r1(x)} ${r1(y)})">${markup}</g>`, wire, id, ctx),
  );
}

function handWire(
  ctx: Ctx,
  d: string,
  id: string,
  ink: string,
  start: number,
  end: number,
  dash?: string,
  attrs = "",
  dock?: ReturnType<typeof dockPath>,
  dry = false,
  hideWaiting = dry,
  asynchronous = false,
): string {
  const route = ` data-travel-path="${id}"`;
  const width = currentDesign().surface!.wire / (currentDesign().type?.unit ?? 1);
  const mask = `dg-pen-${id}`;
  const trace = dock
    ? ` data-travel-mask="${id}" data-travel-lead="${dock.lead}" data-travel-tail="${dock.tail}" stroke-linecap="butt"`
    : route;
  const reveal = penMask(
    ctx,
    mask,
    dock?.path ?? d,
    start,
    end,
    width + 4,
    trace,
    dock ? DOCK_EASE : dry ? currentDesign().reveal!.carrier.pen.easing : undefined,
    hideWaiting ? 0 : undefined,
  );
  const asyncMark = asynchronous ? ' data-async-wire=""' : "";
  const dashInk = asynchronous
    ? `;stroke-dasharray:${dash || "none"};stroke-linecap:butt`
    : dash
      ? `;stroke-dasharray:${dash};stroke-linecap:round`
      : "";
  const path = `<path class="dg-h-wire dg-a" data-reveal="wire"${route}${attrs}${asyncMark} d="${d}" style="${ink}${dashInk}"${reveal ? ` mask="url(#${mask})"` : ""}/>`;
  return reveal + path;
}

/** Leave a tee as a vertex, and round the two-segment bends on its ends. */
function joinedSections(sections: Iterable<Point[]>): Point[][] {
  const legs = [...sections];
  const key = (p: Point | undefined) => p?.join(",") ?? "";
  const incoming = new Map<string, Point[][]>();
  const outgoing = new Map<string, Point[][]>();
  for (const leg of legs) {
    const start = key(leg[0]),
      end = key(leg.at(-1));
    incoming.set(end, [...(incoming.get(end) ?? []), leg]);
    outgoing.set(start, [...(outgoing.get(start) ?? []), leg]);
  }
  const joins = (p: string) => incoming.get(p)?.length === 1 && outgoing.get(p)?.length === 1;
  const taken = new Set<Point[]>();
  const runs: Point[][] = [];
  for (const leg of legs) {
    if (taken.has(leg) || joins(key(leg[0]))) continue;
    const run = [...leg];
    taken.add(leg);
    for (let end = key(run.at(-1)); joins(end); end = key(run.at(-1))) {
      const next = outgoing.get(end)![0]!;
      if (taken.has(next)) break;
      run.push(...next.slice(1));
      taken.add(next);
    }
    runs.push(run);
  }
  return [...runs, ...legs.filter((leg) => !taken.has(leg))];
}

/** Draw the settled wire network without relying on the playhead of any pen mask. */
export function fixedWires(edges: SceneEdge[], ctx: Ctx): string {
  const widths = new Map<number | undefined, Map<string, Point[]>>();
  const heads = new Map<string, SceneEdge>();
  const asyncPaths = new Map<string, number | undefined>();
  const declaredPaths = new Map<string, { width?: number; dash: string }>();
  for (const edge of edges) {
    if (edge.ownTip) continue;
    const shape = userEdgeOf(edge.step, edge.event)?.shape;
    const dash = shape === undefined ? undefined : USER_DASH[shape];
    const paths = widths.get(edge.width) ?? new Map<string, Point[]>();
    for (const points of edge.sections ?? [edge.points]) {
      const d = pathOf(points, ctx.corner);
      if (edge.async) asyncPaths.set(d, edge.width);
      else if (dash) declaredPaths.set(d, { width: edge.width, dash });
      else paths.set(d, points);
    }
    widths.set(edge.width, paths);
    const d = arrowHead(edge.points);
    const prior = heads.get(d);
    if (!prior || (edge.width ?? 0) > (prior.width ?? 0)) heads.set(d, edge);
    ctx.traces.push({ from: edge.from, to: edge.to, points: edge.points, shown: ALWAYS });
  }
  const weight = (width?: number) => (width ? ` data-edge-weight="${width}"` : "");
  const ink = [...widths].flatMap(([width, paths]) =>
    joinedSections(paths.values()).map(
      (points) => `<path class="dg-h-wire"${weight(width)} d="${pathOf(points, ctx.corner)}"/>`,
    ),
  );
  for (const [d, width] of asyncPaths)
    ink.push(
      `<path class="dg-h-wire" data-async-wire=""${weight(width)} d="${d}" style="stroke-dasharray:${asyncDash(d, currentDesign().type?.unit ?? 1) || "none"};stroke-linecap:butt"/>`,
    );
  for (const [d, { width, dash }] of declaredPaths)
    ink.push(`<path class="dg-h-wire"${weight(width)} d="${d}" stroke-dasharray="${dash}"/>`);
  for (const [d, edge] of heads) ink.push(`<path class="dg-h-tip"${weight(edge.width)} d="${d}"/>`);
  return ink.join("");
}

/** A shared leg is drawn only once. The outgoing legs start together and land together. */
export function revealEdges(
  edges: SceneEdge[],
  ctx: Ctx,
  boxes: readonly SceneBox[] = [],
): { base: string; lit: string; top: string } {
  const plan = ctx.t.reveal!;
  const look = currentDesign().reveal!;
  const unit = currentDesign().type?.unit ?? 1;
  const drawn = new Set<string>();
  const blankPaths = edges.some(drawsArrow);
  const strokes: string[] = [];
  const heads = new Set<string>();
  const tokens: string[] = [];
  let wireCount = 0;
  const pointKey = (point: Point | undefined) => point?.join(",") ?? "";
  const visit = (
    wire: Wire & {
      wave: RevealWave;
      dry: boolean;
      width?: number;
      async?: boolean;
      declaredDash?: string;
    },
  ): void => {
    const id = `${ctx.id}-${wireCount++}`;
    const dash = currentDesign().composition!.returnDash / unit;
    const name = wire.route?.carry.kind === "icon" ? wire.route.carry.name : undefined;
    const size = look.carrier.size / unit;
    const dock = name ? dockPath(size, wire, wire.route?.docks ?? boxes) : undefined;
    const weight = wire.width ? ` data-edge-weight="${wire.width}"` : "";
    const dashAttribute = wire.declaredDash ? ` stroke-dasharray="${wire.declaredDash}"` : "";
    if (!drawn.has(wire.d)) {
      drawn.add(wire.d);
      if (wire.dry && !wire.dashed && !wire.async && !wire.declaredDash) {
        strokes.push(
          penStroke(
            ctx,
            id,
            wire.d,
            "dg-h-wire",
            arrowPartInk(ctx, wire.wave.start, wire.start, true),
            wire.start,
            wire.end,
            (wire.width ?? currentDesign().surface!.wire) / unit,
            weight,
          ),
        );
      } else {
        strokes.push(
          handWire(
            ctx,
            wire.d,
            id,
            arrowPartInk(ctx, wire.wave.start, wire.start, wire.dry || blankPaths),
            wire.start,
            wire.end,
            wire.async
              ? asyncDash(wire.d, unit)
              : wire.dashed && !wire.declaredDash
                ? `${dash} ${dash}`
                : undefined,
            weight + dashAttribute,
            dock,
            wire.dry,
            wire.dry || blankPaths,
            wire.async,
          ),
        );
      }
    }
    if (name) {
      tokens.push(dockedGlyph(hoodedGlyph(name, size), size, wire, id, dock, ctx));
      return;
    }
    const cargo = wire.route ? valueCargo(ctx, id, wire.route, wire) : "";
    if (cargo) tokens.push(cargo);
  };
  for (const [index, wave] of plan.waves.entries()) {
    const mark = strokes.length;
    const active = edges.filter((edge) => atEvent(plan, edge.step, edge.event) === wave);
    const sections = new Map<string, Point[]>();
    const asyncSections = new Map<string, Point[]>();
    const declaredSections = new Map<string, Map<string, Point[]>>();
    for (const edge of active) {
      ctx.traces.push({ from: edge.from, to: edge.to, points: edge.points, shown: ALWAYS });
      const shape = userEdgeOf(edge.step, edge.event)?.shape;
      const dash = shape === undefined ? undefined : USER_DASH[shape];
      const paths = dash ? (declaredSections.get(dash) ?? new Map<string, Point[]>()) : sections;
      if (dash && !edge.async) declaredSections.set(dash, paths);
      for (const points of edge.sections ?? [edge.points])
        (edge.async ? asyncSections : paths).set(pathOf(points, ctx.corner), points);
      const d = arrowHead(edge.points);
      const weight = edge.width ? ` data-edge-weight="${edge.width}"` : "";
      if (edge.ownTip || heads.has(d)) continue;
      heads.add(d);
      if (drawsArrow(edge)) {
        const start = penTipTime(wave.start, wave.end);
        const ink = arrowPartInk(ctx, wave.start, start, true);
        strokes.push(
          penHead(
            ctx,
            `${ctx.id}-tip-${edge.step}-${edge.event}`,
            arrowHeadPoints(edge.points),
            `<path class="dg-h-tip dg-a" data-reveal="tip"${weight} d="${d}" style="${ink}"/>`,
            start,
            wave.end,
            currentDesign().surface!.tip / unit,
          ),
        );
      } else {
        const ink = arrowPartInk(ctx, wave.start, wave.end, blankPaths);
        strokes.push(
          `<path class="dg-h-tip dg-a" data-reveal="tip"${weight} d="${d}" style="${ink}"/>`,
        );
      }
    }
    const asyncRuns = joinedSections(asyncSections.values());
    const declaredRuns = new Map(
      [...declaredSections].flatMap(([dash, paths]) =>
        joinedSections(paths.values()).map((points) => [points, dash] as const),
      ),
    );
    const runs = [...joinedSections(sections.values()), ...asyncRuns, ...declaredRuns.keys()];
    const dashedRuns = new Set(asyncRuns);
    const depth = new Map<string, number>();
    for (let pass = 0; pass < runs.length; pass++) {
      for (const points of runs) {
        const a = pointKey(points[0]),
          b = pointKey(points.at(-1));
        depth.set(b, Math.max(depth.get(b) ?? 0, (depth.get(a) ?? 0) + 1));
      }
    }
    const max = Math.max(1, ...depth.values());
    const starts = new Set(runs.map((points) => pointKey(points[0])));
    for (const points of runs) {
      const d = pathOf(points, ctx.corner);
      const fraction = (key: string) => (depth.get(key) ?? 0) / max;
      const a = pointKey(points[0]),
        b = pointKey(points.at(-1));
      const route = active.find((edge) => pathOf(edge.points, ctx.corner) === d);
      const leaf = !starts.has(b);
      const matching = active.find((edge) => pointKey(edge.points.at(-1)) === b);
      const dry = route ? drawsArrow(route) : !matching || drawsArrow(matching);
      const tipAt = penTipTime(wave.start, wave.end);
      const duration = tipAt - wave.start;
      visit({
        points,
        d,
        wave,
        dashed: route?.dashed,
        async: dashedRuns.has(points),
        declaredDash: declaredRuns.get(points),
        dry,
        width: route?.width,
        start: wave.start + fraction(a) * duration,
        end: leaf ? (dry ? tipAt : wave.end) : wave.start + fraction(b) * duration,
        route,
      });
    }
    const rendered = new Set(runs.map((points) => pathOf(points, ctx.corner)));
    for (const [j, route] of active.entries()) {
      if (drawsArrow(route)) continue;
      const d = pathOf(route.points, ctx.corner);
      if (rendered.has(d)) continue;
      const id = `${ctx.id}-rider-${index}-${j}`;
      const wire = { points: route.points, d, start: wave.start, end: wave.end, route };
      const size = look.carrier.size / unit;
      const mark =
        route.carry.kind === "icon"
          ? dockedGlyph(
              hoodedGlyph(route.carry.name, size),
              size,
              wire,
              id,
              dockPath(size, wire, route.docks ?? boxes),
              ctx,
            )
          : valueCargo(ctx, id, route, wire);
      if (mark) tokens.push(mark);
    }
    if (strokes.length > mark) {
      const markup = strokes.splice(mark).join("");
      strokes.push(
        arrowGroup(
          ctx,
          `${ctx.id}-wave-${index}`,
          markup,
          wave.start,
          plan.waves[index + 1]?.start,
          arrowContacts(active, boxes),
        ),
      );
    }
  }
  return { base: "", lit: strokes.join(""), top: tokens.join("") };
}

export function revealStroke(
  points: Point[],
  wave: RevealWave,
  ctx: Ctx,
  start: number,
  end: number,
  tip?: boolean,
): string {
  const id = `${ctx.id}-parent-${ctx.m.frames.length}`;
  const surface = currentDesign().surface!;
  const unit = currentDesign().type?.unit ?? 1;
  const tipAt = tip ? penTipTime(start, end) : end;
  const head = tip
    ? penHead(
        ctx,
        id,
        arrowHeadPoints(points),
        `<path class="dg-h-tip" data-reveal="tip" d="${arrowHead(points)}"/>`,
        tipAt,
        end,
        surface.tip / unit,
      )
    : "";
  const line = penStroke(
    ctx,
    id,
    pathOf(points, ctx.corner),
    "dg-h-wire",
    arrowPartInk(ctx, start, start, true),
    start,
    tipAt,
    surface.wire / unit,
  );
  const done = ctx.t.reveal?.waves[ctx.t.reveal.waves.indexOf(wave) + 1]?.start;
  return arrowGroup(ctx, id, line + head, start, done);
}
