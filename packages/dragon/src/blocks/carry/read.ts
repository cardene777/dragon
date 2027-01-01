/**
 * `carry` のブロックの読み方 (#3349)。読む処理と書き戻す処理と日英の誤りの文を、入口に置く定義 (`block.ts`) と分けて持つ。
 * 軽い入口は、後から読む図の種類の個別ブロックの読み方を、書いた図が使う時に読む
 */
import type { Messages } from "../../messages";
import { type Attr, fail, isOneOf, list } from "../../read-kit";
import type { DiagramEvent } from "../../schema";
import type { SourceLine } from "../../tokenize";
import { type BlockReading, type KindName, none } from "../block";
import { block, CARRIES, type Carry, type CarryPreference } from "./block";
import { readIcon } from "../icon/read";
import { fits } from "../usable";
import type { Kind } from "../../kinds/kind";

export interface CarryMessages {
  badCarry: string;
  carryTwice: string;
  carryHeader: string;
  carrySourceIcon: (from: string) => string;
}

export function readCarryHead(
  source: SourceLine,
  carried: Attr | undefined,
  kind: Kind,
  m: Messages,
): CarryPreference | undefined {
  if (!carried) return undefined;
  if (!fits(block, kind)) throw fail(source, carried.at, m.carryHeader);
  return readPreference(source, carried, m);
}

function readPreference(source: SourceLine, carried: Attr, m: Messages): CarryPreference {
  if (isOneOf(CARRIES, carried.value)) return { kind: carried.value };
  if (carried.value === "tag") throw fail(source, carried.at, m.badCarry);
  readIcon(source, new Map([["icon", carried]]), m);
  return { kind: "icon", name: carried.value };
}

export const carryValue = (carry: CarryPreference | undefined): string | undefined =>
  carry?.kind === "icon" ? carry.name : carry?.kind;

/** 線の行の属性から運ぶ物を読む。`from` は線の送る側の名札、`kind` は図の種類 */
export function readCarry(
  source: SourceLine,
  attrs: Map<string, Attr>,
  from: string,
  kind: KindName,
  m: Messages,
  head?: Attr,
  icon?: string,
): Carry {
  const tag = attrs.get("tag");
  const carried = attrs.get("carry");
  if (tag && carried) throw fail(source, Math.max(tag.at, carried.at), m.carryTwice);
  if ((carried ?? (tag ? undefined : head))?.value === "from" && !icon)
    throw fail(source, carried?.at ?? 0, m.carrySourceIcon(from));
  // 枝分かれの図の線は札を動かす線で、書かなければ送る側の名前の札を運ぶ
  let carry: Carry = kind === "git" && !head ? { kind: "tag", text: from } : { kind: "envelope" };
  if (tag) carry = { kind: "tag", text: tag.value };
  else if (carried) carry = readPreference(source, carried, m);
  return carry;
}

/** 線の行に書く運ぶ物の属性。書かない時に運ぶ物 (枝分かれの図は送る側の名前の札、ほかの図は封筒) なら何も書かない */
export function carryAttrs(
  e: Extract<DiagramEvent, { type: "edge" }>,
  kind: KindName,
  head?: CarryPreference,
): [string, string][] {
  // 運ぶ物を持たない線は、記法が足す既定の運ぶ物の線と同じに書く。HTMLの形の図は既定の運ぶ物を書かない (#3908)
  const carry =
    (e.carry as typeof e.carry | undefined) ??
    (kind === "git" ? { kind: "tag" as const, text: e.from } : { kind: "envelope" as const });
  if (carry.kind === "envelope") return [];
  if (carry.kind === "tag")
    return !head && kind === "git" && carry.text === e.from ? [] : [["tag", carry.text]];
  return [["carry", carryValue(carry)!]];
}

export const reading = {
  read: none("運ぶ物は線の行の設定で、行の先頭の語を持たない。線の行を読む処理が readCarry を呼ぶ"),
  print: none("運ぶ物は線の行の設定で、線の行を書き戻す処理が carryAttrs を呼んで書く"),
  messages: {
    ja: {
      badCarry: `carry は絵の名前か ${list(CARRIES)}。文字のラベルは tag: <値> で書く`,
      carryTwice: "運ぶものは1本の線に1つまで。carry と tag は一緒に書かない",
      carryHeader: "この種類の図の先頭には carry を書けない",
      carrySourceIcon: (from) => `carry: from の出発箱 ${from} に icon がない`,
    },
    en: {
      badCarry: `Use an icon name or one of ${list(CARRIES)} for carry. Write a tag as tag: <value>`,
      carryTwice: "A line carries one thing. Do not write carry and tag together",
      carryHeader: "This kind of diagram does not accept carry on its header",
      carrySourceIcon: (from) => `The source box ${from} needs an icon for carry: from`,
    },
  },
} satisfies BlockReading<CarryMessages>;
