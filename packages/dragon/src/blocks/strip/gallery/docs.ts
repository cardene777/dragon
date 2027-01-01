/** 使い方の頁の「帯」の節の段落 (#3345) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "strip",
  ja: [
    "`strip <タイトル>: <項目>, <項目>`で、ステップごとに変わる値の一覧を作ります。",
    "ステップの中に`set <項目>: <値>`と書くと値が入り、`set <項目> [tag: <文字>]`と書くとタグが付きます。",
    "認可コードや注文の状態のように、やり取りの間に変わる値を、矢印とは別に見せられます。",
  ],
  en: [
    "The strip is a table that goes with the diagram and shows values that change step by step. Declare its fields with `strip <title>: <field>, <field>`.",
    "Inside a step, `set <field>: <value>` puts a value in a field, and `set <field> [tag: <tag>]` puts a tag on it.",
    "It lets you follow what is held while messages go back and forth, such as an authorization code or the state of an order, apart from the lines.",
  ],
};
