/** 使い方の頁の「状態遷移図」の節の、通らない道と脇道の段落 (#3347) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "state",
  ja: ["最初の`step`より前に書いた矢印は、今回は通らない道として破線になります。通らない道の先にだけある状態は、別の囲みにまとめて表示します。"],
  en: ["Lines written before the first `step` line are paths the diagram could take but does not take this time. They are drawn dotted, and nothing travels on them. A state that no step reaches (Cancelled in the example) goes in the side-path box at the top right."],
};
