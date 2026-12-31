/**
 * 図の種類の分け方。カタログの一覧と概要の頁が、この並びで図を見せる。
 *
 * 種類は見せたい事で分ける。どの種類も1つの組にだけ入れ、組の中はよく使う順に並べる。
 * 名前は `text.ts` と `english.ts` の `shelf.kinds` と `kindGroups` が持つ。
 */
import type { Diagram } from "@cardenelabs/dragon/light";

type Kind = Diagram["kind"];

export const KIND_GROUPS = {
  build: ["architecture", "pipe", "layers"],
  order: ["flow", "sequence", "state", "steps", "cycle", "git"],
  link: ["er", "mind", "tree", "match", "net"],
  number: ["chart", "time", "plan", "sankey", "sum", "scale", "heat", "stat"],
  compare: ["judge", "matrix", "compare", "table", "venn", "pairs"],
  part: ["lineup", "cards", "nest", "parts", "stock", "try", "checkout"],
} as const satisfies Record<string, readonly Kind[]>;

export type KindGroup = keyof typeof KIND_GROUPS;
export const GROUP_NAMES = Object.keys(KIND_GROUPS) as KindGroup[];

/** 使い方の頁での、図の種類の節の名札。`steps` は段の節が先に使っているので、ステップ図だけ別の名札にする */
export type KindSection = Exclude<Kind, "steps"> | "step-diagram";
export const kindSection = (kind: Kind): KindSection => (kind === "steps" ? "step-diagram" : kind);

type Never<T extends never> = T;
/** 図の種類を足して組へ入れ忘れると、足りない種類の名前を挙げて型の検査で落ちる */
export type NotGrouped = Never<Exclude<Kind, (typeof KIND_GROUPS)[KindGroup][number]>>;
