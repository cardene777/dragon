/**
 * 手書き風の木の箱の中身。絵と名前と値と説明の、大きさと置き場所を持つ。
 *
 * 値 (書いた `hash` か、上がって来た物の名前) を持つ箱は、名前を小さく上に、値を大きく下に置く。値の無い葉は絵を名前の左に置き、値の無いまとまりの箱は
 * 絵を名前の上に置く。葉の幅が足りない時は、葉の絵も名前の上へ移す。
 */
import { readerUnit as px } from "../../blocks/box/reader";
import { textWidth } from "../measure";
import { READER_LOOK } from "../../look/typography";
import { type TextStyle, TYPE } from "../../look/values";

const R = READER_LOOK.tree;

export type TreeWord = "name" | "caption" | "value" | "note";

/** 箱の中身。`icon` は絵の真ん中と大きさ、`texts` の `x` は字の真ん中 */
export interface TreeInside {
  icon?: { name: string; x: number; y: number; size: number };
  texts: { text: string; x: number; y: number; style: TextStyle; word: TreeWord }[];
}

export interface TreeCard {
  id: string;
  icon?: string;
  note?: string;
  value?: string;
  /** 絵を名前の左に置く */
  inline: boolean;
}

export const treeType = (): Record<TreeWord, TextStyle> => {
  const sized = (style: TextStyle, size: number): TextStyle => ({ ...style, size: px(size) });
  return {
    name: sized(TYPE.boxName, R.type.name),
    caption: sized(TYPE.boxName, R.type.caption),
    value: sized(TYPE.boxName, R.type.value),
    note: sized(TYPE.boxSub, R.type.note),
  };
};

interface Line {
  text: string;
  word: TreeWord;
  h: number;
  /** 行の左に置く絵 */
  mark?: number;
}

function linesOf(card: TreeCard): { top: number; lines: Line[] } {
  const name = card.value === undefined ? "name" : "caption";
  const beside = card.icon !== undefined && (card.inline || card.value !== undefined);
  const mark = card.value === undefined ? R.icon : R.smallIcon;
  const lines: Line[] = [
    { text: card.id, word: name, h: R.line[name], ...(beside ? { mark } : {}) },
    ...(card.value === undefined
      ? []
      : [{ text: card.value, word: "value" as const, h: R.line.value }]),
    ...(card.note === undefined
      ? []
      : [{ text: card.note, word: "note" as const, h: R.line.note }]),
  ];
  return { top: card.icon !== undefined && !beside ? R.icon + R.iconGap : 0, lines };
}

const lineWidth = (line: Line): number =>
  textWidth(line.text, treeType()[line.word]) + (line.mark ? px(line.mark + R.markGap) : 0);

/** 中身が入る最小の幅と高さ */
export function treeCardSize(card: TreeCard, padX: number = R.padX): { w: number; h: number } {
  const { top, lines } = linesOf(card);
  const inside = top + lines.reduce((sum, line) => sum + line.h, 0);
  return {
    w: Math.max(px(R.minWidth), ...lines.map(lineWidth).map((w) => w + px(padX) * 2)),
    h: px(Math.max(card.inline ? R.leaf : R.height, inside + R.padY * 2)),
  };
}

/** 箱の真ん中 (`cx`, `cy`) に中身を並べる */
export function treeInside(card: TreeCard, cx: number, cy: number): TreeInside {
  const { top, lines } = linesOf(card);
  const type = treeType();
  let y = cy - px(top + lines.reduce((sum, line) => sum + line.h, 0)) / 2;
  let icon: TreeInside["icon"];
  if (card.icon !== undefined && top) {
    icon = { name: card.icon, x: cx, y: y + px(R.icon) / 2, size: R.icon };
    y += px(top);
  }
  const texts = lines.map((line) => {
    const middle = y + px(line.h) / 2;
    y += px(line.h);
    const style = type[line.word];
    const shift = line.mark ? px(line.mark + R.markGap) / 2 : 0;
    if (line.mark && card.icon !== undefined)
      icon = {
        name: card.icon,
        x: cx - lineWidth(line) / 2 + px(line.mark) / 2,
        y: middle,
        size: line.mark,
      };
    return {
      text: line.text,
      x: cx + shift,
      y: middle + style.size * R.baseline,
      style,
      word: line.word,
    };
  });
  return { ...(icon ? { icon } : {}), texts };
}
