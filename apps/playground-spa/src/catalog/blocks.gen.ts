// packages/dragon/scripts/build-blocks.mjs が置き場の dir から書き出した。手で直さない
import { text as actText } from "../../../../packages/dragon/src/blocks/act/gallery/text";
import { rule as actRule } from "../../../../packages/dragon/src/blocks/act/gallery/rule";
import { text as annotationText } from "../../../../packages/dragon/src/blocks/annotation/gallery/text";
import { rule as annotationRule } from "../../../../packages/dragon/src/blocks/annotation/gallery/rule";
import { text as askText } from "../../../../packages/dragon/src/blocks/ask/gallery/text";
import { rule as askRule } from "../../../../packages/dragon/src/blocks/ask/gallery/rule";
import { text as axisText } from "../../../../packages/dragon/src/blocks/axis/gallery/text";
import { rule as axisRule } from "../../../../packages/dragon/src/blocks/axis/gallery/rule";
import { text as bandText } from "../../../../packages/dragon/src/blocks/band/gallery/text";
import { rule as bandRule } from "../../../../packages/dragon/src/blocks/band/gallery/rule";
import { text as boxText } from "../../../../packages/dragon/src/blocks/box/gallery/text";
import { rule as boxRule } from "../../../../packages/dragon/src/blocks/box/gallery/rule";
import { text as branchText } from "../../../../packages/dragon/src/blocks/branch/gallery/text";
import { rule as branchRule } from "../../../../packages/dragon/src/blocks/branch/gallery/rule";
import { text as calcText } from "../../../../packages/dragon/src/blocks/calc/gallery/text";
import { rule as calcRule } from "../../../../packages/dragon/src/blocks/calc/gallery/rule";
import { text as callText } from "../../../../packages/dragon/src/blocks/call/gallery/text";
import { rule as callRule } from "../../../../packages/dragon/src/blocks/call/gallery/rule";
import { text as cardText } from "../../../../packages/dragon/src/blocks/card/gallery/text";
import { rule as cardRule } from "../../../../packages/dragon/src/blocks/card/gallery/rule";
import { text as carryText } from "../../../../packages/dragon/src/blocks/carry/gallery/text";
import { rule as carryRule } from "../../../../packages/dragon/src/blocks/carry/gallery/rule";
import { text as chainText } from "../../../../packages/dragon/src/blocks/chain/gallery/text";
import { rule as chainRule } from "../../../../packages/dragon/src/blocks/chain/gallery/rule";
import { text as chartItemText } from "../../../../packages/dragon/src/blocks/chart-item/gallery/text";
import { rule as chartItemRule } from "../../../../packages/dragon/src/blocks/chart-item/gallery/rule";
import { text as chartSetText } from "../../../../packages/dragon/src/blocks/chart-set/gallery/text";
import { rule as chartSetRule } from "../../../../packages/dragon/src/blocks/chart-set/gallery/rule";
import { text as chartShapeText } from "../../../../packages/dragon/src/blocks/chart-shape/gallery/text";
import { rule as chartShapeRule } from "../../../../packages/dragon/src/blocks/chart-shape/gallery/rule";
import { text as checkText } from "../../../../packages/dragon/src/blocks/check/gallery/text";
import { rule as checkRule } from "../../../../packages/dragon/src/blocks/check/gallery/rule";
import { text as choiceText } from "../../../../packages/dragon/src/blocks/choice/gallery/text";
import { rule as choiceRule } from "../../../../packages/dragon/src/blocks/choice/gallery/rule";
import { text as circleText } from "../../../../packages/dragon/src/blocks/circle/gallery/text";
import { rule as circleRule } from "../../../../packages/dragon/src/blocks/circle/gallery/rule";
import { text as colorText } from "../../../../packages/dragon/src/blocks/color/gallery/text";
import { rule as colorRule } from "../../../../packages/dragon/src/blocks/color/gallery/rule";
import { text as commitText } from "../../../../packages/dragon/src/blocks/commit/gallery/text";
import { rule as commitRule } from "../../../../packages/dragon/src/blocks/commit/gallery/rule";
import { text as comparisonText } from "../../../../packages/dragon/src/blocks/comparison/gallery/text";
import { rule as comparisonRule } from "../../../../packages/dragon/src/blocks/comparison/gallery/rule";
import { text as copyText } from "../../../../packages/dragon/src/blocks/copy/gallery/text";
import { rule as copyRule } from "../../../../packages/dragon/src/blocks/copy/gallery/rule";
import { text as deleteText } from "../../../../packages/dragon/src/blocks/delete/gallery/text";
import { rule as deleteRule } from "../../../../packages/dragon/src/blocks/delete/gallery/rule";
import { text as densityText } from "../../../../packages/dragon/src/blocks/density/gallery/text";
import { rule as densityRule } from "../../../../packages/dragon/src/blocks/density/gallery/rule";
import { text as edgeText } from "../../../../packages/dragon/src/blocks/edge/gallery/text";
import { rule as edgeRule } from "../../../../packages/dragon/src/blocks/edge/gallery/rule";
import { text as edgeLabelText } from "../../../../packages/dragon/src/blocks/edge-label/gallery/text";
import { rule as edgeLabelRule } from "../../../../packages/dragon/src/blocks/edge-label/gallery/rule";
import { text as emitText } from "../../../../packages/dragon/src/blocks/emit/gallery/text";
import { rule as emitRule } from "../../../../packages/dragon/src/blocks/emit/gallery/rule";
import { text as foldText } from "../../../../packages/dragon/src/blocks/fold/gallery/text";
import { rule as foldRule } from "../../../../packages/dragon/src/blocks/fold/gallery/rule";
import { text as gaugeText } from "../../../../packages/dragon/src/blocks/gauge/gallery/text";
import { rule as gaugeRule } from "../../../../packages/dragon/src/blocks/gauge/gallery/rule";
import { text as gistText } from "../../../../packages/dragon/src/blocks/gist/gallery/text";
import { rule as gistRule } from "../../../../packages/dragon/src/blocks/gist/gallery/rule";
import { text as groupText } from "../../../../packages/dragon/src/blocks/group/gallery/text";
import { rule as groupRule } from "../../../../packages/dragon/src/blocks/group/gallery/rule";
import { text as holdText } from "../../../../packages/dragon/src/blocks/hold/gallery/text";
import { rule as holdRule } from "../../../../packages/dragon/src/blocks/hold/gallery/rule";
import { text as iconText } from "../../../../packages/dragon/src/blocks/icon/gallery/text";
import { rule as iconRule } from "../../../../packages/dragon/src/blocks/icon/gallery/rule";
import { text as ideaText } from "../../../../packages/dragon/src/blocks/idea/gallery/text";
import { rule as ideaRule } from "../../../../packages/dragon/src/blocks/idea/gallery/rule";
import { text as itemText } from "../../../../packages/dragon/src/blocks/item/gallery/text";
import { rule as itemRule } from "../../../../packages/dragon/src/blocks/item/gallery/rule";
import { text as leafText } from "../../../../packages/dragon/src/blocks/leaf/gallery/text";
import { rule as leafRule } from "../../../../packages/dragon/src/blocks/leaf/gallery/rule";
import { text as legendText } from "../../../../packages/dragon/src/blocks/legend/gallery/text";
import { rule as legendRule } from "../../../../packages/dragon/src/blocks/legend/gallery/rule";
import { text as lifelineText } from "../../../../packages/dragon/src/blocks/lifeline/gallery/text";
import { rule as lifelineRule } from "../../../../packages/dragon/src/blocks/lifeline/gallery/rule";
import { text as limitText } from "../../../../packages/dragon/src/blocks/limit/gallery/text";
import { rule as limitRule } from "../../../../packages/dragon/src/blocks/limit/gallery/rule";
import { text as lineText } from "../../../../packages/dragon/src/blocks/line/gallery/text";
import { rule as lineRule } from "../../../../packages/dragon/src/blocks/line/gallery/rule";
import { text as linkText } from "../../../../packages/dragon/src/blocks/link/gallery/text";
import { rule as linkRule } from "../../../../packages/dragon/src/blocks/link/gallery/rule";
import { text as logText } from "../../../../packages/dragon/src/blocks/log/gallery/text";
import { rule as logRule } from "../../../../packages/dragon/src/blocks/log/gallery/rule";
import { text as matrixItemText } from "../../../../packages/dragon/src/blocks/matrix-item/gallery/text";
import { rule as matrixItemRule } from "../../../../packages/dragon/src/blocks/matrix-item/gallery/rule";
import { text as mergeText } from "../../../../packages/dragon/src/blocks/merge/gallery/text";
import { rule as mergeRule } from "../../../../packages/dragon/src/blocks/merge/gallery/rule";
import { text as nodeText } from "../../../../packages/dragon/src/blocks/node/gallery/text";
import { rule as nodeRule } from "../../../../packages/dragon/src/blocks/node/gallery/rule";
import { text as noteText } from "../../../../packages/dragon/src/blocks/note/gallery/text";
import { rule as noteRule } from "../../../../packages/dragon/src/blocks/note/gallery/rule";
import { text as numericTileText } from "../../../../packages/dragon/src/blocks/numeric-tile/gallery/text";
import { rule as numericTileRule } from "../../../../packages/dragon/src/blocks/numeric-tile/gallery/rule";
import { text as opText } from "../../../../packages/dragon/src/blocks/op/gallery/text";
import { rule as opRule } from "../../../../packages/dragon/src/blocks/op/gallery/rule";
import { text as orderText } from "../../../../packages/dragon/src/blocks/order/gallery/text";
import { rule as orderRule } from "../../../../packages/dragon/src/blocks/order/gallery/rule";
import { text as pickText } from "../../../../packages/dragon/src/blocks/pick/gallery/text";
import { rule as pickRule } from "../../../../packages/dragon/src/blocks/pick/gallery/rule";
import { text as pointText } from "../../../../packages/dragon/src/blocks/point/gallery/text";
import { rule as pointRule } from "../../../../packages/dragon/src/blocks/point/gallery/rule";
import { text as popText } from "../../../../packages/dragon/src/blocks/pop/gallery/text";
import { rule as popRule } from "../../../../packages/dragon/src/blocks/pop/gallery/rule";
import { text as pressText } from "../../../../packages/dragon/src/blocks/press/gallery/text";
import { rule as pressRule } from "../../../../packages/dragon/src/blocks/press/gallery/rule";
import { text as queueText } from "../../../../packages/dragon/src/blocks/queue/gallery/text";
import { rule as queueRule } from "../../../../packages/dragon/src/blocks/queue/gallery/rule";
import { text as returnText } from "../../../../packages/dragon/src/blocks/return/gallery/text";
import { rule as returnRule } from "../../../../packages/dragon/src/blocks/return/gallery/rule";
import { text as revertText } from "../../../../packages/dragon/src/blocks/revert/gallery/text";
import { rule as revertRule } from "../../../../packages/dragon/src/blocks/revert/gallery/rule";
import { text as ringText } from "../../../../packages/dragon/src/blocks/ring/gallery/text";
import { rule as ringRule } from "../../../../packages/dragon/src/blocks/ring/gallery/rule";
import { text as roleText } from "../../../../packages/dragon/src/blocks/role/gallery/text";
import { rule as roleRule } from "../../../../packages/dragon/src/blocks/role/gallery/rule";
import { text as routeText } from "../../../../packages/dragon/src/blocks/route/gallery/text";
import { rule as routeRule } from "../../../../packages/dragon/src/blocks/route/gallery/rule";
import { text as rowText } from "../../../../packages/dragon/src/blocks/row/gallery/text";
import { rule as rowRule } from "../../../../packages/dragon/src/blocks/row/gallery/rule";
import { text as scaleText } from "../../../../packages/dragon/src/blocks/scale/gallery/text";
import { rule as scaleRule } from "../../../../packages/dragon/src/blocks/scale/gallery/rule";
import { text as sceneText } from "../../../../packages/dragon/src/blocks/scene/gallery/text";
import { rule as sceneRule } from "../../../../packages/dragon/src/blocks/scene/gallery/rule";
import { text as sealText } from "../../../../packages/dragon/src/blocks/seal/gallery/text";
import { rule as sealRule } from "../../../../packages/dragon/src/blocks/seal/gallery/rule";
import { text as sideText } from "../../../../packages/dragon/src/blocks/side/gallery/text";
import { rule as sideRule } from "../../../../packages/dragon/src/blocks/side/gallery/rule";
import { text as sidePathText } from "../../../../packages/dragon/src/blocks/side-path/gallery/text";
import { rule as sidePathRule } from "../../../../packages/dragon/src/blocks/side-path/gallery/rule";
import { text as sourceText } from "../../../../packages/dragon/src/blocks/source/gallery/text";
import { rule as sourceRule } from "../../../../packages/dragon/src/blocks/source/gallery/rule";
import { text as stampText } from "../../../../packages/dragon/src/blocks/stamp/gallery/text";
import { rule as stampRule } from "../../../../packages/dragon/src/blocks/stamp/gallery/rule";
import { text as startFinishText } from "../../../../packages/dragon/src/blocks/start-finish/gallery/text";
import { rule as startFinishRule } from "../../../../packages/dragon/src/blocks/start-finish/gallery/rule";
import { text as stepText } from "../../../../packages/dragon/src/blocks/step/gallery/text";
import { rule as stepRule } from "../../../../packages/dragon/src/blocks/step/gallery/rule";
import { text as stripText } from "../../../../packages/dragon/src/blocks/strip/gallery/text";
import { rule as stripRule } from "../../../../packages/dragon/src/blocks/strip/gallery/rule";
import { text as tableText } from "../../../../packages/dragon/src/blocks/table/gallery/text";
import { rule as tableRule } from "../../../../packages/dragon/src/blocks/table/gallery/rule";
import { text as taskText } from "../../../../packages/dragon/src/blocks/task/gallery/text";
import { rule as taskRule } from "../../../../packages/dragon/src/blocks/task/gallery/rule";
import { text as valueText } from "../../../../packages/dragon/src/blocks/value/gallery/text";
import { rule as valueRule } from "../../../../packages/dragon/src/blocks/value/gallery/rule";
import { text as valueScaleText } from "../../../../packages/dragon/src/blocks/value-scale/gallery/text";
import { rule as valueScaleRule } from "../../../../packages/dragon/src/blocks/value-scale/gallery/rule";
import { text as writeText } from "../../../../packages/dragon/src/blocks/write/gallery/text";
import { rule as writeRule } from "../../../../packages/dragon/src/blocks/write/gallery/rule";
import { text as zoomText } from "../../../../packages/dragon/src/blocks/zoom/gallery/text";
import { rule as zoomRule } from "../../../../packages/dragon/src/blocks/zoom/gallery/rule";

/** 見本帳の一覧の名前。鍵はブロックの置き場の dir の名前 */
export const BLOCK_TEXT = {
  "act": actText,
  "annotation": annotationText,
  "ask": askText,
  "axis": axisText,
  "band": bandText,
  "box": boxText,
  "branch": branchText,
  "calc": calcText,
  "call": callText,
  "card": cardText,
  "carry": carryText,
  "chain": chainText,
  "chart-item": chartItemText,
  "chart-set": chartSetText,
  "chart-shape": chartShapeText,
  "check": checkText,
  "choice": choiceText,
  "circle": circleText,
  "color": colorText,
  "commit": commitText,
  "comparison": comparisonText,
  "copy": copyText,
  "delete": deleteText,
  "density": densityText,
  "edge": edgeText,
  "edge-label": edgeLabelText,
  "emit": emitText,
  "fold": foldText,
  "gauge": gaugeText,
  "gist": gistText,
  "group": groupText,
  "hold": holdText,
  "icon": iconText,
  "idea": ideaText,
  "item": itemText,
  "leaf": leafText,
  "legend": legendText,
  "lifeline": lifelineText,
  "limit": limitText,
  "line": lineText,
  "link": linkText,
  "log": logText,
  "matrix-item": matrixItemText,
  "merge": mergeText,
  "node": nodeText,
  "note": noteText,
  "numeric-tile": numericTileText,
  "op": opText,
  "order": orderText,
  "pick": pickText,
  "point": pointText,
  "pop": popText,
  "press": pressText,
  "queue": queueText,
  "return": returnText,
  "revert": revertText,
  "ring": ringText,
  "role": roleText,
  "route": routeText,
  "row": rowText,
  "scale": scaleText,
  "scene": sceneText,
  "seal": sealText,
  "side": sideText,
  "side-path": sidePathText,
  "source": sourceText,
  "stamp": stampText,
  "start-finish": startFinishText,
  "step": stepText,
  "strip": stripText,
  "table": tableText,
  "task": taskText,
  "value": valueText,
  "value-scale": valueScaleText,
  "write": writeText,
  "zoom": zoomText,
} as const;

/** `GRAMMAR.md` の部品と使い方の表の行。鍵はブロックの置き場の dir の名前 */
export const BLOCK_RULE = {
  "act": actRule,
  "annotation": annotationRule,
  "ask": askRule,
  "axis": axisRule,
  "band": bandRule,
  "box": boxRule,
  "branch": branchRule,
  "calc": calcRule,
  "call": callRule,
  "card": cardRule,
  "carry": carryRule,
  "chain": chainRule,
  "chart-item": chartItemRule,
  "chart-set": chartSetRule,
  "chart-shape": chartShapeRule,
  "check": checkRule,
  "choice": choiceRule,
  "circle": circleRule,
  "color": colorRule,
  "commit": commitRule,
  "comparison": comparisonRule,
  "copy": copyRule,
  "delete": deleteRule,
  "density": densityRule,
  "edge": edgeRule,
  "edge-label": edgeLabelRule,
  "emit": emitRule,
  "fold": foldRule,
  "gauge": gaugeRule,
  "gist": gistRule,
  "group": groupRule,
  "hold": holdRule,
  "icon": iconRule,
  "idea": ideaRule,
  "item": itemRule,
  "leaf": leafRule,
  "legend": legendRule,
  "lifeline": lifelineRule,
  "limit": limitRule,
  "line": lineRule,
  "link": linkRule,
  "log": logRule,
  "matrix-item": matrixItemRule,
  "merge": mergeRule,
  "node": nodeRule,
  "note": noteRule,
  "numeric-tile": numericTileRule,
  "op": opRule,
  "order": orderRule,
  "pick": pickRule,
  "point": pointRule,
  "pop": popRule,
  "press": pressRule,
  "queue": queueRule,
  "return": returnRule,
  "revert": revertRule,
  "ring": ringRule,
  "role": roleRule,
  "route": routeRule,
  "row": rowRule,
  "scale": scaleRule,
  "scene": sceneRule,
  "seal": sealRule,
  "side": sideRule,
  "side-path": sidePathRule,
  "source": sourceRule,
  "stamp": stampRule,
  "start-finish": startFinishRule,
  "step": stepRule,
  "strip": stripRule,
  "table": tableRule,
  "task": taskRule,
  "value": valueRule,
  "value-scale": valueScaleRule,
  "write": writeRule,
  "zoom": zoomRule,
} as const;

/** ブロックの名前をブロックの並び (`block.ts` の `rank`) の順に。見本帳の一覧と棚と使い方の頁は、この順にブロックの見本帳の分を並べる */
export const BLOCK_ORDER = ["start-finish", "branch", "commit", "copy", "merge", "delete", "group", "box", "lifeline", "strip", "gauge", "side-path", "step", "source", "act", "note", "edge", "carry", "op", "edge-label", "color", "icon", "link", "scale", "row", "task", "point", "zoom", "leaf", "node", "item", "line", "seal", "pick", "stamp", "role", "order", "legend", "limit", "route", "queue", "chain", "log", "ask", "press", "side", "hold", "write", "return", "call", "value", "check", "emit", "calc", "revert", "fold", "gist", "choice", "chart-shape", "chart-item", "chart-set", "ring", "idea", "table", "circle", "comparison", "band", "axis", "numeric-tile", "matrix-item", "value-scale", "card", "density", "annotation", "pop", "scene"] as const;
