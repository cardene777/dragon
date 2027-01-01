/** 使い方の頁の「段」の節の、場面の段落 (#3878) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "steps",
  ja: [
    "フロー図と担当表では、1つの図に場面を3つまで書けます。共通の箱とステップを先に書き、その後ろに、`scene <名前>`と`end`の間へ場面ごとのステップを書きます。ステップの中に`stop <理由>`を書くと、その場面はそこで止まり、理由を表示します。",
    "見せ方は、最初の行の`[scenes: stack]`か`[scenes: pick]`で選びます。省くと`stack`になります。`stack`は場面を縦に並べ、すべての場面を同時に進めます。流れが分かれる所には、「ここから分かれる」と表示します。`pick`は場面の名前のボタンを表示し、選んだ場面だけを最初から進めます。印刷では、どちらもすべての場面を順に並べます。",
  ],
  en: [
    "Flow and lineup diagrams can hold up to three scenes. Write the boxes and the steps shared by all scenes once, then write each scene's own steps from the point where they split between `scene <name>` and `end`. `stop <reason>` in a step stops that scene there and shows the reason.",
    "Choose how the scenes are shown with `[scenes: stack]` or `[scenes: pick]` on the first line; without it, the diagram uses `stack`. `stack` lines the scenes up top to bottom with each box at the same horizontal place in every scene, and moving on plays all scenes together. Shared steps draw their lines in gray, a scene's own steps in the scene's color, and a tag reading \"splits here\" in the scene's color sits on the top edge of the box or lane where the scene splits off. `pick` shows a button per scene name; pressing one goes back to that scene's first step and moves only that scene. When printed, both stack every scene and print the still of each of its steps in order, with the step number and `say` text.",
  ],
};
