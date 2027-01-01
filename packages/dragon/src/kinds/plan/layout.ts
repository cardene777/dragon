import { dateAt, displayDate, displayMonth } from "../../blocks/scale/calendar";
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
import { readerSchedule } from "../../blocks/task/reader-layout";
import type { DiagramModel } from "../../schema";
import { DEFAULT_LANG, type NotationLang } from "../../words";

export function layout(diagram: DiagramModel, lang: NotationLang = DEFAULT_LANG) {
  if (typography() === READER_LOOK.type) return readerSchedule(diagram, lang);
  const S = PICTURE.plan,
    scale = diagram.time!.scale;
  const parts: PicturePart[] = [];
  const start = scale.calendar!;
  const tasks = diagram.time!.tasks ?? [],
    points = diagram.time!.points ?? [];
  const today = diagram.steps.flatMap((s) => s.events.filter((e) => e.type === "now")).at(-1);
  const margin = px(PICTURE.margin),
    top = pictureTop(),
    y0 = top + px(S.head);
  const label = px(S.label),
    x0 = margin + label;
  const last = dateAt(start, scale.count - 1);
  const months =
    (Number(last.slice(0, 4)) - Number(start.slice(0, 4))) * 12 +
    Number(last.slice(5, 7)) -
    Number(start.slice(5, 7)) +
    1;
  const width = Math.max(px(PICTURE.width), x0 + px(Math.min(18, months) * S.monthSpace) + margin);
  const plot = width - margin - x0 - px(S.right);
  const x = (i: number) => x0 + (plot * i) / (scale.count - 1);
  const rows = [
    ...tasks.map((t) => ({
      id: t.id,
      name: t.name,
      from: t.from,
      to: t.to,
      color: paintColorOf(t.color),
    })),
    ...points.map((t) => ({
      id: t.id,
      name: t.name ?? t.id,
      from: t.at,
      to: undefined,
      color: paintColorOf(t.color),
    })),
  ];
  const names = rows.map((row) => rowsOf(row.name, "name", label - px(20)));
  const heights = names.map((n) => px(Math.max(S.row, n.length * 24 + 18)));
  const bottom = y0 + heights.reduce((a, b) => a + b, 0);
  const firstMonth = new Date(start + "T00:00:00Z");
  const stride = Math.max(1, Math.ceil(months / 18));
  for (let i = 0; i < months; i += stride) {
    const date = new Date(firstMonth);
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + i);
    const value = Math.max(0, (date.getTime() - firstMonth.getTime()) / 86400000);
    const xx = x(value);
    parts.push({
      id: `month-${i}`,
      beat: 0,
      wire: {
        points: [
          [xx, y0 - px(5)],
          [xx, bottom],
        ],
        quiet: true,
        width: S.rule,
      },
    });
    parts.push({
      id: `tick-${i}`,
      beat: 0,
      words: [
        {
          text: lang === "ja"
              ? date.getUTCMonth() + 1 + "月"
              : displayMonth(date.toISOString().slice(0, 10), i > 0 && date.getUTCMonth() < stride),
          x: xx,
          cy: top + px(14),
          style: "note",
          align: "middle",
        },
      ],
    });
  }
  parts.push({
    id: "axis",
    beat: 0,
    wire: {
      points: [
        [x0, top + px(28)],
        [width - margin, top + px(28)],
      ],
      ink: true,
      width: S.axis,
    },
  });
  let y = y0;
  rows.forEach((row, i) => {
    const height = heights[i]!,
      cy = y + height / 2,
      beat = i + 1;
    parts.push({ id: `label-${i}`, beat, words: linesAt(names[i]!, margin, cy, "name") });
    if (row.to !== undefined)
      parts.push({
        id: row.id,
        beat,
        role: row.color,
        tone: row.color ? "role" : "sand",
        box: {
          x: x(row.from),
          y: cy - px(S.bar) / 2,
          w: Math.max(px(4), x(Math.min(scale.count - 1, row.to + 1)) - x(row.from)),
          h: px(S.bar),
        },
        radius: S.radius,
        quantity: "face",
      });
    else
      parts.push({
        id: row.id,
        beat,
        role: row.color,
        dot: { x: x(row.from), y: cy, r: px(S.dot) },
      });
    y += height;
    parts.push({
      id: `row-${i}`,
      beat,
      wire: {
        points: [
          [margin, y],
          [width - margin, y],
        ],
        quiet: true,
        width: S.rule,
      },
    });
  });
  if (today) {
    const date = dateAt(start, today.to),
      label = `${lang === "ja" ? "今日" : "Today"} ${displayDate(date, lang)}`;
    const half = measured(label, "note") / 2 + px(6),
      current = x(today.to);
    const tx = Math.min(width - margin - half, Math.max(x0 + half, current)),
      beat = rows.length + 1;
    parts.push({
      id: "today",
      beat,
      wire: {
        points: [
          [current, y0 - px(7)],
          [current, bottom],
        ],
        ink: true,
        dashed: true,
        width: S.today,
      },
    });
    parts.push({
      id: "today-label",
      beat,
      words: [{ text: label, x: tx, cy: top + px(47), style: "note", align: "middle" }],
    });
  }
  return picture(diagram, width, bottom + margin, parts, rows.length + (today ? 2 : 1));
}
