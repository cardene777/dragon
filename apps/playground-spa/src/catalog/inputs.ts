/** Kind-owned input blocks have their own notation instead of shared SVG blocks. */
import type { Kind } from './catalog';
import { CHECKOUT_INPUTS } from './inputs.gen';

/**
 * 判定の表 (#3879) の行と、行に書ける属性。判定の表の種類の読み方が読む行で、ブロックの置き場を持たないので手で並べる。
 * `rule` の `as` は規則の名前、`fail` の `stop` はその後の列を照らさない印。`judge` の `note` は規則と例の `note` を押すと出る札で見せる印で、
 * `example` は札で見せる表の `note` を持つ規則と例の行にだけ書ける札の下の例の帯 (#3890)
 */
const JUDGE_INPUTS = [
  { name: 'judge', fields: { pass: {}, block: {}, note: {} } },
  { name: 'rule', fields: { as: {}, value: {}, note: {}, example: {} } },
  { name: 'case', fields: { note: {}, example: {} } },
  { name: 'fail', fields: { stop: {} } },
];

/** 物の集まりの図 (#4178) の宣言と段の中の行。種類の読み方が読むので、ブロックの置き場を持たない */
const STOCK_INPUTS = [
  { name: 'queue', fields: {} },
  { name: 'table', fields: {} },
  { name: 'row', fields: {} },
  { name: 'pool', fields: {} },
  { name: 'rule', fields: {} },
  { name: 'item', fields: {} },
  { name: 'event', fields: {} },
  { name: 'input', fields: {} },
  { name: 'point', fields: {} },
  { name: 'unlock', fields: {} },
  { name: 'use', fields: {} },
  { name: 'make', fields: {} },
  { name: 'check', fields: {} },
  { name: 'fail', fields: {} },
  { name: 'refuse', fields: {} },
  { name: 'line', fields: {} },
  { name: 'pick', fields: {} },
  { name: 'diff', fields: {} },
  { name: 'set', fields: {} },
  { name: 'note', fields: {} },
];

/** 部品の対応の図 (#4178) の宣言と段の中の行。種類の読み方が読むので、ブロックの置き場を持たない */
const PAIRS_INPUTS = [
  { name: 'side', fields: {} },
  { name: 'part', fields: {} },
  { name: 'pair', fields: {} },
  { name: 'example', fields: {} },
  { name: 'differ', fields: {} },
];

export const INPUT_KINDS = [{
  kind: 'checkout' as const,
  words: ['kind:checkout'],
  blocks: CHECKOUT_INPUTS,
}, {
  kind: 'judge' as const,
  words: ['kind:judge'],
  blocks: JUDGE_INPUTS,
}, {
  kind: 'stock' as const,
  words: ['kind:stock'],
  blocks: STOCK_INPUTS,
}, {
  kind: 'pairs' as const,
  words: ['kind:pairs'],
  blocks: PAIRS_INPUTS,
}];

export const inputsOf = (kind: Kind) => INPUT_KINDS.find(input => input.kind === kind)?.blocks ?? [];
