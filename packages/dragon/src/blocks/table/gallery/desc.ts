/** 見本帳の部品の頁の、表の説明 (#3618)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "データベースのテーブルです。列の名前と値の例を並べ、つながる列どうしを線で結びます。",
  en: "Table relation diagrams only. Write table <id> as <name> before the first step to declare a table, and the field <name>: <value> [key, ref: <table>.<field>] lines under it become its fields. Tables sit left to right in the order written, and a line joins the fields linked with ref. In a step, pick lights a row, set rewrites a value and note adds a formula card. A diagram takes 1 to 6 tables.",
};
