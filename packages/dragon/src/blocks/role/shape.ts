/**
 * role のブロックの原本の形の欠片 (#3346、#3348)。
 *
 * build の時に原本の検査を書き出す script (`scripts/build-validator.mjs`) と検査だけが、形の欠片の一覧 (`blocks/shapes.ts`) から読む。
 * 描く時には要らないので定義 (`block.ts`) に置かず、描く時に読む塊に入れない。
 */
import type { BlockShape } from "../block";

export const shape: BlockShape = {
  field: { type: "array", minItems: 1, items: { $ref: "#/definitions/role" } },
  definitions: {
    role: {
      description: "役。カードを持たずに動く者で、箱の上にラベルとして並び、ステップの中の role の出来事で光る",
      type: "object",
      additionalProperties: false,
      required: ["id"],
      properties: {
        id: { $ref: "#/definitions/id" },
        note: { description: "役のラベルの名前の下の一言", $ref: "#/definitions/text" },
      },
    },
  },
  events: {
    role: {
      description: "このステップで役 role が動く。担当表だけが書ける。役のラベルの縁が光る",
      type: "object",
      additionalProperties: false,
      required: ["type", "role"],
      properties: {
        type: { const: "role" },
        role: { $ref: "#/definitions/id" },
      },
    },
  },
};
