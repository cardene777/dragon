/**
 * ブロックの定義の型 (#3342、#3345)。
 *
 * 図を組み立てる1つひとつをブロックと呼び、ブロックごとに `blocks/<名前>/` の置き場を1つ持つ。
 * どの図の種類にも使えるブロックをコアブロック、1つの図の種類だけで使うブロックを個別ブロック、
 * 2つのブロックを結ぶブロック (線) を接続ブロックと呼ぶ。
 * ブロックが図のどこに付くかを付け方と呼び、5つ (置く、つなぐ、線に乗る、箱に付く、図に付く) から1つを名乗る。
 * 図の種類 (`kinds/<種類>/`) は並べ方と受け付ける付け方だけを持ち、付け方の合うブロックを並べる。
 *
 * 置き場の `block.ts` は、名前と並びと付け方と語と、読む前に書いた図が使うブロックを引くための宣言を持つ。
 * 読む処理と書き戻す処理と日英の誤りの文は同じ置き場の `read.ts` が持ち、軽い入口は後から読む図の種類の個別ブロックの `read.ts` を書いた図が使う時に読む (#3349)。
 * 原本の形の欠片は同じ置き場の `shape.ts`、描き方は `draw.ts`、見本帳の分は `gallery/` が持つ。
 * 原本の形の欠片は build の時に原本の検査を書き出す script と検査だけが読み、描く時に読む塊に入れないので定義と分ける (#3348)。
 * 定義は描き方を読まない。描き方は描く下請け (`render/parts.ts`) を読み、下請けは語の表 (`words.ts`) を読む。
 * 語の表はブロックの一覧から語を集めるので、定義が描き方を読むと輪になる。
 * 同じ理由で、定義は語の表と原本の形の検査 (`schema.ts`) と誤りの文の表 (`messages.ts`) を型でだけ読む。
 *
 * 今は中身の無い欄は、作らずに「持たない」値 (`none(<理由>)`) を置く。
 */
import type { Messages } from "../messages";
import type { ChartLook } from "./chart-shape/block";
import type { Attr } from "../read-kit";
import type { Box, ChartItem, DiagramModel, DiagramEvent, GitBranch, LineupItem, LineupRole, PipeHold, Region, StatePath, Step, StripMeter, TimePeriod, TimePoint, TimeRow, TimeScale, TimeTask, TryCheck, TryItem, TryPart } from "../schema";
import type { PipeRun } from "../pipe-run";
import type { FlowChoice, FlowLine } from "./choice/block";
import type { ErTable } from "./table/block";
import type { GaugeDraft } from "./gauge/block";
import type { MatrixAxis, MatrixShape } from "./axis/block";
import type { MatrixItem } from "./matrix-item/block";
import type { VennSet } from "./circle/block";
import type { CardItem } from "./card/block";
import type { TryRun } from "../try-state";
import type { SourceLine } from "../tokenize";

/** 付け方。置く、つなぐ、線に乗る、箱に付く、図に付く */
export type AttachHow =
  "place" | "connect" | "ride-on-line" | "attach-to-box" | "attach-to-figure" | "arrange-columns";

/** 図の種類の名前。最初の行の頭の語 */
export type KindName = DiagramModel["kind"];

/** 持たない欄。今は中身が無い理由を持つ */
export interface None {
  readonly none: string;
}

/** 持たない欄の値。理由は空にしない (`blocks.test.ts` の `block-check-flags-missing-messages` が見る) */
export const none = (reason: string): None => ({ none: reason });

/** 一覧のブロックを、ブロックの並び (`rank`) の順に返す。同じ並びのブロックは一覧の順 (置き場の dir の名前の順) */
export const ranked = (blocks: Readonly<Record<string, Block>>): Block[] => Object.values(blocks).sort((a, b) => a.rank - b.rank);

/** 読んでいる段。`body` は `say` を読むまで無い */
export interface StepDraft {
  source: SourceLine;
  title: string;
  body?: string[];
  code?: string;
  sources: NonNullable<Step["sources"]>;
  /** 段の要点。配管の図の `gist` の行を読むまで無い (#3464) */
  gist?: string;
  /** 場面が止まる理由 (#3878)。場面の中の段の `stop` の行を読むまで無い */
  stop?: string;
  events: DiagramEvent[];
}

/** 宣言の行でブロックが組む、図の原本の欄。parser が図の原本の決まった位置に置く */
export interface FigureDraft {
  valueScale?: import("./value-scale/block").ValueScale;
  density?: import("./density/block").DensityAxis[];
  annotation?: string;

  columns?: import("./comparison/block").GridColumn[];
  nesting?: Map<string, { source: SourceLine; at: number }>;
  /**
   * 描く処理の形の根に置く、図の種類のブロックが確かめてから組んだ欄。記法を読む処理はこの欄をそのまま根に移す。
   * 量の図は項目のブロック、表どうしの関係の図は表のブロック、2つの軸で置く図は軸のブロック、集合の重なりの図は集まりの円のブロック、
   * 回り続ける図の見た目と向き (#3638) は輪のブロックが置く。ブロックは前に置かれた欄を残して足す
   */
  root?: Partial<
    Pick<
      DiagramModel,
      "chart" | "er" | "matrix" | "venn" | "cycle" | "sankey" | "cards" | "layout" | "numbers"
    >
  >;
  /** 宣言した区画。区画のブロックが `group` の行で足す */
  regions: Region[];
  /** 宣言した箱。箱のブロックが `box` の行で足す */
  boxes: Box[];
  /** 開いている区画 (`group` の行から `end` の行まで)。箱は開いている区画に置く */
  group?: { source: SourceLine; id: string; previous?: FigureDraft["group"] };
  /** 最初に宣言した箱の行。時間軸の図で拡大の範囲が無い時に名指す */
  firstBox?: SourceLine;
  /** 中身の帯。中身の帯のブロックが `strip` の行で組む */
  strip?: { title: string; fields: string[] };
  /** 時間軸の図の物差しの欄。中身の帯のブロックが `strip` の行の欄の `[meter: <割合>]` で組む */
  meters: StripMeter[];
  /** 量の目盛り (#3880)。目盛りのブロックが `gauge` の行で足し、全ての宣言を読んでから `on` の箱と中身の帯の欄との重なりを確かめる */
  gauge?: GaugeDraft[];
  /** 状態遷移図の、最初の段より前に書いた移れる道。parser が段より前の線を見分けて、脇道のブロックの `readPath` で読む (#3347) */
  paths: StatePath[];
  /** 枝分かれの図の枝。枝のブロックが `branch` の行で足す (#3347) */
  branches: GitBranch[];
  /**
   * 枝分かれの図で積んだ commit と、枝の札が今指す commit (まだ何も指さない枝は `null`)。
   * commit のブロックが積み、枝のブロックが枝を切る行で札を置き、parser が札を動かす線で札を動かす (#3347)。
   * `head` は HEAD が今指す commit (`at`) と枝 (`on`、枝から離れた間は `null`) で、並べ方 (`kinds/git/layout.ts`) と同じ決まりで動かす。
   * `deleted` は消した枝で、枝を消すブロックが足す。HEAD が指す枝を消す行と、消した枝を使う行を断るために持つ (#3632)
   */
  git: {
    commits: Set<string>;
    tips: Map<string, string | null>;
    head: { at: string | null; on: string | null };
    deleted: Set<string>;
  };
  /**
   * 時間軸の図の目盛りと区切りと印の列と作業 (#3562) と節目と拡大の範囲。目盛りと針と、印の列と、作業の棒と、節目と、拡大の帯のブロックが宣言の行で組む (#3348)。
   * 目盛りの数が決まってから確かめる宣言の行の目盛りは `pending` に積み、最初の段を始める時か記法の終わりに 1 度だけ確かめる (`settled`)。
   * `needle` は針が今いる目盛りの境 (0 から数える)
   */
  time: {
    scale?: TimeScale;
    period?: TimePeriod;
    rows: TimeRow[];
    tasks: TimeTask[];
    points: TimePoint[];
    zoom?: { from: number; to: number };
    pending: (() => void)[];
    settled: boolean;
    needle: number;
  };
  /** 木の図で書いた木の箱と、書いた行と名札の位置 (`boxes`) と、子の箱から親の名札 (`parents`)。葉と組んだ親のブロックが組む (#3348) */
  tree: {
    boxes: Map<string, { source: SourceLine; at: number }>;
    parents: Map<string, string>;
    direction?: "top" | "bottom";
  };
  /** 考えを広げる地図で書いた考えの名札と段 (真ん中の題が 0、枝が 1、葉が 2) と、真ん中の題の名札。考えのブロックが組む (#3619) */
  mind: { levels: Map<string, number>; centre?: string };
  /**
   * 2つの軸で置く図の原本の `matrix` の欄。軸のブロックと課題のブロックが組む (#3622)。
   * 見た目 `shape` と表の欄 `table` (#3637) は、軸のブロックが図の種類の行の属性 (`ParseState.head`) を確かめてから置く
   */
  matrix: { axes: MatrixAxis[]; items: MatrixItem[]; shape?: MatrixShape; table?: "none" };
  /**
   * 列の図で宣言したチップと役と、今封をしている列。チップと役と封のブロックが組む (#3348)。
   * `shape` は図の種類の行の見た目 (#3625) で、読む処理が置き、チップのブロックが確かめる
   */
  lineup: { items: LineupItem[]; roles: LineupRole[]; sealed: Set<string>; shape?: Attr };
  /**
   * 試す図の部品とチップと網の節の関門。部品のブロックと入力の帯のブロックが宣言の行で組み、関門は網のブロックが `check` の行で足す (#3337、#3348、#3476)。
   * 部品を名指す属性と欄を名指す鍵は全ての宣言を読んでから確かめるので `pending` に積み、最初の段を始める時か記法の終わりに 1 度だけ確かめる。
   * 確かめた後に、段の中の出来事を当てる状態 (`run`) を作る。
   * `lines` は場面を選ぶ見た目 (`[shape: scenes]`、#3873) の図で、網と入力の帯と選ぶ値とチップを書いた行。全ての宣言を読んでから確かめる誤りを、その行に出す
   */
  try: {
    parts: TryPart[];
    items: TryItem[];
    sides: string[][];
    checks: TryCheck[];
    pending: (() => void)[];
    run?: TryRun;
    lines?: Map<string, SourceLine>;
  };
  /**
   * 配管の図の始めの値と、段の中の出来事を当てる手順と、開いている呼び出しを書いた行 (#3389)。槽のブロックが `hold` の行で始めの値を足し、
   * 呼び出しの管のブロックが最初の段を始める時に手順 (`run`) を作る。開いている呼び出しを書いた行は手順の呼び出しと同じ順に積み、閉じない呼び出しの誤りで名指す。
   * `notes` は名前の下の字 (`note`) を書いた箱の行と `note` の位置で、槽のブロックが全ての宣言を読んだ後にトークンの箱かを確かめる (#3803)
   */
  pipe: {
    holds: PipeHold[];
    run?: PipeRun;
    opened: SourceLine[];
    notes?: { source: SourceLine; id: string; at: number }[];
  };
  /**
   * 量の図の項目と、図の種類の行に書いた見た目 (#3560)。項目のブロックが `item` の行で項目を足し、
   * 見た目は読む処理 (`parser.ts`) が図の種類の行の `[shape: ]` を置き、見た目のブロックが最初の段を始める時に確かめる。
   * 点で数える見た目 (#3635) の 1 点の件数は図の種類の行の `[unit: ]` を同じく置く
   */
  chart: {
    items: ChartItem[];
    shape?: Attr;
    unit?: Attr;
    unitLabel?: Attr;
    pattern?: Attr;
    look?: Partial<Record<keyof ChartLook, Attr | undefined>>;
  };
  /**
   * 手順の図の判断と、今回は通らない道と、読んだ線と、本筋の順 (#3561)。判断のブロックが `choice` の行で判断を足し、最初の段より前の線を道にする。
   * 読んだ線は判断から出る線の数と、記法の終わりの前へ戻る道の確かめに使い、本筋は段の線が初めて辿り着く順の箱と判断
   */
  flow: {
    choices: FlowChoice[];
    paths: StatePath[];
    lines: FlowLine[];
    main: string[];
    side: string[];
    forked: string[];
  };
  /**
   * 表どうしの関係の図の表と、表を宣言した行と、結びの先 (#3618)。表のブロックが `table` と `field` の行で組む。
   * 結びの先は後ろの表も指せるので、書いた行と結びの先の字の位置 (`at`) と結びを書いた表 (`from`) を積み、全ての宣言を読んでから確かめる
   */
  er: {
    tables: ErTable[];
    lines: SourceLine[];
    refs: { source: SourceLine; at: number; from: string; ref: string }[];
  };
  /**
   * 集合の重なりの図の集まりと、区画の名札ごとの今の数と、数を書いた行と、読んでいる段の番号 (#3620)。集まりの円のブロックが `item` と `set` の行で組む。
   * 区画の数が 0 より小さくならないかは全ての段を読んでから確かめるので、数を書いた行と数の字の位置 (`at`) を段の番号と積む。段の番号は最初の段を始めるまで -1。
   * 点で数える見た目 (#3635) の点の数を全ての段を読んでから数えるので、どれにも入らない数も段の番号と積む (`nones`)。
   * 見た目と 1 点の件数は、読む処理 (`parser.ts`) が図の種類の行の `[shape: ]` と `[unit: ]` を置く
   */
  venn: {
    sets: VennSet[];
    now: Map<string, number>;
    writes: { key: string; value: number; source: SourceLine; at: number; step: number }[];
    nones: { value: number; step: number }[];
    step: number;
    shape?: Attr;
    unit?: Attr;
  };
  /**
   * 量の行き先の図の線と、線の名前から読んだ量 (#3626)。量の帯のブロックが段の中の線から積み、最初の線を読んだ時に作る。
   * 入る量より出る量の和が大きい箱は全ての線を読んでから確かめるので、線を書いた行と量の字の位置 (`at`) を積む。
   * 記法を読む処理は最初に読む script に入るので、ほかの図の種類の下ごしらえと違い、量の行き先の図を読む時だけ後から読む読み方が作る
   */
  sankey?: {
    flows: { from: string; to: string; amount: number; source: SourceLine; at: number }[];
  };
  /**
   * 持ち主ごとのカードの図の、最初の段より前に書いたカードと、今在るカードと消したカードの名札 (#3846)。
   * 持ち主ごとのカードのブロックがカードの行で積み、消す行と断る行と線の受ける側の名札を確かめる。
   * 量の行き先の図と同じく、持ち主ごとのカードの図を読む時だけ後から読む読み方が作る
   */
  cards?: { items: CardItem[]; live: Set<string>; gone: Set<string> };
}

/** ブロックの読む処理が受ける、読んでいる記法の状態 */
export interface ParseState {
  readonly lang: import("../words").NotationLang;
  /** 誤りの文。呼ぶ側が渡した言葉で出す */
  readonly m: Messages;
  /** 図の種類 */
  readonly kind: KindName;
  readonly rules?: import("../kinds/kind").Kind["notation"];
  /** 行ごとに書ける属性の鍵 (語の表の `ATTRS`)。鍵は行の頭の語で、線の行は `edge` */
  readonly attrs: Readonly<Record<string, readonly string[]>>;
  readonly edgeFlags?: readonly string[];
  /** 図の種類の行の属性。図の種類だけが使う属性は、その図の種類のブロックが読んで確かめる (#3637) */
  readonly head: ReadonlyMap<string, Attr>;
  /**
   * 箱の説明を押すと出る札で見せる図か (#3877)。1 行目の `[note: pop]` か、読む時に渡した既定 (Markdown の頁の `note: pop`) で決まる。
   * 箱の行の `example` は札で見せる図にだけ書ける
   */
  readonly pop: boolean;
  /** 段の中に書く行の書き先の段。最初の `step` より前に書いた行は誤りで止める */
  readonly inStep: (source: SourceLine) => StepDraft;
  /** 書いている段。最初の `step` より前は `undefined` (#3348) */
  readonly current: () => StepDraft | undefined;
  /** 書いている場面の名前 (#3878)。`scene` の行から `end` の行までの間だけ持ち、外では `undefined` */
  readonly scene: () => string | undefined;
  /** `scene <名前>` の行で場面を書き始める (#3878)。書いている段を閉じ、図の種類が段を読みながら積む状態を共通の段の終わりに戻す */
  readonly openScene: (source: SourceLine, name: string) => void;
  /** `end` の行で書いている場面を閉じる (#3878)。書いている段を閉じて場面の段に足す */
  readonly closeScene: () => void;
  /**
   * 書いている段を閉じて、原本の段の並びへ足す。段の無い時は何もしない。
   * 開いたままの区画と、時間軸の図の宣言の目盛りを先に確かめ、誤りで止める
   */
  readonly closeStep: () => void;
  /** 次の段を書き始める。段の中に書く行は、この段へ足す */
  readonly openStep: (draft: StepDraft) => void;
  /** 宣言の行を確かめる。最初の `step` より後に書いた宣言の行は誤りで止める */
  readonly beforeSteps: (source: SourceLine) => void;
  /** 宣言した箱の名札 `id` をそのまま返す。宣言していない名札は、名札の列 `at` を示して誤りで止める */
  readonly boxAt: (source: SourceLine, id: string, at: number) => string;
  /** 名札 `id` を、ほかの宣言と重ならない名札として取る。図の種類が名札に使えない名前は確かめない (#3348) */
  readonly declare: (source: SourceLine, id: string, at: number) => void;
  /** 名札 `id` を既に宣言したか (#3348) */
  readonly declared: (id: string) => boolean;
  /** 図の種類が名札に使えない名前 (状態遷移図の始まりと終わりの印、枝分かれの図の `HEAD`、時間軸の図の `now`) を誤りで止める (#3348) */
  readonly notReserved: (source: SourceLine, id: string, at: number) => void;
  /**
   * 宣言の行の名札 `id` を、ほかの宣言と重ならない名札として取る。
   * 図の種類が名札に使えない名前 (状態遷移図の始まりと終わりの印、枝分かれの図の `HEAD`、時間軸の図の `now`) と、宣言済みの名札は誤りで止める
   */
  readonly claim: (source: SourceLine, id: string, at: number) => void;
  /**
   * 線の端の名札 `id` をそのまま返す。`side` は送る側 (`from`) か受ける側 (`to`)。
   * 書ける名札は図の種類で違い (状態遷移図の始まりと終わりの印、枝分かれの図の枝と commit、時間軸の図の節目、木の図の木の箱)、書けない名札は誤りで止める
   */
  readonly endAt: (source: SourceLine, id: string, at: number, side: "from" | "to") => string;
  /**
   * 線の列 (`at` と `into`)。時間軸の図の箱どうしの線だけが持ち、ほかの図の種類で書いた列は誤りで止める。
   * `end` は線の名前の後ろの位置で、書くべき列が無い時に誤りの位置として示す
   */
  readonly columns: (source: SourceLine, from: string, to: string, attrs: Map<string, Attr>, end: number) => { at?: number; into?: number };
  /**
   * 行の頭の語 `word` の行を読む、持っている読み方の処理。図の種類のブロックが、ほかのブロックの行を鍵を足して読ませる時に使う
   * (回り続ける図の箱の行の手順の長さ、#3638)。ブロックの読み方の file を直に読み込むと、束ねる道具がその file を最初に読む別の file に分けるので、ここから引く
   */
  readonly reader: (word: string) => HeadReader | undefined;
  /** 宣言の行でブロックが組む、図の原本の欄 */
  readonly figure: FigureDraft;
}

/**
 * 行の頭の語の読む処理。読んだ結果は `state` が渡す書き先へ足し、誤りは行と列を添えて投げる (`read-kit.ts` の `fail`)。
 * `after(n)` は読んでいる行の n 行後ろの行 (無ければ `undefined`)。下の行まで続けて読む処理 (段の本文の `say`) は、
 * 読み終えた続きの行の数を返し、parser はその行を飛ばす
 */
export type HeadReader = (source: SourceLine, state: ParseState, after: (offset: number) => SourceLine | undefined) => number | void;

/** 段の中で起きることの種類 */
export type EventType = DiagramEvent["type"];

/** 種類 `T` の出来事を、段の中の 1 行に書き戻す処理。`kind` は図の種類 */
export type EventPrinter<T extends EventType = EventType> = (event: Extract<DiagramEvent, { type: T }>, kind: KindName, diagram: DiagramModel) => string;

/** 書き戻す処理 */
export interface BlockPrint {
  /** 段の中でブロックが受け持つ行。字下げを除いた行を、段の中で起きることより前に書く。空の行は字下げせずに書く */
  step?: (step: Step) => string[];
  /** 段の中で起きることの書き戻し。鍵は出来事の種類で、段の中で起きた順に出来事ごとに呼ぶ */
  events?: { readonly [T in EventType]?: EventPrinter<T> };
  /**
   * 図の種類の行の直ぐ後ろ、宣言の塊 (`declare`) より前に書く、図の種類の宣言の塊 (時間軸の図の目盛りと区切りと印の列と節目と拡大の範囲、列の図の役)。
   * ブロックの並びの順に書く (#3348)
   */
  lead?: (diagram: DiagramModel) => string[];
  /**
   * 最初の `step` より前に、図の種類の宣言 (`lead`) の直ぐ後ろに書く宣言の塊 (枝分かれの図の枝と、区画と箱と、列の図のチップ)。
   * 列の図のチップと `figure` の塊より前に、ブロックの並びの順に書く
   */
  declare?: (diagram: DiagramModel) => string[];
  /** 最初の `step` より前に書く宣言の塊。区画と箱の宣言の後ろ、状態遷移図の道より前に、ブロックの並びの順に書く */
  figure?: (diagram: DiagramModel) => string[];
  /**
   * 試す図 (#3337) の部品の 1 行。部品の種類 (`type`) と同じ名前のブロックが持ち、渡す部品はその種類の部品だけ。
   * 部品の行は図の種類の行の直ぐ後ろに、原本の並びのまま 1 つの塊に書く (#3348)
   */
  part?: (part: TryPart) => string;
}

/**
 * 原本の形の欠片 (置き場の `shape.ts` の `shape`)。鍵と値は `schemas/diagram.schema.json` と同じ。
 * build の時に `scripts/build-validator.mjs` が骨組み (`schemas/base.schema.json`) とブロックの欠片を束ねて形を書き出す (#3346)。
 * 形がほかのブロックの欄の一部で、自分の欠片を持たないブロックは `none` を置く
 */
export interface BlockShape {
  /** 原本の `blocks` の中に、ブロックの名前で持つ欄の形。欄を持たないブロックは書かない */
  field?: unknown;
  /** `definitions` の欠片。鍵は `definitions` の鍵 */
  definitions?: Readonly<Record<string, unknown>>;
  /** 段の中で起きること (`definitions.event` の `oneOf`) の枝。鍵は出来事の種類 (`type`) */
  events?: Readonly<Record<string, unknown>>;
}

/** ブロックが受け持つ記法の語 */
export interface BlockWords {
  /** 行の頭の語 */
  heads?: readonly string[];
  /**
   * 行の頭の語のうち、ブロックの並び (`rank`) と別の番号で語の表に並べる語と、その番号。
   * 1 つのブロックの行の頭の語が、語の表の離れた所に並ぶ時に書く (中身の帯の `strip` と `set`)
   */
  headRanks?: Readonly<Record<string, number>>;
  /** 行ごとに書ける属性の鍵。鍵は行の頭の語 */
  attrs?: Readonly<Record<string, readonly string[]>>;
}

/**
 * 読む前に見る行の形 (#3349)。読む前に書いた図が使うブロックを引く処理 (`blocks/used.ts`) と読む処理 (`parser.ts`) が同じ関数 (`lineView`) で作る。
 * 行の頭の語と 2 つ目の語と、線の行か、最初の `step` より後の行かだけを持ち、行を読まずに作れる
 */
export interface LineView {
  /** 行の頭の語 */
  word: string;
  /** 行の 2 つ目の語 */
  second?: string;
  /** 線の行 (`<名札> -> <名札>`) なら、送る側の名札 */
  edgeFrom?: string;
  /** 最初の `step` より後の行か */
  inSteps: boolean;
}

/**
 * ブロックが読むか、読む時に確かめる行の形 (#3349)。ブロックの図の種類 (`attach.only`) の図の行だけに当てる。
 * 書いた欄が全て合う行に当たる
 */
export interface LineMatch {
  /** 行の頭の語がこのどれか */
  heads?: readonly string[];
  /** 線の行。`before-steps` は最初の `step` より前の線だけ */
  edges?: "any" | "before-steps";
  /** 線の送る側の名札がこれ */
  from?: string;
  /** 線の送る側の名札がこれでない */
  exceptFrom?: string;
  /** 行の 2 つ目の語がこれ */
  second?: string;
}

/**
 * 入口に置くブロックの定義 (#3342、#3345、#3349)。`F` は原本の JSON の誤りの文の表の型で、日英で同じ鍵を持つ。
 * 読む処理と書き戻す処理と誤りの文は同じ置き場の読み方 (`read.ts` の `reading`) が持ち、軽い入口は後から読む図の種類の個別ブロックの読み方を、書いた図が使う時に読む。
 * 定義は、読む前に書いた図が使うブロックを引くための宣言 (語と `lines` と `always`) を持つ
 */
export interface Block<F extends object = object> {
  /** 置き場の dir の名前 */
  name: string;
  /** ブロックの並び。語の表 (`words.ts`) はこの順にブロックの語を並べる (行の頭の語は `words.headRanks` で別の番号にできる) */
  rank: number;
  /**
   * 付け方。`only` を書いたブロックは、その図の種類だけで使う個別ブロック。
   * `except` は付け方を受け付ける図の種類のうち、このブロックを描かない図の種類 (列の図は箱の中の処理と絵と飛び先を、試す図は箱と段と出典と中身の帯を描かない)。
   * ブロックを使える図の種類は、この欄と図の種類の `accepts` から導く (`blocks/usable.ts`、#3348)
   */
  attach: {
    how: AttachHow;
    only?: KindName;
    also?: readonly KindName[];
    except?: readonly KindName[];
  };
  words: BlockWords;
  /**
   * 行の頭の語のほかに、このブロックが読むか、読む時に確かめる行の形 (#3349)。
   * 行の形で読む行 (時間軸の図の針を進める行、状態遷移図の最初の段より前の線) は、読み方の `take` が読む
   */
  lines?: readonly LineMatch[];
  /** 図の種類の図なら、行が無くても使う。図の種類の決まり (名札に使えない名前、読み終えた時の確かめ) を読み方が持つ (#3349) */
  always?: true;
  /**
   * 原本の `blocks` の中で、ブロックの名前と違う鍵で持つ欄 (骨組みが持つ `path` と `period`、#3349)。
   * 原本から書いた図が使うブロックを引く時 (`blocks/used.ts`) に、欄の鍵からこのブロックを引く
   */
  fields?: readonly string[];
  /**
   * 原本の段の中で、このブロックが持つ欄 (配管の図の段の要点 `gist`、#3464)。
   * 原本から書いた図が使うブロックを引く時 (`blocks/used.ts`) に、段の欄の鍵からこのブロックを引く
   */
  stepFields?: readonly string[];
  /**
   * 原本の JSON の誤りの文 (`field-messages.ts`) のうち、ブロックの形の決まりに当てる文。`F` はその表の型で、日英で同じ鍵を持つ。
   * 原本の誤りの文を持たないブロックは書かない
   */
  fieldMessages?: { ja: F; en: F };
}

/**
 * ブロックの読み方 (置き場の `read.ts` の `reading`、#3349)。`M` はブロックが持つ誤りの文の表の型で、日英で同じ鍵を持つ。
 * 誤りの文の鍵はブロックの間で重ならない (`blocks.test.ts` の `block-message-keys-unique` が見る)。
 * 図の種類の決まりを持つブロックは、読む処理 (`parser.ts`) が決まった所で呼ぶ手続き (`take` から `verify` まで) を持つ。
 * 手続きは、図の種類が読み方を使える図 (`blocks/usable.ts` の `fits`) を読む時だけ呼ぶ
 */
export interface BlockReading<M extends object = object> {
  /** 行の頭の語ごとの読む処理 */
  read: Readonly<Record<string, HeadReader>> | None;
  print: BlockPrint | None;
  messages: { ja: M; en: M } | None;
  /** 定義の `lines` に当たる行を、行の頭の語より先に読む。読んだら true、読まない行なら false を返し、parser は続けて行の頭の語で読む */
  take?: (source: SourceLine, state: ParseState, view: LineView) => boolean;
  /** 行の頭の語の誤り (図の種類だけの語と、知らない語) を確かめた後に、行の頭の語を確かめる (試す図に書けない行) */
  checkHead?: (source: SourceLine, word: string, state: ParseState) => void;
  /** 最初の段を始める時か、記法の終わりに 1 度だけ呼ぶ。全ての宣言を読んでから確かめる宣言を確かめる */
  settle?: (state: ParseState, head: SourceLine) => void;
  /** 段を書き始める度に呼ぶ */
  beginStep?: (state: ParseState) => void;
  /** 線の端の名札。図の種類が箱のほかに書ける名札なら、その名札を返す。書けない名札は誤りで止め、箱の名札なら `undefined` */
  endAt?: (source: SourceLine, id: string, at: number, side: "from" | "to", state: ParseState) => string | undefined;
  /** 図の種類が名札に使えない名前を誤りで止める */
  reserved?: (source: SourceLine, id: string, at: number, state: ParseState) => void;
  /** 線の列 (`at` と `into`)。持つ図の種類だけが持つ */
  columns?: (source: SourceLine, from: string, to: string, attrs: Map<string, Attr>, end: number, state: ParseState) => { at?: number; into?: number };
  /** 線を読んだ後に呼ぶ (枝分かれの図は、送る側の枝の札を受ける側の commit へ動かす)。`source` は線の行で、手順の図は誤りの列を示すのに使う (#3561) */
  afterEdge?: (edge: { from: string; to: string; label?: string }, state: ParseState, source: SourceLine) => void;
  /** 記法を読み終えた時の確かめ。箱と段の確かめより前に呼ぶ */
  finish?: (state: ParseState, head: SourceLine) => void;
  /** 記法を読み終えた時の確かめ。箱と段の確かめより後に呼ぶ */
  verify?: (state: ParseState, head: SourceLine) => void;
}
