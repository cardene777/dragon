/** 見本帳の部品の頁の、2つの軸で置く図の軸の説明 (#3622)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "4象限マトリクスの横軸と縦軸です。軸の名前と、両端の言葉を表示します。",
  en: "Two-axis matrices only. Write axis <name> [from: <low end>, to: <high end>] twice before the first step, the horizontal axis first and then the vertical one. The horizontal arrow runs below the areas and the vertical arrow left of them, each with its name and both ends.",
};
