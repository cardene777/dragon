/**
 * 図の見た目の値の表。色、字の大きさ、余白、動きの長さをここに 1 つにまとめる。
 *
 * 描く file (`layout/`、`render/`、`timeline.ts`、`view.ts`、`player.ts`) は色の値と字の大きさを
 * 直接書かず、この表から読む。値は見本帳 (`docs/design/base/`) の部品と同じにしてある。
 * 色味の値は見本帳の `palettes.json` の写しで、色味ごとに明るい背景と暗い背景で別の値を持つ。
 */
import palettes from "./palettes.json";
import { HAND_DARK } from "./hand-dark";
import { sceneSize } from "./typography";
import { FONTS, HANDWRITTEN_FONT, type Family } from "./fonts";

export type Theme = "light" | "dark";

/**
 * 図の箱の角の形 (#3344)。`round` は今どおり丸め、`cut` は図の箱と囲みと図の枠の右上と左下を落として小さな部品の角を丸めない。
 * bitsumi の頁と同じ色の色味 (`arcade`) だけが `cut` を持つ
 */
export type Corner = "round" | "cut";

export interface Palette {
  id: string;
  name: string;
  note: string;
  corner: Corner;
  light: Record<string, string>;
  dark: Record<string, string>;
}

/** 色味を指定しない時と、知らない名前を渡した時に使う色味。 */
export const DEFAULT_PALETTE = "paper";

/** 判定の札の地に重ねる字。明るい澄んだ色は本文用の色より濃くして読む。 */
const VERDICT_INK: Record<string, Partial<Record<Theme, { pass?: string; block?: string }>>> = {
  clear: { light: { pass: "#2758be", block: "#a52e32" } },
  sea: { light: { block: "#ab2023" }, dark: { block: "#ffac9e" } },
};

export const verdictInk = (palette: Palette, theme: Theme) => VERDICT_INK[palette.id]?.[theme];

/**
 * 色味を指定しない時に図の種類ごとに使う色味 (#3398)。書かない種類は `DEFAULT_PALETTE`。
 * 配管の図は試作の配色を元にした紺と生成りで描く。紙と墨では暗い表示が黒地に茶色の液になり、トークンの液の色の差も小さい
 */
export const KIND_PALETTE: Readonly<Record<string, string>> = { pipe: "sea" };

export const PALETTES: Readonly<Record<string, Palette>> = Object.fromEntries(
  Object.entries(palettes as Record<string, Omit<Palette, "id">>).map(([id, p]) => [
    id,
    { id, ...p },
  ]),
);
const HAND_DARK_PALETTES = new Map<string, Palette>(
  HAND_DARK.map(({ id, name, colors }) => {
    const paper = PALETTES.handwritten!;
    return [id, { ...paper, id, name, dark: { ...paper.dark, ...colors } }];
  }),
);

/** 名前から色味を引く。指定が無いか、知らない名前 (外した墨と朱の `ink` を含む) なら紙と墨。 */
export function resolvePalette(id?: string): Palette {
  const found = id !== undefined && Object.hasOwn(PALETTES, id) ? PALETTES[id] : undefined;
  return (
    found ??
    (id === undefined ? undefined : HAND_DARK_PALETTES.get(id)) ??
    (PALETTES[DEFAULT_PALETTE] as Palette)
  );
}

/**
 * 色味が持つ色の変数の名前 (#3198)。呼ぶ側が `colors` で値を渡せる鍵。
 * 外へ出す型を `palettes.json` から作ると、束ねた型の file に JSON の中身が初期値付きで写り、型の検査を通らなくなるため、名前を並べて作る。
 * 並びが `palettes.json` の明るい背景の名前と食い違うと、下の 2 つの `_` で始まる型が、余る名前か足りない名前を挙げて型の検査で落ちる
 */
const COLOR_NAMES = [
  "page",
  "bg",
  "surf",
  "sunk",
  "ink",
  "ink2",
  "mute",
  "hair",
  "line",
  "sh",
  "on-c",
  "c-blue",
  "t-blue",
  "c-amber",
  "t-amber",
  "c-green",
  "t-green",
  "c-violet",
  "t-violet",
  "c-rose",
  "t-rose",
  "c-slate",
  "t-slate",
  "coin",
  "coint",
  "coinin",
  "tint",
  "edge",
  "shA",
  "shB",
  "carry",
] as const;
export type ColorName = (typeof COLOR_NAMES)[number];
type Never<T extends never> = T;
type PaletteColor = keyof (typeof palettes)[typeof DEFAULT_PALETTE]["light"];
type _NotInPalette = Never<Exclude<ColorName, PaletteColor>>;
type _NotListed = Never<Exclude<PaletteColor, ColorName>>;

/** 名前で選んだ色味に重ねる色の値。渡さない色は色味の値のまま残る (#3198) */
export type Colors = Partial<Record<ColorName, string>>;

const COLOR_NAME_SET: ReadonlySet<string> = new Set(COLOR_NAMES);

/** 色味が持つ色の変数の名前か。 */
export const isColorName = (name: string): name is ColorName => COLOR_NAME_SET.has(name);

/**
 * 色の値として読めるか。値は CSS の変数として SVG の style と頁の要素の style にそのまま入るので、
 * 宣言と要素から抜け出す字 (`;`、`{`、`}`、`"`、`'`、`<`、`>`、`&`、`\`、`:` など) を持たない字の並びで、
 * 括弧が閉じていて (閉じない括弧は後ろの宣言を呑む)、外の file を読む `url(` を持たない値だけを通す
 */
export function isColorValue(value: unknown): value is string {
  if (typeof value !== "string" || !/^[\w\s#%.,()/+-]+$/u.test(value) || /url\(/iu.test(value))
    return false;
  let depth = 0;
  for (const char of value) {
    depth += char === "(" ? 1 : char === ")" ? -1 : 0;
    if (depth < 0) return false;
  }
  return depth === 0;
}

/** 色味の値を CSS の変数として並べる。 */
export function paletteVars(palette: Palette, theme: Theme): string {
  // 今のステップの帯の地 (`--wash`) は、読む時系列図の見た目 (`render/sequence.ts`) が自分の要素に置く (#3761)
  return Object.entries(palette[theme])
    .map(([key, value]) => `--${key}:${value}`)
    .join(";");
}

/** 頁に止めて置く図の明暗の規則。頁が明暗を名指す時はその値を使い、名指さない頁では端末の暗い表示に従う */
export function stillThemeCss(selector: string, lightBg: string, darkPalette: Palette, light = "", darkLook = ""): string {
  const pageBg = (bg: string): string => `--bg:var(--dragon-figure-background,${bg})`;
  const dark = `${paletteVars(darkPalette, "dark")}${darkLook ? `;${darkLook}` : ""};${pageBg(darkPalette.dark.bg ?? "")}`;
  return `${selector}{${light}${pageBg(lightBg)}}:root[data-theme="dark"] ${selector}{${dark}}@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) ${selector}{${dark}}}`;
}

/**
 * 字の並び (#3847)。同梱した 2 つの字を先に名指し、その後に代わりの字を並べて総称の字で終える。
 * 同梱した字を読まない頁でも、図の字と帯の字がブラウザの既定の字 (日本語では明朝) に落ちない。
 * 欧文の字 (`Arial`) を日本語のゴシックより先に置く。字の幅の見積もりは同梱した字の幅の表のままなので、
 * 欧文の幅が同梱した字に近い字を先に選ばせる
 */
export const FONT_STACKS = {
  sans: `"${FONTS.sans}","Noto Sans JP","Noto Sans CJK JP",Arial,"Hiragino Kaku Gothic ProN","Hiragino Sans","Yu Gothic",Meiryo,sans-serif`,
  mono: `"${FONTS.mono}","JetBrains Mono",Menlo,Consolas,"Liberation Mono","Courier New",monospace`,
} as const;

/** 字の変数。字を使う所はどれもこの変数を読む (#3847) */
const fontVars = (sans: string) => `--sans:${sans};--mono:${FONT_STACKS.mono}`;
export const FONT_VARS = fontVars(FONT_STACKS.sans);
const HANDWRITTEN_STACK = `"${HANDWRITTEN_FONT}",${FONT_STACKS.sans}`;
// Yusei Magic の字詰めは `2.4` の点や `ot` を次の字へ重ねる。`font` のまとめ書きが `font-kerning` を戻すので、変数で渡して各 CSS が最後に当てる
export const HANDWRITTEN_FONT_VARS = `--sans:${HANDWRITTEN_STACK};--mono:${HANDWRITTEN_STACK};--kerning:none`;

/**
 * 置いた頁の字の間と大文字の指定を戻す性質 (#3787)。定義は`plain-text.ts`に置き、描く本体と再生の部品と帯の枠はここから読む。
 * 1行の入口のbuildで、値だけの小さな塊に分かれて最初に読むfileが1つ増えないよう、この表と同じ塊に入れる
 */
export { PLAIN_TEXT } from "./plain-text";

/** 区画や箱を分ける色の役。灰 (slate) と硬貨 (coin) は分類の色として順に配らない。 */
export const COLOR_ORDER = ["blue", "amber", "green", "violet", "rose"] as const;
export type ColorKey = (typeof COLOR_ORDER)[number] | "slate" | "coin";

export interface TextStyle {
  size: number;
  weight: number;
  family: Family;
}

const sizes = new WeakMap<TextStyle, number>();
export const normalSize = (style: TextStyle): number => sizes.get(style) ?? style.size;
export const text = (
  size: number,
  weight: number,
  family: Family = "sans",
  role?: Parameters<typeof sceneSize>[1],
): TextStyle => {
  const style = {
    get size() {
      return sceneSize(size, role);
    },
    weight,
    family,
  };
  sizes.set(style, size);
  return style;
};

/** 字の大きさと太さ。どれも 10.5 以上にする。 */
export const TYPE = {
  boxName: text(13, 650),
  boxSub: text(11, 500),
  boxSubStrong: text(11, 700),
  regionName: text(12.5, 700),
  regionNote: text(11, 500),
  label: text(11, 600, "mono", "edge"),
  labelJa: text(11, 650, "sans", "edge"),
  action: text(11, 650),
  badge: text(10.5, 700, "mono"),
  carrier: text(10.5, 700, "mono"),
  carrierJa: text(10.5, 700),
  stripTitle: text(12.5, 700),
  fieldName: text(10.5, 600),
  fieldValue: text(12, 600, "mono"),
  fieldValueJa: text(12, 600),
  tag: text(10.5, 700),
  miniTitle: text(10.5, 700),
  /** 再生の操作の段の題と説明文 (#3398)。題は図の上の見出しとして大きく、説明文は題の下に小さく置く */
  stepTitle: text(22, 700),
  /** 積む帯 (中身の幅が `player.wide` より狭い帯) の段の題。大きいままだと帯が高くなり、図の枠が低くなる (#3398) */
  stepTitleStacked: text(18, 700),
  /** 狭い帯 (携帯の幅) の段の題と説明文。帯が高いと編集画面の記法の欄と段を送る釦が最初の画面から押し出される (#3061) */
  stepTitleNarrow: text(15, 700),
  stepBodyNarrow: text(13, 500),
  stepBody: text(14, 500),
  stepNo: text(13, 700, "mono"),
  button: text(14, 700),
  /** 枝分かれの図 (#3164) の、丸の中の commit の名札と、丸の外に添える hash と一言 */
  gitId: text(11, 700),
  gitHash: text(10.5, 600, "mono"),
  gitNote: text(10.5, 650),
  /**
   * 木の図 (#3233) の、箱の中の値 (hash) と名札、根の箱の値と名札、葉の下の札の字。
   * 値を持たない箱の名札は箱の名前 (`boxName`) の字で描く
   */
  treeHash: text(13.5, 700, "mono"),
  treeName: text(10.5, 600),
  rootHash: text(15, 700, "mono"),
  rootName: text(11, 700),
  treeCard: text(11.5, 650),
  /** 列の図 (#3239) の、チップの字と札の字 */
  chip: text(10.5, 700, "mono"),
  stamp: text(11, 700),
  /**
   * 列の図の卓の形 (#3351)。見本は `docs/design/lineup/auction.pen`。
   * 図の題、段の題と文、役の札の名前と一言、箱の名前の下の字、札の下の端の数と単位、選んだ札の印、封の字、
   * 札の下の一言、「この先」の字と札の番号と題、凡例の説明、空の置き場の字
   */
  lineupTitle: text(11, 600),
  lineupHead: text(20, 700),
  lineupSay: text(12.5, 500),
  roleName: text(13, 700),
  roleNote: text(11, 500),
  laneHint: text(10.5, 500),
  laneNote: text(20, 700, "mono"),
  laneUnit: text(11, 600, "mono"),
  laneMark: text(10.5, 700),
  sealWord: text(11, 700),
  remark: text(11, 600),
  aheadLabel: text(11, 600),
  aheadNo: text(10.5, 700, "mono"),
  aheadText: text(11.5, 600),
  legend: text(11, 500),
  laneEmpty: text(11, 500),
  /**
   * 試す図 (#3337)。部品の題、網の節の名札、チップの名前と値、ブロックの番号、prev と hash の札と値、SHA-256 の字、
   * つながりの印 (= と ≠)、待ち行列の取り出し方と畳んだブロックの字。和文を含む字は同じ大きさと太さの和文の字で描く
   */
  tryTitle: text(11.5, 700, "mono"),
  tryNode: text(10.5, 600, "mono"),
  tryChip: text(11.5, 650, "mono"),
  tryChipValue: text(11.5, 700, "mono"),
  tryBlockNo: text(11, 700, "mono"),
  tryRowKey: text(10.5, 600, "mono"),
  tryRowValue: text(13, 700, "mono"),
  tryCaption: text(10.5, 600, "mono"),
  tryLink: text(13, 700, "mono"),
  tryHint: text(11, 600),
  /** 試す図の再生の部品 (#3337) の、入力の帯の欄の名前と入力の字、押せない訳の字 */
  askLabel: text(12, 600),
  askInput: text(14, 600),
  askReason: text(12.5, 600),
  /**
   * 時間軸の図 (#3165)。拡大の帯の列の上の字、印の列の名前、時刻の字、区切りの名前と目盛りの番号の範囲、
   * 節目の名札と状態、範囲の括弧の字、空きの枠の字、物差しの線の字。和文を含む字は同じ大きさと太さの和文の字で描く
   */
  timeHead: text(11, 650, "mono"),
  timeRow: text(11, 600),
  timeTick: text(10.5, 600, "mono"),
  timePeriod: text(11.5, 650),
  timeRange: text(10.5, 500, "mono"),
  pointName: text(11, 700, "mono"),
  pointState: text(11.5, 700),
  spanText: text(11, 650),
  /** 作業の棒の中か外の期間の字 (#3562) */
  timeTask: text(10.5, 650),
  emptyText: text(11, 700),
  meterLine: text(10.5, 700, "mono"),
  /**
   * 押すと出る札 (#3877)。札の上の箱の名前、札の本文、札の下の例の帯の字。印の i は字でなく線で描く (`noteGlyph`、#3890)。
   * 本文は段の説明文と同じ大きさにし、箱の名前は箱の名前の下の字と同じ大きさで札の頭に小さく置く
   */
  noteName: text(11, 650),
  noteBody: text(14, 500),
  noteExample: text(12.5, 500),
  /**
   * 量の目盛り (#3880)。目盛りの名前、「値 / 上限 単位」の字、増えた量の札の字、上限を超えた札の字。
   * 列の図は一番小さい字が読める幅で横に並べるので、目盛りの字もその幅の縮みで 10.5 を下回らない大きさにする
   */
  gaugeName: text(11.5, 600),
  gaugeValue: text(12, 700, "mono"),
  gaugeTag: text(11.5, 700, "mono"),
  gaugeOver: text(11.5, 700),
  gaugeSplit: text(11.5, 700, "mono"),
  /** 並べる見せ方の場面の図で、場面が分かれる箱か帯の上の縁に掛ける札の字 (#4019) */
  sceneFork: text(12, 700),
} as const;

/** 図の中に描く字のうち一番小さい元の大きさ。見せ方と狭い幅の並べ方は、箱の名前でなくこの値を使う。 */
export const SMALLEST_TEXT_SIZE = Math.min(...Object.values(TYPE).map((style) => style.size));

/** 置き場所と部品の大きさ。単位は図の座標 (字が原寸の時の px)。 */
export const LOOK = {
  /** 部品どうしの最小の隙間 */
  gap: 10,
  /** 図の外周の余白 */
  margin: 14,
  /**
   * 箱。`iconY` と `nameY` と `subY` は箱の真ん中から絵柄の真ん中と名前と下の字の基準線まで。
   * `nameMid` と `subMid` はアイコンも置き場の枠も持つ箱が無い図の名前と下の字の基準線で、名前を箱の真ん中に置き、下の字を名前から `subY - nameY` と同じ間で置く (#3307、#3309)
   */
  box: {
    h: 72,
    minW: 92,
    padX: 12,
    radius: 12,
    borderDash: 7,
    borderGap: 5,
    icon: 24,
    iconRadius: 7,
    iconY: -16,
    iconScale: 0.74,
    nameY: 12,
    nameMid: 5,
    subY: 27,
    subMid: 20,
  },
  /**
   * 押すと出る札 (#3877)。`badge` は箱の右上の印の丸の半径、`inset` は箱の右上の角から丸の真ん中までの縦横の間。
   * 札は幅 `card` で、箱の下端から `gap` だけ下に置く。`padX` と `padY` は札の内側の余白、`close` は右上の閉じるのアイコンの釦の大きさ、
   * `icon` はその絵柄の大きさ。`nameGap` は名前と本文の間、`exampleGap` は本文と例の帯の間、`bodyLine` は本文の行の高さ。
   * 影は `shadowY` だけ下へずらし `shadow` だけぼかした、影の色を `shadowMix` % にした色
   */
  note: {
    badge: 7.5,
    /** 判定の表 (#3890) の、名前と名前のすぐ右の i の丸の間 */
    markGap: 5,
    inset: 13,
    card: 300,
    gap: 8,
    padX: 16,
    padY: 14,
    radius: 12,
    close: 24,
    icon: 14,
    nameGap: 4,
    exampleGap: 12,
    bodyLine: 1.6,
    shadowY: 8,
    shadow: 24,
    shadowMix: 22,
  },
  /**
   * 1 つの図の場面 (#3878)。`colors` は場面を書いた順の場面の色、`common` は並べる見せ方の共通の段の線の灰。
   * 分かれる所の札 (`fork`、#4019) は、分かれる箱か帯の上の縁に高さ `h` で掛け、字の左右に `padX` の余白を取り、箱の左の端から `inset` だけ右に置く。
   * 箱へ上から入る線の矢じりに掛かる時は、矢じりから `arrow` だけ離して矢じりの左へ、左に入らない時は右へずらす。縁の太さは `line`。
   * 縦に並べた図は、場面の名前の行の高さ `head`、止まる理由の行の高さ `reason`、場面の間 `gap` で場面を上から積む。
   * 再生の部品は場面の枠を `panelGap` だけ離して積み、名前と段の題の間を `captionGap`、図と止まる理由の間を `stopGap` にする
   */
  scene: {
    colors: ["blue", "rose", "violet"],
    common: "slate",
    fork: { h: 22, padX: 10, inset: 10, arrow: 12, line: 1.5 },
    /** 判定の表の例の行から追う場面のほかの場面の濃さ (#3892) */
    dim: 0.35,
    head: 28,
    reason: 30,
    gap: 16,
    panelGap: 16,
    captionGap: 8,
    stopGap: 6,
  },
  /**
   * 判定の表 (#3879) の HTML の表の寸法 (px)。字は縮めずにこの大きさで描くので、どの字も読める大きさ (`READABLE_PX`) を下回らない。
   * `text` は表の字、`caseName` は例の名前の字、`small` は規則の値と説明と添え書きと外れた値の字、`verdict` は判定の語の字、
   * `no` は規則の番号の字、`dash` は照らせない「—」の字。判定の札は語だけを持つ (#3890)。
   * `padY` と `padX` はセルの内側の余白、`radius` は表の枠の角の丸み、`line` は枠と区切りの線の太さ、`icon` は✓と✕の升の縦横、`mark` は印のセルの幅の下限。
   * `badge` と `badgeX` と `badgeGap` は規則の番号の丸の高さと左右の余白と名前との間。
   * `pillY` と `pillX` は判定の札の内側の余白、`pill` は札の両端を丸める角の丸み、`stroke` は✓と✕の線の太さ。
   * `picture` は書き出す絵の形 (#3891) の寸法。`width` は絵の幅 (記事の本文ほどの枠) で、収まらない表は規則の列を分けて `blockGap` の間を空けて縦に積む。
   * `noteGap` は帯の例の名前と添え書きの間、`markTop` は帯の下の印の行の上の余白、`lead` は字の大きさに掛けて行の高さにする割合、
   * `mid` は行の真ん中から字の基準線までの字の大きさに対する割合。
   * `notes` は札で見せない表の規則の `note` を表の下に並べる形 (#4008) の寸法。`top` は表と並びの間、`gap` は項の間、`nameGap` は規則の名前と `note` の間
   */
  judge: {
    text: 14,
    caseName: 13.5,
    small: 12,
    no: 12,
    verdict: 13,
    dash: 16,
    padY: 8,
    padX: 10,
    radius: 10,
    icon: 20,
    badge: 20,
    badgeX: 5,
    badgeGap: 5,
    pillY: 3,
    pillX: 12,
    pill: 999,
    mark: 28,
    line: 1,
    stroke: 2.6,
    picture: { width: 728, blockGap: 12, noteGap: 8, markTop: 4, lead: 1.5, mid: 0.35 },
    notes: { top: 12, gap: 4, nameGap: 8 },
    /** 場面を追う例の行 (#3892) を押した時に、例のセルの左の縁に引く印の太さ */
    current: 3,
  },
  region: {
    pad: 18,
    gap: 10,
    radius: 14,
    inset: 14,
    icon: 24,
    iconRadius: 7,
    iconScale: 0.68,
    nameY: 58,
    line: 16,
    minH: 108,
  },
  /**
   * 角を落とす色味 (`Corner` の `cut`) で、図の箱と囲みと図の枠の右上と左下を落とす幅 (#3344)。bitsumi の記事の図の箱と囲みと同じ幅で、
   * 形の幅か高さの 4 分の 1 を超える時はそこまで縮める
   */
  corner: { cut: 8 },
  architecture: { columns: 4, columnGap: 56, rowGap: 44, labelRoom: 16 },
  /**
   * 時系列図。線の名前の札は、構成図と状態遷移図より線に寄せる (`labelOffset` は線から札の真ん中まで)。
   * 札と線の離れが図の他の空きと同じ 6 になり、行を詰めても札がどの線の名前かが分かる (#3177)。
   */
  sequence: {
    columnGap: 40,
    labelRoom: 16,
    labelOffset: 16,
    firstRow: 10,
    rowGap: 6,
    stepGap: 6,
    minPitch: 32,
    tail: 10,
    selfW: 34,
    selfH: 18,
    // 呼ばれた側の生存線に立てる帯の幅と、お金の矢印 (硬貨で運ぶ線) の太さ (Tracelyth #86)
    bar: 10,
    money: 5,
  },
  /**
   * 状態遷移図 (#3163)。状態は `columns` つずつ並べて次の段へ折り返し、段の間 (`rowGap`) の真ん中を、段をまたぐ線が通る。
   * `start` と `end` は始まりと終わりの印の半径と、印の中の丸の半径。`drop` は最初の状態の上端から始まりの印の中心まで、
   * `below` は状態の下端から終わりの印の中心まで、`beside` は状態の右端から右に置く終わりの印の中心まで、`text` は印の中心から字の左端まで。
   * `loop` は同じ状態へ戻る輪の幅と深さ。`side` は脇道の囲みの内側の余白、1 段目の上端との間、脇道へ入る線が横に通る所の囲みの下端からの離れ、
   * 点線の線が箱へ入る所を箱の端から離す幅。
   * `ghost` は脇道の点線の札で、絵柄を左に、名前と下の字を右に並べる (#3171)。`h` は札の高さ、`pad` は左右の余白、`gap` は絵柄と字の間、
   * `nameY` と `subY` は札の真ん中から名前と下の字の基準線まで。
   * `done` は出た状態の右上の済んだ印の半径と、箱の右上の角からの離れ。
   * `loop` の `samples` は同じ状態へ戻る弧を区切る点の数、`badgeAt` は弧の段の番号を弧の上端から深さのどこに置くかの割合。
   * `pastLabel` は段が終わった後に薄く残す線の名前の濃さ (#3171)
   */
  state: {
    columns: 4,
    columnGap: 64,
    rowGap: 108,
    labelRoom: 16,
    start: 7,
    end: { r: 9, inner: 5 },
    drop: 56,
    below: 64,
    beside: 38,
    text: 16,
    loop: { w: 24, h: 34, samples: 12, badgeAt: 0.6 },
    side: { pad: 16, gap: 76, lane: 30, entry: 28 },
    ghost: { h: 52, pad: 12, gap: 10, nameY: -2, subY: 14 },
    done: { r: 6.5, inset: 13 },
    pastLabel: 0.85,
  },
  /**
   * 手順の図 (#3561)。本筋の箱と判断を上から下へ 1 列に並べ、`gap` は上下の箱の間。本筋に無い箱は本筋の右に `side` 空けて置き、
   * 縦に並ぶ本筋に無い箱の間は `stack` 空ける。`skip` は本筋で間の箱を飛ばす線が本筋の左を通る所の、本筋の左端からの離れで、
   * 2 本目からは `lane` ずつ外へ離す。`drop` は最初の箱の上端から始まりの印の中心まで、`beside` は箱の右端から右に置く終わりの印の中心まで。
   * `choice` は判断のひし形で、`h` は高さ、`pad` は問いの字とひし形の縁の間に空ける最小の間、`minW` は幅の下限、
   * `lead` は問いを 2 行に折った時の行の基準線の間、`color` は判断の色の役。
   * `entry` は 1 つの箱へ同じ側から 2 本以上の線が入る時に、入る所を箱の端から離す幅。`dash` は本筋に無い箱の縁の点線の模様。
   * `on` は段で動く線の色の役。`mark` は段で動く線の上を走る段の印の点で、`r` は半径、`ring` は縁の太さ
   */
  flow: {
    gap: 64,
    side: 72,
    stack: 40,
    skip: 36,
    lane: 18,
    drop: 56,
    beside: 38,
    choice: { h: 66, pad: 2, minW: 120, lead: 16, color: "amber" },
    entry: 24,
    dash: "4 3",
    on: "blue",
    mark: { r: 5.5, ring: 2 },
  },
  /**
   * 枝分かれの図 (#3164)。見本帳の試作 (`scenes/git.js`) の寸法を写す。
   * commit は列ごとに `pitch` ずつ右へ並べ、一番上でない帯の commit は列の半分だけ右へずらす。`x0` は最初の列の真ん中の x の下限、
   * `textGap` は隣の列の hash と一言の間に空ける最小の隙間。`r` は丸の半径、`orphan` はどの札からも辿れなくなった commit の点線の丸の半径。
   * `topLine` と `line` は帯の上端から丸を並べる線まで (一番上の帯と、それより下の帯)、`topBelow` と `below` は線から帯の下端まで。
   * `bare` は線の名前を下に置かない帯の、線から帯の下端まで。
   * hash と一言は一番上の帯では丸の上に、ほかの帯では丸の下に置き、`above` と `under` は丸の真ん中から丸に近い行の基準線まで、`lineStep` は行の間。
   * 札は丸の上に段を重ねて置き、`tagTop` と `tag` は丸の真ん中から 1 段目の札の真ん中まで (一番上の帯と、ほかの帯)、`row` は札の段の間。
   * 札の段が 2 段より多い commit がある帯は、多い段の分だけ線を下げる。
   * `turn` は枝へ分かれる線と枝から入る線が曲がり終えて横へ進むまでの長さ、`samples` は曲がりを区切る点の数、`boxGap` は commit の並びと箱の間。
   * `labelUnder` はほかの帯で、丸の真ん中から線の名前の札の上端まで。`colors` は帯の色を上から配る順
   */
  git: {
    x0: 120,
    pitch: 90,
    textGap: 12,
    r: 12,
    orphan: 13.5,
    topLine: 120,
    line: 90,
    topBelow: 30,
    below: 82,
    bare: 62,
    above: 18,
    under: 27,
    lineStep: 13,
    tagTop: 58,
    tag: 30,
    row: 22,
    turn: 60,
    samples: 12,
    boxGap: 24,
    labelUnder: 50,
    colors: ["blue", "violet", "green", "amber", "rose"],
  },
  /**
   * 木の図 (#3233)。step 2 で本人が選んだ「根を上」の試作 (`.context/propose/merkle-look/`) の寸法を写す。
   * 木の箱は幅の下限 `w`、高さ `h`、字の左右の余白 `padX`、角の丸み `radius`。根の箱は `root` の幅の下限と高さと角の丸みを持ち、
   * 左に絵柄を置いて (`iconX` は箱の左端から絵柄の左端まで)、`textX` から字を左に揃えて並べ、右に `padR` を空ける。
   * `nameY` と `hashY` は根の箱の真ん中から名札と値の基準線まで。ほかの箱の値と名札は `hashY` と `nameY`、1 行の字は `oneY` に置く。
   * 葉は書いた順に横に並べ、隣の葉の箱の間を `slotGap` 空ける。根の上端は図の上の余白から `top` 下げ、深さの段の真ん中どうしは `row` 離す。
   * `card` は値を持つ葉の下の名札の札で、葉の真ん中から札の真ん中まで `drop`、高さ `h`、幅の下限 `minW`、
   * 字の左右の余白 `padX`、絵柄の幅 `icon` と絵柄と字の間 `gap`、絵柄の縮み `glyph`、角の丸み `radius`。
   * `boxGap` は木と木でない箱の列の間、`badgeAlong` は木の線を走る段の番号を、曲がり角から横の線に沿って進める長さ。
   * `faint` は木の線を運ぶ物が通った段から後に、運ぶ物を送りも受けもしていない木の箱を薄く出す濃さ。`color` と `rootColor` は木の箱と根の箱の色
   */
  tree: {
    w: 74,
    h: 44,
    padX: 10,
    radius: 10,
    root: { w: 112, h: 54, radius: 13, iconX: 10, textX: 46, padR: 14, nameY: -4, hashY: 14 },
    hashY: -1,
    nameY: 14,
    oneY: 4.5,
    slotGap: 12,
    top: 16,
    row: 102,
    card: { drop: 78, h: 30, minW: 70, padX: 10, icon: 12, gap: 6, glyph: 0.62, radius: 9 },
    boxGap: 24,
    badgeAlong: 22,
    faint: 0.42,
    color: "violet",
    rootColor: "green",
  },
  // 列の図 (#3239) の値は `look/lineup.ts` の `LINEUP_LOOK` が持つ。列の図を描く部品だけが読むので、頁が最初に読む script に入れない (#3351)
  // 試す図 (#3337) の値も同じ理由で `look/try.ts` の `TRY_LOOK` が持つ
  /**
   * 時間軸の図 (#3165)。見本帳の試作 (`scenes/finality.js`) の寸法を写す。
   * 図の幅は `width` で、時間軸は左の `axisX` から、時間軸の囲みの枠の内側の余白 (`region.inset`) の手前まで。印の列の名前が長い時は、名前の右に `gutterGap` を空けて軸を右へ寄せる。
   * `axisX` は試作の 118 から 12 左へ寄せ、軸の長さを試作と同じ 594 に保ったまま右端に余白を空ける (#3527)。
   * 拡大の帯は列ごとに、上端から `head` に列の上の字の基準線を、`boxTop` に最初の箱の上端を置き、箱を `boxGap` ずつ空けて縦に並べ、
   * 最後の箱の下に `zoomBottom` を空ける。`sep` は列の区切りの点線を帯の上下から縮める長さ、`zoomGap` は拡大の帯と時間軸の帯の間。
   * 時間軸の帯は、上端から `rowsTop` に最初の印の列を置き、列の高さ `row` と間 `rowGap` で並べる。
   * 印の幅は目盛りの幅の `markRatio` で、`markMin` と `markMax` の間に収める。`shade` は区切りの地を印の列の上下へ広げる長さ、
   * `frame` は拡大した目盛りを囲む枠を印の外へ広げる長さ、`emptyR` は空きの印の点の半径。
   * `point` は節目で、印の下端から丸の真ん中まで `drop`、丸の半径 `r`、丸の真ん中から字の左端まで `text`、名札と状態の基準線の高さ `nameY` と `stateY`。
   * 節目どうしの線は名札の右から `link` 空けて引き始め、次の丸の手前 `end` で止める。`room` は線の名前を下に置く時に丸の下に空ける高さ、`plain` は置かない時。
   * `bracket` は範囲の括弧で、上の物から `gap` 空けて置き、`tick` は括弧の足の長さ、`text` は足の先から字の基準線まで、`lane` は括弧を重ねる時の間。
   * `box` は範囲の囲みで、`pad` は印の列の左右と下へ広げる長さ、`tagX` は左端から縁の札まで、`tagH` と `tagPadX` は札の高さと字の左右の余白。
   * 囲みの上の枠は札を乗せるので、札の高さの半分だけ上に引き、札の下の端を `pad` だけ印から離す。囲みを持つ図は、帯の上端から印の列までを同じだけ広げる (#3526)。
   * `axisGap` は上の物から時刻の目盛りの線まで、`major` と `minor` は目盛りの線の長さ、`minorPx` は細かい目盛りの間の下限、
   * `tickY` は目盛りの線から時刻の字の基準線まで、`rangeY` は区切りの名前の基準線から目盛りの番号の範囲の基準線まで、`nameGap` は時刻の字と区切りの名前の間の下限、
   * `ticks` は区切りの無い図の時刻の字の数の上限、`bottom` は時刻の字の下の余白。
   * `needle` は針で、印の列の上下へ `over` だけ伸ばし、`head` は上の三角の高さ、`dot` は目盛りの線の上の点の半径。
   * `meter` は中身の帯の物差しで、幅 `w`、高さ `h`、欄の上端から棒の上端まで `y`、線の印を棒の上下へ伸ばす長さ `mark`、欄の上端から線の字の基準線まで `textY`。色は `color`
   */
  time: {
    width: 728,
    axisX: 106,
    gutterGap: 12,
    head: 22,
    boxTop: 34,
    boxGap: 36,
    zoomBottom: 14,
    zoomNoteExtra: 12,
    zoomHeadLine: 14,
    zoomTagGap: 5,
    sep: 12,
    zoomGap: 12,
    rowsTop: 24,
    row: 20,
    rowGap: 6,
    markRatio: 0.5,
    markMin: 1.5,
    markMax: 18,
    markRadius: 1.5,
    shade: 8,
    frame: 2.5,
    emptyR: 1.7,
    point: {
      drop: 40,
      r: 9,
      text: 15,
      nameY: -2,
      stateY: 12,
      link: 10,
      end: 6,
      room: 30,
      plain: 12,
      glyph: 0.62,
    },
    bracket: { gap: 12, tick: 6, text: 16, lane: 34 },
    box: { pad: 6, tagX: 12, tagH: 16, tagPadX: 7 },
    axisGap: 18,
    major: 12,
    minor: 6,
    minorPx: 40,
    tickY: 18,
    rangeY: 14,
    nameGap: 8,
    ticks: 6,
    bottom: 12,
    needle: { over: 8, head: 6, dot: 3.5 },
    meter: { w: 150, h: 6, y: 36, mark: 5, textY: 59, color: "amber" },
    /**
     * 作業の棒 (#3562)。`h` は行と棒の高さ、`gap` は作業の行と接する行の間、`inset` は棒の両端を目盛りの境から内へ寄せる長さ、
     * `radius` は棒の角の丸み、`padX` は棒の中の期間の字の左右の余白、`out` は棒に収まらない期間の字を棒の右か左に離す長さ
     */
    task: { h: 20, gap: 10, inset: 1, radius: 5, padX: 6, out: 6 },
  },
  /**
   * `bend` は線の曲がりを丸める半径 (#3171)。`square` は角を落とす色味で丸めずに直角にする曲がりの角度の下限 (度、#3358)。
   * 見本の線の折れ目は 90 度曲がり、点で区切って描いた曲線の 1 つの曲がりは 28 度以下なので、間の 45 で分ける
   */
  edge: { inset: 3, arrow: 6, arrowHalf: 3.5, ghostDash: 5, flowDash: 9, bend: 12, square: 45 },
  /** `touch` は線の名前と、同じ時刻に見えている段の番号の丸の間に空ける最小の隙間 (#3175) */
  label: {
    h: 20,
    padX: 9,
    radius: 10,
    offset: 22,
    side: 14,
    search: 4,
    searchMax: 400,
    soft: 6,
    touch: 2,
  },
  action: { h: 22, padX: 10, radius: 11 },
  badge: { r: 9.5, ring: 9, inset: 4, along: 14, short: 44 },
  carrier: { envW: 24, envH: 17, coinR: 6.5, coinIn: 3.8, tagH: 18, tagPadX: 8, samples: 16 },
  /**
   * 運ぶ物の置き場 (#3176)。運ぶ物を出し入れする箱は、絵柄の右に点線の枠を持ち、運ぶ物は着いた後と走り出す前にそこで待つ。
   * `gap` は絵柄と枠の間、`pad` は枠と運ぶ物の間、`spread` は枠の中に横に並べた運ぶ物の間、`h` と `radius` は枠の高さと角の丸み。
   * `clear` は状態遷移図の右上の済んだ印と枠の間に空ける最小の隙間。`lifeline` は時系列図で生存線と運ぶ物の間、
   * `mark` は状態遷移図の始まりの印と、その左で走り出しを待つ運ぶ物の間
   */
  slot: { gap: 6, pad: 3, spread: 4, h: 24, radius: 7, clear: 2, lifeline: 5, mark: 4 },
  /** 編集画面が重なる字を囲む点線の四角 (#3178)。`pad` は字の四角の外へ広げる幅、`dash` と `gap` は点線の線と隙間の長さ */
  mark: { pad: 3, radius: 5, dash: 4, gap: 3 },
  /**
   * `trail` は状態遷移図の帯の最後の、通った状態の点 (#3171)。`r` は点の半径、`step` は点の中心どうしの間、`now` は変わった値の欄の名前の横の点の半径と、名前からの離れ
   */
  strip: {
    h: 72,
    line: 44,
    titleRow: 40,
    pad: 12,
    icon: 24,
    titleX: 44,
    fieldGap: 22,
    sepInset: 14,
    tagGap: 6,
    tagH: 15,
    tagPadX: 7,
    nameY: 22,
    valueY: 43,
    trail: { r: 5.4, step: 16 },
    now: { r: 3, gap: 7 },
  },
  /**
   * 量の目盛り (#3880)。`below` は箱の下の端から 1 つ目の目盛りまで、`stack` は積んだ目盛りの間、`band` は図の上の帯の下の空き、
   * `clear` は手順の図で箱の真ん中から下りる線と目盛りの左の端の間 (線の上の段の番号の丸に掛けない)。
   * 1 行目は名前と「値 / 上限 単位」の字 (`textH`)、2 行目は棒 (`barH`) と増えた量の札 (`chipH`)、超える段が在る目盛りは 3 行目に上限を超えた札 (`overH`) を置く。
   * `minBar` は棒の最も短い長さ、`limitOver` は上限の点線が棒の上下にはみ出す長さ
   */
  gauge: {
    below: 8,
    stack: 8,
    band: 18,
    clear: 16,
    textH: 16,
    rowGap: 4,
    barH: 8,
    chipH: 18,
    chipPadX: 6,
    chipGap: 6,
    nameGap: 12,
    minBar: 96,
    overGap: 4,
    overH: 18,
    overPadX: 7,
    limitOver: 3,
    radius: 4,
    stroke: 1.2,
    // 予約した量の淡い塗りの、目盛りの色の割合と、棒の下の内訳の行 (#3895)。行は棒の行から `splitGap` 空け、色の四角 (`swatch`) と字を並べる
    heldMix: 30,
    splitGap: 4,
    splitH: 16,
    swatch: 10,
    swatchRadius: 2,
    swatchGap: 5,
    splitItemGap: 14,
  },
  /** `time` から始まる値は時間軸の図 (#3165) の、目盛りの印の枠、拡大の枠、時刻の線、範囲の括弧と囲み、節目へ下ろす点線、節目の丸、針、物差しの線の印 */
  stroke: {
    git: 2.25,
    gitOrphan: 1.5,
    mark: 1.6,
    slot: 1.2,
    hair: 1,
    edge: 1.7,
    edgeOn: 2.25,
    arrow: 1.5,
    flow: 1.3,
    halo: 7,
    on: 1.75,
    glyph: 2,
    lifeline: 1.2,
    envelope: 1.5,
    badgeRing: 1.5,
    path: 1.6,
    end: 1.6,
    done: 1.2,
    trail: 1.2,
    timeSlot: 0.6,
    timeFrame: 1.25,
    timeAxis: 1,
    timeSpan: 1.5,
    timeDrop: 1.4,
    timePoint: 1.75,
    timeFlag: 1.8,
    timeNeedle: 1.25,
    timeMeter: 1.25,
    timeTask: 1.2,
    tree: 1.5,
    treeTrail: 2.6,
    treeCon: 1.3,
    stamp: 2,
  },
  shadow: { near: 0.8, far: 4, nearY: 1, farY: 3 },
  /**
   * 手描きのペンの線 (#3643)。線に沿った 2 つの波 (`waves` は波の長さと重みの組) を足した量だけ、線の向きと直角にずらす。
   * 揺れの大きさは `amp` で、長さ `full` より短い線は長さに比べて小さくし、`short` の割合より小さくしない。`least` 以下の長さの線は揺らさない。
   * `step` ごとに点を置いて滑らかに繋ぐ。開いた線の端から `end`、折れ目と尖った角から `corner` の間で揺れを 0 まで細める。
   * 尖った角は、向きが `turn` (rad) を超えて変わる所
   */
  pen: { waves: [[150, 0.7], [60, 0.3]], amp: 1.7, full: 260, short: 0.3, least: 4, step: 10, end: 12, corner: 14, turn: 0.5 },
  /**
   * 寄って追う見せ方の全体図。`band` は区画と待ち行列の枠の地の角の丸み、`card` は箱と節とブロックの札の角の丸み。
   * `disc` と `discEdge` は集まりの円の地の塗りと縁の濃さで、重なった所は元の図と同じく色が混ざる。`area` は量の帯の塗りの濃さ、`line` は結びの線と折れ線の太さ (#3849)
   */
  mini: { w: 168, pad: 8, title: 14, inset: 12, radius: 10, band: 3, card: 1.5, disc: 0.3, discEdge: 0.7, area: 0.45, line: 1 },
  /**
   * 寄って追う見せ方の窓の高さの、幅に対する割合と下限。
   * `fitMinH` は見える高さに収める時 (#3047) の窓の高さの下限で、これより低い枠では収めずに枠の中で送る。
   * `narrow` は縦長の全体図を出す枠の幅の下限で、これより狭い枠 (携帯の幅) では全体図を出さずに窓へ幅を渡す (#3055)。
   * `badgeRoom` は番号の丸が窓から外れる段で窓を寄せ直す時に、丸の周りに空ける幅 (#3046)。
   * `headRoom` は時系列図の図の頭の箱の下端から、窓に線を見せ始める所までの幅 (#3118)。
   * `head` は時系列図の窓の上端に貼る頭の列の頭の箱で、アイコンを外した名前と下の字の 2 段 (#3120)。
   * `pad` は頭の列の上下の余白、`h` は箱の高さ、`nameY` と `subY` は箱の上端から名前と下の字の基準線まで。
   * `zoomRoom` は段で動く物が窓に収まらずに窓を引く段 (#3871) で、窓に入れる物を囲んだ所の周りに空ける幅
   */
  follow: {
    aspect: 0.75,
    minH: 320,
    fitMinH: 160,
    ease: 0.6,
    narrow: 440,
    badgeRoom: 8,
    headRoom: 10,
    head: { pad: 8, h: 40, nameY: 17, subY: 31 },
    zoomRoom: 8,
  },
  /** 色を混ぜる割合 (%) */
  /** `time` から始まる値は時間軸の図 (#3165) の、区切りの地、範囲の囲みの地、空きの枠の地、拡大の点線、作業の棒のまだ塗らない所 (#3562) の濃さ。`chip` と `seal` から始まる値は列の図 (#3239) の、色を持たないチップの地と封の縞の濃さ */
  mix: {
    slot: 45,
    icon: 14,
    regionIcon: 16,
    regionIconEdge: 34,
    cap: 12,
    capEdge: 42,
    badgePast: 14,
    badgePastEdge: 70,
    mini: 62,
    miniBand: 16,
    miniBandEdge: 36,
    view: 6,
    side: 4,
    sideEdge: 36,
    ghostEdge: 60,
    path: 55,
    past: 72,
    timeShade: 3.5,
    timeSpan: 6,
    timeEmpty: 8,
    timeGuide: 50,
    timeTask: 18,
    chipTint: 14,
    poolFill: 50,
    sealDark: 60,
    sealLight: 34,
  },
  /** 字の並びの基準線を、置きたい高さの真ん中からどれだけ下げるか */
  baseline: {
    label: 3.8,
    badge: 3.5,
    carrier: 3.7,
    stripTitle: 4.5,
    tag: 3.6,
    action: 3.8,
    mark: 4,
  },
  /** 浮いて出る物が下から上がる長さと、弾んで出る物の始まりの大きさ */
  rise: 5,
  popFrom: 0.4,
  /**
   * 動きを嫌わない人の頁の部品。
   * `narrow` は段の本文の帯を横 1 列に並べる帯の中身の幅の下限で、これより狭い帯 (携帯の幅) では題と本文を釦と番号の段の下に置く (#3057、#3069)。
   * `touch` はその狭い帯で段を送る釦の縦横で、指で押せる大きさにする (#3069)。
   * `ask` は試す図 (#3337) の入力の帯と書き換える欄で、内側の余白 `pad`、欄の名前と入力の間 `label`、広い帯で 1 つの欄が縮む幅の下限 `field`、
   * 入力の字の左右の余白 `inset`、釦の字の左右の余白 `side`、入力と釦の角の丸み `radius`、図の上に置く釦と部品の題の間 `at`、
   * 部品の題の基準線から字の真ん中までの字の大きさに対する割合 `mid`、押せない釦の濃さ `dim`。
   * 入力と帯の中の釦の高さは `touch` にし、図の上に置く釦は段を送る釦と同じく `button` (指で触る時は `touch`) にする
   */
  player: {
    gap: 10,
    radius: 12,
    button: 36,
    touch: 44,
    hidden: 1,
    focus: 2,
    narrow: 440,
    /**
     * 帯の中身の幅がこれ以上の時だけ、釦を題の行の右に置いて帯を 1 段にまとめる (#3398)。
     * 狭いと釦 4 つに題の欄を取られて説明文が細かく折れ、積んだ帯より高くなって図の枠が低くなる
     */
    wide: 640,
    /** 再生、段送り、拡大の釦を並べる間 */
    segmentGap: 6,
    /** 再生の時計が今の段を確かめる間 (秒) */
    clock: 0.12,
    /**
     * 段を送る釦と拡大の釦の絵柄 (#3752)。`svg`の要素を使わず、縦横 `icon` の枠の中にCSSの形 (縁と塗りと回転) で描く。
     * 図を置いた頁が`svg`の全てに大きさを当てても、絵柄は膨らまない (#3499)。
     * `line` は山形と輪と横棒の線の太さ、`gap` は再生の釦の絵柄と名前の間
     */
    icon: 18,
    iconLine: 1.5,
    iconGap: 6,
    /** 段の題と説明文の行の高さ (字の大きさに対する割合)。広げると帯が高くなる (#3051) */
    titleLine: 1.15,
    bodyLine: 1.4,
    /** 狭い帯 (携帯の幅) の説明文の行の高さ */
    bodyLineNarrow: 1.3,
    /** 段の番号と題の間 */
    captionGap: 16,
    /** 横に送る図の下の、全体のどこを見ているかを示す線の高さと、図との間 (#3398) */
    overview: 4,
    overviewGap: 8,
    ask: {
      pad: 14,
      label: 6,
      field: 110,
      inset: 12,
      /**
       * 選ぶ欄 (select) の右で矢印が取る幅 (#3485、#3492)。矢印の幅 `caret.w` と、字を置ける所との間 8 を足した幅。
       * 選ぶ欄は一番長い候補の字の幅に左右の `inset` とこの幅と縁を足した幅より縮めない
       */
      arrow: 18,
      /**
       * 選ぶ欄の矢印の枠の幅と高さと線の太さ (#3492)。矢印は欄の右の縁から `inset` (と縁) だけ離して、欄の高さの真ん中に描く。
       * 山形は対角が `w` の正方形の右と下の縁を 45 度回した形で、svg を使わない (#3499)
       */
      caret: { w: 10, h: 6, line: 1.5 },
      side: 16,
      radius: 8,
      at: 10,
      mid: 0.35,
      dim: 0.45,
    },
  },
} as const;

/**
 * 崩れの検査 (`render/breaks.ts`、#3484) が、同時に見える番号の丸と並んで走る線に求める間の下限。
 * 描く処理も同じ値から番号の丸の間と行きと帰りの線の間を決め、描いた図と検査が食い違わないようにする (#3521)。
 * `badge` は番号の丸どうしの縁の間で、丸の半径より狭いと2つの番号が1つの塊に見える。
 * `line` は並んだ2本の線の真ん中どうしの間で、番号の丸1つ分より狭い間で並ぶ線は1本の太い線に見える
 */
export const APART = { badge: LOOK.badge.r, line: LOOK.badge.r * 2 } as const;

/** 動きの長さ (秒)。 */
export const MOTION = {
  /** 最初の段の前に全体を見せる長さ */
  intro: 1.4,
  /** 最後の段の後に全体を見せる長さ */
  outro: 4.6,
  /** 繰り返す前に消えていく長さ */
  tail: 0.6,
  /** 段の長さ。本文の字数で伸ばし、段で起きることが全部見えてから dwell 秒は留める */
  stepBase: 1.2,
  perChar: 0.025,
  stepMin: 2.2,
  stepMax: 5,
  dwell: 1.2,
  /** 段の中で最初の線を引き始めるまでと、続く線を引き始める間 */
  edgeAt: 0.1,
  stagger: 0.5,
  /** 線を引く長さ。運ぶ物を載せた線は運ぶ物が走るので長い */
  draw: 0.55,
  drawCarry: 0.9,
  /** 処理を読む間 (次の線と書き換えはこれだけ待つ) と、書き換えが続く間 */
  action: 0.9,
  change: 0.12,
  /** 箱の下の字が見えている短さの下限。これより早く次の字に替わる字は出さない */
  minShow: 0.8,
  /** 線の名前が線より遅れて出る長さと、出入りの長さ */
  labelDelay: 0.15,
  fade: 0.3,
  popFade: 0.4,
  untilFade: 0.2,
  /** 段の止め絵を撮る時刻を、段の終わりからどれだけ前にするか */
  still: 0.45,
  /** 状態遷移図で、札が状態を出てから済んだ印が出るまで */
  done: 0.3,
  /**
   * 時間軸の図 (#3165) の針。目盛り 1 つを進む長さは、軸の端から端までを `axis` 秒で進む長さを `unitMin` と `unitMax` の間に収めた値で、どの段でも同じ。
   * 拡大した目盛りでは、その段のその列の線を引き終えてから `wait` 秒待って次の目盛りへ進む。
   * `after` は針が止まってから次の出来事を起こすまで、`reset` は区切りが替わって物差しが 0 に戻る長さ
   */
  time: { axis: 11.5, unitMin: 0.12, unitMax: 0.4, wait: 0.15, after: 0.15, reset: 0.05 },
  /**
   * 列の図 (#3239)。`slide` はチップが滑る長さ、`seal` は封が列を覆う長さ、`stagger` は同じ段の出来事を起こす間、
   * `cut` はチップと封が一瞬で入れ替わる長さ
   */
  lineup: { slide: 0.7, seal: 0.6, stagger: 0.2, cut: 0.01 },
  /**
   * 試す図 (#3337)。`trip` はチップが網の送る側から作る人まで運ばれる長さ、`settle` は待ち行列の席へ入る長さ、
   * `build` はチップがブロックへ移る長さ、`edit` は書き換えた値と hash が変わる長さ
   */
  try: { trip: 1.6, settle: 0.6, build: 0.9, edit: 0.5 },
  /**
   * 配管の図 (#3389)。段の中の出来事を 1 つずつ `beat` 秒ずつずらして起こし、出来事の多い段 (畳んだ箱の段) は全部で `most` 秒に収める。
   * 出来事の時刻から、水位が変わる長さ `level`、液の塊が管を通り抜ける長さ `slug`、弁の取っ手が回る長さ `lever`、計器の針が振れる長さ `needle`、
   * 通ったかの印が出るまで `lamp` (#3398)、液面の波が 1 つ分横へ流れる長さ `wave` (#3783)
   */
  pipe: { beat: 0.55, most: 3.3, level: 0.7, slug: 0.9, lever: 0.6, needle: 0.9, lamp: 0.4, wave: 2.8 },
  /** 量の図 (#3560)。段を送った時に、弧と棒が前の段の値から新しい値へ動く長さ `move` */
  chart: { move: 0.8 },
  /**
   * 舞台の検査の場面 (#3597)。物が届く長さ `deliver`、鍵で開ける長さ `unseal`、検査 1 つを走らせて印を出すまで `probe`、
   * 応答が返す箱へ届くまで `verdict`。出来事は前の出来事が済んでから順に起こす
   */
  inspect: { deliver: 0.8, unseal: 0.6, probe: 0.85, verdict: 0.9 },
} as const;

/** 見せ方を決める字の大きさ。全体を枠に収めた時の一番小さい字がこれを下回ると寄って追う。 */
export const READABLE_PX = 10.5;
export const DETAIL_SCROLL = { narrow: 600, readableName: 13 } as const;
/** 図の幅と高さに収める枠 (`fitWide` と `fitNarrow`) で、人の名前の字を描く大きさの下限 (px)。関数のモーダルで広い図の名前が読めなくなるのを防ぐ (Tracelyth #230) */
export const FILL_NAME_PX = 8;
/**
 * 字を折る決まり (#4009、`docs/adr/0017-wrapped-text-keeps-16-chars.md`)。並べ方で幅を測って折る字は、1 行に `least` 字 (字の大きさの `least` 倍) 入らない幅で折らない。
 * 折った最後の行が `last` 字に満たない時は、前の行の最後の句読点の後で折り直し、句読点が無ければ行数を変えずに行の長さを均す。
 * 字数は全角に直した数で、半角は 2 字で全角 1 字に数える
 */
export const WRAP = { least: 16, last: 4 } as const;

/**
 * 配管の図の値のうち、最初に読む処理が使う物 (#3720)。`narrowPx` は再生の部品が狭い枠で一番小さい字を読める大きさにする字の大きさ (px)、
 * `busCase` と `chipOff` は崩れの確かめが流れの札を管から離す間、`moveTravel` と `movePause` は時系列の計画が移す額の札を待つ秒。
 * 配管の図の見た目の値 (`look/pipe.ts`) は後から読む塊に入れるので、最初に読む処理はここから読み、`look/pipe.ts` も同じ値をここから持つ
 */
export const PIPE_FIRST = { narrowPx: 10.5, busCase: 24, chipOff: 10, moveTravel: 1.5, movePause: 0.45 } as const;

/**
 * 配管の図の拡大 (#3418)。度合いの下限と上限、釦 1 回の倍率、ダブルクリックの倍率と 100% へ戻す度合い、
 * 100% の図を枠の幅に収める枠の幅の上限、ホイールの 1px で変わる度合いの割合、引いて動かすと見る動きの下限 (px)、
 * 押せない拡大の釦の濃さ。
 * 再生の部品 (`player.ts`) と、後から読む塊に入る拡大の動きの受け手 (`pipe-player.ts`、#3720) の両方が読むので、ここに置く
 */
export const ZOOM = { min: 1, max: 4, step: 1.25, double: 1.6, reset: 2.5, fit: 600, wheel: 0.002, drag: 3, dim: 0.4 } as const;

/** 動きの緩急。 */
export const EASE = {
  inOut: "cubic-bezier(.65,0,.35,1)",
  out: "cubic-bezier(.22,1,.36,1)",
  pop: "cubic-bezier(.34,1.56,.64,1)",
} as const;
