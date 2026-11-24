/** `docs/design/base/GRAMMAR.md` の部品と使い方の表の、量の目盛りの行 (#3880) */
import type { BlockRule } from "../../gallery";

export const rule: BlockRule = [
  {
    part: "量の目盛り",
    rule: "量を持つ箱のすぐ下 (箱を指さない目盛りは図の上の帯) に、名前と「40 / 100 USDC」の字と横の棒。上限は棒の 8 割の所の点線と「上限」の字。上限を超えた分だけを赤で伸ばし、値の字を赤にして目盛りの下に赤い札を出す。値が変わった段は棒の右に増えた量の札。同じ箱の目盛りは宣言した順に縦に積む",
    name: "`LOOK.gauge` と `TYPE.gaugeName`",
  },
];
