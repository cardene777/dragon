/**
 * 舞台の検査の場面 (#3597) を描く部品。
 *
 * 3 つの見た目 (回路と信号、書類と判、立体の検査場) は、同じ出来事の時刻 (`deliver`、`unseal`、`probe`、`verdict`) で動く。
 * 出来事の時刻は時刻の表の線の時刻 (`timeline.edges`) から引き、検査 1 つの時刻の前半で今の検査へ動き、後半で読み、終わりに印を出す。
 * 押す前は検査の一覧と箱だけを出し、押した回の出来事だけを動かす。
 * 止まって見えている字は全て字の重なりを数える記録 (`ctx.ink`) に足す。走っている物の字は記録しない。
 * 図の一番外の `g` は見た目の名前を `data-look` に持つ。
 */
import type { InspectLayout, IsoGeom, CircuitGeom, PaperGeom } from "../inspect-layout";
import { INSPECT_TYPE as INSPECT_LAYOUT_TYPE, isoPoint } from "../inspect-layout";
import { clip, type StageLayout, wrapText } from "../stage-layout";
import { hasWide, textBox, textWidth } from "../layout/measure";
import type { Point } from "../layout/scene";
import { INSPECT_LOOK, INSPECT_TYPE } from "../look/inspect";
import { EASE, LOOK, type TextStyle } from "../look/values";
import type { Timeline } from "../timeline";
import type { Shown } from "./ink";
import type { Frame } from "./motion";
import { type Ctx, cssFont as font, esc, r1, sansOf } from "./parts";
import { drawStageAnswer, momentTimes, STAGE_CSS, shownKfOf } from "./stage";

const S = LOOK.stroke;
const T = INSPECT_LAYOUT_TYPE;
const INF = Number.POSITIVE_INFINITY;
/** 検査 1 つの時刻のうち、今の検査へ動く長さ */
const TRAVEL = 0.3;

const textCss = (name: string, style: TextStyle, fill: string): string =>
  `.${name}{${font(style)};fill:${fill}}.${name}j{${font(sansOf(style))}}`;
const cls = (base: string, text: string): string => (hasWide(text) ? `${base} ${base}j` : base);

const PAPER = INSPECT_LOOK.paper;

const INSPECT_CSS = [
  `.dg-in-blk{fill:var(--surf);stroke:var(--line);stroke-width:${S.slot}}`,
  `.dg-in-board{fill:var(--sunk);stroke:var(--line);stroke-width:${S.slot}}`,
  `.dg-in-chip{fill:var(--surf);stroke:var(--line);stroke-width:${S.slot}}`,
  `.dg-in-trace{fill:none;stroke:var(--line);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}`,
  `.dg-in-lit{fill:none;stroke:var(--c-blue);stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round}`,
  `.dg-in-wire{fill:none;stroke:var(--line);stroke-width:2;stroke-dasharray:4 4}`,
  textCss("dg-in-nm", T.name, "var(--ink)"),
  textCss("dg-in-nt", T.note, "var(--mute)"),
  textCss("dg-in-cap", T.caption, "var(--mute)"),
  textCss("dg-in-val", T.value, "var(--ink)"),
  textCss("dg-in-ok", T.value, "var(--t-green)"),
  textCss("dg-in-ng", T.value, "var(--t-amber)"),
  textCss("dg-in-okc", T.caption, "var(--t-green)"),
  textCss("dg-in-ngc", T.caption, "var(--t-amber)"),
  textCss("dg-in-key", T.note, "var(--t-violet)"),
  textCss("dg-in-pk", T.caption, "var(--on-c)"),
  `.dg-in-glyph{${font(INSPECT_TYPE.glyph)}}`,
  `.dg-in-p-sheet{fill:${PAPER.sheet}}`,
  `.dg-in-p-shadow{fill:${INSPECT_LOOK.shade};opacity:.28}`,
  `.dg-in-p-rule{stroke:${PAPER.rule};stroke-width:1}`,
  textCss("dg-in-p-nm", T.name, PAPER.ink),
  textCss("dg-in-p-nt", T.note, PAPER.mute),
  textCss("dg-in-p-cap", T.caption, PAPER.mute),
  textCss("dg-in-p-title", T.value, PAPER.ink),
  `.dg-in-p-hanko{${font(INSPECT_TYPE.hanko)};fill:${PAPER.hanko}}`,
  `.dg-in-i-sign{fill:var(--surf);stroke:var(--line);stroke-width:${S.slot}}`,
].join("");

/** 出来事 1 つの時刻。`a` で始まり `b` で終わる */
type Span2 = [number, number];

/** 押した回の出来事の時刻 */
interface Times {
  deliver?: Span2;
  unseal?: Span2;
  probes: (Span2 | undefined)[];
  verdict?: Span2;
  /** 全て通ったか。押していない間は持たない */
  ok?: boolean;
}

function timesOf(inspect: InspectLayout, timeline: Timeline): Times {
  const out: Times = { probes: inspect.inspect.tests.map(() => undefined) };
  for (const mo of inspect.moments) {
    const edge = timeline.edges.find((t) => t.step === mo.step && t.event === mo.event);
    const span = timeline.steps[mo.step];
    const a = edge?.start ?? span?.start ?? 0;
    const b = edge?.drawn ?? a;
    if (mo.type === "deliver") out.deliver = [a, b];
    else if (mo.type === "unseal") out.unseal = [a, b];
    else if (mo.type === "probe" && mo.n !== undefined) out.probes[mo.n] = [a, b];
    else if (mo.type === "verdict") {
      out.verdict = [a, b];
      out.ok = mo.ok;
    }
  }
  return out;
}

/** 値の並びを、替わる時刻で区切った見えている間に直す */
function phases<V>(changes: [number, V][]): { value: V; from: number; to: number }[] {
  const sorted = [...changes].sort((x, y) => x[0] - y[0]);
  return sorted.map(([from, value], i) => ({ value, from, to: sorted[i + 1]?.[0] ?? INF }));
}

/** 描く道具。字と見えている間と動きを組む */
class Pen {
  constructor(private readonly ctx: Ctx) {}

  get m(): Ctx["m"] {
    return this.ctx.m;
  }

  shown(ranges: Shown[]): string {
    return shownKfOf(this.ctx.m, ranges);
  }

  /** 字を 1 つ書き、見えている間を記録する。`shown` を渡さない字は初めから最後まで出す */
  text(
    base: string,
    x: number,
    y: number,
    said: string,
    style: TextStyle,
    shown?: Shown,
    anchor?: "middle",
    extra = "",
  ): string {
    if (said === "") return "";
    this.ctx.ink.push({
      text: said,
      rect: textBox(said, x, y, style, anchor),
      shown: [shown ?? [0, INF]],
    });
    const still = !shown || (shown[0] <= 0 && !Number.isFinite(shown[1]));
    const motion = still
      ? extra === ""
        ? ""
        : ` style="${extra}"`
      : ` style="${this.shown([shown])}${extra === "" ? "" : `;${extra}`}"`;
    return `<text class="${cls(base, said)}${still ? "" : " dg-a"}" x="${r1(x)}" y="${r1(y)}"${anchor ? ` text-anchor="${anchor}"` : ""}${motion}>${esc(said)}</text>`;
  }

  /** 替わる字。`changes` は `[時刻, 字, class]` の並び */
  phased(
    x: number,
    y: number,
    changes: [number, string, string][],
    style: TextStyle,
    w: number,
    anchor?: "middle",
  ): string {
    return phases(
      changes.map(([t, said, c]) => [t, { said, c }] as [number, { said: string; c: string }]),
    )
      .map((p) =>
        this.text(p.value.c, x, y, clip(p.value.said, style, w), style, [p.from, p.to], anchor),
      )
      .join("");
  }

  /** `ranges` の間だけ見える部品 */
  showing(inner: string, ranges: Shown[], attrs = ""): string {
    const still =
      ranges.length === 1 &&
      (ranges[0] as Shown)[0] <= 0 &&
      !Number.isFinite((ranges[0] as Shown)[1]);
    return still
      ? `<g${attrs}>${inner}</g>`
      : `<g class="dg-a"${attrs} style="${this.shown(ranges)}">${inner}</g>`;
  }

  /** keyframes の動き */
  moving(inner: string, frames: Frame[], attrs = "", box = false): string {
    const origin = box ? ";transform-box:fill-box;transform-origin:center" : "";
    return `<g class="dg-a"${attrs} style="${this.ctx.m.kf(frames)}${origin}">${inner}</g>`;
  }
}

const tr = (p: Point, scale = 1): string =>
  `translate(${r1(p[0])}px,${r1(p[1])}px)${scale === 1 ? "" : ` scale(${scale})`}`;

/** 錠前。`open` の間だけ掛け金を外す */
function lock(pen: Pen, x: number, y: number, color: string, opensAt?: number): string {
  const body = `<rect x="${r1(x - 6)}" y="${r1(y - 2)}" width="12" height="9" rx="2" fill="${color}"/>`;
  const shackle = `<path d="M ${r1(x - 4)} ${r1(y - 2)} V ${r1(y - 6)} a 4 4 0 0 1 8 0 V ${r1(y - 2)}" fill="none" stroke="${color}" stroke-width="2"/>`;
  if (opensAt === undefined) return body + shackle;
  const frames: Frame[] = [
    [0, { transform: "none" }],
    [opensAt, { transform: "none" }, EASE.out],
    [opensAt + 0.3, { transform: `translateY(${r1(-3)}px) rotate(28deg)` }],
    [pen.m.total, { transform: `translateY(${r1(-3)}px) rotate(28deg)` }],
  ];
  return (
    body +
    `<g class="dg-a" style="${pen.m.kf(frames)};transform-box:fill-box;transform-origin:100% 100%">${shackle}</g>`
  );
}

/** 印が出る動き。`at` で弾んで出て最後まで残る */
function popFrames(pen: Pen, at: number): Frame[] {
  return [
    [0, { opacity: 0, transform: "scale(.4)" }],
    [at, { opacity: 0, transform: "scale(.4)" }, EASE.pop],
    [at + 0.35, { opacity: 1, transform: "scale(1)" }],
    [pen.m.total, { opacity: 1, transform: "scale(1)" }],
  ];
}

/** 読み出しの字。押す前、検査ごとの読む間と結果、応答の順に替わる */
function readouts(
  L: InspectLayout,
  t: Times,
): { k: [number, string, string][]; n: [number, string, string][]; d: [number, string][] } {
  const W = L.words;
  const k: [number, string, string][] = [[0, W.waiting, "dg-in-cap"]];
  const n: [number, string, string][] = [[0, L.inspect.item, "dg-in-val"]];
  const d: [number, string][] = [[0, ""]];
  L.inspect.tests.forEach((test, i) => {
    const p = t.probes[i];
    if (!p) return;
    const ok = !L.moments.some((mo) => mo.type === "probe" && mo.n === i && mo.ok === false);
    k.push([p[0], W.now[i] as string, "dg-in-cap"]);
    n.push([p[0], test.name, "dg-in-val"], [p[1], test.name, ok ? "dg-in-ok" : "dg-in-ng"]);
    d.push([p[0], test.text], [p[1], ok ? W.passed : (W.failed[i] as string)]);
  });
  if (t.verdict && t.ok !== undefined) {
    const firstNg = L.inspect.tests.findIndex((_, i) =>
      L.moments.some((mo) => mo.type === "probe" && mo.n === i && mo.ok === false),
    );
    k.push([t.verdict[1], W.replyHead, "dg-in-cap"]);
    n.push([t.verdict[1], t.ok ? W.ok : W.ng, t.ok ? "dg-in-ok" : "dg-in-ng"]);
    d.push([t.verdict[1], firstNg < 0 ? "" : (L.inspect.tests[firstNg]?.why ?? "")]);
  }
  return { k, n, d };
}

/** 2 行に折った説明の字。行ごとに替わる字にする */
function described(
  pen: Pen,
  x: number,
  y: number,
  d: [number, string][],
  style: TextStyle,
  w: number,
  gap: number,
  base: string,
): string {
  const lines = d.map(([t, said]) => [t, wrapText(said, style, w, 2)] as [number, string[]]);
  return [0, 1]
    .map((li) =>
      pen.phased(
        x,
        y + li * gap,
        lines.map(([t, ls]) => [t, ls[li] ?? "", base]),
        style,
        w,
      ),
    )
    .join("");
}

/** 応答を受けた箱の字。応答が届くまでは一言を出す */
function targetNote(L: InspectLayout, t: Times): [number, string, string][] {
  const out: [number, string, string][] = [[0, L.to?.note ?? "", "dg-in-nt"]];
  if (t.verdict && t.ok !== undefined)
    out.push([t.verdict[1], t.ok ? L.words.gotOk : L.words.gotNg, t.ok ? "dg-in-ok" : "dg-in-ng"]);
  return out;
}

// ───────────── 回路と信号 ─────────────

function drawCircuit(
  L: InspectLayout,
  g: CircuitGeom,
  t: Times,
  pen: Pen,
): { base: string; lit: string; node: string; top: string } {
  const base: string[] = [];
  const lit: string[] = [];
  const node: string[] = [];
  const top: string[] = [];
  const total = g.stops.total;
  const pts = g.trace.map(([x, y]) => `${r1(x)} ${r1(y)}`).join(" L ");
  const tone = (ok: boolean): string => (ok ? "green" : "amber");

  // 基板と箱
  base.push(
    `<rect class="dg-in-board" x="${r1(g.board.x)}" y="${r1(g.board.y)}" width="${r1(g.board.w)}" height="${r1(g.board.h)}" rx="10"/>`,
  );
  base.push(`<path class="dg-in-trace" d="M ${pts}"/>`);
  if (g.wire)
    base.push(
      `<path class="dg-in-wire" d="M ${r1(g.wire[0][0])} ${r1(g.wire[0][1])} L ${r1(g.wire[1][0])} ${r1(g.wire[1][1])}"/>`,
    );
  const nameW = textWidth(L.at.name, T.name);
  node.push(pen.text("dg-in-nm", g.board.x + 18, g.board.y + 26, L.at.name, T.name));
  if (L.at.note !== undefined)
    node.push(
      pen.text(
        "dg-in-nt",
        g.board.x + 30 + nameW,
        g.board.y + 26,
        clip(L.at.note, T.note, g.board.w - 48 - nameW),
        T.note,
      ),
    );
  for (const [box, rect] of [
    [L.from, g.source],
    [L.to, g.target],
  ] as const) {
    if (!box || !rect) continue;
    base.push(
      `<rect class="dg-in-blk" x="${r1(rect.x)}" y="${r1(rect.y)}" width="${r1(rect.w)}" height="${r1(rect.h)}" rx="8"/>`,
    );
    node.push(
      pen.text("dg-in-nm", rect.x + 14, rect.y + 22, clip(box.name, T.name, rect.w - 28), T.name),
    );
  }
  if (L.from && g.source && L.from.note !== undefined)
    node.push(
      pen.text(
        "dg-in-nt",
        g.source.x + 14,
        g.source.y + 40,
        clip(L.from.note, T.note, g.source.w - 28),
        T.note,
      ),
    );
  if (L.to && g.target)
    node.push(
      pen.phased(g.target.x + 14, g.target.y + 40, targetNote(L, t), T.note, g.target.w - 28),
    );

  // 灯る配線。届いた所までを青で引く
  const keys: Frame[] = [[0, { "stroke-dashoffset": total }]];
  if (t.deliver)
    keys.push(
      [t.deliver[0], { "stroke-dashoffset": total }],
      [t.deliver[1], { "stroke-dashoffset": total - g.stops.port }],
    );
  let reached = g.stops.port;
  t.probes.forEach((p, i) => {
    if (!p) return;
    keys.push(
      [p[0], { "stroke-dashoffset": total - reached }],
      [p[0] + TRAVEL, { "stroke-dashoffset": total - (g.stops.chips[i] as number) }],
    );
    reached = g.stops.chips[i] as number;
  });
  if (t.verdict)
    keys.push(
      [t.verdict[0], { "stroke-dashoffset": total - reached }],
      [t.verdict[0] + TRAVEL, { "stroke-dashoffset": 0 }],
    );
  keys.push([pen.m.total, { "stroke-dashoffset": t.verdict ? 0 : total - reached }]);
  if (t.deliver)
    lit.push(
      `<path class="dg-in-lit dg-a" d="M ${pts}" stroke-dasharray="${r1(total)}" style="${pen.m.kf(keys)}"/>`,
    );
  if (g.wire && t.verdict) {
    const len = Math.hypot(g.wire[1][0] - g.wire[0][0], g.wire[1][1] - g.wire[0][1]);
    const v = t.verdict;
    lit.push(
      `<path class="dg-in-lit dg-a" d="M ${r1(g.wire[0][0])} ${r1(g.wire[0][1])} L ${r1(g.wire[1][0])} ${r1(g.wire[1][1])}" stroke-dasharray="${r1(len)}" style="${pen.m.kf(
        [
          [0, { "stroke-dashoffset": len }],
          [v[0] + TRAVEL, { "stroke-dashoffset": len }],
          [v[1], { "stroke-dashoffset": 0 }],
          [pen.m.total, { "stroke-dashoffset": 0 }],
        ],
      )}"/>`,
    );
  }

  // 鍵の口
  const [px, py] = g.port;
  node.push(
    `<circle cx="${r1(px)}" cy="${r1(py)}" r="15" style="fill:var(--surf);stroke:var(--c-violet);stroke-width:1.6"/>`,
  );
  node.push(lock(pen, px, py + 1, "var(--c-violet)", t.unseal?.[0]));
  if (L.inspect.key !== undefined && t.unseal)
    node.push(pen.text("dg-in-key", px - 18, py + 38, L.inspect.key, T.note, [t.unseal[0], INF]));

  // チップ
  L.inspect.tests.forEach((test, i) => {
    const c = g.chips[i];
    if (!c) return;
    node.push(
      `<rect class="dg-in-chip" x="${r1(c.x)}" y="${r1(c.y)}" width="${r1(c.w)}" height="${r1(c.h)}" rx="8"/>`,
    );
    const p = t.probes[i];
    if (p) {
      const ok = !L.moments.some((mo) => mo.type === "probe" && mo.n === i && mo.ok === false);
      node.push(
        pen.showing(
          `<rect x="${r1(c.x)}" y="${r1(c.y)}" width="${r1(c.w)}" height="${r1(c.h)}" rx="8" style="fill:none;stroke:var(--c-blue);stroke-width:2"/>`,
          [[p[0] + TRAVEL, p[1]]],
        ),
      );
      node.push(
        pen.showing(
          `<rect x="${r1(c.x)}" y="${r1(c.y)}" width="${r1(c.w)}" height="${r1(c.h)}" rx="8" style="fill:color-mix(in srgb,var(--c-${tone(ok)}) 14%,var(--surf));stroke:var(--c-${tone(ok)});stroke-width:2"/>`,
          [[p[1], INF]],
        ),
      );
      const sweep: Frame[] = [
        [0, { opacity: 0, transform: tr([c.x + 6, c.y + 5]) }],
        [p[0] + TRAVEL, { opacity: 1, transform: tr([c.x + 6, c.y + 5]) }, "linear"],
        [p[1] - 0.05, { opacity: 1, transform: tr([c.x + c.w - 10, c.y + 5]) }],
        [p[1], { opacity: 0, transform: tr([c.x + c.w - 10, c.y + 5]) }],
        [pen.m.total, { opacity: 0, transform: tr([c.x + c.w - 10, c.y + 5]) }],
      ];
      top.push(
        pen.moving(
          `<rect x="0" y="0" width="4" height="${r1(c.h - 10)}" rx="2" style="fill:var(--c-blue)"/>`,
          sweep,
        ),
      );
      node.push(
        pen.text(
          ok ? "dg-in-ok" : "dg-in-ng",
          c.x + c.w - 14,
          c.y + 19,
          ok ? "✓" : "✗",
          T.value,
          [p[1], INF],
          "middle",
        ),
      );
    }
    node.push(pen.text("dg-in-cap", c.x + 12, c.y + 19, String(i + 1).padStart(2, "0"), T.caption));
    node.push(pen.text("dg-in-nm", c.x + 12, c.y + 37, clip(test.name, T.name, c.w - 24), T.name));
  });

  // 応答のチップ
  const r = g.reply;
  node.push(
    `<rect class="dg-in-chip" x="${r1(r.x)}" y="${r1(r.y)}" width="${r1(r.w)}" height="${r1(r.h)}" rx="8"/>`,
  );
  if (t.verdict && t.ok !== undefined)
    node.push(
      pen.showing(
        `<rect x="${r1(r.x)}" y="${r1(r.y)}" width="${r1(r.w)}" height="${r1(r.h)}" rx="8" style="fill:none;stroke:var(--c-${tone(t.ok)});stroke-width:2"/>`,
        [[t.verdict[0] + TRAVEL, INF]],
      ),
    );
  node.push(pen.text("dg-in-cap", r.x + 12, r.y + 19, L.words.replyHead, T.caption));
  const word: [number, string, string][] = [[0, "—", "dg-in-cap"]];
  if (t.verdict && t.ok !== undefined)
    word.push([
      t.verdict[0] + TRAVEL,
      t.ok ? L.words.ok : L.words.ng,
      t.ok ? "dg-in-ok" : "dg-in-ng",
    ]);
  node.push(pen.phased(r.x + 12, r.y + 38, word, T.value, r.w - 24));

  // 読み出しの窓
  const o = g.readout;
  base.push(
    `<rect x="${r1(o.x)}" y="${r1(o.y)}" width="${r1(o.w)}" height="${r1(o.h)}" rx="10" style="fill:var(--surf);stroke:var(--hair);stroke-width:${S.hair}"/>`,
  );
  const ro = readouts(L, t);
  node.push(pen.phased(o.x + 14, o.y + 20, ro.k, T.caption, o.w - 28));
  node.push(pen.phased(o.x + 14, o.y + 40, ro.n, T.value, o.w - 28));
  node.push(described(pen, o.x + 14, o.y + 60, ro.d, T.note, o.w - 28, 15, "dg-in-nt"));
  const n = L.inspect.tests.length;
  const barW = (o.w - 28 - (n - 1) * 4) / n;
  L.inspect.tests.forEach((_, i) => {
    const x = o.x + 14 + i * (barW + 4);
    const y = o.y + o.h - 12;
    base.push(
      `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(barW)}" height="4" rx="2" style="fill:var(--hair)"/>`,
    );
    const p = t.probes[i];
    if (!p) return;
    const ok = !L.moments.some((mo) => mo.type === "probe" && mo.n === i && mo.ok === false);
    node.push(
      pen.showing(
        `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(barW)}" height="4" rx="2" style="fill:var(--c-blue)"/>`,
        [[p[0] + TRAVEL, p[1]]],
      ),
    );
    node.push(
      pen.showing(
        `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(barW)}" height="4" rx="2" style="fill:var(--c-${tone(ok)})"/>`,
        [[p[1], INF]],
      ),
    );
  });

  // 届く物。送る箱から鍵の口の手前へ走り、鍵で開いて口へ入る
  if (t.deliver) {
    const d = t.deliver;
    const end = t.unseal ? t.unseal[1] : d[1] + 0.2;
    const w = 58;
    const frames: Frame[] = [
      [0, { opacity: 0, transform: tr(g.packetFrom) }],
      [d[0], { opacity: 0, transform: tr(g.packetFrom) }, EASE.out],
      [d[0] + 0.15, { opacity: 1 }],
      [d[1], { transform: tr(g.packetTo) }],
      [end - 0.2, { opacity: 1, transform: tr(g.packetTo) }, EASE.inOut],
      [end, { opacity: 0, transform: tr([px, py]) }],
      [pen.m.total, { opacity: 0, transform: tr([px, py]) }],
    ];
    const violet = `<rect x="${-w / 2}" y="-12" width="${w}" height="24" rx="12" style="fill:var(--c-violet)"/>`;
    const blue = t.unseal
      ? `<rect class="dg-a" x="${-w / 2}" y="-12" width="${w}" height="24" rx="12" style="fill:var(--c-blue);${pen.m.kf(
          [
            [0, { opacity: 0 }],
            [t.unseal[0] + 0.2, { opacity: 0 }],
            [t.unseal[0] + 0.4, { opacity: 1 }],
            [pen.m.total, { opacity: 1 }],
          ],
        )}"/>`
      : "";
    const item = clip(L.inspect.item, T.caption, w - 26);
    top.push(
      pen.moving(
        `${violet}${blue}${lock(pen, -w / 2 + 12, 1, "var(--on-c)", t.unseal?.[0])}<text class="${cls("dg-in-pk", item)}" x="${r1(-w / 2 + 22)}" y="4">${esc(item)}</text>`,
        frames,
      ),
    );
  }

  // 応答の札。応答のチップから返す箱へ下りる
  if (g.wire && t.verdict && t.ok !== undefined) {
    const v = t.verdict;
    const said = t.ok ? L.words.ok : L.words.ng;
    const w = Math.max(56, textWidth(said, T.caption) + 18);
    const frames: Frame[] = [
      [0, { opacity: 0, transform: tr(g.wire[0]) }],
      [v[0] + TRAVEL, { opacity: 0, transform: tr(g.wire[0]) }, EASE.out],
      [v[0] + TRAVEL + 0.1, { opacity: 1 }],
      [v[1] - 0.05, { opacity: 1, transform: tr(g.wire[1]) }],
      [v[1] + 0.15, { opacity: 0, transform: tr(g.wire[1]) }],
      [pen.m.total, { opacity: 0, transform: tr(g.wire[1]) }],
    ];
    top.push(
      pen.moving(
        `<rect x="${r1(-w / 2)}" y="-11" width="${r1(w)}" height="22" rx="11" style="fill:var(--c-${tone(t.ok)})"/><text class="${cls("dg-in-pk", said)}" x="0" y="4" text-anchor="middle">${esc(said)}</text>`,
        frames,
      ),
    );
  }
  return { base: base.join(""), lit: lit.join(""), node: node.join(""), top: top.join("") };
}

// ───────────── 書類と判 ─────────────

function drawPaper(
  L: InspectLayout,
  g: PaperGeom,
  t: Times,
  pen: Pen,
): { base: string; lit: string; node: string; top: string } {
  const base: string[] = [];
  const node: string[] = [];
  const top: string[] = [];
  const e = g.envelope;

  // 封筒。届くと左から入り、鍵で封を外して蓋を開ける
  const flapOpen: Frame[] = t.unseal
    ? [
        [0, { transform: "scaleY(1)" }],
        [t.unseal[0] + 0.2, { transform: "scaleY(1)" }, EASE.inOut],
        [t.unseal[1], { transform: "scaleY(-1)" }],
        [pen.m.total, { transform: "scaleY(-1)" }],
      ]
    : [[0, { transform: "scaleY(1)" }]];
  const flap = `<g class="dg-a" style="${pen.m.kf(flapOpen)};transform-box:fill-box;transform-origin:50% 0%"><path d="M ${r1(e.x)} ${r1(e.y)} L ${r1(e.x + e.w / 2)} ${r1(e.y + e.h * 0.55)} L ${r1(e.x + e.w)} ${r1(e.y)} Z" style="fill:${PAPER.flap};stroke:${PAPER.rule}"/></g>`;
  const sealFrames: Frame[] = t.unseal
    ? [
        [0, { opacity: 1, transform: "scale(1)" }],
        [t.unseal[0], { opacity: 1, transform: "scale(1)" }, EASE.out],
        [t.unseal[0] + 0.25, { opacity: 0, transform: "scale(1.3)" }],
        [pen.m.total, { opacity: 0, transform: "scale(1.3)" }],
      ]
    : [[0, { opacity: 1 }]];
  const seal = pen.moving(
    `<circle cx="${r1(e.x + e.w / 2)}" cy="${r1(e.y + e.h * 0.55)}" r="12" style="fill:var(--c-violet)"/>${lock(pen, e.x + e.w / 2, e.y + e.h * 0.55 + 1, PAPER.lock)}`,
    sealFrames,
    "",
    true,
  );
  const envelope = `<rect x="${r1(e.x)}" y="${r1(e.y)}" width="${r1(e.w)}" height="${r1(e.h)}" rx="4" style="fill:${PAPER.env};stroke:${PAPER.rule}"/>${flap}${seal}`;
  if (t.deliver) {
    const d = t.deliver;
    node.push(
      pen.moving(envelope, [
        [0, { opacity: 0, transform: `translateX(${r1(-40)}px)` }],
        [d[0], { opacity: 0, transform: `translateX(${r1(-40)}px)` }, EASE.out],
        [d[1], { opacity: 1, transform: "translateX(0)" }],
        [pen.m.total, { opacity: 1, transform: "translateX(0)" }],
      ]),
    );
  } else node.push(`<g opacity=".35">${envelope}</g>`);
  wrapText(L.words.arrive, T.note, e.w + 10, 2).forEach((line, i) =>
    node.push(pen.text("dg-in-nt", e.x, e.y + e.h + 22 + i * 15, line, T.note)),
  );
  if (L.inspect.key !== undefined && t.unseal)
    node.push(
      pen.text("dg-in-key", e.x, e.y + e.h + 58, clip(L.inspect.key, T.note, e.w + 10), T.note, [
        t.unseal[0],
        INF,
      ]),
    );

  // 書類
  const doc = g.doc;
  base.push(
    `<rect class="dg-in-p-shadow" x="${r1(doc.x + 6)}" y="${r1(doc.y + 7)}" width="${r1(doc.w)}" height="${r1(doc.h)}" rx="8"/>`,
  );
  base.push(
    `<rect class="dg-in-p-sheet" x="${r1(doc.x)}" y="${r1(doc.y)}" width="${r1(doc.w)}" height="${r1(doc.h)}" rx="8"/>`,
  );
  node.push(
    pen.text("dg-in-p-title", doc.x + 22, doc.y + 30, clip(L.inspect.item, T.value, 140), T.value),
  );
  const itemW = Math.min(140, textWidth(L.inspect.item, T.value));
  node.push(
    pen.text(
      "dg-in-p-cap",
      doc.x + 34 + itemW,
      doc.y + 29,
      clip(L.at.name, T.caption, doc.w - 70 - itemW),
      T.caption,
    ),
  );
  base.push(
    `<line class="dg-in-p-rule" x1="${r1(doc.x + 16)}" x2="${r1(doc.x + doc.w - 16)}" y1="${r1(doc.y + 48)}" y2="${r1(doc.y + 48)}"/>`,
  );
  const descW = doc.w - 50 - 78;
  L.inspect.tests.forEach((test, i) => {
    const y = g.rows[i] as number;
    const p = t.probes[i];
    const ok = !L.moments.some((mo) => mo.type === "probe" && mo.n === i && mo.ok === false);
    if (p && !ok)
      node.push(
        pen.showing(
          `<rect x="${r1(doc.x + 6)}" y="${r1(y)}" width="${r1(doc.w - 12)}" height="${g.rowH}" style="fill:${PAPER.fail}"/>`,
          [[p[1] - 0.2, INF]],
        ),
      );
    node.push(
      pen.text("dg-in-p-cap", doc.x + 22, y + 22, String(i + 1).padStart(2, "0"), T.caption),
    );
    node.push(pen.text("dg-in-p-nm", doc.x + 50, y + 22, clip(test.name, T.name, descW), T.name));
    wrapText(test.text, T.note, descW, 2).forEach((line, li) =>
      node.push(pen.text("dg-in-p-nt", doc.x + 50, y + 38 + li * 14, line, T.note)),
    );
    if (i < L.inspect.tests.length - 1)
      base.push(
        `<line class="dg-in-p-rule" x1="${r1(doc.x + 16)}" x2="${r1(doc.x + doc.w - 16)}" y1="${r1(y + g.rowH)}" y2="${r1(y + g.rowH)}"/>`,
      );
    if (!p) return;
    const [cx, cy] = g.stamps[i] as Point;
    if (ok) {
      top.push(
        pen.moving(
          `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="14" style="fill:none;stroke:${PAPER.ok};stroke-width:2.2;opacity:.6"/><path d="M ${r1(cx - 6)} ${r1(cy + 0.5)} L ${r1(cx - 1.5)} ${r1(cy + 5)} L ${r1(cx + 7)} ${r1(cy - 5.5)}" style="fill:none;stroke:${PAPER.ok};stroke-width:3;stroke-linecap:round;stroke-linejoin:round"/>`,
          popFrames(pen, p[1] - 0.25),
          "",
          true,
        ),
      );
    } else {
      pen.text("dg-in-p-nm", cx, cy + 7, L.words.stamp, T.name, [p[1], INF], "middle");
      top.push(
        pen.moving(
          `<g transform="rotate(-12 ${r1(cx)} ${r1(cy)})"><rect x="${r1(cx - 20)}" y="${r1(cy - 20)}" width="40" height="40" rx="6" style="fill:none;stroke:${PAPER.hanko};stroke-width:3"/><text class="dg-in-p-hanko" x="${r1(cx)}" y="${r1(cy + 7)}" text-anchor="middle">${esc(L.words.stamp)}</text></g>`,
          popFrames(pen, p[1] - 0.25),
          "",
          true,
        ),
      );
    }
  });

  // 読む光の帯。検査ごとにその行へ下りる
  const firstP = t.probes.find((p) => p !== undefined);
  if (firstP) {
    const frames: Frame[] = [
      [0, { opacity: 0, transform: `translateY(${r1((g.rows[0] as number) - g.rowH)}px)` }],
    ];
    frames.push([firstP[0], { opacity: 0 }], [firstP[0] + 0.15, { opacity: 1 }]);
    let prevY = (g.rows[0] as number) - g.rowH;
    t.probes.forEach((p, i) => {
      if (!p) return;
      const y = g.rows[i] as number;
      frames.push(
        [p[0], { transform: `translateY(${r1(prevY)}px)` }, "linear"],
        [p[0] + TRAVEL + 0.15, { transform: `translateY(${r1(y)}px)` }],
      );
      prevY = y;
    });
    const lastP = [...t.probes].reverse().find((p) => p !== undefined) as Span2;
    frames.push(
      [lastP[1], { opacity: 1 }],
      [lastP[1] + 0.25, { opacity: 0 }],
      [pen.m.total, { opacity: 0, transform: `translateY(${r1(prevY)}px)` }],
    );
    top.push(
      pen.moving(
        `<rect x="${r1(doc.x + 6)}" y="0" width="${r1(doc.w - 12)}" height="${g.rowH}" style="fill:color-mix(in srgb,var(--c-blue) 14%,transparent)"/><rect x="${r1(doc.x + 6)}" y="${g.rowH - 2.5}" width="${r1(doc.w - 12)}" height="2.5" style="fill:var(--c-blue)"/>`,
        frames,
      ),
    );
  }

  // 返す箱の受け皿と応答の手紙
  if (L.to && g.tray) {
    const tray = g.tray;
    base.push(
      `<rect x="${r1(tray.x)}" y="${r1(tray.y)}" width="${r1(tray.w)}" height="${r1(tray.h)}" rx="10" style="fill:none;stroke:var(--line);stroke-width:${S.slot};stroke-dasharray:4 4"/>`,
    );
    node.push(
      pen.text("dg-in-nm", tray.x + 14, tray.y + 24, clip(L.to.name, T.name, tray.w - 28), T.name),
    );
    node.push(pen.phased(tray.x + 14, tray.y + 44, targetNote(L, t), T.note, tray.w - 28));
  }
  if (t.verdict && t.ok !== undefined) {
    const v = t.verdict;
    const lt = g.letter;
    const said = t.ok ? L.words.ok : L.words.ng;
    const color = t.ok ? PAPER.ok : PAPER.hanko;
    const firstNg = L.inspect.tests.findIndex((_, i) =>
      L.moments.some((mo) => mo.type === "probe" && mo.n === i && mo.ok === false),
    );
    const why = firstNg < 0 ? "" : (L.inspect.tests[firstNg]?.why ?? "");
    const shown: Shown = [v[0] + 0.3, INF];
    const texts = [
      pen.text("dg-in-p-cap", lt.x + 14, lt.y + 22, L.words.replyHead, T.caption, shown),
      `<text class="${cls("dg-in-p-title", said)}" x="${r1(lt.x + 14)}" y="${r1(lt.y + 46)}" style="fill:${color}">${esc(clip(said, T.value, lt.w - 28))}</text>`,
      ...wrapText(why, T.note, lt.w - 28, 3).map((line, i) =>
        pen.text("dg-in-p-nt", lt.x + 14, lt.y + 68 + i * 14, line, T.note, shown),
      ),
    ];
    pen.text("dg-in-p-title", lt.x + 14, lt.y + 46, clip(said, T.value, lt.w - 28), T.value, shown);
    node.push(
      pen.moving(
        `<rect x="${r1(lt.x + 4)}" y="${r1(lt.y + 5)}" width="${r1(lt.w)}" height="${r1(lt.h)}" rx="6" class="dg-in-p-shadow"/><rect x="${r1(lt.x)}" y="${r1(lt.y)}" width="${r1(lt.w)}" height="${r1(lt.h)}" rx="6" class="dg-in-p-sheet"/>${texts.join("")}<circle cx="${r1(lt.x + lt.w - 22)}" cy="${r1(lt.y + lt.h - 22)}" r="12" style="fill:${color}"/>`,
        [
          [0, { opacity: 0, transform: `translateX(${r1(-30)}px)` }],
          [v[0], { opacity: 0, transform: `translateX(${r1(-30)}px)` }, EASE.out],
          [v[0] + 0.45, { opacity: 1, transform: "translateX(0)" }],
          [pen.m.total, { opacity: 1, transform: "translateX(0)" }],
        ],
      ),
    );
  }
  return { base: base.join(""), lit: "", node: node.join(""), top: top.join("") };
}

// ───────────── 立体の検査場 ─────────────

/** 立体の箱。上と左と右の面を描く */
function isoBox(
  g: IsoGeom,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  fills: [string, string, string],
): string {
  const p = (x: number, y: number, z: number): string =>
    isoPoint(g, x, y, z)
      .map((v) => r1(v))
      .join(",");
  const poly = (pts: string[], fill: string): string =>
    `<polygon points="${pts.join(" ")}" style="fill:${fill}"/>`;
  return (
    poly([p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)], fills[0]) +
    poly([p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1)], fills[1]) +
    poly([p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)], fills[2])
  );
}

/** 立体の面の色。面ごとに少し暗くする */
const faces = (color: string): [string, string, string] => [
  color,
  `color-mix(in srgb,${color} 78%,${INSPECT_LOOK.shade})`,
  `color-mix(in srgb,${color} 62%,${INSPECT_LOOK.shade})`,
];
const ground = (pct: number): string => `color-mix(in srgb,var(--line) ${pct}%,var(--sunk))`;

function drawIso(
  L: InspectLayout,
  g: IsoGeom,
  t: Times,
  pen: Pen,
): { base: string; lit: string; node: string; top: string } {
  const base: string[] = [];
  const node: string[] = [];
  const top: string[] = [];
  const cx = g.unit * 0.866;
  const cy = g.unit * 0.5;
  const at = (x0: number): Point => [x0 * cx, x0 * cy];

  // 送る箱の塔
  if (L.from) {
    base.push(isoBox(g, -1.6, -0.4, 0, 1.2, 0, 1.4, [ground(70), ground(55), ground(45)]));
    const [sx, sy] = isoPoint(g, -1.0, 0.6, 1.4);
    node.push(
      pen.text("dg-in-nm", sx, sy - 8, clip(L.from.name, T.name, 120), T.name, undefined, "middle"),
    );
  }
  // 帯と奥の柱
  base.push(isoBox(g, 0, g.belt, 0.05, 1.15, 0, 0.25, [ground(45), ground(35), ground(28)]));
  for (let x = 0.5; x < g.belt; x += 0.5) {
    const [a, b] = [isoPoint(g, x, 0.05, 0.25), isoPoint(g, x, 1.15, 0.25)];
    base.push(
      `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" style="stroke:${ground(60)};stroke-width:1"/>`,
    );
  }
  for (const xa of g.arches)
    base.push(isoBox(g, xa - 0.1, xa + 0.1, -0.2, 0, 0, 1.5, faces(ground(75))));
  // 返す箱の机
  if (L.to) {
    base.push(
      isoBox(g, g.desk, g.desk + 1.4, -0.15, 1.35, 0, 0.25, [ground(60), ground(45), ground(38)]),
    );
    const [mx, my] = isoPoint(g, g.desk + 0.7, 0.6, 0.25);
    node.push(
      pen.text("dg-in-nm", mx, my + 38, clip(L.to.name, T.name, 160), T.name, undefined, "middle"),
    );
    node.push(pen.phased(mx, my + 54, targetNote(L, t), T.note, 200, "middle"));
  }
  // 判の腕
  base.push(isoBox(g, g.arm - 0.05, g.arm + 0.05, 0.55, 0.65, 1.0, 1.9, faces(ground(80))));
  const padFrames: Frame[] = t.verdict
    ? [
        [0, { transform: "translateY(0)" }],
        [t.verdict[0] + 0.3, { transform: "translateY(0)" }, "cubic-bezier(.5,0,.8,.4)"],
        [t.verdict[0] + 0.42, { transform: `translateY(${r1(g.unit * 0.5)}px)` }],
        [t.verdict[0] + 0.6, { transform: "translateY(0)" }],
        [pen.m.total, { transform: "translateY(0)" }],
      ]
    : [[0, { transform: "translateY(0)" }]];
  base.push(
    pen.moving(
      isoBox(g, g.arm - 0.25, g.arm + 0.25, 0.35, 0.85, 1.0, 1.12, faces(ground(95))),
      padFrames,
    ),
  );

  // 箱 (届いた物)。帯の上を門から門へ進み、判を押されて机へ運ばれる
  if (t.deliver) {
    const d = t.deliver;
    const frames: Frame[] = [
      [0, { opacity: 0, transform: tr(at(-0.2)) }],
      [d[0], { opacity: 0, transform: tr(at(-0.2)) }, EASE.out],
      [d[0] + 0.3, { opacity: 1 }],
      [d[1], { transform: tr(at(0.4)) }],
    ];
    let pos = 0.4;
    t.probes.forEach((p, i) => {
      if (!p) return;
      const x0 = (g.arches[i] as number) - 0.3;
      frames.push(
        [p[0], { transform: tr(at(pos)) }, "cubic-bezier(.4,.1,.3,1)"],
        [p[0] + TRAVEL, { transform: tr(at(x0)) }],
      );
      pos = x0;
    });
    if (t.verdict) {
      const v = t.verdict;
      frames.push(
        [v[0], { transform: tr(at(pos)) }, EASE.inOut],
        [v[0] + 0.28, { transform: tr(at(g.arm - 0.3)) }],
        [v[0] + 0.6, { transform: tr(at(g.arm - 0.3)) }, EASE.inOut],
        [v[1], { transform: tr(at(g.desk + 0.4)) }],
      );
      pos = g.desk + 0.4;
    }
    frames.push([pen.m.total, { opacity: 1, transform: tr(at(pos)) }]);
    const layer = (fills: [string, string, string], from: number | undefined): string => {
      const box = isoBox(g, 0, 0.6, 0.3, 0.9, 0.25, 0.75, fills);
      return from === undefined
        ? box
        : `<g class="dg-a" style="${pen.m.kf([
            [0, { opacity: 0 }],
            [from, { opacity: 0 }],
            [from + 0.2, { opacity: 1 }],
            [pen.m.total, { opacity: 1 }],
          ])}">${box}</g>`;
    };
    const [lx, ly] = isoPoint(g, 0.3, 0.9, 0.5);
    const failed = t.probes.findIndex(
      (p, i) =>
        p !== undefined &&
        L.moments.some((mo) => mo.type === "probe" && mo.n === i && mo.ok === false),
    );
    const [tx, ty] = isoPoint(g, 0.45, 0.9, 0.62);
    const tag =
      failed >= 0
        ? pen.moving(
            `<rect x="${r1(tx - 2)}" y="${r1(ty - 6)}" width="22" height="13" rx="3" style="fill:var(--c-amber)"/><text x="${r1(tx + 9)}" y="${r1(ty + 4)}" text-anchor="middle" style="${font(INSPECT_TYPE.tag)};fill:${INSPECT_LOOK.iso.tag}">NG</text>`,
            [
              ...popFrames(pen, (t.probes[failed] as Span2)[1]).slice(0, 3),
              ...(t.verdict
                ? ([
                    [t.verdict[0] + 0.42, { opacity: 1 }],
                    [t.verdict[0] + 0.5, { opacity: 0 }],
                    [pen.m.total, { opacity: 0 }],
                  ] as Frame[])
                : ([[pen.m.total, { opacity: 1, transform: "scale(1)" }]] as Frame[])),
            ],
            "",
            true,
          )
        : "";
    const [sx2, sy2] = isoPoint(g, 0.3, 0.6, 0.75);
    const sealColor = t.ok === false ? INSPECT_LOOK.iso.ng : INSPECT_LOOK.iso.ok;
    const seal = t.verdict
      ? pen.moving(
          `<ellipse cx="${r1(sx2)}" cy="${r1(sy2)}" rx="11" ry="6.4" style="fill:${sealColor}"/>`,
          popFrames(pen, t.verdict[0] + 0.42),
          "",
          true,
        )
      : "";
    const inner = [
      layer(faces("var(--c-violet)"), undefined),
      t.unseal ? layer(faces("var(--c-blue)"), t.unseal[0] + 0.2) : "",
      t.verdict && t.ok !== undefined
        ? layer(faces(t.ok ? "var(--c-green)" : "var(--c-amber)"), t.verdict[0] + 0.42)
        : "",
      lock(pen, lx - 1, ly + 1, INSPECT_LOOK.iso.lock, t.unseal?.[0]),
      tag,
      seal,
    ].join("");
    top.push(pen.moving(inner, frames));
    if (L.inspect.key !== undefined && t.unseal) {
      const [kx, ky] = isoPoint(g, 0.7, 0.6, 0.75);
      node.push(
        pen.text("dg-in-key", kx + 12, ky - 24, clip(L.inspect.key, T.note, 140), T.note, [
          t.unseal[0],
          t.unseal[1] + 0.6,
        ]),
      );
    }
  }

  // 手前の柱と梁と札
  L.inspect.tests.forEach((test, i) => {
    const xa = g.arches[i] as number;
    node.push(isoBox(g, xa - 0.1, xa + 0.1, 1.2, 1.4, 0, 1.5, faces(ground(75))));
    node.push(isoBox(g, xa - 0.12, xa + 0.12, -0.2, 1.4, 1.38, 1.52, faces(ground(85))));
    const p = t.probes[i];
    const ok = !L.moments.some((mo) => mo.type === "probe" && mo.n === i && mo.ok === false);
    const beamTop = (color: string): string => {
      const q = (x: number, y: number, z: number): string =>
        isoPoint(g, x, y, z)
          .map((v) => r1(v))
          .join(",");
      return `<polygon points="${[q(xa - 0.12, -0.2, 1.52), q(xa + 0.12, -0.2, 1.52), q(xa + 0.12, 1.4, 1.52), q(xa - 0.12, 1.4, 1.52)].join(" ")}" style="fill:${color}"/>`;
    };
    if (p) {
      node.push(pen.showing(beamTop("var(--c-blue)"), [[p[0] + TRAVEL, p[1]]]));
      node.push(pen.showing(beamTop(ok ? "var(--c-green)" : "var(--c-amber)"), [[p[1], INF]]));
      const q = (x: number, y: number, z: number): string =>
        isoPoint(g, x, y, z)
          .map((v) => r1(v))
          .join(",");
      node.push(
        `<polygon class="dg-a" points="${[q(xa, 0, 0.25), q(xa, 1.2, 0.25), q(xa, 1.2, 1.38), q(xa, 0, 1.38)].join(" ")}" style="fill:var(--c-blue);${pen.m.kf(
          [
            [0, { opacity: 0 }],
            [p[0] + TRAVEL, { opacity: 0 }, "linear"],
            [p[0] + TRAVEL + 0.12, { opacity: 0.36 }],
            [p[0] + TRAVEL + 0.24, { opacity: 0 }],
            [p[0] + TRAVEL + 0.36, { opacity: 0.36 }],
            [p[1], { opacity: 0 }],
            [pen.m.total, { opacity: 0 }],
          ],
        )}"/>`,
      );
    }
    const [gx, gy] = isoPoint(g, xa, 0.6, 1.55);
    const label = `${String(i + 1).padStart(2, "0")} ${test.name}`;
    const said = clip(label, T.caption, 150);
    const w = textWidth(said, T.caption) + 14;
    node.push(
      `<rect class="dg-in-i-sign" x="${r1(gx - w / 2)}" y="${r1(gy - 28)}" width="${r1(w)}" height="18" rx="4"/>`,
    );
    if (p)
      node.push(
        pen.showing(
          `<rect x="${r1(gx - w / 2)}" y="${r1(gy - 28)}" width="${r1(w)}" height="18" rx="4" style="fill:none;stroke:var(--c-${ok ? "green" : "amber"});stroke-width:1.6"/>`,
          [[p[1], INF]],
        ),
      );
    node.push(pen.text("dg-in-cap", gx - w / 2 + 7, gy - 15, said, T.caption));
  });

  // 一覧の板
  const pn = g.panel;
  base.push(
    `<rect x="${r1(pn.x)}" y="${r1(pn.y)}" width="${r1(pn.w)}" height="${r1(pn.h)}" rx="10" style="fill:var(--surf);stroke:var(--line);stroke-width:${S.slot}"/>`,
  );
  node.push(pen.text("dg-in-nm", pn.x + 14, pn.y + 24, clip(L.at.name, T.name, pn.w - 28), T.name));
  if (L.at.note !== undefined)
    node.push(
      pen.text("dg-in-nt", pn.x + 14, pn.y + 42, clip(L.at.note, T.note, pn.w - 28), T.note),
    );
  L.inspect.tests.forEach((test, i) => {
    const y = pn.y + 66 + i * 20;
    const p = t.probes[i];
    const ok = !L.moments.some((mo) => mo.type === "probe" && mo.n === i && mo.ok === false);
    base.push(`<circle cx="${r1(pn.x + 18)}" cy="${r1(y - 4)}" r="3.5" style="fill:var(--hair)"/>`);
    if (p)
      node.push(
        pen.showing(
          `<circle cx="${r1(pn.x + 18)}" cy="${r1(y - 4)}" r="3.5" style="fill:var(--c-${ok ? "green" : "amber"})"/>`,
          [[p[1], INF]],
        ),
      );
    const stateW = 48;
    node.push(
      pen.text(
        "dg-in-cap",
        pn.x + 30,
        y,
        clip(test.name, T.caption, pn.w - 44 - stateW),
        T.caption,
      ),
    );
    if (p) {
      const said = ok ? L.words.passed : (L.words.failed[i]?.split(/[。.]/u)[0] ?? "");
      node.push(
        pen.text(
          ok ? "dg-in-okc" : "dg-in-ngc",
          pn.x + pn.w - 14 - textWidth(said, T.caption),
          y,
          said,
          T.caption,
          [p[1], INF],
        ),
      );
    }
  });
  const ro = readouts(L, t);
  const ny = pn.y + 66 + L.inspect.tests.length * 20 + 10;
  base.push(
    `<line x1="${r1(pn.x + 14)}" x2="${r1(pn.x + pn.w - 14)}" y1="${r1(ny - 6)}" y2="${r1(ny - 6)}" style="stroke:var(--hair)"/>`,
  );
  node.push(pen.phased(pn.x + 14, ny + 12, ro.k, T.caption, pn.w - 28));
  node.push(pen.phased(pn.x + 14, ny + 32, ro.n, T.value, pn.w - 28));
  node.push(described(pen, pn.x + 14, ny + 52, ro.d, T.note, pn.w - 28, 15, "dg-in-nt"));
  return { base: base.join(""), lit: "", node: node.join(""), top: top.join("") };
}

export function drawInspect(
  stage: StageLayout,
  timeline: Timeline,
  ctx: Ctx,
): { base: string; lit: string; node: string; top: string; css: string } {
  const L = stage.inspect as InspectLayout;
  const pen = new Pen(ctx);
  const t = timesOf(L, timeline);
  const drawn =
    L.geom.kind === "paper"
      ? drawPaper(L, L.geom, t, pen)
      : L.geom.kind === "iso"
        ? drawIso(L, L.geom, t, pen)
        : drawCircuit(L, L.geom, t, pen);
  const answer = drawStageAnswer(stage, momentTimes(stage, timeline), ctx);
  return {
    base: `${drawn.base}${answer.base}`,
    lit: drawn.lit,
    node: `<g data-look="${L.look}">${drawn.node}</g>`,
    top: `${drawn.top}${answer.top}`,
    css: `${STAGE_CSS}${INSPECT_CSS}`,
  };
}
