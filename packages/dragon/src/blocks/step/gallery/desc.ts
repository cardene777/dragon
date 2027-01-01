/** 見本帳の部品の頁の、段の説明 (#3345、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "図の流れを区切る単位です。タイトルと説明を書き、1つずつ順に進めます。",
  en: "A step of the diagram, with its own text and command, played one at a time. view picks whether the frame follows the step or holds the whole diagram.",
};
