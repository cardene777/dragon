/** 見本帳の部品の頁の、場面の説明 (#3878)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "途中から分かれる流れを、1つの図に3つまで描きます。縦に並べて比べるか、ボタンで選んで切り替えます。",
  en: "Up to three scenes in one diagram, each taking its own way from the point where they split. scenes picks whether the scenes are stacked and played together or one scene chosen with its name button is followed. A scene stops at the step with stop and shows the reason.",
};
