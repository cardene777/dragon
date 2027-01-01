/**
 * 1 file で開ける HTML。字と、頁に図を置いて動かす script と、原本の JSON を収める。
 *
 * 開くと頁と同じく、枠の幅で見せ方を選び、動きを嫌う設定では止め絵を釦で送る。
 * 外へ何も取りに行かない。絵柄集の絵柄 (`tabler:<名前>`) は、図が使った絵柄の形だけを頁に収める (#3493)。
 *
 * 命令の書き出し (`dragon export`) とブラウザの書き出す入口 (`captureHtml`、#3667) の両方がこの組み方を使う。
 * 再生の script (`player.global.js`) の中身は呼ぶ側が読んで渡す。命令は file から、ブラウザは入口の隣から読む。
 * ブラウザも読むので、Node の組み込みの module を読まない。
 */
import { iconsElement } from "../blocks/icon/page-icons";
import { setIconFields } from "../blocks/icon/set-fields";
import { EDGE_PLAYER_ROOM_CSS, EXPORT_PAGE_ROOM_CSS } from "../look/player-room";
import { esc } from "../render/parts";
import type { PagePlan } from "./page";

/**
 * 頁の HTML。`plan` は原本から集めた物 (`planPage`)、`fontCss` は字の `@font-face` の並び、`player` は再生の script の中身。
 * 頁の `lang` 属性は図の中の字の言葉にし、名前をその言葉の声で読ませる (#3001)
 */
export function pageHtml(
  plan: Pick<PagePlan, "source" | "palette" | "vars" | "lang" | "rendered" | "line"> &
    Partial<
      Pick<
        PagePlan,
        | "layouts"
        | "design"
        | "titleOutside"
        | "description"
        | "detailDarkVars"
        | "controls"
        | "menu"
      >
    >,
  fontCss: string,
  player: string,
  infoLogos = "",
): string {
  const diagram = plan.source;
  // `</script>` で script が途切れないよう、`<` を JSON の逃がし方で書く
  const json = JSON.stringify(diagram).replace(/</g, "\\u003c");
  // 手描きの線は、頁が図を描き直す時にも同じ描き方で描くよう渡す。定規の線の頁は前と同じ字のまま (#3643)
  const said = JSON.stringify({
    palette: plan.palette.id,
    theme: plan.detailDarkVars ? undefined : plan.rendered.theme,
    lang: plan.lang,
    titleOutside: plan.titleOutside,
    description: plan.description,
    controls: plan.controls,
    menu: plan.menu,
    ...(plan.design ? { design: plan.design, line: plan.line } : {}),
    ...(plan.line === "pen" ? { line: plan.line } : {}),
  });
  const darkCss = plan.detailDarkVars
    ? `@media(prefers-color-scheme:dark){:root{${plan.detailDarkVars}}}`
    : "";
  // 配管の図は収めた並べ方を別の要素に置き、描く時に渡して道を探さずに描く (#3748)。ほかの図の頁は前と同じ字のまま
  const layouts = plan.layouts?.length ? `<script type="application/json" id="dragon-layouts">${JSON.stringify(plan.layouts).replace(/</g, "\\u003c")}</script>` : "";
  const options = layouts ? `Object.assign(${said},{layouts:JSON.parse(document.getElementById("dragon-layouts").textContent)})` : said;
  return [
    "<!doctype html>",
    `<html lang="${plan.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`,
    `<title>${esc(diagram.title)}</title>`,
    // 再生の帯の左右と下の余白は置いた頁が付ける (`player.ts`)。図は窓の幅いっぱいに置き、帯の字と釦と進み具合だけを窓の縁から離す。
    // 帯つきの図の帯の枠も同じ余白を付けるので、値は 1 つの定数から読む (`look/player-room.ts`、#3744)
    `<style>${fontCss}:root{${plan.vars}}${darkCss}html,body{margin:0}body{background:var(--bg)}${EDGE_PLAYER_ROOM_CSS}${plan.rendered.fitContents ? EXPORT_PAGE_ROOM_CSS : ""}</style>`,
    '</head><body><div id="dragon"></div>',
    `<script type="application/json" id="dragon-diagram">${json}</script>`,
    ...(layouts ? [layouts] : []),
    // 頁の script が読み込みの時に登録するので、script より前に置く
    iconsElement(setIconFields(diagram).map(([, value]) => value)),
    infoLogos,
    `<script>${player.replace(/<\/script/gi, "<\\/script")}</script>`,
    `<script>DragonPlayer.mountDiagram(document.getElementById("dragon"),JSON.parse(document.getElementById("dragon-diagram").textContent),${options});</script>`,
    "</body></html>",
  ].join("\n");
}
