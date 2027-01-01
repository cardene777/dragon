/**
 * 手書き風の枝分かれの図の、丸に付ける札。
 *
 * 枝の先と版の名前、hash、一言を1枚の札に入れ、線の付かない側で丸に付ける。
 * 一番上の枝は丸の上、ほかの枝は丸の下を先に選ぶ。上にも下にも線が付く時は、下の右へ寄せる。
 */
import { readerUnit } from "../../blocks/box/reader";
import { textWidth } from "../measure";
import type { Rect } from "../scene";
import { wrap } from "../wrap";
import type { ColorKey, TextStyle } from "../../look/values";
import { TYPE } from "../../look/values";
import { READER_LOOK } from "../../look/typography";
import type { GitPill, Made, Walked } from "../../kinds/git/layout";
import { refsOn, rowOf, type Side } from "./reader-routes";

const G = READER_LOOK.git;
const px = readerUnit;

/** 枝分かれの図の字。ほかの図の説明の字より大きい */
export const gitType = (): Record<keyof typeof G.type, TextStyle> => {
  const sized = (style: TextStyle, size: number): TextStyle => ({
    family: style.family,
    weight: style.weight,
    size: px(size),
  });
  return {
    lane: sized(TYPE.regionName, G.type.lane),
    laneNote: sized(TYPE.regionNote, G.type.laneNote),
    hash: sized(TYPE.gitHash, G.type.hash),
    note: sized(TYPE.gitNote, G.type.note),
    id: sized(TYPE.gitId, G.type.id),
    pill: sized(TYPE.boxSub, G.type.pill),
  };
};

type Pill = Omit<GitPill, "x" | "y">;

export interface TextBlock {
  /** 名前の札。幅に収まる数だけ1行に並べる */
  pills: Pill[][];
  rows: { text: string; hash: boolean }[];
  side: Side;
  beside: boolean;
  /** 札の幅と高さ。書く物が無い時は 0 */
  w: number;
  h: number;
}

const pillsWidth = (pills: readonly Pill[]): number =>
  pills.reduce((sum, one) => sum + one.w, 0) + px(G.card.gap) * Math.max(0, pills.length - 1);

/** 名前の札を `room` の幅で折る */
const pillRows = (pills: readonly Pill[], room: number): Pill[][] => {
  const rows: Pill[][] = [];
  for (const pill of pills) {
    const last = rows.at(-1);
    if (last && pillsWidth([...last, pill]) <= room) last.push(pill);
    else rows.push([pill]);
  }
  return rows;
};

export function textBlocks(
  walked: Walked,
  busy: ReadonlySet<string>,
  colorOf: (branch: string) => ColorKey,
  room = Number.POSITIVE_INFINITY,
): TextBlock[] {
  const refs = refsOn(walked);
  const type = gitType();
  const h = px(G.pill);
  const least = px(G.card.room);
  return walked.made.map((c: Made): TextBlock => {
    const pills = (refs.get(c.id) ?? []).map(
      (text): Pill => ({
        text,
        kind: "ref",
        color: colorOf(text),
        w: textWidth(text, type.pill) + h * 0.8,
        h,
      }),
    );
    if (c.tag !== undefined)
      pills.push({
        text: c.tag,
        kind: "tag",
        color: "slate",
        w: textWidth(c.tag, type.pill) + h * 1.6,
        h,
      });
    const words =
      c.note === undefined
        ? []
        : textWidth(c.note, type.note) <= room
          ? [c.note]
          : wrap(c.note, type.note, room, 4);
    const rows = [
      ...(c.hash === undefined ? [] : [{ text: c.hash, hash: true }]),
      ...words.map((text) => ({ text, hash: false })),
    ];
    const inner = Math.max(
      0,
      ...rows.map((row) => textWidth(row.text, row.hash ? type.hash : type.note)),
    );
    const lines = pillRows(pills, Math.max(inner, least, Math.min(room, least * 2)));
    const above = busy.has(`${c.id}\n-1`);
    const below = busy.has(`${c.id}\n1`);
    const first: Side = rowOf(walked, c.branch) === 0 ? -1 : 1;
    const blocked = first === -1 ? above : below;
    const empty = !rows.length && !lines.length;
    return {
      pills: lines,
      rows,
      side: above && below ? 1 : blocked ? (-first as Side) : first,
      beside: above && below,
      w: empty ? 0 : Math.max(inner, ...lines.map(pillsWidth)) + px(G.card.padX) * 2,
      h: empty
        ? 0
        : px(G.card.sink + G.card.clear + G.card.padY) +
          rows.reduce((sum, row) => sum + px(row.hash ? G.card.hashLine : G.card.noteLine), 0) +
          lines.length * h +
          (lines.length - (rows.length ? 0 : 1)) * (lines.length ? px(G.card.gap) : 0),
    };
  });
}

/** 札 `card` の中の、名前の札と字の置き場。丸の下に重なる分だけ、丸の側を空ける */
export function placeRows(block: TextBlock, card: Rect) {
  const type = gitType();
  const at = card.x + card.w / 2;
  let y = card.y + px(block.side === 1 ? G.card.sink + G.card.clear : G.card.padY);
  const pills = block.pills.flatMap((row) => {
    let x = at - pillsWidth(row) / 2;
    const top = y;
    y += px(G.pill + G.card.gap);
    return row.map((one): GitPill => {
      const placed = { ...one, x, y: top };
      x += one.w + px(G.card.gap);
      return placed;
    });
  });
  const top = y;
  const baselines = block.rows.map((row) => {
    const line = px(row.hash ? G.card.hashLine : G.card.noteLine);
    y += line;
    return y - line / 2 + (row.hash ? type.hash : type.note).size * 0.36;
  });
  return {
    pills,
    text: {
      x: card.x + px(G.card.padX),
      y: top,
      w: card.w - px(G.card.padX) * 2,
      h: y - top,
      at,
      lines: block.rows.map((row) => row.text),
      baselines,
    },
  };
}
