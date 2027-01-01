/** Kind-owned input blocks have their own notation instead of shared SVG blocks. */
import type { Kind } from "./catalog";
import { CHECKOUT_INPUTS } from "./inputs.gen";
import { PAIR_DECLARATIONS, STOCK_DECLARATIONS } from "@cardenelabs/dragon/site";

/**
 * 判定の表 (#3879) の行と、行に書ける属性。判定の表の種類の読み方が読む行で、ブロックの置き場を持たないので手で並べる。
 * `rule` の `as` は規則の名前、`fail` の `stop` はその後の列を照らさない印。`judge` の `note` は規則と例の `note` を押すと出る札で見せる印で、
 * `example` は札で見せる表の `note` を持つ規則と例の行にだけ書ける札の下の例の帯 (#3890)
 */
const JUDGE_INPUTS = [
  { name: "judge", fields: { pass: {}, block: {}, note: {} } },
  { name: "rule", fields: { as: {}, value: {}, note: {}, example: {} } },
  { name: "case", fields: { note: {}, example: {} } },
  { name: "fail", fields: { stop: {} } },
];

export const INPUT_KINDS = [
  {
    kind: "checkout" as const,
    words: ["kind:checkout"],
    blocks: CHECKOUT_INPUTS,
  },
  {
    kind: "judge" as const,
    words: ["kind:judge"],
    blocks: JUDGE_INPUTS,
  },
  {
    kind: "stock" as const,
    words: ["kind:stock"],
    blocks: STOCK_DECLARATIONS.map((name) => ({ name, fields: {} })),
  },
  {
    kind: "pairs" as const,
    words: ["kind:pairs"],
    blocks: PAIR_DECLARATIONS.map((name) => ({ name, fields: {} })),
  },
];

export const inputsOf = (kind: Kind) =>
  INPUT_KINDS.find((input) => input.kind === kind)?.blocks ?? [];
