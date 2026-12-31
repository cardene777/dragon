/**
 * 物の集まりの図 (`stock`、#4178) を描く部品。見た目の元は step 2 で本人が選んだ案A (口に門を立てた入れ物と門の下の受け皿) と案B (2 つの区画と境の橋)。
 *
 * 入れ物と口と門と受け皿と区画と表の枠と規則の行と順番の帯の枠と連なりの出来事の札は、段で変わらないので段の外に描く。
 * 物のカード、参照の線、札、規則の印、表の行の値、`by` の線、順番の帯のチップ、入力の札、連なりの線は、段ごとの組 (`data-dg-only`) に描く。
 * 段の中で作った物は門から弾んで入れ物の席へ入り、使った物は前の席から受け皿へ滑って薄くなり、取り消し線を引かれる。
 * 検査と使う側が読む印 (`data-stock-*`) は `docs/design/specs/stock-pairs.md` の約束のとおりに付ける。
 * 色と字の大きさは値の表 (`look/stock.ts` と `look/values.ts`) から読み、見た目の規則はこの図の SVG にだけ書く。
 * この file は後から読む物の集まりの図の塊 (`kinds/stock.ts`) だけが読む
 */
import { partReveal } from "./reveal";
import { crossPath, MIDDLE, say } from "../blocks/card/draw";
import { cs } from "../blocks/color/draw";
import type {
  StockEventSeat,
  StockLayout,
  StockLineSeat,
  StockSeat,
  StockTag,
} from "../kinds/stock/layout";
import { hasWide, textWidth } from "../layout/measure";
import type { Rect } from "../layout/scene";
import { STOCK_LOOK, STOCK_TYPE } from "../look/stock";
import { type ColorKey, EASE, LOOK, MOTION, type TextStyle } from "../look/values";
import { partRadius } from "./corner";
import { ALWAYS, type Shown } from "./ink";
import type { Frame } from "./motion";
import {
  arrowHead,
  type Ctx,
  cssFont as font,
  cssMix as mix,
  esc,
  pathOf,
  r1,
  sansOf,
} from "./parts";
import { eventAt, stepGroup, windowOf } from "./step-groups";

const L = STOCK_LOOK;
const T = STOCK_TYPE;
const S = LOOK.stroke;
const DASH = L.tray.dash.join(" ");
const EDGE = mix(LOOK.mix.capEdge, "transparent");

/** 物の集まりの図の見た目の規則。等幅の字で書く字に仮名か漢字が在る時は `j` の付いた規則で和文の字にする */
const STOCK_CSS = [
  "[data-dg-only][hidden]{display:none}",
  `.dg-sk-pool{fill:${mix(L.pool.tint)};stroke:${EDGE};stroke-width:${S.on}}`,
  `.dg-sk-zoneu{fill:${mix(L.tint.tray)};stroke:var(--line);stroke-width:${S.hair}}`,
  ".dg-sk-sw{fill:var(--c)}",
  `.dg-sk-title{${font(T.title)};fill:var(--ct)}`,
  `.dg-sk-note{${font(T.note)};fill:var(--mute)}`,
  `.dg-sk-mouth{fill:${mix(L.gate.tint)}}`,
  `.dg-sk-lip{fill:none;stroke:${EDGE};stroke-width:${S.on};stroke-linecap:round}`,
  `.dg-sk-gate{fill:${mix(L.gate.tint)};stroke:${EDGE};stroke-width:${S.on}}`,
  `.dg-sk-frame{fill:${mix(L.tint.frame)};stroke:${EDGE};stroke-width:${S.on}}`,
  `.dg-sk-ev{${font(T.event)};fill:var(--ct)}`,
  `.dg-sk-evn{${font(T.eventNote)};fill:var(--mute)}`,
  `.dg-sk-dot{${font(T.dot)};fill:var(--ct)}`,
  `.dg-sk-lit{fill:none;stroke:var(--c);stroke-width:${L.card.strong}}`,
  `.dg-sk-card{fill:var(--surf);stroke:var(--line);stroke-width:${L.card.edge}}`,
  `.dg-sk-cardu{stroke-dasharray:${DASH}}`,
  `.dg-sk-band{fill:${mix(L.tint.band)}}`,
  `.dg-sk-cn{${font(T.card)};fill:var(--ink2)}`,
  `.dg-sk-cnj{${font(sansOf(T.card))}}`,
  `.dg-sk-am{${font(T.amount)};fill:var(--ink)}`,
  `.dg-sk-amj{${font(sansOf(T.amount))}}`,
  `.dg-sk-lk{${font(T.lock)};fill:var(--mute)}`,
  `.dg-sk-strike{fill:none;stroke:var(--c);stroke-width:${L.card.strike};stroke-linecap:round}`,
  ".dg-sk-draw{stroke-dasharray:1 1}",
  `.dg-sk-on{fill:none;stroke:var(--c);stroke-width:${L.card.strong}}`,
  `.dg-sk-tray{fill:${mix(L.tint.tray)};stroke:var(--line);stroke-width:${S.hair};stroke-dasharray:${DASH}}`,
  `.dg-sk-trayt{${font(T.tray)};fill:var(--mute)}`,
  `.dg-sk-chip{fill:var(--surf);stroke:var(--line);stroke-width:${S.hair}}`,
  `.dg-sk-no{${font(T.ruleNo)};fill:var(--mute)}`,
  `.dg-sk-rn{${font(T.rule)};fill:var(--ink)}`,
  `.dg-sk-mk{${font(T.mark)};fill:var(--ct)}`,
  `.dg-sk-fv{${font(T.failed)};fill:var(--ct)}`,
  `.dg-sk-queue{fill:${mix(L.tint.chip)};stroke:var(--hair);stroke-width:${S.hair}}`,
  `.dg-sk-qt{${font(T.queue)};fill:var(--mute)}`,
  `.dg-sk-qc{fill:var(--surf);stroke:${EDGE};stroke-width:${S.on}}`,
  `.dg-sk-qct{${font(T.chip)};fill:var(--ink)}`,
  `.dg-sk-table{fill:var(--surf);stroke:var(--line);stroke-width:${S.hair}}`,
  `.dg-sk-thead{fill:${mix(L.table.tint)}}`,
  `.dg-sk-th{${font(T.head)};fill:var(--mute)}`,
  `.dg-sk-rw{${font(T.row)};fill:var(--ink)}`,
  `.dg-sk-val{${font(T.value)};fill:var(--ink)}`,
  `.dg-sk-valj{${font(sansOf(T.value))}}`,
  ".dg-sk-new{fill:var(--ct)}",
  `.dg-sk-old{${font(T.old)};fill:var(--mute)}`,
  `.dg-sk-oldj{${font(sansOf(T.old))}}`,
  `.dg-sk-rowon{fill:${mix(L.tint.row)}}`,
  `.dg-sk-sep{stroke:var(--hair);stroke-width:${S.hair}}`,
  `.dg-sk-tag{fill:${mix(L.tint.tag)};stroke:${EDGE};stroke-width:${S.on}}`,
  `.dg-sk-tn{${font(T.tagName)};fill:var(--ct)}`,
  `.dg-sk-tv{${font(T.tagValue)};fill:var(--ink)}`,
  `.dg-sk-tvj{${font(sansOf(T.tagValue))}}`,
  `.dg-sk-ref{fill:${mix(L.tint.refusal)};stroke:var(--c);stroke-width:${S.on}}`,
  `.dg-sk-reft{${font(T.refusal)};fill:var(--ct)}`,
  `.dg-sk-x{fill:none;stroke:var(--c);stroke-width:${S.glyph};stroke-linecap:round}`,
  `.dg-sk-rl{fill:none;stroke:var(--c);stroke-width:${S.edge};stroke-linecap:round;stroke-linejoin:round}`,
  `.dg-sk-rh{fill:none;stroke:var(--c);stroke-width:${S.arrow};stroke-linecap:round;stroke-linejoin:round}`,
  `.dg-sk-by{fill:none;stroke:var(--c);stroke-width:${S.hair};stroke-dasharray:${DASH}}`,
  `.dg-sk-in{fill:var(--surf);stroke:${EDGE};stroke-width:${S.hair}}`,
  `.dg-sk-int{${font(T.input)};fill:var(--ink)}`,
  `.dg-sk-tg{${font(T.target)};fill:var(--mute)}`,
  `.dg-sk-tgj{${font(sansOf(T.target))}}`,
  `.dg-sk-pf{${font(T.proof)};fill:var(--mute)}`,
  `.dg-sk-ok{${font(T.mark)};fill:var(--ct)}`,
  `.dg-sk-stub{fill:none;stroke:var(--line);stroke-width:${S.edge};stroke-linecap:round;stroke-dasharray:${DASH}}`,
  `.dg-sk-track{fill:none;stroke:var(--c);stroke-width:${S.git};stroke-linecap:round;stroke-linejoin:round}`,
  `.dg-sk-spent{fill:none;stroke:var(--line);stroke-width:${S.edge};stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:${DASH}}`,
  `.dg-sk-lt{${font(T.line)};fill:var(--ink2)}`,
  `.dg-sk-ltj{${font(sansOf(T.line))}}`,
  `.dg-sk-link{fill:none;stroke:var(--c);stroke-width:${S.on};stroke-dasharray:${DASH}}`,
].join("");

/** 字の規則の名前。等幅の字の規則で書く字に仮名か漢字が在れば、和文の字の規則を足す */
const klass = (base: string, text: string, style: TextStyle): string =>
  style.family === "mono" && hasWide(text) ? `${base} ${base}j` : base;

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
const box = (r: Rect, radius = 0, ctx?: Ctx): string =>
  `x="${r1(r.x)}" y="${r1(r.y)}" width="${r1(r.w)}" height="${r1(r.h)}"${radius > 0 && ctx ? ` rx="${partRadius(ctx.corner, radius)}"` : ""}`;

/** 字の行の基準線。行の高さ `h` の真ん中に字の真ん中を置く */
const middleOf = (top: number, h: number, style: TextStyle): number =>
  top + h / 2 + style.size * MIDDLE;

/** `at` から出る動き。段の始まりより後の時だけ動かす */
const from = (ctx: Ctx, at: number | undefined, window: Shown): string =>
  at === undefined || at <= window[0] ? "" : ctx.m.vis(at, ctx.m.last);

/** 名前の前の色の印と名前と説明。入れ物と区画の見出し */
function heading(
  ctx: Ctx,
  x: number,
  nameY: number,
  name: string,
  note: string | undefined,
  shown: Shown[],
): string {
  const sw = T.title.size * 0.6;
  const mark = `<rect class="dg-sk-sw" x="${r1(x)}" y="${r1(nameY - T.title.size * MIDDLE - sw / 2)}" width="${r1(sw)}" height="${r1(sw)}" rx="${partRadius(ctx.corner, sw / 4)}"/>`;
  const tx = x + sw + L.card.gap / 2;
  return `${mark}${text(ctx, "dg-sk-title", tx, nameY, name, T.title, ALWAYS)}${note === undefined ? "" : text(ctx, "dg-sk-note", tx, nameY + (L.pool.noteY - L.pool.nameY), note, T.note, shown)}`;
}

/** 入れ物の枠と見出しと口。口は左の縁に開いた門の地の色の帯で、広い並べ方では門から口へ同じ色の通り道を引く */
function containerFrame(layout: StockLayout, ctx: Ctx): string {
  const c = layout.container;
  if (!c) return "";
  const head = heading(ctx, c.x + L.pool.pad, c.y + L.pool.nameY, c.name, undefined, ALWAYS);
  const face = ctx.paper ? ' style="fill:var(--surf);stroke:var(--ink)"' : "";
  const frame = `<g data-stock-container="" style="${cs(ctx.paper ? "slate" : "green")}"><rect class="dg-sk-pool" ${box(c, L.pool.radius, ctx)}${face}/>${head}</g>`;
  const mouth = c.mouth;
  if (!mouth) return frame;
  const lanes =
    layout.look === "gate" && !layout.narrow ? layout.events.filter((e) => e.form === "gate") : [];
  const lane = L.pool.mouthPad * 2;
  const paths = lanes
    .map((e) => {
      const cy = e.y + e.h / 2;
      return `<rect class="dg-sk-mouth" x="${r1(e.x + e.w)}" y="${r1(cy - lane / 2)}" width="${r1(c.x - e.x - e.w + mouth.w / 2)}" height="${r1(lane)}"/><path class="dg-sk-lip" d="M${r1(e.x + e.w)} ${r1(cy - lane / 2)}H${r1(c.x)}M${r1(e.x + e.w)} ${r1(cy + lane / 2)}H${r1(c.x)}"/>`;
    })
    .join("");
  return `${frame}<g style="${cs(ctx.paper ? "slate" : "amber")}">${paths}<rect data-stock-mouth="" class="dg-sk-mouth" ${box(mouth, mouth.w / 2, ctx)}/></g>`;
}

/** 受け皿。点線の枠と題 */
function trayFrame(layout: StockLayout, ctx: Ctx): string {
  const t = layout.tray;
  if (!t) return "";
  return `<g data-stock-tray="" style="${cs("slate")}"><rect class="dg-sk-tray" ${box(t, L.tray.radius, ctx)}/>${text(ctx, "dg-sk-trayt", t.x + L.tray.pad, t.y + L.tray.top / 2 + T.tray.size * MIDDLE + L.tray.pad / 4, layout.words.tray, T.tray, ALWAYS)}</g>`;
}

/** 2 つの区画。未使用の区画は上で入れ物の名前を、使用済みの区画は下で題を下の端に持つ */
function zoneFrames(layout: StockLayout, ctx: Ctx): string {
  const z = layout.zones;
  if (!z) return "";
  const note = layout.notes.some((n) => n.target === "pool");
  const top = `<g data-stock-zone="unused" style="${cs("green")}"><rect class="dg-sk-pool" ${box(z.unused, L.pool.radius, ctx)}/>${heading(ctx, z.unused.x + L.pool.pad, z.unused.y + L.pool.nameY - L.card.gap / 2, z.name, note ? undefined : layout.words.unused, ALWAYS)}</g>`;
  const nameY = z.used.y + z.used.h - L.zones.head / 2 + T.title.size * MIDDLE;
  const sub = text(
    ctx,
    "dg-sk-note",
    z.used.x + z.used.w - L.pool.pad,
    nameY,
    layout.words.outside,
    T.note,
    ALWAYS,
    "end",
  );
  const bottom = `<g data-stock-zone="used" style="${cs("slate")}"><rect class="dg-sk-zoneu" ${box(z.used, L.pool.radius, ctx)}/>${heading(ctx, z.used.x + L.pool.pad, nameY, layout.words.used, undefined, ALWAYS)}${sub}</g>`;
  return top + bottom;
}

/** 連なりの札に物の線が初めて出入りする段。線が出入りしない札は初めの段 */
function firstStep(layout: StockLayout, id: string): number {
  const steps = layout.lines.filter((l) => l.from === id || l.to === id).map((l) => l.step);
  return steps.length > 0 ? Math.min(...steps) : 0;
}

/**
 * 門と橋と枠と連なりの札。名前の行を真ん中に揃え、説明を下に添える。
 * 連なりの札は、物の線が初めて出入りする段 (`from`) まで出さない。後の札を先に出すと、まだ使われない線がその札を貫いて見える
 */
function eventFrame(e: StockEventSeat, ctx: Ctx, from = 0): string {
  const attrs = ` data-stock-event="${esc(e.id)}" data-form="${e.form}"`;
  const color = cs(ctx.paper ? "slate" : "amber");
  const face = ctx.paper ? ' style="fill:var(--surf);stroke:var(--ink)"' : "";
  if (e.form === "dot") {
    const name = text(
      ctx,
      "dg-sk-dot",
      e.x + e.w / 2,
      middleOf(e.y, e.h, T.dot),
      e.name,
      T.dot,
      ALWAYS,
      "middle",
    );
    const stub = e.stub
      ? `<path data-stock-earlier="${esc(e.id)}" class="dg-sk-stub" d="${e.stub.w >= e.stub.h ? `M${r1(e.stub.x)} ${r1(e.y + e.h / 2)}H${r1(e.stub.x + e.stub.w)}` : `M${r1(e.x + e.w / 2)} ${r1(e.stub.y)}V${r1(e.stub.y + e.stub.h)}`}"/>`
      : "";
    const rise = from > 0 ? ` class="dg-a"` : "";
    const style = from > 0 ? `${color};${ctx.m.rise(windowOf(ctx, from)[0])}` : color;
    return `${stub}<g${attrs}${rise} style="${style}"><rect class="dg-sk-gate" ${box(e, e.h / 2, ctx)}${face}/>${name}</g>`;
  }
  if (e.form === "frame") {
    const name = text(
      ctx,
      "dg-sk-ev",
      e.x + L.frame.pad,
      e.y + L.frame.head / 2 + T.event.size * MIDDLE,
      e.name,
      T.event,
      ALWAYS,
    );
    const note =
      e.noteLines[0] === undefined
        ? ""
        : text(
            ctx,
            "dg-sk-evn",
            e.x + L.frame.pad + textWidth(e.name, T.event) + L.card.gap,
            e.y + L.frame.head / 2 + T.event.size * MIDDLE,
            e.noteLines[0],
            T.eventNote,
            ALWAYS,
          );
    return `<g${attrs} style="${color}"><rect class="dg-sk-frame" ${box(e, L.gate.radius, ctx)}${face}/>${name}${note}</g>`;
  }
  const lineH = L.gate.lineH;
  const noteH = lineH - 2;
  const textH = e.lines.length * lineH + e.noteLines.length * noteH;
  const room =
    e.form === "bridge" ? e.h - (e.h > L.gate.minH + 1 ? L.tag.oneH + L.gate.padY / 2 : 0) : e.h;
  let y = e.y + (Math.max(room, textH + L.gate.padY * 2) - textH) / 2;
  const cx = e.x + e.w / 2;
  const parts = e.lines.map((line) => {
    const out = text(
      ctx,
      "dg-sk-ev",
      cx,
      y + lineH / 2 + T.event.size * MIDDLE,
      line,
      T.event,
      ALWAYS,
      "middle",
    );
    y += lineH;
    return out;
  });
  for (const line of e.noteLines) {
    parts.push(
      text(
        ctx,
        "dg-sk-evn",
        cx,
        y + noteH / 2 + T.eventNote.size * MIDDLE,
        line,
        T.eventNote,
        ALWAYS,
        "middle",
      ),
    );
    y += noteH;
  }
  return `<g${attrs} style="${color}"><rect class="dg-sk-gate" ${box(e, L.gate.radius, ctx)} ${ctx.sh}${face}/>${parts.join("")}</g>`;
}

/** 規則の行。番号の四角と名前 */
function ruleRows(layout: StockLayout, ctx: Ctx): string {
  return layout.rules
    .map((r) => {
      const chip: Rect = {
        x: r.x,
        y: r.y + (L.rule.h - L.rule.chip) / 2,
        w: L.rule.chip,
        h: L.rule.chip,
      };
      const no = text(
        ctx,
        "dg-sk-no",
        chip.x + chip.w / 2,
        middleOf(chip.y, chip.h, T.ruleNo),
        String(r.no),
        T.ruleNo,
        ALWAYS,
        "middle",
      );
      const name = text(
        ctx,
        "dg-sk-rn",
        r.x + L.rule.chip + L.queue.chipGap,
        middleOf(r.y, L.rule.h, T.rule),
        r.name,
        T.rule,
        ALWAYS,
      );
      return `<g data-stock-rule="${esc(r.id)}"><rect class="dg-sk-chip" ${box(chip, L.rule.chip / 4, ctx)}/>${no}${name}</g>`;
    })
    .join("");
}

/** 表の枠と名前と列の見出し。行は段ごとの組に描く */
function tableFrame(layout: StockLayout, ctx: Ctx, rows: string): string {
  const t = layout.table;
  if (!t) return "";
  const name = text(
    ctx,
    "dg-sk-title",
    t.x + L.table.padX,
    middleOf(t.y, L.table.head, T.title),
    t.name,
    T.title,
    ALWAYS,
  );
  const head = `<rect class="dg-sk-thead" ${box(t.head)}/>`;
  const key =
    t.key === undefined
      ? ""
      : text(
          ctx,
          "dg-sk-th",
          t.x + L.table.padX,
          middleOf(t.head.y, t.head.h, T.head),
          t.key,
          T.head,
          ALWAYS,
        );
  const value =
    t.value === undefined
      ? ""
      : text(
          ctx,
          "dg-sk-th",
          t.valueX + L.table.padX,
          middleOf(t.head.y, t.head.h, T.head),
          t.value,
          T.head,
          ALWAYS,
        );
  const seps = t.rows
    .slice(1)
    .map((r) => `<path class="dg-sk-sep" d="M${r1(t.x)} ${r1(r.y)}H${r1(t.x + t.w)}"/>`)
    .join("");
  const col = `<path class="dg-sk-sep" d="M${r1(t.valueX)} ${r1(t.head.y)}V${r1((t.rows.at(-1)?.y ?? t.head.y) + (t.rows.at(-1)?.h ?? t.head.h))}"/>`;
  return `<g data-stock-table="" style="${cs("blue")}"><rect class="dg-sk-table" ${box(t, L.tag.radius, ctx)} ${ctx.sh}/>${name}${head}${key}${value}${seps}${col}${rows}</g>`;
}

/** 段 `s` の表の行。今の値を書き、書き換えた段は前の値を取り消し線付きで右に添える。印を付けた行は地を塗る */
function tableRows(layout: StockLayout, ctx: Ctx, s: number, window: Shown): string {
  const t = layout.table;
  if (!t) return "";
  return t.rows
    .map((row) => {
      const v = layout.values.find((value) => value.step === s && value.row === row.id);
      if (!v) return "";
      const at = v.at === undefined ? undefined : eventAt(ctx, s, v.at);
      const y = middleOf(row.y, row.h, T.row);
      const on = v.pick
        ? `<rect class="dg-sk-rowon" ${box({ x: row.x + 1, y: row.y + 1, w: row.w - 2, h: row.h - 2 })}/>`
        : "";
      const name = text(ctx, "dg-sk-rw", row.x + L.table.padX, y, row.name, T.row, [window]);
      const vx = t.valueX + L.table.padX;
      const nowShown: Shown[] = [[at ?? window[0], window[1]]];
      const now = `<g class="dg-a" style="${from(ctx, at, window)}">${text(ctx, v.old === undefined ? "dg-sk-val" : "dg-sk-val dg-sk-new", vx, middleOf(row.y, row.h, T.value), v.now, T.value, nowShown)}</g>`;
      let old = "";
      if (v.old !== undefined) {
        const ox = vx + textWidth(v.now, T.value) + L.table.padX;
        const oy = middleOf(row.y, row.h, T.old);
        const w = textWidth(v.old, T.old);
        const mid = oy - T.old.size * MIDDLE;
        old = `<g data-stock-old="">${text(ctx, "dg-sk-old", ox, oy, v.old, T.old, [window])}<path data-stock-strike="" class="dg-sk-strike dg-sk-draw dg-a" style="${cs("rose")};${drawIn(ctx, at ?? window[0])}" pathLength="1" d="M${r1(ox - 2)} ${r1(mid)}H${r1(ox + w + 2)}"/></g>`;
      }
      return `<g data-stock-row="${esc(row.id)}">${on}${name}${now}${old}</g>`;
    })
    .join("");
}

/** 線を `at` から引く動き */
const drawIn = (ctx: Ctx, at: number): string =>
  ctx.m.kf([
    [0, { "stroke-dashoffset": 1 }],
    [at, { "stroke-dashoffset": 1 }, EASE.inOut],
    [at + MOTION.draw, { "stroke-dashoffset": 0 }],
    [ctx.m.total, { "stroke-dashoffset": 0 }],
  ]);

/** 濃さを `at` から `to` へ変える動き */
const fadeTo = (ctx: Ctx, at: number, to: number): string =>
  ctx.m.kf([
    [0, { opacity: 1 }],
    [at, { opacity: 1 }, EASE.inOut],
    [at + MOTION.fade, { opacity: to }],
    [ctx.m.total, { opacity: to }],
  ]);

/** カードの中身。名前、金額、使える条件の帯と字。使われた物は名前と金額に取り消し線を引く */
function cardBody(
  seat: StockSeat,
  ctx: Ctx,
  shown: Shown[],
  strikeAt: number | undefined,
  used: boolean,
  strike: boolean,
): string {
  const { x, y, w, h } = seat;
  const r = partRadius(ctx.corner, L.card.radius);
  const tx = x + L.card.padX;
  const nameY = y + L.card.nameY;
  const amountY = y + L.card.amountY;
  const parts = [
    `<rect class="dg-sk-card${used ? " dg-sk-cardu" : ""}" ${box(seat, L.card.radius, ctx)} ${ctx.sh}/>`,
  ];
  if (seat.lock !== undefined) {
    const top = y + h - L.card.band;
    parts.push(
      `<path class="dg-sk-band" style="${cs("slate")}" d="M${r1(x + L.card.edge / 2)} ${r1(top)}H${r1(x + w - L.card.edge / 2)}V${r1(y + h - r)}a${r} ${r} 0 0 1 -${r} ${r}H${r1(x + r)}a${r} ${r} 0 0 1 -${r} -${r}Z"/>`,
      text(ctx, "dg-sk-lk", tx, middleOf(top, L.card.band, T.lock), seat.lock, T.lock, shown),
    );
  }
  parts.push(text(ctx, "dg-sk-cn", tx, nameY, seat.name, T.card, shown));
  if (seat.amount !== undefined)
    parts.push(text(ctx, "dg-sk-am", tx, amountY, seat.amount, T.amount, shown));
  if (used && strike) {
    const lines = [
      [nameY, seat.name, T.card] as const,
      ...(seat.amount === undefined ? [] : [[amountY, seat.amount, T.amount] as const]),
    ]
      .map(([ly, value, style]) => {
        const mid = ly - style.size * MIDDLE;
        const end = Math.min(x + w - L.card.padX / 2, tx + textWidth(value, style) + 2);
        return strikeAt === undefined
          ? `<path class="dg-sk-strike" d="M${r1(tx - 2)} ${r1(mid)}H${r1(end)}"/>`
          : `<path class="dg-sk-strike dg-sk-draw dg-a" pathLength="1" style="${drawIn(ctx, strikeAt)}" d="M${r1(tx - 2)} ${r1(mid)}H${r1(end)}"/>`;
      })
      .join("");
    parts.push(`<g data-stock-strike="" style="${cs("slate")}">${lines}</g>`);
  }
  return parts.join("");
}

/**
 * 段 `s` の物のカード。作った物は作った出来事の上から弾んで席へ入り、使った物は前の席から滑って薄くなる。
 * 印を付ける段は、印を付けた物の縁を光らせ、ほかの物を印を付けた時刻から薄くする
 */
function itemCard(seat: StockSeat, ctx: Ctx, s: number, window: Shown, thinChain: boolean): string {
  const { m } = ctx;
  const made = seat.state === "made";
  const usedNow = seat.state === "used" && !seat.spent;
  const at = seat.event === undefined ? window[0] : eventAt(ctx, s, seat.event);
  const pickAt = seat.pickAt === undefined ? window[0] : eventAt(ctx, s, seat.pickAt);
  const shown: Shown[] = made ? [[at, window[1]]] : [window];
  const used = seat.state === "used";
  const parts = [cardBody(seat, ctx, shown, usedNow ? at : undefined, used, !thinChain)];
  const outline = (color: ColorKey, a: number): string =>
    `<rect class="dg-sk-on${a > window[0] ? " dg-a" : ""}" ${box(seat, L.card.radius, ctx)} style="${cs(color)}${a > window[0] ? `;${m.vis(a, m.last)}` : ""}"/>`;
  if (made && !thinChain) parts.push(outline("green", at));
  if (seat.pick === "on" && !thinChain) parts.push(outline("blue", pickAt));
  // 濃さは物の要素に書き、検査と使う側が要素から読めるようにする
  let fade = "";
  if (seat.spent && seat.pick !== "on" && !thinChain) fade = ` opacity="${L.card.faint}"`;
  else {
    const times = [
      ...(usedNow && !thinChain ? [at] : []),
      ...(seat.pick === "off" ? [pickAt] : []),
    ];
    if (times.length > 0)
      fade = ` class="dg-a" style="${fadeTo(ctx, Math.min(...times), L.card.faint)}"`;
  }
  const attrs = ` data-stock-item="${esc(seat.id)}" data-state="${seat.state}"${seat.pick ? ` data-pick="${seat.pick}"` : ""}${fade}`;
  const back = seat.from ? [seat.from.x - seat.x, seat.from.y - seat.y] : undefined;
  let body = parts.join("");
  if (back) {
    const [dx = 0, dy = 0] = back;
    const slide = MOTION.lineup.slide;
    if (made) {
      const frames: [number, number, number, number?, string?][] = [
        [0, dx, dy, LOOK.popFrom],
        [at, dx, dy, LOOK.popFrom, EASE.out],
        [at + slide, 0, 0, 1],
        [m.total, 0, 0, 1],
      ];
      const appear: Frame[] = [
        [0, { opacity: 0 }],
        [at, { opacity: 0 }],
        [at + MOTION.fade / 2, { opacity: 1 }],
        [m.total, { opacity: 1 }],
      ];
      body = `<g class="dg-popc dg-a" style="${m.move(frames, appear)}">${body}</g>`;
    } else {
      const frames: [number, number, number, number?, string?][] = [
        [0, dx, dy],
        [at, dx, dy, 1, EASE.inOut],
        [at + slide, 0, 0],
        [m.total, 0, 0],
      ];
      if (ctx.paper && usedNow && dx && dy)
        frames.splice(2, 0, [at + slide / 2, dx, 0, 1, EASE.inOut]);
      body = `<g class="dg-a" style="${m.move(frames)}">${body}</g>`;
    }
  } else if (made) body = `<g class="dg-popc dg-a" style="${m.pop(at)}">${body}</g>`;
  return `<g${attrs}>${body}</g>`;
}

/** 参照の線の色。指す線は門の色、証明が条件を満たした線は緑、断られた線は赤 */
const REF_COLOR: Record<string, ColorKey> = {
  pointed: "amber",
  unlocked: "green",
  refused: "rose",
};

/** 段 `s` の参照の線。その段で引いた線は引いた時刻から伸び、状態を変えた線は変えた時刻から新しい色を重ねる */
function refLines(layout: StockLayout, ctx: Ctx, s: number, window: Shown): string {
  return layout.refs
    .filter((ref) => ref.step === s && ref.points.length >= 2)
    .map((ref) => {
      const at = ref.at === undefined ? undefined : eventAt(ctx, s, ref.at);
      const change = ref.change === undefined ? undefined : eventAt(ctx, s, ref.change);
      const d = pathOf(ref.points, ctx.corner);
      const head = arrowHead(ref.points);
      const draw = (
        color: ColorKey,
        start: number | undefined,
        show: number | undefined,
      ): string => {
        const line =
          start !== undefined && start > window[0]
            ? `<path class="dg-sk-rl dg-sk-draw dg-a" pathLength="1" style="${drawIn(ctx, start)}" d="${d}"/>`
            : `<path class="dg-sk-rl" d="${d}"/>`;
        const tip =
          start !== undefined && start > window[0]
            ? `<path class="dg-sk-rh dg-a" style="${ctx.m.vis(start + MOTION.draw)}" d="${head}"/>`
            : `<path class="dg-sk-rh" d="${head}"/>`;
        const wrap =
          show !== undefined && show > window[0]
            ? ` class="dg-a" style="${cs(color)};${ctx.m.vis(show)}"`
            : ` style="${cs(color)}"`;
        return `<g${wrap}>${line}${tip}</g>`;
      };
      const before = change !== undefined ? draw("amber", at, undefined) : "";
      const now = draw(
        REF_COLOR[ref.state] ?? "amber",
        change === undefined ? at : undefined,
        change,
      );
      return `<g data-stock-ref="${esc(ref.event)}" data-item="${esc(ref.item)}" data-state="${ref.state}" style="${cs(REF_COLOR[ref.state] ?? "amber")}">${before}${now}</g>`;
    })
    .join("");
}

/** 札。合計と差の札は名前の行と値、断りの札は × の印と理由 */
function tagOf(tag: StockTag, ctx: Ctx, s: number, window: Shown): string {
  const at = tag.at === undefined ? undefined : eventAt(ctx, s, tag.at);
  const shown: Shown[] = [[at ?? window[0], window[1]]];
  const motion = at !== undefined && at > window[0] ? ` class="dg-popc dg-a"` : "";
  const style = (color: ColorKey): string =>
    `${cs(color)}${at !== undefined && at > window[0] ? `;${ctx.m.pop(at)}` : ""}`;
  if (tag.kind === "refusal") {
    const cy = tag.y + tag.h / 2;
    const cross = `<path class="dg-sk-x" d="${crossPath(tag.x + L.tag.padX + L.rule.chip / 4, cy, L.rule.chip / 5)}"/>`;
    const reason = text(
      ctx,
      "dg-sk-reft",
      tag.x + L.tag.padX * 2 + L.rule.chip / 2,
      middleOf(tag.y, tag.h, T.refusal),
      tag.value,
      T.refusal,
      shown,
    );
    return `<g data-stock-refusal="${esc(tag.event ?? "")}"${motion} style="${style("rose")}"><rect class="dg-sk-ref" ${box(tag, L.tag.radius, ctx)}/>${cross}${reason}</g>`;
  }
  const names = tag.lines
    .map((line, i) =>
      text(
        ctx,
        "dg-sk-tn",
        tag.x + L.tag.padX,
        tag.y + L.tag.padY + L.tag.lineH / 2 + T.tagName.size * MIDDLE + i * L.tag.lineH,
        line,
        T.tagName,
        shown,
      ),
    )
    .join("");
  const valueY =
    tag.y +
    L.tag.padY +
    tag.lines.length * L.tag.lineH +
    (tag.h - L.tag.padY * 2 - tag.lines.length * L.tag.lineH) / 2 +
    T.tagValue.size * MIDDLE;
  const value = text(ctx, "dg-sk-tv", tag.x + L.tag.padX, valueY, tag.value, T.tagValue, shown);
  const mark =
    tag.kind === "sum" ? ' data-stock-sum=""' : ` data-stock-diff="${esc(tag.event ?? "")}"`;
  return `<g${mark}${motion} style="${style(tag.kind === "sum" ? "blue" : "amber")}"><rect class="dg-sk-tag" ${box(tag, L.tag.radius, ctx)} ${ctx.sh}/>${names}${value}</g>`;
}

/** 規則の印の字と色 */
const MARK = { pass: ["✓", "green"], fail: ["✕", "rose"], skip: ["—", "slate"] } as const;

/** 段 `s` の規則の印。確かめた出来事の時刻から上の規則から順に出し、外れた規則は外れた値を名前の下に書く */
function ruleMarks(layout: StockLayout, ctx: Ctx, s: number, window: Shown): string {
  return layout.marks
    .filter((mark) => mark.step === s)
    .map((mark) => {
      const rule = layout.rules.find((r) => r.id === mark.rule);
      if (!rule) return "";
      const k = layout.rules.indexOf(rule);
      const at = eventAt(ctx, s, mark.at) + k * MOTION.lineup.stagger;
      const [glyph, color] = MARK[mark.mark];
      const shown: Shown[] = [[at, window[1]]];
      const g = text(
        ctx,
        "dg-sk-mk",
        rule.x + rule.w - L.rule.chip / 2,
        middleOf(rule.y, L.rule.h, T.mark),
        glyph,
        T.mark,
        shown,
        "middle",
      );
      const value =
        mark.value === undefined
          ? ""
          : text(
              ctx,
              "dg-sk-fv",
              rule.x + L.rule.chip + L.queue.chipGap,
              rule.y +
                L.rule.h +
                (L.rule.failH - L.rule.h) / 2 +
                T.failed.size * MIDDLE -
                L.rule.gap / 2,
              mark.value,
              T.failed,
              shown,
            );
      return `<g data-stock-mark="" data-rule="${esc(mark.rule)}" data-mark="${mark.mark}" class="dg-a" style="${cs(color)};${ctx.m.vis(at)}">${g}${value}</g>`;
    })
    .join("");
}

/** 段 `s` の順番の帯のチップ。確かめた出来事は結果の印を右に持つ */
function chips(layout: StockLayout, ctx: Ctx, s: number, window: Shown): string {
  return layout.chips
    .filter((c) => c.step === s)
    .map((c) => {
      const color: ColorKey = c.mark === "pass" ? "green" : c.mark === "fail" ? "rose" : "slate";
      const name = text(
        ctx,
        "dg-sk-qct",
        c.x + L.queue.padX,
        middleOf(c.y, c.h, T.chip),
        c.name,
        T.chip,
        [window],
      );
      const mark =
        c.mark === undefined
          ? ""
          : text(
              ctx,
              "dg-sk-mk",
              c.x + c.w - L.queue.padX - L.rule.chip / 4,
              middleOf(c.y, c.h, T.mark),
              MARK[c.mark][0],
              T.mark,
              [window],
              "middle",
            );
      return `<g data-stock-chip="${esc(c.event)}" style="${cs(color)}"><rect class="dg-sk-qc" ${box(c, L.queue.chipH / 2, ctx)}/>${name}${mark}</g>`;
    })
    .join("");
}

/** 順番の帯の地と題 */
function queueFrame(layout: StockLayout, ctx: Ctx): string {
  const q = layout.queue;
  if (!q) return "";
  return `<g data-stock-queue="" style="${cs("slate")}"><rect class="dg-sk-queue" ${box(q, L.tag.radius, ctx)}/>${text(ctx, "dg-sk-qt", q.x + L.queue.padX, middleOf(q.y, L.queue.h, T.queue), q.name, T.queue, ALWAYS)}</g>`;
}

/** 段 `s` の入力の札。名札と指す物と証明を書き、証明が条件を満たした入力は✓を出す */
function inputCards(layout: StockLayout, ctx: Ctx, s: number, window: Shown): string {
  return layout.inputs
    .filter((input) => input.step === s)
    .map((input) => {
      const at = input.at === undefined ? undefined : eventAt(ctx, s, input.at);
      const shown: Shown[] = [[at ?? window[0], window[1]]];
      const pad = L.frame.pad;
      const id = text(
        ctx,
        "dg-sk-int",
        input.x + pad,
        input.y + pad + T.input.size * 0.8,
        input.id,
        T.input,
        shown,
      );
      const target = text(
        ctx,
        "dg-sk-tg",
        input.x + pad + textWidth(input.id, T.input) + L.card.gap,
        input.y + pad + T.input.size * 0.8,
        `→ ${input.itemName}`,
        T.target,
        shown,
      );
      const proof =
        input.proof === undefined
          ? ""
          : text(
              ctx,
              "dg-sk-pf",
              input.x + pad,
              input.y + input.h - pad,
              input.proof,
              T.proof,
              shown,
            );
      const unlockAt = input.unlockAt === undefined ? window[0] : eventAt(ctx, s, input.unlockAt);
      const ok = input.unlocked
        ? `<g class="${unlockAt > window[0] ? "dg-a" : ""}" style="${cs("green")}${unlockAt > window[0] ? `;${ctx.m.vis(unlockAt)}` : ""}">${text(ctx, "dg-sk-ok", input.x + input.w - pad, input.y + input.h - pad, "✓", T.mark, [[unlockAt, window[1]]], "end")}</g>`
        : "";
      const motion =
        at !== undefined && at > window[0]
          ? ` class="dg-a" style="${cs("amber")};${ctx.m.rise(at)}"`
          : ` style="${cs("amber")}"`;
      return `<g data-stock-input="${esc(input.id)}"${motion}><rect class="dg-sk-in" ${box(input, L.card.radius, ctx)}/>${id}${target}${proof}${ok}</g>`;
    })
    .join("");
}

/** 段 `s` の `by` の線。出来事から行へ細い点線を引く */
function byLines(layout: StockLayout, ctx: Ctx, s: number, window: Shown): string {
  return layout.bys
    .filter((by) => by.step === s)
    .map((by) => {
      const at = eventAt(ctx, s, by.at);
      return `<path data-stock-by="${esc(by.event)}" data-row="${esc(by.row)}" class="dg-sk-by${at > window[0] ? " dg-a" : ""}" style="${cs("amber")}${at > window[0] ? `;${ctx.m.vis(at)}` : ""}" d="${pathOf(by.points, ctx.corner)}"/>`;
    })
    .join("");
}

/** 段 `s` の入れ物か表の説明 */
function notes(layout: StockLayout, ctx: Ctx, s: number, window: Shown): string {
  return layout.notes
    .filter((n) => n.step === s)
    .map((n) => {
      const at = n.at === undefined ? undefined : eventAt(ctx, s, n.at);
      const shown: Shown[] = [[at ?? window[0], window[1]]];
      const wrap = (body: string, color: ColorKey): string =>
        `<g class="dg-a" style="${cs(color)};${from(ctx, at, window)}">${body}</g>`;
      if (n.target === "table") {
        const t = layout.table;
        if (!t) return "";
        return wrap(
          text(
            ctx,
            "dg-sk-note",
            t.x + L.table.padX,
            t.y + t.h - L.table.cols / 2 + T.note.size * MIDDLE - L.rule.gap / 2,
            n.text,
            T.note,
            shown,
          ),
          "blue",
        );
      }
      const head = layout.container ?? layout.zones?.unused;
      if (!head) return "";
      const sw = T.title.size * 0.6 + L.card.gap / 2;
      const nameY = head.y + L.pool.nameY - (layout.zones ? L.card.gap / 2 : 0);
      return wrap(
        text(
          ctx,
          "dg-sk-note",
          head.x + L.pool.pad + sw,
          nameY + (L.pool.noteY - L.pool.nameY),
          n.text,
          T.note,
          shown,
        ),
        "green",
      );
    })
    .join("");
}

/** 段 `s` に関わる出来事の縁。断られた出来事は断った時刻から赤い縁にする */
function litFrames(layout: StockLayout, ctx: Ctx, s: number, window: Shown): string {
  return layout.lit
    .filter((lit) => lit.step === s)
    .map((lit) => {
      const e = layout.events.find((event) => event.id === lit.event);
      if (!e) return "";
      const radius = e.form === "dot" ? e.h / 2 : L.gate.radius;
      const outline = (color: ColorKey, at: number | undefined): string =>
        `<rect class="dg-sk-lit${at !== undefined && at > window[0] ? " dg-a" : ""}" ${box(e, radius, ctx)} style="${cs(color)}${at !== undefined && at > window[0] ? `;${ctx.m.vis(at)}` : ""}"/>`;
      const at = lit.at === undefined ? undefined : eventAt(ctx, s, lit.at);
      if (!lit.refused) return outline("amber", at);
      const refusal = layout.tags.find(
        (t) => t.kind === "refusal" && t.step === s && t.event === lit.event,
      );
      const refusedAt = refusal?.at === undefined ? undefined : eventAt(ctx, s, refusal.at);
      return `${refusedAt !== undefined && at !== undefined ? outline("amber", at) : ""}${outline("rose", refusedAt)}`;
    })
    .join("");
}

/** 連なりの形の段 `s` の物の線。使われていない線は太い実線で開いた端まで伸び、使われた線は点線にする */
function chainLine(
  line: StockLineSeat,
  ctx: Ctx,
  s: number,
  window: Shown,
  thinChain: boolean,
): string {
  const { m } = ctx;
  const used = line.to !== undefined;
  const at = line.event === undefined ? undefined : eventAt(ctx, s, line.event);
  const madeNow = at !== undefined && !used && line.event !== undefined;
  const usedNow = used && at !== undefined;
  const d = pathOf(line.points, ctx.corner);
  const shown: Shown[] = [[madeNow ? (at ?? window[0]) : window[0], window[1]]];
  const path = used
    ? `${usedNow ? `<path class="dg-sk-track dg-a" style="${fadeTo(ctx, at ?? window[0], 0)}" d="${d}"/>` : ""}<path class="dg-sk-spent${usedNow ? " dg-a" : ""}" ${usedNow ? `style="${m.vis(at ?? window[0])}" ` : ""}d="${d}"/>`
    : `<path class="dg-sk-track" d="${d}"/>`;
  const [lx, ly] = line.label;
  const label = [line.name, ...(line.amount === undefined ? [] : [line.amount])]
    .map((value, i) => text(ctx, "dg-sk-lt", lx, ly + i * L.chain.label, value, T.line, shown))
    .join("");
  const pickAt = line.pickAt === undefined ? window[0] : eventAt(ctx, s, line.pickAt);
  const styles: string[] = [cs(used ? "slate" : "green")];
  if (madeNow) styles.push(m.vis(at ?? window[0]));
  else if (line.pick === "off") styles.push(fadeTo(ctx, pickAt, L.card.faint));
  const animated = styles.length > 1 ? ' class="dg-a"' : "";
  const glow =
    line.pick === "on" && !thinChain
      ? `<path class="dg-sk-track dg-a" style="${cs("blue")};${m.vis(pickAt)}" d="${d}"/>`
      : "";
  return `<g data-stock-line="${esc(line.item)}" data-state="${used ? "used" : "open"}"${line.pick ? ` data-pick="${line.pick}"` : ""}${animated} style="${styles.join(";")}">${path}${glow}${label}</g>`;
}

/** 連なりの形の段 `s` の、開いた端の線と入れ物の中の同じ物を結ぶ点線 */
function chainLinks(layout: StockLayout, ctx: Ctx, s: number, window: Shown): string {
  return layout.links
    .filter((link) => link.step === s && link.points.length >= 2)
    .map((link) => {
      const at = link.at === undefined ? window[0] : eventAt(ctx, s, link.at);
      return `<path data-stock-link="${esc(link.item)}" class="dg-sk-link${at > window[0] ? " dg-a" : ""}" style="${cs("blue")}${at > window[0] ? `;${ctx.m.vis(at)}` : ""}" d="${pathOf(link.points, ctx.corner)}"/>`;
    })
    .join("");
}

/** 物の集まりの図 */
export function drawStock(
  layout: StockLayout,
  ctx: Ctx,
): { base: string; css: string; attrs: string } {
  const rowsByStep: string[] = [];
  const thinChain = ctx.paper === true && layout.lines.length > 0;
  const steps: string[] = [];
  for (let s = 0; s < ctx.t.steps.length; s++) {
    const window = windowOf(ctx, s);
    rowsByStep.push(stepGroup(ctx, s, tableRows(layout, ctx, s, window)));
    const items = layout.items
      .filter((seat) => seat.step === s)
      .map((seat) => itemCard(seat, ctx, s, window, thinChain))
      .join("");
    const lines = layout.lines
      .filter((line) => line.step === s)
      .map((line) => chainLine(line, ctx, s, window, thinChain))
      .join("");
    const tags = layout.tags
      .filter((tag) => tag.step === s)
      .map((tag) => tagOf(tag, ctx, s, window))
      .join("");
    steps.push(
      stepGroup(
        ctx,
        s,
        [
          litFrames(layout, ctx, s, window),
          notes(layout, ctx, s, window),
          chips(layout, ctx, s, window),
          lines,
          chainLinks(layout, ctx, s, window),
          inputCards(layout, ctx, s, window),
          items,
          refLines(layout, ctx, s, window),
          byLines(layout, ctx, s, window),
          ruleMarks(layout, ctx, s, window),
          tags,
        ].join(""),
      ),
    );
  }
  const base = [
    partReveal(ctx, "queue", queueFrame(layout, ctx), ctx.t.steps[0]?.start ?? 0),
    tableFrame(layout, ctx, rowsByStep.join("")),
    zoneFrames(layout, ctx),
    partReveal(ctx, "tray", trayFrame(layout, ctx), ctx.t.steps[0]?.start ?? 0),
    partReveal(ctx, "container", containerFrame(layout, ctx), ctx.t.steps[0]?.start ?? 0),
    partReveal(ctx, "rules", ruleRows(layout, ctx), ctx.t.steps[0]?.start ?? 0),
    ...layout.events.map((e) =>
      partReveal(
        ctx,
        "event",
        eventFrame(e, ctx, e.form === "dot" ? firstStep(layout, e.id) : 0),
        ctx.t.steps[0]?.start ?? 0,
      ),
    ),
    ...steps,
  ].join("");
  const chainCss = thinChain
    ? [
        `.dg-${ctx.id} :is(.dg-sk-track,.dg-sk-spent,.dg-sk-link){stroke:var(--ink);stroke-width:${S.edge}}`,
        `.dg-${ctx.id} [data-stock-item] .dg-sk-card{stroke:var(--ink);stroke-width:${S.edge}}`,
        `.dg-${ctx.id} [data-stock-item]:not([data-state="used"]) .dg-sk-card{fill:${L.unusedFace}}`,
        `.dg-${ctx.id} :is(.dg-sk-lt,.dg-sk-cn){fill:var(--ink)}`,
      ].join("")
    : "";
  return {
    base: `<g class="dg-sk">${base}</g>`,
    css: STOCK_CSS + chainCss,
    attrs: ' data-diagram="stock"',
  };
}
