/** 使い方の頁の「時間軸の図」の節の、作業の棒の段落 (#3562) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "time",
  ja: [
    "作業の期間を見せるには、最初の`step`より前に`task <ID> as <名前> <範囲> [color: <色>]`を書きます。作業ごとに1行を使い、期間を横棒で表します。範囲は`0-2`か`13`のように、0から数えた目盛りで書きます。棒の中には`1〜3日`のように期間を表示し、針が通った分は濃く塗ります。`row`と一緒に使う時は、書いた順に上から並びます。",
  ],
  en: [
    "To show how long tasks take, as in a schedule, write `task <id> as <name> <range> [color: <color>]` before the first `step`. Each task gets its own row and is drawn as one thick bar over the ticks of the range. A range counts ticks from 0 like `mark`, as `0-2` or `13`. The name sits to the left of the row and the first and last tick names with the scale name (such as `Day 1–3`) inside the bar, and the bar fills as the needle passes. The axis uses the same tick names, each centered on its tick. A diagram with tasks needs no `row`, and tasks and rows keep the declared order from top to bottom.",
  ],
};
