/**
 * item のブロックの原本の形の欠片 (#3346、#3348)。
 *
 * build の時に原本の検査を書き出す script (`scripts/build-validator.mjs`) と検査だけが、形の欠片の一覧 (`blocks/shapes.ts`) から読む。
 * 描く時には要らないので定義 (`block.ts`) に置かず、描く時に読む塊に入れない。
 */
import type { BlockShape } from "../block";
import { LABEL_MOST } from "./block";
import { LAYERS_MOST, LINEUP_SHAPES } from "./limits";

export const shape: BlockShape = {
  // 列の図のチップと試す図のチップは形が違うので、チップの形は図の種類の決まり (骨組みの `item` の `items`) が選ぶ (#3337)
  field: { type: "array", minItems: 1, description: "カード。担当表とシミュレーション図だけが書け、形は図の種類の決まりが持つ" },
  definitions: {
    item: {
      description: "カード。color を書かないカードは薄い色で、label を書かないカードは名前を出す。note を書いたカードは図の下の凡例にその説明を出す",
      type: "object",
      additionalProperties: false,
      required: ["id"],
      properties: {
        id: { $ref: "#/definitions/id" },
        color: { $ref: "#/definitions/color" },
        label: { description: "カードに載せる文字", type: "string", minLength: 1, maxLength: LABEL_MOST },
        note: { description: "図の下の凡例に出す、カードの説明", $ref: "#/definitions/text" },
      },
    },
    // 列の図の見た目 (#3625)。列の図の決まりはチップのブロックが持つので、骨組みの根の `lineup` の欄が引く形もここに置く
    lineupLook: {
      description:
        "担当表の見た目。layers は箱を書いた順に上から横の帯に重ね、カードがステップごとに帯を下りて、帯ごとの note を印に残す。stations は箱を書いた順に1本の流れの線の上の駅にし、カードを駅の下に積んで、カードが線の上を次の駅へ走る。stairs は layers の帯を下の層ほど右へずらした階段にし、箱の time を層の時間にして経った時間の目盛りと針を添える",
      type: "object",
      additionalProperties: false,
      anyOf: [{ required: ["shape"] }, { required: ["unit"] }],
      properties: {
        shape: { description: "担当表の見た目の名前", enum: [...LINEUP_SHAPES] },
        unit: { description: "列にいる物を数える単位", $ref: "#/definitions/text" },
      },
    },
    // 層の見た目と階段の見た目 (#3640) の列の図の箱と出来事。層の見た目で描かない物を、受け付けたまま描かずに捨てないよう断る
    layersBoxes: {
      description: "層の見た目と階段の見た目の担当表の箱。8つまでで、順番のない置き場にできず、上限 (limit) を持たない",
      maxItems: LAYERS_MOST,
      items: { properties: { order: { $ref: "#/definitions/absent" }, limit: { $ref: "#/definitions/absent" } } },
    },
    notLayersEvent: {
      description: "担当表の層の見た目と階段の見た目で描かない出来事 (封、開ける、選ぶ、ラベル、役) を書けない",
      not: { required: ["type"], properties: { type: { enum: ["seal", "open", "pick", "stamp", "role"] } } },
    },
    // 流れの線の見た目 (#3624) の列の図の出来事。流れの線で描かない物を、受け付けたまま描かずに捨てないよう断る。役は流れの線でも描く
    notStationsEvent: {
      description: "担当表の流れの線の見た目で描かない出来事 (封、開ける、選ぶ、ラベル) を書けない",
      not: { required: ["type"], properties: { type: { enum: ["seal", "open", "pick", "stamp"] } } },
    },
  },
};
