import {
  picture,
  pictureTop,
  px,
  measured,
  rowsOf,
  linesAt,
  type PicturePart,
} from "../../blocks/box/picture";
import { PICTURE } from "../../look/picture";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK, typography } from "../../look/typography";
import type { DiagramModel } from "../../schema";

export function layout(diagram: DiagramModel) {
  const S = PICTURE.scale,
    data = diagram.valueScale!;
  const reader = typography() === READER_LOOK.type;
  const margin = px(PICTURE.margin),
    top = pictureTop();
  const span = data.max - data.min;
  const positions = [
    ...new Set([data.min, data.max, ...data.bands.flatMap((b) => [b.from, b.to])]),
  ].sort((a, b) => a - b);
  const unit = data.unit ?? "";
  const readings = diagram.steps.flatMap((s) => s.events.filter((e) => e.type === "scale-reading"));
  const value = readings.at(-1)?.value;
  const inset = Math.max(
    px(S.inset),
    value === undefined ? 0 : measured(String(value) + unit, "large") / 2,
  );
  const inside = px(reader ? READER_LOOK.width : PICTURE.width) - 2 * (margin + inset);
  const plot = Math.max(
    inside,
    ...positions.slice(1).map((v, i) => {
      const prev = positions[i]!;
      return (
        ((Math.max(measured(String(v) + unit, "note"), measured(String(prev) + unit, "note")) +
          px(8)) *
          span) /
        (v - prev)
      );
    }),
  );
  const start = margin + inset,
    x = (v: number) => start + ((v - data.min) * plot) / span;
  const width = 2 * start + plot,
    y = top + px(S.top);
  const sorted = [...data.bands].sort((a, b) => a.from - b.from);
  const rows = sorted.map((b) =>
    rowsOf(b.name, reader ? "name" : "note", Math.max(px(20), x(b.to) - x(b.from) - px(8))),
  );
  const extra = px(18) * Math.max(0, ...rows.map((n) => n.length - 1));
  const parts: PicturePart[] = sorted.map((b, i) => ({
    id: `band-${i}`,
    ...(reader ? { detailId: b.name } : {}),
    beat: i,
    role: paintColorOf(b.color),
    tone: b.color ? "role" : "sand",
    quantity: reader ? undefined : "soft",
    box: { x: x(b.from), y, w: x(b.to) - x(b.from), h: px(S.height) },
    square: true,
  }));
  sorted.forEach((b, i) =>
    parts.push({
      id: `band-label-${i}`,
      ...(reader ? { detailId: b.name } : {}),
      beat: i,
      words: linesAt(
        rows[i]!,
        x((b.from + b.to) / 2),
        y + px(reader ? S.height / 2 : S.label) + (reader ? 0 : extra / 2),
        reader ? "name" : "note",
        "middle",
      ),
    }),
  );
  for (const [i, n] of positions.entries()) {
    const xx = x(n),
      beat = Math.max(
        0,
        sorted.findIndex((b) => b.from === n || b.to === n),
      );
    parts.push({
      id: `tick-${i}`,
      beat,
      wire: {
        points: [
          [xx, y + px(reader ? S.height : S.tick - 6) + (reader ? 0 : extra)],
          [xx, y + px(reader ? S.height + READER_LOOK.scale.tick : S.tick) + (reader ? 0 : extra)],
        ],
        ink: true,
        width: 2.5,
      },
    });
    parts.push({
      id: `boundary-${i}`,
      beat,
      words: [
        {
          text: String(n) + unit,
          x: xx,
          cy:
            y +
            px(reader ? S.height + READER_LOOK.scale.tick + READER_LOOK.scale.labelGap : S.number) +
            (reader ? 0 : extra),
          style: "note",
          align: "middle",
        },
      ],
    });
  }
  if (value !== undefined) {
    const current = x(value),
      beat = sorted.length;
    parts.push({
      id: "pointer",
      beat,
      slide: start - current,
      wire: {
        points: [
          [current, y - px(S.shaft)],
          [current, y],
        ],
        arrow: true,
        ink: true,
      },
      words: [
        {
          text: String(value) + unit,
          x: current,
          cy: top + px(24),
          style: "large",
          align: "middle",
          count: { to: value, unit },
        },
      ],
    });
  }
  return picture(
    diagram,
    width,
    y +
      px(reader ? S.height + READER_LOOK.padding + READER_LOOK.type.note : S.number + 19) +
      (reader ? 0 : extra) +
      margin,
    parts,
    sorted.length + (value !== undefined ? 1 : 0),
  );
}
