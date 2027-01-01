/**
 * press のブロックの原本の形の欠片 (#3346、#3348)。
 *
 * build の時に原本の検査を書き出す script (`scripts/build-validator.mjs`) と検査だけが、形の欠片の一覧 (`blocks/shapes.ts`) から読む。
 * 描く時には要らないので定義 (`block.ts`) に置かず、描く時に読む塊に入れない。
 */
import type { BlockShape } from "../block";

export const shape: BlockShape = {
  events: {
    press: {
      description: "ボタン press を押す。シミュレーション図だけが書ける。ボタンの待ち行列の上からカードを取り出し、ブロックの列の新しいブロックへ移す",
      type: "object",
      additionalProperties: false,
      required: ["type", "press"],
      properties: {
        type: { const: "press" },
        press: { $ref: "#/definitions/id" },
      },
    },
  },
};
