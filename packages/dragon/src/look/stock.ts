/**
 * 物の集まりの図 (`stock`、#4178) の見た目の値。
 *
 * ほかの値と同じく値の表の層 (`look/`) に置き、描く file は字の大きさと線の太さと間をここと `values.ts` から読む。
 * 物の集まりの図の並べ方と描き方 (`kinds/stock/layout.ts` と `render/stock.ts`) は後から読む塊にあるので、
 * 持ち主ごとのカードの図と同じく `values.ts` の `LOOK` と `TYPE` に入れず、物の集まりの図を描かない頁が最初に読む script にこの値を持たせない。
 * 見た目の元は step 2 で本人が選んだ案A (口に門を立てた入れ物と、門の下の受け皿) と案B (未使用と使用済みの 2 つの区画)
 */
import type { TextStyle } from "./values";

const text = (size: number, weight: number, family: TextStyle["family"] = "sans"): TextStyle => ({
  size,
  weight,
  family,
});

/**
 * 物の集まりの図の字。入れ物と表と区画の名前 (`title`) と説明 (`note`)、物のカードの名前 (`card`) と金額 (`amount`) と使える条件 (`lock`)、
 * 門と枠の出来事の名前 (`event`) と説明 (`eventNote`)、受け皿の題 (`tray`)、規則の番号 (`ruleNo`) と名前 (`rule`) と印 (`mark`) と外れた値 (`failed`)、
 * 順番の帯の題 (`queue`) とチップ (`chip`)、表の列の見出し (`head`) と行の名前 (`row`) と値 (`value`) と前の値 (`old`)、
 * 合計と差の札の名前 (`tagName`) と値 (`tagValue`)、断りの札 (`refusal`)、入力の名札 (`input`) と指す物 (`target`) と証明 (`proof`)、
 * 連なりの点の名前 (`dot`) と線の名前と金額 (`line`)。名札と金額は桁が揃うよう等幅の字で書き、仮名か漢字を含む字は和文の字で書く
 */
export const STOCK_TYPE = {
  title: text(15, 700),
  note: text(12, 500),
  card: text(12.5, 600, "mono"),
  amount: text(17, 700, "mono"),
  lock: text(11.5, 500),
  event: text(13, 700),
  eventNote: text(11.5, 500),
  tray: text(12, 600),
  ruleNo: text(11.5, 700, "mono"),
  rule: text(12.5, 500),
  mark: text(14, 700),
  failed: text(11.5, 600),
  queue: text(12, 600),
  chip: text(12.5, 700),
  head: text(12, 600),
  row: text(13, 600),
  value: text(14, 700, "mono"),
  old: text(12, 500, "mono"),
  tagName: text(12, 600),
  tagValue: text(15, 700, "mono"),
  refusal: text(12.5, 700),
  input: text(12, 700, "mono"),
  target: text(11.5, 500, "mono"),
  proof: text(11.5, 500),
  dot: text(12.5, 700),
  line: text(11.5, 600, "mono"),
} as const;

/**
 * 図の外周の余白 `margin` と、広い並べ方を本文の段に収める幅の目安 `fit` (超える時は連なりの列の間を詰める)。
 * 渡された枠の幅が広い並べ方の幅に足りない時は、縦に積む並べ方にする。
 * `card` は物のカードで、幅の下限 `minW` と上限 `maxW`、高さ `h`、間 `gap`、角の丸み `radius`、字の左右の余白 `padX`、
 * 名前と金額の基準線 `nameY` と `amountY`、使える条件の帯の高さ `band`、縁の太さ `edge` と光った縁の太さ `strong`、
 * 使った物と印を付けない物の濃さ `faint`、取り消し線の太さ `strike`。
 * `pool` は入れ物で、左右と下の余白 `pad`、名前の帯の高さ `head`、名前と説明の基準線 `nameY` と `noteY`、角の丸み `radius`、地の濃さ `tint`、
 * 口の幅 `mouth` と、口が門の上下に足す長さ `mouthPad`。
 * `gate` は口に立つ門で、幅の下限 `minW` と上限 `maxW`、高さの下限 `minH`、上下の余白 `padY`、字の左右の余白 `padX`、行の高さ `lineH`、
 * 門どうしの間 `gap`、門と入れ物の間 `toPool`、角の丸み `radius`、地の濃さ `tint`。
 * `tray` は受け皿で、上の余白 `top` (題を置く)、余白 `pad`、門の下からの間 `gap`、角の丸み `radius`、点線の模様 `dash`、空の受け皿の高さ `emptyH`。
 * `rule` は規則の行で、高さ `h`、外れた値を置く行を足した高さ `failH`、行どうしの間 `gap`、門との間 `toGate`、番号の丸の大きさ `chip`、幅の上限 `maxW`。
 * `queue` は順番の帯で、高さ `h`、下の物との間 `gap`、チップの高さ `chipH` と間 `chipGap` と字の左右の余白 `padX`。
 * `table` は 2 列の表で、名前の帯の高さ `head`、列の見出しの帯の高さ `cols`、行の高さ `row`、字の左右の余白 `padX`、入れ物との間 `gap`、地の濃さ `tint`。
 * `tag` は合計と差と断りの札で、高さ `h`、1 行の札の高さ `oneH`、字の左右の余白 `padX`、入れ物との間 `gap`、角の丸み `radius`。
 * `zones` は区画で、区画の間に足す余白 `gap`、題の帯の高さ `head`。
 * `frame` は入れ物の無い図の出来事の枠で、題の帯の高さ `head`、余白 `pad`、入力の札の幅 `inputW` と高さ `inputH`、物の列との間 `toItems`、枠どうしの間 `gap`。
 * `tag` の `lineH` は名前の行の高さ、`nameW` は名前を折る幅、`padY` は上の余白。
 * `chain` は連なりの形で、出来事の札の高さの半分 `r`、出来事の列の間 `col`、線の行の間 `row`、切れ端の長さ `stub`、開いた端の長さ `open`、
 * 札の字の左右の余白 `padX`、札から線の行へ出る長さ `out`、狭い幅の出来事の段の間 `flow`、線の名前の行の高さ `label`
 */
export const STOCK_LOOK = {
  unusedFace: "var(--face-blue)",
  margin: 20,
  fit: 720,
  card: {
    minW: 120,
    maxW: 200,
    h: 74,
    gap: 10,
    radius: 9,
    padX: 11,
    nameY: 19,
    amountY: 44,
    band: 20,
    edge: 1.1,
    strong: 2.2,
    faint: 0.38,
    strike: 1.8,
  },
  pool: { pad: 14, head: 52, nameY: 27, noteY: 43, radius: 16, tint: 7, mouth: 8, mouthPad: 10 },
  gate: {
    minW: 104,
    maxW: 232,
    minH: 58,
    padY: 12,
    padX: 10,
    lineH: 17,
    gap: 14,
    toPool: 22,
    radius: 10,
    tint: 14,
  },
  tray: { top: 34, pad: 12, gap: 24, radius: 12, dash: [5, 4], emptyH: 60 },
  rule: { h: 30, failH: 48, gap: 6, toGate: 14, chip: 20, maxW: 300 },
  queue: { h: 44, gap: 18, chipH: 26, chipGap: 8, padX: 12 },
  table: { head: 34, cols: 26, row: 36, padX: 12, gap: 28, tint: 6 },
  tag: { h: 52, oneH: 34, padX: 12, gap: 14, radius: 10, lineH: 15, nameW: 150, padY: 8 },
  zones: { gap: 26, head: 44 },
  frame: { head: 38, pad: 12, inputW: 176, inputH: 54, toItems: 64, gap: 18 },
  chain: { r: 11, col: 176, row: 62, stub: 16, open: 132, padX: 10, out: 14, flow: 118, label: 14 },
  /**
   * 地と縁の濃さ (色の役の色を混ぜる割合)。使える条件の帯 `band`、札 `tag`、断りの札 `refusal`、順番の帯のチップ `chip`、
   * 印を付けた表の行 `row`、入力の札 `input`、受け皿 `tray`、出来事の枠 `frame`
   */
  tint: { band: 8, tag: 12, refusal: 12, chip: 10, row: 14, input: 6, tray: 5, frame: 6 },
} as const;
