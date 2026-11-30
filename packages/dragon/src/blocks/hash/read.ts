/**
 * `hash` のブロックの読み方 (#3536)。読む処理と書き戻す処理と日英の誤りの文を、入口に置く定義 (`block.ts`) と分けて持つ。
 * 軽い入口は、後から読む図の種類の個別ブロックの読み方を、書いた図が使う時に読む。
 *
 * 試す図の `node <親> of <子>, <子>` の行は、直前の `hash` の行の木の親として読む。木の図の親の行と同じ形で、`hash` の属性は書かない (hash は中身から出す)。
 * 葉 (親でない子) は同じ名札のチップ (`item`) を持ち、子は 1 つの親だけに属し、根 (どの親の子でもない親) は 1 つにする
 */
import { attrs } from "../../print-kit";
import { fail, readDeclared } from "../../read-kit";
import type { TryPart } from "../../schema";
import type { SourceLine } from "../../tokenize";
import { leavesOf } from "../../try-state";
import { needed, refer } from "../../try-read";
import type { BlockReading, ParseState } from "../block";

/** `node <親> of <子>, <子>` */
const NODE = /^node\s+(\S+)\s+of\s+(.+)$/du;

type HashPart = Extract<TryPart, { type: "hash" }>;

export interface HashMessages {
  hashShape: string;
  /** 木の部品の親の行の形 */
  hashNodeShape: string;
  /** `hash` の行より前に親の行を書いた */
  hashNodeFirst: string;
  /** 親の行を段の中に書いた */
  hashNodeInStep: string;
  /** 子 `id` を 2 つの親に書いた */
  hashChildTwice: (id: string) => string;
  /** 根が 1 つでない */
  hashOneRoot: (part: string) => string;
  /** 葉 `id` と同じ名札のチップが無い */
  hashLeafItem: (id: string) => string;
  /** 木 `part` に葉 `item` が無い (入力の帯が送ったチップの名前) */
  hashLeaf: (part: string, item: string) => string;
  /** 親を持たない木の部品 */
  hashNoNode: (part: string) => string;
}

/** `hash <名札> [into: <記録の列>]` の行。続く `node` の行で木を組む */
function readHash(source: SourceLine, state: ParseState): void {
  const { m } = state;
  if (state.current()) throw fail(source, 0, m.tryPartInStep("hash"));
  const declared = readDeclared(source, "hash", state.attrs.hash ?? [], m);
  if (declared.name !== undefined) throw fail(source, 0, m.hashShape);
  state.declare(source, declared.id, declared.idAt);
  const open = source.text.indexOf("[");
  const into = needed(source, declared.attrs, "hash", "into", open < 0 ? source.text.length : open, state);
  refer(source, into, ["log"], state);
  const part: HashPart = { type: "hash", id: declared.id, into: into.value, nodes: [] };
  state.figure.try.parts.push(part);
  state.figure.try.pending.push(() => {
    if (part.nodes.length === 0) throw fail(source, 0, m.hashNoNode(part.id));
    const children = new Set(part.nodes.flatMap((n) => n.of));
    if (part.nodes.filter((n) => !children.has(n.id)).length !== 1) throw fail(source, 0, m.hashOneRoot(part.id));
    for (const leaf of leavesOf(part))
      if (!state.figure.try.items.some((item) => item.id === leaf)) throw fail(source, 0, m.hashLeafItem(leaf));
  });
}

/** 試す図の `node` の行。直前の `hash` の行の木の親 */
function readNode(source: SourceLine, state: ParseState): void {
  const { m } = state;
  if (state.current()) throw fail(source, 0, m.hashNodeInStep);
  const found = NODE.exec(source.text);
  const id = found?.[1];
  const rest = found?.[2];
  if (!found || id === undefined || rest === undefined) throw fail(source, 0, m.hashNodeShape);
  const tree = [...state.figure.try.parts].reverse().find((p): p is HashPart => p.type === "hash");
  if (!tree) throw fail(source, 0, m.hashNodeFirst);
  state.declare(source, id, found.indices?.[1]?.[0] ?? 0);
  const restAt = found.indices?.[2]?.[0] ?? 0;
  const of = rest.split(",").map((child) => child.trim());
  if (of.length < 2 || of.some((child) => child === "")) throw fail(source, restAt, m.hashNodeShape);
  for (const child of of) {
    if (tree.nodes.some((n) => n.of.includes(child)) || of.indexOf(child) !== of.lastIndexOf(child))
      throw fail(source, source.text.indexOf(child, restAt), m.hashChildTwice(child));
  }
  tree.nodes.push({ id, of });
}

export const reading: BlockReading<HashMessages> = {
  take: (source, state, view) => {
    if (view.word !== "node") return false;
    readNode(source, state);
    return true;
  },
  read: { hash: readHash },
  print: {
    part: (part) =>
      part.type === "hash"
        ? [`hash ${part.id}${attrs([["into", part.into]])}`, ...part.nodes.map((n) => `node ${n.id} of ${n.of.join(", ")}`)].join("\n")
        : "",
  },
  messages: {
    ja: {
      hashShape: "hash は hash <名札> [into: <記録の列>] の形で書き、続く node <親> of <子>, <子> の行で木を組む",
      hashNodeShape: "試す図の node は node <親> of <子>, <子> の形で、子を 2 つ以上書く",
      hashNodeFirst: "試す図の node の行は木の部品の親なので、先に hash <名札> [into: <記録の列>] の行を書く",
      hashNodeInStep: "試す図の node の行は最初の step より前に書く木の部品の親。段の中では ask で葉の中身を送る",
      hashChildTwice: (id) => `${id} はもう別の親の子に書いた。子は 1 つの親だけに書く`,
      hashOneRoot: (part) => `${part} の木は、どの親の子でもない親 (根) を 1 つだけ持つ`,
      hashLeafItem: (id) => `葉 ${id} の中身を持つ item ${id} [<欄>: <中身>] の行が無い`,
      hashLeaf: (part, item) => `${part} の木に ${item} という葉は無い`,
      hashNoNode: (part) => `${part} の木に親が無い。hash の行の後ろに node <親> of <子>, <子> の行を書く`,
    },
    en: {
      hashShape: "Write a hash as hash <id> [into: <log>], and build the tree with node <parent> of <child>, <child> lines after it",
      hashNodeShape: "In a try diagram, write node as node <parent> of <child>, <child> with two or more children",
      hashNodeFirst: "In a try diagram, a node line is a parent of a hash tree, so write hash <id> [into: <log>] first",
      hashNodeInStep: "In a try diagram, a node line is a parent of the hash tree written before the first step. Inside a step, send a leaf's contents with ask",
      hashChildTwice: (id) => `${id} is already a child of another parent. Write each child under one parent`,
      hashOneRoot: (part) => `The tree ${part} has exactly one parent that is no other parent's child (the root)`,
      hashLeafItem: (id) => `No item ${id} [<field>: <contents>] line holds the contents of the leaf ${id}`,
      hashLeaf: (part, item) => `The tree ${part} has no leaf named ${item}`,
      hashNoNode: (part) => `The tree ${part} has no parent. Write node <parent> of <child>, <child> lines after the hash line`,
    },
  },
};

