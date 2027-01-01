/**
 * choice のブロックの原本の形の欠片 (#3561)。
 *
 * build の時に原本の検査を書き出す script (`scripts/build-validator.mjs`) と検査だけが、形の欠片の一覧 (`blocks/shapes.ts`) から読む。
 * 描く時には要らないので定義 (`block.ts`) に置かず、描く時に読む塊に入れない。
 */
import type { BlockShape } from "../block";

export const shape: BlockShape = {
  field: { type: "array", minItems: 1, items: { $ref: "#/definitions/choice" } },
  definitions: {
    choice: {
      description: "手順の図の判断。ひし形の中に問いを置き、出る線は 2 本まで",
      type: "object",
      additionalProperties: false,
      required: ["id", "name"],
      properties: {
        size: { $ref: "#/definitions/placedSize" },
        move: { $ref: "#/definitions/placedMove" },
        id: { $ref: "#/definitions/id" },
        name: { $ref: "#/definitions/text" },
      },
    },
  },
};
