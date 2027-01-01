import type { WaterfallPlan } from "../../kinds/chart/layout";
import { CHART_LOOK, CHART_TYPE } from "../../look/chart";
import { currentDesign, readerParts } from "../../look/design";
import { quantityValueInk } from "../../look/hand-drawing";
import { EASE, MOTION } from "../../look/values";
import { esc, quantitySurface, r1, type Ctx } from "../../render/parts";
import { orderedRanges, paintAcross, quantityColor } from "../../render/quantity";
import { partReveal } from "../../render/reveal";
import { countTo, movesAt, numberVisible } from "../chart-set/draw";
import { chartText, itemAttr } from "../chart-item/draw";

export function drawWaterfall(plan: WaterfallPlan, ctx: Ctx, unitLabel = ""): string {
  const { m } = ctx;
  const { numberGap } = CHART_LOOK.waterfall;
  const unit = currentDesign().type?.unit ?? 1;
  const gap = numberGap / unit;
  const reader = readerParts();
  if (ctx.paper && plan.stages.length === 1) {
    const q = currentDesign().composition!.quantity;
    const style = { ...CHART_TYPE.value, size: q.number / unit };
    const ranges = orderedRanges(ctx, plan.rows.length);
    const baseline = partReveal(
      ctx,
      "axis",
      `<path class="dg-ch-water-floor" d="M${r1(plan.left)} ${r1(plan.baseline)}H${r1(plan.right)}"/>`,
      ranges[0]?.[0] ?? 0,
    );
    return (
      baseline +
      plan.rows
        .map((row, i) => {
          const bar = plan.stages[0]![i]!;
          const [start, end] = ranges[i]!;
          const { x, w } = row;
          const y = Math.min(bar.from, bar.to);
          const h = Math.abs(bar.from - bar.to);
          const radius = Math.min(q.smallRadius / unit, h / 2, w / 2);
          const floor = bar.from === plan.baseline;
          const bottomRadius = floor ? 0 : radius;
          const d = `M${r1(x + radius)} ${r1(y)}H${r1(x + w - radius)}Q${r1(x + w)} ${r1(y)} ${r1(x + w)} ${r1(y + radius)}V${r1(y + h - bottomRadius)}Q${r1(x + w)} ${r1(y + h)} ${r1(x + w - bottomRadius)} ${r1(y + h)}H${r1(x + bottomRadius)}Q${r1(x)} ${r1(y + h)} ${r1(x)} ${r1(y + h - bottomRadius)}V${r1(y + radius)}Q${r1(x)} ${r1(y)} ${r1(x + radius)} ${r1(y)}Z`;
          const color =
            bar.value < 0
              ? "rose"
              : i === plan.rows.length - 1
                ? (row.item.declaredColor ?? "slate")
                : row.item.color;
          const centered = x + w / 2;
          const format = (value: number) =>
            new Intl.NumberFormat("en-US").format(value).replace("-", "−") + unitLabel;
          const path = quantitySurface(
            `<path class="dg-ch-water" ${itemAttr("bar", row.item.id)} d="${d}"/>`,
            ctx,
          );
          const pad = q.outline / unit;
          const paint = h
            ? paintAcross(
                ctx,
                `dg-wf-${ctx.id}-${i}`,
                { x: x - pad, y: y - pad, w: w + 2 * pad, h: h + 2 * pad },
                path,
                ranges[i]!,
                true,
                bar.value < 0,
                undefined,
                ctx.settled ? undefined : 0,
              )
            : "";
          const counter = !ctx.settled
            ? ""
            : countTo(ctx, {
                x: centered,
                y: y - gap,
                from: 0,
                to: bar.value,
                start,
                end,
                cls: "dg-ch-water-value",
                anchor: "middle",
                format,
              });
          const value = chartText(
            ctx,
            "dg-ch-water-value",
            centered,
            y - gap,
            format(bar.value),
            style,
            itemAttr("value", row.item.id),
            { anchor: "middle", motion: numberVisible(ctx, end, m.last), shown: [[end, m.finish]] },
          );
          const previous = plan.rows[i - 1];
          const priorY = plan.stages[0]?.[i - 1]?.to;
          const link =
            previous && priorY !== undefined
              ? partReveal(
                  ctx,
                  "wire",
                  `<path class="dg-ch-water-axis" d="M${r1(previous.x + previous.w)} ${r1(priorY)}H${r1(x)}"/>`,
                  start,
                )
              : "";
          const name = partReveal(
            ctx,
            "word",
            chartText(
              ctx,
              "dg-ch-n",
              centered,
              row.nameY,
              row.item.name,
              CHART_TYPE.name,
              itemAttr("name", row.item.id),
              { anchor: "middle" },
            ),
            start,
            end + 0.002,
          );
          const ink =
            bar.value < 0 || (i === plan.rows.length - 1 && row.item.declaredColor)
              ? quantityValueInk
              : "var(--ink)";
          return `<g${reader ? itemAttr("series", row.item.id) : ""} style="${quantityColor(color, ctx)};--value-ink:${ink}">${link}${paint}${name}${partReveal(ctx, "amount", counter + value, ctx.settled ? start : end, end + 0.002, ctx.settled ? undefined : 0)}</g>`;
        })
        .join("")
    );
  }
  const out = [
    partReveal(
      ctx,
      "axis",
      `<path class="dg-ch-lg" d="M${r1(plan.left)} ${r1(plan.baseline)}H${r1(plan.right)}"/>`,
      movesAt(ctx, 0),
      ctx.t.steps[0]?.end,
    ),
  ];
  for (const [i, row] of plan.rows.entries()) {
    if (reader) out.push(`<g${itemAttr("series", row.item.id)}>`);
    const center = row.x + row.w / 2;
    const first = plan.stages.findIndex((bars) => bars[i]?.value);
    const begins = first < 0 ? m.restoring : movesAt(ctx, first);
    out.push(
      partReveal(
        ctx,
        "name",
        chartText(
          ctx,
          "dg-ch-n",
          center,
          row.nameY,
          row.item.name,
          CHART_TYPE.name,
          itemAttr("name", row.item.id),
          { anchor: "middle" },
        ),
        begins,
        begins + MOTION.chart.move,
      ),
    );
    const previous = plan.rows[i - 1];
    const groups: {
      from: number;
      to: number;
      value: number;
      first: number;
      last: number;
      connector?: number;
    }[] = [];
    for (const [step, bars] of plan.stages.entries()) {
      const bar = bars[i]!;
      if (!bar.value) continue;
      const connector = previous && bars[i - 1]?.to;
      const tail = groups.at(-1);
      if (
        tail?.last === step - 1 &&
        tail.from === bar.from &&
        tail.to === bar.to &&
        tail.connector === connector
      )
        tail.last = step;
      else
        groups.push({
          ...bar,
          first: step,
          last: step,
          ...(connector === undefined ? {} : { connector }),
        });
    }
    for (const bar of groups) {
      const id = `dg-wf-${ctx.id}-${i}-${bar.first}`;
      const at = movesAt(ctx, bar.first);
      const end = bar.last === plan.stages.length - 1 ? m.last : ctx.t.steps[bar.last]!.end;
      const full = at + MOTION.chart.move;
      const y = Math.min(bar.from, bar.to);
      const h = Math.abs(bar.from - bar.to);
      const clip = m.kf([
        [0, { transform: "scaleY(0)" }],
        [at, { transform: "scaleY(0)" }, EASE.inOut],
        [full, { transform: "scaleY(1)" }],
      ]);
      const shape = quantitySurface(
        `<rect class="dg-ch-bar" ${itemAttr("bar", row.item.id)} x="${r1(row.x)}" y="${r1(y)}" width="${r1(row.w)}" height="${r1(h)}"/>`,
        ctx,
      );
      const anchor = bar.from === y ? "top" : "bottom";
      const clipShape = `<rect class="dg-a" x="${r1(row.x - 2)}" y="${r1(y - 2)}" width="${r1(row.w + 4)}" height="${r1(h + 4)}" style="transform-box:fill-box;transform-origin:center ${anchor};${clip}"/>`;
      const line =
        previous && bar.connector !== undefined
          ? `<path class="dg-ch-lg" d="M${r1(previous.x + previous.w)} ${r1(bar.connector)}H${r1(row.x)}"/>`
          : "";
      out.push(
        `<defs><clipPath id="${id}">${clipShape}</clipPath></defs><g class="dg-a" style="${quantityColor(row.item.color, ctx)};${m.vis(at, end)}">${line}<g clip-path="url(#${id})">${shape}</g></g>`,
      );
      const format = (value: number) => String(value).replace("-", "−") + unitLabel;
      const value = format(bar.value);
      if (!ctx.paper || ctx.settled)
        out.push(
          countTo(ctx, {
            x: center,
            y: y - gap,
            from: 0,
            to: bar.value,
            start: at,
            end: full,
            cls: "dg-ch-v",
            anchor: "middle",
            format,
          }),
        );
      out.push(
        chartText(
          ctx,
          "dg-ch-v",
          center,
          y - gap,
          value,
          CHART_TYPE.value,
          `${itemAttr("value", row.item.id)} aria-label="${esc(value)}"`,
          {
            anchor: "middle",
            motion: numberVisible(ctx, full, end),
            shown: [[full, end]],
          },
        ),
      );
    }
    if (reader) out.push("</g>");
  }
  return out.join("");
}
