/**
 * 段ごとの組 (`data-dg-only`) に描く図の、組の見えている間と動き (#3846、#4178)。
 *
 * 持ち主ごとのカードの図と物の集まりの図と部品の対応の図は、段ごとに変わる部品を段の組に描く。
 * 段の組はその段の間だけ見え、`data-dg-only` に段の番号を持つ。再生の部品は止め絵の間、今の段のほかの組に `hidden` を付ける (`player.ts`)。
 * この file は段の組を描く種類の描き方だけが読み、最初に読む script に入れない
 */
import { EASE, MOTION } from "../look/values";
import type { Shown } from "./ink";
import type { Frame } from "./motion";
import type { Ctx } from "./parts";
import { sceneInk } from "./reveal";

/** 段 `s` の組が見えている間。最初の段は図の始まりから (最初の段の前の全体も最初の段の出来事より前の形で見せる)、最後の段は繰り返す前まで */
export function windowOf(ctx: Ctx, s: number): Shown {
  const { steps } = ctx.t;
  const next = steps[s + 1];
  return [s === 0 ? 0 : (steps[s]?.start ?? 0), next ? next.start : ctx.m.last];
}

/** 段の組の動き。段の始まりに一瞬で替わり、最後の段は繰り返す前に消えていく */
export function stepStyle(ctx: Ctx, s: number): string {
  const { m } = ctx;
  const [a, b] = windowOf(ctx, s);
  if (ctx.paper) return sceneInk(ctx, [[a, s === ctx.t.steps.length - 1 ? m.finish : b]]);
  const cut = MOTION.lineup.cut;
  const frames: Frame[] =
    a <= 0
      ? [[0, { opacity: 1 }]]
      : [
          [0, { opacity: 0 }],
          [a - cut, { opacity: 0 }],
          [a, { opacity: 1 }],
        ];
  if (s === ctx.t.steps.length - 1)
    frames.push([b, { opacity: 1 }, EASE.inOut], [m.total, { opacity: 0 }]);
  else frames.push([b, { opacity: 1 }], [b + cut, { opacity: 0 }], [m.total, { opacity: 0 }]);
  return m.kf(frames);
}

/** 段 `s` の組。`data-dg-only` に段の番号を持つ */
export const stepGroup = (ctx: Ctx, s: number, body: string): string =>
  body === "" ? "" : `<g data-dg-only="${s}" class="dg-a" style="${stepStyle(ctx, s)}">${body}</g>`;

/** 段 `s` の出来事 `event` が起きる時刻。時刻の表に無ければ段の始まり */
export const eventAt = (ctx: Ctx, s: number, event: number | undefined): number =>
  (event === undefined
    ? undefined
    : ctx.t.events.find((e) => e.step === s && e.event === event)?.at) ??
  ctx.t.steps[s]?.start ??
  0;
