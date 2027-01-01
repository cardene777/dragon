/**
 * 手書き風のゲージ図。
 *
 * 白い紙の上に、値の範囲を1本の帯にして区切りごとに色で塗り、今の値を上から矢印で指す。
 * 今の値が入る区切りだけ縁を太くする。名前が入らない細い区切りは、右上の見分け方へ名前を出す。
 */
import {
  linesAt,
  measured,
  type PartLayout,
  picture,
  type PicturePart,
  pictureTop,
  px,
  rowsOf,
} from "../box/picture";
import { chartUnit } from "../chart-set/unit";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";

export function readerScale(diagram: DiagramModel): PartLayout {
  const R = READER_LOOK.gauge;
  const P = READER_LOOK.parts.box;
  const data = diagram.valueScale!;
  const unit = chartUnit(data.unit ?? "");
  const said = (value: number) =>
    value.toLocaleString("en-US", { maximumFractionDigits: 6 }) + unit;
  const value = diagram.steps
    .flatMap((step) => step.events.filter((event) => event.type === "scale-reading"))
    .at(-1)?.value;
  const bands = [...data.bands].sort((a, b) => a.from - b.from);
  const marks = [
    ...new Set([data.min, data.max, ...bands.flatMap((band) => [band.from, band.to])]),
  ].sort((a, b) => a - b);

  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const side = Math.max(
    px(R.inset),
    measured(said(data.min), "name") / 2 + px(R.clear),
    measured(said(data.max), "name") / 2 + px(R.clear),
  );
  const left = pad + side;
  const right = w - pad - side;
  const x = (at: number) => left + ((at - data.min) / (data.max - data.min || 1)) * (right - left);

  const cells = bands.map((band) => {
    const from = x(band.from) + (band.from === data.min ? 0 : px(R.gap / 2));
    const to = x(band.to) - (band.to === data.max ? 0 : px(R.gap / 2));
    const lines = rowsOf(band.name, "name", to - from - px(R.clear));
    const fits = to - from >= px(R.least) && lines.length <= R.lines;
    return { band, from, to, lines, fits };
  });
  const bandH = px(
    R.band +
      (Math.max(1, ...cells.map(({ fits, lines }) => (fits ? lines.length : 1))) - 1) * R.line,
  );
  const y = top + px(value === undefined ? R.bare : R.head);
  const holds = ({ band }: (typeof cells)[number]) =>
    value !== undefined &&
    value >= band.from &&
    (value < band.to || (band.to === data.max && value === band.to));

  // 値の字が隣と重なる所は、1段下げて書く
  let edge = -Infinity;
  let lowered = false;
  const levels = marks.map((mark) => {
    const half = measured(said(mark), "name") / 2;
    lowered = x(mark) - half < edge + px(R.clear) && !lowered;
    edge = Math.max(edge, x(mark) + half);
    return lowered ? 1 : 0;
  });
  const bottom = y + bandH + px(R.foot + Math.max(0, ...levels) * R.line);

  const parts: PicturePart[] = [
    {
      id: "panel",
      beat: 0,
      tone: "paper",
      weight: 0,
      radius: READER_LOOK.waterfall.radius,
      box: { x: pad, y: top, w: w - pad * 2, h: bottom - top },
    },
  ];
  cells.forEach((cell, i) => {
    const { band, from, to, lines, fits } = cell;
    const role = paintColorOf(band.color);
    parts.push({
      id: "band-" + i,
      detailId: band.name,
      beat: i,
      ...(role ? { role, tone: "role" as const } : { tone: "sand" as const }),
      rim: "ink",
      weight: holds(cell) ? P.focus : P.stroke,
      radius: R.radius,
      box: { x: from, y, w: to - from, h: bandH },
      words: fits ? linesAt(lines, (from + to) / 2, y + bandH / 2, "name", "middle") : [],
    });
  });
  marks.forEach((mark, i) => {
    const beat = Math.max(
      0,
      bands.findIndex((band) => band.from === mark || band.to === mark),
    );
    const level = px(levels[i]! * R.line);
    parts.push({
      id: "tick-" + i,
      beat,
      wire: {
        points: [
          [x(mark), y + bandH + px(R.gap / 2)],
          [x(mark), y + bandH + px(R.tick) + level],
        ],
        ink: true,
        width: P.stroke,
      },
    });
    parts.push({
      id: "mark-" + i,
      beat,
      words: linesAt([said(mark)], x(mark), y + bandH + px(R.label) + level, "name", "middle"),
    });
  });
  if (value !== undefined) {
    const at = Math.min(right, Math.max(left, x(value)));
    const half = measured(said(value), "large") / 2;
    const room = px(R.clear);
    parts.push({
      id: "pointer",
      ...(cells.some(holds) ? { detailId: cells.find(holds)!.band.name } : {}),
      beat: bands.length,
      slide: left - at,
      wire: {
        points: [
          [at, y - px(R.shaft)],
          [at, y],
        ],
        arrow: true,
        ink: true,
      },
      words: [
        {
          text: said(value),
          x: Math.min(w - pad - room - half, Math.max(pad + room + half, at)),
          cy: top + px(R.value),
          style: "large",
          align: "middle",
          count: { to: value, unit },
        },
      ],
    });
  }
  const outside = cells.filter(({ fits }) => !fits);
  return {
    ...picture(diagram, w, bottom + pad, parts, bands.length + (value === undefined ? 0 : 1)),
    ...(outside.length
      ? {
          wireLegend: outside.map(({ band }) => ({
            label: band.name,
            swatch: paintColorOf(band.color) ?? ("sand" as const),
          })),
        }
      : {}),
  };
}
