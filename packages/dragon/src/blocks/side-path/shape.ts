/**
 * side-path のブロックの原本の形の欠片 (#3346、#3348)。
 *
 * build の時に原本の検査を書き出す script (`scripts/build-validator.mjs`) と検査だけが、形の欠片の一覧 (`blocks/shapes.ts`) から読む。
 * 描く時には要らないので定義 (`block.ts`) に置かず、描く時に読む塊に入れない。
 */
import type { BlockShape } from "../block";

export const shape: BlockShape = {
  definitions: {
    path: {
      description: "移れる道。送る側に始まりの印 start、受ける側に終わりの印 finish を書ける。どのステップにも出ない道は点線で描き、運ぶ物を走らせない",
      type: "object",
      additionalProperties: false,
      required: ["from", "to"],
      properties: {
        from: { $ref: "#/definitions/id" },
        to: { $ref: "#/definitions/id" },
        label: { $ref: "#/definitions/text" },
      },
    },
  },
};
