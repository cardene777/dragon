/**
 * 量の目盛りの大きさと置き方 (#3880)。手順の図と列の図の並べ方が、目盛りの置き場を空ける時に使う。
 *
 * 目盛りの大きさは、名前と、全ての段の値と上限の字と、増えた量の札と、上限を超えた札の字の幅から決まる。
 * 段の値は段の中の `gauge` の出来事が書いた総量で、書かない段は前の段の値を保ち、最初の値を書く前は 0。
 * 同じ箱の目盛りは宣言した順に縦に積み、積んだ目盛りの左の端を揃える。
 */
import { FIGURE_TEXT } from "../../figure-text";
import { textWidth } from "../../layout/measure";
import type { Rect, SceneGauge } from "../../layout/scene";
import { type ColorKey, LOOK, TYPE } from "../../look/values";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import type { Gauge } from "./block";

const G = LOOK.gauge;

/** 目盛りの字のうち最も小さい字の大きさ。図を枠に収めた時にこの字が読めるかで、列の図の並べ方を選ぶ */
export const GAUGE_TEXT_MIN = Math.min(TYPE.gaugeName.size, TYPE.gaugeValue.size, TYPE.gaugeCaption.size, TYPE.gaugeChip.size, TYPE.gaugeOver.size);

/** 宣言した目盛り。描く処理の形の根の `gauges` の欄 */
export const gaugesOf = (diagram: DiagramModel): Gauge[] => diagram.gauges ?? [];

/** 数の字。足し引きで出る小数の端数を落とす */
export const numberText = (n: number): string => String(Number(n.toFixed(10)));

/** 値と上限と単位の字 (「40 / 100 USDC」、上限の無い目盛りは「3 件」) */
export function valueText(gauge: Gauge, value: number): string {
  const amount = gauge.limit === undefined ? numberText(value) : `${numberText(value)} / ${numberText(gauge.limit)}`;
  return gauge.unit === undefined ? amount : `${amount} ${gauge.unit}`;
}

/** 増えた量か減った量の札の字。減った量の印は字の幅が足し算の印と揃う負の印 (U+2212) */
export const deltaText = (delta: number): string => (delta >= 0 ? `+${numberText(delta)}` : `−${numberText(-delta)}`);

/** 段ごとの目盛りの値。`values[s]` は段 `s` の終わりの値で、書かない段は前の段の値を保つ */
export function gaugeValues(diagram: DiagramModel, id: string): number[] {
  let now = 0;
  return diagram.steps.map((step) => {
    for (const event of step.events) if (event.type === "gauge" && event.gauge === id) now = event.value;
    return now;
  });
}

/** 段 `s` で値が変わった量。変わらない段は持たない */
export function gaugeDeltas(values: number[]): Map<number, number> {
  const out = new Map<number, number>();
  values.forEach((value, s) => {
    const before = s === 0 ? 0 : (values[s - 1] ?? 0);
    if (value !== before) out.set(s, value - before);
  });
  return out;
}

/** 上限を超えた段の札の字。宣言の `over` か、言葉ごとの既定の字 */
export const overText = (gauge: Gauge, lang: NotationLang): string => gauge.over ?? FIGURE_TEXT[lang].gaugeOver;

/** 目盛り 1 つの幅と高さと、棒の幅。棒を描かない目盛りの棒の幅は 0 */
export interface GaugeSize {
  w: number;
  h: number;
  bar: number;
}

/** 目盛り `gauge` の大きさ。全ての段の値の字と札が収まる */
export function gaugeSize(diagram: DiagramModel, gauge: Gauge, lang: NotationLang): GaugeSize {
  const values = gaugeValues(diagram, gauge.id);
  const deltas = [...gaugeDeltas(values).values()];
  const nameW = textWidth(gauge.name, TYPE.gaugeName);
  const valueW = Math.max(...[0, ...values].map((v) => textWidth(valueText(gauge, v), TYPE.gaugeValue)));
  const chipW = deltas.length === 0 ? 0 : G.chip.gap + Math.max(...deltas.map((d) => textWidth(deltaText(d), TYPE.gaugeChip) + G.chip.padX * 2));
  if (gauge.limit === undefined) return { w: nameW + G.textGap + valueW + chipW, h: G.row, bar: 0 };
  const limit = gauge.limit;
  const over = values.some((v) => v > limit);
  const bar = Math.max(G.w, nameW + G.textGap + valueW);
  const overW = over ? textWidth(overText(gauge, lang), TYPE.gaugeOver) + G.over.padX * 2 : 0;
  const h = G.barTop + G.bar + G.captionRoom + (over ? G.over.gap + G.over.h : 0);
  return { w: Math.max(bar + chipW, overW), h, bar };
}

/** 目盛り `gauge` を、左上を `x` と `y` に置いて並べた形にする。`color` は棒を塗る色の役 */
export function placeGauge(gauge: Gauge, size: GaugeSize, x: number, y: number, color: ColorKey, lang: NotationLang): SceneGauge {
  const bar: (Rect & { limitX: number }) | undefined =
    gauge.limit === undefined ? undefined : { x, y: y + G.barTop, w: size.bar, h: G.bar, limitX: x + size.bar * G.limitAt };
  return {
    id: gauge.id,
    name: gauge.name,
    ...(gauge.on !== undefined ? { on: gauge.on } : {}),
    ...(gauge.unit !== undefined ? { unit: gauge.unit } : {}),
    ...(gauge.limit !== undefined ? { limit: gauge.limit } : {}),
    over: overText(gauge, lang),
    caption: FIGURE_TEXT[lang].gaugeLimit,
    color,
    x,
    y,
    w: size.w,
    h: size.h,
    baseline: y + G.baseline,
    ...(bar ? { bar } : {}),
  };
}

/** 積んだ目盛りの組。`w` は最も広い目盛りの幅、`h` は積んだ目盛りの高さの和と間 */
export interface GaugeStack {
  gauges: Gauge[];
  sizes: GaugeSize[];
  w: number;
  h: number;
}

/** 箱 `on` を指す目盛りを宣言した順に積んだ組。`on` を渡さない時は、箱を指さない目盛り (図の上の帯) の組 */
export function gaugeStack(diagram: DiagramModel, on: string | undefined, lang: NotationLang): GaugeStack {
  const gauges = gaugesOf(diagram).filter((g) => g.on === on);
  const sizes = gauges.map((g) => gaugeSize(diagram, g, lang));
  const w = Math.max(0, ...sizes.map((s) => s.w));
  const h = sizes.reduce((sum, s, k) => sum + s.h + (k > 0 ? G.stack : 0), 0);
  return { gauges, sizes, w, h };
}

/** 積んだ目盛りの組を、左上を `x` と `y` に置く */
export function placeStack(stack: GaugeStack, x: number, y: number, color: ColorKey, lang: NotationLang): SceneGauge[] {
  let top = y;
  return stack.gauges.map((gauge, k) => {
    const size = stack.sizes[k] as GaugeSize;
    const placed = placeGauge(gauge, size, x, top, color, lang);
    top += size.h + G.stack;
    return placed;
  });
}

/** 箱の下に目盛りを積むのに要る高さ。目盛りを持たない箱は 0 */
export const roomUnder = (stack: GaugeStack): number => (stack.gauges.length === 0 ? 0 : G.gap + stack.h);
