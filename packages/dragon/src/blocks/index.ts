// packages/dragon/scripts/build-blocks.mjs が置き場の dir から書き出した。手で直さない
import { block as actBlock } from "./act/block";
import { block as annotationBlock } from "./annotation/block";
import { block as askBlock } from "./ask/block";
import { block as axisBlock } from "./axis/block";
import { block as bandBlock } from "./band/block";
import { block as boxBlock } from "./box/block";
import { block as branchBlock } from "./branch/block";
import { block as calcBlock } from "./calc/block";
import { block as callBlock } from "./call/block";
import { block as cardBlock } from "./card/block";
import { block as carryBlock } from "./carry/block";
import { block as chainBlock } from "./chain/block";
import { block as chartItemBlock } from "./chart-item/block";
import { block as chartSetBlock } from "./chart-set/block";
import { block as chartShapeBlock } from "./chart-shape/block";
import { block as checkBlock } from "./check/block";
import { block as choiceBlock } from "./choice/block";
import { block as circleBlock } from "./circle/block";
import { block as colorBlock } from "./color/block";
import { block as commitBlock } from "./commit/block";
import { block as comparisonBlock } from "./comparison/block";
import { block as copyBlock } from "./copy/block";
import { block as deleteBlock } from "./delete/block";
import { block as densityBlock } from "./density/block";
import { block as edgeBlock } from "./edge/block";
import { block as edgeLabelBlock } from "./edge-label/block";
import { block as emitBlock } from "./emit/block";
import { block as foldBlock } from "./fold/block";
import { block as gaugeBlock } from "./gauge/block";
import { block as gistBlock } from "./gist/block";
import { block as groupBlock } from "./group/block";
import { block as holdBlock } from "./hold/block";
import { block as iconBlock } from "./icon/block";
import { block as ideaBlock } from "./idea/block";
import { block as itemBlock } from "./item/block";
import { block as leafBlock } from "./leaf/block";
import { block as legendBlock } from "./legend/block";
import { block as lifelineBlock } from "./lifeline/block";
import { block as limitBlock } from "./limit/block";
import { block as lineBlock } from "./line/block";
import { block as linkBlock } from "./link/block";
import { block as logBlock } from "./log/block";
import { block as matrixItemBlock } from "./matrix-item/block";
import { block as mergeBlock } from "./merge/block";
import { block as nodeBlock } from "./node/block";
import { block as noteBlock } from "./note/block";
import { block as numericTileBlock } from "./numeric-tile/block";
import { block as opBlock } from "./op/block";
import { block as orderBlock } from "./order/block";
import { block as pickBlock } from "./pick/block";
import { block as pointBlock } from "./point/block";
import { block as popBlock } from "./pop/block";
import { block as pressBlock } from "./press/block";
import { block as queueBlock } from "./queue/block";
import { block as returnBlock } from "./return/block";
import { block as revertBlock } from "./revert/block";
import { block as ringBlock } from "./ring/block";
import { block as roleBlock } from "./role/block";
import { block as routeBlock } from "./route/block";
import { block as rowBlock } from "./row/block";
import { block as scaleBlock } from "./scale/block";
import { block as sceneBlock } from "./scene/block";
import { block as sealBlock } from "./seal/block";
import { block as sideBlock } from "./side/block";
import { block as sidePathBlock } from "./side-path/block";
import { block as sourceBlock } from "./source/block";
import { block as stampBlock } from "./stamp/block";
import { block as startFinishBlock } from "./start-finish/block";
import { block as stepBlock } from "./step/block";
import { block as stripBlock } from "./strip/block";
import { block as tableBlock } from "./table/block";
import { block as taskBlock } from "./task/block";
import { block as valueBlock } from "./value/block";
import { block as valueScaleBlock } from "./value-scale/block";
import { block as writeBlock } from "./write/block";
import { block as zoomBlock } from "./zoom/block";

/** ブロックの一覧。鍵は置き場の dir の名前 */
export const BLOCKS = {
  "act": actBlock,
  "annotation": annotationBlock,
  "ask": askBlock,
  "axis": axisBlock,
  "band": bandBlock,
  "box": boxBlock,
  "branch": branchBlock,
  "calc": calcBlock,
  "call": callBlock,
  "card": cardBlock,
  "carry": carryBlock,
  "chain": chainBlock,
  "chart-item": chartItemBlock,
  "chart-set": chartSetBlock,
  "chart-shape": chartShapeBlock,
  "check": checkBlock,
  "choice": choiceBlock,
  "circle": circleBlock,
  "color": colorBlock,
  "commit": commitBlock,
  "comparison": comparisonBlock,
  "copy": copyBlock,
  "delete": deleteBlock,
  "density": densityBlock,
  "edge": edgeBlock,
  "edge-label": edgeLabelBlock,
  "emit": emitBlock,
  "fold": foldBlock,
  "gauge": gaugeBlock,
  "gist": gistBlock,
  "group": groupBlock,
  "hold": holdBlock,
  "icon": iconBlock,
  "idea": ideaBlock,
  "item": itemBlock,
  "leaf": leafBlock,
  "legend": legendBlock,
  "lifeline": lifelineBlock,
  "limit": limitBlock,
  "line": lineBlock,
  "link": linkBlock,
  "log": logBlock,
  "matrix-item": matrixItemBlock,
  "merge": mergeBlock,
  "node": nodeBlock,
  "note": noteBlock,
  "numeric-tile": numericTileBlock,
  "op": opBlock,
  "order": orderBlock,
  "pick": pickBlock,
  "point": pointBlock,
  "pop": popBlock,
  "press": pressBlock,
  "queue": queueBlock,
  "return": returnBlock,
  "revert": revertBlock,
  "ring": ringBlock,
  "role": roleBlock,
  "route": routeBlock,
  "row": rowBlock,
  "scale": scaleBlock,
  "scene": sceneBlock,
  "seal": sealBlock,
  "side": sideBlock,
  "side-path": sidePathBlock,
  "source": sourceBlock,
  "stamp": stampBlock,
  "start-finish": startFinishBlock,
  "step": stepBlock,
  "strip": stripBlock,
  "table": tableBlock,
  "task": taskBlock,
  "value": valueBlock,
  "value-scale": valueScaleBlock,
  "write": writeBlock,
  "zoom": zoomBlock,
} as const;

/** ブロックの名前。置き場の dir の名前の並び */
export const BLOCK_NAMES = ["act", "annotation", "ask", "axis", "band", "box", "branch", "calc", "call", "card", "carry", "chain", "chart-item", "chart-set", "chart-shape", "check", "choice", "circle", "color", "commit", "comparison", "copy", "delete", "density", "edge", "edge-label", "emit", "fold", "gauge", "gist", "group", "hold", "icon", "idea", "item", "leaf", "legend", "lifeline", "limit", "line", "link", "log", "matrix-item", "merge", "node", "note", "numeric-tile", "op", "order", "pick", "point", "pop", "press", "queue", "return", "revert", "ring", "role", "route", "row", "scale", "scene", "seal", "side", "side-path", "source", "stamp", "start-finish", "step", "strip", "table", "task", "value", "value-scale", "write", "zoom"] as const;
