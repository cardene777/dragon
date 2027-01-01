// packages/dragon/scripts/build-blocks.mjs が置き場の dir から書き出した。手で直さない
import { shelf as actShelf } from "../../../../packages/dragon/src/blocks/act/gallery/shelf";
import { shelf as annotationShelf } from "../../../../packages/dragon/src/blocks/annotation/gallery/shelf";
import { shelf as askShelf } from "../../../../packages/dragon/src/blocks/ask/gallery/shelf";
import { shelf as axisShelf } from "../../../../packages/dragon/src/blocks/axis/gallery/shelf";
import { shelf as bandShelf } from "../../../../packages/dragon/src/blocks/band/gallery/shelf";
import { shelf as boxShelf } from "../../../../packages/dragon/src/blocks/box/gallery/shelf";
import { shelf as branchShelf } from "../../../../packages/dragon/src/blocks/branch/gallery/shelf";
import { shelf as calcShelf } from "../../../../packages/dragon/src/blocks/calc/gallery/shelf";
import { shelf as callShelf } from "../../../../packages/dragon/src/blocks/call/gallery/shelf";
import { shelf as cardShelf } from "../../../../packages/dragon/src/blocks/card/gallery/shelf";
import { shelf as carryShelf } from "../../../../packages/dragon/src/blocks/carry/gallery/shelf";
import { shelf as chainShelf } from "../../../../packages/dragon/src/blocks/chain/gallery/shelf";
import { shelf as chartItemShelf } from "../../../../packages/dragon/src/blocks/chart-item/gallery/shelf";
import { shelf as chartSetShelf } from "../../../../packages/dragon/src/blocks/chart-set/gallery/shelf";
import { shelf as chartShapeShelf } from "../../../../packages/dragon/src/blocks/chart-shape/gallery/shelf";
import { shelf as checkShelf } from "../../../../packages/dragon/src/blocks/check/gallery/shelf";
import { shelf as choiceShelf } from "../../../../packages/dragon/src/blocks/choice/gallery/shelf";
import { shelf as circleShelf } from "../../../../packages/dragon/src/blocks/circle/gallery/shelf";
import { shelf as colorShelf } from "../../../../packages/dragon/src/blocks/color/gallery/shelf";
import { shelf as commitShelf } from "../../../../packages/dragon/src/blocks/commit/gallery/shelf";
import { shelf as comparisonShelf } from "../../../../packages/dragon/src/blocks/comparison/gallery/shelf";
import { shelf as copyShelf } from "../../../../packages/dragon/src/blocks/copy/gallery/shelf";
import { shelf as deleteShelf } from "../../../../packages/dragon/src/blocks/delete/gallery/shelf";
import { shelf as densityShelf } from "../../../../packages/dragon/src/blocks/density/gallery/shelf";
import { shelf as edgeShelf } from "../../../../packages/dragon/src/blocks/edge/gallery/shelf";
import { shelf as edgeLabelShelf } from "../../../../packages/dragon/src/blocks/edge-label/gallery/shelf";
import { shelf as emitShelf } from "../../../../packages/dragon/src/blocks/emit/gallery/shelf";
import { shelf as foldShelf } from "../../../../packages/dragon/src/blocks/fold/gallery/shelf";
import { shelf as gaugeShelf } from "../../../../packages/dragon/src/blocks/gauge/gallery/shelf";
import { shelf as gistShelf } from "../../../../packages/dragon/src/blocks/gist/gallery/shelf";
import { shelf as groupShelf } from "../../../../packages/dragon/src/blocks/group/gallery/shelf";
import { shelf as holdShelf } from "../../../../packages/dragon/src/blocks/hold/gallery/shelf";
import { shelf as iconShelf } from "../../../../packages/dragon/src/blocks/icon/gallery/shelf";
import { shelf as ideaShelf } from "../../../../packages/dragon/src/blocks/idea/gallery/shelf";
import { shelf as itemShelf } from "../../../../packages/dragon/src/blocks/item/gallery/shelf";
import { shelf as leafShelf } from "../../../../packages/dragon/src/blocks/leaf/gallery/shelf";
import { shelf as legendShelf } from "../../../../packages/dragon/src/blocks/legend/gallery/shelf";
import { shelf as lifelineShelf } from "../../../../packages/dragon/src/blocks/lifeline/gallery/shelf";
import { shelf as limitShelf } from "../../../../packages/dragon/src/blocks/limit/gallery/shelf";
import { shelf as lineShelf } from "../../../../packages/dragon/src/blocks/line/gallery/shelf";
import { shelf as linkShelf } from "../../../../packages/dragon/src/blocks/link/gallery/shelf";
import { shelf as logShelf } from "../../../../packages/dragon/src/blocks/log/gallery/shelf";
import { shelf as matrixItemShelf } from "../../../../packages/dragon/src/blocks/matrix-item/gallery/shelf";
import { shelf as mergeShelf } from "../../../../packages/dragon/src/blocks/merge/gallery/shelf";
import { shelf as nodeShelf } from "../../../../packages/dragon/src/blocks/node/gallery/shelf";
import { shelf as noteShelf } from "../../../../packages/dragon/src/blocks/note/gallery/shelf";
import { shelf as numericTileShelf } from "../../../../packages/dragon/src/blocks/numeric-tile/gallery/shelf";
import { shelf as opShelf } from "../../../../packages/dragon/src/blocks/op/gallery/shelf";
import { shelf as orderShelf } from "../../../../packages/dragon/src/blocks/order/gallery/shelf";
import { shelf as pickShelf } from "../../../../packages/dragon/src/blocks/pick/gallery/shelf";
import { shelf as pointShelf } from "../../../../packages/dragon/src/blocks/point/gallery/shelf";
import { shelf as popShelf } from "../../../../packages/dragon/src/blocks/pop/gallery/shelf";
import { shelf as pressShelf } from "../../../../packages/dragon/src/blocks/press/gallery/shelf";
import { shelf as queueShelf } from "../../../../packages/dragon/src/blocks/queue/gallery/shelf";
import { shelf as returnShelf } from "../../../../packages/dragon/src/blocks/return/gallery/shelf";
import { shelf as revertShelf } from "../../../../packages/dragon/src/blocks/revert/gallery/shelf";
import { shelf as ringShelf } from "../../../../packages/dragon/src/blocks/ring/gallery/shelf";
import { shelf as roleShelf } from "../../../../packages/dragon/src/blocks/role/gallery/shelf";
import { shelf as routeShelf } from "../../../../packages/dragon/src/blocks/route/gallery/shelf";
import { shelf as rowShelf } from "../../../../packages/dragon/src/blocks/row/gallery/shelf";
import { shelf as scaleShelf } from "../../../../packages/dragon/src/blocks/scale/gallery/shelf";
import { shelf as sceneShelf } from "../../../../packages/dragon/src/blocks/scene/gallery/shelf";
import { shelf as sealShelf } from "../../../../packages/dragon/src/blocks/seal/gallery/shelf";
import { shelf as sideShelf } from "../../../../packages/dragon/src/blocks/side/gallery/shelf";
import { shelf as sidePathShelf } from "../../../../packages/dragon/src/blocks/side-path/gallery/shelf";
import { shelf as sourceShelf } from "../../../../packages/dragon/src/blocks/source/gallery/shelf";
import { shelf as stampShelf } from "../../../../packages/dragon/src/blocks/stamp/gallery/shelf";
import { shelf as startFinishShelf } from "../../../../packages/dragon/src/blocks/start-finish/gallery/shelf";
import { shelf as stepShelf } from "../../../../packages/dragon/src/blocks/step/gallery/shelf";
import { shelf as stripShelf } from "../../../../packages/dragon/src/blocks/strip/gallery/shelf";
import { shelf as tableShelf } from "../../../../packages/dragon/src/blocks/table/gallery/shelf";
import { shelf as taskShelf } from "../../../../packages/dragon/src/blocks/task/gallery/shelf";
import { shelf as valueShelf } from "../../../../packages/dragon/src/blocks/value/gallery/shelf";
import { shelf as valueScaleShelf } from "../../../../packages/dragon/src/blocks/value-scale/gallery/shelf";
import { shelf as writeShelf } from "../../../../packages/dragon/src/blocks/write/gallery/shelf";
import { shelf as zoomShelf } from "../../../../packages/dragon/src/blocks/zoom/gallery/shelf";

/** 編集画面の棚に置く部品。鍵はブロックの置き場の dir の名前 */
export const BLOCK_SHELF = {
  "act": actShelf,
  "annotation": annotationShelf,
  "ask": askShelf,
  "axis": axisShelf,
  "band": bandShelf,
  "box": boxShelf,
  "branch": branchShelf,
  "calc": calcShelf,
  "call": callShelf,
  "card": cardShelf,
  "carry": carryShelf,
  "chain": chainShelf,
  "chart-item": chartItemShelf,
  "chart-set": chartSetShelf,
  "chart-shape": chartShapeShelf,
  "check": checkShelf,
  "choice": choiceShelf,
  "circle": circleShelf,
  "color": colorShelf,
  "commit": commitShelf,
  "comparison": comparisonShelf,
  "copy": copyShelf,
  "delete": deleteShelf,
  "density": densityShelf,
  "edge": edgeShelf,
  "edge-label": edgeLabelShelf,
  "emit": emitShelf,
  "fold": foldShelf,
  "gauge": gaugeShelf,
  "gist": gistShelf,
  "group": groupShelf,
  "hold": holdShelf,
  "icon": iconShelf,
  "idea": ideaShelf,
  "item": itemShelf,
  "leaf": leafShelf,
  "legend": legendShelf,
  "lifeline": lifelineShelf,
  "limit": limitShelf,
  "line": lineShelf,
  "link": linkShelf,
  "log": logShelf,
  "matrix-item": matrixItemShelf,
  "merge": mergeShelf,
  "node": nodeShelf,
  "note": noteShelf,
  "numeric-tile": numericTileShelf,
  "op": opShelf,
  "order": orderShelf,
  "pick": pickShelf,
  "point": pointShelf,
  "pop": popShelf,
  "press": pressShelf,
  "queue": queueShelf,
  "return": returnShelf,
  "revert": revertShelf,
  "ring": ringShelf,
  "role": roleShelf,
  "route": routeShelf,
  "row": rowShelf,
  "scale": scaleShelf,
  "scene": sceneShelf,
  "seal": sealShelf,
  "side": sideShelf,
  "side-path": sidePathShelf,
  "source": sourceShelf,
  "stamp": stampShelf,
  "start-finish": startFinishShelf,
  "step": stepShelf,
  "strip": stripShelf,
  "table": tableShelf,
  "task": taskShelf,
  "value": valueShelf,
  "value-scale": valueScaleShelf,
  "write": writeShelf,
  "zoom": zoomShelf,
} as const;
