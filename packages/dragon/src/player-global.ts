/**
 * HTML に書き出した頁へ埋める script の入口。1 file に束ね、`DragonPlayer.mountDiagram` として出す。
 * 書き出した頁は外を読めないので、全ての図の種類の部品と、手描きの線 (#3643) に描き替える処理と、パイプ図の部品で描く時系列図の見た目 (#3720) を持つ (#3248)。
 * 絵柄集の表は持たず、頁に収めた、図が使った絵柄だけを読み込みの時に登録する (#3493)。
 */
import "./kinds/all";
import "./render/pen-all";
import "./render/look-all";
// 押すと出る札の層を作る処理 (#3877)。書き出した頁は外を読めないので、読み込みの時に置く
import "./blocks/pop/cards-all";
import "./blocks/pop/detail-all";

import { registerPageIcons } from "./blocks/icon/page-icons";

registerPageIcons(document);

export { mountDiagram } from "./player";
