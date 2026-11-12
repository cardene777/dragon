/**
 * 量の図 (`chart`、#3560) の見た目の値。
 *
 * ほかの値と同じく値の表の層 (`look/`) に置き、描く file は字の大きさと色をここと `values.ts` から読む。
 * 量の図の配置と描画 (`kinds/chart/layout.ts` と `render/chart.ts` と量の図のブロックの描き方) は後から読む塊にあるので、
 * 列の図と配管の図と同じく `values.ts` の `LOOK` と `TYPE` に入れず、量の図を描かない頁が最初に読む script にこの値を持たせない。
 * 見た目の元は step 2 で本人が選んだ動く試作 (ドーナツと横棒)。
 */
import type { TextStyle } from "./values";

const text = (size: number, weight: number, family: TextStyle["family"] = "sans"): TextStyle => ({ size, weight, family });

/**
 * 量の図の字。段の名前 (ドーナツの輪の真ん中と横棒の上)、項目の名前 (凡例と棒の左)、ドーナツの凡例の割合、横棒の端の値。
 * 割合と値は数字なので等幅の字で描き、桁が揃って比べやすくする。
 * 漏斗の見た目 (#3621) は、段の名前 (`stage`) の下に段の数 (`count`) を太い等幅の字で、その右に前の段に対する割合を凡例の割合と同じ字で書き、
 * 薄い棒に去った数 (`left`) を書く。
 * 流れの帯の見た目 (#3636) は漏斗と同じ字で柱の上に名前と段の数と割合を、帯の下に去った数を書く。去った数を 2 行に分けた時も、数の行と言葉の行を 1 行の時と同じ字で書く
 */
export const CHART_TYPE = {
  title: text(15, 700),
  name: text(13, 500),
  share: text(13, 600, "mono"),
  value: text(12, 600, "mono"),
  stage: text(14, 500),
  count: text(15, 700, "mono"),
  left: text(13, 500),
} as const;

/**
 * 図の外周の余白 `pad`。段の番号は左上の角に、図の端から `pad` の所に丸の縁が来るよう置く。
 * `donut` はドーナツで、輪の線の真ん中の半径 `r`、輪の太さ `width`、隣の弧との隙間の長さ `gap`、輪と凡例の間 `legendGap`、
 * 凡例の行の送り `row`、色の見本の一辺 `swatch` と角の丸み `swatchRadius`、見本と名前の間 `swatchGap`、名前と割合の間 `shareGap`、
 * 図の枠が凡例を輪の右に置けない狭さの時に輪と凡例の間を縦に空ける `below`。輪の真ん中の段の名前の基準線は、字の大きさの `titleDrop` の割合だけ真ん中より下げる。
 * `bar` は横棒で、棒の高さ `h`、棒どうしの間 `gap`、角の丸み `radius`、名前と棒の間 `nameGap`、一番大きい値の棒の長さ `track` と、狭い枠で縮める下限 `trackMin`、
 * 棒の端と値の間 `valueGap`、段の番号と段の名前の間 `titleGap`、段の名前の行と最初の棒の間 `top`。名前と値の基準線は、棒の真ん中から字の大きさの `textDrop` の割合だけ下げる。
 * `funnel` は漏斗の見た目 (#3621) で、棒の高さ `h`、段どうしの間 `gap`、角の丸み `radius`、段の番号と段の名前の間 `badgeGap`、
 * 段の名前と段の数の基準線を棒の真ん中からずらす量 `nameAt` と `countAt`、段の数と割合の間の最小 `rateGap`、割合の右端と棒の間 `barGap`、
 * 最初の段の棒の長さ `track` と狭い枠で縮める下限 `trackMin`、薄い棒の中に去った数を書く時の左右の余白と外に書く時の棒の端との間 `labelPad`、
 * 薄い棒の地の濃さ `gapFill` と縁の濃さ `gapEdge`、縁と前の段から下ろす点線の太さ `edge` と点線の長さ `dash` と `linkDash`、点線を前の段の棒から離す間 `linkInset`、
 * 最後の段の行を前の段から離す間 `totalGap`、その行の去った分に引く前の段の目盛りの太さ `tick` と濃さ `tickOpacity` と上下の余白 `tickInset`。
 * 去った数の基準線は、棒の真ん中から字の大きさの `textDrop` の割合だけ下げる。
 * `stream` は流れの帯の見た目 (#3636) で、柱の真ん中どうしの間を `span` を段の数より 1 少ない数で割った長さにし、`pitchMin` と `pitch` の間に収める。
 * 柱の幅 `col` と角の丸み `radius`、最初の項目の柱の高さの上限 `height`、去った帯が曲がる内側の半径 `bend`、落ちる帯と次の柱の間に空ける `room`。
 * 隣の柱の字どうしの間 `textGap`、2 行に折った字の行の送りの字の大きさに対する割合 `line`、名前と段の数の間 `countGap`、段の数と割合の間 `rateGap`、
 * 柱の上の字と番号の丸の間 `badgeGap`、番号の丸と柱の間 `columnGap`、最初の項目の柱の下の縁から去った帯が落ちる先までの長さの下限 `fall` (一番太い去った帯の太さより短くしない)、落ちる先と去った数の間 `leftGap`、
 * 去った数と最後の段の札の間 `totalGap`。`hot` と `lit` は帯の地の濃さで、帯が現れた段と、その後の段に使う。
 * `chip` は前の項目に対する割合の札で、高さ `h`、字の左右の余白 `pad`、柱との間に空ける `room` (収まらない時は札を段の数の下の字にする)、縁の太さ `edge`。
 * `total` は最後の段の札で、高さ `h`、字の左右の余白 `pad`、言葉と割合の間 `gap`、札の左に置く番号の丸との間 `badgeGap`。
 * `drop` は去った帯を落ちる丸で、丸の塊の幅を帯の太さの `fit` の割合までにし、それが `cluster` 未満の細い帯は丸 1 つにする。
 * 塊の丸は `dots` (真ん中からの位置と半径と濃さ) で幅 `size` に並べ、`fall` 秒で落ちる先の `end` 手前まで落ちる。`arc` は曲がる所と落ちる所をそれぞれ辿る点の数
 */
export const CHART_LOOK = {
  pad: 24,
  donut: {
    r: 70,
    width: 28,
    gap: 2,
    legendGap: 36,
    row: 30,
    swatch: 12,
    swatchRadius: 3,
    swatchGap: 8,
    shareGap: 18,
    below: 28,
    titleDrop: 0.35,
  },
  bar: {
    h: 22,
    gap: 14,
    radius: 3,
    nameGap: 12,
    track: 240,
    trackMin: 120,
    valueGap: 6,
    titleGap: 10,
    top: 18,
    textDrop: 0.35,
  },
  funnel: {
    h: 34,
    gap: 30,
    radius: 5,
    badgeGap: 10,
    nameAt: -5,
    countAt: 14,
    rateGap: 12,
    barGap: 16,
    track: 420,
    trackMin: 140,
    labelPad: 12,
    gapFill: 0.16,
    gapEdge: 0.7,
    edge: 1.4,
    dash: 5,
    linkDash: 4,
    linkInset: 2,
    totalGap: 14,
    tick: 1.2,
    tickOpacity: 0.5,
    tickInset: 4,
    textDrop: 0.35,
  },
  stream: {
    span: 690,
    pitch: 230,
    pitchMin: 90,
    col: 32,
    radius: 3,
    height: 210,
    bend: 12,
    room: 10,
    textGap: 14,
    line: 1.32,
    countGap: 7,
    rateGap: 5,
    badgeGap: 9,
    columnGap: 12,
    fall: 64,
    leftGap: 8,
    totalGap: 20,
    hot: 0.42,
    lit: 0.28,
    chip: { h: 22, pad: 10, room: 12, edge: 1.4 },
    total: { h: 32, pad: 14, gap: 8, badgeGap: 8 },
    drop: {
      fit: 0.8,
      cluster: 10,
      size: 22,
      dots: [
        { x: 5, y: 2, r: 6, o: 1 },
        { x: -6, y: 6, r: 5, o: 0.7 },
        { x: 0, y: -7, r: 4, o: 0.5 },
      ],
      fall: 1.1,
      end: 10,
      arc: 6,
    },
  },
} as const;
