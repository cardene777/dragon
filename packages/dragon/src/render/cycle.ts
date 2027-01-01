/**
 * 回り続ける図 (#3623) の輪の真ん中の字と、見た目の規則を描く部品。見た目の元は step 2 で本人が選んだ動く試作の案A。
 *
 * 段の中の線の札は、走り出す前に箱の脇で待たず、線を引き始める時に弧の上に出て、その段の終わりに消える。走った弧は光ったまま残るので、札は残さない。
 * 札の時刻の直しは、表どうしの関係の図と同じ処理 (`blocks/carry/timing.ts` の `stepCarriers`、#3656) を使う。
 * 段ごとに光らせる箱は、その段の手順 (札が着いた手順) の箱だけにする。
 * 輪の真ん中には中身の帯の題を薄い色で書き、その下に最初の欄の値を大きく、2 つ目からの欄の値を小さく書く。欄の名前は書かず、値だけを出す。
 * 値は次の値が来るまで出し、最初に書いた後で変わった値は、変わった段の間だけその段の手順の色で書く。
 * この file は回り続ける図の描く部品 (`kinds/cycle.ts`) が出し、見本帳を開いた時に読む塊に入れない。
 * 見た目の規則は回り続ける図の SVG にだけ書き、回り続ける図だけが使う class に付ける
 */
import { partReveal } from "./reveal";
import { drawArcs } from "../blocks/ring/draw";
import type { FieldChange } from "../blocks/strip/draw";
import { cs } from "../blocks/color/draw";
import { cycleValueStyle, type CycleLayout } from "../kinds/cycle/layout";
import { hasWide, textBox } from "../layout/measure";
import { CYCLE_ELLIPSE_LOOK as E, CYCLE_LOOK, CYCLE_TYPE, cycleText } from "../look/cycle";
import { currentDesign, readerParts } from "../look/design";
import { MOTION, TYPE } from "../look/values";
import type { Frame } from "./motion";
import { type Ctx, cssFont as font, esc, r1, write } from "./parts";

const S = CYCLE_LOOK.stroke;

/** 輪の真ん中の題と値の見た目の規則。時計の文字盤の見た目 (#3638) も同じ規則で文字盤の真ん中に書く */
export const CENTRE_CSS = [
  `.dg-cy-t{${font(CYCLE_TYPE.title)};fill:var(--mute)}`,
  `.dg-cy-v{${font(CYCLE_TYPE.lead)};fill:var(--ink)}`,
  `.dg-cy-vj{${font(CYCLE_TYPE.leadJa)};fill:var(--ink)}`,
  `.dg-cy-r{${font(CYCLE_TYPE.rest)};fill:var(--ink2)}`,
].join("");

/** 回り続ける図の見た目の規則。弧、光った弧、札が走る段の太い弧と、輪の真ん中の題と値 */
export const CYCLE_CSS = [
  `.dg-cy-arc,.dg-cy-head path{fill:none;stroke:var(--line);stroke-width:${S.arc};stroke-linecap:round;stroke-linejoin:round}`,
  `.dg-cy-lit path{fill:none;stroke:var(--c);stroke-width:${S.lit};stroke-linecap:round;stroke-linejoin:round}`,
  `.dg-cy-run path{fill:none;stroke:var(--c);stroke-width:${S.run};stroke-linecap:round}`,
  CENTRE_CSS,
].join("");

/** 段ごとに光らせる箱。その段の手順の箱だけを、その段で光らせる */
function litSteps(layout: CycleLayout): Map<string, number[]> {
  const on = new Map<string, number[]>();
  layout.current.forEach((id, step) => on.set(id, [...(on.get(id) ?? []), step]));
  return on;
}

/**
 * 輪の真ん中の字。帯の題と、欄ごとの値の移り変わり (`changes`)。値は欄ごとに 1 つの部品 (`data-field`) にまとめる。
 * 時計の文字盤の見た目 (#3638) も、輪の真ん中と字の置き場所を渡してこの処理で書く
 */
export function centre(
  layout: Pick<CycleLayout, "ring" | "centre" | "phases">,
  changes: ReadonlyMap<string, FieldChange[]>,
  ctx: Ctx,
): string {
  const { m } = ctx;
  const { cx } = layout.ring;
  const c = layout.centre;
  const parts: string[] = [];
  if (c.title)
    parts.push(
      partReveal(
        ctx,
        "caption",
        write(
          ctx.ink,
          "dg-cy-t",
          cx,
          c.title.y,
          c.title.text,
          CYCLE_TYPE.title,
          undefined,
          "middle",
        ),
        ctx.t.steps[0]?.start ?? 0,
      ),
    );
  for (const row of c.rows) {
    const list = (changes.get(row.field) ?? []).flatMap((change) => {
      const text = change.value ?? change.tag;
      return text === undefined ? [] : [{ ...change, text }];
    });
    list.forEach((change, k) => {
      const next = list[k + 1]?.at;
      const until = next === undefined ? m.last : next - MOTION.untilFade;
      const style = cycleValueStyle(change.text, row.lead);
      const cls = row.lead ? (hasWide(change.text) ? "dg-cy-vj" : "dg-cy-v") : "dg-cy-r";
      ctx.ink.push({ text: change.text, rect: textBox(change.text, cx, row.y, style, "middle"), shown: [[change.at, next === undefined ? Number.POSITIVE_INFINITY : until]] });
      // 最初に書いた後で変わった値は、変わった段の間だけその段の手順の色で書き、段が終わると元の色へ戻す
      const base = row.lead ? "var(--ink)" : "var(--ink2)";
      const attrs =
        k === 0
          ? ` class="${cls}"`
          : ` class="${cls} dg-a" style="${cs(change.color)};${m.kf([
              [0, { fill: "var(--ct)" }],
              [Math.max(change.until - MOTION.untilFade, change.at), { fill: "var(--ct)" }],
              [change.until, { fill: base }],
              [m.total, { fill: base }],
            ])}"`;
      const text = `<text${attrs} x="${r1(cx)}" y="${r1(row.y)}" text-anchor="middle">${esc(change.text)}</text>`;
      const hold = ctx.paper && layout.phases !== undefined;
      // 止めて置く図は始まりの値を出し、押した所の段の値へは押した時の処理が替える
      const visibility = ctx.settled && hold
        ? `opacity:${k === 0 ? 1 : 0}`
        : hold
        ? m.kf([
            [0, { opacity: 0 }],
            [Math.max(0, change.at - 0.002), { opacity: 0 }],
            [change.at, { opacity: 1 }],
            ...(next === undefined
              ? []
              : ([
                  [Math.max(change.at, next - 0.002), { opacity: 1 }],
                  [next, { opacity: 0 }],
                ] satisfies Frame[])),
          ])
        : m.rise(change.at, until);
      parts.push(
        `<g data-field="${esc(row.field)}" data-field-step="${String(change.step)}" class="${ctx.settled && hold ? "" : "dg-a"}" style="${visibility}">${text}</g>`,
      );
    });
  }
  return parts.join("");
}

/**
 * 回り続ける図の弧と輪の真ん中の字と、段ごとに光らせる箱。中身の帯の値の移り変わり (`changes`) は描く所 (`render/draw.ts`) が出して渡す。
 * この部品が中身の帯を描く処理を読むと、1行の入口でその処理が本体から最初に読む別の file に分かれ、最初に読む量が増える (#3657)
 */
export function drawCycle(
  layout: CycleLayout,
  changes: ReadonlyMap<string, FieldChange[]>,
  ctx: Ctx,
  title: string,
): {
  base: string;
  top: string;
  on: Map<string, number[]>;
  css: string;
  stepTitleInside?: boolean;
} {
  const ellipse = ctx.paper && layout.phases !== undefined;
  const unit = currentDesign().type?.unit ?? 1;
  const type = readerParts() ? TYPE.boxName : cycleText(E.card.name, unit);
  if (ellipse) {
    ctx.boxNameSize = type.size;
    if (!readerParts()) ctx.boxNoteSize = cycleText(E.card.note, unit).size;
    ctx.boxName = (box, ink, x, y, centered) =>
      write(
        ink,
        "dg-ellipse-box-name",
        x,
        y + (box.icon && !readerParts() ? E.card.baseline / unit : 0),
        box.name,
        type,
        undefined,
        "middle",
        centered ? "central" : undefined,
      );
  }
  const paper = ellipse && !readerParts() && currentDesign().surface;
  const cell = paper ? paper.grid / unit : 0;
  const pattern = `${ctx.id}-ellipse-paper`;
  const background = paper
    ? `<defs><pattern id="${pattern}" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse"><rect width="${cell}" height="${cell}" fill="var(--bg)"/><path d="M0 ${cell}V0H${cell}" fill="none" stroke="var(--hair)" stroke-opacity="${E.grid.opacity}" stroke-width="${E.grid.stroke / unit}"/></pattern></defs><rect width="${layout.width}" height="${layout.height}" fill="url(#${pattern})"/>`
    : "";
  const heading =
    ellipse && !ctx.titleOutside && !readerParts()
      ? write(
          ctx.ink,
          "dg-ellipse-title",
          E.title.x / unit,
          E.title.y / unit,
          title,
          cycleText(E.title, unit),
        )
      : "";
  const styles = ellipse
    ? `.dg-ellipse-box-name{font-family:var(--sans);font-size:${type.size}px;font-weight:${type.weight};fill:var(--ink)}.dg-ellipse-title{font-family:var(--sans);font-size:${E.title.size / unit}px;font-weight:${E.title.weight};fill:var(--ink)}`
    : "";
  const { base, top } = drawArcs(layout, ctx);
  return {
    base: `${background}${heading}${base}${centre(layout, changes, ctx)}`,
    top,
    on: litSteps(layout),
    css: CYCLE_CSS + styles,
    ...(ellipse ? { stepTitleInside: true } : {}),
  };
}
