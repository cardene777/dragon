/**
 * 描いた図の運ぶ物と箱の部品を、SVG と動きから読む道具 (#3176)。
 *
 * 運ぶ物の位置は、keyframes を時刻を指して読む (`motionOf`)。置き場所の計算ではなく、画面に見える位置で確かめるため。
 * 箱の絵柄と置き場の枠は、箱の名前の字を持つ部品の中の四角 (`dg-ic` と `dg-slot`) から読む。
 */
import { LOOK } from "../src/look/values";
import type { Motion } from "./motion-support";
import type { LaidEdge, Rect } from "./render-support";

/** 描いた運ぶ物と、それが走る線と、見えている間 */
export interface Carried {
  g: Element;
  /** 運ぶ物の半分の幅と高さ */
  half: [number, number];
  edge: LaidEdge;
  step: number;
  start: number;
  depart: number;
  arrive: number;
  end: number;
}

/** 箱の部品。`slot` は置き場の枠、`nameTop` は名前の字の上端 */
export interface Card {
  id: string;
  name: string;
  cx: number;
  icon?: Rect;
  slot?: Rect;
  nameTop: number;
}

const num = (el: Element, attr: string): number => Number(el.getAttribute(attr));
const rectOf = (el: Element | null): Rect | undefined =>
  el ? { x: num(el, "x"), y: num(el, "y"), w: num(el, "width"), h: num(el, "height") } : undefined;

/** 2 つの四角が `pad` より近いか重なる */
export const overlap = (a: Rect, b: Rect, pad = 0): boolean => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

/** 段の番号の丸を囲む四角 */
export const badgeRect = (b: { x: number; y: number }): Rect => ({ x: b.x - LOOK.badge.r, y: b.y - LOOK.badge.r, w: LOOK.badge.r * 2, h: LOOK.badge.r * 2 });

/** 枝分かれの図で札を動かす線。札の名前から、動かした先の commit へ引く */
interface GitMoveLine {
  step: number;
  event: number;
  ref: string;
  target?: string;
  line?: [number, number][];
}

/** 運ぶ物が走る線。枝分かれの図では、運ぶ物は札を動かす線を走る */
function linesOf(layout: Motion["rendered"]["layout"]): LaidEdge[] {
  const moves = (layout as { moves?: GitMoveLine[] }).moves ?? [];
  const git = moves.flatMap((mv) =>
    mv.line
      ? [{ step: mv.step, event: mv.event, from: mv.ref, to: mv.target ?? mv.ref, points: mv.line }]
      : [],
  );
  return [...layout.edges, ...git];
}

/** 描いた運ぶ物を、線の順に、走る線と見えている間と組にする */
export function carried(m: Motion): Carried[] {
  const { layout, timeline } = m.rendered;
  const lines = linesOf(layout);
  // 枝分かれの図の札 (`data-ref`) は運ぶ物の札と同じ見た目だが、運ぶ物ではない
  const shapes = new Set<Element>();
  for (const part of m.doc.querySelectorAll(".dg-coin, .dg-car, .dg-env, .dg-gl")) {
    if (part.closest("[data-ref]")) continue;
    for (let layer = part.parentElement; layer; layer = layer.parentElement) {
      const length = m.value(layer, "transform", 0)?.length ?? 0;
      if (length !== 2 && length !== 3) continue;
      shapes.add(layer);
      break;
    }
  }
  const spans = timeline.carriers.filter((c) =>
    lines.some((e) => e.step === c.step && e.event === c.event),
  );
  if (shapes.size !== spans.length)
    throw new Error(`運ぶ物の部品 ${shapes.size} 個と時刻 ${spans.length} 件が合わない`);
  const ordered = [...shapes];
  return spans.map((c, i) => {
    const g = ordered[i] as Element;
    const coin = g.querySelector(".dg-coin");
    const body = g.querySelector(".dg-car, .dg-env");
    const half: [number, number] = coin
      ? [num(coin, "r"), num(coin, "r")]
      : body
        ? [num(body, "width") / 2, num(body, "height") / 2]
        : [LOOK.carrier.envW / 2, LOOK.carrier.envW / 2];
    const edge = lines.find((e) => e.step === c.step && e.event === c.event) as LaidEdge;
    return { g, half, edge, step: c.step, start: c.start, depart: c.depart, arrive: c.arrive, end: c.end };
  });
}

/** 時刻 `t` 秒の運ぶ物の四角 */
export function carrierRect(m: Motion, c: Carried, t: number): Rect {
  const [x = Number.NaN, y = Number.NaN] = m.value(c.g, "transform", t) ?? [];
  return { x: x - c.half[0], y: y - c.half[1], w: c.half[0] * 2, h: c.half[1] * 2 };
}

/** 箱 `id` の部品。箱の名前の字を持つ部品の中から絵柄と置き場の枠を読む */
export function cardOf(m: Motion, id: string): Card | undefined {
  const box = m.rendered.layout.boxes.find((b) => b.id === id);
  if (!box) return undefined;
  const text = [...m.doc.querySelectorAll("text.dg-sn")].find((t) => t.textContent === box.name);
  const g = text?.parentElement;
  if (!text || !g) return undefined;
  const icon = rectOf(g.querySelector("rect.dg-ic"));
  const slot = rectOf(g.querySelector("rect.dg-slot"));
  return { id, name: box.name, cx: box.x + box.w / 2, ...(icon ? { icon } : {}), ...(slot ? { slot } : {}), nameTop: num(text, "y") - 13 * 0.8 };
}

/**
 * 箱 `id` の置き場の枠の四角の部品 (#3518)。置き場を持たない箱は空。
 * 枠はその間に座る物の幅に沿わせるので、幅の違う物が出入りする箱は幅ごとに枠の四角を持つ (#3723)
 */
export function slotFramesOf(m: Motion, id: string): Element[] {
  const box = m.rendered.layout.boxes.find((b) => b.id === id);
  const text = [...m.doc.querySelectorAll("text.dg-sn")].find((t) => t.textContent === box?.name);
  return [...(text?.parentElement?.querySelectorAll("rect.dg-slot") ?? [])];
}

/** 時刻 `t` 秒に見えている、箱 `id` の置き場の枠の四角 (#3723) */
export const shownSlots = (m: Motion, id: string, t: number): Rect[] =>
  slotFramesOf(m, id)
    .filter((el) => m.opacity(el, t) > 0.5)
    .map((el) => rectOf(el) as Rect);

/** 時刻 `t` 秒に、運ぶ物が箱 `id` の置き場に座っているか。着いて留まる間と、走り出す前に待つ間を数える (#3518) */
export const seatedAt = (list: Carried[], id: string, t: number): boolean =>
  list.some((c) => (c.edge.to === id && t >= c.arrive && t < c.end) || (c.edge.from === id && t >= c.start && t < c.depart));

/** 状態 `id` の右上の済んだ印を囲む四角 */
export function doneRect(m: Motion, id: string): Rect | undefined {
  const circle = m.doc.querySelector(`g[data-done="${id}"] circle.dg-done`);
  if (!circle) return undefined;
  const r = num(circle, "r");
  return { x: num(circle, "cx") - r, y: num(circle, "cy") - r, w: r * 2, h: r * 2 };
}

/** 運ぶ物が出発を待つ時刻。待つ間が無ければ `undefined` */
export const waiting = (c: Carried): number | undefined =>
  c.depart - c.start > 0.05 ? (c.start + c.depart) / 2 : undefined;
