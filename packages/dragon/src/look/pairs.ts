/**
 * 部品の対応の図 (`pairs`、#4178) の見た目の値。
 *
 * ほかの値と同じく値の表の層 (`look/`) に置き、描く file は字の大きさと線の太さと間をここと `values.ts` から読む。
 * 部品の対応の図の並べ方と描き方 (`kinds/pairs/layout.ts` と `render/pairs.ts`) は後から読む塊にあるので、
 * `values.ts` の `LOOK` と `TYPE` に入れず、部品の対応の図を描かない頁が最初に読む script にこの値を持たせない。
 * 見た目の元は step 2 で本人が選んだ案D (2 つの列を両端に丸の印の付いた線で結ぶ) と案E (対の中身を真ん中の列に置く)
 */
import type { TextStyle } from "./values";

const text = (size: number, weight: number, family: TextStyle["family"] = "sans"): TextStyle => ({
  size,
  weight,
  family,
});

/**
 * 部品の対応の図の字。列の見出し (`side`)、部品の名前 (`part`) と説明 (`note`)、対の中身 (`label`)、真ん中の列の見出し (`middle`)、
 * 例の見出し (`exampleHead`) と札 (`example`)、違う所の名前 (`differName`) と文 (`differ`) と「≠」の印 (`neq`)
 */
export const PAIRS_TYPE = {
  side: text(14, 700),
  part: text(13, 700),
  note: text(11.5, 500, "mono"),
  label: text(12, 600),
  middle: text(13, 700),
  exampleHead: text(11, 700),
  example: text(12, 600),
  differName: text(13, 700),
  differ: text(12, 500),
  neq: text(16, 700),
} as const;

/**
 * 図の外周の余白 `margin` と、広い並べ方を本文の段に収める幅の目安 `fit`
 * (超える時は列の外の例の札の組を部品の下へ移し、次に列の間の余白を詰める)。渡された枠の幅が広い並べ方の幅に足りない時は、縦に積む並べ方にする。
 * `side` は列で、見出しの帯の高さ `head`、地の余白 `pad`、角の丸み `radius`。
 * `part` は部品の札で、幅の下限 `minW` と上限 `maxW`、字の左右の余白 `padX` と上下の余白 `padY`、名前の行の高さ `lineH`、説明の行の高さ `noteH`、
 * 行どうしの間 `gap`、角の丸み `radius`、まだ対になっていない部品の濃さ `faint`、高さの下限 `minH`、対になった縁の太さ `strong`。
 * `gap` は 2 つの列の間で、幅の下限 `min`、中身の札と列の間 `padX` と詰める時の下限 `padLeast`、中身の札を折る幅 `labelW`。
 * `label` は対の中身の札で、字の左右の余白 `padX` と上下の余白 `padY`、行の高さ `lineH`、角の丸み `radius`。
 * `dot` は対の線の両端の丸の半径、`line` は対の線の太さ。
 * `example` は例の札の組で、部品との間 `gap`、見出しの高さ `head`、札の高さ `h`、札どうしの間 `gapY`、字の左右の余白 `padX`、角の丸み `radius`。
 * `differ` は違う所の帯で、対の行との間 `gap`、字の左右の余白 `padX` と上下の余白 `padY`、名前の行の高さ `nameH`、文の行の高さ `lineH`、
 * 「≠」の印の幅 `neqW`、角の丸み `radius`、関わる対の線へ引く線をずらす間 `linkStep`。
 * `lane` は狭い幅で対の線を通す右の道で、道どうしの間 `gap` と部品との間 `pad`。`dash` は空いた札と違う所から引く線の点線の模様。
 * `tint` は地の濃さで、列 `side`、中身の札 `label`、違う所の帯 `differ`、光った対の線の後ろの帯 `lit`
 */
export const PAIRS_LOOK = {
  margin: 20,
  fit: 720,
  side: { head: 40, pad: 10, radius: 14 },
  part: {
    minW: 140,
    maxW: 220,
    padX: 12,
    padY: 10,
    lineH: 17,
    noteH: 15,
    gap: 12,
    radius: 10,
    faint: 0.38,
    minH: 44,
    strong: 2.2,
  },
  gap: { min: 150, padX: 28, padLeast: 14, labelW: 190 },
  label: { padX: 10, padY: 6, lineH: 16, radius: 8 },
  dot: 4,
  line: 1.6,
  example: { gap: 12, head: 16, h: 26, gapY: 6, padX: 8, radius: 6 },
  differ: { gap: 22, padX: 14, padY: 10, nameH: 22, lineH: 16, neqW: 30, radius: 12, linkStep: 8 },
  lane: { gap: 7, pad: 10 },
  dash: [4, 4],
  tint: { side: 4, label: 14, differ: 7, lit: 22 },
} as const;
