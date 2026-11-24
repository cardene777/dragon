/** 使い方の頁の「帯」の節の、量の目盛りの段落 (#3880) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "strip",
  ja: [
    "手順の図と列の図は、最初の`step`より前に`gauge <名札> as <名前> [on: <箱>, limit: <数>, unit: <単位>]`と書くと、上限のある量を目盛りで見せる。目盛りは`on`の箱のすぐ下に置かれ、`on`を書かない目盛りは図の上の帯に置かれる。同じ箱の目盛りは宣言した順に縦に積まれる。",
    "段の中で`set <目盛り>: <総量>`と書くと、棒がその総量まで動き、「40 / 100 USDC」の字が出る。書かない段は前の段の値を保ち、前より小さい値を書くと棒が縮む。値が変わった段は棒の横に`+20`か`−20`の札が出る。",
    "上限を超えた段は、上限の点線から超えた分だけが赤く伸び、目盛りの下に「上限を超えた」の赤い札が出る。札の字は`[over: <字>]`で替えられる。`limit`を書かない目盛りは棒を描かず、値と単位だけを出す。",
  ],
  en: [
    "In flow and lineup diagrams, `gauge <id> as <name> [on: <box>, limit: <number>, unit: <unit>]` before the first `step` shows an amount with a limit as a gauge. The gauge sits just below the `on` box, and a gauge without `on` sits in a band at the top. Gauges on the same box stack in the order they are declared.",
    "`set <gauge>: <total>` in a step moves the bar to that total and shows a text such as 40 / 100 USDC. A step without it keeps the value, and a smaller value shrinks the bar. A step that changes the value shows `+20` or `−20` beside the bar.",
    "In a step over the limit, only the extra part grows in red from the dotted limit line, and a red label says over the limit below the gauge. `[over: <text>]` changes that text. A gauge without `limit` draws no bar and shows only the value and the unit.",
  ],
};
