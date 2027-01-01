/**
 * box のブロックの原本の形の欠片 (#3346、#3348)。
 *
 * build の時に原本の検査を書き出す script (`scripts/build-validator.mjs`) と検査だけが、形の欠片の一覧 (`blocks/shapes.ts`) から読む。
 * 描く時には要らないので定義 (`block.ts`) に置かず、描く時に読む塊に入れない。
 */
import type { BlockShape } from "../block";
import { LANE_MOST } from "../line/block";

export const shape: BlockShape = {
  field: { type: "array", items: { $ref: "#/definitions/box" } },
  definitions: {
    box: {
      type: "object",
      additionalProperties: false,
      required: ["id", "name"],
      properties: {
        size: { $ref: "#/definitions/placedSize" },
        move: { $ref: "#/definitions/placedMove" },
        id: { $ref: "#/definitions/id" },
        name: { $ref: "#/definitions/text" },
        main: { const: true },
        parent: { $ref:"#/definitions/id" },
        amount: { $ref:"#/definitions/text" },
        sub: { $ref: "#/definitions/text" },
        example: {
          description: "札で見せる図 (根の note が pop) の札の下に、灰色の帯で出す例 (#3877)。sub を持つ箱だけが持てる",
          $ref: "#/definitions/text",
        },
        color: { $ref: "#/definitions/color" },
        fill: { $ref: "#/definitions/boxFill" },
        pattern: { $ref: "#/definitions/boxPattern" },
        border: { $ref: "#/definitions/boxBorder" },
        icon: { $ref: "#/definitions/iconField" },
        region: { $ref: "#/definitions/id" },
        link: { description: "飛び先。描いた図ではこの箱がここへの link になる", $ref: "#/definitions/url" },
        block: { description: "使う人が足した、箱を元にしたブロックの名前。形と色はその定義から読む", $ref: "#/definitions/userBlockName" },
        order: {
          description: "列の図の箱の並べ方。none は順番の無い置き場で、チップを格子に並べる。書かない箱は上から実行する札で、チップを line に書いた順に積む",
          enum: ["none"],
        },
        limit: {
          description: `列の図の箱に並べられる札の数の上限。1 から ${LANE_MOST} までの整数で、line がこの数を超える札を並べられない。層の見た目 (layers) の箱には書けない`,
          type: "integer",
          minimum: 1,
          maximum: LANE_MOST,
        },
        time: {
          description: "回り続ける図の時計の文字盤の見た目 (shape: clock) と輪を開いた帯の見た目 (shape: band) の手順の長さと、列の図の階段の見た目 (shape: stairs) の層の時間",
          $ref: "#/definitions/boxTime",
        },
        mark: {
          description: "持ち主ごとのカードの図の列で出す印の語。カードの mark でこの列を選ぶと、この列に載るそのカードの写しにこの語の札を出す",
          $ref: "#/definitions/text",
        },
      },
    },
  },
};
