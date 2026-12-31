import { authoredBoxColor, partColor } from "../look/color-role";
import { boxLook, currentDesign } from "../look/design";
/**
 * 置き場所を決めた結果 (場面) の形と、図の種類に依らず使う置き方。
 *
 * 座標は字が原寸の時の px で、左上を (0, 0) にする。線の名前は線の脇から箱を避けて置き、
 * 中身の帯は図の下に横いっぱいに置く。
 */
import type { Family } from "../look/fonts";
import { APART, type ColorKey, LOOK, TYPE } from "../look/values";
import type { Carry, DiagramModel, DiagramEvent, LabelSide } from "../schema";
import { userBlockReader } from "../user-blocks-registry";
import { isCodeText, plainText, valueWidth } from "./code-text";
import { hasWide, textWidth } from "./measure";

export type Point = [number, number];

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SceneBox extends Rect {
  centerChoice?: true;
  id: string;
  name: string;
  sub?: string;
  icon?: string;
  color: ColorKey;
  cx: number;
  cy: number;
  strong?: true;
  centeredStack?: true;
  solidNote?: true;
  /** 状態遷移図で、どの段も辿り着かない状態。点線の箱で脇道の囲みに描く */
  ghost?: boolean;
  /** 運ぶ物の置き場の枠 (#3176)。運ぶ物を出し入れする箱だけが持つ */
  slot?: Rect;
  /** 絵柄の真ん中の x。置き場を持つ箱は、絵柄を左へ寄せて右を置き場にする。無ければ箱の真ん中 */
  iconX?: number;
  /**
   * 名前と下の字と絵柄の行を並べる真ん中の、箱の左上からの位置 (#3520)。形を持つ箱で、中身を形の内側に収めるために箱の真ん中から動かした時だけ持つ。
   * 無ければ箱の真ん中 (`cx`、`cy`) に並べる。箱を動かしても左上からの位置は変わらない
   */
  at?: Point;
  /** 手順の図の判断 (#3561)。箱の四角の 4 つの辺の真ん中を頂点にしたひし形で描く */
  shape?: "diamond";
  /**
   * 名前を折った行 (#3561)。手順の図の判断の問いで、1 行ではひし形が太くなる問いだけが持つ。
   * `dy` は行の基準線の、1 行で書く時の名前の基準線からの下がり。無ければ名前を 1 行で書く
   */
  lines?: { text: string; dy: number }[];
  /** 手順の図で、段で通る本筋に無い箱 (#3561)。今回は通らない道の先なので、縁を点線で描く */
  off?: true;
}

export interface SceneRegion extends Rect {
  panel?: boolean;
  inlineHeading?: boolean;
  noteBelow?: boolean;
  compactHeading?: true;
  headingLineHeight?: number;
  stayLit?: true;
  walls?: Point[][];
  floor?: boolean;
  id: string;
  /** 名前を折り返した行 */
  lines: string[];
  note?: string;
  icon?: string;
  color: ColorKey;
  /** 名前と印が占める所 */
  header: Rect;
}

/** 線。`step` と `event` は原本の `steps[step].events[event]` を指す。 */
export interface SceneEdge {
  step: number;
  event: number;
  from: string;
  to: string;
  points: Point[];
  /** Shared orthogonal links can be split into drawable parts. */
  sections?: Point[][];
  /** Optional physical ports when a link represents a move between enclosing panels. */
  docks?: readonly SceneBox[];
  /** 線の端の印を図の種類の側が描く。止めた絵では線も種類の側が描く */
  ownTip?: true;
  revealWeight?: number;
  dashed?: true;
  async?: true;
  stageFrom?: string;
  stageTo?: string;
  color: ColorKey;
  carry: Carry;
  /** 着いた運ぶ物が留まる点。無ければ線の終わり */
  settle?: Point;
  /** 走り出す前に運ぶ物が待つ点 (#3176)。運ぶ物はここから線の始まりへ出て線を走る。無ければ線の始まり */
  wait?: Point;
  /** 線を起こした操作の番号 (#3720)。時系列図の線だけが持ち、描いた線が `data-op` で持つ */
  op?: number;
  /** 線の太さ (px)。お金の矢印のように呼び出しより太い線だけが持つ (Tracelyth #86) */
  width?: number;
}

export interface SceneLabel extends Rect {
  step: number;
  event: number;
  text: string;
  family: Family;
  color: ColorKey;
  centered?: true;
  numbered?: true;
  /** 字の大きさ。無ければ札の決まりの大きさ */
  size?: number;
  side?: "above" | "below" | "left" | "right";
  captionGap?: number;
  wrappedText?: string[];
  /** 同じ線の同じ名前を次に置く段 (状態遷移図、#3184)。その段が始まると、薄く残した名前を消す */
  until?: number;
}

/** 状態遷移図の、最初の段より前に書いてどの段にも出ない線。点線で描き、運ぶ物を走らせない */
export interface ScenePath {
  from: string;
  to: string;
  points: Point[];
  label?: Rect & { text: string; family: Family; color?: ColorKey; size?: number };
}

/** 状態遷移図の始まりと終わりの印。`ghost` は脇道の中の終わりの印 */
export interface SceneEnd {
  kind: "start" | "finish";
  x: number;
  y: number;
  r: number;
  ghost: boolean;
  captionBelow?: true;
  /** 印の右に添える字 */
  text: string;
  /** 終わりの印へ線を引く状態 */
  box?: string;
}

/** 状態遷移図の脇道の囲み。`title` と `notes` は囲みの左上に置く字 */
export interface SceneSide extends Rect {
  title: string;
  /** 囲みの名前の下に 1 行ずつ置く添え書き */
  notes: string[];
}

/** 時系列図の箱の中の処理。生存線の上に札で出す。 */
export interface SceneAction extends Rect {
  step: number;
  event: number;
  box: string;
  text: string;
  color: ColorKey;
}

export interface SceneBadge {
  step: number;
  x: number;
  y: number;
  color: ColorKey;
  /** 同じ所に次に番号を置く段 (#3184)。その段が始まると、この番号を消して数字を入れ替える。無ければ最後まで残る */
  until?: number;
  /**
   * 同じ所で後の段の番号と数字を入れ替えるのが作りどおりの番号 (#3525)。同じ線を何度も通る段の番号 (#3184) と、列の図の右上で段を数える番号が持つ。
   * `dragon check --layout` は、同じ所で入れ替わる番号のうち、これを持たない番号を、前の番号を隠す崩れに数える
   */
  shared?: boolean;
}

export interface SceneLifeline {
  /** 言葉が上に載る所。上端と下端の組で、線はここを空けて引く */
  gaps?: [number, number][];
  pen?: { ink: string; width: number };
  id: string;
  x: number;
  y1: number;
  y2: number;
}

export interface SceneField {
  name: string;
  x: number;
  y: number;
  w: number;
  /** 時間軸の図の物差しの欄 (#3165)。`line` の割合の所に線を引き、線の字 `text` を添える。棒は `x` から幅 `w` */
  meter?: { line: number; text: string; x: number; w: number };
}

/** 状態遷移図の帯の最後の欄。段が辿り着く順に状態を点で並べ、着いた状態を塗る (#3171) */
export interface SceneTrail {
  title: string;
  states: { box: string; color: ColorKey }[];
  x: number;
  y: number;
  w: number;
}

export interface SceneStrip extends Rect {
  title: string;
  fields: SceneField[];
  trail?: SceneTrail;
}

export interface Layout {
  /** Complete authored rows with seats for boxes left to the layout. */
  placementRows?: { cells: string[] }[];
  /** The layout has already applied the authored grid. Keep applying the other directives. */
  placedRows?: true;
  positionAuthoredCaptions?: true;
  placementCaptionConflicts?: (Pick<SceneLabel, "step" | "event" | "w" | "h"> & {
    obstacle: string;
  })[];
  placementInspection?: {
    boxes: (Rect & { id: string })[];
    edges: Pick<SceneEdge, "from" | "to" | "step" | "event" | "points">[];
    labels: Pick<SceneLabel, "x" | "y" | "w" | "h" | "text" | "step" | "event">[];
  };
  wireLegend?: {
    label: string;
    dashed?: true;
    color?: ColorKey;
    width?: number;
    /** 線の端に付く、つながる数の印 */
    end?: "one" | "many";
    /** 線の代わりに、この色で塗った箱を見本に出す */
    swatch?: ColorKey | "sand" | "paper";
    /** 見本を棒と同じ斜線と墨の縁で描く */
    hatched?: true;
    /** Heat-map swatch intensity in percent. */
    depth?: number;
    pattern?: import("../blocks/chart-item/block").FillPattern;
  }[];
  presentation?: import("../blocks/box/operation").OperationLayout;
  artworkTop?: number;
  headingRise?: number;
  readerTypography?: true;
  fitReceiptsOnPaper?: true;
  receipts?: import("../blocks/strip/receipts").Receipt[];
  imageNumbers?: import("../blocks/step/image-number").ImageNumber[];
  revealContacts?: readonly SceneEdge[];
  reveal?: "parallel" | "serial" | "ordered";
  revealLimit?: number;
  revealHold?: number;
  revealMaxMove?: number;
  ownLinks?: true;
  choiceColumns?: boolean;
  compact?: true;
  settledStrip?: true;
  inlineValues?: true;
  replayReveal?: Layout["reveal"];
  replayShortSteps?: number[];
  fixedWires?: true;
  kind: DiagramModel["kind"];
  width: number;
  height: number;
  regions: SceneRegion[];
  boxes: SceneBox[];
  lifelines: SceneLifeline[];
  edges: SceneEdge[];
  labels: SceneLabel[];
  actions: SceneAction[];
  badges: SceneBadge[];
  strip?: SceneStrip;
  /** 状態遷移図の通らない道。他の図の種類では空 */
  paths: ScenePath[];
  /** 状態遷移図の始まりと終わりの印。他の図の種類では空 */
  ends: SceneEnd[];
  /** 状態遷移図の脇道の囲み。通らない状態が無ければ無い */
  side?: SceneSide;
  /** 箱の説明を押すと出る札で見せる図 (#3877) の、札を持つ箱の印と札の中身。札で見せない図と、`note` を持つ箱の無い図は持たない */
  noteCards?: SceneNote[];
  /** 場面を並べて見せる図 (#3878) の、1 つの場面の印。並べる見せ方の場面の図だけが持つ */
  scene?: SceneMark;
}

/**
 * 並べる見せ方の場面の図 (#3878) の印。線は段が済んでも灰にせず、共通の段の線を灰色、場面の段の線を場面の色 (`color`) のまま残す。
 * 場面が 2 つ以上の時は、分かれる所の箱の左に縦の点線 (`fork`) を引く
 */
export interface SceneMark {
  /** 場面の色 */
  color: ColorKey;
  /** 全ての場面に共通の段の数 */
  common: number;
  /** 場面が分かれる箱か帯の上の縁に掛ける札 (#4019)。札の四角と字と、札が付く箱 */
  badge?: { x: number; y: number; w: number; h: number; text: string; box: string };
}

/** 札で見せる図の、札を持つ箱 1 つの印と札の中身 (#3877) */
export interface SceneNote {
  /** 箱の名札 */
  box: string;
  /** 札の上に小さく書く箱の名前 */
  name: string;
  /** 札の本文。箱の `note` の全文 */
  text: string;
  /** 札の下の灰色の帯の例。箱に `example` を書いた時だけ持つ */
  example?: string;
  /** 箱の右上の内側に描く印の丸の真ん中 */
  x: number;
  y: number;
  /** 目盛りの札 (#3896) の内訳。目盛りの札だけが持ち、`box` は目盛りの札の名札、`name` は目盛りの名前、`text` は空 */
  gauge?: GaugeNote;
}

/**
 * 目盛りを押すと出る内訳の札 (#3896) の中身。字は並べ方が描く言葉で作っておき、札を作る処理は並べるだけにする。
 * `limit` は見出しの「上限 100 USDC」の字で、上限を書かない目盛りは持たない。`color` は目盛りの色。
 * `bar` は行の棒の置き場の幅に対する、上限までの棒の地の幅 (%) で、上限を書かない目盛りは持たない
 */
export interface GaugeNote {
  color: ColorKey;
  limit?: string;
  bar?: number;
  rows: GaugeNoteRow[];
}

/**
 * 内訳の札の 1 行。目盛りに `set` を書いた段 1 つ分。`step` は段の番号 (0 から)、`title` は段の名前、`delta` は増えた量の字、`value` はその時の値の字。
 * `split` は予約を持つ段の確定と予約の字、`over` は上限を超えた段。`fill` と `held` と `beyond` は上限までの棒の地に対する、確定の塗りと、総量までの淡い塗りと、
 * 上限を超えた分の長さ (%) で、上限を書かない目盛りの行は持たない
 */
export interface GaugeNoteRow {
  step: number;
  title: string;
  delta: string;
  value: string;
  split?: readonly [string, string];
  over: boolean;
  fill?: number;
  held?: number;
  beyond?: number;
}

export type EdgeEvent = Extract<DiagramEvent, { type: "edge" }>;

/** 段と線の位置を添えた線の並び。段の順、段の中は起きる順。 */
export function edgesOf(diagram: DiagramModel): { step: number; event: number; edge: EdgeEvent }[] {
  return diagram.steps.flatMap((step, s) =>
    step.events.flatMap((event, e) =>
      event.type === "edge" ? [{ step: s, event: e, edge: event }] : [],
    ),
  );
}

/** 箱の色。書いていなければ区画の色、区画も無ければ並んだ順に分類の色を配る。 */
export function boxColors(diagram: DiagramModel, part?: string): Map<string, ColorKey> {
  const regions = regionColors(diagram);
  const colors = new Map<string, ColorKey>();
  diagram.boxes.forEach((box, i) => {
    const fromRegion = box.region === undefined ? undefined : regions.get(box.region);
    colors.set(
      box.id,
      partColor(
        diagram,
        authoredBoxColor(box) ?? (currentDesign().surface ? undefined : fromRegion),
        i,
        part,
      ),
    );
  });
  return colors;
}

export function regionColors(diagram: DiagramModel): Map<string, ColorKey> {
  const colors = new Map<string, ColorKey>();
  (diagram.regions ?? []).forEach((region, i) =>
    colors.set(region.id, partColor(diagram, region.color, i)),
  );
  return colors;
}

/** 線の色。硬貨を運ぶ線は硬貨の色、それ以外は送る側の箱の色。 */
export const edgeColor = (edge: EdgeEvent, colors: Map<string, ColorKey>): ColorKey =>
  currentDesign().surface
    ? "slate"
    : edge.carry.kind === "coin"
      ? "coin"
      : (colors.get(edge.from) ?? "slate");

/** 箱の幅。名前、下の小さな字、書き換わる字、中で出す処理のどれもが収まる幅。 */
export function boxWidth(diagram: DiagramModel, id: string, withActions: boolean): number {
  const box = diagram.boxes.find((b) => b.id === id);
  if (!box) return boxLook().minW;
  const lines = [textWidth(box.name, TYPE.boxName), textWidth(box.sub ?? "", TYPE.boxSub)];
  for (const step of diagram.steps) {
    for (const event of step.events) {
      if (event.type === "swap" && event.box === id) lines.push(textWidth(event.text, TYPE.boxSubStrong));
      if (withActions && event.type === "action" && event.box === id) lines.push(textWidth(event.label, TYPE.boxSubStrong));
    }
  }
  return Math.max(boxLook().minW, Math.max(...lines) + boxLook().padX * 2);
}

/** 箱の大きさと、名前と下の字と絵柄の行を並べる真ん中の、箱の左上からの位置。真ん中が箱の真ん中のままなら `at` を持たない。箱にそのまま広げて使う */
export interface BoxFit {
  w: number;
  h: number;
  at?: Point;
}

/**
 * 形を持つ箱の大きさ (#3520)。名前と下の字と絵柄の行が幅 `w`、箱の高さの形の内に収まらない時は、収まるまで箱を大きくする。
 * 形を持たない箱と、形を測る処理 (`BoxShapes`) をまだ読んでいない時は、幅 `w` と箱の高さを返す。
 * `rooms` は運ぶ物の置き場を絵柄の行に並べる図の種類だけが渡す
 */
export const shapedSize = (
  diagram: DiagramModel,
  id: string,
  w: number,
  withActions: boolean,
  rooms?: Map<string, SlotRoom>,
): BoxFit =>
  userBlockReader()?.shapes.fit(diagram, id, w, withActions, rooms) ?? { w, h: boxLook().h };

/** 箱の名前と下の字と絵柄の行を並べる真ん中。形の内側へ動かした箱 (`at`) はその位置で、ほかは箱の真ん中 */
export const contentCenter = (box: SceneBox): Point =>
  box.at ? [box.x + box.at[0], box.y + box.at[1]] : [box.cx, box.cy];

/** 運ぶ物の半分の幅と高さ */
export function carrierHalf(carry: Carry): Point {
  const C = LOOK.carrier;
  if (carry.kind === "tag") return [(textWidth(carry.text, hasWide(carry.text) ? TYPE.carrierJa : TYPE.carrier) + C.tagPadX * 2) / 2, C.tagH / 2];
  if (carry.kind === "coin") return [C.coinR, C.coinR];
  return [C.envW / 2, C.envH / 2];
}

/**
 * 線の運ぶ物が留まる所 (着いた先と走り出しを待つ所) の四角 (#3515)。何も運ばない線は持たない。
 * 端に置いた箱や印の外側に留まる物も図の枠の中に収まるよう、並べ方が図の幅と高さを決める時に数える
 */
export function carrierSeats(edges: SceneEdge[]): Rect[] {
  return edges.flatMap((edge) => {
    if (edge.carry.kind === "none") return [];
    const [hx, hy] = carrierHalf(edge.carry);
    return [edge.settle, edge.wait].flatMap((p) =>
      p ? [{ x: p[0] - hx, y: p[1] - hy, w: hx * 2, h: hy * 2 }] : [],
    );
  });
}

/**
 * 置き場の中身の幅 (#3176)。主役の運ぶ物 (封筒と札) と硬貨は別々に動き、同じ箱に同時に留まることがあるので、
 * 両方が出入りする箱は主役を左、硬貨を右に並べる。それぞれの幅は、その箱を出入りする物の最も広い幅
 */
export interface SlotRoom {
  main: number;
  coin: number;
}

export const roomWidth = (room: SlotRoom): number => room.main + room.coin + (room.main > 0 && room.coin > 0 ? LOOK.slot.spread : 0);

/** 運ぶ物を出し入れする箱ごとの置き場の中身の幅。何も運ばない線だけの箱は持たない */
export function slotRooms(diagram: DiagramModel): Map<string, SlotRoom> {
  const rooms = new Map<string, SlotRoom>();
  const ids = new Set(diagram.boxes.map((b) => b.id));
  for (const step of diagram.steps) {
    for (const event of step.events) {
      if (event.type !== "edge" || event.carry.kind === "none") continue;
      const who = event.carry.kind === "coin" ? "coin" : "main";
      const w = carrierHalf(event.carry)[0] * 2;
      for (const id of [event.from, event.to]) {
        if (!ids.has(id)) continue;
        const room = rooms.get(id) ?? { main: 0, coin: 0 };
        room[who] = Math.max(room[who], w);
        rooms.set(id, room);
      }
    }
  }
  return rooms;
}

/**
 * 置き場を持つ箱の幅。絵柄と枠を並べた幅の左に箱の余白を、右に `right` を空ける。
 * 状態遷移図は右上の済んだ印を避けるため `right` を広く取る。両脇を同じだけ広げないのは、図が広がって読める大きさで収まらなくなるため
 */
export function slotBoxWidth(room: SlotRoom | undefined, icon: boolean, right: number): number {
  if (!room) return 0;
  const roomW = roomWidth(room) + LOOK.slot.pad * 2;
  const extra = currentDesign().surface && icon ? roomW + right - boxLook().padX : 0;
  return (icon ? boxLook().icon + LOOK.slot.gap : 0) + roomW + boxLook().padX + right + extra;
}

/**
 * 箱の絵柄の行に、絵柄と置き場の枠を並べる。絵柄を持たない箱は枠だけを置く。
 * 並びは真ん中に置き、右に `right` を空けられない時だけ、空けられる所まで左へ寄せる。
 * 中身を形の内側へ動かした箱 (`at`) は、形の内に収まるよう測った真ん中にそのまま置く (#3520)
 */
export function placeSlot(
  box: SceneBox,
  room: SlotRoom | undefined,
  right: number = boxLook().padX,
): void {
  if (!room) return;
  const B = boxLook();
  const S = LOOK.slot;
  const w = roomWidth(room) + S.pad * 2;
  const lead = box.icon ? B.icon + S.gap : 0;
  const [cx, cy] = contentCenter(box);
  const shaped = box.at || userBlockReader()?.shapes.outline(box.id, box);
  const left = shaped
    ? cx - (lead + w) / 2
    : currentDesign().surface && box.icon
      ? cx - B.icon / 2
      : Math.max(box.x + B.padX, Math.min(cx - (lead + w) / 2, box.x + box.w - right - (lead + w)));
  if (box.icon) box.iconX = left + B.icon / 2;
  box.slot = { x: left + lead, y: cy + B.iconY - S.h / 2, w, h: S.h };
}

/**
 * 箱を出入りする運ぶ物を、箱の置き場に座らせる。着いた物は着いた箱の置き場に留まり (`settle`)、
 * 走り出す前の物は出る箱の置き場で待つ (`wait`)。主役は枠の左の区画、硬貨は右の区画の真ん中に置く
 */
export function seatCarriers(edges: SceneEdge[], boxes: Map<string, SceneBox>, rooms: Map<string, SlotRoom>): void {
  const S = LOOK.slot;
  const seat = (id: string, carry: Carry): Point | undefined => {
    const box = boxes.get(id);
    const room = rooms.get(id);
    if (!box?.slot || !room) return undefined;
    const inner = box.slot.x + S.pad;
    const y = box.slot.y + box.slot.h / 2;
    if (room.main > 0 && room.coin > 0) return carry.kind === "coin" ? [inner + room.main + S.spread + room.coin / 2, y] : [inner + room.main / 2, y];
    return [box.slot.x + box.slot.w / 2, y];
  };
  for (const edge of edges) {
    if (edge.carry.kind === "none") continue;
    const settle = seat(edge.to, edge.carry);
    const wait = seat(edge.from, edge.carry);
    if (settle) edge.settle = settle;
    if (wait) edge.wait = wait;
  }
}

/** 四角を全部囲む四角。 */
export function unionRect(rects: Rect[]): Rect {
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return {
    x,
    y,
    w: Math.max(...rects.map((r) => r.x + r.w)) - x,
    h: Math.max(...rects.map((r) => r.y + r.h)) - y,
  };
}

/** 2 つの四角の隙間。重なる時は負。縦か横のどちらかで離れていれば、その離れ方の大きい方。 */
export function gapBetween(a: Rect, b: Rect): number {
  const dx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
  const dy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
  return Math.max(dx, dy);
}

/**
 * 折れ線が四角の内側を通るか (#3175)。四角を縁から `inset` だけ内へ縮めて見る。負の `inset` は四角を広げる。
 * 区間ごとに、四角の左右と上下の境で区間を切り詰め (Liang-Barsky の切り取り)、残りが在れば通る
 */
export function crossesRect(points: Point[], rect: Rect, inset = 0): boolean {
  const x0 = rect.x + inset;
  const y0 = rect.y + inset;
  const x1 = rect.x + rect.w - inset;
  const y1 = rect.y + rect.h - inset;
  if (x1 <= x0 || y1 <= y0) return false;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1] as Point;
    const [bx, by] = points[i] as Point;
    const dx = bx - ax;
    const dy = by - ay;
    if (dy === 0) {
      if (ay > y0 && ay < y1 && Math.max(ax, bx) > x0 && Math.min(ax, bx) < x1) return true;
      continue;
    }
    if (dx === 0) {
      if (ax > x0 && ax < x1 && Math.max(ay, by) > y0 && Math.min(ay, by) < y1) return true;
      continue;
    }
    let lo = 0;
    let hi = 1;
    const cut = (p: number, q: number): boolean => {
      if (p === 0) return q > 0;
      const r = q / p;
      if (p < 0) lo = Math.max(lo, r);
      else hi = Math.min(hi, r);
      return lo < hi;
    };
    if (cut(-dx, ax - x0) && cut(dx, x1 - ax) && cut(-dy, ay - y0) && cut(dy, y1 - ay)) return true;
  }
  return false;
}

/** 点から四角までの距離。四角の内の点は 0 */
export function distanceToRect([px, py]: Point, r: Rect): number {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
  const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
  return Math.hypot(dx, dy);
}

/** 点から線分 a-b までの距離 */
export function distanceToSegment([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / length));
  return Math.hypot(ax + t * dx - px, ay + t * dy - py);
}

/** 札の四角から折れ線までの距離。線が四角を通れば 0、通らなければ線の点から四角までと、四角の角から線の区間までの最小 */
export function lineGap(points: Point[], r: Rect): number {
  if (crossesRect(points, r)) return 0;
  const corners: Point[] = [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x, r.y + r.h],
    [r.x + r.w, r.y + r.h],
  ];
  return Math.min(
    ...points.map((p) => distanceToRect(p, r)),
    ...points.slice(1).flatMap((b, k) => corners.map((c) => distanceToSegment(c, points[k] as Point, b))),
  );
}

/** 折れ線のうち一番長い区間。 */
export function longest(points: Point[]): { a: Point; b: Point; vertical: boolean } {
  let best = { a: points[0] as Point, b: (points[1] ?? points[0]) as Point, length: -1 };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as Point;
    const b = points[i] as Point;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length > best.length) best = { a, b, length };
  }
  return { a: best.a, b: best.b, vertical: Math.abs(best.b[0] - best.a[0]) < Math.abs(best.b[1] - best.a[1]) };
}

/** 折れ線の長さと、始まりから `distance` 進んだ点。 */
export function along(points: Point[], distance: number): Point {
  let left = distance;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as Point;
    const b = points[i] as Point;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= length && length > 0) return [a[0] + ((b[0] - a[0]) * left) / length, a[1] + ((b[1] - a[1]) * left) / length];
    left -= length;
  }
  return points[points.length - 1] as Point;
}

export function pathLength(points: Point[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as Point;
    const b = points[i] as Point;
    sum += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return sum;
}

/**
 * 同じ箱へ戻る輪 (状態遷移図 #3163、構成図 #3186)。箱の下端の右から出て、下へ膨らむ弧を描いて左から箱へ戻る。
 * 運ぶ物が弧の上を走れるよう、点で区切る。大きさは状態遷移図の値 (`LOOK.state.loop`) を 2 つの図で分け合う
 */
export function loopUnder(box: { cx: number; y: number; h: number }): Point[] {
  const { w, h, samples } = LOOK.state.loop;
  const bottom = box.y + box.h;
  const p0: Point = [box.cx + w / 2, bottom];
  const c1: Point = [box.cx + (w * 3) / 4, bottom + (h * 4) / 3];
  const c2: Point = [box.cx - (w * 3) / 4, bottom + (h * 4) / 3];
  const p3: Point = [box.cx - w / 2, bottom + LOOK.edge.inset];
  return Array.from({ length: samples + 1 }, (_, k): Point => {
    const t = k / samples;
    const u = 1 - t;
    const at = (i: 0 | 1): number => u * u * u * p0[i] + 3 * u * u * t * c1[i] + 3 * u * t * t * c2[i] + t * t * t * p3[i];
    return [at(0), at(1)];
  });
}

/** 輪の段の番号の点。弧に重ねず弧の右に置き、高さは弧の上端から深さの `LOOK.state.loop.badgeAt` の所 */
export function loopBadge(points: Point[]): Point {
  const right = Math.max(...points.map(([px]) => px));
  const top = (points[0] as Point)[1];
  const deep = Math.max(...points.map(([, py]) => py));
  return [right + LOOK.badge.r + LOOK.badge.inset, top + (deep - top) * LOOK.state.loop.badgeAt];
}

/** 輪の名前を探し始める札の左上。幅 `w` の札を輪の真下の真ん中に置く */
export function loopLabelBase(points: Point[], w: number): { x: number; y: number } {
  return { x: (points[0]?.[0] ?? 0) - LOOK.state.loop.w / 2 - w / 2, y: Math.max(...points.map(([, y]) => y)) + LOOK.label.soft };
}

/** 輪と、その下に置く名前の札が、箱の下に要る高さ (#3186) */
export const LOOP_ROOM = LOOK.state.loop.h + LOOK.label.soft * 2 + LOOK.label.h;

/**
 * 囲みと列と帯の枠線の、横の線の高さ (#3525)。囲みと列と帯は図の横幅いっぱいに引くので、図の中の番号が掛かりうるのは上と下の線だけ。
 * 枠線は四角を 0.5px 内へ縮めて描く (`band` と `strip`)
 */
export const frameLines = (frames: Rect[]): number[] => frames.flatMap((f) => [f.y + 0.5, f.y + f.h - 0.5]);

/**
 * 中心の高さ `y` の段の番号の丸が、枠線 (高さ `lines` の横の線、太さ 1px) に掛かるか (#3525)。
 * 丸と線の間に 1px を空けない所も掛かるとみなし、`dragon check --layout` が枠線に乗る番号に数える所から離す
 */
export const onFrameLine = (y: number, lines: number[]): boolean => lines.some((line) => Math.abs(y - line) < LOOK.badge.r + 1.5);

/**
 * 段の番号を置く点。線の始まりから少し進んだ所。`LOOK.badge.short` より短い線も始まりに置き、出る箱の縁から番号の半径と 1px だけ進める。
 * 中ほどに置くと、往復する 2 本の短い線で 2 つの番号が同じ高さに並んで重なるため (#3189)。
 * 先に置いた番号 (`taken`) に近い時は、線に沿って進めて前の番号を避ける (#3175)。
 * 近いかは崩れの検査と同じ値で決め、丸の縁どうしの間が `APART.badge` より狭い所に置かない (#3521)。
 * 囲みと列と帯の枠線 (`frames` の高さの線) に掛かる時も線に沿って進め、矢じりに掛かる手前で止める (#3525)。
 * 進めても枠線を避けられない時は線の始まりへ戻し、線を出す箱の縁に丸が掛かってよい。囲みの間を通る短い線は、線のどこに置いても枠線に掛かるため。
 * 戻した所がほかの線 (`lines`) に掛かる時は戻さない。同じ箱の同じ辺から出る線の始まりは近く、戻すと後の線の番号の置き場を塞ぐ。
 * 戻せない時は、枠線に掛かる所でも前の番号を避ける所に置く。番号どうしの重なりは片方の数を読めなくするため。
 * 線の上で避けきれない時は線の脇へずらし、ずらす向きはほかの線 (`lines`) に乗らない側にする (#3189)
 */
export function badgeOnPath(points: Point[], taken: Point[] = [], lines: Point[][] = [], frames: number[] = []): Point {
  const length = pathLength(points);
  const first = length < LOOK.badge.short ? Math.min(LOOK.badge.r + 1, length / 2) : LOOK.badge.along;
  const clear = (p: Point): boolean => taken.every(([x, y]) => Math.hypot(p[0] - x, p[1] - y) >= LOOK.badge.r * 2 + APART.badge);
  const tip = length - LOOK.badge.r - LOOK.edge.arrow;
  let crossed = false;
  for (let d = first; d <= length; d += 1) {
    const p = along(points, d);
    if (!clear(p)) continue;
    if (crossed && d > tip) break;
    if (!onFrameLine(p[1], frames)) return p;
    crossed = true;
  }
  for (let d = first - 1; crossed && d >= 0; d -= 1) {
    const p = along(points, d);
    if (clear(p) && !onFrameLine(p[1], frames) && lines.every((line) => !crossesRect(line, badgeRect(p), 0))) return p;
  }
  // 枠線を避けられない時は、枠線に掛かっても前の番号を避ける
  if (crossed)
    for (let d = first; d <= length; d += 1) {
      const p = along(points, d);
      if (clear(p)) return p;
    }
  // 線の上で避けきれない番号は、線の向きと直角に脇へずらす。前の番号から離れていて、ほかの線にも掛からない所のうち、線に一番近い所に置く。
  // 脇も線の始まりから順に探す。始まりの脇だけを見ると、往復する線の間を別の線が通る所で空きが無く、前の番号の上に置いてしまうため (#3521)。
  // ほかの線は先に矢じりの幅だけ太らせて避け、それで空きが無い時だけ線そのものを避ける (矢じりに少し掛かっても、番号どうしを近づけるよりよい)
  for (const margin of [LOOK.edge.arrowHalf, 0]) {
    for (let d = first; d <= length; d += 1) {
      const [px, py] = along(points, d);
      // 線の向きは前後1pxの点から取る。`along` は線の終わりより先を終わりの点にし、始まりより前を始まりの区間の延長にする
      const [ax, ay] = along(points, d - 1);
      const [bx, by] = along(points, d + 1);
      const n = Math.hypot(bx - ax, by - ay);
      for (let s = 1; s <= LOOK.badge.r * 2 + LOOK.badge.inset; s++) {
        for (const sign of [1, -1]) {
          const c: Point = [px - ((by - ay) / n) * s * sign, py + ((bx - ax) / n) * s * sign];
          if (clear(c) && lines.every((line) => !crossesRect(line, badgeRect(c), -margin))) return c;
        }
      }
    }
  }
  return along(points, first);
}

/** 引いた線の形を表す鍵。同じ 2 つの箱を結んでも、時系列図の別の行のように形が違えば別の線 (#3184) */
export const lineKey = (edge: SceneEdge): string => edge.points.map(([x, y]) => `${Math.round(x * 10)},${Math.round(y * 10)}`).join(" ");

/**
 * 線 `back` が線 `edge` の帰りの線か。帰りの線は、逆向きの線を逆に辿った道と同じ道を通る線 (#3521)。
 * 矢じりの側の端は箱から `LOOK.edge.inset` だけ離すので、その分の違いは同じとみなす。
 * 同じ箱へ戻る輪は、逆に辿ると始まりと終わりが箱の幅だけ離れるので、自分とも組にならない
 */
export const backOf = (edge: SceneEdge, back: SceneEdge): boolean =>
  back.from === edge.to &&
  back.to === edge.from &&
  back.points.length === edge.points.length &&
  [...back.points].reverse().every(([x, y], i) => Math.hypot(x - (edge.points[i] as Point)[0], y - (edge.points[i] as Point)[1]) <= LOOK.edge.inset + 0.5);

/** 線を引いた段の、書き手が書いた名前の側 (`side`)。`pullApart` に渡す */
export const askedSide =
  (diagram: DiagramModel) =>
  (e: SceneEdge): LabelSide | undefined => {
    const source = diagram.steps[e.step]?.events[e.event];
    return source?.type === "edge" ? source.labelSide : undefined;
  };

/**
 * 同じ2つの箱を行きと帰りで結び、同じ道を逆に通る線を、左右に離して引く (#3175、#3521)。構成図と状態遷移図と手順の図と木の図が使う。
 * 2本の線の真ん中どうしの間は、崩れの検査が並んだ線に求める間 (`APART.line`) に光った線の太さを足した値にする。
 * 2本の線の縁どうしの間も、検査の下限を下回らない。
 * 縦寄りの区間は横へ、横寄りの区間は縦へずらす。書き手が名前の側 (`asked`) を書いた線はその側へ、相手の線を反対の側へずらす (#3607)。
 * 側を書いた線が無い組と、2本とも同じ側を書いた組は、名前の早い箱から出る線を右か下へ、もう一方を左か上へずらす。
 * 曲がり目は縦と横の両方へずらす。
 * 返す表は、ずらした線ごとに名前を置く側 (一番長い区間でずらした側) を持つ。
 * もう一方の線の側に名前を置くと、どちらの線の名前か取り違えるため
 */
export function pullApart(
  edges: SceneEdge[],
  asked: (e: SceneEdge) => LabelSide | undefined,
): Map<SceneEdge, LabelSide> {
  const sides = new Map<SceneEdge, LabelSide>();
  // 組は先に全て見つけてからずらす。ずらしながら探すと、ずらした線と組の相手が同じ道でなくなる
  const paired = edges.filter((e) => e.points[1] !== undefined && edges.some((o) => backOf(e, o)));
  /** 書き手が書いた側へずらす向き。右か下は 1、左か上は -1、書いていないか線の向きに合わない側は 0 */
  const want = (e: SceneEdge): number => {
    const side = asked(e);
    const vertical = longest(e.points).vertical;
    return side === (vertical ? "right" : "below")
      ? 1
      : side === (vertical ? "left" : "above")
        ? -1
        : 0;
  };
  const signs = new Map(
    paired.map((e): [SceneEdge, number] => {
      const back = paired.find((o) => backOf(e, o));
      const [mine, theirs] = [want(e), back ? want(back) : 0];
      if (mine !== theirs) return [e, mine !== 0 ? mine : -theirs];
      return [e, e.from < e.to ? 1 : -1];
    }),
  );
  for (const edge of paired) {
    const d = ((signs.get(edge) as number) * (APART.line + LOOK.stroke.edgeOn)) / 2;
    const points = edge.points;
    // 区間ごとに横寄りか。横寄りの区間は縦へ、縦寄りの区間は横へずらす
    const flat = points.slice(1).map(([x, y], k) => Math.abs(y - (points[k] as Point)[1]) < Math.abs(x - (points[k] as Point)[0]));
    edge.points = points.map(([x, y], i) => [flat[i - 1] === false || flat[i] === false ? x + d : x, flat[i - 1] || flat[i] ? y + d : y]);
    sides.set(edge, longest(edge.points).vertical ? (d > 0 ? "right" : "left") : d > 0 ? "below" : "above");
  }
  return sides;
}

/**
 * 線を持つ段の番号の点 (#3175)。段の最初の線の上に `at` で置き、別の線の番号に重なる時は線に沿ってずらす。
 * 同じ線を前の段が通っていれば、前の段の番号と同じ所に置く。前の番号は後の段が始まると消え、数字が入れ替わる (#3184)。
 * 番号は線だけで決まるので、線の名前を置く前に求め、名前が同じ時刻に見える番号を避けられるようにする。
 * `at` には、形の違うほかの線 (段の前に点線で見えている線も含む) を渡し、脇へずらす番号がそれらに乗らないようにする (#3189)
 */
export function lineBadges(
  edges: SceneEdge[],
  steps: number,
  at: (edge: SceneEdge, taken: Point[], lines: Point[][]) => Point = (edge, taken, lines) => badgeOnPath(edge.points, taken, lines),
): Map<number, { point: Point; edge: SceneEdge }> {
  const out = new Map<number, { point: Point; edge: SceneEdge }>();
  const taken: Point[] = [];
  const placed = new Map<string, Point>();
  for (let s = 0; s < steps; s++) {
    const edge = edges.find((e) => e.step === s && e.points.length > 0);
    if (!edge) continue;
    const key = lineKey(edge);
    const before = placed.get(key);
    if (before) {
      out.set(s, { point: before, edge });
      continue;
    }
    const lines = edges.filter((e) => e.points.length > 1 && lineKey(e) !== key).map((e) => e.points);
    const point = at(edge, taken, lines);
    taken.push(point);
    placed.set(key, point);
    out.set(s, { point, edge });
  }
  return out;
}

/** 前の段の番号と同じ所に来た番号をずらす長さ (#3525)。丸と丸の間を崩れの検査の下限 (`APART.badge`) より半 px 広く空け、`dragon check --layout` が近すぎる番号に数えない */
const BESIDE = LOOK.badge.r * 2 + APART.badge + 0.5;

/**
 * 前の段の番号と同じ所に来た段の番号を、前の番号の脇に並べる (#3525)。
 * 線の無い段が同じ箱か点か帯を続けて書き換える段と、何も起きない段は、番号を置く所が前の段の番号と同じになる。
 * 同じ所で入れ替えると (#3184)、前の段で何が起きたかを後の段で読めない。
 * 右、下、左、上の順に `BESIDE` ずつ離した所を探し、ほかの番号から `BESIDE` 離れていて、`blocked` が断らない最初の所に置く。
 * 同じ線を何度も通る段のように、入れ替えるのが作りどおりの組 (`shares`) は、前の番号に `until` と `shared` を付けて同じ所で入れ替える。
 * 4 つ分離しても空かない時だけ、前の番号を消して入れ替える。`dragon check --layout` はこれを前の番号を隠す崩れとして知らせる
 */
export function besideSameSpot(badges: SceneBadge[], blocked: (p: Point) => boolean = () => false, shares: (before: SceneBadge, after: SceneBadge) => boolean = () => false): SceneBadge[] {
  const out: SceneBadge[] = [];
  const within = (p: Point, b: SceneBadge, d: number): boolean => Math.hypot(p[0] - b.x, p[1] - b.y) < d;
  const swap = (before: SceneBadge, badge: SceneBadge, shared: boolean): void => {
    out[out.indexOf(before)] = { ...before, until: badge.step, ...(shared ? { shared } : {}) };
    out.push(badge);
  };
  badges.forEach((badge, i) => {
    const before = out.filter((o) => within([badge.x, badge.y], o, 0.5)).at(-1);
    if (!before) {
      out.push(badge);
      return;
    }
    if (shares(before, badge)) {
      swap(before, badge, true);
      return;
    }
    const others = [...out, ...badges.slice(i + 1)];
    for (let k = 1; k <= 4; k++)
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ] as const) {
        const p: Point = [badge.x + dx * BESIDE * k, badge.y + dy * BESIDE * k];
        if (others.every((o) => !within(p, o, BESIDE - 0.25)) && !blocked(p)) {
          out.push({ ...badge, x: p[0], y: p[1] });
          return;
        }
      }
    swap(before, badge, false);
  });
  return out;
}

/**
 * 段の番号が避ける、箱の中の絵柄と運ぶ物の枠と字の所 (#3525)。
 * 絵柄は箱の真ん中から `boxLook().iconY` 上、字は箱の真ん中より少し上から下の縁の手前まで、左右の余白の内に描く
 */
function boxParts(box: SceneBox): Rect[] {
  const B = boxLook();
  const ix = box.iconX ?? box.cx;
  return [
    ...(box.icon !== undefined ? [{ x: ix - B.icon / 2, y: box.cy + B.iconY - B.icon / 2, w: B.icon, h: B.icon }] : []),
    ...(box.slot ? [box.slot] : []),
    { x: box.x + B.padX, y: box.cy - B.padX, w: box.w - B.padX * 2, h: box.y + box.h - box.cy + B.padX - LOOK.badge.inset },
  ];
}

/** 段の番号が避ける、中身の帯の中の絵柄と欄の所 (#3525) */
function stripParts(strip: SceneStrip): Rect[] {
  const S = LOOK.strip;
  return [{ x: strip.x + S.pad, y: strip.y + S.h / 2 - S.icon / 2, w: S.icon, h: S.icon }, ...strip.fields.map((f) => ({ x: f.x, y: f.y, w: f.w, h: S.line }))];
}

/**
 * 前の段の番号の脇へずらす番号を断る所 (#3525)。図の枠の外へ丸がはみ出す所、囲みと列と帯の枠線 (横の線と左右の縦の線) に掛かる所、
 * 避ける物 (`parts`) に丸が触れる所。
 * 箱の角の番号は箱の縁に掛かってよいので、箱そのものではなく箱の中の絵柄と字 (`boxParts`) を避ける
 */
export function badgeBlocked(layout: Layout, parts: Rect[] = []): (p: Point) => boolean {
  const frames = [...layout.regions, ...(layout.strip ? [layout.strip] : [])];
  const lines = frameLines(frames);
  const { r } = LOOK.badge;
  const outside = ([x, y]: Point): boolean => x - r < 0 || x + r > layout.width || y - r < 0 || y + r > layout.height;
  const onSide = ([x, y]: Point): boolean => frames.some((f) => y >= f.y && y <= f.y + f.h && [f.x + 0.5, f.x + f.w - 0.5].some((side) => Math.abs(x - side) < r + 1.5));
  const avoid = [...layout.boxes.flatMap(boxParts), ...(layout.strip ? stripParts(layout.strip) : []), ...layout.regions.map((g) => g.header), ...layout.labels, ...layout.actions, ...parts];
  return (p) => outside(p) || onFrameLine(p[1], lines) || onSide(p) || avoid.some((a) => gapBetween(badgeRect(p), a) < LOOK.label.touch);
}

/** 中身の帯だけを書き換える段の番号の点 (#3525)。帯の左上の角の丸みの中に丸を収め、枠線にも帯の絵柄にも掛けない */
export const stripBadge = (strip: SceneStrip): Point => [strip.x + LOOK.region.radius, strip.y + LOOK.region.radius];

/** 段の番号の丸を囲む四角。線の名前が避ける相手にする (#3175) */
export const badgeRect = ([x, y]: Point): Rect => ({ x: x - LOOK.badge.r, y: y - LOOK.badge.r, w: LOOK.badge.r * 2, h: LOOK.badge.r * 2 });

/** 手順の図の判断のひし形の頂点 (#3561)。箱の四角の 4 つの辺の真ん中を、上、右、下、左の順に並べる。描く部品と崩れの確かめが同じ形を使う */
export const diamondPoints = ({ x, y, w, h }: Rect): Point[] => {
  const inset = currentDesign().surface?.choice.inset;
  return inset === undefined
    ? [
        [x + w / 2, y],
        [x + w, y + h / 2],
        [x + w / 2, y + h],
        [x, y + h / 2],
      ]
    : [
        [x + w * inset, y],
        [x + w * (1 - inset), y],
        [x + w, y + h / 2],
        [x + w * (1 - inset), y + h],
        [x + w * inset, y + h],
        [x, y + h / 2],
      ];
};

/** 状態遷移図の始まりと終わりの印の右に添える字の左端と基準線。描く部品と、線の名前が字を避ける所の両方が読む (#3175) */
export const markText = (e: SceneEnd): Point =>
  e.captionBelow
    ? [e.x, e.y + e.r + TYPE.regionNote.size + LOOK.baseline.mark]
    : [e.x + LOOK.state.text, e.y + LOOK.baseline.mark];

export interface LabelRequest {
  step: number;
  event: number;
  text: string;
  points: Point[];
  side?: LabelSide;
  color: ColorKey;
  /** 初めに試す札の左上。無ければ一番長い区間の真ん中から `side` の側へ離した所 (#3175) */
  base?: { x: number; y: number };
  /** 線に沿ってずらす長さの上限。無ければ上か下に置く札は札の幅、左か右に置く札は札の高さの 4 倍 (#3175) */
  slide?: number;
  /** 指示の側が埋まっている時、同じ離れで反対の側も探す (#3175) */
  flip?: boolean;
  /** 札を線の上か下に置く時の、線から札の真ん中までの離れ。無ければ `LOOK.label.offset` (#3177) */
  offset?: number;
}

export interface Obstacles {
  /** 10px 以上離す物 (箱) */
  hard: Rect[];
  /** 重ならなければよい物 (区画の名前、同じ段の線の名前) */
  soft: Rect[];
  /** 食い込まなければよい物 (同じ時刻に見えている段の番号の丸、#3175)。線のすぐ脇に置く名前を、線の上の丸のために遠ざけない */
  touch?: Rect[];
  /** 名前を横切らせない線 (#3175)。札を外して薄く残す名前は、地の色で線を隠せないため */
  lines?: Point[][];
  /**
   * 真なら、`lines` の線を名前の自分の線より近くにも置かない (#3552)。別の線に乗るか近い名前は、その線の名前に読める。
   * 自分の線の脇にそう置ける所が無ければ、`lines` を横切らない所を脇に探し、それも無ければ `lines` を見ずに置く。
   * 脇に空きが無い時に遠くへ離すと、名前はどの線の名前か読めなくなる
   */
  nearest?: boolean;
  /**
   * 名前の札がまたがない、囲みの枠線の横の線の真ん中の高さ (#3554)。札は枠線から `LOOK.label.soft` 離す。
   * 枠線が札に刺さると、札の字と重なって読みにくい。囲みは図の横幅いっぱいに引くので、横の線だけを見る。
   * 離せる所が自分の線の脇に無い時は、枠線を見ずに置く。置く側 (構成図) が札の置き場を空けて置き直す
   */
  frames?: number[];
}

/**
 * 名前の札が自分の線の脇に在るとみなす、札から線までの離れの上限 (#3552)。最初に置く離れに札の高さを足した長さで、
 * 崩れの検査が線から離れた名前 (`label-off-line`) に数えない上限と同じ。`offset` は札を線の上か下に置く時の、線から札の真ん中までの離れ
 */
const besideReach = (offset: number): number => Math.max(offset - LOOK.label.h / 2, LOOK.label.side) + LOOK.label.h;

/**
 * 名前の札 `rect` が自分の線 `own` の脇に在り、`lines` のどの線も、札から自分の線までの `apart` 倍より近くないか (#3552)。
 * 別の線に乗るか、自分の線より別の線の近くに在る名前は、その線の名前に読める。
 * 2つの線の間の真ん中に近い名前も、どちらの線の名前か読めないので、置く処理は初めに 2 倍離れた所を探す
 */
export function nearestLine(rect: Rect, own: Point[], lines: Point[][], offset: number = LOOK.label.offset, apart = 1): boolean {
  const gap = lineGap(own, rect);
  return gap <= besideReach(offset) && lines.every((line) => lineGap(line, rect) >= gap * apart);
}

/** 描く札の字。backtick の囲みは描かない (#3850) */
export const labelText = plainText;

/**
 * 線の札の字 (#3850)。コードの札は等幅の字 (`label`) で、英語の地の文の札は日本語の札と同じ字 (`labelJa`) で描く。
 * 等幅の字は和文を持たないので、日本語を含む札は印があっても `labelJa` で描く
 */
export const labelStyle = (text: string) =>
  hasWide(text) ? TYPE.labelJa : isCodeText(text) ? TYPE.label : TYPE.labelJa;

/** 札の字の幅。囲みを外した字を、描く字で測る (#3850) */
export const labelWidth = (text: string): number => textWidth(labelText(text), labelStyle(text));

const OPPOSITE: Record<LabelSide, LabelSide> = { above: "below", below: "above", left: "right", right: "left" };

/**
 * 線の名前を置く。線の一番長い区間の中ほどから、寄せの指示の側 (無ければ横の線は上、縦の線は右) へ
 * 離して置く。箱や区画の名前に掛かる時は、指示の側へさらに離し、線に沿ってもずらして空きを探す。
 * `flip` を立てると、同じ離れで反対の側も探す (#3175)。片側だけを遠くまで探すと、図の端の外へ出るため
 */
export function placeLabel(request: LabelRequest, obstacles: Obstacles): SceneLabel {
  const w = labelWidth(request.text) + LOOK.label.padX * 2;
  const h = LOOK.label.h;
  const segment = longest(request.points);
  const mx = (segment.a[0] + segment.b[0]) / 2;
  const my = (segment.a[1] + segment.b[1]) / 2;
  const preferred = request.side ?? (segment.vertical ? "right" : "above");
  const { side: sideGap } = LOOK.label;
  const offset = request.offset ?? LOOK.label.offset;
  const baseOf = (side: LabelSide): Rect =>
    side === "above"
      ? { x: mx - w / 2, y: my - offset - h / 2, w, h }
      : side === "below"
        ? { x: mx - w / 2, y: my + offset - h / 2, w, h }
        : side === "left"
          ? { x: mx - sideGap - w, y: my - h / 2, w, h }
          : { x: mx + sideGap, y: my - h / 2, w, h };
  const first: Rect = request.base ? { ...request.base, w, h } : baseOf(preferred);
  const sides = request.flip ? [preferred, OPPOSITE[preferred]] : [preferred];
  const free = (rect: Rect): boolean =>
    obstacles.hard.every((box) => gapBetween(rect, box) >= LOOK.gap) &&
    obstacles.soft.every((other) => gapBetween(rect, other) >= LOOK.label.soft) &&
    (obstacles.touch ?? []).every((mark) => gapBetween(rect, mark) >= LOOK.label.touch);
  const lines = obstacles.lines ?? [];
  const across = (rect: Rect): boolean => lines.every((line) => !crossesRect(line, rect, -LOOK.label.touch));
  const { search, searchMax, soft } = LOOK.label;
  /** 脇から線から離す向きへ動かす長さ。0 から `reach` まで `search` ずつ */
  const outward = (reach: number): number[] => Array.from({ length: Math.floor(reach / search) + 1 }, (_, k) => k * search);
  /**
   * 脇から線へ寄せる長さ (#3556)。`search` ずつ寄せ、最後は札と線の間が `LOOK.label.soft` になる所まで寄せる。
   * 並んだ道の間では、決まった離れに置くと隣の道が自分の線より近くなる
   */
  const inward = (side: LabelSide): number[] => {
    const room = (side === "above" || side === "below" ? offset - h / 2 : sideGap) - soft;
    const steps: number[] = [];
    for (let d = search; d < room; d += search) steps.push(-d);
    return room > 0 ? [...steps, -room] : steps;
  };
  /** 自分の線の中ほどの脇から順に、`fits` を満たす最初の所。`reach` は脇から離す長さの上限。`toward` なら脇から線へ寄せて探す */
  const find = (fits: (rect: Rect) => boolean, reach: number, toward = false): Rect | undefined => {
    const steps = (side: LabelSide): number[] => (toward ? inward(side) : outward(reach));
    const most = Math.max(...sides.map((side) => steps(side).length));
    for (let k = 0; k < most; k++) {
      for (const side of sides) {
        const d = steps(side)[k];
        if (d === undefined) continue;
        const base = side === preferred ? first : baseOf(side);
        // 離す向き (その側) と、ずらす向き (それに直交する向き)
        const away: Point = side === "above" ? [0, -1] : side === "below" ? [0, 1] : side === "left" ? [-1, 0] : [1, 0];
        const slideAxis: Point = [Math.abs(away[1]), Math.abs(away[0])];
        const slideMax = request.slide ?? (side === "above" || side === "below" ? w : h * 4);
        for (let s = 0; s <= slideMax; s += search) {
          for (const sign of s === 0 ? [1] : [1, -1]) {
            const rect = { x: base.x + away[0] * d + slideAxis[0] * s * sign, y: base.y + away[1] * d + slideAxis[1] * s * sign, w, h };
            if (fits(rect)) return rect;
          }
        }
      }
    }
    return undefined;
  };
  const frames = obstacles.frames ?? [];
  // 枠線は太さ 1px なので、線の真ん中から太さの半分を足して離す
  const clearance = LOOK.label.soft + 0.5;
  const clear = (rect: Rect): boolean => frames.every((y) => rect.y - y >= clearance || y - (rect.y + rect.h) >= clearance);
  // `nearest` の時は、脇で別の線が自分の線の 2 倍より離れた所、脇で自分の線が最も近い所、脇で `lines` を横切らない所、
  // `lines` を見ない所の順に探す。最後は脇に限らない (#3552)。
  // 初めの 2 つが決まった離れから外へ無い時は、同じ 2 つを線へ寄せて探す。寄せても札と自分の線の間は `LOOK.label.soft` 空ける (#3556)。
  // 枠線 (`frames`) を渡した時は、初めの 3 つを枠線から離れた所で探し、無ければ枠線を見ずに同じ 3 つを探す (#3554)
  const beside = (rect: Rect): boolean => lineGap(request.points, rect) <= besideReach(offset);
  const clearOwn = (rect: Rect): boolean => lineGap(request.points, rect) >= soft - 0.01;
  const tiers = (keep: (rect: Rect) => boolean): Rect | undefined =>
    find((rect) => keep(rect) && across(rect) && nearestLine(rect, request.points, lines, offset, 2), h) ??
    find((rect) => keep(rect) && across(rect) && nearestLine(rect, request.points, lines, offset), h) ??
    find((rect) => keep(rect) && clearOwn(rect) && across(rect) && nearestLine(rect, request.points, lines, offset, 2), h, true) ??
    find((rect) => keep(rect) && clearOwn(rect) && across(rect) && nearestLine(rect, request.points, lines, offset), h, true) ??
    find((rect) => keep(rect) && across(rect) && beside(rect), h);
  const found = obstacles.nearest
    ? (tiers((rect) => free(rect) && clear(rect)) ?? (frames.length > 0 ? tiers(free) : undefined) ?? find(free, searchMax))
    : find((rect) => free(rect) && across(rect), searchMax);
  return { ...(found ?? first), step: request.step, event: request.event, text: labelText(request.text), family: labelStyle(request.text).family, color: request.color };
}

/**
 * 割合の字 (`2/3` か `97%`) の値 (#3165)。0 から 1 の間に収める。割合の形でない字は `undefined`
 */
export function ratioOf(text: string): number | undefined {
  const percent = /^([0-9]+(?:\.[0-9]+)?)%$/u.exec(text.trim());
  if (percent) return Math.min(1, Math.max(0, Number(percent[1]) / 100));
  const fraction = /^([0-9]+)\/([0-9]+)$/u.exec(text.trim());
  if (fraction && Number(fraction[2]) > 0) return Math.min(1, Math.max(0, Number(fraction[1]) / Number(fraction[2])));
  return undefined;
}

/** 欄に付けた物差し (#3165)。時間軸の図だけが持つ */
const meterOf = (diagram: DiagramModel, name: string) => diagram.strip?.meters?.find((m) => m.field === name);

/** 中身の帯の欄の幅。欄の名前と、入る値と札を並べた最も長い形が収まる幅。物差しの欄は物差しの幅 */
function fieldWidth(diagram: DiagramModel, name: string): number {
  if (meterOf(diagram, name)) return Math.max(textWidth(name, TYPE.fieldName), LOOK.time.meter.w);
  let value = 0;
  let tag = 0;
  for (const step of diagram.steps) {
    for (const event of step.events) {
      if (event.type !== "strip" || event.field !== name) continue;
      if (event.value !== undefined) value = Math.max(value, valueWidth(event.value));
      if (event.tag !== undefined) tag = Math.max(tag, textWidth(event.tag, TYPE.tag) + LOOK.strip.tagPadX * 2);
    }
  }
  const both = value + (tag > 0 ? (value > 0 ? LOOK.strip.tagGap : 0) + tag : 0);
  return Math.max(textWidth(name, TYPE.fieldName), both);
}

/** 帯の最後に並べる通った状態の欄の名前と点。状態遷移図だけが渡す */
export type TrailSource = Pick<SceneTrail, "title" | "states">;

const trailWidth = (trail: TrailSource): number => Math.max(textWidth(trail.title, TYPE.fieldName), trail.states.length * LOOK.strip.trail.step);

/** 1 行に並べた時に帯が要る幅。 */
export function stripNeed(diagram: DiagramModel, trail?: TrailSource): number {
  if (!diagram.strip) return 0;
  return rowNeed(diagram.strip.title, [...diagram.strip.fields.map((name) => fieldWidth(diagram, name)), ...(trail ? [trailWidth(trail)] : [])]);
}

/** 帯の題の右に、幅 `widths` の欄を 1 行に並べた時に帯が要る幅。 */
function rowNeed(title: string, widths: number[]): number {
  const { fieldGap, pad } = LOOK.strip;
  return stripStart(title) + widths.reduce((sum, w) => sum + w + fieldGap, 0) - fieldGap + pad;
}

/** 題の右の、欄を並べ始める所。 */
function stripStart(title: string): number {
  return LOOK.strip.titleX + textWidth(title, TYPE.stripTitle) + LOOK.strip.fieldGap;
}

/** 欄を `start` から左へ詰めて並べ、幅 `width` に収まらない欄を次の行へ送る。`rows` は使った行の数から 1 を引いた値を返す */
function fieldPlacer(start: number, width: number): { place: (w: number) => { x: number; row: number }; rows: () => number } {
  const { fieldGap, pad } = LOOK.strip;
  let cx = start;
  let row = 0;
  return {
    place(w) {
      if (cx > start && cx + w > width - pad) {
        cx = start;
        row++;
      }
      const at = { x: cx, row };
      cx += w + fieldGap;
      return at;
    },
    rows: () => row,
  };
}

/** 中身の帯。欄は左から並べ、幅に収まらない欄は次の行へ送る。通った状態の欄を渡すと、最後の欄の後に同じ決まりで置く。 */
export function layoutStrip(diagram: DiagramModel, x: number, y: number, width: number, trail?: TrailSource): SceneStrip | undefined {
  if (!diagram.strip) return undefined;
  const { line, h } = LOOK.strip;
  const fields: SceneField[] = [];
  const placer = fieldPlacer(stripStart(diagram.strip.title), width);
  const place = (w: number): { x: number; y: number } => {
    const at = placer.place(w);
    return { x: x + at.x, y: y + at.row * line };
  };
  for (const name of diagram.strip.fields) {
    const w = fieldWidth(diagram, name);
    const at = place(w);
    const meter = meterOf(diagram, name);
    const line = meter ? ratioOf(meter.line) : undefined;
    fields.push({ name, ...at, w, ...(meter && line !== undefined ? { meter: { line, text: meter.line, x: at.x, w: LOOK.time.meter.w } } : {}) });
  }
  const laidTrail = trail ? { ...trail, ...place(trailWidth(trail)), w: trailWidth(trail) } : undefined;
  return { x, y, w: width, h: h + placer.rows() * line, title: diagram.strip.title, fields, ...(laidTrail ? { trail: laidTrail } : {}) };
}

/**
 * 帯を置き場所 (x, y) と幅 `width` で組み直す (#3270)。寄って追う図は帯を窓の下に置くので、図を組んだ時と幅が違う。
 * 欄が題の右の 1 行に収まる幅では題の右に並べ、収まらない幅では題に 1 行を取って欄を左端から並べる。
 * 題の右で折り返すと、携帯の幅では欄に残る幅が欄 1 つ分ほどになるため
 */
export function rewrapStrip(s: SceneStrip, x: number, y: number, width: number): SceneStrip {
  const { line, h, pad, titleRow } = LOOK.strip;
  const stacked = rowNeed(s.title, [...s.fields.map((f) => f.w), ...(s.trail ? [s.trail.w] : [])]) > width;
  const top = stacked ? titleRow : 0;
  const placer = fieldPlacer(stacked ? pad : stripStart(s.title), width);
  const place = (w: number): { x: number; y: number } => {
    const at = placer.place(w);
    return { x: x + at.x, y: y + top + at.row * line };
  };
  const fields = s.fields.map((field) => {
    const at = place(field.w);
    return { ...field, ...at, ...(field.meter ? { meter: { ...field.meter, x: at.x } } : {}) };
  });
  const trail = s.trail ? { ...s.trail, ...place(s.trail.w) } : undefined;
  return { ...s, x, y, w: width, h: h + placer.rows() * line + top, fields, ...(trail ? { trail } : {}) };
}

/** 場面の全ての物を (dx, dy) だけ動かす。区画と帯は動かさず、横いっぱいの形を保つ。 */
export function shiftContent(layout: Layout, dx: number, dy: number): void {
  const move = (rect: Rect): void => {
    rect.x += dx;
    rect.y += dy;
  };
  for (const box of layout.boxes) {
    move(box);
    box.cx += dx;
    box.cy += dy;
    if (box.slot) move(box.slot);
    if (box.iconX !== undefined) box.iconX += dx;
  }
  for (const region of layout.regions) {
    region.y += dy;
    move(region.header);
  }
  for (const line of layout.lifelines) {
    line.x += dx;
    line.y1 += dy;
    line.y2 += dy;
    if (line.gaps) line.gaps = line.gaps.map(([top, foot]) => [top + dy, foot + dy]);
  }
  for (const edge of layout.edges) {
    edge.points = edge.points.map(([px, py]) => [px + dx, py + dy]);
    if (edge.settle) edge.settle = [edge.settle[0] + dx, edge.settle[1] + dy];
    if (edge.wait) edge.wait = [edge.wait[0] + dx, edge.wait[1] + dy];
  }
  for (const label of layout.labels) move(label);
  for (const receipt of layout.receipts ?? []) {
    move(receipt);
    for (const point of receipt.leader) {
      point[0] += dx;
      point[1] += dy;
    }
  }
  for (const path of layout.paths) {
    path.points = path.points.map(([px, py]) => [px + dx, py + dy]);
    if (path.label) move(path.label);
  }
  for (const end of layout.ends) {
    end.x += dx;
    end.y += dy;
  }
  if (layout.side) move(layout.side);
  for (const action of layout.actions) move(action);
  for (const badge of layout.badges) {
    badge.x += dx;
    badge.y += dy;
  }
  if (layout.strip) {
    layout.strip.y += dy;
    for (const field of layout.strip.fields) {
      field.x += dx;
      field.y += dy;
      if (field.meter) field.meter.x += dx;
    }
    if (layout.strip.trail) {
      layout.strip.trail.x += dx;
      layout.strip.trail.y += dy;
    }
  }
}

/**
 * 箱 `box` の角に付ける段 `step` の番号。真ん中は箱の左上の角で、形を持つ箱は形の縁で左上の角に一番近い点 (#3520)。
 * 形の箱の四角の角は形の外に在り、角に置くと番号が形から離れて浮くため
 */
export function cornerOf(box: SceneBox, step: number): SceneBadge {
  const [x, y] = userBlockReader()?.shapes.corner(box.id, box) ?? [box.x, box.y];
  return { step, x, y, color: box.color };
}

/**
 * 線も処理も無い段の番号。書き換わる箱か最初の箱では、番号の中心を箱の左上の角 (`cornerOf`) に置き、半分を箱の外へ出す (#3187)。
 * 箱の左上には絵柄が在り、箱の内側に置くと番号が絵柄の角に掛かるため。中身の帯だけを書き換える段は、帯の左上の角の丸みの中に置く (`stripBadge`)。
 */
export function cornerBadge(events: DiagramEvent[], step: number, layout: Layout): SceneBadge {
  for (const event of events) {
    const id = event.type === "swap" || event.type === "action" ? event.box : undefined;
    const box = layout.boxes.find((b) => b.id === id);
    if (box) return cornerOf(box, step);
  }
  if (layout.strip && events.some((event) => event.type === "strip")) {
    const [x, y] = stripBadge(layout.strip);
    return { step, x, y, color: "slate" };
  }
  return cornerOf(layout.boxes[0] as SceneBox, step);
}
