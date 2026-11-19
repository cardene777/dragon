/**
 * 呼び出しの管の描き方 (#3389、#3398)。
 *
 * 呼んだ者ごとに 1 本の本管を引き、呼ぶ相手ごとに枝を分ける。管は太い外の管で描き、枝の根元に弁を置く。
 * 開いている呼び出しは、呼んだ者を出た所から呼ばれた者の名札まで呼び出しの色 (青) で光り、開いた時刻に弁の取っ手が倒れる。
 * 戻ると光が消えて取っ手が立つ。一番外の呼び出しが戻って全てが確定した段は、送り手から出る管を確定の色 (緑) で光らせる。
 * 開いている管と流れた値の管は、淡く太い帯の中を長さの違う 2 本の筋が流れる川の形で描く (Tracelyth #168)。
 * 呼び出しの種類の見た目 (処理を借りる管の 2 本線、書き込めない管の細さ) は呼び出しの種類のブロックの描き方 (`call/draw.ts`) が持つ。
 * この file は配管の図を描く部品 (`render/pipe.ts`) だけが読み、見本帳を開いた時に読む塊に入れない
 */
import type { PipeMain } from "../../kinds/pipe/layout";
import type { Point } from "../../layout/scene";
import { PIPE_TYPE } from "../../look/pipe";
import type { Motion } from "../../render/motion";
import { cssFont, r1 } from "../../render/parts";
import { kindCore } from "../call/draw";
import { cs } from "../color/draw";

/** 点の並びの道。角は丸めず、管の継ぎ目の形のまま描く */
export const lineOf = (points: readonly Point[]): string => `M ${points.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(" L ")}`;

/** 流れの切り抜きの名札の通し番号。図の中で同じ名札を 2 度使わない */
export const STREAM = { n: 0 };

/** 道 `d` を `style` の動きで見せていく切り抜き。切り抜きの中の管だけが見える */
export const maskOf = (id: string, d: string, style: string): string =>
  `<mask id="${id}" maskUnits="userSpaceOnUse" x="-9999" y="-9999" width="29999" height="29999"><path class="dg-pp-reveal dg-a" pathLength="1" style="${style}" d="${d}"/></mask>`;

/** 流れる筋の速さ (px 毎秒)。長い筋 `speed` と短い筋 `slow` */
const RIVER = { speed: 80, slow: 54 };

/** 時刻 `t0` に破線のずれが `o0` になり、`speed` で送り続ける動き */
const slide = (m: Motion, t0: number, speed: number, o0: number): string =>
  m.kf([[0, { "stroke-dashoffset": r1(o0 + speed * t0) }], [m.total, { "stroke-dashoffset": r1(o0 - speed * (m.total - t0)) }]]);

/** 流れる筋の時刻。`t0` から流し、`tEnd` は流れの終わり、`w` は筋の速さの倍率、`pre` は呼び出しが開く前から管を見せる管か */
export interface Stream {
  m: Motion;
  t0: number;
  tEnd: number;
  w: number;
  pre?: boolean;
}

// 淡く太い帯の中を、長さの違う 2 本の筋が違う速さで流れる (川の流れ)
export function dashMovers(d: string, g: Stream): string {
  const run = (o0: number, speed: number): string => slide(g.m, g.t0, speed * g.w, o0);
  return `<path class="mv-s1 dg-a" style="${run(0, RIVER.speed)}" d="${d}"/><path class="mv-s2 dg-a" style="${run(40, RIVER.slow)}" d="${d}"/>`;
}

/**
 * 川の形の管と、呼び出しの札とログの札と受け渡しの線の規則 (Tracelyth #168)。配管の図の規則 (`render/pipe.ts`) の後ろに足し、同じ名前の規則を上書きする
 */
export const FLOW_CSS = [
  ".dg-pp-ccase{fill:none;stroke:var(--line);stroke-width:8;stroke-linejoin:round;stroke-linecap:butt}",
  ".dg-pp-pcase{fill:none;stroke:var(--line);stroke-width:14;stroke-linejoin:round;stroke-linecap:butt}",
  ".dg-pp-ctrack{fill:none;stroke:color-mix(in srgb,var(--c) 34%,var(--surf));stroke-width:8;stroke-linejoin:round}",
  ".dg-pp-mtrack{fill:none;stroke:color-mix(in srgb,var(--pp-t) 40%,var(--surf));stroke-width:8;stroke-linejoin:round}",
  ".dg-pp-cdone{fill:none;stroke:color-mix(in srgb,var(--c) 34%,var(--surf));stroke-width:8;stroke-linejoin:round}",
  ".dg-pp-tpast{fill:none;stroke:color-mix(in srgb,var(--pp-t) 40%,var(--surf));stroke-width:8;stroke-linejoin:round}",
  ".mv-s1{fill:none;stroke:var(--k);stroke-width:4.5;stroke-linecap:round;stroke-dasharray:34 96;stroke-linejoin:round}",
  ".mv-s2{fill:none;stroke:var(--k);stroke-width:3.5;stroke-linecap:round;stroke-dasharray:16 64;opacity:.6;stroke-linejoin:round}",
  ".dg-pp-lcard{fill:var(--surf);stroke:var(--hair);stroke-width:1.5}",
  ".dg-pp-fn rect{fill:var(--surf);stroke:var(--c-blue);stroke-width:2}",
  ".dg-pp-fn .hr{fill:none;stroke:var(--hair);stroke-width:1.5}",
  `.dg-pp-fn .k{${cssFont({ ...PIPE_TYPE.chip, size: 13, weight: 600 })};fill:var(--mute)}`,
  `.dg-pp-fn .f{${cssFont({ ...PIPE_TYPE.chip, size: 14, weight: 700 })};fill:var(--c-blue)}`,
  `.dg-pp-fn .p{${cssFont({ ...PIPE_TYPE.chip, size: 13, weight: 500 })};fill:var(--ink2)}`,
  `.dg-pp-fn .n{${cssFont({ ...PIPE_TYPE.chip, size: 13, weight: 500 })};fill:var(--mute)}`,
  `.dg-pp-fn .v{${cssFont({ ...PIPE_TYPE.chip, size: 13, weight: 700 })};fill:var(--ink)}`,
  ".dg-pp-log .box{fill:var(--surf);stroke:var(--c);stroke-width:2}",
  ".dg-pp-log-provisional .box{stroke-dasharray:6 4}",
  ".dg-pp-log .tag{fill:var(--c)}",
  `.dg-pp-log .tagt{${cssFont({ ...PIPE_TYPE.chip, size: 11, weight: 700 })};fill:var(--on-c)}`,
  `.dg-pp-log .st{${cssFont({ ...PIPE_TYPE.chip, size: 11, weight: 700 })};fill:var(--ct)}`,
  `.dg-pp-log .k{${cssFont({ ...PIPE_TYPE.chip, size: 12, weight: 600 })};fill:var(--mute)}`,
  `.dg-pp-log .f{${cssFont({ ...PIPE_TYPE.chip, size: 13, weight: 700 })};fill:var(--ct)}`,
  `.dg-pp-log .n{${cssFont({ ...PIPE_TYPE.chip, size: 12, weight: 500 })};fill:var(--mute)}`,
  `.dg-pp-log .v{${cssFont({ ...PIPE_TYPE.chip, size: 12, weight: 700 })};fill:var(--ink)}`,
  ".dg-pp-log .hr{fill:none;stroke:var(--hair);stroke-width:1.5}",
  ".dg-pp-gulp{fill:none;stroke:var(--t-amber);stroke-width:4}",
  `.dg-pp-fn text{${cssFont({ ...PIPE_TYPE.chip, size: 13, weight: 700 })};fill:var(--c-blue)}`,
  ".dg-pp-avu{fill:color-mix(in srgb,var(--c-blue) 13%,#fff)}",
  ".dg-pp-glyph{fill:var(--c-blue)}",
  ".dg-pp-deep{display:none}",
  ".dg-pp-shine{fill:color-mix(in srgb,var(--ink) 4%,transparent)}",
  ".dg-pp-ctrack{stroke:color-mix(in srgb,var(--c) 22%,var(--surf));stroke-width:16}",
  ".dg-pp-mtrack{stroke:color-mix(in srgb,var(--pp-t) 62%,var(--surf));stroke-width:8}",
];

/** 本管と枝の外の管 */
export function callCase(main: PipeMain): string {
  const d = [main.points, ...main.branches.map((b) => b.points)]
    .filter((p) => p.length > 1)
    .map(lineOf)
    .join(" ");
  return `<path class="dg-pp-ccase" d="${d}"/>`;
}

/**
 * 光る管。`attrs` は部品の印 (`data-pipe-branch`、`data-pipe-call`、`data-pipe-pipe`)、`shown` は見える間の style。
 * 確定した段の管 (`good`) と流れの時刻 (`run`) を持たない管は、流れの済んだ管として確定の色か呼び出しの色で描く。
 * `run` を渡すと、淡く太い帯の中を筋が流れる管で描く (Tracelyth #168)。`draw` を渡すと、管がその style の動きで呼んだ者の側から見えていく
 */
export function litPipe(
  lane: { kind: string; width: number; points: Point[] },
  attrs: string,
  shown: string,
  good = false,
  draw = "",
  run: Omit<Stream, "w"> | undefined = undefined,
): string {
  const d = lineOf(lane.points);
  const tone = cs(good ? "green" : "blue");
  if (good || !run) return `<g class="dg-a" style="${shown}"><path${attrs} class="dg-pp-cdone" style="${tone}" d="${d}"/></g>`;
  const id = `dg-stream-${++STREAM.n}`;
  const mask = draw ? maskOf(id, d, draw) : "";
  const g: Stream = { m: run.m, t0: run.t0, tEnd: run.tEnd, w: 1, pre: run.pre };
  const look = `${tone};--k:var(--c);--w:1`;
  return (
    `<g class="dg-a" style="${shown}">${mask}<g${attrs} class="dg-pp-cstream" style="${look}"${draw ? ` mask="url(#${id})"` : ""}>` +
    `<path class="dg-pp-ctrack" d="${d}"/>${dashMovers(d, g)}</g>${kindCore(lane, d)}</g>`
  );
}
