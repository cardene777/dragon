/**
 * 部品の対応の図 (`pairs`、#4178) を描く部品。見た目の元は step 2 で本人が選んだ案D (両端に丸の印の付いた矢印の無い線) と案E (真ん中の列)。
 *
 * 列の見出しと真ん中の列の見出しは段で変わらないので段の外に描く。部品の札、対の線と中身の札、例の札の組、違う所の帯は段ごとの組 (`data-dg-only`) に描く。
 * まだ対になっていない部品は薄く、対になった段に濃くなって列の色の縁を出す。対の線は結ぶ段に左から右へ伸び、両端に丸の印を出す。
 * 違う所の段では関わる対の線を光らせ、帯から対の線へ細い点線を引く。
 * 検査と使う側が読む印 (`data-pairs-*`) は `docs/design/specs/stock-pairs.md` の約束のとおりに付ける。
 * 色と字の大きさは値の表 (`look/pairs.ts` と `look/values.ts`) から読み、見た目の規則はこの図の SVG にだけ書く。
 * この file は後から読む部品の対応の図の塊 (`kinds/pairs.ts`) だけが読む
 */
import { partInk, partReveal, penInk } from "./reveal";
import { MIDDLE, say } from "../blocks/card/draw";
import { cs } from "../blocks/color/draw";
import type {
  PairsDifferSeat,
  PairsExampleSeat,
  PairsJoin,
  PairsLayout,
  PairsPartSeat,
} from "../kinds/pairs/layout";
import { hasWide } from "../layout/measure";
import type { Rect } from "../layout/scene";
import { PAIRS_LOOK, PAIRS_TYPE } from "../look/pairs";
import { type ColorKey, EASE, LOOK, MOTION, type TextStyle } from "../look/values";
import { partRadius } from "./corner";
import { ALWAYS, type Shown } from "./ink";
import { type Ctx, cssFont as font, cssMix as mix, esc, pathOf, r1, sansOf } from "./parts";
import { eventAt, stepGroup, windowOf } from "./step-groups";

const L = PAIRS_LOOK;
const T = PAIRS_TYPE;
const S = LOOK.stroke;
const EDGE = mix(LOOK.mix.capEdge, "transparent");
const DASH = L.dash.join(" ");

/** 部品の対応の図の見た目の規則 */
const PAIRS_CSS = [
  "[data-dg-only][hidden]{display:none}",
  `.dg-pr-head{${font(T.side)};fill:var(--ct)}`,
  `.dg-pr-mid{${font(T.middle)};fill:var(--ct)}`,
  `.dg-pr-part{fill:var(--surf);stroke:var(--line);stroke-width:${S.hair}}`,
  `.dg-pr-on{fill:none;stroke:var(--c);stroke-width:${L.part.strong}}`,
  `.dg-pr-halo{fill:none;stroke:${mix(L.tint.lit, "transparent")};stroke-width:${S.halo}}`,
  `.dg-pr-pn{${font(T.part)};fill:var(--ink)}`,
  `.dg-pr-nt{${font(T.note)};fill:var(--mute)}`,
  `.dg-pr-ntj{${font(sansOf(T.note))}}`,
  `.dg-pr-line{fill:none;stroke:var(--c);stroke-width:${L.line};stroke-linecap:round;stroke-linejoin:round}`,
  ".dg-pr-draw{stroke-dasharray:1 1}",
  `.dg-pr-glow{fill:none;stroke:${mix(L.tint.lit, "transparent")};stroke-width:${S.halo};stroke-linecap:round;stroke-linejoin:round}`,
  `.dg-pr-end{fill:var(--surf);stroke:var(--c);stroke-width:${L.line}}`,
  `.dg-pr-label{fill:${mix(L.tint.label)};stroke:${EDGE};stroke-width:${S.on}}`,
  `.dg-pr-lt{${font(T.label)};fill:var(--ink)}`,
  `.dg-pr-slot{fill:none;stroke:var(--line);stroke-width:${S.hair};stroke-dasharray:${DASH}}`,
  `.dg-pr-exh{${font(T.exampleHead)};fill:var(--mute)}`,
  `.dg-pr-ex{fill:var(--surf);stroke:var(--line);stroke-width:${S.hair}}`,
  `.dg-pr-exn{fill:var(--surf);stroke:var(--c);stroke-width:${S.on}}`,
  `.dg-pr-ext{${font(T.example)};fill:var(--ink)}`,
  `.dg-pr-strike{fill:none;stroke:var(--c);stroke-width:${S.mark};stroke-linecap:round}`,
  `.dg-pr-band{fill:${mix(L.tint.differ)};stroke:${EDGE};stroke-width:${S.on}}`,
  `.dg-pr-dn{${font(T.differName)};fill:var(--ct)}`,
  `.dg-pr-dt{${font(T.differ)};fill:var(--ink)}`,
  `.dg-pr-neq{${font(T.neq)};fill:var(--ct)}`,
  `.dg-pr-link{fill:none;stroke:var(--c);stroke-width:${S.on};stroke-dasharray:${DASH}}`,
].join("");

/** 字の規則の名前。等幅の字で書く字に仮名か漢字が在れば、和文の字の規則を足す */
const klass = (base: string, value: string, style: TextStyle): string =>
  style.family === "mono" && hasWide(value) ? `${base} ${base}j` : base;

/** 字を 1 つ描き、字の四角と見えている間を記録する */
const text = (
  ctx: Ctx,
  base: string,
  x: number,
  y: number,
  value: string,
  style: TextStyle,
  shown: Shown[],
  anchor: "start" | "middle" | "end" = "start",
): string => say(ctx, klass(base, value, style), x, y, value, style, shown, anchor);

/** 四角の属性 */
const box = (r: Rect, radius: number, ctx: Ctx): string =>
  `x="${r1(r.x)}" y="${r1(r.y)}" width="${r1(r.w)}" height="${r1(r.h)}" rx="${partRadius(ctx.corner, radius)}"`;

/** 行の高さ `h` の真ん中に字の真ん中を置く基準線 */
const middleOf = (top: number, h: number, style: TextStyle): number =>
  top + h / 2 + style.size * MIDDLE;

/** 列の色。1 つ目の列は緑、2 つ目の列は紫 */
const sideColor = (layout: PairsLayout, side: string): ColorKey =>
  layout.sides[0]?.id === side ? "green" : "violet";

/** 濃さを `at` から `to` へ変える動き */
const fade = (ctx: Ctx, at: number, a: number, b: number): string =>
  ctx.m.kf([
    [0, { opacity: a }],
    [at, { opacity: a }, EASE.inOut],
    [at + MOTION.fade, { opacity: b }],
    [ctx.m.total, { opacity: b }],
  ]);

/** 線を `at` から引く動き */
const drawIn = (ctx: Ctx, at: number): string =>
  ctx.m.kf([
    [0, { "stroke-dashoffset": 1 }],
    [at, { "stroke-dashoffset": 1 }, EASE.inOut],
    [at + MOTION.draw, { "stroke-dashoffset": 0 }],
    [ctx.m.total, { "stroke-dashoffset": 0 }],
  ]);

/** 列の見出しと真ん中の列の見出し */
function heads(layout: PairsLayout, ctx: Ctx): string {
  const out = layout.sides.map((side) => {
    const x = layout.narrow ? side.head.x + L.part.padX : side.head.x + side.head.w / 2;
    return `<g data-pairs-side="${esc(side.id)}" style="${cs(sideColor(layout, side.id))}">${text(ctx, "dg-pr-head", x, middleOf(side.head.y, side.head.h, T.side), side.name, T.side, ALWAYS, layout.narrow ? "start" : "middle")}</g>`;
  });
  const mid = layout.middle;
  if (mid)
    out.push(
      `<g data-pairs-middle="" style="${cs("amber")}">${text(ctx, "dg-pr-mid", mid.head.x + mid.head.w / 2, middleOf(mid.head.y, mid.head.h, T.middle), layout.words.middle, T.middle, ALWAYS, "middle")}</g>`,
    );
  return out.join("");
}

/** 段 `s` の部品の札。まだ対になっていない部品は薄く、対になった段は結ぶ時刻から濃くなって列の色の縁を出す */
function partCard(
  layout: PairsLayout,
  part: PairsPartSeat,
  ctx: Ctx,
  s: number,
  window: Shown,
): string {
  const paired = part.paired !== undefined && part.paired <= s;
  const now = part.paired === s;
  const at = now ? eventAt(ctx, s, part.event) : window[0];
  const shown: Shown[] = [window];
  const textH = part.lines.length * L.part.lineH + part.noteLines.length * L.part.noteH;
  let y = part.y + (part.h - textH) / 2;
  const words: string[] = [];
  for (const line of part.lines) {
    words.push(
      text(
        ctx,
        "dg-pr-pn",
        part.x + L.part.padX,
        middleOf(y, L.part.lineH, T.part),
        line,
        T.part,
        shown,
      ),
    );
    y += L.part.lineH;
  }
  for (const line of part.noteLines) {
    words.push(
      text(
        ctx,
        "dg-pr-nt",
        part.x + L.part.padX,
        middleOf(y, L.part.noteH, T.note),
        line,
        T.note,
        shown,
      ),
    );
    y += L.part.noteH;
  }
  if (ctx.paper) {
    const begin =
      part.paired === undefined ? ctx.m.restoring : eventAt(ctx, part.paired, part.event);
    const opacity = partInk(ctx, begin);
    return `<g class="dg-a" data-pairs-part="${esc(part.id)}" data-state="${paired ? "paired" : "waiting"}" style="${cs("slate")};${opacity}"><rect class="dg-pr-part" ${box(part, L.part.radius, ctx)} ${ctx.sh}/>${words.join("")}</g>`;
  }
  const ring = paired
    ? `<g${now ? ` class="dg-a" style="${ctx.m.vis(at)}"` : ""}><rect class="dg-pr-halo" ${box(part, L.part.radius, ctx)}/><rect class="dg-pr-on" ${box(part, L.part.radius, ctx)}/></g>`
    : "";
  const shade = !paired
    ? ` opacity="${L.part.faint}"`
    : now
      ? ` class="dg-a" style="${cs(sideColor(layout, part.side))};${fade(ctx, at, L.part.faint, 1)}"`
      : "";
  const color = now ? "" : ` style="${cs(sideColor(layout, part.side))}"`;
  return `<g data-pairs-part="${esc(part.id)}" data-state="${paired ? "paired" : "waiting"}"${shade}${color}><rect class="dg-pr-part" ${box(part, L.part.radius, ctx)} ${ctx.sh}/>${ring}${words.join("")}</g>`;
}

/** 段 `s` の対の線。両端に丸の印を持ち、結ぶ段は左から伸びる。違う所の段で関わる線は光る */
function pairLine(
  layout: PairsLayout,
  join: PairsJoin,
  ctx: Ctx,
  s: number,
  window: Shown,
): string {
  const lit = layout.differs.some((d) => d.step === s && d.of === join.left);
  const now = join.step === s;
  const at = now ? eventAt(ctx, s, join.event) : window[0];
  const d = pathOf(join.points, ctx.corner);
  const first = join.points[0] ?? [0, 0];
  const last = join.points.at(-1) ?? first;
  if (ctx.paper) {
    const begin = eventAt(ctx, join.step, join.event);
    const arrival = begin + MOTION.draw;
    const done = ctx.t.steps[join.step + 1]?.start;
    const dots = [first, last]
      .map(([x, y]) => `<circle class="dg-pr-end" cx="${r1(x)}" cy="${r1(y)}" r="${L.dot}"/>`)
      .join("");
    if (lit)
      return `<g data-pairs-line="${esc(join.left)}" data-state="lit" style="${cs("amber")}"><path class="dg-pr-glow" d="${d}"/><path class="dg-pr-line" d="${d}"/>${dots}</g>`;
    return `<g data-pairs-line="${esc(join.left)}" data-state="joined" style="${cs("slate")}"><path class="dg-pr-line dg-a" pathLength="1" d="${d}" style="stroke-dasharray:1;${penInk(ctx, begin, arrival, done)}"/>${partReveal(ctx, "tip", dots, arrival, done)}</g>`;
  }
  const ends = [first, last]
    .map(
      ([x, y]) =>
        `<circle class="dg-pr-end${now ? " dg-a" : ""}" cx="${r1(x)}" cy="${r1(y)}" r="${L.dot}"${now ? ` style="${ctx.m.vis(at)}"` : ""}/>`,
    )
    .join("");
  const line = now
    ? `<path class="dg-pr-line dg-pr-draw dg-a" pathLength="1" style="${drawIn(ctx, at)}" d="${d}"/>`
    : `<path class="dg-pr-line" d="${d}"/>`;
  const glow = lit ? `<path class="dg-pr-glow" d="${d}"/>` : "";
  // 狭い幅では、前の段で結んだ線を薄くして今の段の線を見分ける
  const faint = layout.narrow && !now && !lit ? ` opacity="${L.part.faint}"` : "";
  return `<g data-pairs-line="${esc(join.left)}" data-state="${lit ? "lit" : "joined"}" style="${cs(lit ? "amber" : "slate")}"${faint}>${glow}${line}${ends}</g>`;
}

/** 段 `s` の対の中身の札。中身の文の字だけを持つ */
function pairLabel(join: PairsJoin, ctx: Ctx, s: number, window: Shown): string {
  const now = join.step === s;
  const at = now ? eventAt(ctx, s, join.event) + MOTION.draw / 2 : window[0];
  const shown: Shown[] = [[at, window[1]]];
  const { label } = join;
  const top = label.y + L.label.padY;
  const lines = label.lines
    .map((line, i) =>
      text(
        ctx,
        "dg-pr-lt",
        label.x + label.w / 2,
        middleOf(top + i * L.label.lineH, L.label.lineH, T.label),
        line,
        T.label,
        shown,
        "middle",
      ),
    )
    .join("");
  const motion = now
    ? ` class="dg-popc dg-a" style="${cs("amber")};${ctx.m.pop(at)}"`
    : ` style="${cs("amber")}"`;
  return `<g data-pairs-label="${esc(join.left)}"${motion}><rect class="dg-pr-label" ${box(label, L.label.radius, ctx)}/>${lines}</g>`;
}

/** 真ん中の列の、まだ結んでいない対の空いた札 */
function slots(layout: PairsLayout, ctx: Ctx, s: number): string {
  if (!layout.middle) return "";
  return layout.pairs
    .filter((join) => join.step > s)
    .map((join) => `<rect class="dg-pr-slot" ${box(join.label, L.label.radius, ctx)}/>`)
    .join("");
}

/** 段 `s` の例の札の組。出す段は前の札が現れ、取り消し線を引かれて薄くなり、後の札が現れる */
function exampleCard(
  layout: PairsLayout,
  ex: PairsExampleSeat,
  ctx: Ctx,
  s: number,
  window: Shown,
): string {
  const now = ex.step === s;
  const at = now ? eventAt(ctx, s, ex.event) : window[0];
  const later = at + MOTION.lineup.slide;
  const part = layout.parts.find((p) => p.id === ex.part);
  const color = part ? sideColor(layout, part.side) : "slate";
  const head = text(ctx, "dg-pr-exh", ex.head[0], ex.head[1], layout.words.example, T.exampleHead, [
    [at, window[1]],
  ]);
  const b = ex.before;
  const bText = text(
    ctx,
    "dg-pr-ext",
    b.x + L.example.padX,
    middleOf(b.y, b.h, T.example),
    b.text,
    T.example,
    [[at, window[1]]],
  );
  const mid = middleOf(b.y, b.h, T.example) - T.example.size * MIDDLE;
  const strike = now
    ? `<path data-pairs-strike="" class="dg-pr-strike dg-pr-draw dg-a" pathLength="1" style="${drawIn(ctx, later)}" d="M${r1(b.x + L.example.padX / 2)} ${r1(mid)}H${r1(b.x + b.w - L.example.padX / 2)}"/>`
    : `<path data-pairs-strike="" class="dg-pr-strike" d="M${r1(b.x + L.example.padX / 2)} ${r1(mid)}H${r1(b.x + b.w - L.example.padX / 2)}"/>`;
  const bShade = now
    ? ` class="dg-a" style="${fade(ctx, later, 1, L.part.faint)}"`
    : ` opacity="${L.part.faint}"`;
  const before = `<g data-pairs-before=""${bShade}><rect class="dg-pr-ex" ${box(b, L.example.radius, ctx)}/>${bText}<g style="${cs("rose")}">${strike}</g></g>`;
  const a = ex.after;
  const aText = text(
    ctx,
    "dg-pr-ext",
    a.x + L.example.padX,
    middleOf(a.y, a.h, T.example),
    a.text,
    T.example,
    [[now ? later : at, window[1]]],
  );
  const after = `<g data-pairs-after=""${now ? ` class="dg-a" style="${ctx.m.rise(later)}"` : ""}><rect class="dg-pr-exn" ${box(a, L.example.radius, ctx)}/>${aText}</g>`;
  const motion = now
    ? ` class="dg-a" style="${cs(color)};${ctx.m.vis(at)}"`
    : ` style="${cs(color)}"`;
  return `<g data-pairs-example="${esc(ex.part)}"${motion}>${head}${before}${after}</g>`;
}

/** 段 `s` の違う所の帯。名前と、左の文と「≠」と右の文 */
function differBand(d: PairsDifferSeat, ctx: Ctx, s: number, window: Shown): string {
  const now = d.step === s;
  const at = now ? eventAt(ctx, s, d.event) : window[0];
  const shown: Shown[] = [[at, window[1]]];
  const D = L.differ;
  const name = text(
    ctx,
    "dg-pr-dn",
    d.x + D.padX,
    middleOf(d.y + D.padY, D.nameH, T.differName),
    d.name,
    T.differName,
    shown,
  );
  const lines = (list: readonly string[], [x, y]: readonly [number, number]): string =>
    list
      .map((line, i) =>
        text(
          ctx,
          "dg-pr-dt",
          x,
          middleOf(y + i * D.lineH, D.lineH, T.differ),
          line,
          T.differ,
          shown,
        ),
      )
      .join("");
  const neq = text(
    ctx,
    "dg-pr-neq",
    d.neqAt[0],
    middleOf(d.neqAt[1], D.lineH, T.neq),
    "≠",
    T.neq,
    shown,
    d.leftAt[1] === d.rightAt[1] ? "middle" : "start",
  );
  const motion = now
    ? ` class="dg-a" style="${cs("amber")};${ctx.m.rise(at)}"`
    : ` style="${cs("amber")}"`;
  return `<g data-pairs-differ="${esc(d.name)}"${motion}><rect class="dg-pr-band" ${box(d, D.radius, ctx)} ${ctx.sh}/>${name}${lines(d.leftLines, d.leftAt)}${neq}${lines(d.rightLines, d.rightAt)}</g>`;
}

/** 段 `s` の、違う所の帯から関わる対の線へ引く点線 */
function differLink(d: PairsDifferSeat, ctx: Ctx, s: number, window: Shown): string {
  if (d.link.length < 2) return "";
  const at = d.step === s ? eventAt(ctx, s, d.event) : window[0];
  const motion =
    at > window[0]
      ? ` class="dg-pr-link dg-a" style="${cs("amber")};${ctx.m.vis(at)}"`
      : ` class="dg-pr-link" style="${cs("amber")}"`;
  return `<path data-pairs-link="${esc(d.name)}"${motion} d="${pathOf(d.link, ctx.corner)}"/>`;
}

/** 部品の対応の図 */
export function drawPairs(
  layout: PairsLayout,
  ctx: Ctx,
): { base: string; css: string; attrs: string } {
  const steps: string[] = [];
  for (let s = 0; s < ctx.t.steps.length; s++) {
    const window = windowOf(ctx, s);
    const joined = layout.pairs.filter((join) => join.step <= s);
    const differs = layout.differs.filter((d) => d.step <= s);
    steps.push(
      stepGroup(
        ctx,
        s,
        [
          slots(layout, ctx, s),
          ...joined.map((join) => pairLine(layout, join, ctx, s, window)),
          ...differs.filter((d) => d.step === s).map((d) => differLink(d, ctx, s, window)),
          ...layout.parts.map((part) => partCard(layout, part, ctx, s, window)),
          ...joined.map((join) => pairLabel(join, ctx, s, window)),
          ...layout.examples
            .filter((ex) => ex.step <= s)
            .map((ex) => exampleCard(layout, ex, ctx, s, window)),
          ...differs.map((d) => differBand(d, ctx, s, window)),
        ].join(""),
      ),
    );
  }
  return {
    base: `<g class="dg-pr">${partReveal(ctx, "headings", heads(layout, ctx), ctx.t.steps[0]?.start ?? 0)}${steps.join("")}</g>`,
    css: PAIRS_CSS,
    attrs: ' data-diagram="pairs"',
  };
}
