/**
 * hold のブロックの原本の形の欠片 (#3389)。
 *
 * build の時に原本の検査を書き出す script (`scripts/build-validator.mjs`) と検査だけが、形の欠片の一覧 (`blocks/shapes.ts`) から読む。
 * 描く時には要らないので定義 (`block.ts`) に置かず、描く時に読む塊に入れない。
 */
import type { BlockShape } from "../block";

export const shape: BlockShape = {
  field: { description: "配管の図の始めの値。残高と、残高でない値を宣言した順に並べる", type: "array", minItems: 1, items: { $ref: "#/definitions/hold" } },
  definitions: {
    amount: { description: "量。0 以上の十進の数を書いた字のまま持つ", type: "string", pattern: "^[0-9]+(\\.[0-9]+)?$" },
    hold: {
      description: "始めの値。残高は持ち主 box とトークン token と量 amount、残高でない値は持つ Contract box と名前 name と値 value",
      anyOf: [
        {
          type: "object",
          additionalProperties: false,
          required: ["box", "amount", "token"],
          properties: {
            box: { $ref: "#/definitions/id" },
            amount: { $ref: "#/definitions/amount" },
            token: { description: "トークンの名前。トークンの Contract の名前か、宣言しない決まった名前の ETH", type: "string", pattern: "^[^\\s,]+$" },
          },
        },
        {
          type: "object",
          additionalProperties: false,
          required: ["box", "name", "value"],
          properties: {
            box: { $ref: "#/definitions/id" },
            name: { $ref: "#/definitions/text" },
            value: { $ref: "#/definitions/text" },
            // 値の持ち分の線 (Tracelyth #133)。記法の読み手が足す `link` の欄 (Tracelyth #107) は、読み手 (readHoldLink) が作る形だけを通す。
            // 2人を結ぶ線が別の2人を結ぶことは形で書けないので、読み手が確かめる
            link: {
              description: "値の持ち分の線。2人を結ぶ線は from と to、1人の札は on だけを持ち、どちらも線の札に出す単位 unit を足せる。tank は数を残高と同じ槽で描く値で、ほかの欄を持たない",
              type: "object",
              additionalProperties: false,
              properties: {
                from: { $ref: "#/definitions/id" },
                to: { $ref: "#/definitions/id" },
                on: { $ref: "#/definitions/id" },
                unit: { type: "string", minLength: 1 },
                tank: { const: true },
              },
              oneOf: [
                { required: ["on"], not: { anyOf: [{ required: ["from"] }, { required: ["to"] }, { required: ["tank"] }] } },
                { required: ["from", "to"], not: { anyOf: [{ required: ["on"] }, { required: ["tank"] }] } },
                { required: ["tank"], maxProperties: 1 },
              ],
            },
          },
        },
      ],
    },
  },
  events: {
    move: {
      description: "トークンの Contract box が、送り手 from の残高から受け手 to へ量 amount を移す。配管の図だけが書ける",
      type: "object",
      additionalProperties: false,
      required: ["type", "box", "amount", "from", "to"],
      properties: {
        type: { const: "move" },
        box: { $ref: "#/definitions/id" },
        amount: { $ref: "#/definitions/amount" },
        from: { $ref: "#/definitions/id" },
        to: { $ref: "#/definitions/id" },
      },
    },
  },
};
