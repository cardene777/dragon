/**
 * 組み込みの見本の頁 (#3701) だけが使う言葉。日本語と英語の 2 つを持つ (#3880)。
 *
 * 組み込みの見本の頁 (`EmbedSample.tsx`) だけがこの file を読むので、build はこの字を頁と一緒に後から読む塊に入れる (#3701)。
 * 頁の題は頁の題が使うので最初に読む言葉の表 (`../text.ts`) に残す。
 */
import type { Lang } from "../text";

interface EmbeddingText {
  eyebrow: string;
  lead: string;
  back: string;
  notation: string;
  /** 5つの置き方の札の名前と説明。鍵は `EmbedSample.tsx` の `WAYS` */
  ways: Readonly<Record<"script" | "npm" | "element" | "iframe" | "standalone", { name: string; note: string }>>;
}

export const EMBEDDING_TEXT: Readonly<Record<Lang, EmbeddingText>> = {
  ja: {
    eyebrow: "組み込み",
    lead: "1つの図を、外部のページに置く5つの方法で表示しています。どの図も、ツールバーからコードの表示、エディタでの編集、コピー、エクスポート、拡大ができます。",
    back: "← 使い方の「ほかのツールに組み込む」に戻る",
    notation: "この図の記法",
    ways: {
      script: {
        name: "scriptの1行",
        note: "<pre class=\"dragon\">にdata-header属性を付けると、図にツールバーが付きます。",
      },
      npm: { name: "SDKの関数", note: "SDKのmountDragon関数で、要素にツールバー付きの図を置きます。" },
      element: {
        name: "Web Component",
        note: "defineDragonElementで登録した<dragon-diagram>要素が、中に書いた記法を図にします。",
      },
      iframe: { name: "iframe", note: "embedUrlで作ったURLを、iframeで開きます。" },
      standalone: {
        name: "standalone",
        note: "通信しないstandaloneフォルダーをページの隣に置き、HTMLの要素で書いた図を描きます。",
      },
    },
  },
  en: {
    eyebrow: "Embedding",
    lead: "The diagram below, placed on a page in each of the five ways. Every one has the bar with Code, Editor, Copy, Export and expand.",
    back: "← Back to the embedding section of the docs",
    notation: "Sample notation",
    ways: {
      script: {
        name: "One script line",
        note: 'Add data-header to a <pre class="dragon"> block and the script puts the bar on that block.',
      },
      npm: {
        name: "The SDK function",
        note: "The SDK function mountDragon puts the diagram with its bar in an element.",
      },
      element: {
        name: "Web Component",
        note: "The <dragon-diagram> element registered by defineDragonElement reads the text inside as the notation.",
      },
      iframe: { name: "iframe", note: "Open the embed page URL made by embedUrl in an iframe." },
      standalone: { name: "standalone", note: "Put the offline standalone folder beside the page and draw the HTML-form diagram." },
    },
  },
};
