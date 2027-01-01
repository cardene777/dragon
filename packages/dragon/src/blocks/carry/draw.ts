/**
 * 運ぶ物の描き方 (#3345)。
 *
 * 運ぶ物は封筒、値を書いた札、硬貨のどれかの形で線の上を走る。走り出す前は待つ点に居て、
 * 着いた先へ寄って次の同じ主役が出発するまで留まる。いつ見えるかは `timing.ts` が出した間を読む。
 */
import { hasWide, textWidth } from "../../layout/measure";
import { along, carrierHalf, type Point, pathLength, type SceneEdge } from "../../layout/scene";
import { type Corner, LOOK, TYPE } from "../../look/values";
import { partRadius } from "../../render/corner";
import type { Ink } from "../../render/ink";
import { framesAt, type Frame } from "../../render/motion";
import { type Ctx, easeInOut, esc, r1 } from "../../render/parts";
import { objectInkFrames } from "../../render/reveal";
import { glyph as iconGlyph } from "../icon/draw";
import type { CarrierTime } from "./timing";
import { clipTag, exportTagTrack, tagShift } from "./tag";

function carrierShape(e: SceneEdge, sh: string, corner: Corner): string {
  const C = LOOK.carrier;
  if (e.carry.kind === "icon") return iconGlyph(e.carry.name, 0, 0, C.envW / 24);
  if (e.carry.kind === "coin")
    return `<circle class="dg-coin" r="${C.coinR}"/><circle class="dg-coin-in" r="${C.coinIn}"/>`;
  if (e.carry.kind === "tag") {
    const text = e.carry.text;
    const ja = hasWide(text);
    const w = textWidth(text, ja ? TYPE.carrierJa : TYPE.carrier) + C.tagPadX * 2;
    return `<rect class="dg-car" x="${r1(-w / 2)}" y="${-C.tagH / 2}" width="${r1(w)}" height="${C.tagH}" rx="${partRadius(corner, C.tagH / 2)}" ${sh}/><text class="dg-car-t${ja ? " dg-car-tj" : ""}" y="${LOOK.baseline.carrier}" text-anchor="middle">${esc(text)}</text>`;
  }
  return `<rect class="dg-env" x="${-C.envW / 2}" y="${-C.envH / 2}" width="${C.envW}" height="${C.envH}" rx="${partRadius(corner, 3)}" ${sh}/><path class="dg-env-in" d="M -8 -4.5 L 0 1.5 L 8 -4.5"/>`;
}

/**
 * 運ぶ物。走り出す前は待つ点 (`wait`) に居て、そこから線の始まりへ出て線の上を走り、
 * 着いた先 (`settle`) へ寄って、次の同じ主役が出発するまで留まる。
 */
export function carrier(e: SceneEdge, time: CarrierTime, ctx: Ctx): string {
  const { m } = ctx;
  const n = LOOK.carrier.samples;
  const half = carrierHalf(e.carry);
  const exportingTag = ctx.exportPlayback && e.carry.kind === "tag";
  const clearTrack = ctx.cargoObstacles !== undefined && !e.settle;
  const track = exportingTag || clearTrack ? exportTagTrack(ctx, e, e.points, half) : undefined;
  if (exportingTag && !track) return "";
  const route = e.wait && !track ? [e.wait, ...e.points] : e.points;
  const length = pathLength(route);
  const begin = track ? Number.parseFloat(track.from) / 100 : 0;
  const finish = track ? Number.parseFloat(track.to) / 100 : 1;
  const { depart: a, arrive: b, start: from, end: gone } = time;
  const path: [number, number, number][] = [];
  for (let k = 0; k <= n; k++) {
    const [x, y] = along(route, (begin + (finish - begin) * easeInOut(k / n)) * length);
    path.push([a + ((b - a) * k) / n, x, y]);
  }
  const first = path[0] as [number, number, number];
  const lastPoint = path[path.length - 1] as [number, number, number];
  const settle = track ? undefined : e.settle;
  const rest: Point = settle ?? [lastPoint[1], lastPoint[2]];
  const pts: [number, number, number][] = [[0, first[1], first[2]], ...path];
  const settledAt = Math.min(b + 0.3, Math.max(gone, b + 0.01));
  if (settle) pts.push([settledAt, rest[0], rest[1]]);
  pts.push([gone, rest[0], rest[1]], [m.total, rest[0], rest[1]]);
  const fade = gone < m.last ? 0.05 : 0.18;
  const rests = settle !== undefined;
  const leave = Math.min(m.finish, rests ? gone : b);
  const fadedAt = Math.min(m.finish, leave + fade);
  const appear = ctx.paper && !(rests && e.wait) ? a : from;
  const tagOnPaper = ctx.pagePlayback && e.carry.kind === "tag" && !track;
  const [dx, dy] = track?.shift ?? (tagOnPaper ? tagShift(ctx, e, half) : [0, 0]);
  // 運ぶ物は、走り出しを待つ間と着いて留まる間を記録する。走っている途中は数えない (#3175, #3176)
  const [hx, hy] = half;
  const name = e.carry.kind === "tag" ? e.carry.text : e.carry.kind === "coin" ? "コイン" : "手紙";
  // 札は書き手の字なので部品の種類を持たず、硬貨と封筒は知らせる文の言葉で呼ぶ (#3184)
  const part: Pick<Ink, "part"> =
    e.carry.kind === "tag" ? {} : { part: { kind: e.carry.kind === "coin" ? "coin" : "envelope" } };
  const box = (p: Point) => ({ x: p[0] + dx - hx, y: p[1] + dy - hy, w: hx * 2, h: hy * 2 });
  if (a > appear)
    ctx.ink.push({
      text: name,
      rect: box([first[1], first[2]]),
      shown: [[appear, a]],
      boxed: true,
      ...part,
    });
  const disappear = ctx.paper ? (rests ? leave : fadedAt) : gone;
  ctx.ink.push({ text: name, rect: box(rest), shown: [[b, disappear]], boxed: true, ...part });
  // 次の運ぶ物と入れ替わる時は、重なって 2 つに見えないよう素早く消す
  const visibility: Frame[] = ctx.paper
    ? [
        [0, { opacity: 0 }, "step-end"],
        [appear, { opacity: 1 }, rests ? "step-end" : "linear"],
        ...(rests
          ? leave < m.finish
            ? [[leave, { opacity: 0 }] as Frame]
            : []
          : ([
              [leave, { opacity: 1 }],
              [fadedAt, { opacity: 0 }],
            ] as Frame[])),
      ]
    : m.blink(from + 0.02, gone, fade);
  const seated = ctx.paper && rests ? objectInkFrames(ctx, [e.to]) : [];
  const shape = carrierShape(e, ctx.sh, ctx.corner);
  const glyph =
    tagOnPaper || track ? `<g transform="translate(${r1(dx)} ${r1(dy)})">${shape}</g>` : shape;
  const ink: Frame[] = seated.length
    ? [
        [0, { opacity: 1 }, "step-end"],
        [settledAt, { opacity: framesAt(seated, settledAt).opacity ?? 1 }],
        ...seated.filter(([at]) => at > settledAt),
      ]
    : [];
  const moving = `<g class="dg-a"${ctx.paper ? ' data-reveal="carrier"' : ""} style="${m.move(pts, visibility)}">${ink.length ? `<g class="dg-a" style="${m.kf(ink)}">${glyph}</g>` : glyph}</g>`;
  return tagOnPaper ? clipTag(ctx, `legacy-${e.step}-${e.event}`, moving) : moving;
}
