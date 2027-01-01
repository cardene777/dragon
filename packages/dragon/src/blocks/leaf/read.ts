/**
 * `leaf` のブロックの読み方 (#3349)。読む処理と書き戻す処理と日英の誤りの文を、入口に置く定義 (`block.ts`) と分けて持つ。
 * 軽い入口は、後から読む図の種類の個別ブロックの読み方を、書いた図が使う時に読む
 */
import { attrs, shown } from "../../print-kit";
import { fail, HASH, isOneOf, readAttrs, readDeclared } from "../../read-kit";
import type { SourceLine } from "../../tokenize";
import type { BlockReading, ParseState } from "../block";
import { type Color, COLORS } from "../definition-values";
import type { TreeLeaf } from "./block";
import { readIcon } from "../icon/read";

export interface LeafMessages {
  noLeaves: string;
  leafShape: string;
}

/** 葉と親の行の名札の後ろの `[hash: <hash>]`。`at` は `[` か行の終わりで、`keys` はその行に書ける属性の鍵 */
export function treeAttributes(
  source: SourceLine,
  at: number,
  keys: readonly string[],
  state: ParseState,
): Pick<TreeLeaf, "hash" | "icon" | "main" | "note" | "color"> {
  if (at >= source.text.length) return {};
  return checkedTreeAttributes(source, readAttrs(source, at, keys, state.m, ["main"]), state);
}

function checkedTreeAttributes(
  source: SourceLine,
  fields: ReturnType<typeof readAttrs>,
  state: ParseState,
): Pick<TreeLeaf, "hash" | "icon" | "main" | "note" | "color"> {
  const hash = fields.get("hash");
  if (hash && !HASH.test(hash.value)) throw fail(source, hash.at, state.m.badHash);
  const icon = readIcon(source, fields, state.m);
  const note = fields.get("note");
  const color = fields.get("color");
  if (color && !isOneOf(COLORS, color.value)) throw fail(source, color.at, state.m.badColor);
  return {
    ...(hash ? { hash: hash.value } : {}),
    ...(icon ? { icon: icon.value } : {}),
    ...(fields.has("main") ? { main: true } : {}),
    ...(note ? { note: note.value } : {}),
    ...(color ? { color: color.value as Color } : {}),
  };
}

/** 木の図の `leaf <名札> [hash: <hash>]` の行 */
function readLeaf(source: SourceLine, state: ParseState): TreeLeaf {
  const { id, idAt, name, attrs } = readDeclared(source, "leaf", state.attrs.leaf ?? [], state.m, [
    "main",
  ]);
  state.declare(source, id, idAt);
  state.figure.tree.boxes.set(id, { source, at: idAt });
  return {
    type: "leaf",
    id,
    ...(name !== undefined ? { name } : {}),
    ...checkedTreeAttributes(source, attrs, state),
  };
}

export const reading: BlockReading<LeafMessages> = {
  // 線の端には木の箱も `box` の箱も書ける
  endAt: (_source, id, _at, _side, state) => (state.figure.tree.boxes.has(id) ? id : undefined),
  finish: (state, head) => {
    if (state.figure.tree.boxes.size === 0) throw fail(head, 0, state.m.noLeaves);
  },
  read: {
    leaf: (source, state) => {
      const step = state.inStep(source);
      step.events.push(readLeaf(source, state));
    },
  },
  print: {
    events: {
      leaf: (e) =>
        `leaf ${e.id}${shown(e.id, e.name ?? e.id)}${attrs(
          [
            ["hash", e.hash],
            ["icon", e.icon],
            ["note", e.note],
            ["color", e.color],
          ],
          e.main ? ["main"] : [],
        )}`,
    },
  },
  messages: {
    ja: {
      noLeaves: "leaf の行で葉を 1 つ以上書く",
      leafShape: "leaf は leaf <名札> [hash: <hash>] の形で書く",
    },
    en: {
      noLeaves: "Write at least one leaf with a leaf line",
      leafShape: "Write a leaf as leaf <id> [hash: <hash>]",
    },
  },
};
