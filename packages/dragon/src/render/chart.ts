import { currentDesign, readerParts } from "../look/design";
import { quantityValueInk } from "../look/hand-drawing";
import { READER_LOOK } from "../look/typography";
import {
  categoryPigments,
  orderedRanges,
  paintAcross,
  paintReveal,
  quantityColor,
} from "./quantity";
import { quantitySurface } from "./parts";
/**
 * 量の図 (`chart`、#3560) を描く部品。
 *
 * ドーナツは輪の地と項目ごとの弧と輪の真ん中の段の名前と凡例を、横棒は段の名前と項目ごとの名前と棒の地と棒と端の値を描く。
 * 段の番号は描く所 (`render/draw.ts`) がほかの図の種類と同じく描く。
 * 弧と棒の動きと段ごとの字は、値のブロックの描き方 (`blocks/chart-set/draw.ts`) が段の時刻から組む。
 * 見た目の規則も量の図の SVG にだけ書き、ほかの図の SVG と最初に読む script に入れない。
 * 弧と棒と段ごとの字は、検査と読み上げの道具が引けるよう `data-chart-*` に項目の名札か段の名前を持つ。
 * 折れ線の見た目 (#3802) は、刻みの線と縦の軸の値と横の軸の名前と凡例と、項目ごとの線と点と段ごとの値の字を描く。
 * この file は後から読む量の図の塊 (`kinds/chart.ts`) だけが読み、見本帳を開いた時に読む塊に入れない (#3248)。
 */
import { barName, chartLines, chartText, itemAttr, legendRow } from "../blocks/chart-item/draw";
import {
  arcMotion,
  countTo,
  numberVisible,
  barMotion,
  barWidthMotion,
  lineMotion,
  movesAt,
  runSpan,
  textRuns,
} from "../blocks/chart-set/draw";
import { barTrack, ringTrack } from "../blocks/chart-shape/draw";
import { drawWaterfall } from "../blocks/chart-shape/waterfall-draw";
import { drawDotGrid } from "../blocks/chart-shape/dot-grid-draw";
import { cs } from "../blocks/color/draw";
import type { ChartLayout, ChartPlan } from "../kinds/chart/layout";
import type { Rect } from "../layout/scene";
import { textWidth } from "../layout/measure";
import { anyTwoRows, twoRows } from "../layout/rows";
import { CHART_LOOK, CHART_TYPE } from "../look/chart";
import { DOTS_CSS, drawDots } from "./dots";
import { EASE, MOTION, type TextStyle } from "../look/values";
import type { DiagramModel } from "../schema";
import { partRadius } from "./corner";
import { partInk, partReveal } from "./reveal";
import { type Ctx, cssFont as font, esc, r1 } from "./parts";

const CHART_CSS = [
  `.dg-ch-track{fill:none;stroke:var(--sunk);stroke-width:${CHART_LOOK.donut.width}}`,
  `.dg-ch-arc{fill:none;stroke:var(--c);stroke-width:${CHART_LOOK.donut.width}}`,
  ".dg-ch-sw{fill:var(--c)}",
  ".dg-ch-bt{fill:var(--sunk)}",
  ".dg-ch-bar{fill:var(--c);transform-box:fill-box;transform-origin:0 50%}",
  `.dg-ch-t{${font(CHART_TYPE.title)};fill:var(--ink)}`,
  `.dg-ch-n{${font(CHART_TYPE.name)};fill:var(--ink)}`,
  `.dg-ch-s{${font(CHART_TYPE.share)};fill:var(--ink2)}`,
  `.dg-ch-v{${font(CHART_TYPE.value)};fill:var(--ink2)}`,
].join("");

import { chartUnit } from "../blocks/chart-set/unit";

const printed = new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 });

function handDonut(plan: ChartPlan, ctx: Ctx): string {
  const ring = plan.ring!;
  const values = plan.values[0]!;
  const total = values.reduce((sum, value) => sum + value, 0);
  if (!total) return "";
  const q = currentDesign().composition!.quantity;
  const unit = currentDesign().type!.unit;
  const ranked = plan.items
    .map((item, i) => ({ item, value: values[i] ?? 0 }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value);
  const ranges = orderedRanges(ctx, ranked.length);
  const pigments = categoryPigments(
    ranked.map(({ item }) => item.color),
    ctx.paints,
  );
  const circumference = 2 * Math.PI * ring.r;
  const outline = q.bandOutline / unit;
  const outer = ring.r + ring.width / 2;
  const inner = ring.r - ring.width / 2;
  const gap = CHART_LOOK.donut.gap / unit;
  const point = (radius: number, length: number) => {
    const angle = length / ring.r - Math.PI / 2;
    return `${r1(ring.cx + radius * Math.cos(angle))} ${r1(ring.cy + radius * Math.sin(angle))}`;
  };
  let angle = 0;
  const rows = ranked.map(({ item, value }, i) => {
    const length = (circumference * value) / total;
    const notch = Math.min(gap / 2, length / 5);
    const a = angle + notch;
    const b = angle + length - notch;
    angle += length;
    const large = b - a > circumference / 2 ? 1 : 0;
    const arc = (radius: number, reverse: boolean) =>
      `A${r1(radius)} ${r1(radius)} 0 ${large} ${reverse ? 0 : 1} ${point(radius, reverse ? a : b)}`;
    const d = `M${point(outer, a)}${arc(outer, false)}L${point(inner, b)}${arc(inner, true)}Z`;
    const [start, end] = ranges[i]!;
    const id = `dg-donut-wave-${ctx.id}-${i}`;
    const full = r1(length + outline);
    const animation = ctx.m.kf([
      [0, { "stroke-dasharray": `0 ${r1(circumference * 2)}` }, "step-end"],
      [start, { "stroke-dasharray": `0 ${r1(circumference * 2)}` }, EASE.inOut],
      [end, { "stroke-dasharray": `${full} ${r1(circumference * 2)}` }],
    ]);
    const trace = `<circle class="dg-a" cx="${r1(ring.cx)}" cy="${r1(ring.cy)}" r="${r1(ring.r)}" stroke="white" stroke-width="${r1(ring.width + outline * 3)}" fill="none" transform="rotate(-90 ${r1(ring.cx)} ${r1(ring.cy)})" stroke-dashoffset="${r1(outline / 2 - angle + length)}" style="${animation}"/>`;
    const section = quantitySurface(
      `<path class="dg-ch-sector" d="${d}"${itemAttr("arc", item.id)}/>`,
      ctx,
      "fill",
      undefined,
      "band",
    );
    const row = plan.legend![i]!;
    const legendInk = ctx.paints?.[`quantity-legend-${item.color}`];
    const dot = `<circle class="dg-ch-legend-dot" cx="${r1(row.swatch.x + row.swatch.w / 2)}" cy="${r1(row.y)}" r="${r1(CHART_LOOK.hand.legendDot / unit)}"${legendInk ? ` style="fill:${legendInk}"` : ""}/>`;
    const name = chartText(
      ctx,
      "dg-ch-n",
      row.name.x,
      row.name.y,
      item.name,
      CHART_TYPE.name,
      itemAttr("name", item.id),
    );
    const x = row.share.x + textWidth("100%", CHART_TYPE.share);
    const percent = handAmount(ctx, x, row.share.y, Math.round((100 * value) / total), ranges[i]!, {
      unit: "%",
      anchor: "end",
      id: item.id,
    });
    return `<g${readerParts() ? itemAttr("series", item.id) : ""} data-chart-share="${Math.round((100 * value) / total)}%" data-chart-item-name="${esc(item.name)}" style="${quantityColor(item.color, ctx, { pigment: pigments[i] })}">${paintReveal(ctx, id, section, [start, end], trace)}${partReveal(ctx, "legend", dot + name, start, end + 0.002)}${percent}</g>`;
  });
  const focus = ranked.find(({ item }) => item.main) ?? ranked[0]!;
  const range = ranges[ranked.indexOf(focus)]!;
  const focusText = Math.round((100 * focus.value) / total);
  const heading = currentDesign().type!;
  const fontSize = CHART_LOOK.hand.focusNumber / unit;
  const y = ring.cy - (heading.note / unit) * 0.65;
  const label = chartText(
    ctx,
    "dg-ch-focus-label",
    ring.cx,
    ring.cy + (heading.note / unit) * 1.35,
    focus.item.name,
    CHART_TYPE.name,
    "",
    { anchor: "middle" },
  );
  const number = chartText(
    ctx,
    "dg-ch-focus-number",
    ring.cx,
    y,
    `${focusText}%`,
    { ...CHART_TYPE.value, size: fontSize },
    ' data-chart-maximum=""',
    {
      anchor: "middle",
      motion: numberVisible(ctx, range[1], ctx.m.last),
      shown: [[range[1], ctx.m.finish]],
    },
  );
  const counter = countTo(ctx, {
    x: ring.cx,
    y,
    from: 0,
    to: focusText,
    start: range[0],
    end: range[1],
    cls: "dg-ch-focus-number",
    anchor: "middle",
    format: (n) => `${n}%`,
  });
  return (
    rows.join("") +
    partReveal(ctx, "focus-amount", label + counter + number, range[0], range[1] + 0.002)
  );
}

function handAmount(
  ctx: Ctx,
  x: number,
  y: number,
  value: number,
  range: [number, number],
  options: {
    unit: string;
    anchor?: "end";
    tone?: string;
    id: string;
    size?: number;
    unitMatches?: boolean;
    revealOnArrival?: boolean;
  },
) {
  const [start, end] = range;
  const design = currentDesign();
  const scale = design.type!.unit;
  const size = (options.size ?? design.type!.value) / scale;
  const suffix = options.unitMatches ? size : design.type!.edge / scale;
  const anchor = options.anchor ?? "start";
  const digits = printed.format(value);
  const unit = chartUnit(options.unit);
  const style = { ...CHART_TYPE.value, size };
  const unitW = textWidth(unit, { ...style, size: suffix });
  const unitGap = unit.startsWith(" ") ? textWidth(" ", { ...style, size: suffix }) : 0;
  const numberX = anchor === "end" ? x - unitW : x;
  const decoration = `style="--dg-ch-amount:${size}px;--dg-ch-suffix:${suffix}px${options.tone ? `;--value-ink:${options.tone}` : ""}"`;
  const joinUnit = Boolean(unit && (digits.includes(",") || unit.startsWith(" ")));
  const settled = chartText(
    ctx,
    "dg-ch-amount",
    joinUnit && anchor === "end" ? x : numberX,
    y,
    digits,
    style,
    itemAttr("value", options.id),
    { anchor, motion: numberVisible(ctx, end, ctx.m.last), shown: [[end, ctx.m.finish]] },
  ).replace(
    "</text>",
    joinUnit
      ? `<tspan class="dg-ch-unit" xml:space="preserve">${esc(unit)}</tspan></text>`
      : "</text>",
  );
  const label =
    options.unit && !joinUnit
      ? chartText(
          ctx,
          "dg-ch-unit",
          (anchor === "end" ? numberX : x + textWidth(digits, style)) + unitGap,
          y,
          unit.trimStart(),
          { ...style, size: suffix },
          "",
          { motion: numberVisible(ctx, end, ctx.m.last), shown: [[end, ctx.m.finish]] },
        )
      : "";
  const onArrival = options.revealOnArrival && !ctx.settled;
  const counter = onArrival
    ? ""
    : countTo(ctx, {
        x: anchor === "end" ? x : numberX,
        y,
        from: 0,
        to: value,
        start,
        end,
        cls: "dg-ch-amount",
        anchor,
        format: (v) => printed.format(v),
        ...(unit ? { suffix: { text: unit, className: "dg-ch-unit" } } : {}),
      });
  return `<g ${decoration}>${partReveal(ctx, "amount", counter + settled + label, onArrival ? end : start, end + 0.002, onArrival ? 0 : undefined)}</g>`;
}

function handBars(plan: ChartPlan, ctx: Ctx, unitLabel: string) {
  const design = currentDesign();
  const q = design.composition!.quantity;
  const unit = design.type!.unit;
  const rows = plan.bars!;
  const lengths = plan.lengths![0]!;
  const ranges = orderedRanges(ctx, rows.length);
  const axis = rows[0]?.track;
  if (!axis) return "";
  const last = rows.at(-1)!.track;
  const guide = partReveal(
    ctx,
    "axis",
    `<path class="dg-ch-bar-axis" d="M${r1(axis.x)} ${r1(axis.y)}V${r1(last.y + last.h)}"/>`,
    ranges[0]![0],
  );
  return (
    guide +
    plan.items
      .map((item, i) => {
        const row = rows[i]!;
        const { x, y, h } = row.track;
        const w = lengths[i] ?? 0;
        const value = plan.values[0]?.[i] ?? 0;
        const [start, end] = ranges[i]!;
        const radius = Math.min(q.barRadius / unit, w / 2, h / 2);
        const d = `M${r1(x)} ${r1(y)}H${r1(x + w - radius)}Q${r1(x + w)} ${r1(y)} ${r1(x + w)} ${r1(y + radius)}V${r1(y + h - radius)}Q${r1(x + w)} ${r1(y + h)} ${r1(x + w - radius)} ${r1(y + h)}H${r1(x)}Z`;
        const paint = quantitySurface(
          `<path class="dg-ch-bar" d="${d}"${itemAttr("bar", item.id)} style="transform:none"/>`,
          ctx,
          "fill",
          undefined,
          "band",
        );
        const padding = q.outline / unit;
        const baseline = y + h / 2 + (design.type!.value * 0.35) / unit;
        const name = partReveal(
          ctx,
          "name",
          chartText(
            ctx,
            "dg-ch-n",
            row.track.x - CHART_LOOK.bar.nameGap,
            baseline,
            item.name,
            CHART_TYPE.name,
            itemAttr("name", item.id),
            { anchor: "end" },
          ),
          start,
          end + 0.002,
        );
        const surface =
          w > 0
            ? paintAcross(
                ctx,
                `dg-hand-bar-${ctx.id}-${i}`,
                { x: x - padding, y: y - padding, w: w + padding * 2, h: h + padding * 2 },
                paint,
                ranges[i]!,
              )
            : "";
        const amount =
          value > 0
            ? handAmount(
                ctx,
                x + w + CHART_LOOK.hand.valueGap / unit,
                baseline,
                value,
                ranges[i]!,
                { id: item.id, unit: unitLabel },
              )
            : "";
        return `<g${readerParts() ? itemAttr("series", item.id) : ""} style="${quantityColor(item.color, ctx)}">${name}${surface}${amount}</g>`;
      })
      .join("")
  );
}

/** Compact steps use a moving clip so the stroke and hatch stay at their authored scale. */
function simpleFunnel(
  plan: ChartPlan,
  f: NonNullable<ChartPlan["funnel"]>,
  ctx: Ctx,
  unitLabel: string,
): string {
  const { bar } = f;
  const design = currentDesign();
  const q = design.composition!.quantity;
  const unit = design.type!.unit;
  const ranges = orderedRanges(ctx, f.rows.length);
  const widths = plan.lengths!.at(-1)!;
  return f.rows
    .map((row, i) => {
      if (row.first < 0) return "";
      const item = plan.items[i]!;
      const range = ranges[i]!;
      const last = i === f.rows.length - 1;
      const w = widths[i] ?? 0;
      const y = row.y - bar.h / 2;
      const rx = Math.min(design.composition!.chart.funnelRadius / unit, w / 2, bar.h / 2);
      const shape = quantitySurface(
        `<rect class="dg-ch-fb" x="${r1(bar.x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(bar.h)}" rx="${r1(rx)}"${itemAttr("bar", item.id)}/>`,
        ctx,
        "fill",
        undefined,
        "thick",
      );
      const pad = q.outline / unit;
      const surface = paintAcross(
        ctx,
        `dg-funnel-${ctx.id}-${i}`,
        { x: bar.x - pad, y: y - pad, w: w + 2 * pad, h: bar.h + 2 * pad },
        shape,
        range,
      );
      const name = partReveal(
        ctx,
        "word",
        chartText(
          ctx,
          "dg-ch-fn",
          row.name.x,
          row.name.y,
          item.name,
          CHART_TYPE.stage,
          itemAttr("name", item.id),
        ),
        range[0],
        range[1] + 0.002,
      );
      const values = handAmount(
        ctx,
        bar.x + bar.w,
        row.count.y,
        plan.values.at(-1)?.[i] ?? 0,
        range,
        {
          unit: unitLabel,
          unitMatches: true,
          anchor: "end",
          id: item.id,
          revealOnArrival: true,
          ...(last && item.declaredColor ? { tone: quantityValueInk } : {}),
        },
      );
      const next = f.rows[i + 1];
      const ratio = next?.rates.at(-1);
      const below = y + bar.h;
      const arrow = design.composition!.chart.funnelArrow;
      const ax = bar.x + arrow.x / unit;
      const headY = below + arrow.end / unit;
      const tailY = below + arrow.start / unit;
      const fork = arrow.tip / unit;
      const rate = ratio
        ? chartText(
            ctx,
            "dg-ch-fr",
            ax + arrow.label / unit,
            below + arrow.baseline / unit,
            ratio,
            CHART_TYPE.share,
            itemAttr("rate", item.id),
          )
        : "";
      const link = ratio
        ? partReveal(
            ctx,
            "rate",
            `<path class="dg-ch-funnel-link" d="M${r1(ax)} ${r1(tailY)}V${r1(headY)}m-${r1(fork)} -${r1(fork)}l${r1(fork)} ${r1(fork)}l${r1(fork)} -${r1(fork)}"/>` +
              (ctx.settled
                ? rate
                : partReveal(ctx, "amount", rate, ranges[i + 1]![1], undefined, 0)),
            range[1],
            ranges[i + 1]?.[1],
          )
        : "";
      return `<g${readerParts() ? itemAttr("series", item.id) : ""} style="${quantityColor(item.color, ctx, { outline: last && item.declaredColor ? "var(--c)" : undefined })}">${surface}${name}${values}${link}</g>`;
    })
    .join("");
}

/**
 * 漏斗の見た目 (#3621) の見た目の規則。漏斗の見た目の SVG にだけ書き、ドーナツと横棒の SVG を今のまま保つ。
 * 去った分は薄い棒と点線の縁で、前の段から下ろす線は点線で描く。薄い棒は右端を軸に伸びる
 */
const FUNNEL_CSS = [
  `.dg-ch-fg{fill:var(--c-rose);fill-opacity:${CHART_LOOK.funnel.gapFill};transform-box:fill-box;transform-origin:100% 50%}`,
  `.dg-ch-fe{fill:none;stroke:var(--c-rose);stroke-opacity:${CHART_LOOK.funnel.gapEdge};stroke-width:${CHART_LOOK.funnel.edge};stroke-dasharray:${CHART_LOOK.funnel.dash} ${CHART_LOOK.funnel.dash}}`,
  `.dg-ch-fl{fill:none;stroke:var(--line);stroke-width:${CHART_LOOK.funnel.edge};stroke-dasharray:${CHART_LOOK.funnel.linkDash} ${CHART_LOOK.funnel.dash}}`,
  `.dg-ch-fk{stroke:var(--c-rose);stroke-opacity:${CHART_LOOK.funnel.tickOpacity};stroke-width:${CHART_LOOK.funnel.tick}}`,
  ".dg-ch-fb{fill:var(--c)}",
  `.dg-ch-fn{${font(CHART_TYPE.stage)};fill:var(--ink)}`,
  `.dg-ch-fc{${font(CHART_TYPE.count)};fill:var(--ink)}`,
  `.dg-ch-fr{${font(CHART_TYPE.share)};fill:var(--mute)}`,
  `.dg-ch-fx{${font(CHART_TYPE.left)};fill:var(--t-rose)}`,
  `.dg-ch-ft{${font(CHART_TYPE.count)};fill:var(--ct)}`,
].join("");

/**
 * 折れ線の見た目 (#3802) の見た目の規則。折れ線の見た目の SVG にだけ書き、ほかの量の図の SVG を今のまま保つ。
 * 刻みの線は薄い線で、0 の刻みの線だけ濃く描く。点は線の色で塗り、地の色の縁で線から浮かせる。点の値の字は線の字の色で書く
 */
const LINE_CSS = [
  `.dg-ch-lg{fill:none;stroke:var(--line);stroke-opacity:${CHART_LOOK.line.gridOpacity};stroke-width:${CHART_LOOK.line.grid}}`,
  `.dg-ch-lb{fill:none;stroke:var(--line);stroke-width:${CHART_LOOK.line.base}}`,
  `.dg-ch-ln{fill:none;stroke:var(--c);stroke-width:${CHART_LOOK.line.stroke};stroke-linejoin:round;stroke-linecap:round}`,
  `.dg-ch-lp{fill:var(--c);stroke:var(--bg);stroke-width:${CHART_LOOK.line.pointEdge}}`,
  `.dg-ch-lk{fill:none;stroke:var(--c);stroke-width:${CHART_LOOK.line.key};stroke-linecap:round}`,
  `.dg-ch-ly{${font(CHART_TYPE.value)};fill:var(--mute)}`,
  `.dg-ch-lx{${font(CHART_TYPE.name)};fill:var(--ink2)}`,
  `.dg-ch-lv{${font(CHART_TYPE.value)};fill:var(--ct)}`,
].join("");

/**
 * 段ごとの段の名前。同じ名前が続く段は 1 つの字にまとめる。
 * ドーナツの名前は輪の真ん中に描き、輪の線の内側の縁の円を記録に残して、崩れの検査が収まるかを見る。
 * 内側の縁から余白を空けた円に 1 行で収まらない名前は 2 行に折り、2 行でも収まらない時は字を小さくする (#3809)
 */
function stepTitles(plan: ChartPlan, diagram: DiagramModel, ctx: Ctx): string {
  const { m } = ctx;
  const { ring } = plan;
  const inner = ring ? { cx: ring.cx, cy: ring.cy, r: ring.r - ring.width / 2 } : undefined;
  return textRuns(diagram.steps.map((step) => step.title))
    .filter((run) => !(ctx.titleOutside && run.text === diagram.title))
    .map((run) => {
      const [a, b] = runSpan(run, 0, ctx);
      const attr = ` data-chart-title="${esc(run.text)}"`;
      const options = { shown: [[a, b + MOTION.fade]] as [number, number][], anchor: plan.title.anchor, motion: m.vis(a, b), ...(inner ? { ring: inner } : {}) };
      const fitted = inner ? { ...ringTitle(run.text, inner), cy: inner.cy } : undefined;
      if (!fitted || (fitted.lines.length === 1 && fitted.size === CHART_TYPE.title.size)) {
        return chartText(ctx, "dg-ch-t", plan.title.x, plan.title.y, run.text, CHART_TYPE.title, attr, options);
      }
      // 行の並びの真ん中を輪の真ん中に置き、1 行の時と同じく基準線を字の大きさの `titleDrop` の割合だけ下げる
      const { lines, size, cy } = fitted;
      const lead = size * CHART_LOOK.donut.titleLead;
      const first = cy - (lead * (lines.length - 1)) / 2 + size * CHART_LOOK.donut.titleDrop;
      const placed = lines.map((text, k) => ({ text, y: first + k * lead }));
      return chartLines(ctx, "dg-ch-t", plan.title.x, run.text, placed, CHART_TYPE.title, attr, { ...options, ...(size === CHART_TYPE.title.size ? {} : { size }) });
    })
    .join("");
}

/**
 * 輪の真ん中の名前の行と字の大きさ (#3809)。字の四角の角が、輪の線の内側の縁から `titlePad` だけ内の円に収まるかで決める。
 * 1 行で収まればそのまま、収まらなければ折れる所 (`layout/rows.ts`) のうち 2 行の幅の広い方が一番狭くなる所で折り、それでも収まらなければ収まるまで字を小さくする。
 * 字を `titleMin` まで小さくしても収まらない時は、`titleMin` の大きさで描き、崩れの検査に収まらないことを数えさせる
 */
function ringTitle(text: string, inner: { r: number }): { lines: string[]; size: number } {
  const D = CHART_LOOK.donut;
  const room = inner.r - D.titlePad;
  const fits = (lines: string[], size: number): boolean => {
    const style: TextStyle = { ...CHART_TYPE.title, size };
    const lead = size * D.titleLead;
    return lines.every((line, k) => {
      const base = -(lead * (lines.length - 1)) / 2 + k * lead + size * D.titleDrop;
      const half = textWidth(line, style) / 2;
      const far = Math.max(Math.abs(base - size * 0.8), Math.abs(base + size * 0.2));
      return Math.hypot(half, far) <= room;
    });
  };
  const top = CHART_TYPE.title.size;
  if (fits([text], top)) return { lines: [text], size: top };
  // 空白と読点と助詞の後で折れる所を先に見て、無い時 (漢字だけの名前など) は字の間の全ての所から選ぶ
  const wide = (rows: string[]): number => Math.max(...rows.map((row) => textWidth(row, CHART_TYPE.title)));
  const words = twoRows(text);
  const splits = words.length > 0 ? words : anyTwoRows(text);
  const lines = [...splits].sort((p, q) => wide(p) - wide(q))[0] ?? [text];
  for (let size = top; size >= D.titleMin; size -= 0.5) {
    if (fits(lines, size)) return { lines, size };
  }
  return { lines, size: D.titleMin };
}

/** ドーナツの輪と弧と凡例。凡例の割合は段ごとに、値を段の合計で割って整数に丸めた百分率 */
function donut(plan: ChartPlan, ctx: Ctx): string {
  const { ring, arcs, legend } = plan;
  if (!ring || !arcs || !legend) return "";
  const out: string[] = [partReveal(ctx, "axis", ringTrack(ring), movesAt(ctx, 0))];
  const rotate = `rotate(-90 ${r1(ring.cx)} ${r1(ring.cy)})`;
  plan.items.forEach((item, i) => {
    const motion = arcMotion(
      arcs.map((row) => row[i] ?? { start: 0, sweep: 0 }),
      ring.r,
      ctx,
    );
    if (ctx.paper) {
      const geometry = `cx="${r1(ring.cx)}" cy="${r1(ring.cy)}" r="${r1(ring.r)}"`;
      const rim =
        ring.width +
        (currentDesign().surface!.quantityStroke * 2) / (currentDesign().type?.unit ?? 1);
      const outline = `<circle ${geometry} fill="none" stroke="var(--ink)" stroke-width="${r1(rim)}" style="stroke-linecap:butt"/>`;
      const arc = quantitySurface(
        `<circle class="dg-ch-arc" ${geometry} style="stroke-width:${r1(ring.width)};stroke-linecap:butt"/>`,
        ctx,
        "stroke",
      );
      out.push(
        `<g class="dg-a" data-reveal="surface"${itemAttr("arc", item.id)} transform="${rotate}" style="${quantityColor(item.color, ctx)};${motion}">${outline}${arc}</g>`,
      );
      return;
    }
    out.push(
      quantitySurface(
        `<circle class="dg-ch-arc dg-a" cx="${r1(ring.cx)}" cy="${r1(ring.cy)}" r="${r1(ring.r)}" transform="${rotate}"${itemAttr("arc", item.id)} style="${cs(item.color)};${motion}"/>`,
        ctx,
        "stroke",
      ),
    );
  });
  plan.items.forEach((item, i) => {
    const row = legend[i];
    if (!row) return;
    const first = plan.values.findIndex((values) => (values[i] ?? 0) > 0);
    out.push(
      partReveal(ctx, "legend", legendRow(row, item, ctx), movesAt(ctx, Math.max(0, first))),
    );
    const shares = plan.values.map((values) => {
      const total = values.reduce((a, b) => a + b, 0);
      return `${total > 0 ? Math.round(((values[i] ?? 0) / total) * 100) : 0}%`;
    });
    for (const run of textRuns(shares)) {
      const [a, b] = runSpan(run, MOTION.edgeAt + (ctx.paper ? MOTION.chart.move : 0), ctx);
      out.push(
        countTo(ctx, {
          x: row.share.x,
          y: row.share.y,
          from: parseFloat(shares[run.from - 1] ?? "0"),
          to: parseFloat(run.text),
          start: a - MOTION.chart.move,
          end: a,
          cls: "dg-ch-s",
          format: (value) => value + "%",
        }),
      );
      out.push(
        chartText(
          ctx,
          "dg-ch-s",
          row.share.x,
          row.share.y,
          run.text,
          CHART_TYPE.share,
          itemAttr("share", item.id),
          { shown: [[a, b + MOTION.fade]], motion: numberVisible(ctx, a, b) },
        ),
      );
    }
  });
  if (ctx.paper) {
    const shares = plan.values.map((values) => {
      const sum = values.reduce((a, b) => a + b, 0);
      return sum > 0 ? Math.round((Math.max(...values) / sum) * 100) : 0;
    });
    const unit = currentDesign().type?.unit ?? 1;
    const size = (currentDesign().type?.large ?? 32) / unit;
    const y = ring.cy + size * 0.3;
    for (const run of textRuns(shares.map((value) => value + "%"))) {
      const [a, b] = runSpan(run, MOTION.edgeAt + MOTION.chart.move, ctx);
      out.push(
        `<g style="--dg-ch-major:${size}px">${countTo(ctx, {
          x: ring.cx,
          y,
          from: shares[run.from - 1] ?? 0,
          to: shares[run.from] ?? 0,
          start: a - MOTION.chart.move,
          end: a,
          cls: "dg-ch-major",
          anchor: "middle",
          format: (value) => value + "%",
        })}${chartText(
          ctx,
          "dg-ch-major",
          ring.cx,
          y,
          run.text,
          { ...CHART_TYPE.value, size },
          ' data-chart-maximum=""',
          { anchor: "middle", motion: numberVisible(ctx, a, b), shown: [[a, b]] },
        )}</g>`,
      );
    }
  }
  return out.join("");
}

/** 横棒の名前と地と棒と端の値。値は棒が動き終えてから、棒の端の右に出す */
function bars(plan: ChartPlan, ctx: Ctx, unitLabel = ""): string {
  const { bars: rows, lengths } = plan;
  if (!rows || !lengths) return "";
  const B = ctx.paper
    ? { ...CHART_LOOK.bar, valueGap: CHART_LOOK.hand.labelGap / (currentDesign().type?.unit ?? 1) }
    : CHART_LOOK.bar;
  const drop = CHART_TYPE.value.size * B.textDrop;
  const out: string[] = [];
  plan.items.forEach((item, i) => {
    const row = rows[i];
    if (!row) return;
    const { track } = row;
    const first = plan.values.findIndex((values) => (values[i] ?? 0) > 0);
    out.push(
      partReveal(ctx, "word", barName(row, item, ctx), movesAt(ctx, Math.max(0, first))),
      ctx.paper ? "" : barTrack(row, ctx),
    );
    const ratios = lengths.map((row) => (track.w > 0 ? (row[i] ?? 0) / track.w : 0));
    if (ctx.paper && ctx.figure) {
      const w = lengths.at(-1)?.[i] ?? 0;
      if (w > 0)
        out.push(
          quantitySurface(
            `<rect class="dg-ch-bar" x="${r1(track.x)}" y="${r1(track.y)}" width="${r1(w)}" height="${r1(track.h)}" rx="${partRadius(ctx.corner, B.radius)}"${itemAttr("bar", item.id)} style="${cs(item.color)}"/>`,
            ctx,
          ),
        );
    } else {
      const geometry = `x="${r1(track.x)}" y="${r1(track.y)}" width="${r1(track.w)}" height="${r1(track.h)}" rx="${partRadius(ctx.corner, B.radius)}"`;
      const motion = barMotion(ratios, ctx);
      const bar = `<rect class="dg-ch-bar dg-a" ${geometry}${itemAttr("bar", item.id)} style="${quantityColor(item.color, ctx)};${motion}"/>`;
      if (ctx.paper) {
        // 棒を切り抜く位置だけを動かすと、短い棒でも斜線が詰まらない。
        const clip = `dg-ch-bar-${ctx.id}-${i}`;
        const surface = quantitySurface(`<rect class="dg-ch-bar" ${geometry}/>`, ctx);
        out.push(
          `<clipPath id="${clip}">${bar}</clipPath><g style="${quantityColor(item.color, ctx)}" clip-path="url(#${clip})">${surface}</g>`,
        );
      } else out.push(bar);
    }
    // 値の無い段は値の字を出さない。同じ値が続く段は 1 つの字にまとめる
    const texts = plan.values.map((values) =>
      (values[i] ?? 0) > 0 ? String(values[i]) : undefined,
    );
    for (const run of textRuns(texts)) {
      const [a, b] = runSpan(run, MOTION.edgeAt + MOTION.chart.move, ctx);
      const x = track.x + (lengths[run.from]?.[i] ?? 0) + B.valueGap;
      out.push(
        countTo(ctx, {
          x,
          y: track.y + track.h / 2 + drop,
          from: plan.values[run.from - 1]?.[i] ?? 0,
          to: Number(run.text),
          start: a - MOTION.chart.move,
          end: a,
          cls: "dg-ch-v",
          format: (value) => String(value) + unitLabel,
        }),
      );
      out.push(
        chartText(
          ctx,
          "dg-ch-v",
          x,
          track.y + track.h / 2 + drop,
          run.text + unitLabel,
          CHART_TYPE.value,
          itemAttr("value", item.id),
          { shown: [[a, b + MOTION.fade]], motion: numberVisible(ctx, a, b) },
        ),
      );
    }
  });
  return out.join("");
}

/** 段の `from` から `to` までの字が見えている間の、出る時刻と消える時刻。`appear` は段の始まりから出るまで */
const spanOf = (from: number, to: number, appear: number, ctx: Ctx): [number, number] => runSpan({ from, to, text: "" }, appear, ctx);

/** 段ごとの字 `texts` を、同じ字が続く段ごとに 1 つの字にして、棒が動き終えてから出す */
function stepTexts(texts: (string | undefined)[], at: (text: string) => { x: number; y: number }, cls: string, style: TextStyle, attr: string, ctx: Ctx): string[] {
  const settle = MOTION.edgeAt + MOTION.chart.move;
  return textRuns(texts).map((run) => {
    const [a, b] = runSpan(run, settle, ctx);
    const { x, y } = at(run.text);
    const number = (text: string | undefined) => Number((text ?? "0").replace(/[,%]/gu, ""));
    const format = (value: number) =>
      run.text.endsWith("%")
        ? value + "%"
        : value.toLocaleString("en-US", { maximumFractionDigits: 3 });
    const counter = countTo(ctx, {
      x,
      y,
      from: number(texts[run.from - 1]),
      to: number(run.text),
      start: a - MOTION.chart.move,
      end: a,
      cls,
      format,
    });
    return (
      counter +
      chartText(ctx, cls, x, y, run.text, style, attr, {
        shown: [[a, b + MOTION.fade]],
        motion: numberVisible(ctx, a, b),
      })
    );
  });
}

/** 去った数の薄い棒と縁。薄い棒は前の段の棒の端から、その段の棒の端へ伸びる */
function gapRect(rect: Rect, a: number, b: number, attr: string, ctx: Ctx): string {
  const { m } = ctx;
  const F = CHART_LOOK.funnel;
  const at = `x="${r1(rect.x)}" y="${r1(rect.y)}" width="${r1(rect.w)}" height="${r1(rect.h)}" rx="${partRadius(ctx.corner, F.radius)}"`;
  const grow = m.vis(a, b, { f: MOTION.chart.move, on: { transform: "scaleX(1)" }, off: { transform: "scaleX(0)" } });
  return `<rect class="dg-ch-fg dg-a" ${at}${attr} style="${grow}"/><rect class="dg-ch-fe dg-a" ${at} style="${m.vis(a + MOTION.chart.move, b)}"/>`;
}

/**
 * 漏斗の見た目 (#3621)。段の行ごとに、値を書いた段から段の名前と左端を揃えた棒を出し、棒が動き終えてから段の数と前の段に対する割合を出す。
 * 前の段との差は、前の段の棒の端から下ろす点線と、前の段の棒の端からその段の棒の端へ伸びる薄い棒と去った数にする。
 * 最後の段は、最初の段のうち最後の段まで残った割合の行を出す。去った分の薄い棒に、間の段の棒の端の目盛りを引く
 */
function funnel(plan: ChartPlan, ctx: Ctx, unitLabel: string): string {
  const { funnel: f, lengths } = plan;
  if (!f || !lengths) return "";
  const { m, t } = ctx;
  const F = CHART_LOOK.funnel;
  const settle = MOTION.edgeAt + MOTION.chart.move;
  const out: string[] = [];
  const radius = partRadius(ctx.corner, F.radius);
  if (f.compact) return simpleFunnel(plan, f, ctx, unitLabel);
  const reader = readerParts();
  for (const gap of f.gaps) {
    const [a, b] = spanOf(gap.from, gap.to, MOTION.edgeAt, ctx);
    const [c, d] = spanOf(gap.from, gap.to, settle, ctx);
    const { link, label } = gap;
    if (reader) out.push(`<g${itemAttr("series", gap.item)}>`);
    out.push(
      `<path class="dg-ch-fl dg-a" d="M${r1(link.x)} ${r1(link.y1)}V${r1(link.y2)}" style="${m.vis(a, b)}"/>`,
      gapRect(gap.rect, a, b, itemAttr("gap", gap.item), ctx),
    );
    out.push(
      chartText(
        ctx,
        "dg-ch-fx",
        label.x,
        label.y,
        gap.text,
        CHART_TYPE.left,
        itemAttr("left", gap.item),
        { shown: [[c, d + MOTION.fade]], anchor: label.anchor, motion: m.vis(c, d) },
      ),
    );
    if (reader) out.push("</g>");
  }
  plan.items.forEach((item, i) => {
    const row = f.rows[i];
    if (!row || row.first < 0) return;
    const ratios = lengths.map((values) => (f.bar.w > 0 ? (values[i] ?? 0) / f.bar.w : 0));
    const [a] = spanOf(row.first, t.steps.length - 1, MOTION.edgeAt, ctx);
    if (reader) out.push(`<g${itemAttr("series", item.id)}>`);
    const finalSize = reader && (ctx.settled || ctx.pagePlayback);
    const w = finalSize ? (lengths.at(-1)?.[i] ?? 0) : f.bar.w;
    const style =
      reader && ctx.settled
        ? "transform:none"
        : reader && ctx.pagePlayback
          ? barWidthMotion(
              lengths.map((values) => values[i] ?? 0),
              ctx,
            )
          : barMotion(ratios, ctx);
    out.push(
      quantitySurface(
        `<rect class="dg-ch-bar dg-a" x="${r1(f.bar.x)}" y="${r1(row.y - F.h / 2)}" width="${r1(w)}" height="${F.h}" rx="${radius}"${itemAttr("bar", item.id)} style="${cs(item.color)};${style}"/>`,
        ctx,
      ),
      chartText(
        ctx,
        "dg-ch-fn",
        row.name.x,
        row.name.y,
        item.name,
        CHART_TYPE.stage,
        itemAttr("name", item.id),
        { shown: [[a, m.last + MOTION.fade]], motion: ctx.paper ? partInk(ctx, a) : m.vis(a) },
      ),
      ...stepTexts(
        row.counts,
        () => row.count,
        "dg-ch-fc",
        CHART_TYPE.count,
        itemAttr("value", item.id),
        ctx,
      ),
      ...stepTexts(
        row.rates,
        (text) => ({ x: row.rateEnd - textWidth(text, CHART_TYPE.share), y: row.count.y }),
        "dg-ch-fr",
        CHART_TYPE.share,
        itemAttr("rate", item.id),
        ctx,
      ),
    );
    if (reader) out.push("</g>");
  });
  const total = f.total;
  if (total) {
    const [a, b] = spanOf(total.step, total.step, settle, ctx);
    const shown = { shown: [[a, b + MOTION.fade]] as [number, number][], motion: m.vis(a, b) };
    const color = plan.items.find((item) => item.id === total.item)?.color ?? "green";
    const { bar } = total;
    out.push(
      `<g${reader ? itemAttr("series", total.item) : ""} style="${cs(color)}">`,
      chartText(
        ctx,
        "dg-ch-fn",
        total.name.x,
        total.name.y,
        total.name.text,
        CHART_TYPE.stage,
        ' data-chart-total="name"',
        shown,
      ),
      chartText(
        ctx,
        "dg-ch-ft",
        total.rate.x,
        total.rate.y,
        total.rate.text,
        CHART_TYPE.count,
        ' data-chart-total="rate"',
        shown,
      ),
      quantitySurface(
        `<rect class="dg-ch-fb dg-a" x="${r1(bar.x)}" y="${r1(bar.y)}" width="${r1(bar.w)}" height="${r1(bar.h)}" rx="${radius}" data-chart-total="bar" style="${m.vis(a, b)}"/>`,
        ctx,
      ),
      ...(reader ? [] : ["</g>"]),
    );
    if (total.rest) out.push(gapRect(total.rest, a, b, ' data-chart-total="rest"', ctx));
    for (const x of readerParts() ? [] : total.ticks)
      out.push(
        `<path class="dg-ch-fk dg-a" d="M${r1(x)} ${r1(bar.y + F.tickInset)}V${r1(bar.y + bar.h - F.tickInset)}" data-chart-total="tick" style="${m.vis(a, b)}"/>`,
      );
    if (total.left)
      out.push(
        chartText(
          ctx,
          "dg-ch-fx",
          total.left.x,
          total.left.y,
          total.left.text,
          CHART_TYPE.left,
          ' data-chart-total="left"',
          { ...shown, anchor: total.left.anchor },
        ),
      );
    if (reader) out.push("</g>");
  }
  return out.join("");
}

/** 2 点の間の長さ */
const apart = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(b.x - a.x, b.y - a.y);

/**
 * 折れ線の見た目 (#3802)。刻みの線と縦の軸の値と横の軸の名前と凡例は初めから出し、線は段ごとに前の段の点から新しい段の点へ伸ばす。
 * 点は線が着いた時に出し、最初の点は値を書いた段の始まりに出す。段ごとの値の字は線が着いてからその段の終わりまで出す。
 * 線の長さは描く点の座標を丸めた後に測り、`stroke-dasharray` の長さと伸ばす長さを、描いた線の長さに合わせる。
 * 止めて置く図は図の上の行に図の題を出す
 */
function line(plan: ChartPlan, ctx: Ctx): string {
  const l = plan.line;
  if (!l) return "";
  const { m } = ctx;
  const out: string[] = [];
  if (l.title && !ctx.titleOutside)
    out.push(
      chartText(
        ctx,
        "dg-ch-t",
        l.title.x,
        l.title.y,
        l.title.text,
        CHART_TYPE.title,
        ` data-chart-title="${esc(l.title.text)}"`,
      ),
    );
  const scale = l.ticks
    .flatMap((tick) => [
      `<path class="${tick.value === 0 ? "dg-ch-lb" : "dg-ch-lg"}" d="M${r1(l.grid.x1)} ${r1(tick.y)}H${r1(l.grid.x2)}" data-chart-grid="${tick.value}"/>`,
      chartText(
        ctx,
        "dg-ch-ly",
        tick.label.x,
        tick.label.y,
        tick.text,
        CHART_TYPE.value,
        ` data-chart-tick="${tick.value}"`,
      ),
    ])
    .join("");
  out.push(partReveal(ctx, "axis", scale, movesAt(ctx, 0), ctx.t.steps[0]?.end));
  l.labels.forEach((label, s) =>
    out.push(
      partReveal(
        ctx,
        "axis-label",
        chartText(
          ctx,
          "dg-ch-lx",
          label.x,
          label.y,
          label.text,
          CHART_TYPE.name,
          ` data-chart-x="${s}"`,
          { anchor: "middle" },
        ),
        movesAt(ctx, s),
        ctx.t.steps[s]?.end,
      ),
    ),
  );
  plan.items.forEach((item, i) => {
    const entry = l.legend[i];
    if (!entry) return;
    out.push(
      `<path class="dg-ch-lk" d="M${r1(entry.key.x1)} ${r1(entry.key.y)}H${r1(entry.key.x2)}"${itemAttr("key", item.id)} style="${cs(item.color)}"/>`,
      chartText(ctx, "dg-ch-n", entry.name.x, entry.name.y, item.name, CHART_TYPE.name, itemAttr("name", item.id)),
    );
  });
  const points: string[] = [];
  const texts: string[] = [];
  const look = currentDesign();
  const lineLook = look.composition?.chart;
  const unit = look.type?.unit ?? 1;
  const primary = readerParts()
    ? plan.items[0]?.declaredColor === "blue"
      ? plan.items[0]
      : undefined
    : (plan.items.find((item) => item.declaredColor === "blue") ?? plan.items[0]);
  plan.items.forEach((item, i) => {
    const series = l.series[i];
    if (!series) return;
    // 描く座標に丸めた点で線の長さを測る
    const placed = series.points.map((p) =>
      p ? { x: Number(r1(p.x)), y: Number(r1(p.y)) } : undefined,
    );
    let sum = 0;
    const drawn = placed.map((p, s) => {
      const before = placed[s - 1];
      if (p && before) sum += apart(before, p);
      return sum;
    });
    const length = Math.round(sum * 100) / 100;
    const d = placed
      .flatMap((p) => (p ? [p] : []))
      .map((p, k) => `${k === 0 ? "M" : "L"}${p.x} ${p.y}`)
      .join("");
    const reader = readerParts();
    const ink = reader
      ? item.declaredColor
        ? item.color
        : READER_LOOK.lineChart.colors[i % READER_LOOK.lineChart.colors.length]!
      : lineLook && item !== primary && !item.declaredColor
        ? "slate"
        : item.color;
    const weight = lineLook
      ? `;stroke-width:${(item === primary ? lineLook.primaryLine : lineLook.secondaryLine) / unit};stroke:${reader || item === primary || item.declaredColor ? "var(--ct)" : "var(--ink)"}`
      : "";
    if (lineLook) {
      const id = `dg-line-progress-${ctx.id}-${i}`;
      const first = movesAt(ctx, series.first);
      const last = Math.min(m.restoring, movesAt(ctx, placed.length - 1) + MOTION.chart.move);
      const width = (item === primary ? lineLook.primaryLine : lineLook.secondaryLine) / unit;
      const trace = `<path class="dg-a" d="${d}" fill="none" stroke="white" stroke-width="${r1(width * 3)}" stroke-dasharray="${length} ${length}" style="${lineMotion(drawn, length, ctx)}"/>`;
      const path = `<path class="dg-ch-ln" d="${d}"${itemAttr("line", item.id)} style="${cs(ink)}${weight}"/>`;
      out.push(
        paintReveal(
          ctx,
          id,
          path,
          [Math.min(first, last - 0.002), last],
          trace,
          undefined,
          ctx.pagePlayback ? 0 : undefined,
        ),
      );
    } else {
      out.push(
        `<path class="dg-ch-ln dg-a" d="${d}" stroke-dasharray="${length} ${length}"${itemAttr("line", item.id)} style="${cs(ink)};${lineMotion(drawn, length, ctx)}${weight}"/>`,
      );
    }
    placed.forEach((p, s) => {
      if (!p) return;
      const at = movesAt(ctx, s) + (s === series.first ? 0 : MOTION.chart.move);
      const visibility = lineLook
        ? numberVisible(ctx, Math.min(at, m.restoring), m.last)
        : m.vis(at);
      if (reader) {
        const r = READER_LOOK.lineChart.marker / unit;
        const meta = `${itemAttr("point", item.id)} data-chart-step="${s}" class="dg-a" style="${cs(ink)};fill:var(--ct);stroke:none;${visibility}"`;
        points.push(
          i % 3 === 1
            ? `<rect x="${p.x - r}" y="${p.y - r}" width="${2 * r}" height="${2 * r}"${meta}/>`
            : i % 3 === 2
              ? `<path d="M${p.x} ${p.y - r}L${p.x + r} ${p.y + r}H${p.x - r}Z"${meta}/>`
              : `<circle cx="${p.x}" cy="${p.y}" r="${r}"${meta}/>`,
        );
      } else
        points.push(
          `<circle class="dg-ch-lp dg-a" cx="${p.x}" cy="${p.y}" r="${lineLook ? look.composition!.quantity.marker / unit : CHART_LOOK.line.pointR}"${itemAttr("point", item.id)} data-chart-step="${s}" style="${cs(ink)};${visibility}"/>`,
        );
    });
    // 止めて置く図 (#3812) は、全ての段の値の字を最後の段まで出したままにする
    const shown = series.values.flatMap((value, s) => {
      if (!value) return [];
      const [at, span] = spanOf(s, s, MOTION.edgeAt + MOTION.chart.move, ctx);
      const endName = ctx.pagePlayback && value.name;
      const a = endName ? Math.min(m.restoring, at) : at;
      const b = ctx.figure || endName ? m.last : span;
      return [
        chartText(
          ctx,
          reader ? "dg-ch-lv dg-ch-series-value" : "dg-ch-lv",
          value.x,
          value.y + (!reader && value.name ? lineLook!.labelLead / unit : 0),
          reader && value.name ? value.name + "  " + value.text : value.text,
          CHART_TYPE.value,
          itemAttr("value", item.id),
          { shown: [[a, b + MOTION.fade]], motion: m.vis(a, b) },
        ),
      ];
    });
    for (const value of reader ? [] : series.values)
      if (value?.name) {
        const start = movesAt(ctx, series.values.length - 1) + MOTION.chart.move;
        shown.push(
          chartText(
            ctx,
            "dg-ch-n",
            value.x,
            value.y,
            value.name,
            CHART_TYPE.name,
            itemAttr("name", item.id),
            {
              motion: partInk(
                ctx,
                ctx.pagePlayback ? Math.min(m.restoring, start) : start,
                undefined,
                ctx.pagePlayback ? 0 : undefined,
              ),
              shown: [[start, m.last + MOTION.fade]],
            },
          ),
        );
      }
    texts.push(`<g style="${cs(ink)}">${shown.join("")}</g>`);
  });
  return out.join("") + points.join("") + texts.join("");
}

/**
 * 量の図を描く。段の番号の丸は描く所が描く。漏斗の見た目と点で数える見た目 (#3635) は段の名前を図に書かず、再生の部品の段の題が出す。
 * 折れ線の見た目 (#3802) は段の名前を横の軸の名前に書く。点で数える見た目は点で数える見た目の部品 (`render/dots.ts`) が描く
 */
export function drawChart(
  layout: ChartLayout,
  diagram: DiagramModel,
  ctx: Ctx,
): { base: string; css: string; stepTitleInside?: boolean } {
  const plan = layout.chart;
  if (ctx.paper) ctx = { ...ctx, quantityPigment: true };
  if (plan.history) {
    const unit = currentDesign().type?.unit ?? 1;
    const sizes = READER_LOOK.barHistory;
    const side = READER_LOOK.padding / unit;
    const caption = (text: string, x: number, y: number, attrs = "") =>
      chartText(ctx, "dg-ch-n", x, y + CHART_TYPE.name.size * 0.35, text, CHART_TYPE.name, attrs);
    const legend = plan.items
      .map((item, i) => {
        const x = plan.history![0]!.bars[i]!.x;
        return `<g ${itemAttr("series", item.id)} style="${quantityColor(item.color, ctx)}"><circle cx="${x}" cy="${side}" r="${sizes.barHeight / 5 / unit}" fill="var(--pigment)"/>${caption(item.name, x + sizes.barHeight / unit, side)}</g>`;
      })
      .join("");
    const rows = plan.history
      .map((stage, i) => {
        const start = ctx.t.steps[i]?.start ?? 0;
        const finished = Math.min(ctx.m.restoring, start + MOTION.chart.move);
        const time = caption(stage.title, side, stage.y);
        return (
          (ctx.pagePlayback ? partReveal(ctx, "history-time", time, start) : time) +
          stage.bars
            .map((bar, j) => {
              const item = plan.items[j]!;
              const surface =
                bar.w > 0
                  ? quantitySurface(
                      `<rect class="dg-ch-bar" x="${bar.x}" y="${bar.y}" width="${bar.w}" height="${bar.h}" rx="${partRadius(ctx.corner, CHART_LOOK.bar.radius)}"/>`,
                      ctx,
                    )
                  : "";
              const label =
                (plan.values[i]?.[j] ?? 0).toLocaleString("en-US") +
                (diagram.chart?.unitLabel ? " " + diagram.chart.unitLabel : "");
              const text = caption(label, bar.x + bar.w + sizes.barHeight / 3 / unit, stage.y);
              const shown = ctx.pagePlayback
                ? (surface
                    ? paintAcross(
                        ctx,
                        `dg-history-${ctx.id}-${i}-${j}`,
                        bar,
                        surface,
                        [start, finished],
                        false,
                        false,
                        undefined,
                        0,
                      )
                    : "") + partReveal(ctx, "history-amount", text, finished, undefined, 0)
                : surface + text;
              return `<g ${itemAttr("series", item.id)} style="${quantityColor(item.color, ctx)}">${shown}</g>`;
            })
            .join("")
        );
      })
      .join("");
    return { base: `<g class="dg-ch">${legend}${rows}</g>`, css: CHART_CSS };
  }
  if (plan.dotGrid)
    return {
      base: `<g class="dg-ch">${drawDotGrid(plan.dotGrid, ctx, diagram.chart?.unitLabel)}</g>`,
      css: CHART_CSS,
    };
  if (plan.waterfall)
    return {
      base: `<g class="dg-ch">${drawWaterfall(plan.waterfall, ctx, diagram.chart?.unitLabel)}</g>`,
      css:
        CHART_CSS +
        LINE_CSS +
        (ctx.paper
          ? `.dg-ch-water-value{font-size:${currentDesign().composition!.quantity.number / currentDesign().type!.unit}px;font-family:var(--sans);fill:var(--value-ink,var(--ink))}.dg-ch-water-axis{fill:none;stroke:var(--ink);stroke-width:${currentDesign().composition!.quantity.hairline / currentDesign().type!.unit}px}.dg-ch-water-floor{fill:none;stroke:${currentDesign().composition!.quantity.rule};stroke-width:${currentDesign().composition!.quantity.hairline / currentDesign().type!.unit}px}`
          : ""),
    };
  if (plan.dots) return { base: `<g class="dg-ch">${drawDots(plan.dots, ctx)}</g>`, css: DOTS_CSS };
  if (plan.line) {
    const design = currentDesign();
    const q = design.composition?.quantity;
    const unit = design.type?.unit ?? 1;
    const css = q
      ? `.dg-ch-lg.dg-ch-lg{stroke:${q.rule};stroke-opacity:1;stroke-width:${design.composition!.chart.gridStroke / unit}}.dg-ch-lb.dg-ch-lb{stroke:var(--ink)}.dg-ch-lp.dg-ch-lp{stroke:none}.dg-ch-lx.dg-ch-lx{font-size:${design.type!.edge / unit}px;fill:var(--ink)}.dg-ch-lv.dg-ch-lv{font-size:${design.type!.name / unit}px}.dg-ch-series-value.dg-ch-series-value{fill:var(--ct)}`
      : "";
    return { base: `<g class="dg-ch">${line(plan, ctx)}</g>`, css: CHART_CSS + LINE_CSS + css };
  }
  const single = ctx.paper && diagram.steps.length === 1 && !diagram.strip;
  const unitLabel = chartUnit(diagram.chart?.unitLabel ?? "");
  const body =
    plan.shape === "funnel"
      ? funnel(plan, ctx, unitLabel)
      : plan.shape === "bar"
        ? single
          ? handBars(plan, ctx, unitLabel)
          : bars(plan, ctx, unitLabel)
        : single
          ? handDonut(plan, ctx)
          : donut(plan, ctx);
  const setup = currentDesign();
  const unit = setup.type?.unit ?? 1;
  const handCss = ctx.paper
    ? [
        ".dg-ch-amount{font-weight:700;font-size:var(--dg-ch-amount);font-family:var(--sans);fill:var(--value-ink,var(--ink))}",
        ".dg-ch-unit{font-weight:400;font-size:var(--dg-ch-suffix);font-family:var(--sans);fill:var(--value-ink,var(--ink))}",
        `.dg-ch-focus-number{font-size:${CHART_LOOK.hand.focusNumber / unit}px;font-family:var(--sans);font-weight:700;fill:var(--ink)}`,
        `.dg-ch-focus-label{font-size:${setup.type!.note / unit}px;font-family:var(--sans);fill:var(--ink)}`,
        `.dg-ch-legend-dot{fill:color-mix(in srgb,color-mix(in srgb,var(--pigment) ${setup.composition!.quantity.alpha * 100}%,var(--bg)),${ctx.paints?.["quantity-hatch"] ?? "var(--ink)"} ${((setup.composition!.quantity.hatchAlpha * setup.composition!.quantity.hatchStroke) / setup.composition!.quantity.spacing) * 100}%)}`,
        `.dg-ch-bar-axis{fill:none;stroke:${ctx.paints?.["quantity-hatch"] ?? setup.composition!.quantity.barAxis};stroke-width:${setup.composition!.quantity.hairline / unit}}.dg-ch-funnel-link{fill:none;stroke:var(--ink);stroke-width:${setup.composition!.quantity.bandOutline / unit};stroke-linecap:round;stroke-linejoin:round}.dg-ch-fr.dg-ch-fr{fill:var(--ink);font-size:${setup.type!.edge / unit}px}`,
      ].join("")
    : "";
  const titles = plan.shape === "funnel" || ctx.paper ? "" : stepTitles(plan, diagram, ctx);
  return {
    base: `<g class="dg-ch">${body}${titles}</g>`,
    ...(ctx.paper && titles ? { stepTitleInside: true } : {}),
    css:
      handCss +
      (plan.shape === "funnel"
        ? CHART_CSS + FUNNEL_CSS
        : CHART_CSS +
          (ctx.paper
            ? ".dg-ch-major{fill:var(--ink);font:700 var(--dg-ch-major)/1 var(--sans)}"
            : "")),
  };
}
