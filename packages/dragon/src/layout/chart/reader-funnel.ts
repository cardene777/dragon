/** 手書き風のファネル図。何も書かなければ漏斗の形、`align: left` を書けば左にそろえた形で描く */
import type { PartLayout } from "../../blocks/box/picture";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { funnelCenter } from "./funnel-center";
import { funnelLeft } from "./funnel-left";
import { funnelValues } from "./funnel-values";

const DRAWS = { center: funnelCenter, left: funnelLeft };

export const readerFunnel = (diagram: DiagramModel, lang: NotationLang): PartLayout =>
  DRAWS[diagram.chart!.align ?? "center"](diagram, funnelValues(diagram, lang));
