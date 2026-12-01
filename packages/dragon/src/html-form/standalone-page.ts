/** HTMLの形の図を、そのまま開ける1枚のHTMLの頁で包む (#4124)。 */
import { cdnScript } from "../cdn-script";
import { DEFAULT_LANG, type NotationLang } from "../words";

const escapeTitle = (title: string): string => title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const indent = (html: string): string =>
  html
    .split("\n")
    .map((line) => (line === "" ? "" : `    ${line}`))
    .join("\n");

/** 図だけのHTMLを、そのまま開ける頁にする。 */
export function standalonePage(html: string, title: string, lang: NotationLang = DEFAULT_LANG): string {
  return [
    "<!doctype html>",
    `<html lang="${lang}">`,
    "<head>",
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escapeTitle(title)}</title>`,
    `  <script type="module" src="${cdnScript()}"></script>`,
    "</head>",
    "<body>",
    indent(html),
    "</body>",
    "</html>",
  ].join("\n");
}
