/**
 * 量の図 (`chart`、#3560) の並べ方。
 *
 * 段ごとに項目の値を決め、ドーナツなら弧の角度と凡例の行を、横棒なら棒の行と棒の長さを置く。
 * 値は段の中の `set` が書いた値で、書かない項目は前の段の値を保ち、まだ値の無い項目は 0 とする。
 * ドーナツの弧は 12 時の向きから時計回りに、宣言した順に並べ、角度は値を段の合計で割った割合にする。
 * 横棒は宣言した順に上から並べ、長さは値を全ての段で一番大きい値で割った割合にする。段ごとに一番大きい値で割ると、
 * 一番大きい棒が段を送っても伸び縮みせず、値の変わりが長さに出ないため。
 * 段の番号は左上の角に置き、同じ所で段ごとに数字を入れ替える。ドーナツは段の名前を輪の真ん中に、横棒は番号の右に出す。
 * 枠の幅 `width` を渡すと、凡例を輪の右に置けない幅では輪の下に置き、横棒は一番大きい値の棒を枠に入る長さまで縮める。
 * 漏斗の見た目 (#3621) は、宣言した順に上から段の行を並べ、左端を揃えた棒を最初の段の値に比べた長さにし、前の段との差を薄い棒にして去った数を書く。
 * 段の番号は段の中で最初に値を書いた項目の行の左に置き、最後の段で、最初の段のうち最後の段まで残った割合の行を足す (`funnelPlan`)。
 * `set none` (#3635) を書いた図は、ドーナツと横棒ではどれにも入らない数を最後の項目の後ろに灰色の項目として足す。
 * 点で数える見た目 (#3635) は、項目ごとに点を 1 行に並べて折り返し、全体の箱から項目の行へ点を寄せる (`dotsPlan`、共通の部品は `layout/dots.ts`)。
 * 見本帳を開いた時に読まない図の種類なので、後から読む塊に入れる (#3248)
 */
import { CHART_NONE } from "../../blocks/chart-item/read";
import { unitOf } from "../../dot-count";
import { above, arrangeDots, type DotArea, type DotGroup, type DotPlan, type DotText, dotTextRect, NONE_KEY, rowSpot, widest } from "../../layout/dots";
import { textBox, textWidth } from "../../layout/measure";
import { besideSameSpot, type Layout, type Rect, type SceneBadge } from "../../layout/scene";
import { CHART_LOOK, CHART_TYPE } from "../../look/chart";
import { DOTS_LOOK, DOTS_TYPE } from "../../look/dots";
import { COLOR_ORDER, type ColorKey, LOOK } from "../../look/values";
import type { ChartShape, DiagramModel } from "../../schema";
import { DEFAULT_LANG, type NotationLang } from "../../words";

/** 並べた項目。色を書かない項目には宣言した順に色の役を配った */
export interface ChartRow {
  id: string;
  name: string;
  color: ColorKey;
}

/** ドーナツの弧。始まりの角度と広がりは度で、12 時の向きから時計回りに測る */
export interface ChartArc {
  start: number;
  sweep: number;
}

/** ドーナツの凡例の行。`x` と `y` は色の見本の左端と行の真ん中、`name` と `share` は名前と割合の字の基準線の左端 */
export interface ChartLegendRow {
  item: string;
  x: number;
  y: number;
  swatch: Rect;
  name: { x: number; y: number };
  share: { x: number; y: number };
}

/** 横棒の行。`name` は名前の字の四角、`track` は一番大きい値の棒の長さの置き場 */
export interface ChartBarRow {
  item: string;
  name: Rect;
  track: Rect;
}

/** 字の基準線の左端 */
export interface ChartSpot {
  x: number;
  y: number;
}

/**
 * 漏斗の見た目 (#3621) の段の行。項目ごとに 1 つで、宣言した順に上から並ぶ。`y` は棒の真ん中、`first` は項目の値を初めて書いた段 (無ければ -1)。
 * `name` と `count` は段の名前と段の数の字の基準線の左端、`rateEnd` は前の段に対する割合の字の右端。
 * `counts` と `rates` は段ごとの段の数と前の段に対する割合の字で、値を書く前の段と、前の段の値が 0 の段は `undefined`
 */
export interface FunnelRow {
  item: string;
  y: number;
  first: number;
  name: ChartSpot;
  count: ChartSpot;
  rateEnd: number;
  counts: (string | undefined)[];
  rates: (string | undefined)[];
}

/** 前の段との差の薄い棒。`from` から `to` までの段 (`to` を含む) に同じ長さで出す。`link` は前の段の棒の端から下ろす点線の x と上下の端 */
export interface FunnelGap {
  item: string;
  from: number;
  to: number;
  rect: Rect;
  link: { x: number; y1: number; y2: number };
  /** 去った数の字と、字の基準線と揃え方。薄い棒に収まる時は真ん中に、収まらない時は前の段の棒の端の右に書く */
  text: string;
  label: ChartSpot & { anchor: "start" | "middle" };
}

/**
 * 最後の段の、最初の段のうち最後の段まで残った割合の行。`name` は行の名前、`rate` は残った割合で、どちらも字と基準線を持つ。
 * `bar` は最後の段の数の棒、`rest` は去った数の薄い棒、`ticks` は間の段の棒の端の x、`left` は去った数の字
 */
export interface FunnelTotal {
  step: number;
  y: number;
  item: string;
  name: ChartSpot & { text: string };
  rate: ChartSpot & { text: string };
  bar: Rect;
  rest?: Rect;
  ticks: number[];
  left?: ChartSpot & { text: string; anchor: "start" | "middle" };
}

/** 漏斗の見た目の置き場所。`bar` は最初の段の棒の長さの置き場で、どの段の棒も左端を揃えてこの長さを縮める */
export interface FunnelPlan {
  rows: FunnelRow[];
  bar: Rect;
  gaps: FunnelGap[];
  total?: FunnelTotal;
}

/** 字とその基準線。`x` は揃え方 `anchor` の所 */
export interface StreamText extends ChartSpot {
  text: string;
}

/**
 * 流れの帯の見た目 (#3636) の柱。項目ごとに 1 つで、宣言した順に左から並ぶ。`first` は項目の値を初めて書いた段 (無ければ -1)。
 * `rect` は最初の項目の一番大きい値の高さの柱の四角で、どの段の柱も真ん中を軸にこの四角を値の割合まで縦に縮める。
 * `names` は柱の上の名前の行 (1 行か 2 行) で、字の真ん中を柱の真ん中に揃える。`count` と `rate` は段の数と前の項目に対する割合の字の基準線の真ん中。
 * `counts` と `rates` は段ごとの字で、値を書く前の段と、前の項目の値が 0 の段は `undefined`。割合を帯の上の札に書く図は `rate` と `rates` を持たない
 */
export interface StreamColumn {
  item: string;
  rect: Rect;
  first: number;
  names: StreamText[];
  count: ChartSpot;
  counts: (string | undefined)[];
  rate?: ChartSpot;
  rates?: (string | undefined)[];
}

/**
 * 前の柱から去った人の帯。`d` は帯の形で、最初の点が上の縁、最後の点が下の縁。`thick` は帯の太さ。
 * `route` は帯の真ん中を落ちる丸が辿る点で、前の柱の縁から落ちる先の手前まで。`lines` は帯の下の去った数の字で、1 行か、数と言葉の 2 行
 */
export interface StreamLeave {
  d: string;
  thick: number;
  route: [number, number][];
  lines: StreamText[];
}

/**
 * 前の柱から流れ込む項目の帯。2 つの柱の値が同じ段の並びごとに 1 つで、`from` から `to` までの段 (`to` を含む) に出す。
 * `stay` は残った人の帯の形で、最初の点が上の縁、最後の点が下の縁。残った人も去った人も居ない帯は持たない。
 * `chip` は帯の上の前の項目に対する割合の札で、札が柱の間に収まる図だけが持つ
 */
export interface StreamFlow {
  item: string;
  from: number;
  to: number;
  stay?: string;
  leave?: StreamLeave;
  chip?: { rect: Rect; text: StreamText };
}

/** 最後の段の札。最初の項目のうち最後の項目まで残った割合を、言葉 `name` と割合 `rate` で書く */
export interface StreamTotal {
  step: number;
  item: string;
  chip: Rect;
  name: StreamText;
  rate: StreamText;
}

/** 流れの帯の見た目の置き場所。`most` は柱の高さを決める最初の項目の一番大きい値 */
export interface StreamPlan {
  columns: StreamColumn[];
  flows: StreamFlow[];
  most: number;
  total?: StreamTotal;
}

/** 量の図の置き場所 */
export interface ChartPlan {
  shape: ChartShape;
  items: ChartRow[];
  /** 段ごと項目ごとの値。まだ値の無い項目は 0 */
  values: number[][];
  /** 段の名前の字の基準線。ドーナツは輪の真ん中に真ん中を揃え、横棒は左端を揃える */
  title: { x: number; y: number; anchor: "start" | "middle" };
  /** ドーナツの輪の真ん中と、輪の線の真ん中の半径と、輪の太さ */
  ring?: { cx: number; cy: number; r: number; width: number };
  /** 段ごと項目ごとのドーナツの弧 */
  arcs?: ChartArc[][];
  /** ドーナツの凡例の行。宣言した順 */
  legend?: ChartLegendRow[];
  /** 横棒の行。宣言した順 */
  bars?: ChartBarRow[];
  /** 段ごと項目ごとの横棒の長さ。漏斗の見た目では、最初の段の棒に対する長さ */
  lengths?: number[][];
  /** 漏斗の見た目 (#3621) の段の行と薄い棒と残った割合の行 */
  funnel?: FunnelPlan;
  /** 流れの帯の見た目 (#3636) の柱と帯と札 */
  stream?: StreamPlan;
  /** 点で数える見た目 (#3635) の点と箱と字 */
  dots?: DotPlan;
}

export interface ChartLayout extends Layout {
  kind: "chart";
  chart: ChartPlan;
}

export interface ChartLayoutOptions {
  /** 描く枠の幅。書かなければ凡例を輪の右に置き、棒を決まった長さで描く */
  width?: number;
  /** 漏斗の見た目の去った数と残った割合の行の字の言葉。書かなければ英語 */
  lang?: NotationLang;
}

/**
 * 漏斗の見た目と流れの帯の見た目の、図が足す字 (#3621、#3636)。去った数と、最後の段の残った割合の行の名前。
 * `leftWord` は流れの帯の見た目で去った数を数と言葉の 2 行に分けた時の言葉
 */
const FUNNEL_WORDS: Readonly<Record<NotationLang, { left: (count: string) => string; leftWord: string; total: string }>> = {
  ja: { left: (count) => `${count}が去った`, leftWord: "が去った", total: "最後まで残った" },
  en: { left: (count) => `${count} left`, leftWord: "left", total: "Made it to the end" },
};

/** どれにも入らない数 (#3635) の項目の名前。ドーナツの凡例と横棒の左に出す */
const NONE_NAME: Readonly<Record<NotationLang, string>> = { ja: "どれにも入らない", en: "In none" };

/**
 * 段ごとのどれにも入らない数 (#3635)。`set none` を書かない段は前の段の値を保ち、書く前の段は 0。
 * どの段にも書かない図と漏斗の見た目は `undefined`
 */
function noneValues(diagram: DiagramModel): number[] | undefined {
  if (diagram.chart?.shape === "funnel") return undefined;
  let now = 0;
  let written = false;
  const values = diagram.steps.map((step) => {
    for (const event of step.events) {
      if (event.type !== "set" || event.item !== CHART_NONE) continue;
      now = event.value;
      written = true;
    }
    return now;
  });
  return written ? values : undefined;
}

/** 段ごと項目ごとの値。`set` を書かない項目は前の段の値を保ち、まだ値の無い項目は 0 */
export function chartValues(diagram: DiagramModel): number[][] {
  const items = diagram.chart?.items ?? [];
  let now = items.map(() => 0);
  return diagram.steps.map((step) => {
    now = [...now];
    for (const event of step.events) {
      if (event.type !== "set") continue;
      const i = items.findIndex((item) => item.id === event.item);
      if (i >= 0) now[i] = event.value;
    }
    return now;
  });
}

/** 段の番号。左上の角に置き、同じ所で段ごとに数字を入れ替える */
function badgesOf(diagram: DiagramModel): SceneBadge[] {
  const at = CHART_LOOK.pad + LOOK.badge.r;
  const badges: SceneBadge[] = diagram.steps.map((_, step) => ({ step, x: at, y: at, color: "slate" }));
  return besideSameSpot(badges, () => true, () => true);
}

/** 量の図を並べる */
export function layoutChart(diagram: DiagramModel, options: ChartLayoutOptions = {}): ChartLayout {
  const items: ChartRow[] = (diagram.chart?.items ?? []).map((item, i) => ({ id: item.id, name: item.name, color: item.color ?? (COLOR_ORDER[i % COLOR_ORDER.length] as ColorKey) }));
  const values = chartValues(diagram);
  const shape = diagram.chart?.shape ?? "donut";
  const base = { regions: [], boxes: [], lifelines: [], edges: [], labels: [], actions: [], paths: [], ends: [] };
  if (shape === "funnel") {
    const placed = funnelPlan(items, values, diagram, options);
    return { kind: "chart", ...base, badges: funnelBadges(diagram, placed.plan.funnel as FunnelPlan), width: placed.width, height: placed.height, chart: placed.plan };
  }
  // 流れの帯の見た目は枠の幅を読まず、狭い枠では広い幅と同じ図を寄って追う窓で見せる
  if (shape === "stream") {
    const placed = streamPlan(items, values, diagram, options.lang ?? DEFAULT_LANG);
    return { kind: "chart", ...base, badges: placed.badges, width: placed.width, height: placed.height, chart: placed.plan };
  }
  const nones = noneValues(diagram);
  if (shape === "dots") {
    const placed = dotsPlan(items, values, nones, diagram, options);
    return { kind: "chart", ...base, badges: placed.badges, width: placed.width, height: placed.height, chart: placed.plan };
  }
  // どれにも入らない数は、最後の項目の後ろの灰色の項目にする
  const rows = nones ? [...items, { id: CHART_NONE, name: NONE_NAME[options.lang ?? DEFAULT_LANG], color: "slate" as ColorKey }] : items;
  const all = nones ? values.map((row, s) => [...row, nones[s] ?? 0]) : values;
  const placed = shape === "bar" ? barPlan(rows, all, options) : donutPlan(rows, all, options);
  return { kind: "chart", ...base, badges: badgesOf(diagram), width: placed.width, height: placed.height, chart: placed.plan };
}

/**
 * 点で数える見た目 (#3635)。項目を宣言した順に上から並べ、項目ごとに左に段の番号と名前と正確な件数を、右に点の行を置く。
 * 点の行は折り返す点の数を全ての項目で揃え、枠の幅を書かない図は `DOTS_LOOK.rows.cols` 個で、書いた図は群れに使える幅に収まる数で折り返す。
 * 名前と件数は項目の値を初めて書いた段から出し、段の番号はその段に初めて値を書いた項目の名前の左に置く。どれにも入らない数は全体の箱に残す
 */
function dotsPlan(items: ChartRow[], values: number[][], nones: number[] | undefined, diagram: DiagramModel, options: ChartLayoutOptions): { plan: ChartPlan; width: number; height: number; badges: SceneBadge[] } {
  const groups: DotGroup[] = items.map((item) => ({ key: item.id, members: [item.id], colors: [item.color] }));
  if (nones) groups.push({ key: NONE_KEY, members: [], colors: ["slate"] });
  const all = nones ? values.map((row, s) => [...row, nones[s] ?? 0]) : values;
  const unit = unitOf(
    all.map((row) => row.reduce((a, b) => a + b, 0)),
    diagram.chart?.unit,
  );
  const firsts = items.map((item) => diagram.steps.findIndex((step) => step.events.some((e) => e.type === "set" && e.item === item.id)));
  const R = LOOK.badge.r;
  const W = DOTS_LOOK.rows;
  const nameX = R * 2 + DOTS_LOOK.badge.gap;
  const counts = items.map((_, i) => values.map((row, s) => ((firsts[i] ?? -1) >= 0 && s >= (firsts[i] ?? 0) ? grouped(row[i] ?? 0) : undefined)));
  const nameW = Math.max(0, ...items.map((item) => textWidth(item.name, DOTS_TYPE.name)), ...counts.map((texts) => widest(texts, "count")));
  const area = (size: { pitch: number; r: number }, caps: number[], room: number | undefined): DotArea => {
    const x0 = nameX + nameW + W.nameGap;
    const most = Math.max(1, ...caps.slice(0, items.length));
    const fit = room === undefined ? W.cols : Math.floor((room - x0 - size.r * 2) / size.pitch) + 1;
    const cols = Math.max(1, Math.min(most, room === undefined ? fit : Math.min(W.most, fit)));
    const texts: DotText[] = [];
    const tops: number[] = [];
    let y = 0;
    items.forEach((item, i) => {
      const rows = Math.max(1, Math.ceil((caps[i] ?? 0) / cols));
      const nameY = y + above("name");
      const countY = nameY + W.countRow;
      tops.push(y);
      const shown = values.map((_, s) => ((firsts[i] ?? -1) >= 0 && s >= (firsts[i] ?? 0) ? item.name : undefined));
      texts.push({ role: "name", key: item.id, x: nameX, y: nameY, anchor: "start", texts: shown, color: item.color });
      texts.push({ role: "count", key: item.id, x: nameX, y: countY, anchor: "start", texts: counts[i] ?? [] });
      y += Math.max(countY - y + DOTS_TYPE.count.size * 0.2, (rows - 1) * size.pitch + size.r * 2) + W.gap;
    });
    const spot = (g: number, k: number): [number, number] => {
      const [dx, dy] = rowSpot(k, cols, size);
      return [x0 + size.r + dx, (tops[g] ?? 0) + size.r + dy];
    };
    const badges = values.map((_, s) => {
      const i = firsts.indexOf(s);
      return i < 0 ? undefined : ([R, (tops[i] ?? 0) + above("name") - DOTS_TYPE.name.size * 0.3] as [number, number]);
    });
    const blocked = texts.flatMap((t) => {
      const widest = t.texts.find((text) => text !== undefined);
      return widest === undefined ? [] : [dotTextRect(t, widest)];
    });
    return { w: x0 + (cols - 1) * size.pitch + size.r * 2, h: y - W.gap, spot, texts, badges, blocked };
  };
  const placed = arrangeDots({ groups, values: all, unit, ...(options.width === undefined ? {} : { width: options.width }), ...(options.lang ? { lang: options.lang } : {}) }, area);
  return {
    plan: { shape: "dots", items, values, title: { x: DOTS_LOOK.pad, y: DOTS_LOOK.pad, anchor: "start" }, dots: placed.plan },
    width: placed.width,
    height: placed.height,
    badges: besideSameSpot(placed.badges, () => false, () => true),
  };
}

/** 3 桁ごとに `,` で区切った数。小数は書いたまま続ける */
function grouped(value: number): string {
  const [whole = "0", part] = String(value).split(".");
  const digits = whole.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
  return part === undefined ? digits : `${digits}.${part}`;
}

/** 2 つの値の差。小数の引き算の端数を落とす */
const less = (a: number, b: number): number => Number((a - b).toFixed(6));

/** `part` が `whole` に占める割合。10% 以上は整数に、10% 未満は小数 1 桁に丸める */
function percent(part: number, whole: number): string {
  const share = (part / whole) * 100;
  const tenth = Math.round(share * 10) / 10;
  return `${tenth >= 10 ? Math.round(share) : tenth}%`;
}

/**
 * 漏斗の見た目 (#3621)。宣言した順に上から段の行を並べ、行は段の番号と、段の名前と段の数と前の段に対する割合と、左端を揃えた棒を持つ。
 * 棒の長さは、その段の値を最初の段の値 (全ての段で一番大きい値) で割った割合で、値を書いた段から出す。
 * 前の段との差は、その段の棒の端から前の段の棒の端までの薄い棒にして、去った数を書く。同じ長さが続く段は 1 つの薄い棒にまとめる。
 * 項目が 2 つ以上の時、最後の段の行の下に、最初の段のうち最後の段まで残った割合の行を置き、最後の段にだけ出す。
 * 去った数は薄い棒に収まる時は真ん中に、収まらない時は前の段の棒の端の右に書き、図の幅はその字まで含める
 */
function funnelPlan(items: ChartRow[], values: number[][], diagram: DiagramModel, options: ChartLayoutOptions): { plan: ChartPlan; width: number; height: number } {
  const P = CHART_LOOK.pad;
  const F = CHART_LOOK.funnel;
  const r = LOOK.badge.r;
  const words = FUNNEL_WORDS[options.lang ?? DEFAULT_LANG];
  const firsts = items.map((item) => diagram.steps.findIndex((step) => step.events.some((e) => e.type === "set" && e.item === item.id)));
  const lastStep = diagram.steps.length - 1;
  const last = values[lastStep] ?? [];
  const totalShown = items.length > 1 && (last[0] ?? 0) > 0;
  const totalRate = totalShown ? percent(last[items.length - 1] ?? 0, last[0] ?? 0) : "";
  // 段の名前と、段の数と割合の列の幅
  const nameW = Math.max(0, ...items.map((item) => textWidth(item.name, CHART_TYPE.stage)), totalShown ? textWidth(words.total, CHART_TYPE.stage) : 0);
  const countW = Math.max(0, ...values.flat().map((value) => textWidth(grouped(value), CHART_TYPE.count)), textWidth(totalRate, CHART_TYPE.count));
  const rateW = textWidth("100%", CHART_TYPE.share);
  const textX = P + r * 2 + F.badgeGap;
  const rateEnd = textX + Math.max(nameW, countW + F.rateGap + rateW);
  const x0 = rateEnd + F.barGap;
  const track = options.width !== undefined && x0 + F.track + P > options.width ? Math.max(F.trackMin, options.width - x0 - P) : F.track;
  const most = Math.max(0, ...values.map((row) => row[0] ?? 0));
  const lengths = values.map((row) => row.map((value) => (most > 0 ? (value / most) * track : 0)));
  const pitch = F.h + F.gap;
  const rows: FunnelRow[] = items.map((item, i) => {
    const y = P + F.h / 2 + pitch * i;
    const first = firsts[i] ?? -1;
    const shown = (s: number): boolean => first >= 0 && s >= first;
    const counts = values.map((row, s) => (shown(s) ? grouped(row[i] ?? 0) : undefined));
    const rates = values.map((row, s) => (shown(s) && i > 0 && (row[i - 1] ?? 0) > 0 ? percent(row[i] ?? 0, row[i - 1] ?? 0) : undefined));
    return { item: item.id, y, first, name: { x: textX, y: y + F.nameAt }, count: { x: textX, y: y + F.countAt }, rateEnd, counts, rates };
  });
  let right = x0 + track;
  /** 去った数の字を、`x` から `w` の長さの所の真ん中に置く。収まらない時は `outside` の右に置き、図の幅をその字まで広げる */
  const labelOf = (text: string, x: number, w: number, y: number, outside = x + w): ChartSpot & { anchor: "start" | "middle" } => {
    const tw = textWidth(text, CHART_TYPE.left);
    if (w >= tw + F.labelPad * 2) return { x: x + w / 2, y, anchor: "middle" };
    right = Math.max(right, outside + F.labelPad + tw);
    return { x: outside + F.labelPad, y, anchor: "start" };
  };
  const drop = CHART_TYPE.left.size * F.textDrop;
  const gaps: FunnelGap[] = [];
  items.forEach((item, i) => {
    const row = rows[i] as FunnelRow;
    const above = rows[i - 1];
    if (!above || row.first < 0) return;
    for (let s = row.first; s <= lastStep; s++) {
      const a = lengths[s]?.[i] ?? 0;
      const b = lengths[s]?.[i - 1] ?? 0;
      const left = less(values[s]?.[i - 1] ?? 0, values[s]?.[i] ?? 0);
      const prev = gaps.at(-1);
      if (prev && prev.item === item.id && prev.to === s - 1 && Math.abs(prev.rect.x - (x0 + a)) < 1e-6 && Math.abs(prev.rect.w - (b - a)) < 1e-6) {
        prev.to = s;
        continue;
      }
      if (b - a <= 0 || left <= 0) continue;
      const text = words.left(grouped(left));
      const rect = { x: x0 + a, y: row.y - F.h / 2, w: b - a, h: F.h };
      gaps.push({ item: item.id, from: s, to: s, rect, link: { x: x0 + b, y1: above.y + F.h / 2 + F.linkInset, y2: row.y - F.h / 2 }, text, label: labelOf(text, rect.x, rect.w, row.y + drop) });
    }
  });
  let bottom = (rows.at(-1)?.y ?? P) + F.h / 2;
  let total: FunnelTotal | undefined;
  if (totalShown) {
    const y = bottom + F.gap + F.totalGap + F.h / 2;
    const ends = items.map((_, i) => lengths[lastStep]?.[i] ?? 0);
    const kept = ends.at(-1) ?? 0;
    const full = ends[0] ?? 0;
    const ticks = ends.slice(1, -1).filter((end) => end > kept && end < full);
    const leftCount = less(last[0] ?? 0, last[items.length - 1] ?? 0);
    total = {
      step: lastStep,
      y,
      item: (items.at(-1) as ChartRow).id,
      name: { x: textX, y: y + F.nameAt, text: words.total },
      rate: { x: textX, y: y + F.countAt, text: totalRate },
      bar: { x: x0, y: y - F.h / 2, w: kept, h: F.h },
      ticks: ticks.map((end) => x0 + end),
    };
    if (full > kept && leftCount > 0) {
      total.rest = { x: x0 + kept, y: y - F.h / 2, w: full - kept, h: F.h };
      // 去った数は、間の段の目盛りで分けた中で一番長い所の真ん中に書く。収まらなければ最初の段の棒の端の右に書く
      const cuts = [kept, ...ticks, full];
      const spans = cuts.slice(1).map((to, k) => ({ from: cuts[k] ?? kept, to }));
      const widest = spans.reduce((a, b) => (b.to - b.from > a.to - a.from ? b : a));
      const text = words.left(grouped(leftCount));
      total.left = { ...labelOf(text, x0 + widest.from, widest.to - widest.from, y + drop, x0 + full), text };
    }
    bottom = y + F.h / 2;
  }
  return {
    plan: {
      shape: "funnel",
      items,
      values,
      title: { x: textX, y: P, anchor: "start" },
      lengths,
      funnel: { rows, bar: { x: x0, y: P, w: track, h: F.h }, gaps, ...(total ? { total } : {}) },
    },
    width: right + P,
    height: bottom + P,
  };
}

/**
 * 漏斗の見た目の段の番号。段の中で最初に値を書いた項目の行の左に置き、値を書かない最後の段は残った割合の行の左に置く。
 * 値を書かないほかの段は最初の段の行に置く。同じ所に置く後の段の番号は、前の番号と数字を入れ替える
 */
function funnelBadges(diagram: DiagramModel, funnel: FunnelPlan): SceneBadge[] {
  const x = CHART_LOOK.pad + LOOK.badge.r;
  const last = diagram.steps.length - 1;
  const badges: SceneBadge[] = diagram.steps.map((step, s) => {
    const set = step.events.find((e) => e.type === "set");
    const row = set?.type === "set" ? funnel.rows.find((r) => r.item === set.item) : undefined;
    const y = row?.y ?? (s === last && funnel.total ? funnel.total.y : (funnel.rows[0]?.y ?? 0));
    return { step: s, x, y, color: "slate" };
  });
  return besideSameSpot(badges, () => true, () => true);
}

/** 小数 2 桁に丸めた数。帯の形の字に使う。細い帯の太さを丸めで消さないため、ほかの部品より細かく丸める */
const r2 = (v: number): number => Math.round(v * 100) / 100;

/** 名前を 2 行に折る。空白を持つ名前は字の数の真ん中に近い空白で、持たない名前は字の数の真ん中で折る。折れない 1 字の名前は 1 行のまま */
function splitName(name: string): string[] {
  const words = name.split(" ");
  if (words.length > 1) {
    let best = 1;
    let off = Number.POSITIVE_INFINITY;
    for (let i = 1; i < words.length; i++) {
      const head = words.slice(0, i).join(" ").length;
      const d = Math.abs(head - (name.length - head - 1));
      if (d < off) {
        off = d;
        best = i;
      }
    }
    return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
  }
  const chars = [...name];
  if (chars.length < 2) return [name];
  const half = Math.ceil(chars.length / 2);
  return [chars.slice(0, half).join(""), chars.slice(half).join("")];
}

/** 流れの帯の 1 つ。2 つの柱の値が同じ段の並び。`item` は流れ込む項目の番号 (0 から) */
interface StreamRun {
  item: number;
  from: number;
  to: number;
  before: number;
  value: number;
}

/**
 * 流れの帯の見た目 (#3636)。宣言した順に左から柱を並べ、柱は最初の項目の一番大きい値に比べた高さで、真ん中の高さを揃える。
 * 柱の上に名前と段の数を、帯の上に収まらない時は段の数の下に前の項目に対する割合を置き、その下に段の番号を置く。
 * 前の柱の上の縁から残った数の太さの帯が次の柱へ流れ、前の柱の下の縁から去った数の太さの帯が下へ曲がって、全ての帯が同じ高さまで落ちる。
 * 去った数は落ちた帯の下に書き、最後の段で、最初の項目のうち最後の項目まで残った割合の札を去った数の下に置く。
 * 柱の真ん中どうしの間は段の数で決め、去った帯が柱の間に収まるよう柱の高さの割合を下げる。柱の間に収まらない名前が在る時は、収まらない名前を 2 行に折り、
 * 去った数を数と言葉の 2 行に分ける。折っても収まらない字が在る時は柱の間を広げる。字の大きさは変えない。
 * 枠の幅は読まない。携帯の幅では、広い幅と同じ図を寄って追う窓で見せる
 */
function streamPlan(items: ChartRow[], values: number[][], diagram: DiagramModel, lang: NotationLang): { plan: ChartPlan; width: number; height: number; badges: SceneBadge[] } {
  const P = CHART_LOOK.pad;
  const S = CHART_LOOK.stream;
  const D = S.drop;
  const N = CHART_TYPE.stage;
  const C = CHART_TYPE.count;
  const R = CHART_TYPE.share;
  const L = CHART_TYPE.left;
  const r = LOOK.badge.r;
  const words = FUNNEL_WORDS[lang];
  const n = items.length;
  const firsts = items.map((item) => diagram.steps.findIndex((step) => step.events.some((e) => e.type === "set" && e.item === item.id)));
  const lastStep = diagram.steps.length - 1;
  const last = values[lastStep] ?? [];
  const most = Math.max(0, ...values.map((row) => row[0] ?? 0));
  const shown = (i: number, s: number): boolean => (firsts[i] ?? -1) >= 0 && s >= (firsts[i] ?? 0);
  const counts = items.map((_, i) => values.map((row, s) => (shown(i, s) ? grouped(row[i] ?? 0) : undefined)));
  const rates = items.map((_, i) => values.map((row, s) => (shown(i, s) && i > 0 && (row[i - 1] ?? 0) > 0 ? percent(row[i] ?? 0, row[i - 1] ?? 0) : undefined)));
  const runs: StreamRun[] = [];
  for (let i = 1; i < n; i++) {
    const first = firsts[i] ?? -1;
    for (let s = first; first >= 0 && s <= lastStep; s++) {
      const before = values[s]?.[i - 1] ?? 0;
      const value = values[s]?.[i] ?? 0;
      const prev = runs.at(-1);
      if (prev && prev.item === i && prev.to === s - 1 && prev.before === before && prev.value === value) prev.to = s;
      else if (before > 0) runs.push({ item: i, from: s, to: s, before, value });
    }
  }
  const nameW = items.map((item) => textWidth(item.name, N));
  const base = n > 1 ? Math.min(S.pitch, Math.max(S.pitchMin, S.span / (n - 1))) : S.pitch;
  // 柱の間に収まらない名前が在る図は、収まらない名前を 2 行に折り、去った数も 2 行に分ける
  const wraps = nameW.some((w) => w > base - S.textGap);
  const lines = items.map((item, i) => (wraps && (nameW[i] ?? 0) > base - S.textGap ? splitName(item.name) : [item.name]));
  const rows = Math.max(1, ...lines.map((l) => l.length));
  const lh = N.size * S.line;
  const nameBottom = P + N.size + lh * (rows - 1);
  const countY = nameBottom + S.countGap + C.size * 0.8;
  const countBottom = countY + C.size * 0.2;
  const rateY = countBottom + S.rateGap + R.size * 0.8;
  const chipWidth = (text: string): number => textWidth(text, R) + S.chip.pad * 2;
  const widestChip = Math.max(0, ...rates.flat().map((text) => (text === undefined ? 0 : chipWidth(text))));
  const hasRates = rates.some((row) => row.some((text) => text !== undefined));
  const widestLine = Math.max(0, ...lines.flat().map((line) => textWidth(line, N)));

  /** 柱の真ん中どうしの間 `pitch` と、去った数を 2 行に分けるか `two` で並べる。字が重なる時は `short` に広げたい長さを返す */
  const arrange = (pitch: number, two: boolean) => {
    const gap = pitch - S.col;
    // 前の項目に対する割合は、札が柱の間に収まる時は帯の上に、収まらない時は段の数の下に書く
    const chips = hasRates && widestChip + S.chip.room * 2 <= gap;
    const rateRow = hasRates && !chips;
    const maxDrop = Math.max(0, ...runs.map((run) => run.before - run.value));
    const k = most > 0 ? Math.min(S.height / most, maxDrop > 0 ? (gap - S.bend - S.room) / maxDrop : Number.POSITIVE_INFINITY) : 0;
    const headBottom = rateRow ? rateY + R.size * 0.2 : countBottom;
    const badgeY = headBottom + S.badgeGap + r;
    const top = badgeY + r + S.columnGap;
    const colH = most * k;
    const yc = top + colH / 2;
    // 太い去った帯は曲がり終えた所で塊に見えるので、落ちる長さを一番太い去った帯の太さより短くしない
    const floor = top + colH + Math.max(S.fall, maxDrop * k);
    const leftY = floor + S.leftGap + L.size * 0.8;
    const leftBottom = leftY + (two ? L.size * S.line : 0) + L.size * 0.2;
    const cx = (i: number): number => pitch * i;
    // 段の数と割合と名前の字の半分の幅のうち、一番広い物。最初の柱の左に空ける幅に使う
    const half = (i: number): number =>
      Math.max(S.col / 2, r, ...(lines[i] ?? []).map((line) => textWidth(line, N) / 2), ...(counts[i] ?? []).map((t) => (t === undefined ? 0 : textWidth(t, C) / 2)), ...(rateRow ? (rates[i] ?? []).map((t) => (t === undefined ? 0 : textWidth(t, R) / 2)) : [0]));
    const flows = runs.map((run) => {
      const x1 = cx(run.item - 1) + S.col / 2;
      const x2 = cx(run.item) - S.col / 2;
      const hb = run.before * k;
      const hv = run.value * k;
      const a1 = yc - hb / 2;
      const a2 = yc - hv / 2;
      const left = less(run.before, run.value);
      const th = hb - hv;
      const mid = S.bend + th / 2;
      const labels =
        left > 0 && th > 0
          ? two
            ? [
                { text: grouped(left), y: leftY },
                { text: words.leftWord, y: leftY + L.size * S.line },
              ]
            : [{ text: words.left(grouped(left)), y: leftY }]
          : [];
      return { run, x1, x2, a1, a2, hb, hv, th, mid, lx: x1 + mid, labels, chip: chips ? percent(run.value, run.before) : undefined };
    });
    const labelW = (label: { text: string }): number => textWidth(label.text, L);
    // 同じ段に見える去った数どうしが重なる長さ
    let short = 0;
    for (const p of flows)
      for (const q of flows) {
        if (q.lx <= p.lx || q.run.from > p.run.to || p.run.from > q.run.to || p.labels.length === 0 || q.labels.length === 0) continue;
        const pw = Math.max(...p.labels.map(labelW));
        const qw = Math.max(...q.labels.map(labelW));
        short = Math.max(short, (pw + qw) / 2 + S.textGap - (q.lx - p.lx));
      }
    // 最初の柱の左に空ける幅。最初の去った数が柱の左へはみ出す時も空ける
    const leftEdge = Math.min(-half(0), ...flows.flatMap((f) => f.labels.map((label) => f.lx - labelW(label) / 2)));
    const x0 = P - leftEdge;
    const X = (x: number): number => x0 + x;
    let right = Math.max(...items.map((_, i) => X(cx(i)) + half(i)), ...flows.flatMap((f) => f.labels.map((label) => X(f.lx) + labelW(label) / 2)));
    const columns: StreamColumn[] = items.map((item, i) => {
      const x = X(cx(i));
      return {
        item: item.id,
        rect: { x: x - S.col / 2, y: top, w: S.col, h: colH },
        first: firsts[i] ?? -1,
        names: (lines[i] ?? []).map((text, j, all) => ({ x, y: P + N.size * 0.8 + lh * (rows - all.length + j), text })),
        count: { x, y: countY },
        counts: counts[i] ?? [],
        ...(rateRow ? { rate: { x, y: rateY }, rates: rates[i] ?? [] } : {}),
      };
    });
    const streamFlows: StreamFlow[] = flows.map((f) => {
      const x1 = X(f.x1);
      const x2 = X(f.x2);
      const xm = (x1 + x2) / 2;
      const b1 = f.a1 + f.hv;
      const b2 = f.a2 + f.hv;
      const flow: StreamFlow = { item: (items[f.run.item] as ChartRow).id, from: f.run.from, to: f.run.to };
      if (f.hv > 0) flow.stay = `M${r2(x1)} ${r2(f.a1)}C${r2(xm)} ${r2(f.a1)} ${r2(xm)} ${r2(f.a2)} ${r2(x2)} ${r2(f.a2)}V${r2(b2)}C${r2(xm)} ${r2(b2)} ${r2(xm)} ${r2(b1)} ${r2(x1)} ${r2(b1)}Z`;
      if (f.labels.length > 0) {
        const a = b1;
        const b = f.a1 + f.hb;
        const ro = S.bend + f.th;
        const cy = a + ro;
        const route: [number, number][] = [];
        for (let j = 0; j <= D.arc; j++) {
          const t = (Math.PI / 2) * (j / D.arc);
          route.push([x1 + f.mid * Math.sin(t), cy - f.mid * Math.cos(t)]);
        }
        // 落ちる所は曲がる所と同じ数の点で辿り、丸が落ちる先の手前で緩やかに止まるようにする
        for (let j = 1; j <= D.arc; j++) route.push([x1 + f.mid, cy + (floor - D.end - cy) * (j / D.arc)]);
        flow.leave = {
          d: `M${r2(x1)} ${r2(a)}A${r2(ro)} ${r2(ro)} 0 0 1 ${r2(x1 + ro)} ${r2(cy)}V${r2(floor)}H${r2(x1 + S.bend)}V${r2(cy)}A${S.bend} ${S.bend} 0 0 0 ${r2(x1)} ${r2(b)}Z`,
          thick: f.th,
          route,
          lines: f.labels.map((label) => ({ x: X(f.lx), y: label.y, text: label.text })),
        };
      }
      if (f.chip !== undefined) {
        const w = chipWidth(f.chip);
        const my = (f.a1 + f.a2) / 2 + f.hv / 2;
        flow.chip = { rect: { x: xm - w / 2, y: my - S.chip.h / 2, w, h: S.chip.h }, text: { x: xm, y: my + R.size * 0.35, text: f.chip } };
      }
      return flow;
    });
    // 去った人の帯が無い図は、落ちる先と去った数の分を空けない
    let bottom = flows.some((f) => f.labels.length > 0) ? leftBottom : top + colH;
    let total: StreamTotal | undefined;
    if (n > 1 && (last[0] ?? 0) > 0) {
      const T = S.total;
      const name = words.total;
      const rate = percent(last[n - 1] ?? 0, last[0] ?? 0);
      const w = textWidth(name, N) + T.gap + textWidth(rate, C) + T.pad * 2;
      const y = bottom + S.totalGap;
      // 札は最後の柱の下に置き、図の右の端を越える時は左へ寄せる。値を書かない最後の段は札の左に番号の丸を置くので、丸の分を左に空ける
      const centre = Math.max(Math.min(X(cx(n - 1)), right - w / 2), P + r * 2 + T.badgeGap + w / 2);
      const chip = { x: centre - w / 2, y, w, h: T.h };
      const middle = y + T.h / 2;
      total = {
        step: lastStep,
        item: (items.at(-1) as ChartRow).id,
        chip,
        name: { x: chip.x + T.pad, y: middle + N.size * 0.35, text: name },
        rate: { x: chip.x + chip.w - T.pad - textWidth(rate, C), y: middle + C.size * 0.35, text: rate },
      };
      right = Math.max(right, chip.x + chip.w);
      bottom = y + T.h;
    }
    const badges: SceneBadge[] = diagram.steps.map((step, s) => {
      const set = step.events.find((e) => e.type === "set");
      const i = set?.type === "set" ? items.findIndex((item) => item.id === set.item) : -1;
      if (i < 0 && s === lastStep && total) return { step: s, x: total.chip.x - S.total.badgeGap - r, y: total.chip.y + S.total.h / 2, color: "slate" };
      return { step: s, x: X(cx(Math.max(0, i))), y: badgeY, color: "slate" };
    });
    const plan: ChartPlan = { shape: "stream", items, values, title: { x: P, y: P, anchor: "start" }, stream: { columns, flows: streamFlows, most, ...(total ? { total } : {}) } };
    return { plan, width: right + P, height: bottom + P, badges: besideSameSpot(badges, () => true, () => true), short };
  };

  // 名前を折っても収まらない時と、去った数が重なる時は、柱の間を広げて並べ直す
  let pitch = Math.max(base, widestLine + S.textGap);
  let two = wraps;
  let placed = arrange(pitch, two);
  for (let tries = 0; tries < 3 && placed.short > 0; tries++) {
    if (two) pitch += placed.short;
    two = true;
    placed = arrange(pitch, two);
  }
  return placed;
}

/** 段 `step` で寄って追う窓に入れる所 (#3636)。段で値を書いた項目の柱と、その前の項目の柱。値を書かない最後の段は残った割合の札 */
export function streamFocus(plan: StreamPlan, diagram: DiagramModel, step: number): Rect[] {
  const ids = (diagram.steps[step]?.events ?? []).flatMap((e) => (e.type === "set" ? [e.item] : []));
  const rects = ids.flatMap((id) => {
    const i = plan.columns.findIndex((c) => c.item === id);
    return i < 0 ? [] : plan.columns.slice(Math.max(0, i - 1), i + 1).map((c) => c.rect);
  });
  if (rects.length === 0 && plan.total?.step === step) rects.push(plan.total.chip);
  return rects;
}

/** ドーナツ。輪を左に、凡例を右に置き、狭い枠では凡例を輪の下に置く */
function donutPlan(items: ChartRow[], values: number[][], options: ChartLayoutOptions): { plan: ChartPlan; width: number; height: number } {
  const P = CHART_LOOK.pad;
  const D = CHART_LOOK.donut;
  const outer = D.r + D.width / 2;
  const nameW = Math.max(0, ...items.map((item) => textWidth(item.name, CHART_TYPE.name)));
  const shareW = textWidth("100%", CHART_TYPE.share);
  const legendW = D.swatch + D.swatchGap + nameW + D.shareGap + shareW;
  const legendH = items.length * D.row;
  const besideW = P + outer * 2 + D.legendGap + legendW + P;
  const stacked = options.width !== undefined && besideW > options.width;
  const width = stacked ? Math.max(P + outer * 2 + P, P + legendW + P) : besideW;
  const ringH = stacked ? outer * 2 : Math.max(outer * 2, legendH);
  const cx = stacked ? width / 2 : P + outer;
  const cy = P + ringH / 2;
  const legendX = stacked ? P : P + outer * 2 + D.legendGap;
  const legendTop = stacked ? P + outer * 2 + D.below : cy - legendH / 2;
  const nameDrop = CHART_TYPE.name.size * D.titleDrop;
  const legend: ChartLegendRow[] = items.map((item, i) => {
    const y = legendTop + D.row * (i + 0.5);
    return {
      item: item.id,
      x: legendX,
      y,
      swatch: { x: legendX, y: y - D.swatch / 2, w: D.swatch, h: D.swatch },
      name: { x: legendX + D.swatch + D.swatchGap, y: y + nameDrop },
      share: { x: legendX + D.swatch + D.swatchGap + nameW + D.shareGap, y: y + nameDrop },
    };
  });
  const arcs = values.map((row) => {
    const total = row.reduce((a, b) => a + b, 0);
    let start = 0;
    return row.map((value) => {
      const sweep = total > 0 ? (value / total) * 360 : 0;
      const arc = { start, sweep };
      start += sweep;
      return arc;
    });
  });
  const height = stacked ? legendTop + legendH + P : P + ringH + P;
  return {
    plan: {
      shape: "donut",
      items,
      values,
      title: { x: cx, y: cy + CHART_TYPE.title.size * D.titleDrop, anchor: "middle" },
      ring: { cx, cy, r: D.r, width: D.width },
      arcs,
      legend,
    },
    width,
    height,
  };
}

/** 横棒。段の番号と段の名前を上の行に、名前と棒と値を宣言した順に下へ並べる */
function barPlan(items: ChartRow[], values: number[][], options: ChartLayoutOptions): { plan: ChartPlan; width: number; height: number } {
  const P = CHART_LOOK.pad;
  const B = CHART_LOOK.bar;
  const r = LOOK.badge.r;
  const nameW = Math.max(0, ...items.map((item) => textWidth(item.name, CHART_TYPE.name)));
  const valueW = Math.max(0, ...values.flat().map((value) => textWidth(String(value), CHART_TYPE.value)));
  const trackX = P + nameW + B.nameGap;
  const rest = trackX + B.valueGap + valueW + P;
  const track = options.width !== undefined && rest + B.track > options.width ? Math.max(B.trackMin, options.width - rest) : B.track;
  const top = P + r * 2 + B.top;
  const drop = CHART_TYPE.name.size * B.textDrop;
  const bars: ChartBarRow[] = items.map((item, i) => {
    const y = top + (B.h + B.gap) * i;
    return { item: item.id, name: textBox(item.name, P, y + B.h / 2 + drop, CHART_TYPE.name), track: { x: trackX, y, w: track, h: B.h } };
  });
  const most = Math.max(0, ...values.flat());
  const lengths = values.map((row) => row.map((value) => (most > 0 ? (value / most) * track : 0)));
  const height = top + (B.h + B.gap) * items.length - B.gap + P;
  return {
    plan: {
      shape: "bar",
      items,
      values,
      title: { x: P + r * 2 + B.titleGap, y: P + r + CHART_TYPE.title.size * B.textDrop, anchor: "start" },
      bars,
      lengths,
    },
    width: rest + track,
    height,
  };
}
