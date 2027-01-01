/** 使い方の頁の「配管の図」の節の、畳みの段落 (#3389) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "pipe",
  ja: [
    "呼び出しの行に`[fold]`を付けると、その呼び出しの中のステップを1つの箱にまとめます。箱には、中のステップの数と、中にだけ登場する人や仕組みの数を表示します。箱を押すと中身が開きます。",
  ],
  en: [
    "Add `[fold]` to a call line and the steps inside that call fold into one box that shows how many steps are inside and how many parties appear only there. Those parties get no column while the box is closed. Click the box to open those steps.",
  ],
};
