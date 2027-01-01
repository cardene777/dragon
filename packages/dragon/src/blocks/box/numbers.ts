/** 箱の中の数字の見せ方。名前と増減と残高の左右の位置を、箱ごとに同じにする */
import { READER_LOOK } from "../../look/typography";
import { PIPE_PAPER } from "../../look/pipe-paper";
import type { ColorKey } from "../../look/values";
import { linesAt, measured, px, type PicturePart, type PaperWord } from "./picture";

export type Numbers = "arrow" | "diff" | "side" | "under" | "table";
export type NumberRow = {
  name: string;
  value: string;
  before?: string;
  diff?: string;
  replayValues?: PaperWord["replayValues"];
  replayDiffs?: { step: number; value: string }[];
};

export const { value: VALUE, diff: DIFF, before: BEFORE } = PIPE_PAPER.number;
export const sized = (text: string, size: number) => (measured(text, "name") * size) / 17;
export const diffWidth = (text: string) => sized(text, DIFF) + px(14);
const most = (widths: number[]) => Math.max(0, ...widths);
const plus = (text?: string) => text?.startsWith("+") ?? false;
export type NumberTints = { plus: ColorKey; minus: ColorKey };

export const inColumns = (numbers?: Numbers): numbers is "side" | "under" | "table" =>
  numbers === "side" || numbers === "under" || numbers === "table";

/** 箱の中の全部の行で同じにする、列の幅 */
export function numberColumns(rows: readonly NumberRow[]) {
  return {
    name: most(rows.map((row) => measured(row.name, "note"))),
    value: most(rows.map((row) => sized(row.value, VALUE))),
    diff: most(rows.map((row) => (row.diff ? diffWidth(row.diff) : 0))),
    before: most(rows.map((row) => (row.before ? sized(row.before, BEFORE) : 0))),
  };
}

export function numbersWidth(rows: readonly NumberRow[], numbers: Numbers): number {
  const at = numberColumns(rows);
  if (numbers === "side") return at.name + (at.diff ? px(10) + at.diff : 0) + px(16) + at.value;
  if (numbers === "under") return at.name + px(20) + Math.max(at.value, at.diff);
  return at.name + px(18) + (at.before ? at.before + px(28) : 0) + at.value;
}

const big = (row: NumberRow, right: number, y: number): PaperWord[] =>
  linesAt([row.value], right, y, "name", "end").map((word) => ({
    ...word,
    size: px(VALUE),
    replayValues: row.replayValues,
  }));

/** 1行の数字。`left`と`right`は箱の内側の端 */
export function numberRow(
  owner: string,
  i: number,
  row: NumberRow,
  at: ReturnType<typeof numberColumns>,
  left: number,
  right: number,
  y: number,
  numbers: "side" | "under" | "table",
  beat: number,
  tint: NumberTints,
): PicturePart[] {
  const lead = numbers === "under" && row.diff ? y - px(9) : y;
  const words = linesAt([row.name], left, lead, "note");
  const field = (extra: PaperWord[]): PicturePart => ({
    id: owner + "-field-" + i,
    detailId: owner,
    beat,
    words: [...words, ...extra],
  });
  if (numbers === "table") {
    const before = right - at.value - px(28);
    return [
      field([
        ...big(row, right, y),
        ...(row.before
          ? [
              ...linesAt([row.before], before, y + px(1), "note", "end").map((word) => ({
                ...word,
                size: px(BEFORE),
                faint: true,
              })),
              ...linesAt(["→"], before + px(14), y, "note", "middle").map((word) => ({
                ...word,
                faint: true,
              })),
            ]
          : []),
      ]),
    ];
  }
  if (numbers === "under" && !row.diff) return [field(big(row, right, y))];
  if (numbers === "under")
    return [
      field([
        ...big(row, right, y - px(9)),
        ...linesAt([row.diff!], right, y + px(13), "name", "end").map((word) => ({
          ...word,
          size: px(DIFF),
          faint: !plus(row.diff),
        })),
      ]),
    ];
  const h = px(23);
  const x = left + at.name + px(10);
  const chip = (text: string, step?: number): PicturePart => {
    const way = plus(text) ? tint.plus : tint.minus;
    const width =
      step === undefined
        ? at.diff
        : Math.max(
            px(1),
            Math.min(Math.max(at.diff, diffWidth(text)), right - at.value - px(3) - x),
          );
    const size =
      step === undefined
        ? DIFF
        : Math.min(DIFF, (DIFF * (width - px(3))) / Math.max(px(1), sized(text, DIFF)));
    return {
      id: owner + "-diff-" + i + (step === undefined ? "" : "-" + step),
      detailId: owner,
      beat,
      box: { x, y: y - h / 2, w: width, h },
      radius: 7,
      tone: "role",
      role: way,
      weight: READER_LOOK.operation.groupStroke,
      ...(step === undefined
        ? { overviewOnly: true as const }
        : {
            replayOnly: true as const,
            replay: { step, until: step + 1 },
          }),
      words: [
        {
          text,
          x: x + width / 2,
          cy: y,
          style: "name",
          size: px(Math.max(1, size)),
          align: "middle",
          tint: way === "rose" ? way : undefined,
        },
      ],
    };
  };
  return [
    field(big(row, right, y)),
    ...(row.diff ? [chip(row.diff)] : []),
    ...(row.replayDiffs ?? []).map(({ step, value }) => chip(value, step)),
  ];
}
