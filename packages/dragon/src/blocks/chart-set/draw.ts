/**
 * 量の図の値の描き方 (#3560)。
 *
 * 段を送ると、弧と棒は段の始まりから `MOTION.chart.move` 秒で、前の段の値から新しい値へ動く。最初の段の前は値が無く、
 * 繰り返す前に 0 へ戻る。値が 0 の弧と棒は長さを 0 にし、濃さも 0 にして出さない。
 * ドーナツの弧は輪の円の線を `stroke-dasharray` の長さで切り、`stroke-dashoffset` で始まりの角度へ送る。円は 12 時の向きから描くよう回してある。
 * 隣の弧と続いて 1 本に見えないよう、弧の両端を `gap` の半分ずつ削る。
 * 横棒は一番大きい値の棒の長さの四角を、左端を軸に `scaleX` で値の割合まで縮める。
 * 折れ線 (#3802) は線を最初の点から結んだ 1 本の線にし、線の長さの `stroke-dasharray` を `stroke-dashoffset` で送って、
 * 段の始まりから前の段の点までの長さを新しい段の点までの長さへ伸ばす。
 * ドーナツの凡例の割合と横棒の端の値は段ごとの字で、同じ字が続く段は 1 つの字にまとめて出したままにする。
 * この file は量の図を描く部品 (`render/chart.ts`) だけが読み、見本帳を開いた時に読む塊に入れない (#3248)。
 */
import type { ChartArc } from "../../kinds/chart/layout";
import { CHART_LOOK } from "../../look/chart";
import { EASE, MOTION } from "../../look/values";
import { eased, type Frame, type Props } from "../../render/motion";
import { esc, r1, type Ctx } from "../../render/parts";
import { currentDesign } from "../../look/design";
import type { Span } from "../../timeline";

const r2 = (v: number): number => Math.round(v * 100) / 100;

/** SVG-only numeric counter driven by the same easing as the quantitative surface. */
export function countTo(
  ctx: Ctx,
  options: {
    x: number;
    y: number;
    from: number;
    to: number;
    start: number;
    end: number;
    cls: string;
    anchor?: "start" | "middle" | "end";
    format?: (value: number) => string;
    suffix?: { text: string; className: string };
  },
): string {
  if (!ctx.paper || ctx.figure || options.from === options.to) return "";
  const { x, y, from, to, start, end, cls, anchor = "start", format = String } = options;
  const count = Math.min(
    currentDesign().composition?.counterSamples ?? 20,
    Math.max(1, Math.ceil(Math.abs(to - from))),
  );
  const step = (end - start) / count;
  const decimals = Math.min(3, Math.max(0, String(to).split(".")[1]?.length ?? 0));
  let out = "";
  for (let i = 0; i < count; i++) {
    const value = Number((from + (to - from) * eased(EASE.inOut, i / count)).toFixed(decimals));
    const a = start + step * i;
    const b = a + step;
    const motion = ctx.m.kf([
      [0, { opacity: 0 }, "steps(1,end)"],
      [a, { opacity: 1 }, "steps(1,end)"],
      [b, { opacity: 0 }],
    ]);
    const unit = options.suffix
      ? `<tspan class="${esc(options.suffix.className)}">${esc(options.suffix.text)}</tspan>`
      : "";
    out += `<text class="${cls} dg-a" aria-hidden="true" text-anchor="${anchor}" x="${r1(x)}" y="${r1(y)}" style="${motion}" xml:space="preserve">${esc(format(value))}${unit}</text>`;
  }
  return out;
}

/** Keep the settled number legible from the exact end of the fill. */
export function numberVisible(ctx: Ctx, a: number, b: number): string {
  return ctx.paper
    ? ctx.m.kf([
        [0, { opacity: 0 }, "steps(1,end)"],
        [a, { opacity: 1 }, "steps(1,end)"],
        [b < ctx.m.last ? b : ctx.m.total, { opacity: b < ctx.m.last ? 0 : 1 }],
      ])
    : ctx.m.vis(a, b);
}

/** 段 `s` の値が動き始める時刻 */
export const movesAt = (ctx: Ctx, s: number): number => (ctx.t.steps[s] as Span).start + MOTION.edgeAt;

/**
 * 段ごとの見え方 `states` を、段の始まりから動いて移る keyframes の点にする。`empty` は最初の段の前と繰り返す前の見え方で、
 * 最初の段は `empty(states[0])` から、繰り返す前は最後の段の見え方から `empty(最後)` へ動く
 */
function stepFrames(ctx: Ctx, states: Props[], empty: (state: Props) => Props): Frame[] {
  const { m } = ctx;
  const first = states[0] ?? {};
  const frames: Frame[] = [[0, empty(first)]];
  let before = empty(first);
  states.forEach((state, s) => {
    const a = movesAt(ctx, s);
    frames.push([a, before, EASE.inOut], [a + MOTION.chart.move, state]);
    before = state;
  });
  frames.push([m.last, before, EASE.inOut], [m.total, empty(before)]);
  return frames;
}

/** ドーナツの弧の段ごとの見え方。`c` は輪の円の線の長さ */
function arcState(arc: ChartArc, c: number): Props {
  const length = (arc.sweep / 360) * c;
  const gap = Math.min(CHART_LOOK.donut.gap, length);
  return { "stroke-dasharray": `${r2(length - gap)} ${r2(c)}`, "stroke-dashoffset": r2(-((arc.start / 360) * c + gap / 2)), opacity: arc.sweep > 0 ? 1 : 0 };
}

/** 1 つの項目のドーナツの弧の動き。`arcs` は段ごとの弧、`r` は輪の線の真ん中の半径 */
export function arcMotion(arcs: ChartArc[], r: number, ctx: Ctx): string {
  const c = 2 * Math.PI * r;
  const empty = (state: Props): Props => ({ ...state, "stroke-dasharray": `0 ${r2(c)}`, opacity: 0 });
  return ctx.m.kf(stepFrames(ctx, arcs.map((arc) => arcState(arc, c)), empty));
}

/** 1 つの項目の横棒の動き。`ratios` は段ごとの、一番大きい値の棒に対する長さの割合 */
export function barMotion(ratios: number[], ctx: Ctx): string {
  const state = (ratio: number): Props => ({ transform: `scaleX(${Math.round(ratio * 1000) / 1000})`, opacity: ratio > 0 ? 1 : 0 });
  return ctx.m.kf(stepFrames(ctx, ratios.map(state), () => state(0)));
}

export function barWidthMotion(widths: number[], ctx: Ctx): string {
  const state = (width: number): Props => ({ width: `${r2(width)}px`, opacity: width > 0 ? 1 : 0 });
  return ctx.m.kf(stepFrames(ctx, widths.map(state), () => state(0)));
}

/**
 * 1 本の折れ線の動き (#3802)。`drawn` は段ごとの、最初の点からその段の点までの線の長さ、`length` は線の全ての長さ。
 * 値を書く前の段と、最初の段の前と、繰り返す前は長さ 0 にする
 */
export function lineMotion(drawn: number[], length: number, ctx: Ctx): string {
  const state = (d: number): Props => ({ "stroke-dashoffset": r2(length - d) });
  return ctx.m.kf(stepFrames(ctx, drawn.map(state), () => state(0)));
}

/** 同じ字が続く段のまとまり。`from` から `to` までの段 (`to` を含む) に字 `text` を出す */
export interface TextRun {
  from: number;
  to: number;
  text: string;
}

/** 段ごとの字を、同じ字が続く段のまとまりにする。字の無い段 (`undefined`) は出さない */
export function textRuns(texts: (string | undefined)[]): TextRun[] {
  const runs: TextRun[] = [];
  texts.forEach((text, s) => {
    const last = runs.at(-1);
    if (text === undefined) return;
    if (last && last.text === text && last.to === s - 1) last.to = s;
    else runs.push({ from: s, to: s, text });
  });
  return runs;
}

/** まとまりの字が見えている間。`appear` は段の始まりから字が出るまでで、最後の段の字は繰り返す前まで出す */
export function runSpan(run: TextRun, appear: number, ctx: Ctx): [number, number] {
  const { t, m } = ctx;
  const start = (t.steps[run.from] as Span).start + appear;
  const end = run.to === t.steps.length - 1 ? m.last : (t.steps[run.to] as Span).end;
  return [start, end];
}
