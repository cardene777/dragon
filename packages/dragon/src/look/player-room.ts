/**
 * 図を窓の幅いっぱいに置く入れ物が再生の部品に付ける余白 (#3398、#3744)。
 *
 * 再生の帯の左右と下の余白は置いた頁が付ける (`player.ts`)。図を窓の幅いっぱいに置く入れ物は、図を縁まで広げたまま、
 * 帯の字と釦と進み具合だけを窓の縁から離す。
 * 試す図は段の説明の帯の下に入力の帯を置くので、下の余白は帯ではなく再生の部品の下に付け、最後に置いた帯を窓の下の縁から離す (#3437)。
 * 配管の図の下の段の矢印と呼び出しの結果も、帯と同じだけ窓の左右の縁から離す (#3418、#3450)。
 * 1 file の HTML (`export/html.ts`) と帯つきの図の帯の枠 (`frame/dragon-frame.mjs`) が同じ余白を付けるので、値をここに 1 つだけ置く
 */
export const EDGE_PLAYER_ROOM_CSS =
  ".dg-player{padding-bottom:12px}.dg-bar,.dg-calls{padding:0 16px}";

export const EXPORT_PAGE_ROOM_CSS = "#dragon{padding-block-start:24px}";
