/** 使い方のページの「箱」の節の、飛び先の段落 (#3345) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "boxes",
  ja: [
    "箱に`link: <リンク先>`を付けると、押した時にリンク先へ移ります。箱の中の仕組みを描いた、別の図へ案内する時などに使います。リンク先は、`/`で始まるパス、`http://`か`https://`で始まるURL、`#`で始まるページ内の見出しで書きます。",
  ],
  en: [
    "Add `link: <target>` and the box becomes a link to that target in the drawn diagram, for example to the page of another diagram that draws what is inside the box. Write the target as a path that starts with `/`, a URL that starts with `http://` or `https://`, or a place on the page that starts with `#`.",
  ],
};
