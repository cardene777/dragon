/** 見本帳の部品の頁の、中身の帯の説明 (#3345、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "ステップごとに変わる値の一覧です。受け渡すデータの中身を追う時に使います。",
  en: "A strip of fields under the diagram. Each step can rewrite a field to follow what is carried.",
};
