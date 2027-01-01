/**
 * `node` のブロックの読み方 (#3349)。読む処理と書き戻す処理と日英の誤りの文を、入口に置く定義 (`block.ts`) と分けて持つ。
 * 軽い入口は、後から読む図の種類の個別ブロックの読み方を、書いた図が使う時に読む
 */
import { attrs, quote, shown } from "../../print-kit";
import { fail, ID, readDeclared, skipSpaces } from "../../read-kit";
import type { SourceLine } from "../../tokenize";
import type { BlockReading, ParseState } from "../block";
import { treeAttributes } from "../leaf/read";
import { OF, type TreeNode } from "../definition-values";

export interface NodeMessages {
  nodeShape: string;
  mixedTree: string;
  /** 子に書いた名札 (`id`) を、まだ葉か親で書いていない */
  noTreeChild: (id: string) => string;
  /** 子に書いた名札 (`id`) が、`box` の行で置いた箱 */
  notTreeBox: (id: string) => string;
  /** 子に書いた名札 (`id`) が、もう別の親の子 */
  twoParents: (id: string) => string;
  /** 親を持たない木の箱 (`id`) が、根 (`root`) のほかに残る */
  manyRoots: (id: string, root: string) => string;
}

/**
 * 木の図の `node <名札> of <子>, <子> [hash: <hash>]` の行。子は前に書いた葉か親で、まだ親を持たない箱に限る。
 * 子は `,` で区切り、`[` か行の終わりで終わる
 */
function readNode(source: SourceLine, state: ParseState): TreeNode {
  const { m } = state;
  const tree = state.figure.tree;
  const { boxes: trees, parents } = tree;
  const text = source.text;
  const split = [...text.matchAll(/"(?:[^"\\]|\\.)*"|\[|\s+(of|in)\s+/gu)].find(
    (match) => match[0] === "[" || match[1],
  );
  const prefix = split?.index ?? text.length;
  const { id, idAt, name } = readDeclared(
    { ...source, text: text.slice(0, prefix).trimEnd() },
    "node",
    [],
    m,
  );
  const bottomUp = split?.[1] === OF;
  const direction = bottomUp ? "bottom" : "top";
  if (tree.direction && tree.direction !== direction) throw fail(source, prefix, m.mixedTree);
  tree.direction = direction;
  state.declare(source, id, idAt);
  const show = name === undefined ? {} : { name };
  if (!bottomUp) {
    const parentAt = split?.[1] === "in" ? prefix + split[0].length : undefined;
    const parent = parentAt === undefined ? undefined : /^[^\s[]+/u.exec(text.slice(parentAt))?.[0];
    if (parentAt !== undefined && (parent === undefined || !ID.test(parent)))
      throw fail(source, parentAt, m.nodeShape);
    if (parent !== undefined) {
      if (!trees.has(parent)) throw fail(source, parentAt!, m.noTreeChild(parent));
      parents.set(id, parent);
    }
    const rest = parentAt === undefined ? prefix : skipSpaces(text, parentAt + parent!.length);
    if (rest < text.length && text[rest] !== "[") throw fail(source, rest, m.nodeShape);
    trees.set(id, { source, at: idAt });
    return {
      type: "node",
      id,
      ...show,
      ...(parent === undefined ? {} : { parent }),
      ...treeAttributes(source, rest, state.attrs.node ?? [], state),
    };
  }
  const children: string[] = [];
  let end = prefix + split[0].length;
  for (;;) {
    const start = skipSpaces(text, end);
    end = start;
    while (end < text.length && text[end] !== "," && text[end] !== "[") end++;
    const child = text.slice(start, end).trim();
    if (child === "" || !ID.test(child)) throw fail(source, start, m.nodeShape);
    if (!trees.has(child)) throw fail(source, start, state.declared(child) && child !== id ? m.notTreeBox(child) : m.noTreeChild(child));
    if (parents.has(child)) throw fail(source, start, m.twoParents(child));
    parents.set(child, id);
    children.push(child);
    if (text[end] !== ",") break;
    end++;
  }
  trees.set(id, { source, at: idAt });
  return {
    type: "node",
    id,
    ...show,
    children,
    ...treeAttributes(source, end, state.attrs.node ?? [], state),
  };
}

export const reading: BlockReading<NodeMessages> = {
  // 木の形は全ての行を読んでから確かめる。親を持たない木の箱が 2 つ以上なら、書いた順で 2 つ目を示す
  verify: (state) => {
    const { boxes, parents } = state.figure.tree;
    const [root, stray] = [...boxes.keys()].filter((id) => !parents.has(id));
    const strayAt = stray === undefined ? undefined : boxes.get(stray);
    if (root !== undefined && stray !== undefined && strayAt) throw fail(strayAt.source, strayAt.at, state.m.manyRoots(stray, root));
  },
  read: {
    node: (source, state) => {
      const step = state.inStep(source);
      step.events.push(readNode(source, state));
    },
  },
  print: {
    events: {
      node: (e) =>
        `node ${e.id}${e.name === undefined || e.name === e.id ? "" : e.children || e.parent ? ` as ${quote(e.name)}` : shown(e.id, e.name)}${e.children ? ` ${OF} ${e.children.join(", ")}` : e.parent ? ` in ${e.parent}` : ""}${attrs(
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
      mixedTree: "同じ木に親を指す in と子を指す of は混ぜられない",
      nodeShape: "node は node <名札> of <子>, <子> [hash: <hash>] の形で書く",
      noTreeChild: (id) => `${id} という葉か親はまだ書いていない。子は前に leaf か node で書いた名札にする`,
      notTreeBox: (id) => `${id} は box の行で置いた箱で、木の箱でない。子は leaf か node で書いた名札にする`,
      twoParents: (id) => `${id} はもう別の親の子になっている。木の箱の親は 1 つだけ`,
      manyRoots: (id, root) => `${id} が親を持たないまま残る。木の根は 1 つだけで、${id} も ${root} も最後に 1 つの根へ組む`,
    },
    en: {
      mixedTree: "Do not mix in for parents with of for children in the same tree",
      nodeShape: "Write a node as node <id> of <child>, <child> [hash: <hash>]",
      noTreeChild: (id) => `No leaf or node named ${id} has been written yet. A child must be an id written earlier with leaf or node`,
      notTreeBox: (id) => `${id} is a box from a box line, not a tree box. A child must be an id written with leaf or node`,
      twoParents: (id) => `${id} is already a child of another node. A tree box has only one parent`,
      manyRoots: (id, root) => `${id} is left without a parent. A tree has one root, so join ${id} and ${root} under one root by the end`,
    },
  },
};
