/** 使い方の頁の「表どうしの関係の図」の節の、表と項目と段の中の行の段落 (#3618) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "er",
  ja: [
    "テーブルは、最初の`step`より前に`table <ID> as <名前>`で宣言します。次の`table`までの`field <名前>: <値>`が、そのテーブルの列になります。1つから6つまで書け、書いた順に左から並びます。`as <名前>`を省くと、IDがそのまま名前になります。`[color: <色>]`で色を選べます。",
    "`[key]`は主キー (PK)、`field <名前>: <値> [ref: <テーブル>.<列>]`は外部キー (FK) です。線の端は、多い側が三つ又、1つの側が縦棒になります。存在しないテーブルや列を指すとエラーになります。両方を付ける時は、`[key, ref: <テーブル>.<列>]`と書きます。",
    "ステップの中の`pick <テーブル>.<列>`は、その列を光らせます。`<テーブル>.<列> -> <テーブル>.<列> [tag: <値>]`は、つながりの線に沿って値のタグを動かします。つながっていない列どうしの矢印と、`: <名前>`を付けた矢印はエラーになります。",
    "`set <テーブル>.<列>: <値>`は、そのステップから値を書き換えます。`note <テーブル>.<列>: <文>`は、テーブルの下に説明を表示し、後のステップでも残します。同じテーブルの説明は、書いた順に下へ並びます。",
  ],
  en: [
    "Declare a table with a `table <id> as <name>` line before the first `step` line; the `field <name>: <value>` lines up to the next `table` line become its fields. A diagram takes 1 to 6 tables, and they sit left to right in one row in the order written. Without `as <name>` the id is the name, and `[color: <color>]` sets the table color.",
    "`[key]` on a field is the key mark (PK), and `field <name>: <value> [ref: <table>.<field>]` links it to a field of another table (FK). The field that holds the link is the many side and gets a three-pronged end; the field it points at is the one side and gets a bar end. A link may point at a table written before or after, and a link to a missing table or field is refused. To write both, use `[key, ref: <table>.<field>]`.",
    "`pick <table>.<field>` in a step lights the row and the table frame in that step, and the frame keeps a thin color in later steps. `<table>.<field> -> <table>.<field> [tag: <value>]` runs a value chip along the line between linked fields, and the chip stops halfway. A line between fields that are not linked, or one with a `: <name>`, is refused.",
    "`set <table>.<field>: <value>` rewrites the value of a field from that step on and shows the new value in the table color. `note <table>.<field>: <text>` shows a formula card right under the table from that step on, and it stays in later steps. Cards on the same table stack downward in the order written. A step's number sits at the right of the header of the table that step picks a row from.",
  ],
};
