/**
 * 手書き風の折れ線グラフ。
 *
 * ほかの図と同じく、色は閉じた形の中に塗り、線は墨で引く。線に色を付けると、この図だけが別の見た目になる。
 * 書かない欄と場所は `trendFrame` が決める。
 */
import {
  iconAt,
  linesAt,
  measured,
  type PartLayout,
  picture,
  type PicturePart,
  px,
} from "../../blocks/box/picture";
import type { Point } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { NotationLang } from "../../words";
import type { DiagramModel } from "../../schema";
import { standing } from "./reader-columns";
import { legendSwatch, patternOf, valueFace } from "./reader-values";
import { type TrendFrame, trendFrame, WRITTEN } from "./trend-frame";
import { curvePath, joinPath } from "./trend-path";
import { valueSeats } from "./trend-seat";

export function readerTrend(diagram: DiagramModel, lang: NotationLang): PartLayout {
  const R = READER_LOOK.trend;
  const F = trendFrame(diagram, lang);
  const chart = diagram.chart!;
  const { items, rows, colors, draws, marks, paths, last, lead, w, pad, top, y } = F;
  const own = (i: number) => ({ detailId: items[i]!.id, beat: i, role: colors[i]! });
  const plain = (i: number) => ({ ...valueFace(colors[i]), weight: R.edge });
  const fillPattern = (i: number) => patternOf(chart, items[i]!, F.second[i]);
  const labelPattern = (i: number) =>
    patternOf({ pattern: chart.pattern ?? "none" }, items[i]!, F.second[i]);
  const hatched = (i: number, pattern = fillPattern(i)) => ({
    ...plain(i),
    quantity: "face" as const,
    pattern,
  });
  const { parts, seam } = ground(F);

  // 面。大きな面から先に塗り、小さな面が前に来るようにする
  const total = (i: number) => rows.reduce((sum, row) => sum + row[i]!, 0);
  const areas = items.flatMap((_, i) => (draws[i] === "area" ? [i] : []));
  for (const i of areas.sort((a, b) => total(b) - total(a))) {
    const points = paths[i]!;
    const [from, to] = [points[0]![0], points[last]![0]];
    const floor = y(Math.max(0, F.low));
    const heights = [floor, ...points.map(([, at]) => at)];
    const [peak, foot] = [Math.min(...heights), Math.max(...heights)];
    parts.push({
      id: `area-${items[i]!.id}`,
      ...own(i),
      ...hatched(i),
      box: { x: from, y: peak, w: to - from, h: foot - peak },
      area: `M${from} ${floor}${curvePath(F.curve, points).replace("M", "L")}V${floor}Z`,
    });
  }
  for (const i of F.barred)
    paths[i]!.forEach(([cx, cy], k) => {
      const below = rows[k]![i]! < 0;
      const h = Math.max(px(R.least), Math.abs(cy - y(0)));
      const box = { x: cx - F.barW / 2, y: below ? y(0) : y(0) - h, w: F.barW, h };
      const area = standing(box, px(R.barRadius), below);
      parts.push({ id: `bar-${items[i]!.id}-${k}`, ...own(i), ...hatched(i), box, area });
    });
  const zero: Point[] = [
    [F.left, y(Math.max(0, F.low))],
    [F.right, y(Math.max(0, F.low))],
  ];
  parts.push({ id: "zero", beat: 0, wire: { points: zero, ink: true, width: R.edge } });

  // 太い帯は細い線を隠さないように先に、いちばん見せたい項目はほかの線の上に描く
  const rank = (i: number) => (draws[i] === "ribbon" ? 0 : 2) + Number(i === lead);
  const order = [...items.keys()].sort((a, b) => rank(a) - rank(b));
  const thick = (i: number) => px(i === lead ? R.ribbon : R.tape);
  for (const i of order) {
    const points = paths[i]!;
    const path = curvePath(F.curve, points);
    const wire = (id: string, look: Partial<NonNullable<PicturePart["wire"]>>) =>
      parts.push({
        id: `${id}-${items[i]!.id}`,
        ...own(i),
        wire: { points: [points[0]!, points[last]!], path, ...look },
      });
    // どの項目も地の端まで水平に進んでから名前へ曲がるので、線どうしが交わらない
    const [outX, outY] = F.exits[i]!;
    const reach = F.tagW
      ? `L${outX} ${outY}${joinPath([F.right, outY], [F.tagX, F.seats[i]!])}`
      : "";
    const inked = { ink: true, width: R.wire };
    if (draws[i] === "line" || draws[i] === "area") wire("line", { ...inked, path: path + reach });
    else if (reach) wire("reach", { ...inked, path: reach.replace("L", "M") });
    if (draws[i] !== "ribbon") continue;
    wire("rim", { width: thick(i), paint: "var(--ink)" });
    wire("band", {
      width: thick(i) - R.edge * 2,
      paint: colors[i] === "slate" ? "var(--picture-neutral)" : `var(--face-${colors[i]})`,
      pattern: fillPattern(i),
    });
  }

  // 点。近すぎる図は、触れ合わない間まで飛ばして打つ
  const dot = (i: number, k: number, r: number) => {
    const [cx, cy] = paths[i]![k]!;
    const half = px(r) * R.square;
    const part = { id: `dot-${items[i]!.id}-${k}`, ...own(i) };
    parts.push(
      F.second[i]
        ? {
            ...part,
            ...plain(i),
            radius: R.squareRadius,
            box: { x: cx - half, y: cy - half, w: half * 2, h: half * 2 },
          }
        : { ...part, dot: { x: cx, y: cy, r: px(r), ring: "ink" } },
    );
  };
  const skip = Math.ceil(px(R.apart) / F.pitch);
  for (const i of order)
    if (marks[i] === "dot" && draws[i] !== "bar")
      rows.forEach((_, k) => k % skip === 0 && dot(i, k, skip > 1 ? R.small : R.dot));

  // 値。線にも点にも先に置いた値にも当たらない所へ置く
  const seat = valueSeats({
    curve: F.curve,
    lines: paths.map((points, i) => (draws[i] === "bar" ? undefined : points)),
    halves: items.map((_, i) => (draws[i] === "ribbon" ? thick(i) / 2 : px(R.dot))),
    top: top - px(R.inset),
    foot: y(Math.max(0, F.low)),
  });
  const patches: PicturePart[] = [];
  const write = (i: number, k: number) => {
    const mark = marks[i] as "circle" | "box" | "text";
    const [cx, cy] = paths[i]![k]!;
    const value = F.text(rows[k]![i]!);
    const wide = Math.max(...rows.map((row) => measured(F.text(row[i]!), "name")));
    const halfH = px({ circle: R.circle, box: R.chip, text: R.text }[mark]) / 2;
    const halfW = {
      circle: Math.max(halfH, wide / 2 + px(R.circlePad)),
      box: wide / 2 + px(R.chipPad),
      text: measured(value, "name") / 2,
    }[mark];
    const lift = draws[i] === "ribbon" ? (thick(i) / 2) * R.ribbonLift : 0;
    const rises =
      draws[i] === "bar"
        ? R.barRise
        : { circle: R.circleRise, box: R.chipRise, text: R.textRise }[mark];
    const at = seat(i, [cx, cy], halfW, halfH, [
      ...(mark === "text" || draws[i] === "bar" ? [] : [0]),
      ...rises.map((rise) => px(rise) + lift),
    ]);
    const id = `${items[i]!.id}-${k}`;
    if (at !== undefined && at !== cy && mark !== "text")
      parts.push({
        id: `stem-${id}`,
        ...own(i),
        wire: {
          points: [
            [cx, cy],
            [cx, at],
          ],
          ink: true,
          width: R.edge,
        },
      });
    if (at !== cy && draws[i] !== "bar") dot(i, k, R.dot);
    if (at === undefined) return;
    const words = linesAt([value], cx, at, "name", "middle");
    const box = { x: cx - halfW, y: at - halfH, w: halfW * 2, h: halfH * 2 };
    if (mark !== "text") {
      const radius = mark === "circle" ? R.circle / 2 : R.radius;
      return void parts.push({ id: `value-${id}`, ...own(i), ...plain(i), radius, box, words });
    }
    // 目盛りの線が字に掛かる所だけ、線を隠す
    if (F.axis && F.ticks.some((tick) => tick && Math.abs(y(tick) - at) < halfH + px(R.touch)))
      patches.push({
        id: `patch-${id}`,
        beat: 0,
        tone: "paper",
        weight: 0,
        radius: 0,
        box: { ...box, x: box.x - px(R.touch), w: box.w + px(R.touch * 2) },
      });
    parts.push({ id: `value-${id}`, ...own(i), words });
  };
  for (const i of [...order].reverse())
    if (WRITTEN.includes(marks[i]!)) rows.forEach((_, k) => write(i, k));
  parts.splice(seam, 0, ...patches);

  if (F.tagW)
    items.forEach((item, i) => {
      const cy = F.seats[i]!;
      const boxed = F.tag === "box";
      const wide = boxed ? F.tagW : F.tagH;
      const glyph = iconAt(item, F.tagX + (boxed ? px(R.tagPad + R.iconAt) : wide / 2), cy);
      const from = F.tagX + (boxed ? px(R.tagPad) + F.iconW : wide + px(R.badgeGap));
      const first = linesAt([[...item.name][0]!], F.tagX + wide / 2, cy, "name", "middle");
      parts.push({
        id: item.id,
        ...own(i),
        ...(F.second[i] || chart.pattern !== undefined ? hatched(i, labelPattern(i)) : plain(i)),
        radius: boxed ? R.tagRadius : R.badge / 2,
        box: { x: F.tagX, y: cy - F.tagH / 2, w: wide, h: F.tagH },
        ...(glyph ? { glyph: { ...glyph, scale: boxed ? 1 : R.badgeScale } } : {}),
        words: boxed
          ? [
              ...linesAt([item.name], from, cy, "name"),
              ...linesAt([F.ends[i]!], F.tagX + wide - px(R.tagPad), cy, "name", "end"),
            ]
          : [
              ...linesAt([item.name], from, cy - px(R.badgeLine), "note"),
              ...linesAt([F.ends[i]!], from, cy + px(R.badgeLine), "name"),
              ...(glyph ? [] : first),
            ],
      });
    });
  return {
    ...picture(diagram, w, F.bottom + pad, parts, items.length + 1),
    ...(F.tag === "legend"
      ? {
          wireLegend: items.map((item, i) => ({
            label: item.name,
            swatch: legendSwatch(colors[i]),
            hatched: true as const,
            pattern: draws[i] === "line" ? labelPattern(i) : fillPattern(i),
          })),
        }
      : {}),
  };
}

/** 白い地、目盛り、時の名前。`seam` は、目盛りの線を隠す地を後から差し込む所 */
function ground(F: TrendFrame) {
  const R = READER_LOOK.trend;
  const { w, pad, top, bottom, left, right, pitch, between, titles } = F;
  const sheet = { beat: 0, tone: "paper", weight: 0, radius: R.radius } as const;
  const h = bottom - top;
  const parts: PicturePart[] = F.strips
    ? titles.map((_, k) => ({
        id: `strip-${k}`,
        ...sheet,
        box: { x: left + pitch * k, y: top, w: pitch - between, h },
      }))
    : [{ id: "sheet", ...sheet, box: { x: pad, y: top, w: w - pad * 2, h } }];
  if (F.strips && F.tagW)
    parts.push({
      id: "names",
      ...sheet,
      box: { x: right + between, y: top, w: w - pad - right - between, h },
    });
  if (F.axis)
    F.ticks.forEach((value, i) => {
      const at = F.y(value);
      const points: Point[] = [
        [left, at],
        [right, at],
      ];
      if (value)
        parts.push({ id: `tick-${i}`, beat: 0, wire: { points, quiet: true, width: R.rule } });
      const words = linesAt([F.tickText(value)], left - px(R.tickGap), at, "note", "end");
      parts.push({ id: `tick-text-${i}`, beat: 0, words });
    });
  const seam = parts.length;
  const widest = (style: "name" | "note") =>
    Math.max(...titles.map((title) => measured(title, style))) + px(R.clear);
  const style = widest("name") > pitch ? "note" : "name";
  const every = Math.ceil(widest(style) / pitch);
  titles.forEach((title, k) => {
    const words = linesAt([title], F.x(k), F.y1 + px(R.foot / 2), style, "middle");
    if (k % every === 0) parts.push({ id: `title-${k}`, beat: 0, words });
  });
  return { parts, seam };
}
