/**
 * 全ての図の種類の部品を持つ、描く部品の入口 (#3248)。描く本体は `draw.ts` が持つ。
 * 全部入りの入口の中 (書き出し) と検査が読む。軽い入口は種類を後から読むので `draw.ts` を直に読む。
 * 絵柄集の絵柄の表も全て登録する (#3493)。書き出した HTML の頁は、ここで引いた表から図が使った絵柄だけを収める。
 */
import "../kinds/all";
import "../blocks/icon/sets-all";
import "./pen-all";

export * from "./draw";
