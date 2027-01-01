/**
 * `edge` のブロックの読み方 (#3349)。読む処理と書き戻す処理と日英の誤りの文を、入口に置く定義 (`block.ts`) と分けて持つ。
 * 軽い入口は、後から読む図の種類の個別ブロックの読み方を、書いた図が使う時に読む
 */
import { edgePlacement } from "../../layout/placement-read";
import { viaText } from "../../layout/placement";
import { type Attr, fail, readAttrs, skipSpaces } from "../../read-kit";
import { attrs, name, num } from "../../print-kit";
import type { SourceLine } from "../../tokenize";
import { type BlockReading, none, type ParseState } from "../block";
import { carryAttrs, readCarry } from "../carry/read";
import { readLabel, readSide } from "../edge-label/read";
import { ringDirection } from "../ring/direction";
import { CALL_ATTRS } from "../return/block";
import type { EdgeEvent } from "./block";

export interface EdgeMessages {
  edgeShape: string;
  lineupNoEdge: string;
  /** 線を起こした操作の番号 `op` を、時系列図の外の種類の線に書いたか、0 以上の整数でない値で書いた (#3720) */
  opBad: string;
}

/** 線の行の両端と、`:` の後ろの線の名前。`at` は名前の後ろの位置 */
export function readLine(source: SourceLine, edge: RegExpExecArray, state: ParseState): { from: string; to: string; label?: string; at: number } {
  const from = state.endAt(source, edge[1] ?? "", edge.indices?.[1]?.[0] ?? 0, "from");
  const to = state.endAt(source, edge[2] ?? "", edge.indices?.[2]?.[0] ?? 0, "to");
  return { from, to, ...readLabel(source, skipSpaces(source.text, edge[0].length), state.m) };
}

/** `<名札> -> <名札>: <線の名前> [<属性>]` の行 */
function readEdge(source: SourceLine, edge: RegExpExecArray, state: ParseState): EdgeEvent {
  const { m } = state;
  const text = source.text;
  const { from, to, label, at } = readLine(source, edge, state);
  if (at < text.length && text[at] !== "[") throw fail(source, at, m.edgeShape);
  const attrs =
    at < text.length
      ? readAttrs(source, at, state.attrs.edge ?? [], m, state.edgeFlags)
      : new Map<string, Attr>();
  // 配管の図の呼び出しの印 (#3389) は配管の図の呼び出しの管のブロックが読むので、ほかの種類の図の線に書いた印は断る
  for (const key of CALL_ATTRS) {
    const mark = attrs.get(key);
    if (mark) throw fail(source, mark.at, m.pipeOnlyAttr(key));
  }
  const returns =
    state.kind === "cycle" &&
    ringDirection(
      state.figure.boxes.map(({ id }) => id),
      from,
      to,
    ) === "return";
  const carry = readCarry(
    source,
    attrs,
    from,
    state.kind,
    m,
    returns ? undefined : state.head.get("carry"),
    state.figure.boxes.find((box) => box.id === from)?.icon,
  );
  // 線を起こした記録の操作の番号 (Tracelyth #93)。時系列図の線だけが書け、描いた線が data-op で持ち、外の画面がコードの行と結ぶ (#3720)
  const opMark = attrs.get("op");
  if (opMark && (state.kind !== "sequence" || !/^\d+$/u.test(opMark.value))) throw fail(source, opMark.at, m.opBad);
  const side = readSide(source, attrs, m);
  if (attrs.has("reply") && attrs.has("send"))
    throw fail(
      source,
      attrs.get("send")!.at,
      state.lang === "ja"
        ? "reply と send はどちらか1つを書く"
        : "Write only one of reply and send",
    );
  const columns = state.columns(source, from, to, attrs, at);
  return {
    type: "edge",
    from,
    to,
    ...(label !== undefined ? { label } : {}),
    carry,
    ...(attrs.has("async") ? { async: true as const } : {}),
    ...(attrs.has("main") ? { main: true as const } : {}),
    ...(attrs.has("reply") ? { reply: true as const } : {}),
    ...(attrs.has("send") ? { send: true as const } : {}),
    ...(opMark ? { op: Number(opMark.value) } : {}),
    ...(side ? { labelSide: side } : {}),
    ...columns,
    ...edgePlacement(source, attrs, state),
  };
}

/** 段の中の線の行を読んで段に足し、読んだ線を返す。列の図の線の行と、最初の `step` より前の線の行は断る */
export function readEdgeLine(source: SourceLine, edge: RegExpExecArray, state: ParseState): EdgeEvent {
  if (state.kind === "lineup") throw fail(source, 0, state.m.lineupNoEdge);
  const step = state.inStep(source);
  const event = readEdge(source, edge, state);
  step.events.push(event);
  return event;
}

/** 線の行の両端と名前。名前は省ける。使う人が足した線のブロックの線は、矢印の代わりにそのブロックの名前 (`+<名前>`) を書く (#3399) */
export const line = (from: string, to: string, label: string | undefined, block?: string): string =>
  `${from} ${block ?? "->"} ${to}${label === undefined ? "" : `: ${name(label)}`}`;

export const reading: BlockReading<EdgeMessages> = {
  read: none("線の行は行の先頭の語を持たない。IDの次に -> が来る行を parser が見分けて readEdgeLine を呼ぶ"),
  print: {
    events: {
      // 枝分かれの図の線は、送る側の名前の札を書かない時の運ぶ物にする
      edge: (e, kind, diagram) =>
        `${line(e.from, e.to, e.label, e.block)}${attrs([...carryAttrs(e, kind, diagram.carry), ["op", num(e.op)], ["side", e.labelSide], ["out", e.out], ["in", e.in], ["via", viaText(e.via)], ["along", e.along === undefined ? undefined : e.along + "%"], ["at", num(e.at)], ["into", num(e.into)]], [...(e.main ? ["main"] : []), ...(e.async ? ["async"] : []), ...(e.reply ? ["reply"] : []), ...(e.send ? ["send"] : [])])}`,
    },
  },
  messages: {
    ja: {
      edgeShape: "線は <ID> -> <ID>: <線の名前> [<設定>] の形で書く",
      lineupNoEdge: "lineup (担当表) には線の行を書けない。カードは line の行で列の並びを書くと動く",
      opBad: "op は sequence (時系列図) の線にだけ、0以上の整数で書ける",
    },
    en: {
      edgeShape: "Write a line as <id> -> <id>: <label> [<attributes>]",
      lineupNoEdge: "A lineup diagram takes no edge lines. Chips move when a line line rewrites a lane",
      opBad: "op can be written only on lines of sequence diagrams, as a whole number of 0 or more",
    },
  },
};
