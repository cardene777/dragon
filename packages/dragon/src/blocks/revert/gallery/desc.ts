/** 見本帳の部品の頁の、取り消しの説明 (#3389、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "失敗した呼び出しです。その中で行った変更を、すべて元に戻します。",
  en: "Pipe diagrams only. revert <who>: <reason> in a step makes the innermost call fail, and the changes inside it are undone. The failing box gets a tag with a cross and the reason.",
};
