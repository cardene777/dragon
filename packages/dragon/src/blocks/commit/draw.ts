/**
 * commit の描き方 (#3164、#3347)。
 *
 * commit の丸は、親から引く線を引き終えた時に弾んで出て、hash と一言を丸の外に添える。
 * どの札からも辿れなくなった commit は、その時に点線の丸を重ねる。
 * 親から引く線は引いた後も残す。線の並びは並べ方が 1 つの並びに出すので、枝分かれの図を描く部品 (`render/git.ts`) が順に読み、線の種類ごとの描き方を引く。
 * この file は枝分かれの図を描く部品だけが読み、見本帳を開いた時に読む塊に入れない (#3248)。
 */
import { revealStroke } from "../edge/draw";
import { atEvent, revealObject } from "../../render/reveal";
import type { GitLink, GitPill, GitPlaced } from "../../kinds/git/layout";
import { ALWAYS } from "../../render/ink";
import { glyph } from "../icon/draw";
import { EASE, LOOK, TYPE } from "../../look/values";
import { type Ctx, esc, pathOf, r1, write } from "../../render/parts";
import type { EdgeTime } from "../../timeline";
import { cs } from "../color/draw";
import { currentDesign, readerParts } from "../../look/design";
import { READER_LOOK } from "../../look/typography";
import { readerUnit } from "../box/reader";
import { gitType } from "../../layout/git/reader-texts";

/** 線を引く時刻を引く処理。段と段の中の出来事の番号で引き、描かない線は `undefined` */
export type TimeOf = (step: number, event: number) => EdgeTime | undefined;

/** 線の種類ごとの描き方。線の時刻 `time` に引き始め、描いた線を返す */
export type LinkLine = (link: GitLink, time: EdgeTime, ctx: Ctx) => string;

/** 親から子へ引く線。引き始めてから引き終えるまでに伸ばし、繰り返す前まで残す */
export const parentLine: LinkLine = (l, time, ctx) => {
  const { m } = ctx;
  const wave = atEvent(ctx.t.reveal, l.step, l.event);
  if (wave) {
    const cut = wave.events.find((event) => event.opens);
    const joint = wave.start + (wave.end - wave.start) * 0.58;
    const start = cut && l.kind !== "branch" ? joint : wave.start;
    const end = cut && wave.events.length > 1 && l.kind === "branch" ? joint : wave.end;
    return revealStroke(l.points, wave, ctx, start, end, l.tip);
  }
  const d = pathOf(l.points, ctx.corner);
  const kf = m.kf([
    [0, { opacity: 0, "stroke-dashoffset": 1 }],
    [time.start, { opacity: 0, "stroke-dashoffset": 1 }, EASE.inOut],
    [time.start + 0.05, { opacity: 1 }],
    [time.drawn, { "stroke-dashoffset": 0 }],
    [m.last, { opacity: 1, "stroke-dashoffset": 0 }, EASE.inOut],
    [m.total, { opacity: 0, "stroke-dashoffset": 0 }],
  ]);
  return `<g style="${cs(l.color)}"><path class="dg-git-l dg-a" pathLength="1" d="${d}" style="${kf}"/></g>`;
};

/** 丸の外の札。枝の先は枝の色で塗り、版の名前は印の絵を添えて縁だけで描く */
function pillShape(pill: GitPill, ctx: Ctx): string {
  const stamp = READER_LOOK.parts.stamp;
  const size = readerUnit(READER_LOOK.git.type.pill);
  const ref = pill.kind === "ref";
  const y = pill.y + pill.h / 2;
  const icon = ref ? 0 : pill.h * 0.7;
  ctx.ink.push({ text: pill.text, rect: pill, shown: ALWAYS, boxed: true });
  return (
    `<g data-history-${pill.kind}="${esc(pill.text)}" style="${cs(pill.color)}"><rect x="${r1(pill.x)}" y="${r1(pill.y)}" width="${r1(pill.w)}" height="${r1(pill.h)}" rx="${readerUnit(stamp.radius)}" style="fill:${ref ? "var(--ct,var(--ink))" : "var(--surf)"};stroke:${ref ? "none" : "var(--ink)"};stroke-width:${readerUnit(READER_LOOK.parts.number.stroke)}"/>` +
    (ref ? "" : glyph("tag", pill.x + pill.h * 0.65, y, (currentDesign().box.iconScale * pill.h * 0.62) / currentDesign().box.icon)) +
    `<text x="${r1(pill.x + icon / 2 + pill.w / 2)}" y="${r1(y)}" dominant-baseline="central" text-anchor="middle" font-family="var(--sans)" font-size="${size}" style="fill:${ref ? "var(--surf)" : "var(--ink)"}">${esc(pill.text)}</text></g>`
  );
}

/** 丸に付く札の地。どの枝からも外れた commit の札は、丸と同じ点線で囲む */
function cardShape(c: GitPlaced): string {
  if (!c.card) return "";
  const { radius, stroke } = READER_LOOK.git.card;
  const { x, y, w, h } = c.card;
  const old = c.orphan !== undefined;
  return `<rect data-commit-card="" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${r1(readerUnit(radius))}" style="fill:${old ? "var(--surf)" : "var(--face,var(--surf))"};stroke:var(--ct,var(--ink));stroke-width:${r1(readerUnit(stroke))}${old ? `;stroke-dasharray:${LOOK.flow.dash}` : ""}"/>`;
}

/** commit の丸と名札と、丸の外の hash と一言と、辿れなくなった時に重ねる点線の丸 */
export function commitDot(c: GitPlaced, timeOf: TimeOf, ctx: Ctx): string {
  const { m } = ctx;
  const at = timeOf(c.step, c.event)?.drawn ?? 0;
  const ring = { x: c.cx - c.r, y: c.cy - c.r, w: c.r * 2, h: c.r * 2 };
  ctx.ink.push({ text: c.id, rect: ring, shown: [[at, Number.POSITIVE_INFINITY]], boxed: true });
  const lines = (c.text?.lines ?? [])
    .map((line, k) => {
      const hash = k === 0 && c.hash !== undefined && line === c.hash;
      const baseline = c.text?.baselines[k] ?? c.cy;
      return write(
        ctx.ink,
        hash ? "dg-git-h" : "dg-git-n",
        c.text?.at ?? c.cx,
        baseline,
        line,
        readerParts() ? gitType()[hash ? "hash" : "note"] : hash ? TYPE.gitHash : TYPE.gitNote,
        [[at, Number.POSITIVE_INFINITY]],
        "middle",
      );
    })
    .join("");
  const id = readerParts()
    ? `<text x="${r1(c.cx)}" y="${r1(c.cy)}" text-anchor="middle" dominant-baseline="central" font-family="var(--sans)" font-size="${readerUnit(READER_LOOK.git.type.id)}" fill="var(--ink)">${esc(c.id)}</text>`
    : `<text class="dg-git-id" x="${r1(c.cx)}" y="${r1(c.cy + LOOK.baseline.badge)}" text-anchor="middle">${esc(c.id)}</text>`;
  if (ctx.t.reveal) {
    const old = c.orphan !== undefined;
    const face = old || c.color === "slate" ? "var(--surf)" : `var(--face-${c.color},var(--surf))`;
    const paint = readerParts()
      ? ` style="fill:${face};stroke:var(--ct,var(--ink))${old ? `;stroke-dasharray:${LOOK.flow.dash}` : ""}"`
      : "";
    const pills = (c.pills ?? []).map((pill) => pillShape(pill, ctx)).join("");
    const content = `<g data-commit="${esc(c.id)}"${c.last && !ctx.pagePlayback ? ' data-final-commit=""' : ""} style="${cs(c.color)}">${cardShape(c)}<circle class="dg-git-c" cx="${r1(c.cx)}" cy="${r1(c.cy)}" r="${c.r}"${paint}/>${ctx.settled || ctx.pagePlayback ? id : ""}${lines}${pills}</g>`;
    return revealObject(ctx, content, [c.id], [c.cx, c.cy]);
  }
  const node = `<g class="dg-popc dg-a" style="${m.pop(at)}"><circle class="dg-git-c" cx="${r1(c.cx)}" cy="${r1(c.cy)}" r="${c.r}" ${ctx.sh}/>${id}</g>`;
  const text = lines === "" ? "" : `<g class="dg-a" style="${m.vis(at)}">${lines}</g>`;
  const orphanAt = c.orphan === undefined ? undefined : timeOf(c.orphan, c.orphanEvent ?? 0)?.drawn;
  const orphan =
    orphanAt === undefined
      ? ""
      : `<g class="dg-a" data-orphan="${esc(c.id)}" style="${m.vis(orphanAt, m.last, { f: 0.5 })}"><circle class="dg-git-old" cx="${r1(c.cx)}" cy="${r1(c.cy)}" r="${LOOK.git.orphan}"/><text class="dg-git-oldl" x="${r1(c.cx)}" y="${r1(c.cy + LOOK.baseline.badge)}" text-anchor="middle">${esc(c.id)}</text></g>`;
  return `<g data-commit="${esc(c.id)}" style="${cs(c.color)}">${node}${text}${orphan}</g>`;
}
