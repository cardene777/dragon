/** 見本帳の部品のページの、飛び先の説明 (#3345、#3531)。部品のページだけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "箱を押した時に開くリンクです。別の図のページや、同じページの中の見出しへ移れます。",
  en: "Where a box leads. The box becomes a link in the drawn diagram, for example to the page that draws what is inside it. Write a path that starts with /, a URL that starts with http:// or https://, or a place on the page that starts with #.",
};
