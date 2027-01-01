// packages/dragon/scripts/build-blocks.mjs が置き場の dir から書き出した。手で直さない
import { uses as actUses } from "../../../../packages/dragon/src/blocks/act/gallery/uses";
import { uses as annotationUses } from "../../../../packages/dragon/src/blocks/annotation/gallery/uses";
import { uses as askUses } from "../../../../packages/dragon/src/blocks/ask/gallery/uses";
import { uses as axisUses } from "../../../../packages/dragon/src/blocks/axis/gallery/uses";
import { uses as bandUses } from "../../../../packages/dragon/src/blocks/band/gallery/uses";
import { uses as boxUses } from "../../../../packages/dragon/src/blocks/box/gallery/uses";
import { uses as branchUses } from "../../../../packages/dragon/src/blocks/branch/gallery/uses";
import { uses as calcUses } from "../../../../packages/dragon/src/blocks/calc/gallery/uses";
import { uses as callUses } from "../../../../packages/dragon/src/blocks/call/gallery/uses";
import { uses as cardUses } from "../../../../packages/dragon/src/blocks/card/gallery/uses";
import { uses as carryUses } from "../../../../packages/dragon/src/blocks/carry/gallery/uses";
import { uses as chainUses } from "../../../../packages/dragon/src/blocks/chain/gallery/uses";
import { uses as chartItemUses } from "../../../../packages/dragon/src/blocks/chart-item/gallery/uses";
import { uses as chartSetUses } from "../../../../packages/dragon/src/blocks/chart-set/gallery/uses";
import { uses as chartShapeUses } from "../../../../packages/dragon/src/blocks/chart-shape/gallery/uses";
import { uses as checkUses } from "../../../../packages/dragon/src/blocks/check/gallery/uses";
import { uses as choiceUses } from "../../../../packages/dragon/src/blocks/choice/gallery/uses";
import { uses as circleUses } from "../../../../packages/dragon/src/blocks/circle/gallery/uses";
import { uses as colorUses } from "../../../../packages/dragon/src/blocks/color/gallery/uses";
import { uses as commitUses } from "../../../../packages/dragon/src/blocks/commit/gallery/uses";
import { uses as comparisonUses } from "../../../../packages/dragon/src/blocks/comparison/gallery/uses";
import { uses as copyUses } from "../../../../packages/dragon/src/blocks/copy/gallery/uses";
import { uses as deleteUses } from "../../../../packages/dragon/src/blocks/delete/gallery/uses";
import { uses as densityUses } from "../../../../packages/dragon/src/blocks/density/gallery/uses";
import { uses as edgeUses } from "../../../../packages/dragon/src/blocks/edge/gallery/uses";
import { uses as edgeLabelUses } from "../../../../packages/dragon/src/blocks/edge-label/gallery/uses";
import { uses as emitUses } from "../../../../packages/dragon/src/blocks/emit/gallery/uses";
import { uses as foldUses } from "../../../../packages/dragon/src/blocks/fold/gallery/uses";
import { uses as gaugeUses } from "../../../../packages/dragon/src/blocks/gauge/gallery/uses";
import { uses as gistUses } from "../../../../packages/dragon/src/blocks/gist/gallery/uses";
import { uses as groupUses } from "../../../../packages/dragon/src/blocks/group/gallery/uses";
import { uses as holdUses } from "../../../../packages/dragon/src/blocks/hold/gallery/uses";
import { uses as iconUses } from "../../../../packages/dragon/src/blocks/icon/gallery/uses";
import { uses as ideaUses } from "../../../../packages/dragon/src/blocks/idea/gallery/uses";
import { uses as itemUses } from "../../../../packages/dragon/src/blocks/item/gallery/uses";
import { uses as leafUses } from "../../../../packages/dragon/src/blocks/leaf/gallery/uses";
import { uses as legendUses } from "../../../../packages/dragon/src/blocks/legend/gallery/uses";
import { uses as lifelineUses } from "../../../../packages/dragon/src/blocks/lifeline/gallery/uses";
import { uses as limitUses } from "../../../../packages/dragon/src/blocks/limit/gallery/uses";
import { uses as lineUses } from "../../../../packages/dragon/src/blocks/line/gallery/uses";
import { uses as linkUses } from "../../../../packages/dragon/src/blocks/link/gallery/uses";
import { uses as logUses } from "../../../../packages/dragon/src/blocks/log/gallery/uses";
import { uses as matrixItemUses } from "../../../../packages/dragon/src/blocks/matrix-item/gallery/uses";
import { uses as mergeUses } from "../../../../packages/dragon/src/blocks/merge/gallery/uses";
import { uses as nodeUses } from "../../../../packages/dragon/src/blocks/node/gallery/uses";
import { uses as noteUses } from "../../../../packages/dragon/src/blocks/note/gallery/uses";
import { uses as numericTileUses } from "../../../../packages/dragon/src/blocks/numeric-tile/gallery/uses";
import { uses as opUses } from "../../../../packages/dragon/src/blocks/op/gallery/uses";
import { uses as orderUses } from "../../../../packages/dragon/src/blocks/order/gallery/uses";
import { uses as pickUses } from "../../../../packages/dragon/src/blocks/pick/gallery/uses";
import { uses as pointUses } from "../../../../packages/dragon/src/blocks/point/gallery/uses";
import { uses as popUses } from "../../../../packages/dragon/src/blocks/pop/gallery/uses";
import { uses as pressUses } from "../../../../packages/dragon/src/blocks/press/gallery/uses";
import { uses as queueUses } from "../../../../packages/dragon/src/blocks/queue/gallery/uses";
import { uses as returnUses } from "../../../../packages/dragon/src/blocks/return/gallery/uses";
import { uses as revertUses } from "../../../../packages/dragon/src/blocks/revert/gallery/uses";
import { uses as ringUses } from "../../../../packages/dragon/src/blocks/ring/gallery/uses";
import { uses as roleUses } from "../../../../packages/dragon/src/blocks/role/gallery/uses";
import { uses as routeUses } from "../../../../packages/dragon/src/blocks/route/gallery/uses";
import { uses as rowUses } from "../../../../packages/dragon/src/blocks/row/gallery/uses";
import { uses as scaleUses } from "../../../../packages/dragon/src/blocks/scale/gallery/uses";
import { uses as sceneUses } from "../../../../packages/dragon/src/blocks/scene/gallery/uses";
import { uses as sealUses } from "../../../../packages/dragon/src/blocks/seal/gallery/uses";
import { uses as sideUses } from "../../../../packages/dragon/src/blocks/side/gallery/uses";
import { uses as sidePathUses } from "../../../../packages/dragon/src/blocks/side-path/gallery/uses";
import { uses as sourceUses } from "../../../../packages/dragon/src/blocks/source/gallery/uses";
import { uses as stampUses } from "../../../../packages/dragon/src/blocks/stamp/gallery/uses";
import { uses as startFinishUses } from "../../../../packages/dragon/src/blocks/start-finish/gallery/uses";
import { uses as stepUses } from "../../../../packages/dragon/src/blocks/step/gallery/uses";
import { uses as stripUses } from "../../../../packages/dragon/src/blocks/strip/gallery/uses";
import { uses as tableUses } from "../../../../packages/dragon/src/blocks/table/gallery/uses";
import { uses as taskUses } from "../../../../packages/dragon/src/blocks/task/gallery/uses";
import { uses as valueUses } from "../../../../packages/dragon/src/blocks/value/gallery/uses";
import { uses as valueScaleUses } from "../../../../packages/dragon/src/blocks/value-scale/gallery/uses";
import { uses as writeUses } from "../../../../packages/dragon/src/blocks/write/gallery/uses";
import { uses as zoomUses } from "../../../../packages/dragon/src/blocks/zoom/gallery/uses";

/** 部品の頁が、見本がブロックの語を使ったかを決める関数。鍵はブロックの置き場の dir の名前 */
export const BLOCK_USES = {
  "act": actUses,
  "annotation": annotationUses,
  "ask": askUses,
  "axis": axisUses,
  "band": bandUses,
  "box": boxUses,
  "branch": branchUses,
  "calc": calcUses,
  "call": callUses,
  "card": cardUses,
  "carry": carryUses,
  "chain": chainUses,
  "chart-item": chartItemUses,
  "chart-set": chartSetUses,
  "chart-shape": chartShapeUses,
  "check": checkUses,
  "choice": choiceUses,
  "circle": circleUses,
  "color": colorUses,
  "commit": commitUses,
  "comparison": comparisonUses,
  "copy": copyUses,
  "delete": deleteUses,
  "density": densityUses,
  "edge": edgeUses,
  "edge-label": edgeLabelUses,
  "emit": emitUses,
  "fold": foldUses,
  "gauge": gaugeUses,
  "gist": gistUses,
  "group": groupUses,
  "hold": holdUses,
  "icon": iconUses,
  "idea": ideaUses,
  "item": itemUses,
  "leaf": leafUses,
  "legend": legendUses,
  "lifeline": lifelineUses,
  "limit": limitUses,
  "line": lineUses,
  "link": linkUses,
  "log": logUses,
  "matrix-item": matrixItemUses,
  "merge": mergeUses,
  "node": nodeUses,
  "note": noteUses,
  "numeric-tile": numericTileUses,
  "op": opUses,
  "order": orderUses,
  "pick": pickUses,
  "point": pointUses,
  "pop": popUses,
  "press": pressUses,
  "queue": queueUses,
  "return": returnUses,
  "revert": revertUses,
  "ring": ringUses,
  "role": roleUses,
  "route": routeUses,
  "row": rowUses,
  "scale": scaleUses,
  "scene": sceneUses,
  "seal": sealUses,
  "side": sideUses,
  "side-path": sidePathUses,
  "source": sourceUses,
  "stamp": stampUses,
  "start-finish": startFinishUses,
  "step": stepUses,
  "strip": stripUses,
  "table": tableUses,
  "task": taskUses,
  "value": valueUses,
  "value-scale": valueScaleUses,
  "write": writeUses,
  "zoom": zoomUses,
} as const;
