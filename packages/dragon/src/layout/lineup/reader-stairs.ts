/**
 * 手書き風の、全ての層に長さ (`time`) を書いた階段。
 *
 * 横を時間にして、前の層が終わった所から次の層の棒を始める。棒の横に長さ、右の端に合計を書く。
 */
import {
  linesAt,
  measured,
  picture,
  type PicturePart,
  pictureTop,
  px,
  rowsOf,
} from "../../blocks/box/picture";
import {
  elapsedText,
  niceStep,
  TIME_UNITS,
  type TimeUnit,
  UNIT_WORDS,
} from "../../blocks/ring/limits";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import type { LineupLayout } from "../../kinds/lineup/layout";
import { carried, journey, lastValues } from "./reader-journey";

const S = READER_LOOK.schedule;

export function timedStairs(
  diagram: DiagramModel,
  layout: LineupLayout,
  known: { value: number; unit: TimeUnit }[],
  lang: NotationLang,
) {
  const ja = lang === "ja";
  const width = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const inset = px(S.inset);
  const gap = px(S.gap);
  const order = Object.keys(TIME_UNITS) as TimeUnit[];
  const ranks = known.map((time) => order.indexOf(time.unit));
  const unit = order[Math.max(...ranks)]!;
  const least = order[Math.min(...ranks)]!;
  const seconds = known.map((time) => time.value * TIME_UNITS[time.unit]);
  const total = seconds.reduce((sum, one) => sum + one, 0);
  const values = lastValues(layout);
  const { stops } = journey(diagram, layout);

  const names = diagram.boxes.map((box) => rowsOf(box.name, "name", px(S.name)));
  const notes = diagram.boxes.map((box) => rowsOf(box.sub, "note", px(S.name)));
  const nameW = Math.max(
    px(S.leastName),
    ...names.flat().map((line) => measured(line, "name")),
    ...notes.flat().map((line) => measured(line, "note")),
  );
  const valueX = pad + inset + nameW + gap;
  const valueW = Math.max(0, ...[...values.values()].map((text) => measured(text, "note")));
  const x0 = valueX + (valueW ? valueW + gap : 0);
  const x1 = width - pad - inset;
  const x = (at: number): number => x0 + ((x1 - x0) * at) / Math.max(total, 1e-9);

  const top = pictureTop() + px(S.head + S.today + S.todayGap);
  const items = carried(diagram, pad, pictureTop() + px(READER_LOOK.strata.item / 2));
  const parts: PicturePart[] = [...items.parts];
  let y = top;
  const rows = diagram.boxes.map((box, i) => {
    const lines = names[i]!.length + notes[i]!.length;
    const h = px(S.row) + (lines - 1) * px(S.line);
    const at = { y, h };
    const first = y + h / 2 - ((lines - 1) / 2) * px(S.line);
    const value = values.get(box.id);
    const frame = { x: pad, y, w: width - pad * 2, h };
    parts.push({
      id: box.id,
      beat: 0,
      tone: "paper",
      weight: 0,
      radius: S.radius,
      box: frame,
      touch: frame,
      words: [
        ...names[i]!.flatMap((line, k) =>
          linesAt([line], pad + inset, first + k * px(S.line), "name"),
        ),
        ...notes[i]!.flatMap((line, k) =>
          linesAt([line], pad + inset, first + (names[i]!.length + k) * px(S.line), "note"),
        ),
        ...(value ? linesAt([value], valueX, y + h / 2, "note") : []),
      ],
    });
    y += h + px(S.between);
    return at;
  });
  const bottom = y - px(S.between);

  const span = total / TIME_UNITS[unit];
  const step = span > 0 ? niceStep(span) : 1;
  for (let k = 0; k * step <= span + 1e-9; k++) {
    const at = Number((k * step).toPrecision(12));
    const text = at + UNIT_WORDS[lang][unit];
    const cx = x(at * TIME_UNITS[unit]);
    // 合計の線に掛かる目盛りの字は、線の手前へよける
    const away = measured(text, "note") / 2 + px(S.lineGap);
    parts.push(
      {
        id: `grid-${k}`,
        beat: 0,
        wire: {
          points: [
            [cx, top - px(S.tick)],
            [cx, bottom],
          ],
          quiet: true,
          width: S.rule,
        },
      },
      {
        id: `tick-${k}`,
        beat: 0,
        words: linesAt([text], Math.min(cx, x1 - away), top - px(S.head / 2), "note", "middle"),
      },
    );
  }

  let start = 0;
  diagram.boxes.forEach((box, i) => {
    const { y: rowY, h } = rows[i]!;
    const cy = rowY + h / 2;
    const w = Math.max(px(S.least), x(start + seconds[i]!) - x(start));
    const from = Math.min(x(start), x1 - w);
    start += seconds[i]!;
    const role = paintColorOf(box.color);
    const text = elapsedText(seconds[i]!, known[i]!.unit, known[i]!.unit, lang);
    const wide = measured(text, "note");
    const clear = px(READER_LOOK.strata.near);
    const textX = from + w + clear + wide <= x1 ? from + w + clear : from - clear - wide;
    const beat = stops.get(i) ?? i;
    parts.push(
      {
        id: `${box.id}-bar`,
        detailId: box.id,
        beat,
        role,
        tone: role ? "role" : "sand",
        quantity: "face",
        weight: S.edge,
        radius: S.barRadius,
        box: { x: from, y: cy - px(S.bar) / 2, w, h: px(S.bar) },
      },
      {
        // 目盛りの線が字を通らないよう、字の下に帯と同じ色を敷く
        id: `${box.id}-time`,
        detailId: box.id,
        beat,
        tone: "paper",
        weight: 0,
        box: {
          x: textX - px(S.clear),
          y: cy - px(S.bar) / 2,
          w: wide + px(S.clear) * 2,
          h: px(S.bar),
        },
        words: linesAt([text], textX, cy, "note"),
      },
    );
  });

  const sum = `${ja ? "合計" : "Total"} ${elapsedText(total, unit, least, lang)}`;
  const h = px(S.today);
  const wide = measured(sum, "note") + 2 * px(S.todayPad);
  const cy = top - px(S.head + S.todayGap) - h / 2;
  const right = width - pad;
  parts.push(
    {
      id: "total-line",
      beat: diagram.steps.length,
      wire: {
        points: [
          [x1, cy + h / 2],
          [x1, bottom],
        ],
        ink: true,
        dashed: true,
        width: S.edge,
      },
    },
    {
      id: "total",
      beat: diagram.steps.length,
      box: { x: right - wide, y: cy - h / 2, w: wide, h },
      role: "blue",
      tone: "role",
      radius: S.today / 2,
      weight: S.edge,
      words: linesAt([sum], right - wide / 2, cy, "note", "middle"),
    },
  );
  return picture(diagram, width, bottom + pad, parts, diagram.steps.length + 1);
}
