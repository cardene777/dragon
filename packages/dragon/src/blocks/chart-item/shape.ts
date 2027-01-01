/**
 * 量の図の項目のブロックの原本の形の欠片 (#3560)。
 *
 * build の時に原本の検査を書き出す script (`scripts/build-validator.mjs`) と検査だけが、形の欠片の一覧 (`blocks/shapes.ts`) から読む。
 * 描く時には要らないので定義 (`block.ts`) に置かず、描く時に読む塊に入れない。
 * 量の図の見た目と項目は原本の根の種類の欄 `chart` が持ち、骨組み (`schemas/base.schema.json`) がこの形を引く
 */
import type { BlockShape } from "../block";
import {
  DOT_MARKS,
  FUNNEL_ALIGNS,
  LINE_AXES,
  LINE_BACKS,
  LINE_CURVES,
  LINE_TAGS,
  WATERFALL_FORMS,
} from "../chart-shape/block";
import {
  CHART_ITEMS_MOST,
  FILL_PATTERNS,
  ITEM_DRAWS,
  ITEM_MARKS,
  PATTERN_CHART_SHAPES,
  WATERFALL_ITEMS_MOST,
} from "./block";

const absent = { $ref: "#/definitions/absent" };

export const shape: BlockShape = {
  definitions: {
    chart: {
      type: "object",
      additionalProperties: false,
      required: ["shape", "items"],
      // 1 点の件数 (#3635) は点で数える見た目の量の図だけが持つ
      if: { not: { properties: { shape: { const: "dots" } } } },
      then: { properties: { unit: { $ref: "#/definitions/absent" } } },
      allOf: [
        {
          if: { not: { properties: { shape: { const: "dots" } } } },
          then: { properties: { mark: absent } },
        },
        {
          if: { properties: { shape: { const: "waterfall" } } },
          then: { properties: { items: { maxItems: WATERFALL_ITEMS_MOST } } },
          else: { properties: { form: absent } },
        },
        {
          if: { not: { properties: { shape: { const: "funnel" } } } },
          then: { properties: { align: absent } },
        },
        {
          if: { not: { properties: { shape: { const: "donut" } } } },
          then: {
            properties: {
              items: { items: { properties: { in: absent } } },
            },
          },
        },
        {
          if: { not: { properties: { shape: { enum: ["donut", "waterfall"] } } } },
          then: { properties: { items: { maxItems: CHART_ITEMS_MOST } } },
        },
        {
          if: { not: { properties: { shape: { enum: ["line", "waterfall"] } } } },
          then: { properties: { items: { items: { properties: { icon: absent } } } } },
        },
        {
          if: { not: { properties: { shape: { const: "line" } } } },
          then: {
            properties: {
              curve: absent,
              tag: absent,
              back: absent,
              axis: absent,
              items: { items: { properties: { draw: absent, mark: absent } } },
            },
          },
        },
        {
          if: { not: { properties: { shape: { enum: [...PATTERN_CHART_SHAPES] } } } },
          then: {
            properties: { pattern: absent, items: { items: { properties: { pattern: absent } } } },
          },
        },
      ],
      properties: {
        shape: { $ref: "#/definitions/chartShape" },
        unit: { $ref: "#/definitions/dotUnit" },
        unitLabel: { $ref: "#/definitions/text" },
        curve: {
          description: "折れ線の形。smooth は滑らかな線、straight はまっすぐな線、steps は階段",
          enum: [...LINE_CURVES],
        },
        tag: {
          description:
            "折れ線の図の名前の出し方。box は右の箱、icon は右の絵の丸、legend は右上の見分け方",
          enum: [...LINE_TAGS],
        },
        back: {
          description: "折れ線の図の背景。strips はステップごとの帯、sheet は1枚の紙",
          enum: [...LINE_BACKS],
        },
        align: {
          description: "ファネル図の棒のそろえ方。center は真ん中、left は左にそろえる",
          enum: [...FUNNEL_ALIGNS],
        },
        pattern: { $ref: "#/definitions/fillPattern" },
        axis: {
          description: "折れ線の縦軸。on は自動、off は目盛りなし、zero はゼロ始まり",
          enum: [...LINE_AXES],
        },
        mark: { description: "点で数える図の点の形", enum: [...DOT_MARKS] },
        form: { description: "ウォーターフォール図の増減の見せ方", enum: [...WATERFALL_FORMS] },
        items: {
          description: "比べる項目。宣言した順に、ドーナツは12時の向きから時計回りに、横棒は上から並べる",
          type: "array",
          minItems: 1,
          maxItems: CHART_ITEMS_MOST * (CHART_ITEMS_MOST + 1),
          items: { $ref: "#/definitions/chartItem" },
        },
      },
    },
    fillPattern: {
      description:
        "塗りの模様。stripes は斜線、dots は点、grid は格子、lines は横線、none は模様なし。図に書くと全部の項目に、項目に書くとその項目だけに効く",
      enum: [...FILL_PATTERNS],
    },
    chartItem: {
      description: "グラフの項目。name は凡例と棒の左に出す名前で、color を書かない項目は宣言した順に色の役を配る",
      type: "object",
      additionalProperties: false,
      required: ["id", "name"],
      properties: {
        id: { $ref: "#/definitions/id" },
        name: { $ref: "#/definitions/text" },
        color: { $ref: "#/definitions/color" },
        main: { type: "boolean" },
        icon: { $ref: "#/definitions/iconField" },
        pattern: { $ref: "#/definitions/fillPattern" },
        in: { $ref: "#/definitions/id" },
        draw: {
          description:
            "折れ線の図での描き方。area は線を上の辺に持つ閉じた面、line は線だけ、ribbon は縁の付いた太い線、bar は棒",
          enum: [...ITEM_DRAWS],
        },
        mark: {
          description:
            "折れ線の図での点の形。circle は数を書いた丸、box は数を書いたラベル、text は点と数、dot は小さい点、none は点なし",
          enum: [...ITEM_MARKS],
        },
      },
    },
  },
};
