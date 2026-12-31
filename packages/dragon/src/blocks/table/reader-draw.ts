/**
 * 手書き風の表と結びの線の描き方。
 *
 * 見出しに絵と名前、項目の行に印 (鍵か、ほかの表への結び) と名前と値を置く。番号の値は、鍵を持つ表の色の札に入れ、
 * 同じ番号がどの表とどの表に在るかを色で見せる。線の端には、つながる行の数の印を描く。
 */
import { type ErLayout, type ErLink, type ErTableBox, erTableOf } from "../../kinds/er/layout";
import { textWidth } from "../../layout/measure";
import type { Point } from "../../layout/scene";
import { currentDesign } from "../../look/design";
import { tableType } from "../../layout/er/reader-type";
import { READER_LOOK } from "../../look/typography";
import { ALWAYS } from "../../render/ink";
import { type Ctx, esc, pathOf, r1, svgIdPart } from "../../render/parts";
import { partReveal } from "../../render/reveal";
import type { DiagramModel } from "../../schema";
import { readerUnit as px } from "../box/reader";
import { cs } from "../color/draw";
import { glyph } from "../icon/draw";
import type { ColorKey } from "../../look/values";
import { baseline, outline, text } from "./draw";

const R = READER_LOOK.tables;
const MARKS = { key: "key", ref: "chain" } as const;

/** 絵を `size` の大きさで、真ん中を合わせて置く */
const icon = (name: string, x: number, y: number, size: number): string =>
  glyph(name, x, y, (currentDesign().box.iconScale * size) / READER_LOOK.parts.box.icon);

function drawRow(t: ErTableBox, k: number, value: string, ctx: Ctx): string {
  const row = t.rows[k]!;
  const shown = row.changed ?? value;
  const frame = { name: t.name, rect: t };
  const ref = `${t.id}.${row.field}`;
  const type = tableType();
  const style = type.value;
  const chip = R.chip;
  const w = textWidth(shown, style) + px(chip.pad) * 2;
  const parts = [
    `<rect data-detail-row-hit="" fill="transparent" pointer-events="all" x="${r1(row.x)}" y="${r1(row.y)}" width="${r1(row.w)}" height="${r1(row.h)}"/>`,
    k > 0 ? `<path class="dg-er-sep" d="M${r1(t.x)} ${r1(row.y)}H${r1(t.x + t.w)}"/>` : "",
    row.changed === undefined
      ? ""
      : `<rect class="dg-er-id" data-changed="" style="${cs("amber")}" x="${r1(row.x + px(R.changed))}" y="${r1(row.y + px(R.changed))}" width="${r1(row.w - px(R.changed) * 2)}" height="${r1(row.h - px(R.changed) * 2)}" rx="${r1(px(chip.radius))}"/>`,
    row.mark
      ? `<g data-mark="${row.mark}">${icon(MARKS[row.mark], t.markX, row.cy, R.mark)}</g>`
      : "",
    text(ctx, "dg-er-f", t.nameX, baseline(row.cy, type.field), row.field, type.field, frame),
    `<g data-value="${esc(ref)}"${row.match ? ` style="${cs(row.match)}"` : ""}>`,
    row.match
      ? `<rect class="dg-er-id" x="${r1(t.valueX + px(chip.pad) - w)}" y="${r1(row.cy - px(chip.height) / 2)}" width="${r1(w)}" height="${r1(px(chip.height))}" rx="${r1(px(chip.radius))}"/>`
      : "",
    text(
      ctx,
      "dg-er-v dg-er-vj",
      t.valueX,
      baseline(row.cy, style),
      shown,
      style,
      frame,
      ALWAYS,
      "end",
    ),
    "</g>",
  ];
  return `<g data-row="${esc(ref)}">${parts.join("")}</g>`;
}

function drawTable(t: ErTableBox, diagram: DiagramModel, ctx: Ctx): string {
  const source = diagram.er?.tables.find((one) => one.id === t.id);
  const frame = { name: t.name, rect: t };
  const head = t.rows[0]!.y - t.y;
  const cy = t.y + head / 2;
  const pad = px(R.pad);
  const type = tableType();
  const at = t.icon ? t.x + pad + px(R.headIcon + R.markGap) : t.x + pad;
  const clip = `dg-er-clip-${ctx.id}-${svgIdPart(t.id)}`;
  const parts = [
    `<clipPath id="${clip}">${outline(ctx.corner, t, "", ' data-dg-clip=""')}</clipPath>`,
    outline(ctx.corner, t, "dg-er-body"),
    `<g clip-path="url(#${clip})"><rect class="dg-er-head" data-dg-fixed="" x="${r1(t.x - 1)}" y="${r1(t.y - 1)}" width="${r1(t.w + 2)}" height="${r1(head + 1)}"/></g>`,
    `<path class="dg-er-sep" d="M${r1(t.x)} ${r1(t.y + head)}H${r1(t.x + t.w)}"/>`,
    t.icon ? icon(t.icon, t.x + pad + px(R.headIcon) / 2, cy, R.headIcon) : "",
    text(ctx, "dg-er-t", at, baseline(cy, type.title), t.name, type.title, frame),
    ...t.rows.map((_, k) => drawRow(t, k, source?.fields[k]?.value ?? "", ctx)),
    outline(ctx.corner, t, "dg-er-border"),
  ];
  const use = ctx.t.edges.find((time) => {
    const event = diagram.steps[time.step]?.events[time.event];
    return event?.type === "edge" && [erTableOf(event.from), erTableOf(event.to)].includes(t.id);
  });
  const from = use?.start ?? ctx.t.steps[0]?.start ?? 0;
  return `<g data-table="${esc(t.id)}" data-reader-table="" style="${cs(t.color)}">${partReveal(ctx, "table", parts.join(""), from, use?.end)}</g>`;
}

export const readerTables = (layout: ErLayout, diagram: DiagramModel, ctx: Ctx): string =>
  layout.tables.map((t) => drawTable(t, diagram, ctx)).join("");

/** 線の端の印。1行だけの側は縦の棒、何行もの側は三つ又 */
function endMark(many: boolean, [x, y]: Point, [nextX, nextY]: Point): string {
  const dx = Math.sign(nextX - x);
  const dy = Math.sign(nextY - y);
  const at = (along: number, across: number) =>
    `${r1(x + dx * along + dy * across)} ${r1(y + dy * along + Math.abs(dx) * across)}`;
  if (!many) {
    const inset = px(R.bar);
    const half = px(R.barHalf);
    if (!dy) return `M${r1(x + dx * inset)} ${r1(y - half)}V${r1(y + half)}`;
    return `M${at(inset, -half)}L${at(inset, half)}`;
  }
  return `M${at(0, -px(R.spread))}L${at(px(R.fork), 0)}L${at(0, px(R.spread))}`;
}

const attr = (pairs: readonly string[], color: ColorKey): string =>
  ` data-links="${esc(JSON.stringify(pairs))}" data-link-color="${color}" style="${cs(color)}"`;

/** 切れの間を、上へふくらむ弧でつなぐ */
const hopPath = (parts: readonly Point[][], ctx: Ctx): string =>
  parts
    .map((points, i) => {
      const d = pathOf(points, ctx.corner);
      if (!i) return d;
      const [x0, y] = parts[i - 1]!.at(-1)!;
      const [x1] = points[0]!;
      const top = r1(y - Math.abs(x1 - x0) / 2);
      const middle = r1((x0 + x1) / 2);
      return ` Q ${r1(x0)} ${top} ${middle} ${top} Q ${r1(x1)} ${top} ${r1(x1)} ${r1(y)}${d.replace(/^M \S+ \S+/u, "")}`;
    })
    .join("");

export function readerLinks(layout: ErLayout, ctx: Ctx): string {
  const timeOf = new Map<string, Ctx["t"]["edges"][number]>(
    layout.edges.flatMap((e) => {
      const time = ctx.t.edges.find((x) => x.step === e.step && x.event === e.event);
      return time ? [[`${e.from}>${e.to}`, time] as const] : [];
    }),
  );
  const startOf = (pairs: readonly string[]): number =>
    Math.min(ctx.m.restoring, ...pairs.flatMap((pair) => timeOf.get(pair)?.start ?? []));
  const pairOf = (link: ErLink): string =>
    timeOf.has(`${link.to}>${link.from}`) ? `${link.to}>${link.from}` : `${link.from}>${link.to}`;
  for (const { from, to, points } of layout.links)
    ctx.traces.push({ from, to, points, shown: ALWAYS });
  // 動く図では、段の線を共通の部品が引く
  const pieces = (layout.pieces ?? []).filter(
    ({ pairs }) => ctx.settled || !pairs.every((pair) => timeOf.has(pair)),
  );
  const wires = pieces.map(
    ({ parts, pairs, color }) =>
      `<g${attr(pairs, color)}>${partReveal(ctx, "wire", `<path class="dg-h-wire" d="${hopPath(parts, ctx)}"/>`, startOf(pairs))}</g>`,
  );
  const colorOf = new Map(
    (layout.pieces ?? []).flatMap(({ pairs, color }) =>
      pairs.map((pair) => [pair, color] as const),
    ),
  );
  const forks = (layout.forks ?? []).map(
    ({ at, pairs, color }) =>
      `<g${attr(pairs, color)}>${partReveal(ctx, "fork", `<circle data-fork="" cx="${r1(at[0])}" cy="${r1(at[1])}" r="${r1(px(R.dot))}"/>`, startOf(pairs))}</g>`,
  );
  const marks = new Map<string, string[]>();
  for (const link of layout.links) {
    const pair = pairOf(link);
    for (const d of [
      endMark(!link.single, link.points[0]!, link.points[1]!),
      endMark(false, link.points.at(-1)!, link.points.at(-2)!),
    ])
      marks.set(d, [...(marks.get(d) ?? []), pair]);
  }
  const ends = [...marks].map(
    ([d, pairs]) =>
      `<g${attr(pairs, colorOf.get(pairs[0]!) ?? "slate")}>${partReveal(ctx, "tip", `<path class="dg-h-tip" data-end="" d="${d}"/>`, startOf(pairs))}</g>`,
  );
  return `<g data-wire-layer="">${wires.join("")}${forks.join("")}</g>${ends.join("")}`;
}
