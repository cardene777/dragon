// packages/dragon/scripts/build-blocks.mjs が置き場の dir から書き出した。手で直さない
import { shape as actShape } from "./act/shape";
import { shape as annotationShape } from "./annotation/shape";
import { shape as askShape } from "./ask/shape";
import { shape as axisShape } from "./axis/shape";
import { shape as bandShape } from "./band/shape";
import { shape as boxShape } from "./box/shape";
import { shape as branchShape } from "./branch/shape";
import { shape as calcShape } from "./calc/shape";
import { shape as callShape } from "./call/shape";
import { shape as cardShape } from "./card/shape";
import { shape as carryShape } from "./carry/shape";
import { shape as chainShape } from "./chain/shape";
import { shape as chartItemShape } from "./chart-item/shape";
import { shape as chartSetShape } from "./chart-set/shape";
import { shape as chartShapeShape } from "./chart-shape/shape";
import { shape as checkShape } from "./check/shape";
import { shape as choiceShape } from "./choice/shape";
import { shape as circleShape } from "./circle/shape";
import { shape as colorShape } from "./color/shape";
import { shape as commitShape } from "./commit/shape";
import { shape as comparisonShape } from "./comparison/shape";
import { shape as copyShape } from "./copy/shape";
import { shape as deleteShape } from "./delete/shape";
import { shape as densityShape } from "./density/shape";
import { shape as edgeShape } from "./edge/shape";
import { shape as edgeLabelShape } from "./edge-label/shape";
import { shape as emitShape } from "./emit/shape";
import { shape as foldShape } from "./fold/shape";
import { shape as gaugeShape } from "./gauge/shape";
import { shape as gistShape } from "./gist/shape";
import { shape as groupShape } from "./group/shape";
import { shape as holdShape } from "./hold/shape";
import { shape as iconShape } from "./icon/shape";
import { shape as ideaShape } from "./idea/shape";
import { shape as itemShape } from "./item/shape";
import { shape as leafShape } from "./leaf/shape";
import { shape as legendShape } from "./legend/shape";
import { shape as lifelineShape } from "./lifeline/shape";
import { shape as limitShape } from "./limit/shape";
import { shape as lineShape } from "./line/shape";
import { shape as linkShape } from "./link/shape";
import { shape as logShape } from "./log/shape";
import { shape as matrixItemShape } from "./matrix-item/shape";
import { shape as mergeShape } from "./merge/shape";
import { shape as nodeShape } from "./node/shape";
import { shape as noteShape } from "./note/shape";
import { shape as numericTileShape } from "./numeric-tile/shape";
import { shape as opShape } from "./op/shape";
import { shape as orderShape } from "./order/shape";
import { shape as pickShape } from "./pick/shape";
import { shape as pointShape } from "./point/shape";
import { shape as popShape } from "./pop/shape";
import { shape as pressShape } from "./press/shape";
import { shape as queueShape } from "./queue/shape";
import { shape as returnShape } from "./return/shape";
import { shape as revertShape } from "./revert/shape";
import { shape as ringShape } from "./ring/shape";
import { shape as roleShape } from "./role/shape";
import { shape as routeShape } from "./route/shape";
import { shape as rowShape } from "./row/shape";
import { shape as scaleShape } from "./scale/shape";
import { shape as sceneShape } from "./scene/shape";
import { shape as sealShape } from "./seal/shape";
import { shape as sideShape } from "./side/shape";
import { shape as sidePathShape } from "./side-path/shape";
import { shape as sourceShape } from "./source/shape";
import { shape as stampShape } from "./stamp/shape";
import { shape as startFinishShape } from "./start-finish/shape";
import { shape as stepShape } from "./step/shape";
import { shape as stripShape } from "./strip/shape";
import { shape as tableShape } from "./table/shape";
import { shape as taskShape } from "./task/shape";
import { shape as valueShape } from "./value/shape";
import { shape as valueScaleShape } from "./value-scale/shape";
import { shape as writeShape } from "./write/shape";
import { shape as zoomShape } from "./zoom/shape";

/** ブロックの原本の形の欠片の一覧。鍵は置き場の dir の名前。build の時の script と検査だけが読む */
export const SHAPES = {
  "act": actShape,
  "annotation": annotationShape,
  "ask": askShape,
  "axis": axisShape,
  "band": bandShape,
  "box": boxShape,
  "branch": branchShape,
  "calc": calcShape,
  "call": callShape,
  "card": cardShape,
  "carry": carryShape,
  "chain": chainShape,
  "chart-item": chartItemShape,
  "chart-set": chartSetShape,
  "chart-shape": chartShapeShape,
  "check": checkShape,
  "choice": choiceShape,
  "circle": circleShape,
  "color": colorShape,
  "commit": commitShape,
  "comparison": comparisonShape,
  "copy": copyShape,
  "delete": deleteShape,
  "density": densityShape,
  "edge": edgeShape,
  "edge-label": edgeLabelShape,
  "emit": emitShape,
  "fold": foldShape,
  "gauge": gaugeShape,
  "gist": gistShape,
  "group": groupShape,
  "hold": holdShape,
  "icon": iconShape,
  "idea": ideaShape,
  "item": itemShape,
  "leaf": leafShape,
  "legend": legendShape,
  "lifeline": lifelineShape,
  "limit": limitShape,
  "line": lineShape,
  "link": linkShape,
  "log": logShape,
  "matrix-item": matrixItemShape,
  "merge": mergeShape,
  "node": nodeShape,
  "note": noteShape,
  "numeric-tile": numericTileShape,
  "op": opShape,
  "order": orderShape,
  "pick": pickShape,
  "point": pointShape,
  "pop": popShape,
  "press": pressShape,
  "queue": queueShape,
  "return": returnShape,
  "revert": revertShape,
  "ring": ringShape,
  "role": roleShape,
  "route": routeShape,
  "row": rowShape,
  "scale": scaleShape,
  "scene": sceneShape,
  "seal": sealShape,
  "side": sideShape,
  "side-path": sidePathShape,
  "source": sourceShape,
  "stamp": stampShape,
  "start-finish": startFinishShape,
  "step": stepShape,
  "strip": stripShape,
  "table": tableShape,
  "task": taskShape,
  "value": valueShape,
  "value-scale": valueScaleShape,
  "write": writeShape,
  "zoom": zoomShape,
} as const;
