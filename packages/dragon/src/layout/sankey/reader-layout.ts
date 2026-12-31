/**
 * 手書き風のサンキー図。`shape` で、箱と割合の棒、箱とマス、細い柱と帯の形を選ぶ。
 *
 * 何も書かなければ箱と割合の棒で描く。線が多すぎて量の札を重ならずに置けない図だけ、細い柱と帯で描く。
 */
import type { PartLayout } from "../../blocks/box/picture";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { flowBands } from "./flow-bands";
import { flowCards } from "./flow-cards";

export function readerSankey(
  diagram: DiagramModel,
  lang: NotationLang,
  shape?: "cards" | "squares" | "bands",
): PartLayout {
  if (shape === "bands") return flowBands(diagram);
  const { layout, crowded } = flowCards(diagram, lang, shape === "squares");
  return shape === undefined && crowded ? flowBands(diagram) : layout;
}
