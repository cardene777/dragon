/**
 * 量の目盛りの描き方 (#3880)。見た目の元は本人が選んだ見本の案 (箱の下の横の棒と「40 / 100 USDC」の字)。
 *
 * 目盛りは 1 行目の左に名前を、棒の右の端に揃えて値と上限の字を置き、その下に横の棒を引く。上限の所に点線を引き、点線の下に「上限」の字を置く。
 * 値は段の中の `gauge` の出来事の時刻に変わり、値ごとの組 (`data-gauge-value`) を次に値が変わるまで見せる。
 * 組は、その値を段の終わりに見せる段の番号を `data-steps` に持つ。新しい値の棒は前の値の長さから伸びるか縮む。
 * 上限を超えた値は、棒を上限の点線で止めて超えた分だけを赤で伸ばし、値の字を赤にして、目盛りの下に赤い札を出す。
 * 値が変わった段は、変わった時刻からその段の終わりまで、棒の右に増えた量か減った量の札 (`data-gauge-delta`) を出す。
 * 上限を書かない目盛りは棒を描かず、名前の右に値と単位の字を置き、札は値の字の右に出す。
 */
import { textWidth } from "../../layout/measure";
import type { SceneGauge } from "../../layout/scene";
import { LOOK, MOTION, TYPE } from "../../look/values";
import { type Ctx, cssFont, esc, r1, write } from "../../render/parts";
import type { DiagramModel } from "../../schema";
import type { Span } from "../../timeline";
import { cs } from "../color/draw";
import { deltaText, gaugesOf, numberText, valueText } from "./place";

const G = LOOK.gauge;

/** 目盛りの見た目の規則。目盛りを持つ図の SVG にだけ書く */
export const GAUGE_CSS =
  `.dg-gn{${cssFont(TYPE.gaugeName)};fill:var(--ink)}` +
  `.dg-gv{${cssFont(TYPE.gaugeValue)};fill:var(--ink)}` +
  ".dg-gv-over{fill:var(--t-rose)}" +
  ".dg-gk{fill:var(--sunk)}" +
  ".dg .dg-gf{fill:var(--c);transform-box:fill-box;transform-origin:left center}" +
  ".dg-go{fill:var(--c-rose)}" +
  `.dg-gm{fill:none;stroke:var(--mute);stroke-width:${G.dash};stroke-dasharray:3 3}` +
  `.dg-gc{${cssFont(TYPE.gaugeCaption)};fill:var(--mute)}` +
  `.dg-gd rect{fill:color-mix(in srgb,var(--c) ${G.fill}%,var(--surf))}` +
  `.dg-gdt{${cssFont(TYPE.gaugeChip)};fill:var(--ct)}` +
  `.dg-gx rect{fill:color-mix(in srgb,var(--c-rose) ${G.overFill}%,var(--surf));stroke:color-mix(in srgb,var(--c-rose) ${G.overEdge}%,transparent)}` +
  `.dg-gxt{${cssFont(TYPE.gaugeOver)};fill:var(--t-rose)}`;

/** 値の 1 つの間。`from` から `to` まで見せ、`steps` はこの値を段の終わりに見せる段 */
interface Span2 {
  value: number;
  before: number;
  from: number;
  to: number;
  steps: number[];
}

/** 目盛り `id` の値の移り変わり。最初の値を書くまでは 0 を見せる */
function spansOf(diagram: DiagramModel, ctx: Ctx, id: string): { spans: Span2[]; chips: { step: number; at: number; delta: number }[] } {
  const changes = ctx.t.events
    .flatMap((time) => {
      const event = diagram.steps[time.step]?.events[time.event];
      return event?.type === "gauge" && event.gauge === id ? [{ step: time.step, at: time.at, value: event.value }] : [];
    })
    .sort((a, b) => a.at - b.at);
  const spans: Span2[] = [{ value: 0, before: 0, from: 0, to: ctx.m.last, steps: [] }];
  const chips: { step: number; at: number; delta: number }[] = [];
  for (const change of changes) {
    const now = spans.at(-1) as Span2;
    if (change.value === now.value) continue;
    now.to = change.at;
    chips.push({ step: change.step, at: change.at, delta: change.value - now.value });
    spans.push({ value: change.value, before: now.value, from: change.at, to: ctx.m.last, steps: [] });
  }
  // 段の終わりに見せる値の組。段の終わりより前に始まった最後の組
  ctx.t.steps.forEach((step, s) => {
    const shown = [...spans].reverse().find((span) => span.from <= step.end + 1e-9);
    shown?.steps.push(s);
  });
  return { spans, chips };
}

/** 段 `step` の終わりの時刻 */
const stepEnd = (ctx: Ctx, step: number): number => (ctx.t.steps[step] as Span | undefined)?.end ?? ctx.m.last;

/** 目盛り 1 つ */
function gauge(g: SceneGauge, diagram: DiagramModel, ctx: Ctx): string {
  const declared = gaugesOf(diagram).find((d) => d.id === g.id);
  if (!declared) return "";
  const { spans, chips } = spansOf(diagram, ctx, g.id);
  const { m, ink } = ctx;
  const parts: string[] = [write(ink, "dg-gn", g.x, g.baseline, g.name, TYPE.gaugeName)];
  const bar = g.bar;
  const limit = g.limit;
  // 値の字の右の端。棒を描く目盛りは棒の右の端、棒を描かない目盛りは名前の右に置いた値の字の右の端
  const widest = Math.max(...spans.map((s) => textWidth(valueText(declared, s.value), TYPE.gaugeValue)));
  const valueRight = bar ? bar.x + bar.w : g.x + textWidth(g.name, TYPE.gaugeName) + G.textGap + widest;
  if (bar && limit !== undefined) {
    parts.push(`<rect class="dg-gk" x="${r1(bar.x)}" y="${r1(bar.y)}" width="${r1(bar.w)}" height="${G.bar}" rx="${G.bar / 2}"/>`);
    parts.push(`<line class="dg-gm" x1="${r1(bar.limitX)}" y1="${r1(bar.y - G.tick)}" x2="${r1(bar.limitX)}" y2="${r1(bar.y + G.bar + G.tick)}"/>`);
    parts.push(write(ink, "dg-gc", bar.limitX, bar.y + G.bar + G.caption, g.caption, TYPE.gaugeCaption, undefined, "middle"));
  }
  for (const span of spans) {
    const shown: [number, number][] = [[span.from, span.to]];
    const inner: string[] = [];
    const over = limit !== undefined && span.value > limit;
    if (bar && limit !== undefined) {
      const lw = bar.limitX - bar.x;
      const fill = (Math.min(span.value, limit) / limit) * lw;
      const was = (Math.min(span.before, limit) / limit) * lw;
      // 新しい値の棒は前の値の長さから伸びるか縮む
      const grow = fill > 0 && span.from > 0 ? m.kf([[span.from, { transform: `scaleX(${Math.round((was / fill) * 1000) / 1000})` }], [span.from + MOTION.chart.move, { transform: "scaleX(1)" }]]) : "";
      if (fill > 0) inner.push(`<rect class="dg-gf${grow ? " dg-a" : ""}" x="${r1(bar.x)}" y="${r1(bar.y)}" width="${r1(fill)}" height="${G.bar}" rx="${G.bar / 2}"${grow ? ` style="${grow}"` : ""}/>`);
      if (over) {
        const extra = Math.min(span.value - limit, limit * G.overMost);
        inner.push(`<rect class="dg-go" x="${r1(bar.limitX)}" y="${r1(bar.y)}" width="${r1((extra / limit) * lw)}" height="${G.bar}" rx="${G.bar / 2}"/>`);
      }
    }
    const text = valueText(declared, span.value);
    const x = valueRight - textWidth(text, TYPE.gaugeValue);
    inner.push(write(ink, over ? "dg-gv dg-gv-over" : "dg-gv", x, g.baseline, text, TYPE.gaugeValue, shown));
    if (over && bar) {
      const w = textWidth(g.over, TYPE.gaugeOver) + G.over.padX * 2;
      const y = bar.y + G.bar + G.captionRoom + G.over.gap;
      const cx = bar.x + bar.w / 2;
      const left = Math.max(g.x, Math.min(cx - w / 2, g.x + g.w - w));
      ink.push({ text: g.over, rect: { x: left, y, w, h: G.over.h }, shown, boxed: true });
      inner.push(
        `<g class="dg-gx" data-gauge-over=""><rect x="${r1(left)}" y="${r1(y)}" width="${r1(w)}" height="${G.over.h}" rx="${G.over.h / 2}"/>` +
          `<text class="dg-gxt" x="${r1(left + w / 2)}" y="${r1(y + G.over.h / 2 + TYPE.gaugeOver.size * 0.35)}" text-anchor="middle">${esc(g.over)}</text></g>`,
      );
    }
    parts.push(`<g class="dg-gs dg-a" data-gauge-value="${numberText(span.value)}" data-steps="${span.steps.join(" ")}" style="${m.vis(span.from, span.to)}">${inner.join("")}</g>`);
  }
  // 増えた量の札は、棒の右か、棒を描かない目盛りの値の字の右に、変わった時刻からその段の終わりまで出す
  chips.forEach((chip, k) => {
    const text = deltaText(chip.delta);
    const w = textWidth(text, TYPE.gaugeChip) + G.chip.padX * 2;
    const x = valueRight + G.chip.gap;
    const mid = bar ? bar.y + G.bar / 2 : g.baseline - TYPE.gaugeValue.size * 0.35;
    const y = mid - G.chip.h / 2;
    // 同じ段で値がもう一度変わる時は、次の札が出る時刻に消す
    const next = chips[k + 1]?.at ?? Number.POSITIVE_INFINITY;
    const until = Math.max(chip.at + MOTION.fade, Math.min(stepEnd(ctx, chip.step), next));
    ink.push({ text, rect: { x, y, w, h: G.chip.h }, shown: [[chip.at, until]], boxed: true });
    parts.push(
      `<g class="dg-gd dg-a" data-gauge-delta="${esc(text)}" data-step="${chip.step}" style="${m.vis(chip.at, until)}">` +
        `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${G.chip.h}" rx="${G.chip.h / 2}"/>` +
        `<text class="dg-gdt" x="${r1(x + w / 2)}" y="${r1(mid + TYPE.gaugeChip.size * 0.35)}" text-anchor="middle">${esc(text)}</text></g>`,
    );
  });
  return `<g class="dg-gauge" data-gauge="${esc(g.id)}"${g.on === undefined ? "" : ` data-on="${esc(g.on)}"`} style="${cs(g.color)}">${parts.join("")}</g>`;
}

/** 並べた目盛りを全て描く。目盛りを持たない図は空の字 */
export function drawGauges(gauges: readonly SceneGauge[] | undefined, diagram: DiagramModel, ctx: Ctx): string {
  return (gauges ?? []).map((g) => gauge(g, diagram, ctx)).join("");
}
