import type { Frame } from "../../render/motion";
import type { ChartDotGrid } from "../../kinds/chart/layout";
import { CHART_LOOK, CHART_TYPE } from "../../look/chart";
import { currentDesign, readerParts } from "../../look/design";
import { r1, type Ctx } from "../../render/parts";
import { categoryPigments, orderedRanges, quantityColor } from "../../render/quantity";
import { partReveal } from "../../render/reveal";
import { countTo, numberVisible } from "../chart-set/draw";
import { chartText, itemAttr } from "../chart-item/draw";

export function drawDotGrid(plan: ChartDotGrid, ctx: Ctx, unitLabel = ""): string {
  const { m } = ctx;
  const unit = currentDesign().type?.unit ?? 1;
  const phases = orderedRanges(ctx, plan.legend.length);
  const index = new Map(plan.legend.map(({ item }, i) => [item.id, i]));
  const gap = CHART_LOOK.hand.labelGap / unit;
  const pigments = categoryPigments(
    plan.legend.map(({ item }) => item.color),
    ctx.paints,
  );
  const paint = (item: ChartDotGrid["legend"][number]["item"]) =>
    quantityColor(item.color, ctx, { pigment: pigments[index.get(item.id)!] });
  const totals = new Map<string, number>();
  const reader = readerParts();
  const legendPitch =
    plan.legend[1] && plan.legend[0]
      ? plan.legend[1].y - plan.legend[0].y
      : CHART_LOOK.dotGrid.row / unit;
  for (const dot of plan.dot) totals.set(dot.item.id, (totals.get(dot.item.id) ?? 0) + 1);
  const cell = CHART_LOOK.dotGrid.pitch / unit;
  const dots = plan.dot.map(({ item, x, y, count }, i) => {
    const [start, end] = phases[index.get(item.id)!]!;
    const size = totals.get(item.id) ?? 1;
    const at = start + ((end - start) * count) / Math.max(1, size);
    const settled =
      end + 0.002 < m.restoring
        ? ([
            [end, { opacity: 1 }],
            [end + 0.002, { opacity: currentDesign().reveal!.done }],
            [m.restoring, { opacity: currentDesign().reveal!.done }],
          ] satisfies Frame[])
        : [];
    const ink = m.kf([
      [0, { opacity: currentDesign().reveal!.faint }, "steps(1,end)"],
      [at, { opacity: 1 }],
      ...settled,
      [m.finish, { opacity: 1 }],
    ]);
    const dot = `<circle class="dg-a dg-chart-grid-dot" data-dot-series="${item.id}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(plan.radius)}" fill="var(--pigment)" style="${paint(item)};${ink}"/>`;
    if (!reader) return dot;
    const before = plan.dot[i - 1];
    const after = plan.dot[i + 1];
    const left = before?.y === y ? (before.x + x) / 2 : x - cell / 2;
    const right = after?.y === y ? (x + after.x) / 2 : x + cell / 2;
    return `<g${itemAttr("series", item.id)}><rect data-detail-row-hit="" data-dot-cell="" x="${r1(left)}" y="${r1(y - cell / 2)}" width="${r1(right - left)}" height="${r1(cell)}" fill="transparent" pointer-events="all"/>${dot}</g>`;
  });
  const labels = plan.legend.map(({ item, x, y, right, value }) => {
    const [start, end] = phases[index.get(item.id)!]!;
    const base = y + CHART_TYPE.name.size * 0.3;
    const detail = reader
      ? `<rect data-detail-row-hit="" fill="transparent" pointer-events="all" x="${r1(x - plan.radius)}" y="${r1(y - legendPitch / 2)}" width="${r1(right - x + plan.radius)}" height="${r1(legendPitch)}"/>`
      : "";
    const content =
      partReveal(
        ctx,
        "legend",
        `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(plan.radius)}" fill="var(--pigment)" style="${paint(item)}"/>` +
          chartText(
            ctx,
            "dg-ch-n",
            x + gap,
            base,
            item.name,
            CHART_TYPE.name,
            itemAttr("name", item.id),
          ),
        start,
        end + 0.002,
      ) +
      partReveal(
        ctx,
        "amount",
        countTo(ctx, {
          x: right,
          y: base,
          from: 0,
          to: value,
          start,
          end,
          cls: "dg-ch-v",
          anchor: "end",
          format: (n) => String(n) + unitLabel,
        }) +
          chartText(
            ctx,
            "dg-ch-v",
            right,
            base,
            String(value) + unitLabel,
            CHART_TYPE.value,
            itemAttr("value", item.id),
            { anchor: "end", motion: numberVisible(ctx, end, m.last), shown: [[end, m.last]] },
          ),
        start,
        end + 0.002,
      );
    return reader ? `<g${itemAttr("series", item.id)}>${detail}${content}</g>` : content;
  });
  const one = plan.one;
  const scale = one
    ? chartText(
        ctx,
        "dg-ch-s",
        one.x,
        one.y,
        unitLabel ? `1点は${one.value}${unitLabel}` : `1点 = ${one.value}`,
        CHART_TYPE.share,
        "",
      )
    : "";
  return dots.join("") + labels.join("") + scale;
}
