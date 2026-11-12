/**
 * 量の図 (`chart`、#3560) を描く部品。
 *
 * ドーナツは輪の地と項目ごとの弧と輪の真ん中の段の名前と凡例を、横棒は段の名前と項目ごとの名前と棒の地と棒と端の値を描く。
 * 漏斗の見た目 (#3621) は段の行と薄い棒を、流れの帯の見た目 (#3636) は左から並べた柱と、柱の間を流れる残った人の帯と下へ落ちる去った人の帯を描く。
 * 段の番号は描く所 (`render/draw.ts`) がほかの図の種類と同じく描く。
 * 弧と棒の動きと段ごとの字は、値のブロックの描き方 (`blocks/chart-set/draw.ts`) が段の時刻から組む。
 * 見た目の規則も量の図の SVG にだけ書き、ほかの図の SVG と最初に読む script に入れない。
 * 弧と棒と段ごとの字は、検査と読み上げの道具が引けるよう `data-chart-*` に項目の名札か段の名前を持つ。
 * この file は後から読む量の図の塊 (`kinds/chart.ts`) だけが読み、見本帳を開いた時に読む塊に入れない (#3248)。
 */
import { barName, chartText, itemAttr, legendRow } from "../blocks/chart-item/draw";
import { arcMotion, barMotion, runSpan, textRuns } from "../blocks/chart-set/draw";
import { barTrack, ringTrack } from "../blocks/chart-shape/draw";
import { cs } from "../blocks/color/draw";
import type { ChartLayout, ChartPlan } from "../kinds/chart/layout";
import type { Rect } from "../layout/scene";
import { textWidth } from "../layout/measure";
import { CHART_LOOK, CHART_TYPE } from "../look/chart";
import { DOTS_CSS, drawDots } from "./dots";
import { type ColorKey, EASE, MOTION, type TextStyle } from "../look/values";
import type { DiagramModel } from "../schema";
import type { Span } from "../timeline";
import { partRadius } from "./corner";
import type { Frame } from "./motion";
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

/**
 * 漏斗の見た目 (#3621) の形の見た目の規則。漏斗の見た目の SVG にだけ書き、ドーナツと横棒の SVG を今のまま保つ。
 * 去った分は薄い棒と点線の縁で、前の段から下ろす線は点線で描く。薄い棒は右端を軸に伸びる
 */
const FUNNEL_SHAPE_CSS = [
  `.dg-ch-fg{fill:var(--c-rose);fill-opacity:${CHART_LOOK.funnel.gapFill};transform-box:fill-box;transform-origin:100% 50%}`,
  `.dg-ch-fe{fill:none;stroke:var(--c-rose);stroke-opacity:${CHART_LOOK.funnel.gapEdge};stroke-width:${CHART_LOOK.funnel.edge};stroke-dasharray:${CHART_LOOK.funnel.dash} ${CHART_LOOK.funnel.dash}}`,
  `.dg-ch-fl{fill:none;stroke:var(--line);stroke-width:${CHART_LOOK.funnel.edge};stroke-dasharray:${CHART_LOOK.funnel.linkDash} ${CHART_LOOK.funnel.dash}}`,
  `.dg-ch-fk{stroke:var(--c-rose);stroke-opacity:${CHART_LOOK.funnel.tickOpacity};stroke-width:${CHART_LOOK.funnel.tick}}`,
  ".dg-ch-fb{fill:var(--c)}",
].join("");

/** 漏斗の見た目と流れの帯の見た目 (#3636) が共に使う字の見た目の規則。段の名前、段の数、前の段に対する割合、去った数、最後の段の割合 */
const SHRINK_TEXT_CSS = [
  `.dg-ch-fn{${font(CHART_TYPE.stage)};fill:var(--ink)}`,
  `.dg-ch-fc{${font(CHART_TYPE.count)};fill:var(--ink)}`,
  `.dg-ch-fr{${font(CHART_TYPE.share)};fill:var(--mute)}`,
  `.dg-ch-fx{${font(CHART_TYPE.left)};fill:var(--t-rose)}`,
  `.dg-ch-ft{${font(CHART_TYPE.count)};fill:var(--ct)}`,
].join("");

const FUNNEL_CSS = FUNNEL_SHAPE_CSS + SHRINK_TEXT_CSS;

/**
 * 流れの帯の見た目 (#3636) の見た目の規則。流れの帯の見た目の SVG にだけ書く。
 * 柱は真ん中を軸に縦に縮め、残った人の帯は項目の色で、去った人の帯と落ちる丸は去った数と同じ色で塗る。帯の地の濃さは段ごとに動きが決める。
 * 前の項目に対する割合は項目の色の字で、帯の上の札は地を塗って項目の色の縁で囲む
 */
const STREAM_CSS = [
  ".dg-ch-sc{fill:var(--c);transform-box:fill-box;transform-origin:50% 50%}",
  ".dg-ch-sb{fill:var(--c)}",
  ".dg-ch-sl{fill:var(--c-rose)}",
  `.dg-ch-sk{fill:var(--surf);stroke:var(--c);stroke-width:${CHART_LOOK.stream.chip.edge}}`,
  `.dg-ch-sr{${font(CHART_TYPE.share)};fill:var(--ct)}`,
].join("") + SHRINK_TEXT_CSS;

/**
 * 段ごとの段の名前。同じ名前が続く段は 1 つの字にまとめる。
 * ドーナツの名前は輪の真ん中に折り返さず描くので、輪の線の内側の縁の円を記録に残し、崩れの検査が収まるかを見る
 */
function stepTitles(plan: ChartPlan, diagram: DiagramModel, ctx: Ctx): string {
  const { m } = ctx;
  const { ring } = plan;
  const inside = ring ? { ring: { cx: ring.cx, cy: ring.cy, r: ring.r - ring.width / 2 } } : {};
  return textRuns(diagram.steps.map((step) => step.title))
    .map((run) => {
      const [a, b] = runSpan(run, 0, ctx);
      const attr = ` data-chart-title="${esc(run.text)}"`;
      return chartText(ctx, "dg-ch-t", plan.title.x, plan.title.y, run.text, CHART_TYPE.title, attr, { shown: [[a, b + MOTION.fade]], anchor: plan.title.anchor, motion: m.vis(a, b), ...inside });
    })
    .join("");
}

/** ドーナツの輪と弧と凡例。凡例の割合は段ごとに、値を段の合計で割って整数に丸めた百分率 */
function donut(plan: ChartPlan, ctx: Ctx): string {
  const { ring, arcs, legend } = plan;
  if (!ring || !arcs || !legend) return "";
  const { m } = ctx;
  const out: string[] = [ringTrack(ring)];
  const rotate = `rotate(-90 ${r1(ring.cx)} ${r1(ring.cy)})`;
  plan.items.forEach((item, i) => {
    const motion = arcMotion(
      arcs.map((row) => row[i] ?? { start: 0, sweep: 0 }),
      ring.r,
      ctx,
    );
    out.push(`<circle class="dg-ch-arc dg-a" cx="${r1(ring.cx)}" cy="${r1(ring.cy)}" r="${r1(ring.r)}" transform="${rotate}"${itemAttr("arc", item.id)} style="${cs(item.color)};${motion}"/>`);
  });
  plan.items.forEach((item, i) => {
    const row = legend[i];
    if (!row) return;
    out.push(legendRow(row, item, ctx));
    const shares = plan.values.map((values) => {
      const total = values.reduce((a, b) => a + b, 0);
      return `${total > 0 ? Math.round(((values[i] ?? 0) / total) * 100) : 0}%`;
    });
    for (const run of textRuns(shares)) {
      const [a, b] = runSpan(run, MOTION.edgeAt, ctx);
      out.push(chartText(ctx, "dg-ch-s", row.share.x, row.share.y, run.text, CHART_TYPE.share, itemAttr("share", item.id), { shown: [[a, b + MOTION.fade]], motion: m.vis(a, b) }));
    }
  });
  return out.join("");
}

/** 横棒の名前と地と棒と端の値。値は棒が動き終えてから、棒の端の右に出す */
function bars(plan: ChartPlan, ctx: Ctx): string {
  const { bars: rows, lengths } = plan;
  if (!rows || !lengths) return "";
  const { m } = ctx;
  const B = CHART_LOOK.bar;
  const drop = CHART_TYPE.value.size * B.textDrop;
  const out: string[] = [];
  plan.items.forEach((item, i) => {
    const row = rows[i];
    if (!row) return;
    const { track } = row;
    out.push(barName(row, item, ctx), barTrack(row, ctx));
    const ratios = lengths.map((row) => (track.w > 0 ? (row[i] ?? 0) / track.w : 0));
    out.push(
      `<rect class="dg-ch-bar dg-a" x="${r1(track.x)}" y="${r1(track.y)}" width="${r1(track.w)}" height="${r1(track.h)}" rx="${partRadius(ctx.corner, B.radius)}"${itemAttr("bar", item.id)} style="${cs(item.color)};${barMotion(ratios, ctx)}"/>`,
    );
    // 値の無い段は値の字を出さない。同じ値が続く段は 1 つの字にまとめる
    const texts = plan.values.map((values) => ((values[i] ?? 0) > 0 ? String(values[i]) : undefined));
    for (const run of textRuns(texts)) {
      const [a, b] = runSpan(run, MOTION.edgeAt + MOTION.chart.move, ctx);
      const x = track.x + (lengths[run.from]?.[i] ?? 0) + B.valueGap;
      out.push(chartText(ctx, "dg-ch-v", x, track.y + track.h / 2 + drop, run.text, CHART_TYPE.value, itemAttr("value", item.id), { shown: [[a, b + MOTION.fade]], motion: m.vis(a, b) }));
    }
  });
  return out.join("");
}

/** 段の `from` から `to` までの字が見えている間の、出る時刻と消える時刻。`appear` は段の始まりから出るまで */
const spanOf = (from: number, to: number, appear: number, ctx: Ctx): [number, number] => runSpan({ from, to, text: "" }, appear, ctx);

/** 段ごとの字 `texts` を、同じ字が続く段ごとに 1 つの字にして、棒が動き終えてから出す。`anchor` は字の横の揃え方 */
function stepTexts(texts: (string | undefined)[], at: (text: string) => { x: number; y: number }, cls: string, style: TextStyle, attr: string, ctx: Ctx, anchor?: "middle"): string[] {
  const settle = MOTION.edgeAt + MOTION.chart.move;
  return textRuns(texts).map((run) => {
    const [a, b] = runSpan(run, settle, ctx);
    const { x, y } = at(run.text);
    return chartText(ctx, cls, x, y, run.text, style, attr, { shown: [[a, b + MOTION.fade]], motion: ctx.m.vis(a, b), ...(anchor ? { anchor } : {}) });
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
function funnel(plan: ChartPlan, ctx: Ctx): string {
  const { funnel: f, lengths } = plan;
  if (!f || !lengths) return "";
  const { m, t } = ctx;
  const F = CHART_LOOK.funnel;
  const settle = MOTION.edgeAt + MOTION.chart.move;
  const out: string[] = [];
  const radius = partRadius(ctx.corner, F.radius);
  for (const gap of f.gaps) {
    const [a, b] = spanOf(gap.from, gap.to, MOTION.edgeAt, ctx);
    const [c, d] = spanOf(gap.from, gap.to, settle, ctx);
    const { link, label } = gap;
    out.push(`<path class="dg-ch-fl dg-a" d="M${r1(link.x)} ${r1(link.y1)}V${r1(link.y2)}" style="${m.vis(a, b)}"/>`, gapRect(gap.rect, a, b, itemAttr("gap", gap.item), ctx));
    out.push(chartText(ctx, "dg-ch-fx", label.x, label.y, gap.text, CHART_TYPE.left, itemAttr("left", gap.item), { shown: [[c, d + MOTION.fade]], anchor: label.anchor, motion: m.vis(c, d) }));
  }
  plan.items.forEach((item, i) => {
    const row = f.rows[i];
    if (!row || row.first < 0) return;
    const ratios = lengths.map((values) => (f.bar.w > 0 ? (values[i] ?? 0) / f.bar.w : 0));
    const [a] = spanOf(row.first, t.steps.length - 1, MOTION.edgeAt, ctx);
    out.push(
      `<rect class="dg-ch-bar dg-a" x="${r1(f.bar.x)}" y="${r1(row.y - F.h / 2)}" width="${r1(f.bar.w)}" height="${F.h}" rx="${radius}"${itemAttr("bar", item.id)} style="${cs(item.color)};${barMotion(ratios, ctx)}"/>`,
      chartText(ctx, "dg-ch-fn", row.name.x, row.name.y, item.name, CHART_TYPE.stage, itemAttr("name", item.id), { shown: [[a, m.last + MOTION.fade]], motion: m.vis(a) }),
      ...stepTexts(row.counts, () => row.count, "dg-ch-fc", CHART_TYPE.count, itemAttr("value", item.id), ctx),
      ...stepTexts(row.rates, (text) => ({ x: row.rateEnd - textWidth(text, CHART_TYPE.share), y: row.count.y }), "dg-ch-fr", CHART_TYPE.share, itemAttr("rate", item.id), ctx),
    );
  });
  const total = f.total;
  if (total) {
    const [a, b] = spanOf(total.step, total.step, settle, ctx);
    const shown = { shown: [[a, b + MOTION.fade]] as [number, number][], motion: m.vis(a, b) };
    const color = plan.items.find((item) => item.id === total.item)?.color ?? "green";
    const { bar } = total;
    out.push(
      `<g style="${cs(color)}">`,
      chartText(ctx, "dg-ch-fn", total.name.x, total.name.y, total.name.text, CHART_TYPE.stage, ' data-chart-total="name"', shown),
      chartText(ctx, "dg-ch-ft", total.rate.x, total.rate.y, total.rate.text, CHART_TYPE.count, ' data-chart-total="rate"', shown),
      `<rect class="dg-ch-fb dg-a" x="${r1(bar.x)}" y="${r1(bar.y)}" width="${r1(bar.w)}" height="${r1(bar.h)}" rx="${radius}" data-chart-total="bar" style="${m.vis(a, b)}"/>`,
      "</g>",
    );
    if (total.rest) out.push(gapRect(total.rest, a, b, ' data-chart-total="rest"', ctx));
    for (const x of total.ticks) out.push(`<path class="dg-ch-fk dg-a" d="M${r1(x)} ${r1(bar.y + F.tickInset)}V${r1(bar.y + bar.h - F.tickInset)}" data-chart-total="tick" style="${m.vis(a, b)}"/>`);
    if (total.left) out.push(chartText(ctx, "dg-ch-fx", total.left.x, total.left.y, total.left.text, CHART_TYPE.left, ' data-chart-total="left"', { ...shown, anchor: total.left.anchor }));
  }
  return out.join("");
}

/**
 * 帯の動き。`a` で出て `b` から消える。出た段の間は地を濃く (`hot`) 塗り、`lit` を渡すとその時刻から薄く (`lit`) する。
 * 地の濃さも濃さと同じく 1 周の始まりと終わりに書き、繰り返す前に濃い地へ戻す
 */
function bandMotion(a: number, b: number, lit: number | undefined, ctx: Ctx): string {
  const { m } = ctx;
  const S = CHART_LOOK.stream;
  const f = MOTION.fade;
  const frames: Frame[] = [
    [0, { opacity: 0, "fill-opacity": S.hot }],
    [a, { opacity: 0, "fill-opacity": S.hot }, EASE.out],
    [a + f, { opacity: 1 }],
    [b, { opacity: 1 }, EASE.inOut],
    [Math.min(b + f, m.total), { opacity: 0, "fill-opacity": lit === undefined ? S.hot : S.lit }],
    [m.total, { opacity: 0, "fill-opacity": S.hot }],
  ];
  if (lit !== undefined) frames.push([lit, { "fill-opacity": S.hot }, EASE.inOut], [lit + f, { "fill-opacity": S.lit }]);
  return m.kf(frames);
}

/** 落ちる丸の塊の動き。`a` から `fall` 秒で `route` を辿って落ち、落ちる先の手前で止まって `b` まで見え、消える。辿る速さは真ん中で速く、端で緩める */
function dropMotion(route: [number, number][], a: number, b: number, ctx: Ctx): string {
  const { m } = ctx;
  const D = CHART_LOOK.stream.drop;
  // 最初の点から辿った長さ
  const lengths: number[] = [];
  route.forEach(([x, y], j) => {
    const [px, py] = route[j - 1] ?? [x, y];
    lengths.push((lengths[j - 1] ?? 0) + Math.hypot(x - px, y - py));
  });
  const whole = lengths.at(-1) || 1;
  // 辿った長さの割合 `part` に着く時刻の割合。前半は加速し、後半は減速する緩急の逆
  const when = (part: number): number => (part < 0.5 ? Math.sqrt(part / 2) : 1 - Math.sqrt((1 - part) / 2));
  const [x0, y0] = route[0] ?? [0, 0];
  const [x1, y1] = route.at(-1) ?? [x0, y0];
  const points = route.map(([x, y], j): [number, number, number] => [a + D.fall * when((lengths[j] ?? 0) / whole), x, y]);
  return m.move([[0, x0, y0], ...points, [m.total, x1, y1]], m.blink(a, b, MOTION.fade));
}

/** 去った人の帯を落ちる丸。丸の塊の幅を帯の太さ `thick` の `fit` の割合までに縮め、それが `cluster` に届かない細い帯は丸 1 つにする */
function dropBody(thick: number): string {
  const D = CHART_LOOK.stream.drop;
  // 丸の大きさは切り捨てて丸め、丸めで帯より太くしない
  const floor3 = (v: number): number => Math.floor(v * 1000) / 1000;
  const room = D.fit * thick;
  if (room < D.cluster) return `<circle r="${floor3(room / 2)}"/>`;
  const k = Math.min(1, room / D.size);
  return D.dots.map((d) => `<circle cx="${floor3(d.x * k)}" cy="${floor3(d.y * k)}" r="${floor3(d.r * k)}" fill-opacity="${d.o}"/>`).join("");
}

/**
 * 流れの帯の見た目 (#3636)。項目ごとに、値を書いた段から柱の上の名前と柱を出し、柱が動き終えてから段の数と前の項目に対する割合を出す。
 * 前の柱から流れ込む帯は、段の始まりに残った人の帯と去った人の帯を出し、去った人の帯を丸の塊が落ちる。帯が動き終えてから去った数と、帯の上の割合の札を出す。
 * 帯は出た段の間は濃く、次の段から薄く塗る。最後の段は、最初の項目のうち最後の項目まで残った割合の札を出す
 */
function stream(plan: ChartPlan, ctx: Ctx): string {
  const s = plan.stream;
  if (!s) return "";
  const { m, t } = ctx;
  const S = CHART_LOOK.stream;
  const settle = MOTION.edgeAt + MOTION.chart.move;
  const lastStep = t.steps.length - 1;
  const colorOf = (id: string): ColorKey => plan.items.find((item) => item.id === id)?.color ?? "slate";
  const leaves: string[] = [];
  const stays: string[] = [];
  const drops: string[] = [];
  const texts: string[] = [];
  for (const flow of s.flows) {
    const [a, b] = spanOf(flow.from, flow.to, MOTION.edgeAt, ctx);
    const [c, d] = spanOf(flow.from, flow.to, settle, ctx);
    const lit = flow.to > flow.from ? (t.steps[flow.from] as Span).end : undefined;
    const color = colorOf(flow.item);
    if (flow.stay) stays.push(`<path class="dg-ch-sb dg-a" d="${flow.stay}"${itemAttr("stay", flow.item)} style="${cs(color)};${bandMotion(a, b, lit, ctx)}"/>`);
    const { leave, chip } = flow;
    if (leave) {
      leaves.push(`<path class="dg-ch-sl dg-a" d="${leave.d}"${itemAttr("leave", flow.item)} style="${bandMotion(a, b, lit, ctx)}"/>`);
      const [e, g] = spanOf(flow.from, flow.from, MOTION.edgeAt + MOTION.fade, ctx);
      drops.push(`<g class="dg-ch-sl dg-a"${itemAttr("drop", flow.item)} style="${dropMotion(leave.route, e, g, ctx)}">${dropBody(leave.thick)}</g>`);
      for (const line of leave.lines) texts.push(chartText(ctx, "dg-ch-fx", line.x, line.y, line.text, CHART_TYPE.left, itemAttr("left", flow.item), { shown: [[c, d + MOTION.fade]], anchor: "middle", motion: m.vis(c, d) }));
    }
    if (chip) {
      const { rect } = chip;
      texts.push(
        `<g style="${cs(color)}"><rect class="dg-ch-sk dg-a" x="${r1(rect.x)}" y="${r1(rect.y)}" width="${r1(rect.w)}" height="${r1(rect.h)}" rx="${partRadius(ctx.corner, rect.h / 2)}" style="${m.vis(c, d)}"/>`,
        chartText(ctx, "dg-ch-sr", chip.text.x, chip.text.y, chip.text.text, CHART_TYPE.share, itemAttr("rate", flow.item), { shown: [[c, d + MOTION.fade]], anchor: "middle", motion: m.vis(c, d) }),
        "</g>",
      );
    }
  }
  const columns = s.columns.map((column, i) => {
    const item = plan.items[i];
    if (!item || column.first < 0) return "";
    const { rect } = column;
    const ratios = plan.values.map((values) => (s.most > 0 ? (values[i] ?? 0) / s.most : 0));
    const [a] = spanOf(column.first, lastStep, MOTION.edgeAt, ctx);
    texts.push(
      ...column.names.map((name) => chartText(ctx, "dg-ch-fn", name.x, name.y, name.text, CHART_TYPE.stage, itemAttr("name", item.id), { shown: [[a, m.last + MOTION.fade]], anchor: "middle", motion: m.vis(a) })),
      ...stepTexts(column.counts, () => column.count, "dg-ch-fc", CHART_TYPE.count, itemAttr("value", item.id), ctx, "middle"),
    );
    const { rate, rates } = column;
    if (rate && rates) texts.push(`<g style="${cs(item.color)}">`, ...stepTexts(rates, () => rate, "dg-ch-sr", CHART_TYPE.share, itemAttr("rate", item.id), ctx, "middle"), "</g>");
    return `<rect class="dg-ch-sc dg-a" x="${r1(rect.x)}" y="${r1(rect.y)}" width="${r1(rect.w)}" height="${r1(rect.h)}" rx="${partRadius(ctx.corner, S.radius)}"${itemAttr("column", item.id)} style="${cs(item.color)};${barMotion(ratios, ctx, "Y")}"/>`;
  });
  const total = s.total;
  if (total) {
    const [a, b] = spanOf(total.step, total.step, settle, ctx);
    const shown = { shown: [[a, b + MOTION.fade]] as [number, number][], motion: m.vis(a, b) };
    const { chip } = total;
    texts.push(
      `<g style="${cs(colorOf(total.item))}">`,
      `<rect class="dg-ch-sk dg-a" x="${r1(chip.x)}" y="${r1(chip.y)}" width="${r1(chip.w)}" height="${r1(chip.h)}" rx="${partRadius(ctx.corner, chip.h / 2)}" data-chart-total="chip" style="${m.vis(a, b)}"/>`,
      chartText(ctx, "dg-ch-fn", total.name.x, total.name.y, total.name.text, CHART_TYPE.stage, ' data-chart-total="name"', shown),
      chartText(ctx, "dg-ch-ft", total.rate.x, total.rate.y, total.rate.text, CHART_TYPE.count, ' data-chart-total="rate"', shown),
      "</g>",
    );
  }
  return [...leaves, ...stays, ...columns, ...drops, ...texts].join("");
}

/**
 * 量の図を描く。段の番号の丸は描く所が描く。漏斗の見た目と流れの帯の見た目 (#3636) と点で数える見た目 (#3635) は段の名前を図に書かず、再生の部品の段の題が出す。
 * 点で数える見た目は点で数える見た目の部品 (`render/dots.ts`) が描く
 */
export function drawChart(layout: ChartLayout, diagram: DiagramModel, ctx: Ctx): { base: string; css: string } {
  const plan = layout.chart;
  if (plan.dots) return { base: `<g class="dg-ch">${drawDots(plan.dots, ctx)}</g>`, css: DOTS_CSS };
  if (plan.stream) return { base: `<g class="dg-ch">${stream(plan, ctx)}</g>`, css: STREAM_CSS };
  const body = plan.shape === "funnel" ? funnel(plan, ctx) : plan.shape === "bar" ? bars(plan, ctx) : donut(plan, ctx);
  const titles = plan.shape === "funnel" ? "" : stepTitles(plan, diagram, ctx);
  return { base: `<g class="dg-ch">${body}${titles}</g>`, css: plan.shape === "funnel" ? CHART_CSS + FUNNEL_CSS : CHART_CSS };
}
