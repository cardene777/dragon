/**
 * 試す図の舞台 (#3593) を描く部品。
 *
 * 帯と札の枠と、名前の上の字と一言と、台帳の行の升と受け皿と答えの欄の枠は、初めから最後まで出す。
 * 名前と状態の字と台帳の行と畳んだ行の数と答えは、様子を替える出来事ごとに字を決め、替わる時刻で入れ替える。
 * 札が走る出来事 (`pass`) は、送る箱の真ん中から着く箱の受け皿へ札を運び、段の終わりまで受け皿に置く。札の道の線も段の終わりまで出す。
 * 答えの欄は `[data-answer]` に答えの調子 (`data-tone` の `ok`、`warn`、`wait`) を持ち、`warn` を黄、`ok` を緑で書く。
 * 止まって見えている字は全て字の重なりを数える記録 (`ctx.ink`) に足す。走っている間の札の字は記録しない。
 */
import { hasWide, textBox } from "../layout/measure";
import type { Point } from "../layout/scene";
import { type StageCard, type StageLayout, STAGE_TYPE, clip, wrapText } from "../stage-layout";
import { TRY_LOOK } from "../look/try";
import { paintColorOf } from "../look/color-role";
import { EASE, LOOK, MOTION, type TextStyle } from "../look/values";
import type { Board, StageColor } from "../stage";
import type { Span, Timeline } from "../timeline";
import type { Shown } from "./ink";
import type { Frame } from "./motion";
import { type Ctx, cssFont as font, esc, r1, sansOf } from "./parts";

const S = LOOK.stroke;
const G = TRY_LOOK.stage;
const T = STAGE_TYPE;

/** 字の class と、和文を含む字の class */
const textCss = (name: string, style: TextStyle, fill: string): string => `.${name}{${font(style)};fill:${fill}}.${name}j{${font(sansOf(style))}}`;

/** 舞台の見た目。舞台を持つ試す図の SVG にだけ書く */
export const STAGE_CSS = [
  `.dg-st-band{fill:var(--sunk);stroke:var(--hair);stroke-width:${S.hair}}`,
  textCss("dg-st-bl", T.band, "var(--mute)"),
  `.dg-st-card{fill:var(--surf);stroke:var(--line);stroke-width:${S.slot}}`,
  textCss("dg-st-ov", T.over, "var(--mute)"),
  textCss("dg-st-nm", T.name, "var(--ink)"),
  textCss("dg-st-nt", T.note, "var(--mute)"),
  `.dg-st-pill{stroke-width:${S.on}}`,
  textCss("dg-st-stt", T.status, "var(--ink)"),
  `.dg-st-row{fill:var(--sunk);stroke:var(--hair);stroke-width:${S.hair}}`,
  textCss("dg-st-rt", T.row, "var(--ink)"),
  textCss("dg-st-more", T.more, "var(--mute)"),
  `.dg-st-tray{fill:none;stroke:var(--hair);stroke-width:${S.hair};stroke-dasharray:3 3}`,
  `.dg-st-chip{fill:var(--surf);stroke:var(--c-blue);stroke-width:${S.on}}`,
  textCss("dg-st-ct", T.chip, "var(--t-blue)"),
  `.dg-st-line{fill:none;stroke:var(--c-blue);stroke-width:${S.edge};stroke-dasharray:4 4;stroke-linecap:round}`,
  `.dg-st-ans{fill:var(--surf);stroke:var(--line);stroke-width:${S.slot}}`,
  textCss("dg-st-at", T.answer, "currentColor"),
  textCss("dg-st-say", T.say, "var(--mute)"),
].join("");

/** 答えの調子の色 */
const TONE: Record<"ok" | "warn" | "wait", string> = { ok: "var(--t-green)", warn: "var(--t-amber)", wait: "var(--mute)" };

const translate = (p: Point): string => `translate(${r1(p[0])}px,${r1(p[1])}px)`;
const cls = (base: string, text: string): string => (hasWide(text) ? `${base} ${base}j` : base);

/** 字が替わる時刻で区切った値の並び。`same` で同じ値と見る */
export function phasesOf<V>(values: V[], times: number[], key: (v: V) => string): { value: V; from: number; to: number }[] {
  const out: { value: V; from: number; to: number }[] = [];
  values.forEach((value, k) => {
    const last = out[out.length - 1];
    if (last && key(last.value) === key(value)) return;
    const from = last ? (times[k] as number) : 0;
    if (last) last.to = from;
    out.push({ value, from, to: Number.POSITIVE_INFINITY });
  });
  return out;
}

/** `ranges` の間だけ見える動き */
export function shownKfOf(m: Ctx["m"], ranges: Shown[], prop = "opacity"): string {
  const frames: Frame[] = [[0, { [prop]: 0 }]];
  for (const [a, b] of ranges) {
    if (a <= 0) frames.push([0, { [prop]: 1 }]);
    else frames.push([a, { [prop]: 0 }, EASE.out], [a + MOTION.fade, { [prop]: 1 }]);
    if (Number.isFinite(b)) frames.push([b, { [prop]: 1 }, EASE.inOut], [Math.min(b + MOTION.fade, m.total), { [prop]: 0 }]);
    else frames.push([m.last, { [prop]: 1 }, EASE.inOut]);
  }
  frames.push([m.total, { [prop]: 0 }]);
  return m.kf(frames);
}

/** 様子を替えた出来事ごとの時刻。最初の 1 つ (段の前) は 0 */
export function momentTimes(stage: StageLayout, timeline: Timeline): number[] {
  const spanOf = (s: number): Span => timeline.steps[s] as Span;
  const eventAt = (step: number, event: number): number =>
    timeline.events.find((t) => t.step === step && t.event === event)?.at ?? spanOf(step).start;
  return stage.moments.map((mo) => (mo.step < 0 ? 0 : eventAt(mo.step, mo.event)));
}

/** 答えの欄。押す前は案内を、押した回の最後の段からは答えと理由を出す。枠は `base` に、字は `top` に書く */
export function drawStageAnswer(stage: StageLayout, times: number[], ctx: Ctx): { base: string; top: string } {
  const ans = stage.answer;
  const base = `<rect class="dg-st-ans" x="${r1(ans.rect.x)}" y="${r1(ans.rect.y)}" width="${r1(ans.rect.w)}" height="${r1(ans.rect.h)}" rx="${G.radius}"/>`;
  const top: string[] = [];
  const plain = (cls0: string, x: number, y: number, said: string, style: TextStyle, shown: Shown): string => {
    ctx.ink.push({ text: said, rect: textBox(said, x, y, style), shown: [shown] });
    return `<text class="${cls(cls0, said)}" x="${r1(x)}" y="${r1(y)}">${esc(said)}</text>`;
  };
  type Said = { text: string; say?: string; tone: "ok" | "warn" | "wait" } | undefined;
  const said: Said[] = stage.moments.map(({ board: b }) =>
    b.waiting ? { text: stage.wait, tone: "wait" } : b.answer ? { text: b.answer.text, ...(b.answer.say !== undefined ? { say: b.answer.say } : {}), tone: b.answer.tone ?? "ok" } : undefined,
  );
  for (const p of phasesOf(said, times, (v) => JSON.stringify(v ?? null))) {
    if (!p.value) continue;
    const v = p.value;
    const range: Shown = [p.from, p.to];
    const pieces: string[] = [];
    let y = ans.rect.y + G.answerPad;
    for (const line of wrapText(v.text, T.answer, ans.w)) {
      y += G.line.answer;
      pieces.push(plain("dg-st-at", ans.x, y - G.base.answer, line, T.answer, range));
    }
    if (v.say !== undefined) {
      y += G.sayGap;
      for (const line of wrapText(v.say, T.say, ans.w)) {
        y += G.line.say;
        pieces.push(plain("dg-st-say", ans.x, y - G.base.say, line, T.say, range));
      }
    }
    const still = p.from <= 0 && !Number.isFinite(p.to);
    top.push(
      `<g${still ? "" : ` class="dg-a"`} data-answer="" data-tone="${v.tone}" style="color:${TONE[v.tone]}${still ? "" : `;${shownKfOf(ctx.m, [range])}`}">${pieces.join("")}</g>`,
    );
  }
  return { base, top: top.join("") };
}

export function drawStage(stage: StageLayout, timeline: Timeline, ctx: Ctx): { base: string; lit: string; node: string; top: string; css: string } {
  const { m } = ctx;
  const spanOf = (s: number): Span => timeline.steps[s] as Span;
  const times = momentTimes(stage, timeline);
  const shownKf = (ranges: Shown[], prop = "opacity"): string => shownKfOf(m, ranges, prop);
  /** 字を 1 つ書き、見えている間を字の重なりの記録に足す。`shown` を渡した字は、その間だけ出す */
  const text = (base: string, x: number, y: number, said: string, style: TextStyle, shown?: Shown, anchor?: "middle"): string => {
    if (said === "") return "";
    ctx.ink.push({ text: said, rect: textBox(said, x, y, style, anchor), shown: shown ? [shown] : [[0, Number.POSITIVE_INFINITY]] });
    const still = !shown || (shown[0] <= 0 && !Number.isFinite(shown[1]));
    const motion = still ? "" : ` style="${shownKf([shown])}"`;
    return `<text class="${cls(base, said)}${still ? "" : " dg-a"}" x="${r1(x)}" y="${r1(y)}"${anchor ? ` text-anchor="${anchor}"` : ""}${motion}>${esc(said)}</text>`;
  };
  /** 出来事ごとに替わる字。替わる時刻ごとに入れ替える */
  const phased = (base: string, x: number, y: number, values: string[], style: TextStyle, w: number): string =>
    phasesOf(values, times, (v) => v)
      .map((p) => text(base, x, y, clip(p.value, style, w), style, [p.from, p.to]))
      .join("");

  const base: string[] = [];
  const lit: string[] = [];
  const node: string[] = [];
  const top: string[] = [];

  for (const band of stage.bands) {
    base.push(`<rect class="dg-st-band" x="${r1(band.rect.x)}" y="${r1(band.rect.y)}" width="${r1(band.rect.w)}" height="${r1(band.rect.h)}" rx="${G.radius}"/>`);
    base.push(text("dg-st-bl", band.label.x, band.label.y, band.label.text, T.band));
  }

  // 札の道の線。札の枠の下に引き、札と札の間にだけ見せる
  const center = (c: StageCard): Point => [c.rect.x + c.rect.w / 2, c.rect.y + c.rect.h / 2];
  const trayUse = new Map<string, number>();
  for (const pass of stage.passes) {
    const time = timeline.edges.find((t) => t.step === pass.step && t.event === pass.event);
    const a = time?.start ?? spanOf(pass.step).start;
    const b = time?.drawn ?? a;
    const until = spanOf(pass.step).end;
    const from = stage.cards[pass.from];
    if (!from) continue;
    for (const id of pass.to) {
      const to = stage.cards[id];
      if (!to?.tray) continue;
      const slotKey = `${pass.step}/${id}`;
      const used = trayUse.get(slotKey) ?? 0;
      const label = clip(pass.label, T.chip, to.tray.w - G.chip.padX * 2);
      const w = Math.min(to.tray.w, textBox(label, 0, 0, T.chip).w + G.chip.padX * 2);
      trayUse.set(slotKey, used + w + G.chip.gap);
      const rest: Point = [to.tray.x + used + w / 2, to.tray.y + to.tray.h / 2];
      const start = center(from);
      base.push(
        `<path class="dg-st-line dg-a" d="M ${r1(start[0])} ${r1(start[1])} L ${r1(rest[0])} ${r1(rest[1])}" style="${shownKf([[a, until]])}"/>`,
      );
      // 札は送る箱の真ん中で現れ、着く箱の受け皿まで走り、段の終わりまで置く
      const frames: Frame[] = [
        [0, { opacity: 0, transform: translate(start) }],
        [a, { opacity: 0, transform: translate(start) }, EASE.inOut],
        [Math.min(b, a + MOTION.fade), { opacity: 1 }],
        [b, { transform: translate(rest) }],
        [until, { opacity: 1, transform: translate(rest) }, EASE.inOut],
        [Math.min(until + MOTION.fade, m.total), { opacity: 0, transform: translate(rest) }],
        [m.total, { opacity: 0, transform: translate(rest) }],
      ];
      ctx.ink.push({ text: label, rect: textBox(label, rest[0], rest[1] + T.chip.size * 0.35, T.chip, "middle"), shown: [[b, until]] });
      top.push(
        `<g class="dg-a" data-pass="${esc(pass.from)}" data-to="${esc(id)}" style="${m.kf(frames)}"><rect class="dg-st-chip" x="${r1(-w / 2)}" y="${r1(-G.chip.h / 2)}" width="${r1(w)}" height="${G.chip.h}" rx="${r1(G.chip.h / 2)}"/><text class="${cls("dg-st-ct", label)}" x="0" y="${r1(T.chip.size * 0.35)}" text-anchor="middle">${esc(label)}</text></g>`,
      );
    }
  }

  const boards: Board[] = stage.moments.map((mo) => mo.board);
  for (const card of Object.values(stage.cards)) {
    const r = card.rect;
    const parts: string[] = [`<rect class="dg-st-card" x="${r1(r.x)}" y="${r1(r.y)}" width="${r1(r.w)}" height="${r1(r.h)}" rx="${G.radius}"/>`];
    for (const line of card.over) parts.push(text("dg-st-ov", line.x, line.y, line.text, T.over));
    parts.push(phased("dg-st-nm", card.x, card.nameY, boards.map((b) => b.boxes[card.id]?.name ?? card.id), T.name, card.w));
    for (const line of card.note) parts.push(text("dg-st-nt", line.x, line.y, line.text, T.note));
    if (card.statusY !== undefined) {
      const y = card.statusY;
      type Status = { text: string; color?: StageColor };
      const values: Status[] = boards.map((b) => {
        const box = b.boxes[card.id];
        if (box?.status === undefined) return { text: "" };
        const color = box.authoredColor ? paintColorOf(box.color) : box.color;
        return { text: box.status, ...(color === undefined ? {} : { color }) };
      });
      for (const p of phasesOf(values, times, (v) => `${v.text}\u0000${v.color ?? ""}`)) {
        if (p.value.text === "") continue;
        const inside = card.w - G.chip.padX * 2;
        const lines = wrapText(p.value.text, T.status, inside, card.statusLines);
        const w = Math.min(card.w, Math.max(...lines.map((line) => textBox(line, 0, 0, T.status).w)) + G.chip.padX * 2);
        const color = p.value.color;
        const pill = color === undefined ? "fill:var(--sunk);stroke:var(--line)" : `fill:color-mix(in srgb,var(--c-${color}) 16%,var(--surf));stroke:var(--c-${color})`;
        const ink = color === undefined ? "var(--ink)" : `var(--t-${color})`;
        const range: Shown = [p.from, p.to];
        const texts = lines
          .map((line, li) => {
            const ly = y + G.line.status - G.base.status + li * G.wrap.status;
            ctx.ink.push({ text: line, rect: textBox(line, card.x + G.chip.padX, ly, T.status), shown: [range] });
            return `<text class="${cls("dg-st-stt", line)}" x="${r1(card.x + G.chip.padX)}" y="${r1(ly)}" style="fill:${ink}">${esc(line)}</text>`;
          })
          .join("");
        const still = p.from <= 0 && !Number.isFinite(p.to);
        parts.push(
          `<g${still ? "" : ` class="dg-a" style="${shownKf([range])}"`} data-status="${esc(card.id)}"${color === undefined ? "" : ` data-color="${color}"`}><rect class="dg-st-pill" x="${r1(card.x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(card.statusH)}" rx="${r1(Math.min(card.statusH, G.line.status) / 2)}" style="${pill}"/>${texts}</g>`,
        );
      }
    }
    card.rowsY.forEach((y, i) => {
      parts.push(`<rect class="dg-st-row" x="${r1(card.x)}" y="${r1(y)}" width="${r1(card.w)}" height="${r1(card.rowH)}" rx="${TRY_LOOK.block.rowRadius}"/>`);
      const inside = card.w - G.chip.padX * 2;
      const wrapped = boards.map((b) => wrapText(b.boxes[card.id]?.rows[i]?.text ?? "", T.row, inside, card.rowLines));
      for (let li = 0; li < card.rowLines; li++)
        parts.push(phased("dg-st-rt", card.x + G.chip.padX, y + G.line.row - G.base.row + li * G.wrap.row, wrapped.map((lines) => lines[li] ?? ""), T.row, inside));
    });
    if (card.moreY !== undefined) {
      const y = card.moreY;
      parts.push(phased("dg-st-more", card.x, y, boards.map((b) => {
        const more = b.boxes[card.id]?.more ?? 0;
        return more > 0 ? (stage.more[String(more)] ?? "") : "";
      }), T.more, card.w));
    }
    if (card.tray) parts.push(`<rect class="dg-st-tray" x="${r1(card.tray.x)}" y="${r1(card.tray.y)}" width="${r1(card.tray.w)}" height="${r1(card.tray.h)}" rx="${r1(card.tray.h / 2)}"/>`);
    node.push(`<g data-box="${esc(card.id)}">${parts.join("")}</g>`);
  }

  // 答えの欄
  const answer = drawStageAnswer(stage, times, ctx);
  base.push(answer.base);
  top.push(answer.top);

  return { base: base.join(""), lit: lit.join(""), node: node.join(""), top: top.join(""), css: STAGE_CSS };
}
