/**
 * 試す図 (`try`、#3337) の見た目の値。
 *
 * ほかの値と同じく値の表の層 (`look/`) に置き、描く file は字の大きさと色をここと `values.ts` から読む。
 * 試す図の配置と描画 (`layout/try.ts` と `render/try.ts`) は後から読む塊にあるので、列の図と同じく `values.ts` の `LOOK` に入れない。
 * 待ち行列に縦に収まるチップの数 (`queueMost`) は記法を読む所も使う (満杯の待ち行列へ送る行を断る) ので、この file は描く部品を読まない。
 * 見た目の元は承認した板 (網を上に、待ち行列と、prev と hash を `=` でつないだ機械の列を下に置く形)。
 */
import type { ColorKey } from "./values";

/**
 * 図の幅の下限 `width`、外周の余白 `margin`、部品どうしの間 `gap`。部品は書いた順に上から積む。
 * `head` は部品の題で、部品の上端から題の基準線まで `titleY`、中身の上端まで `body`。
 * `route` は網で、節の丸の半径 `r`、同じ列の節どうしの間 `pitch`、両端の列を図の左右から離す `padX`、丸の真ん中から名札の基準線まで `labelY`、
 * 名札の下の余白 `bottom`、丸の中の絵柄の縮み `glyph`、部品を横に並べた時 (#3429) に隣の列の名札どうしを離す間で、これより近い名札を上へ逃がす (#3478) 間 `labelGap`、
 * 関門で止まった節 (#3476) に描く輪を節の丸の縁から離す間 `stop`、隣の名札とぶつかる名札を節の上へ逃がす時 (#3478) の丸の真ん中から名札の基準線まで `labelUp` と、
 * 上へ逃がした名札が題の行とぶつからないよう網の節を下げる名札 1 行ぶんの高さ `upRow`。
 * `queue` は待ち行列で、チップを積む所の高さ `h` (縦に収まる数はここから導く)、枠の内側の余白 `padX` と `padY`、チップの列と字の間 `hintGap`。
 * `chip` はチップで、高さ `h`、チップどうしの縦の間 `gap`、字の左右の余白 `padX`、名前と値の間 `valueGap`、幅の下限 `minW`、角の丸み `radius`。
 * `block` はブロックで、幅の下限 `w`、隣のブロックとの間 `gap` (つながりの線と印を置く)、内側の左右の余白 `padX`、上の余白 `padTop`、
 * 番号の行の高さ `noH`、行どうしの間 `rowGap`、prev と hash の行の高さ `row`、SHA-256 の字の行の高さ `sha`、下の余白 `padBottom`、
 * 角の丸み `radius`、prev と hash の行の角の丸み `rowRadius`、行の中の字の左の余白 `rowPad`、札と値の間 `keyGap`、
 * 縦に組んだ形 (#3366) でつながりの線を回すブロックの右の端からの長さ `side` (つながりの印の真ん中がここに来る)。
 * `link` はつながりの印の一辺 `badge`。`fold` は畳んだ印の高さ `h` と字の左右の余白 `padX`。`shown` は出すブロックと記録の数。
 * `record` は記録の列 (#3441) の記録で、幅の下限 `w`、隣の記録との間 `gap`、番号と印の札の間 `headGap`、印の札の字の左右の余白 `markPadX`。
 * 記録は 1 件を 1 行に詰め (#3536)、行の寸法は `record.row` が持つ。印の札の高さは畳んだ印の高さ (`fold.h`) を使う。
 * `color` は部品の色 `part`、切れたつながりの色 `broken` (橙)、網の中の節の色 `node`、関門で止まった節と記録の色 `stop` (#3476)。
 * `shift` は状態の部品 (#3536) で、箱の上の今の状態の印の余白 `top`、隣の箱との間の下限 `gap`、道の名前の札の左右に空ける間 `labelGap`、
 * 縦に組んだ形の箱どうしの縦の間 `rowGap`、箱の下か右を回す道の箱からの間 `lane` と道どうしの間 `lanePitch`、
 * 同じ箱に出入りする道を真ん中からずらす幅 `apart`、今の状態の印の半径 `r` と箱の左上の角からの位置 `x`、部品の下の余白 `bottom`、
 * 印が道を辿って移る長さの下限 `slide` (秒)。箱の大きさと字の大きさは状態遷移図の箱と線の名前の値を使う。
 * 描き直した形 (#3536) の値として、lock する状態の上の帯 `band` (高さ、箱との間、角の丸み)、箱の中の札と名前 `box`
 * (左の余白、札と名前の字の基準線、札の印の縮みと幅と字との間)、lock する状態の斜線 `hatch` (間と太さ)、
 * 断られた時に箱を揺らす長さと揺れ幅 `shake`、断られた印の × の丸の半径 `cross` を持つ。今の状態の印は箱の右下の角に置く (`mark.x` は角からの内寄せ)。
 * `tick` は時間軸の部品 (#3536) で、中身の上端から物差しの上端まで `meterY`、物差しの下から印の列の上端まで `rowGap`、
 * 印の列から時刻の目盛りの線まで `axisGap`、目盛りの線から字の基準線まで `tickY`、字の下の余白 `bottom`、目盛りどうしの間の下限 `minPitch`、
 * 目盛りの字どうしを離す間 `labelGap`、時間軸の左右の余白 `padX`。物差しの高さと印と針と目盛りの線と字の大きさは時間軸の図の値を使う。
 * `tree` は木の部品 (#3536) で、中身の上端から根の上端まで `top`、葉の下の札の下から中身の字の基準線まで `valueY`、中身の字の下の余白 `bottom`、
 * 根の右から最初の根の字までの間 `firstGap`、最初の根の字の 2 行の間 `firstLine`。箱と札の大きさと深さの段の間と字の大きさは木の図の値を使う
 */
export const TRY_LOOK = {
  width: 736,
  margin: 24,
  gap: 30,
  head: { titleY: 12, body: 24 },
  route: { r: 17, pitch: 62, padX: 46, labelY: 31, bottom: 6, glyph: 0.62, labelGap: 16, stop: 5, labelUp: 25, upRow: 18 },
  queue: { h: 196, padX: 14, padY: 14, hintGap: 22 },
  chip: { h: 26, gap: 8, padX: 10, valueGap: 8, minW: 72, radius: 4 },
  block: {
    w: 196,
    gap: 52,
    padX: 14,
    padTop: 12,
    noH: 16,
    rowGap: 10,
    row: 28,
    sha: 18,
    padBottom: 14,
    radius: 8,
    rowRadius: 4,
    rowPad: 8,
    keyGap: 8,
    side: 42,
  },
  record: {
    w: 160,
    gap: 18,
    headGap: 12,
    markPadX: 8,
    /**
     * 記録を 1 件 1 行に詰めた形 (#3536)。1 行の高さ `h` と、1 行に入らない記録を 2 行に分けた時の高さ `h2`、行どうしの間 `gap`、
     * 行の左右の余白 `padX`、字の塊どうしの間 `segGap`、エラーの名前の札の字の左右の余白 `codePadX` と札の高さ `codeH`
     */
    row: { h: 34, h2: 58, gap: 6, padX: 12, segGap: 12, codePadX: 6, codeH: 20 },
  },
  link: { badge: 20 },
  fold: { h: 22, padX: 8 },
  shift: {
    top: 10,
    gap: 44,
    labelGap: 12,
    rowGap: 46,
    lane: 18,
    lanePitch: 30,
    apart: 14,
    mark: { r: 10, x: 4 },
    bottom: 8,
    slide: 0.6,
    band: { h: 22, gap: 8, radius: 6 },
    box: { padX: 14, badgeY: 24, nameY: 52, icon: 0.5, iconW: 13, iconGap: 6 },
    hatch: { size: 8, line: 3 },
    shake: { at: 0.4, x: [5, -5, 3, -3] },
    cross: { r: 10 },
    /** 色を混ぜる割合 (%)。使える状態と使えない状態の地、斜線の地と線、lock の帯の地 (今の状態でない間と今の状態の間) */
    tint: { use: 9, dead: 7, hatch: 10, hatchLine: 30, band: 16, bandOn: 26 },
  },
  /**
   * 時間軸の部品を描き直した形 (#3536)。部品の上端から今の量の大きな字の基準線まで `amountY`、大きな字と上限の字の間 `amountGap`、
   * 部品の上端から量の線を引く枠の上端まで `plotTop`、枠の高さ `plotH`、枠の左の量の目盛りの字と枠の間 `gutterGap`、
   * 枠の左右の端から最初と最後の目盛りまで `inset`、量の目盛りの横線の数 `levels`、上限の線から上限の字の基準線まで `capGap`、
   * 線の脇の字と線の間 `markGap`、断った送信の費用の棒の幅 `bar` と角の丸み `barRadius`、断った印の × の丸の半径 `cross`、今の量の点の半径 `dot`、
   * 枠の上端から今の線の字の基準線まで `nowY`。色を混ぜる割合 (%) は量の面 `area` と費用の棒 `bar`。先の時刻の斜線の間と太さは `future`
   */
  tick: {
    amountY: 30,
    amountGap: 6,
    plotTop: 54,
    plotH: 168,
    gutterGap: 8,
    inset: 10,
    levels: 4,
    capGap: 5,
    markGap: 6,
    bar: 16,
    barRadius: 3,
    cross: 9,
    dot: 6,
    nowY: 13,
    tickY: 18,
    bottom: 6,
    minPitch: 26,
    labelGap: 10,
    tint: { area: 16, bar: 14 },
    future: { size: 7, line: 1 },
  },
  /**
   * 木の部品を描き直した形 (#3536)。中身の上端から根を比べる行の上端まで `top`、比べる行の箱の高さ `compare.h` と内側の左右の余白 `compare.padX`、
   * 箱の上端から札の字と hash の字の基準線まで `compare.captionY` と `compare.hashY`、箱と `=` の丸の間 `compare.gap` と丸の半径 `compare.r`、
   * 比べる行の下から根の上端まで `compare.below`。hash は頭の 8 字を 4 字ずつ空けて書き、後ろに続きの印を付ける (`hash`)。
   * hash が変わらない枝に付ける札は、高さ `pill.h`、字の左右の余白 `pill.padX`、子の箱の上端から札の真ん中までの上げ `pill.lift`。
   * 葉の下の札の下から中身の字の基準線まで `valueY`、中身の字の下の余白 `bottom`。色を混ぜる割合 (%) は書き換えた箱の地 `tint.changed` と札の地 `tint.pill`
   */
  tree: {
    top: 6,
    compare: { h: 46, padX: 12, captionY: 17, hashY: 36, gap: 12, r: 15, below: 18 },
    hash: { head: 4, tail: 4, more: "…" },
    pill: { h: 18, padX: 9, lift: 13 },
    valueY: 18,
    bottom: 8,
    tint: { changed: 8, pill: 16 },
  },
  shown: 3,
  color: { part: "green", broken: "amber", node: "slate", stop: "rose" } satisfies Record<string, ColorKey>,
} as const;

/** 待ち行列に縦に収まるチップの数の下限と上限。上限は 1 列に並べられるチップの数 (`LANE_MOST`) と同じ */
const MOST_RANGE = [4, 12] as const;

/** 待ち行列の箱に縦に収まるチップの数。チップを積む所の高さ (`TRY_LOOK.queue.h`) にチップの高さと間で何枚入るかを、4 以上 12 以下に収める */
export function queueMost(): number {
  const { h, gap } = TRY_LOOK.chip;
  const fit = Math.floor((TRY_LOOK.queue.h + gap) / (h + gap));
  return Math.min(MOST_RANGE[1], Math.max(MOST_RANGE[0], fit));
}
