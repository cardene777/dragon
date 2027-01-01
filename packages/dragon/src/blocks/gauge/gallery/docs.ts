/** 使い方の頁の「帯」の節の、量の目盛りの段落 (#3880)。押すと開く内訳の札の段落は #3896 で、列の図の札は #4040 */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "strip",
  ja: [
    "上限のある量を横棒で見せる部品です。フロー図と担当表で使えます。最初の`step`より前に、`gauge <ID> as <名前> [on: <箱>, limit: <上限>, unit: <単位>]`で宣言します。",
    "ステップの中に`set <ID>: <合計>`と書くと、棒がその値まで動きます。`20 / 100 USDC`のような値と、前のステップから増えた量か減った量を表示します。値を書かないステップでは、前の値が続きます。",
    "棒は`on`に書いた箱のすぐ下に付きます。`on`を省くと、図の上に置かれます。上限を超えたステップでは、超えた分が赤くなり、「上限を超えた」と表示されます。この言葉は`[over: <文字>]`で変えられます。",
    "`set <ID>: <確定> [hold: <予約>]`と書くと、確定した量を濃い色で、予約した量を薄い色で、同じ棒に塗り分けます。棒の下には「確定 40」「予約 30」のように内訳を表示します。上限とは2つの合計で比べます。`hold`のない`set`を書くと、予約は0に戻ります。",
    "最初の行に`[note: pop]`を付けたフロー図と担当表では、棒の名前の横にiの印が付きます。棒を押すと、ステップごとの増減と値の一覧が開きます。印刷では、すべてのステップを並べます。",
  ],
  en: [
    "A gauge shows an amount with a limit as a bar, in a flow or a lineup diagram. Declare it before the first `step` with `gauge <id> as <name> [on: <box>, limit: <limit>, unit: <unit>]`.",
    "Inside a step, `set <gauge>: <total>` moves the bar to that value. It shows `20 / 100 USDC` and a tag with the change from the step before. A step without it keeps the value.",
    "A gauge sits right under its `on` box, and a gauge without `on` sits in the band at the top. Over the limit, the extra part grows in red with an over the limit tag under it. Change the tag with `[over: <text>]`.",
    "`set <gauge>: <confirmed> [hold: <held>]` paints the confirmed amount in the full color and the held amount after it in a pale shade of the same color, with `confirmed 40` and `held 30` under the bar. The value shows their sum, and the sum is compared with the limit. A `set` without `hold` clears the held amount.",
    "In a flow or a lineup diagram with `[note: pop]` on the first line, clicking a gauge with a value opens a breakdown card just below it, and the gauge gets a round i mark right after its name. The card lists each step that sets a value, up to the step on screen, with its name, a small bar, the change, and the value. The printed form lists every step.",
  ],
};
