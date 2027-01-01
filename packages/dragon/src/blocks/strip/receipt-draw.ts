import { currentDesign } from "../../look/design";
import { frameShape } from "../../render/corner";
import { type Frame } from "../../render/motion";
import { esc, pathOf, type Ctx, r1, write } from "../../render/parts";
import { receiptLook, receiptStyle, type Receipt } from "./receipts";
import { glyph } from "../icon/draw";
import { READER_LOOK } from "../../look/typography";

export function drawReceipt(receipt: Receipt, ctx: Ctx, staticNumber?: string): string {
  const look = receiptLook(receipt.compact);
  const { radius, frame, line, pad, rule } = look;
  const design = currentDesign();
  const { receipt: timing, carrier } = design.reveal!;
  const tagRadius = (carrier.size * carrier.tagRadiusRatio) / (design.type?.unit ?? 1);
  const waves = ctx.t.reveal?.waves.filter((wave) =>
    wave.events.some((event) => event.step === receipt.step),
  );
  const step = ctx.t.steps[receipt.step];
  if (!step) return "";
  const arrivals = ctx.t.edges.filter((edge) => edge.step === receipt.step);
  const last = !ctx.pagePlayback && receipt.step === ctx.t.steps.length - 1;
  const start = waves?.at(-1)?.end ?? Math.max(step.start, ...arrivals.map((edge) => edge.drawn));
  const reveal = start + timing.lead;
  const stop = Math.max(reveal + timing.paper, step.end - timing.exit);
  const visible = (at: number, duration: number) => {
    const frames: Frame[] = [
      [0, { opacity: 0 }],
      [at, { opacity: 0 }],
      [at + duration, { opacity: 1 }],
    ];
    if (!last) frames.push([stop, { opacity: 1 }], [step.end, { opacity: 0 }]);
    frames.push([ctx.m.finish, { opacity: last ? 1 : 0 }]);
    return ctx.m.kf(frames);
  };
  const color = `fill="var(--receipt-paper,var(--surf))" stroke="var(--receipt-outline,var(--line))" stroke-width="${frame}"`;
  const card = frameShape(
    ctx.corner,
    ` ${color}`,
    receipt,
    `<rect ${color} x="${r1(receipt.x)}" y="${r1(receipt.y)}" width="${r1(receipt.w)}" height="${r1(receipt.h)}" rx="${radius}"/>`,
  );
  if (receipt.marker)
    return `<g class="dg-a" data-dragon="receipt" data-receipt-marker="" data-receipt-step="${receipt.step}" data-receipt-owner="${esc(receipt.owner)}" style="${visible(reveal, timing.paper)}">${card}${glyph("receipt", receipt.x + receipt.w / 2, receipt.y + receipt.h / 2, (receipt.w - 2 * frame) / READER_LOOK.parts.box.icon)}</g>`;
  const type = receiptStyle(receipt.compact);
  const fields = receipt.cells
    .map(({ x, y, name, lines, valueX, tag, tagX, tagWidth }, i) => {
      const top = receipt.y + y;
      const text = (
        at: number,
        lineY: number,
        value: string,
        size: number,
        fill: string,
        center = false,
      ) =>
        `<g fill="${fill}" style="font:${size}px var(--sans)">${write(
          undefined,
          "dg-receipt-text",
          receipt.x + at,
          staticNumber !== undefined ? lineY + line / 2 : lineY + (line - size) / 2 + size * 0.78,
          value,
          { ...type, size },
          undefined,
          center ? "middle" : undefined,
          staticNumber !== undefined ? "central" : undefined,
        )}</g>`;
      const divider = i
        ? `<path d="M${r1(receipt.x + pad)},${r1(top)}h${r1(receipt.w - pad * 2)}" stroke="var(--receipt-rule,var(--hair))" stroke-width="${rule}"/>`
        : "";
      const stamp = tag
        ? `<rect x="${r1(receipt.x + tagX)}" y="${r1(top + 1)}" width="${r1(tagWidth)}" height="${line - 2}" rx="${r1(tagRadius)}" fill="var(--receipt-stamp,var(--c-blue))"/>${text(tagX + tagWidth / 2, top, tag, look.tag, "var(--receipt-stamp-text,var(--on-c))", true)}`
        : "";
      return (
        divider +
        text(x, top, name, look.name, "var(--receipt-key,var(--ink2))") +
        lines
          .map((value, j) =>
            text(valueX, top + j * line, value, type.size, "var(--receipt-value,var(--ink))"),
          )
          .join("") +
        stamp
      );
    })
    .join("");
  const leader = pathOf(receipt.leader, ctx.corner);
  if (staticNumber !== undefined) {
    return `<g data-dragon="receipt" data-receipt-step="${receipt.step}" data-receipt-owner="${esc(receipt.owner)}"><path d="${leader}" fill="none" stroke="var(--receipt-outline,var(--line))" stroke-width="${frame}" stroke-linecap="round"/>${card}${fields}${staticNumber}</g>`;
  }
  const length = Math.hypot(
    receipt.leader[1][0] - receipt.leader[0][0],
    receipt.leader[1][1] - receipt.leader[0][1],
  );
  const stroke = ctx.m.kf([
    [0, { "stroke-dashoffset": length + frame }],
    [start, { "stroke-dashoffset": length + frame }],
    [reveal, { "stroke-dashoffset": 0 }],
  ]);
  return `<g data-dragon="receipt" data-receipt-step="${receipt.step}"><g class="dg-a" style="${visible(start, 0.002)}"><path class="dg-a" d="${leader}" fill="none" stroke="var(--receipt-outline,var(--line))" stroke-width="${frame}" stroke-linecap="round" stroke-dasharray="${length + frame * 2}" style="${stroke}"/></g><g class="dg-a" style="${visible(reveal, timing.paper)}">${card}${fields}</g></g>`;
}
