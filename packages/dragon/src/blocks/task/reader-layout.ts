/**
 * 手書き風の予定の図 (タイムラインとガントチャート)。
 *
 * 行ごとに横いっぱいの帯を敷き、左に名前と「いつ」、右に棒か旗を置く。
 * 節目は、日付の順に作業の間へ入れる。今日を書いた図は、終わった、今やっている、これから、の3つを塗りで分け、
 * 右上に見分け方を出す。
 */
import type { Layout } from "../../layout/scene";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import {
  linesAt,
  measured,
  picture,
  type PicturePart,
  pictureTop,
  px,
  rowsOf,
} from "../box/picture";
import { dateAt, displayDate, displayMonth, englishAxisValue } from "../scale/calendar";
import { cellsOf, gapOf } from "./reader-cells";
import { type Row, scheduleRows } from "./reader-rows";
import { TASK_STATE_WORDS, type TaskState, taskState } from "./state";

export function readerSchedule(diagram: DiagramModel, lang: NotationLang) {
  const { scale } = diagram.time!;
  const { calendar } = scale;
  const R = READER_LOOK.schedule;
  const ja = lang === "ja";
  const now = diagram.steps
    .flatMap((step) => step.events)
    .reverse()
    .find((e) => e.type === "now");
  const today = calendar ? now?.to : undefined;
  const rows = scheduleRows(diagram, lang);

  const short = (i: number) => {
    if (!calendar) return String((scale.from ?? 0) + i);
    const date = dateAt(calendar, i);
    return ja ? `${Number(date.slice(5, 7))}/${Number(date.slice(8))}` : displayDate(date, lang);
  };
  const when = ({ from, to }: Row) => {
    const range =
      from === to ? short(from) : `${short(from)}${ja ? "〜" : calendar ? " – " : "-"}${short(to)}`;
    return calendar ? range : ja ? range + scale.unit : englishAxisValue(scale.unit, range);
  };

  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const inset = px(R.inset);
  const names = rows.map((row) => rowsOf(row.name, "name", px(R.name)));
  const nameW = Math.max(px(R.leastName), ...names.flat().map((line) => measured(line, "name")));
  const whenX = pad + inset + nameW + px(R.gap);
  const x0 = whenX + Math.max(...rows.map((row) => measured(when(row), "note"))) + px(R.gap);
  const x1 = w - pad - inset;
  const x = (offset: number) => x0 + ((x1 - x0) / Math.max(1, scale.count)) * offset;

  const top = pictureTop() + px(R.head + (today === undefined ? 0 : R.today + R.todayGap));
  let y = top;
  const placed = rows.map((row, i) => {
    const lines = names[i]!;
    const h = px(R.row + (Math.max(1, lines.length) - 1) * R.line);
    const at = { row, y, h, lines };
    y += h + px(R.between);
    return at;
  });
  const bottom = y - px(R.between);

  const parts: PicturePart[] = placed.map(({ row, y, h, lines }) => ({
    id: "row-" + row.id,
    detailId: row.id,
    beat: 0,
    tone: "paper",
    weight: 0,
    radius: R.radius,
    box: { x: pad, y, w: w - pad * 2, h },
    words: [
      ...linesAt(lines, pad + inset, y + h / 2, "name"),
      ...linesAt([when(row)], whenX, y + h / 2, "note"),
    ],
  }));
  const upright = (
    id: string,
    at: number,
    from: number,
    look: Partial<NonNullable<PicturePart["wire"]>>,
  ) =>
    parts.push({
      id,
      beat: 0,
      wire: {
        points: [
          [at, from],
          [at, bottom],
        ],
        ...look,
      },
    });

  const ticks = Array.from({ length: scale.count }, (_, i) => i).filter((i) =>
    calendar
      ? i === 0 || dateAt(calendar, i).endsWith("-01")
      : i % Math.max(1, Math.ceil(scale.count / R.ticks)) === 0,
  );
  // 目盛りの字は、1つずつ書ける図では目盛りの間に、飛び飛びに書く図では線の上に置く
  const spans = calendar !== undefined || ticks.length === scale.count;
  for (const [i, offset] of ticks.entries()) {
    upright("grid-" + i, x(offset), top - px(R.tick), { quiet: true, width: R.rule });
    const text = !calendar
      ? ja
        ? short(offset) + scale.unit
        : englishAxisValue(scale.unit, short(offset))
      : ja
        ? Number(dateAt(calendar, offset).slice(5, 7)) + "月"
        : displayMonth(
            dateAt(calendar, offset),
            i > 0 &&
              dateAt(calendar, ticks[i - 1]!).slice(0, 4) !== dateAt(calendar, offset).slice(0, 4),
          );
    const middle = spans ? (x(offset) + x(ticks[i + 1] ?? scale.count)) / 2 : x(offset);
    // 今日の線に重なる時だけ、近い側へよける
    const line = today === undefined ? undefined : x(today + 0.5);
    const away = measured(text, "note") / 2 + px(R.lineGap);
    const center =
      line !== undefined && Math.abs(middle - line) < away
        ? line + (middle < line ? -away : away)
        : middle;
    parts.push({
      id: "tick-" + i,
      beat: 0,
      words: linesAt([text], center, top - px(R.head / 2), "note", "middle"),
    });
  }
  upright("grid-end", x1, top - px(R.tick), { quiet: true, width: R.rule });
  // 終わりの字が最後の目盛りの字に掛かる時は、終わりの字を書かない
  const endNumber = short(scale.count);
  const ending = ja ? endNumber + scale.unit : englishAxisValue(scale.unit, endNumber);
  if (!spans && x1 - x(ticks.at(-1)!) > measured(ending, "note") + px(R.lineGap))
    parts.push({
      id: "tick-end",
      beat: 0,
      words: linesAt([ending], x1, top - px(R.head / 2), "note", "middle"),
    });

  const uprights = [...ticks.map(x), x1];
  const states = new Set<TaskState>();
  for (const [i, { row, y, h }] of placed.entries()) {
    const cy = y + h / 2;
    if (row.other === "cells") {
      parts.push(...cellsOf(diagram, row, x, cy, i + 1));
      continue;
    }
    if (row.other === "gap") {
      const half = spans ? 0.5 : 0;
      parts.push(...gapOf(row, x(row.from + half), x(row.to + half), cy, i + 1));
      continue;
    }
    if (row.point) {
      const cx = x(row.from + (spans ? 0.5 : 0));
      const wide = measured(row.text, "note");
      const right = cx + px(R.flag) + wide < x1;
      const from = right ? cx + px(R.flag) : cx - px(R.pole) - wide;
      const to = from + wide;
      // 字の下に敷く地は、字が掛からない線の手前で止める
      const left = Math.max(
        from - px(R.clear),
        ...uprights.filter((at) => at <= from).map((at) => at + px(R.rule)),
      );
      const end = Math.min(
        to + px(R.clear),
        ...uprights.filter((at) => at >= to).map((at) => at - px(R.rule)),
      );
      parts.push({
        id: row.id,
        beat: i + 1,
        ...(row.color ? { role: row.color, wordInk: row.color } : {}),
        glyph: { name: "flag", x: cx + px(R.pole), y: cy, scale: R.flagScale },
        ...(row.text
          ? {
              // 目盛りの線が字を通らないよう、字の下に帯と同じ色を敷く
              tone: "paper" as const,
              weight: 0,
              box: { x: left, y: cy - px(R.bar) / 2, w: end - left, h: px(R.bar) },
              words: linesAt([row.text], from, cy, "note"),
            }
          : {}),
      });
      continue;
    }
    const state = taskState(row, today);
    if (state) states.add(state);
    const color =
      row.color ?? (!row.other && (state === undefined || state === "doing") ? "blue" : undefined);
    parts.push({
      ...(row.other === "span" && !row.boxed ? { dashed: true } : {}),
      id: row.id,
      beat: i + 1,
      role: color,
      tone: color ? "role" : state === "done" ? "sand" : "paper",
      quantity: "face",
      weight: R.edge,
      radius: R.barRadius,
      box: {
        x: x(row.from) + px(R.trim),
        y: cy - px(R.bar) / 2,
        w: Math.max(px(R.least), x(row.to + 1) - x(row.from) - 2 * px(R.trim)),
        h: px(R.bar),
      },
    });
  }

  if (calendar && today !== undefined) {
    const pos = x(today + 0.5);
    const text = (ja ? "今日 " : "Today ") + displayDate(dateAt(calendar, today), lang);
    const h = px(R.today);
    const wide = measured(text, "note") + 2 * px(R.todayPad);
    const tx = Math.min(x1 - wide / 2, Math.max(x0 + wide / 2, pos));
    const cy = top - px(R.head + R.todayGap) - h / 2;
    upright("today-line", pos, cy + h / 2, { ink: true, dashed: true, width: R.edge });
    parts.push({
      id: "today",
      beat: rows.length + 1,
      box: { x: tx - wide / 2, y: cy - h / 2, w: wide, h },
      role: "blue",
      tone: "role",
      radius: R.today / 2,
      weight: R.edge,
      words: linesAt([text], tx, cy, "note", "middle"),
    });
  }

  const face = { done: "sand", doing: "blue", next: "paper" } as const;
  const wireLegend: Layout["wireLegend"] = (["done", "doing", "next"] as const)
    .filter((state) => states.has(state))
    .map((state) => ({ label: TASK_STATE_WORDS[lang][state], swatch: face[state], hatched: true }));
  return {
    ...picture(diagram, w, bottom + pad, parts, rows.length + 2),
    ...(wireLegend.length ? { wireLegend } : {}),
  };
}
