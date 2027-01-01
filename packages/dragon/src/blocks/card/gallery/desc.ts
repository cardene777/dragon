/** 見本帳の部品の頁の、持ち主ごとのカードの説明 (#3846)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "持ち主の間で渡していくカードです。だれがどのカードを持ち、合計がいくらかを表示します。",
  en: "Owner card diagrams only. An item <id> as <name> in <column>, <column> line puts a card in columns declared with box lines, and every column in in gets its own copy. An item line in a step makes a card in that step, item <id> in <column> on an existing card moves it, delete strikes a card through and keeps it, and refuse <card or column>: <reason> shows a refused panel and changes nothing. Each column total adds the amounts of the cards not deleted, unit by unit, and a total that changed in a step keeps its old amount struck through.",
};
