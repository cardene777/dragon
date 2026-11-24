/**
 * 量の目盛りのブロックの原本の形の欠片 (#3880)。
 *
 * build の時に原本の検査を書き出す script (`scripts/build-validator.mjs`) と検査だけが、形の欠片の一覧 (`blocks/shapes.ts`) から読む。
 * 描く時には要らないので定義 (`block.ts`) に置かず、描く時に読む塊に入れない。
 * 目盛りを置ける図の種類 (手順の図と列の図) のほかの図が `blocks.gauge` を持たない決まりは、骨組み (`schemas/base.schema.json`) が持つ
 */
import type { BlockShape } from "../block";

export const shape: BlockShape = {
  field: { type: "array", minItems: 1, items: { $ref: "#/definitions/gauge" } },
  definitions: {
    gauge: {
      description: "量の目盛り。on の箱のすぐ下か、on を書かない時は図の上の帯に置き、段の中の gauge の出来事の総量まで棒を伸ばす",
      type: "object",
      additionalProperties: false,
      required: ["id", "name"],
      properties: {
        id: { $ref: "#/definitions/id" },
        name: { $ref: "#/definitions/text" },
        on: { description: "量を持つ箱の名札", $ref: "#/definitions/id" },
        limit: { description: "上限。書かない目盛りは棒を描かず値と単位だけを出す", type: "number", exclusiveMinimum: 0 },
        unit: { description: "値の後ろに出す単位", $ref: "#/definitions/text" },
        over: { description: "上限を超えた段に目盛りの下に出す札の字。書かない時は既定の字", $ref: "#/definitions/text" },
      },
    },
  },
  events: {
    gauge: {
      description: "目盛り gauge の量を、その段の総量 value にする。書かない段は前の段の値を保つ",
      type: "object",
      additionalProperties: false,
      required: ["type", "gauge", "value"],
      properties: {
        type: { const: "gauge" },
        gauge: { $ref: "#/definitions/id" },
        value: { description: "その段の総量。0 以上の数", type: "number", minimum: 0 },
      },
    },
  },
};
