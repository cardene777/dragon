/** 手書き風のウォーターフォール図。何も書かなければ残りを行で並べ、`form` で線か矢印の形を選ぶ */
import type { PartLayout } from "../../blocks/box/picture";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { waterfallArrows } from "./waterfall-arrows";
import { waterfallLine } from "./waterfall-line";
import { waterfallRows } from "./waterfall-rows";
import { waterfallValues } from "./waterfall-values";

export function readerWaterfall(diagram: DiagramModel, lang: NotationLang): PartLayout {
  const given = waterfallValues(diagram, lang);
  const { form } = diagram.chart!;
  // 札が横に入りきらない線の形は、行の形で描く
  const drawn =
    form === "arrows"
      ? waterfallArrows(diagram, given)
      : form === "line"
        ? waterfallLine(diagram, given)
        : undefined;
  return drawn ?? waterfallRows(diagram, given, lang);
}
