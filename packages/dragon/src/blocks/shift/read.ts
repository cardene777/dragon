/**
 * `shift` のブロックの読み方 (#3536)。読む処理と書き戻す処理と日英の誤りの文を、入口に置く定義 (`block.ts`) と分けて持つ。
 * 軽い入口は、後から読む図の種類の個別ブロックの読み方を、書いた図が使う時に読む。
 *
 * 試す図の箱の行は状態遷移図と同じ箱のブロックの読む処理で、最初の step より前の線の行は脇道のブロックの読む処理で読み、
 * 状態遷移図と同じ原本の欄 (`blocks.box` と `blocks.path`) に置く。箱と道は状態の部品の状態と移れる道なので、状態の部品が無い試す図では断る
 */
import { attrs } from "../../print-kit";
import { fail, readDeclared } from "../../read-kit";
import type { SourceLine } from "../../tokenize";
import { needed, refer, valueAt } from "../../try-read";
import type { BlockReading, ParseState } from "../block";
import { reading as boxReading } from "../box/read";
import { EDGE } from "../edge/block";
import { readPath } from "../side-path/read";

export interface ShiftMessages {
  shiftShape: string;
  /** 状態の部品が 2 つ以上ある */
  shiftOnce: string;
  /** `from` が宣言した箱 (状態) でない */
  shiftFromBox: (id: string) => string;
  /** 箱か線の行を書いたのに、状態の部品が無い */
  shiftNeedsPart: string;
  /** 移れる道が出来事の名前を持たない */
  shiftPathEvent: (from: string, to: string) => string;
  /** 試す図の段の中に線の行を書いた */
  shiftEdgeInStep: string;
}

/** `shift <名札> [from: <状態>, into: <記録の列>]` の行。図に 1 つまでで、from は宣言した箱、into は記録の列 */
function readShift(source: SourceLine, state: ParseState): void {
  const { m } = state;
  if (state.current()) throw fail(source, 0, m.tryPartInStep("shift"));
  const declared = readDeclared(source, "shift", state.attrs.shift ?? [], m);
  if (declared.name !== undefined) throw fail(source, 0, m.shiftShape);
  const { parts } = state.figure.try;
  if (parts.some((p) => p.type === "shift")) throw fail(source, 0, m.shiftOnce);
  state.declare(source, declared.id, declared.idAt);
  const open = source.text.indexOf("[");
  const from = needed(source, declared.attrs, "shift", "from", open < 0 ? source.text.length : open, state);
  const into = needed(source, declared.attrs, "shift", "into", open < 0 ? source.text.length : open, state);
  state.figure.try.pending.push(() => {
    if (!state.figure.boxes.some((b) => b.id === from.value)) throw fail(source, valueAt(source, from), m.shiftFromBox(from.value));
  });
  refer(source, into, ["log"], state);
  parts.push({ type: "shift", id: declared.id, from: from.value, into: into.value });
}

/** 試す図の箱か線の行を読んだ最初の行。状態の部品が無い時に名指す */
const firstLine = new WeakMap<ParseState, SourceLine>();

export const reading: BlockReading<ShiftMessages> = {
  // 試す図の箱の行は状態、最初の step より前の線の行は移れる道。段の中の線の行は断る
  take: (source, state, view) => {
    if (!firstLine.has(state)) firstLine.set(state, source);
    if (view.edgeFrom === undefined) {
      const read = boxReading.read;
      if ("none" in read) return false;
      read.box?.(source, state, () => undefined);
      return true;
    }
    if (state.current()) throw fail(source, 0, state.m.shiftEdgeInStep);
    const edge = EDGE.exec(source.text);
    if (!edge) return false;
    const path = readPath(source, edge, state);
    if (path.label === undefined) throw fail(source, source.text.length, state.m.shiftPathEvent(path.from, path.to));
    state.figure.paths.push(path);
    return true;
  },
  finish: (state, head) => {
    const used = state.figure.boxes.length > 0 || state.figure.paths.length > 0;
    if (used && !state.figure.try.parts.some((p) => p.type === "shift")) throw fail(firstLine.get(state) ?? head, 0, state.m.shiftNeedsPart);
  },
  read: { shift: readShift },
  print: {
    part: (part) =>
      part.type === "shift"
        ? `shift ${part.id}${attrs([
            ["from", part.from],
            ["into", part.into],
          ])}`
        : "",
  },
  messages: {
    ja: {
      shiftShape: "shift は shift <名札> [from: <状態>, into: <記録の列>] の形で書く",
      shiftOnce: "shift の行は試す図に 1 つまで書ける",
      shiftFromBox: (id) => `${id} という状態 (box) は宣言していない。from には box の行で書いた状態を書く`,
      shiftNeedsPart: "試す図の box と線の行は shift の状態と移れる道なので、shift <名札> [from: <状態>, into: <記録の列>] の行も書く",
      shiftPathEvent: (from, to) => `${from} -> ${to} の道に出来事の名前を書く。<状態> -> <状態>: <出来事> の形で、入力の帯の 2 つ目の欄の値と同じ名前の道で移る`,
      shiftEdgeInStep: "試す図の線の行は最初の step より前に書く状態の移れる道。段の中では ask で出来事を送る",
    },
    en: {
      shiftShape: "Write a shift as shift <id> [from: <state>, into: <log>]",
      shiftOnce: "A try diagram takes at most one shift line",
      shiftFromBox: (id) => `No state (box) named ${id} is declared. Name a state written with a box line in from`,
      shiftNeedsPart: "In a try diagram, box and edge lines are the states and paths of a shift, so also write shift <id> [from: <state>, into: <log>]",
      shiftPathEvent: (from, to) => `Name the event on the path ${from} -> ${to}. Write <state> -> <state>: <event>; a chip moves along the path named by the value of the second field of the input strip`,
      shiftEdgeInStep: "In a try diagram, an edge line is a path of the states written before the first step. Inside a step, send an event with ask",
    },
  },
};
