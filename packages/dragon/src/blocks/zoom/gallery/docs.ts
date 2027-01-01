/** 使い方の頁の「時間軸の図」の節の、区切りと印の列と節目と拡大の帯の宣言の段落 (#3348) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "time",
  ja: [
    "`period <名前> <目盛りの数>`は区切りの名前と番号、`row <ID> [empty: <目盛り>]`は目盛りごとの印の列、`point <ID> at <目盛り>`は軸の下の節目です。`zoom <範囲>`で選んだ目盛りは、図の上に列として並び、宣言した箱が列ごとに表示されます。矢印は`[at: <目盛り>]`でその列の箱どうしを結び、`[into: <目盛り>]`を付けると、別の列の箱へ引けます。",
  ],
  en: [
    "`period <name> <ticks>` puts a name and a number at each period boundary, `row <id> [empty: <ticks>]` declares a row of marks with one mark per tick, and `point <id> at <tick>` declares a point below the axis. The ticks chosen with `zoom <range>` become columns in the top band, and the declared boxes appear in every column in the same order. A line with `[at: <tick>]` joins the boxes in that column, and `[into: <tick>]` picks the receiving box from another column.",
  ],
};
