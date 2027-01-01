import { DETAIL_GLOW as G } from "../../look/detail-menu";
import { fitAsyncWire } from "../edge/async-dash";

type Edge = { key: string; number: number; from: string; to: string; stationary?: true };

const scaleOf = (path: SVGGraphicsElement): number => {
  const matrix = path.getScreenCTM?.();
  return matrix ? Math.hypot(matrix.a, matrix.b) || 1 : 1;
};

export type GlowPath = {
  path: SVGPathElement;
  keys: readonly string[];
  tip: boolean;
  blocked?: boolean;
  preserveWeight?: boolean;
};
export type GlowNumber = { element: Element; number: number; key?: string };

export const isDetailArtwork = (element: Element): boolean =>
  !element.closest(
    "defs,mask,clipPath,[data-dt-wire-target],[data-detail-row-hit],[data-dt-group-target]",
  );

export function glowRows<T extends Edge>(edges: readonly T[]): T[][] {
  const steps = new Map<number, T[]>();
  for (const edge of edges) {
    const group = steps.get(edge.number) ?? [];
    group.push(edge);
    steps.set(edge.number, group);
  }
  return [...steps.keys()]
    .sort((a, b) => a - b)
    .flatMap((step) => {
      const same = steps.get(step)!;
      const forward: T[] = [];
      const returning: T[] = [];
      for (const edge of same) {
        const reverse = forward.some(
          (before) => before.from === edge.to && before.to === edge.from,
        );
        (reverse ? returning : forward).push(edge);
      }
      return returning.length ? [forward, returning] : [forward];
    });
}

export function detailGlow(
  win: Window,
  paths: readonly GlowPath[],
  numbers: readonly GlowNumber[],
  arrival?: {
    clear(): void;
    arrive(batch: readonly Edge[], edges: readonly Edge[], reduced: boolean): void;
  },
) {
  const overlays = new Set<Element>();
  const weights = new Map<
    SVGPathElement,
    { source: SVGPathElement; role: "pen" | "shaft" | "tip"; preserveWeight?: boolean }
  >();
  const covered = new Set<SVGPathElement>();
  const highlighted = new Set<Element>();
  const animations: Animation[] = [];
  const timers: number[] = [];
  const clear = () => {
    arrival?.clear();
    for (const timer of timers.splice(0)) win.clearTimeout(timer);
    for (const animation of animations.splice(0)) animation.cancel();
    for (const element of overlays) element.remove();
    overlays.clear();
    weights.clear();
    for (const path of covered) path.removeAttribute("data-dt-glow-covered");
    covered.clear();
    for (const number of highlighted) number.removeAttribute("data-dt-glow-number");
    highlighted.clear();
  };
  const copy = (
    { path, keys, blocked, preserveWeight }: GlowPath,
    role: "pen" | "shaft" | "tip",
  ) => {
    const layer = path.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "path");
    const end = role === "pen" ? path.getAttribute("data-detail-pen-end") : null;
    layer.setAttribute(
      "d",
      (path.getAttribute("d") ?? "") + (end && !preserveWeight ? "L" + end : ""),
    );
    layer.setAttribute("data-dt-glow", role);
    layer.setAttribute("data-dt-glow-edge", keys[0]!);
    if (blocked) layer.setAttribute("data-dt-glow-blocked", "");
    layer.setAttribute("aria-hidden", "true");
    const transform = path.getAttribute("transform") ?? "";
    if (role === "tip") {
      // The still diagram can keep the original tip inside a masked animation group.
      const drawing = path.closest("svg>g") ?? path.ownerSVGElement;
      const targetMatrix = drawing && (drawing as SVGGraphicsElement).getScreenCTM?.();
      const pathMatrix = path.getScreenCTM?.();
      const transform = targetMatrix && pathMatrix && targetMatrix.inverse().multiply(pathMatrix);
      const length = path.getTotalLength();
      const first = path.getPointAtLength(0);
      const last = path.getPointAtLength(length);
      const tip = path.getPointAtLength(length / 2);
      const dx = (first.x + last.x) / 2 - tip.x;
      const dy = (first.y + last.y) / 2 - tip.y;
      const norm = Math.hypot(dx, dy) || 1;
      const matrix = transform
        ? `matrix(${transform.a} ${transform.b} ${transform.c} ${transform.d} ${transform.e} ${transform.f})`
        : (path.getAttribute("transform") ?? "");
      // 線の端の印は表の縁に接しているので、大きくも動かしもしない
      const fixed = path.hasAttribute("data-end");
      const inset = preserveWeight || fixed ? 0 : G.tipInset;
      layer.setAttribute(
        "transform",
        `${matrix} translate(${tip.x + (dx / norm) * inset} ${tip.y + (dy / norm) * inset}) scale(${fixed ? 1 : G.tipScale}) translate(${-tip.x} ${-tip.y})`,
      );
      (drawing ?? path.parentElement)?.append(layer);
    } else {
      if (transform) layer.setAttribute("transform", transform);
      // 線どうしが交わる図では、光をまとめて線の下に敷く。後の線の光が先の線を隠さない
      const under = role === "pen" ? path.closest("[data-wire-layer]") : null;
      if (under) under.prepend(layer);
      else if (role === "pen") path.before(layer);
      else {
        const over = role === "shaft" ? path.closest('[data-wire-layer="top"]') : null;
        if (over) over.append(layer);
        else path.after(layer);
      }
    }
    overlays.add(layer);
    weights.set(layer, { source: path, role, preserveWeight });
    return layer;
  };
  /** 分かれる所で出会う線の光の角を、丸く埋める */
  const joint = (fork: Element) => {
    const layer = fork.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "path");
    layer.setAttribute("d", `M${fork.getAttribute("cx")} ${fork.getAttribute("cy")}h.01`);
    layer.setAttribute("data-dt-glow", "pen");
    layer.setAttribute("data-dt-glow-joint", "");
    layer.setAttribute("aria-hidden", "true");
    fork.closest("[data-wire-layer]")?.prepend(layer);
    overlays.add(layer);
    weights.set(layer, { source: layer, role: "pen" });
    resize();
  };
  const resize = () => {
    for (const [layer, { source, role, preserveWeight }] of weights) {
      const width = preserveWeight
        ? (parseFloat(win.getComputedStyle(source).strokeWidth) || 0) * scaleOf(source)
        : 0;
      const wanted =
        role === "pen"
          ? Math.max(G.pen, width + G.line)
          : role === "shaft"
            ? Math.max(G.line, width)
            : G.tip;
      layer.style.setProperty("--dt-width", `${wanted / scaleOf(layer)}px`);
      if (layer.hasAttribute("data-async-wire")) fitAsyncWire(layer);
    }
  };
  return {
    clear,
    resize,
    show(edges: readonly Edge[]) {
      clear();
      const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const used = new Set<GlowPath>();
      const begun = new Set<Element>();
      let delay = 0;
      for (const batch of glowRows(edges)) {
        const keys = new Set(batch.map(({ key }) => key));
        const matched = paths.filter((p) => !used.has(p) && p.keys.some((key) => keys.has(key)));
        const shafts = matched.filter((p) => !p.tip);
        if (!shafts.length && !batch.some((edge) => edge.stationary)) continue;
        for (const item of matched) used.add(item);
        const duration = shafts.length
          ? Math.max(
              G.minMs,
              Math.min(
                G.maxMs,
                Math.max(...shafts.map(({ path }) => path.getTotalLength())) * G.msPerUnit,
              ),
            )
          : 0;
        const number = batch[0]!.number;
        const light = numbers.filter(
          ({ element, number: value, key }) =>
            !begun.has(element) && (key ? keys.has(key) : value === number),
        );
        const lightNumbers = () => {
          for (const { element } of light) {
            element.setAttribute("data-dt-glow-number", "");
            highlighted.add(element);
            if (element.matches("[data-fork]")) joint(element);
          }
        };
        for (const { element } of light) begun.add(element);
        if (reduced || delay === 0) lightNumbers();
        else if (light.length) timers.push(win.setTimeout(lightNumbers, delay));
        for (const item of shafts) {
          for (const role of ["pen", "shaft"] as const) {
            const layer = copy(item, role);
            const asyncWire = role === "shaft" && item.path.hasAttribute("data-async-wire");
            // 破線は、光っても破線のまま見せる
            const drawn = win.getComputedStyle(item.path).strokeDasharray;
            const pattern =
              role !== "shaft"
                ? null
                : (item.path.getAttribute("stroke-dasharray") ??
                  (drawn && drawn !== "none" && !item.path.hasAttribute("pathLength")
                    ? drawn
                    : null));
            if (asyncWire) layer.setAttribute("data-async-wire", "");
            else if (pattern) layer.setAttribute("stroke-dasharray", pattern);
            if (reduced || !layer.animate) continue;
            const length = layer.getTotalLength();
            const trace = asyncWire || pattern ? maskTrace(layer, item.path, overlays) : layer;
            trace.style.strokeDasharray = `${length} ${length}`;
            animations.push(
              trace.animate(
                [
                  { strokeDashoffset: length, opacity: 0, offset: 0 },
                  { opacity: 1, offset: 0.01 },
                  { strokeDashoffset: 0, opacity: 1 },
                ],
                { duration, delay, easing: G.easing, fill: "both" },
              ),
            );
          }
        }
        for (const item of matched.filter((p) => p.tip)) {
          const layer = copy(item, "tip");
          const showTip = () => {
            layer.style.visibility = "";
            item.path.setAttribute("data-dt-glow-covered", "");
            covered.add(item.path);
          };
          if (reduced) showTip();
          else {
            layer.style.visibility = "hidden";
            timers.push(win.setTimeout(showTip, delay + duration * G.tipAt));
          }
        }
        if (reduced) arrival?.arrive(batch, edges, true);
        else if (arrival)
          timers.push(win.setTimeout(() => arrival.arrive(batch, edges, false), delay + duration));
        delay += duration + G.gapMs;
      }
      resize();
    },
  };
}

function maskTrace(layer: SVGPathElement, shaft: SVGPathElement, overlays: Set<Element>) {
  const svg = layer.ownerSVGElement!;
  const doc = layer.ownerDocument;
  const ns = "http://www.w3.org/2000/svg";
  const mask = doc.createElementNS(ns, "mask");
  let i = overlays.size;
  const prefix = svg.classList[1] ?? "detail";
  while (doc.getElementById(`${prefix}-glow-mask-${i}`)) i++;
  mask.id = `${prefix}-glow-mask-${i}`;
  mask.setAttribute("maskUnits", "userSpaceOnUse");
  const box = shaft.getBBox();
  mask.setAttribute("x", String(box.x - G.pen));
  mask.setAttribute("y", String(box.y - G.pen));
  mask.setAttribute("width", String(box.width + 2 * G.pen));
  mask.setAttribute("height", String(box.height + 2 * G.pen));
  const trace = doc.createElementNS(ns, "path");
  trace.setAttribute("d", layer.getAttribute("d")!);
  trace.setAttribute("fill", "none");
  trace.setAttribute("stroke", "white");
  trace.setAttribute("stroke-width", String(G.pen));
  mask.append(trace);
  svg.prepend(mask);
  overlays.add(mask);
  layer.setAttribute("mask", `url(#${mask.id})`);
  return trace;
}
