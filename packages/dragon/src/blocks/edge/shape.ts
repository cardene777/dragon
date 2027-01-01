/**
 * edge のブロックの原本の形の欠片 (#3346、#3348)。
 *
 * build の時に原本の検査を書き出す script (`scripts/build-validator.mjs`) と検査だけが、形の欠片の一覧 (`blocks/shapes.ts`) から読む。
 * 描く時には要らないので定義 (`block.ts`) に置かず、描く時に読む塊に入れない。
 */
import type { BlockShape } from "../block";

export const shape: BlockShape = {
  events: {
    edge: {
      description: "線。運ぶ物を載せて送る側から受ける側へ走る",
      type: "object",
      additionalProperties: false,
      required: ["type", "from", "to", "carry"],
      not: { required: ["reply", "send"] },
      properties: {
        out: { $ref: "#/definitions/placementPort" },
        in: { $ref: "#/definitions/placementPort" },
        via: {
          type: "object",
          additionalProperties: false,
          required: ["box", "side"],
          properties: {
            box: { $ref: "#/definitions/id" },
            side: { enum: ["above", "below", "left", "right"] },
          },
        },
        along: { type: "number", minimum: 0, maximum: 100 },
        type: { const: "edge" },
        from: { $ref: "#/definitions/id" },
        to: { $ref: "#/definitions/id" },
        label: { $ref: "#/definitions/text" },
        carry: { $ref: "#/definitions/carry" },
        async: { description: "返事を待たずに渡す", const: true },
        reply: { description: "返事の破線にする", const: true },
        send: { description: "送る実線にする", const: true },
        main: { description: "構成図で線と両端の箱の縁を強調する", const: true },
        op: {
          description:
            "線を起こした記録の操作の番号 (Tracelyth #93)。描いた部品が data-op で持ち、外の画面がコードの行と結ぶ",
          type: "integer",
          minimum: 0,
        },
        labelSide: {
          description: "線の名前を置く側 (寄せの指示)",
          enum: ["above", "below", "left", "right"],
        },
        at: {
          description: "時間軸の図の拡大の帯で、線を引く列の目盛り",
          $ref: "#/definitions/unit",
        },
        into: {
          description: "時間軸の図の拡大の帯で、受ける箱を選ぶ列の目盛り。書かなければ at の列",
          $ref: "#/definitions/unit",
        },
        block: {
          description: "使う人が足した、線を元にしたブロックの名前。線の形と色はその定義から読む",
          $ref: "#/definitions/userBlockName",
        },
      },
    },
  },
};
