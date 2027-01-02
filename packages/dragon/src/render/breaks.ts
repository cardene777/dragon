/**
 * 描いた図の崩れ (#3484)。描いた結果の座標から、段ごとの止め絵で見えている物どうしの崩れを数える。
 *
 * 字の重なり (`ink.ts`) が拾わない崩れを拾う。字どうしの重なりは崩れを確かめる処理 (`layout-check.ts`) が描いた結果の重なりから足す (`texts-overlap`、#3790)。
 * 番号の丸が自分の箱の見えている形から離れて浮く (`badge-off-shape`)、硬貨の枠が箱の形からはみ出す (`slot-outside-shape`)、
 * 箱の字が箱の形からはみ出す (`text-outside-shape`)、番号の丸どうしが近すぎる (`badges-close`)、並んだ 2 本の線が近すぎる (`lines-close`)、
 * 線が箱か囲みの枠に沿って近すぎる (`line-near-border`、#3526)、字が自分の箱か札の枠に接する (`text-touches-border`、#3526)。
 * 時間軸の図の針と目盛りの線と字が、時間軸の囲みの枠を越えるか枠に接する (`panel-edge`、#3527)。
 * 番号の丸が囲みと列と帯の枠線に乗る (`badge-on-frame`、#3525)。
 * 図の枠からはみ出す部品 (`part-outside-frame`、#3515) も拾う。字の重なりは同じ図の中の物どうしを比べるので、枠の外で切れた字を拾わないため。
 * 同じ2つの箱を逆向きに結ぶ2本の線が同じ道に重なって走るのも、並んだ線が近すぎる崩れに数える (#3521)。
 * 別々の箱へ向かう2本の線が同じ道に重なって走るのも同じ崩れに数える (#3552)。
 * 同じ箱か commit の同じ所から出る2本の線が重なって走り、その先で分かれるのも同じ崩れに数える (#3547)。
 * 線の名前か配管の図の流れた量の札が、名指す線から離れているもの (`label-off-line`、#3528) も拾う。名指す線より別の線の近くに在る線の名前も、離れた名前に数える (#3552)。
 * 線の名前の札が、名指す線とは別の線に乗るもの (`label-on-line`、#3552) も拾う。札が乗った線の名前に読めるため。
 * 線の名前の札が囲みと列と帯の枠線をまたぐもの (`label-on-frame`、#3554) も拾う。枠線が札に刺さり、字と重なるため。
 * ドーナツの輪の真ん中の段の名前が輪の内側に収まらないもの (`title-outside-ring`、#3560) も拾う。図の枠に収まる長さの名前は弧に重なるだけで、図の枠からのはみ出しに数えないため。
 * 線が札を持たない字を横切る (`line-crosses-text`、#3524) も数える。書き出しが字の重なりとして知らせる組と同じで、記法を確かめる命令でも知らせるため。
 * 時間軸の図の範囲の囲みの縁と段の終わりの針が札を持たない字を横切るのも同じ崩れに数え、囲みと針で呼ぶ (#3631)。
 * 列の図の札に押した印が札を持たない字に重なるのは、配管の図の札の重なりと同じ崩れ (`chip-over-part`) に数え、印で呼ぶ (#3631)。
 * 線が両端でない箱の字に掛からずに箱の中を通る (`line-behind-box`、#3607) も数える。線は箱の下に描くので箱に隠れ、その箱へ出入りする線に読めるため。
 * 配管の図は、描く処理が記録した部品 (`pieces`) から、返した値の札と弁の重なりや管どうしの重なりの 4 種と、
 * 部品どうしの重なりと字の上を通る値の管と空き帯の 3 種 (#3721) を拾う (`pipe-breaks.ts`、#3523)。
 * 箱の形は足した箱のブロックの形 (アーチや六角形) で、形を持たない箱は四角なので、形の崩れは足した箱のブロックの箱だけで起きる。
 * 形を持たない四角の箱の字は、形の崩れの代わりに枠に接するかを見る。
 * 後の段の番号がぴったり同じ所で前の段の番号と入れ替わる時も、2 つは同時に見えないが前の番号を隠すので、番号が近すぎる崩れに数える (#3525)。
 * 同じ線を何度も通る段の番号と列の図の右上の番号は、入れ替えるのが作りどおりなので数えない。
 *
 * 重なって当然の組は数えない。線とその両端の箱、グループとその中の箱は、どの種類も比べない組なので数えない。
 * 箱の角に付いた番号の丸と、線の始まりの番号の丸とその線を出す箱の縁 (1px の間) は、丸が形に触れているので浮いた丸に数えない。
 * 同じ崩れが続く段にわたって見える時は、最初に見える段の 1 件にする。
 */
import { heldIn, type Seat } from "../blocks/carry/timing";
import type { PipeLayout } from "../kinds/pipe/layout";
import { along, crossesRect, distanceToRect, distanceToSegment, type Layout, lineGap, pathLength, type Point, type Rect, type SceneBox, type SceneEdge } from "../layout/scene";
import { APART, LOOK, PIPE_FIRST, WRAP } from "../look/values";
import { type Framed, type Ink, type InkPart, type Shown, type Stroke, type Trace, visible } from "./ink";
import { pipeBreaks } from "./pipe-breaks";

/** 図の枠の 4 つの端 */
export type FrameSide = "left" | "right" | "top" | "bottom";

/**
 * 崩れに関わる物。段の番号と線の段は 1 から数え、箱と線の端は箱の名前で呼ぶ。
 * 書き手が書いていない図の部品 (箱の絵柄、運ぶ物の硬貨と封筒) は部品の種類で、図の枠は部品がはみ出す端で呼ぶ (#3515)。時間軸の囲みは`panel`で呼ぶ (#3527)。
 * ドーナツの輪の内側は`ring`で呼ぶ (#3560)。列の図の札に押した印は`stamp`で、時間軸の範囲の囲みは`span`で、どちらも書き手が書いた字で呼ぶ (#3631)
 */
export type LayoutPart =
  | { kind: "badge"; step: number }
  | { kind: "box"; name: string }
  | { kind: "group"; name: string }
  | { kind: "slot"; box: string }
  | { kind: "text"; text: string; box?: string }
  | { kind: "line"; from: string; to: string; step: number; label?: string }
  | InkPart
  | { kind: "frame"; side: FrameSide }
  | { kind: "needle" }
  | { kind: "ticks" }
  | { kind: "panel"; panel: "axis" }
  | { kind: "valve"; from: string; to?: string }
  | { kind: "gauge"; box: string }
  | { kind: "pipe"; from: string; to: string; step: number }
  | { kind: "border"; name: string }
  | { kind: "ring" }
  | { kind: "stamp"; text: string }
  | { kind: "span"; text: string }
  | { kind: "tank"; name: string }
  | { kind: "flow"; name: string }
  /** 字を折った幅。`chars` は 1 行に入る字の数 (幅を字の大きさで割った数、#4009) */
  | { kind: "room"; chars: number };

export type LayoutBreakKind =
  | "badge-off-shape"
  | "slot-outside-shape"
  | "text-outside-shape"
  | "badges-close"
  | "lines-close"
  | "line-near-border"
  | "text-touches-border"
  | "part-outside-frame"
  | "panel-edge"
  | "label-off-line"
  | "label-on-line"
  | "line-crosses-text"
  | "line-behind-box"
  | "chip-over-part"
  | "pipe-behind-box"
  | "pipes-merged"
  | "valve-near-pipe"
  | "badge-on-frame"
  | "label-on-frame"
  | "title-outside-ring"
  | "parts-overlap"
  | "caption-room"
  | "parallel-label-room"
  | "line-over-text"
  | "empty-band"
  | "texts-overlap"
  | "text-wrapped-narrow";

/** 枠線を描いた囲みと列と帯 (#3525)。`name` は囲みと列の名前か帯の題で、名前を持たない囲み (時間軸の図の時間軸) は空 */
export interface Border {
  name: string;
  rect: Rect;
}

/**
 * 配管の図の描く処理が記録する部品 (#3523)。名前は書き手が書いた箱の名前で、段は 1 から数える。
 * 箱は名札の四角と角の丸み、呼び出しの管は点の並びと太さの半分、弁は胴と軸と取っ手の四角、計器は盤と通ったかの印と軸の四角、
 * 返した値の札は止まった所の四角を持つ。弁の `to` は呼び出しの管の弁だけが持ち、トークンの箱の弁は持たない。
 * 槽は持ち主の名前とトークンで呼び、四角を持つ。値の管 (`line`) はトークンと両端の名前で呼び、点の並びと太さの半分を持つ (#3721)
 */
export type PipePiece =
  | { kind: "box"; name: string; rect: Rect; corner: number; shown: Shown[] }
  | { kind: "tank"; name: string; rect: Rect; shown: Shown[] }
  | { kind: "line"; name: string; points: Point[]; half: number; shown: Shown[] }
  | {
      kind: "pipe";
      from: string;
      to: string;
      step: number;
      points: Point[];
      half: number;
      shown: Shown[];
    }
  | {
      kind: "valve";
      from: string;
      to?: string;
      step?: number;
      body: Rect;
      lever: Rect[];
      shown: Shown[];
    }
  | { kind: "gauge"; box: string; rects: Rect[]; shown: Shown[] }
  | { kind: "chip"; text: string; rect: Rect; shown: Shown[] }
  /** 字を字の記録 (`ink`) に残さない札。処理を借りる呼び出しの線の札、ログの札、呼び出しの札 (#3854) */
  | { kind: "card"; text: string; rect: Rect; shown: Shown[] };

/** 崩れ 1 件。`step` は崩れが見え始める段 (1 から数える)、`width` は幅 390 で描いた時だけ出る崩れの描いた幅 */
export interface LayoutBreak {
  kind: LayoutBreakKind;
  step: number;
  width?: number;
  parts: [LayoutPart, LayoutPart];
  placementHint?: "gap" | "side" | "via";
  event?: number;
}

/** 囲み (#3526)。線が枠に沿って近すぎるかを見る。`name` は知らせる文で呼ぶ囲みの名前 */
export interface BreakGroup extends Rect {
  name: string;
}

/** 崩れを数える材料。描く処理が描いた時に記録した字と線と時間軸の囲みに収める部品と、描いた箱と線と囲みと、足した箱のブロックの箱の形と、図の枠の大きさ */
export interface BreakInput {
  inks: Ink[];
  traces: Trace[];
  framed: Framed[];
  /** 段ごとの止め絵の時刻 */
  stills: number[];
  /** 図の枠の幅と高さ。枠は左上を原点に置く (#3515) */
  frame: { w: number; h: number };
  /** 箱の札を描いた箱 */
  boxes: SceneBox[];
  edges: SceneEdge[];
  /** 描いた囲み。囲みを持たない図の種類は空。描いた部品だけで崩れを組んで確かめる呼び出しは渡さず、その時は囲みと線を比べない */
  groups?: BreakGroup[];
  /**
   * 描いた図の置き場所。線の名前と配管の図の流れた量の札と、札が名指す線をここから引く (#3528)。
   * 描く処理は必ず渡す。描いた部品だけで崩れを組んで確かめる呼び出しは渡さず、その時は線から離れた札を数えない
   */
  layout?: Layout;
  /** 箱の名札ごとの見えている形の輪郭。形を持たない箱は持たない */
  outlines: ReadonlyMap<string, Point[][]>;
  /** 配管の図の部品。配管の図だけが持つ (#3523) */
  pieces?: PipePiece[];
  /** 枠線を描いた囲みと列と帯 (#3525)。渡さない時は枠線に乗る番号を数えない */
  borders?: Border[];
  /** 箱を結ぶ線でないのに字を横切る部品 (時間軸の図の針と範囲の囲み、#3631)。持たない図は渡さない */
  strokes?: Stroke[];
}

/**
 * 描く処理が描いた後に渡す材料。箱の形の輪郭と、囲みと、囲みと列と帯の枠線は崩れを探す側が組む。
 * 囲みは置き場所 `layout` の区画と状態遷移図の脇道から組み、名前を組む処理を見本帳が最初に読む script に入れない (#3526)。
 * 枠線も置き場所 `layout` の囲みと列と帯から組む (#3525)
 */
export type DrawnFigure = Omit<BreakInput, "outlines" | "groups" | "borders">;

/**
 * 描いた図の崩れを返す関数 (#3494)。`renderDiagram` の `findBreaks` に渡すと、描いた後に呼ばれて結果が `breaks` になる。
 * 描く処理はこの file を型でしか読まず、崩れを探す処理は渡した側 (`layout-check.ts`) だけが読む。
 * 描くだけの頁 (見本帳) が崩れを探す処理を最初の script に持たないため
 */
export type BreakFinder = (drawn: DrawnFigure) => LayoutBreak[];

const R = LOOK.badge.r;
/** 触れているとみなす間 (px)。線の始まりの番号の丸は箱の縁から 1px 離して置く */
const TOUCH = 2;
/**
 * 番号の丸どうしの間の下限と、並んだ線の間の下限。
 * 描く処理が番号の丸と行きと帰りの線を離す値と同じ所 (`APART`) から取り、描いた図と食い違わないようにする (#3521)
 */
const BADGE_GAP = APART.badge;
const LINE_GAP = APART.line;
/** 並んで走る長さの下限。番号の丸2つ分より長く狭い間で並ぶ線は1本の太い線に見える */
const LINE_ALONG = 2 * R;
/**
 * 線と箱か囲みの枠の間の下限 (#3526)。図の外周の余白と同じ値で、構成図の線も箱の下と上を回る時にこれだけ空けて通る。
 * これより近く、丸 2 つ分より長く枠に沿って走る線は、枠の線と 1 本に見えるか、線に乗る番号の丸が枠に掛かる
 */
const BORDER_GAP = LOOK.margin;
/** 間を測る足し引きの丸めの誤差。余白ちょうどに描いた線を崩れに数えない */
const ROUNDING = 0.01;
/**
 * 線が字を横切ったとみなす食い込みの下限 (px)。字の重なり (`ink.ts` の `BITE`) と同じ値にし、書き出しが知らせる組と同じ組を数える。
 * `ink.ts` は頁が最初に読む塊に在り、値を書き出すだけで最初に読む量が増えるので、ここに同じ値を置く
 */
const BITE = 0.5;
/** 時間軸の囲みの枠の線の内側の縁から、部品までの間の下限 (px)。これより近い部品は枠に接して見える (#3527) */
const PANEL_GAP = 4;
/** 同じ所に置いたとみなす番号の丸の中心の間 (px)。描く処理が同じ所で数字を入れ替える番号と同じ値 */
const SAME = 0.5;
/** 囲みと列と帯の枠線の太さの半分 (px)。番号の丸が枠線に乗るのは、丸の中心から枠線までが丸の半径とこの値の和より近い時 */
const STROKE = 0.5;

/**
 * 点から囲みか帯の枠線までの距離 (内が負)。枠線は四角を 0.5px 内へ縮め、角を `LOOK.region.radius` で丸めて描く (`band` と `strip`)
 */
function borderDistance([px, py]: Point, r: Rect): number {
  const radius = LOOK.region.radius;
  const qx = Math.abs(px - (r.x + r.w / 2)) - ((r.w - 1) / 2 - radius);
  const qy = Math.abs(py - (r.y + r.h / 2)) - ((r.h - 1) / 2 - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

/**
 * 札の四角 `r` が、囲みか帯の四角 `frame` の枠線をまたぐか (#3554)。札の中に枠線の内と外の両方が、枠線の太さの半分より深く入る時にまたぐ。
 * 枠線は丸めを除いた芯の四角を `LOOK.region.radius` だけ太らせた形 (`borderDistance` と同じ)。形は凸なので、外へ最も出る所は札の角に在り、
 * 内へ最も入る所は、札と芯の四角の離れから半径を引いた深さになる (札が芯の四角に掛かれば半径より深い)
 */
function straddles(r: Rect, frame: Rect): boolean {
  const radius = LOOK.region.radius;
  const core = { x: frame.x + 0.5 + radius, y: frame.y + 0.5 + radius, w: frame.w - 1 - radius * 2, h: frame.h - 1 - radius * 2 };
  const corners: Point[] = [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x, r.y + r.h],
    [r.x + r.w, r.y + r.h],
  ];
  const outside = Math.max(...corners.map((p) => borderDistance(p, frame)));
  const dx = Math.max(core.x - (r.x + r.w), 0, r.x - (core.x + core.w));
  const dy = Math.max(core.y - (r.y + r.h), 0, r.y - (core.y + core.h));
  return outside > STROKE && Math.hypot(dx, dy) - radius < -STROKE;
}
/**
 * 線の名前の札を描く処理が最初に置く、札の四角から線までの間 (#3528)。線の上か下に置く札は線から札の真ん中まで `offset` 離すので、
 * そこから札の高さの半分を引いた間になり、線の脇に置く札は `side` の間になる。2 つのうち広い方を取る
 */
const LABEL_GAP = Math.max(LOOK.label.offset - LOOK.label.h / 2, LOOK.label.side);
/** 配管の図の流れた量の札を描く処理が最初に置く、札の四角から管の真ん中までの間。管の太さの半分と、管から札までの離れを足す */
const CHIP_GAP = PIPE_FIRST.busCase / 2 + PIPE_FIRST.chipOff;

/** 輪の辺を、閉じる辺も含めて 1 本ずつ */
function* edgesOf(rings: Point[][]): Generator<[Point, Point]> {
  for (const ring of rings)
    for (let k = 0; k < ring.length; k++) yield [ring[k] as Point, ring[(k + 1) % ring.length] as Point];
}

/** 点 `p` が形の内にあるか。SVG の塗りの既定 (nonzero) と同じく、輪が点を回る数で決める */
function insideRings(rings: Point[][], [px, py]: Point): boolean {
  let winding = 0;
  for (const [a, b] of edgesOf(rings)) {
    const cross = (b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1]);
    if (a[1] <= py) {
      if (b[1] > py && cross > 0) winding++;
    } else if (b[1] <= py && cross < 0) winding--;
  }
  return winding !== 0;
}

/**
 * 凸な輪 `ring` と四角 `r` が、`BITE` より深く重なるか (#3631)。2 つの形の辺に直交する向きの全てで、影が `BITE` より長く重なる時に重なる。
 * 1 つの向きでも影が離れれば、その向きに 2 つの形を分ける線が引ける
 */
function overlapsRing(ring: Point[], r: Rect): boolean {
  const box: Point[] = [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x + r.w, r.y + r.h],
    [r.x, r.y + r.h],
  ];
  const normals = ring.map(([x, y], k): Point => {
    const [nx, ny] = ring[(k + 1) % ring.length] as Point;
    return [y - ny, nx - x];
  });
  return [[1, 0] as Point, [0, 1] as Point, ...normals].every(([ax, ay]) => {
    const length = Math.hypot(ax, ay);
    const shadow = (points: Point[]): number[] => points.map(([x, y]) => (x * ax + y * ay) / length);
    const [a, b] = [shadow(ring), shadow(box)];
    return (
      Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)) > BITE
    );
  });
}

/** 点 `p` から形の縁までの距離。形の内の点は負の値にする */
/** 折れ線が、形の縁から `BITE` より内に入るか。区間を 1px ずつ辿って測る */
function runsInside(points: Point[], rings: Point[][]): boolean {
  for (let k = 1; k < points.length; k++) {
    const [a, b] = [points[k - 1] as Point, points[k] as Point];
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (signedDistance(rings, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) < -BITE)
        return true;
    }
  }
  return false;
}

function signedDistance(rings: Point[][], p: Point): number {
  let best = Number.POSITIVE_INFINITY;
  for (const [a, b] of edgesOf(rings)) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = dx * dx + dy * dy;
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len));
    best = Math.min(best, Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)));
  }
  return insideRings(rings, p) ? -best : best;
}

/**
 * 配管の図の、部品 (`pieces`) に記録しない描いた物 (囲いの枠、値の箱、札、ログの札、呼び出しの札) の四角 (#3721)。
 * 空き帯を数える時に、描いた物として部品と字に重ねる
 */
function pipeAreas(pipe: PipeLayout): { rect: Rect; part: LayoutPart }[] {
  const names = new Map(pipe.parties.map((p) => [p.id, p.name]));
  const box = (id: string): LayoutPart => ({ kind: "box", name: names.get(id) ?? id });
  return [
    ...pipe.housings.map((h) => ({ rect: h, part: box(h.party) })),
    ...pipe.plates.map((p) => ({ rect: p, part: { kind: "text" as const, text: p.name } })),
    ...pipe.chips.map((c) => ({ rect: c, part: { kind: "text" as const, text: c.text } })),
    ...(pipe.logCards ?? []).map((c) => ({ rect: c, part: { kind: "text" as const, text: c.title } })),
    ...(pipe.callCards ?? []).map((c) => ({ rect: c, part: { kind: "text" as const, text: c.title } })),
  ];
}

/**
 * 線の名前と流れた量の札と、札が名指す線 (#3528)。`step` は札が出る段 (0 から数える)、`points` は札が名指す線の点の並び、
 * `near` は札の四角から線までの離れの上限。上限は描く処理が最初に置く間に札の高さを足した長さで、
 * それより離れると札と線の間にもう 1 つ札が入り、間の札か別の線の名前に見える
 */
interface Tag {
  text: string;
  rect: Rect;
  step: number;
  points: Point[];
  line: Extract<LayoutPart, { kind: "line" }>;
  near: number;
}

/**
 * 置き場所 `layout` の線の名前と流れた量の札。線の名前はその線の両端の箱の名前で、流れた量の札は流れの両端の関係者の名前で線を呼ぶ。
 * 流れた量の札の線の段は、その流れが流れた段にする。流れを名指さない札 (狭い枠の図の下の帯の札) は、管から離して置くと決めた札なので数えない
 */
function tagsOf(layout: Layout): Tag[] {
  if (layout.kind === "pipe") {
    const pipe = layout as PipeLayout;
    const names = new Map(pipe.parties.map((p) => [p.id, p.name]));
    if (pipe.presentation && "links" in pipe.presentation) {
      const { links, picture } = pipe.presentation;
      return links.flatMap((link, i): Tag[] => {
        if (!link.label || link.movement !== "money") return [];
        const part = picture.find((p) => p.edgeTarget === `edge:part:${i}` && !p.replayOnly);
        const rect = part?.box;
        if (!rect) return [];
        return [
          {
            text: link.label,
            rect,
            step: link.step,
            points: link.points,
            line: {
              kind: "line",
              from: names.get(link.from) ?? link.from,
              to: names.get(link.to) ?? link.to,
              step: link.step + 1,
            },
            near: CHIP_GAP + rect.h,
          },
        ];
      });
    }
    return pipe.chips.flatMap((chip): Tag[] => {
      const flow = pipe.flows.find((f) => f.id === chip.flow && f.step === chip.step);
      if (!flow) return [];
      const flowed = pipe.flows.find((f) => f.id === flow.id && f.fresh)?.step ?? chip.step;
      const line = { kind: "line" as const, from: names.get(flow.from) ?? flow.from, to: names.get(flow.to) ?? flow.to, step: flowed + 1 };
      return [{ text: chip.text, rect: chip, step: chip.step, points: flow.points, line, near: CHIP_GAP + chip.h }];
    });
  }
  const names = new Map(layout.boxes.map((b) => [b.id, b.name]));
  return layout.labels.flatMap((label): Tag[] => {
    const edge = layout.edges.find((e) => e.step === label.step && e.event === label.event);
    if (!edge) return [];
    const line = { kind: "line" as const, from: names.get(edge.from) ?? edge.from, to: names.get(edge.to) ?? edge.to, step: edge.step + 1 };
    return [{ text: label.text, rect: label, step: label.step, points: edge.points, line, near: LABEL_GAP + label.h }];
  });
}

const centerOf = (r: Rect): Point => [r.x + r.w / 2, r.y + r.h / 2];

/**
 * 四角`rect`が、囲み`frame`の枠の線の内側の縁からどれだけ内に在るか (px)。縁を越えた分は負になる。
 * 囲みの枠は太さ1pxの線を囲みの四角の内側に引き、角を`LOOK.region.radius`で丸める (`blocks/group/draw.ts`の`band`)。
 * 丸めた四角は凸なので、四角の4つの角で測れば足りる
 */
function clearance(rect: Rect, frame: Rect): number {
  const r = LOOK.region.radius - 1;
  const cx = frame.x + frame.w / 2;
  const cy = frame.y + frame.h / 2;
  let least = Number.POSITIVE_INFINITY;
  for (const px of [rect.x, rect.x + rect.w])
    for (const py of [rect.y, rect.y + rect.h]) {
      const qx = Math.abs(px - cx) - (frame.w / 2 - 1 - r);
      const qy = Math.abs(py - cy) - (frame.h / 2 - 1 - r);
      least = Math.min(least, r - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0));
    }
  return least;
}

/** 崩れの中身を比べる鍵。同じ崩れを 1 件にまとめ、幅ごとの崩れを突き合わせる */
export const breakKey = (b: LayoutBreak): string => JSON.stringify([b.kind, b.step, b.parts]);

/** 描いた結果の崩れを、見え始める段の順に並べる */
export function findBreaks(input: BreakInput): LayoutBreak[] {
  const { inks, traces, framed, stills, boxes, edges, groups = [], layout, outlines, frame, borders = [], strokes = [] } = input;
  const names = new Map(boxes.map((b) => [b.id, b.name]));
  const nameOf = (id: string): string => names.get(id) ?? id;
  /** `items` が揃って見える最初の段 (1 から数える)。揃って見えなければ `undefined` */
  const firstSeen = (...items: { shown: Ink["shown"] }[]): number | undefined => {
    const at = stills.findIndex((t) => items.every((item) => visible(item, t)));
    return at < 0 ? undefined : at + 1;
  };
  const out: LayoutBreak[] = [];
  const add = (kind: LayoutBreakKind, step: number | undefined, parts: [LayoutPart, LayoutPart]): void => {
    if (step !== undefined) out.push({ kind, step, parts });
  };

  const badges = inks.filter((ink) => ink.badge === true);
  const shaped = boxes.filter((b) => outlines.has(b.id));
  // 運ぶ物が見えている所と間 (#3518)。運ぶ物は箱の名札と段の番号の印を持たない字として残り、置き場の枠の中に中心を持つ字は運ぶ物だけ
  const seats = inks.flatMap((ink) =>
    ink.box === undefined && ink.badge !== true ? ink.shown.map(([a, b]): Seat => [...centerOf(ink.rect), a, b, ink.rect.w / 2]) : [],
  );
  for (const ink of badges) {
    const center = centerOf(ink.rect);
    const r = ink.rect.w / 2;
    for (const box of shaped) {
      // 箱の四角に触れている丸は、その箱に付けた丸。見えている形から丸の半径より離れていれば浮いて見える
      if (distanceToRect(center, box) - r > TOUCH) continue;
      if (signedDistance(outlines.get(box.id) as Point[][], center) - r <= R) continue;
      add("badge-off-shape", firstSeen(ink), [
        { kind: "badge", step: Number(ink.text) },
        { kind: "box", name: box.name },
      ]);
    }
  }
  badges.forEach((a, i) => {
    for (const b of badges.slice(i + 1)) {
      const [ax, ay] = centerOf(a.rect);
      const [bx, by] = centerOf(b.rect);
      const apart = Math.hypot(ax - bx, ay - by);
      if (apart - a.rect.w / 2 - b.rect.w / 2 >= BADGE_GAP) continue;
      const [first, second] = Number(a.text) <= Number(b.text) ? [a, b] : [b, a];
      // 同じ所の後の番号は、前の番号と入れ替わって同時に見えなくても、前の番号を隠す。後の番号が見え始める段で数える
      const hidden = apart <= SAME && first.shared !== true ? firstSeen(second) : undefined;
      add("badges-close", firstSeen(a, b) ?? hidden, [
        { kind: "badge", step: Number(first.text) },
        { kind: "badge", step: Number(second.text) },
      ]);
    }
  });
  // 囲みと列と帯は初めから最後まで見えているので、番号の丸が見え始める段で数える
  for (const ink of badges) {
    const center = centerOf(ink.rect);
    for (const border of borders) {
      if (Math.abs(borderDistance(center, border.rect)) >= ink.rect.w / 2 + STROKE) continue;
      add("badge-on-frame", firstSeen(ink), [
        { kind: "badge", step: Number(ink.text) },
        { kind: "border", name: border.name },
      ]);
    }
  }

  for (const box of shaped) {
    const outline = outlines.get(box.id) as Point[][];
    // 枠と字は縁から触れている間までの食い出しを許す。縁の線の太さと字の形の丸めで、形にぴったり収めた物も縁に乗るため
    const outside = (p: Point): boolean => signedDistance(outline, p) > TOUCH;
    const slot = box.slot;
    if (slot) {
      const corners: Point[] = [
        [slot.x, slot.y],
        [slot.x + slot.w, slot.y],
        [slot.x + slot.w, slot.y + slot.h],
        [slot.x, slot.y + slot.h],
      ];
      // 置き場の枠は運ぶ物が座っている間だけ見えるので、座り始める段の 1 件にする。運ぶ物が座らない枠は見えないので数えない (#3518)
      if (corners.some(outside))
        add("slot-outside-shape", firstSeen({ shown: heldIn(slot, seats) }), [
          { kind: "slot", box: box.name },
          { kind: "box", name: box.name },
        ]);
    }
    // 箱の名前と下の字。字の高さの真ん中の線の両端と真ん中が形の内にあるかで見る。絵柄は字でないので見ない
    for (const ink of inks) {
      if (ink.box !== box.id || ink.badge === true || ink.part !== undefined) continue;
      const y = ink.rect.y + ink.rect.h / 2;
      const line: Point[] = [
        [ink.rect.x, y],
        [ink.rect.x + ink.rect.w / 2, y],
        [ink.rect.x + ink.rect.w, y],
      ];
      if (line.some(outside))
        add("text-outside-shape", firstSeen(ink), [
          { kind: "text", text: ink.text, box: box.name },
          { kind: "box", name: box.name },
        ]);
    }
  }

  // 線の段は、描いた線の点の並びを引いて、その線を描いた段から取る。段を持たない線 (状態遷移図の通らない道など) は見え始める段にする
  const edgeSteps = new Map(edges.map((e) => [e.points, e.step + 1]));
  const segmented = new Map(
    edges.filter((edge) => edge.sections?.length).map((edge) => [edge.points, edge]),
  );
  traces.forEach((a, i) => {
    for (const b of traces.slice(i + 1)) {
      // A fixed connector stays on the page while successive carries can travel either way.
      if (
        layout?.fixedWires &&
        a.from === b.to &&
        a.to === b.from &&
        samePath(a.points, [...b.points].reverse())
      )
        continue;
      // 別々の箱へ向かう2本の線は、重なって走る (間が0の) 時も数える。重なった線は、どの線がどの箱へ向かうかが読めない (#3552)。
      // 同じ2つの箱を逆向きに結ぶ線も、頼みと答えの線が同じ道に重なると互いの番号の丸が相手の矢じりを隠すので数える (#3521)。
      // 同じ箱へ向かう線は数えない。同じ線を別の段でもう一度引くと同じ道に重なり、別々の箱から同じ箱へ入る線は入る前に合わさって走る (木の図の枝が親へ集まる形)。
      // どちらも、線が向かう箱は読める。
      // 同じ箱か commit の同じ所から出て重なって走り、その先で分かれる2本の線も数える。どちらの線がどこへ向かうかが読めない (#3547)
      const splitA = segmented.get(a.points);
      const splitB = segmented.get(b.points);
      const partsA = splitA?.sections;
      const partsB = splitB?.sections;
      const parallelGap =
        a.parallelGap !== undefined && b.parallelGap !== undefined
          ? Math.min(a.parallelGap, b.parallelGap) - 1e-6
          : LINE_GAP;
      // The pen draws a shared section once. Check the separate sections for proximity.
      const close =
        partsA && partsB && splitA?.step === splitB?.step
          ? partsA.some((p) =>
              partsB.some(
                (q) =>
                  !samePath(p, q) &&
                  !samePath(p, [...q].reverse()) &&
                  runAlong(p, q, a.to !== b.to),
              ),
            )
          : runAlong(a.points, b.points, a.to !== b.to, parallelGap) ||
            (a.from === b.from && partAfterRun(a.points, b.points));
      if (!close) continue;
      const seen = firstSeen(a, b);
      if (seen === undefined) continue;
      const stepA = edgeSteps.get(a.points) ?? firstSeen(a) ?? seen;
      const stepB = edgeSteps.get(b.points) ?? firstSeen(b) ?? seen;
      const [first, second] = stepA <= stepB ? [[a, stepA] as const, [b, stepB] as const] : [[b, stepB] as const, [a, stepA] as const];
      // 点線の道は初めから見えているので、2 本目の線を引く段で知らせる
      add("lines-close", Math.max(seen, stepA, stepB), [
        { kind: "line", from: nameOf(first[0].from), to: nameOf(first[0].to), step: first[1] },
        { kind: "line", from: nameOf(second[0].from), to: nameOf(second[0].to), step: second[1] },
      ]);
    }
  });

  // 札を持たない字を横切る線。札の地は下の線を隠すので数えず、段の番号と図の部品は書き手が書いた字でないので数えない
  /** 線ごとの、字を横切った箱。箱の裏を通る線 (#3607) は、字を横切った箱を2度は知らせない */
  const crossedText = new Map<Trace, Set<string>>();
  for (const ink of inks) {
    if (ink.boxed === true || ink.badge === true || ink.part !== undefined) continue;
    for (const trace of traces) {
      if (!crossesRect(trace.points, ink.rect, BITE)) continue;
      const seen = firstSeen(ink, trace);
      if (seen === undefined) continue;
      if (ink.box !== undefined)
        crossedText.set(trace, (crossedText.get(trace) ?? new Set()).add(ink.box));
      add("line-crosses-text", seen, [
        { kind: "line", from: nameOf(trace.from), to: nameOf(trace.to), step: edgeSteps.get(trace.points) ?? seen },
        { kind: "text", text: ink.text, ...(ink.box === undefined ? {} : { box: nameOf(ink.box) }) },
      ]);
    }
    // 時間軸の図の針と範囲の囲みの縁も、線と同じく札を持たない字を横切れば崩れにし、部品の名前で知らせる (#3631)
    for (const stroke of strokes) {
      if (!crossesRect(stroke.points, ink.rect, BITE)) continue;
      add("line-crosses-text", firstSeen(ink, stroke), [stroke.part, { kind: "text", text: ink.text, ...(ink.box === undefined ? {} : { box: nameOf(ink.box) }) }]);
    }
  }

  // 列の図の札に押した印。印の地は下の字を隠すので、同じ止め絵に見えている札を持たない字に重なれば崩れにする (#3631)
  for (const stamp of inks) {
    if (stamp.cover === undefined) continue;
    for (const ink of inks) {
      if (ink === stamp || ink.boxed === true || ink.badge === true || ink.part !== undefined || !overlapsRing(stamp.cover, ink.rect)) continue;
      add("chip-over-part", firstSeen(stamp, ink), [
        { kind: "stamp", text: stamp.text },
        { kind: "text", text: ink.text, ...(ink.box === undefined ? {} : { box: nameOf(ink.box) }) },
      ]);
    }
  }

  // 字とその枠。札の字は描く処理が記録した札の枠、箱の字は形を持たない四角の箱の枠と比べる。形を持つ箱の字は形からのはみ出しで見る
  const byId = new Map(boxes.map((b) => [b.id, b]));
  for (const ink of inks) {
    if (ink.badge === true || ink.part !== undefined) continue;
    const owner = ink.box === undefined || outlines.has(ink.box) ? undefined : byId.get(ink.box);
    const border = ink.frame ?? (owner ? { name: owner.name, rect: owner } : undefined);
    if (!border) continue;
    const { rect: r } = ink;
    const f = border.rect;
    if (Math.min(r.x - f.x, f.x + f.w - (r.x + r.w), r.y - f.y, f.y + f.h - (r.y + r.h)) >= TOUCH) continue;
    add("text-touches-border", firstSeen(ink), [
      { kind: "text", text: ink.text, box: border.name },
      { kind: "box", name: border.name },
    ]);
  }

  // 線と箱か囲みの枠。線の両端の箱は線が出入りする箱なので比べない。箱は名前の字が見えている段から比べる
  const boxInk = new Map<string, Ink>();
  for (const ink of inks) if (ink.box !== undefined && ink.part === undefined && ink.badge !== true && !boxInk.has(ink.box)) boxInk.set(ink.box, ink);
  for (const trace of traces) {
    const lineStep = edgeSteps.get(trace.points);
    const line = (seen: number): LayoutPart => ({ kind: "line", from: nameOf(trace.from), to: nameOf(trace.to), step: lineStep ?? seen });
    for (const box of boxes) {
      if (box.id === trace.from || box.id === trace.to || !runsNear(trace.points, box, false)) continue;
      const ink = boxInk.get(box.id);
      const seen = ink ? firstSeen(trace, ink) : firstSeen(trace);
      if (seen !== undefined) add("line-near-border", Math.max(seen, lineStep ?? seen), [line(seen), { kind: "box", name: box.name }]);
    }
    for (const group of groups) {
      if (!runsNear(trace.points, group, true)) continue;
      const seen = firstSeen(trace);
      if (seen !== undefined) add("line-near-border", Math.max(seen, lineStep ?? seen), [line(seen), { kind: "group", name: group.name }]);
    }
    // 線の両端でない箱の中を通る線 (#3607)。線は箱の下に描くので箱に隠れ、その箱へ出入りする線に読める。
    // 字を横切った箱は字を横切る崩れで知らせた。形を持つ箱は見えている形の中だけを数える
    for (const box of boxes) {
      if (
        box.id === trace.from ||
        box.id === trace.to ||
        crossedText.get(trace)?.has(box.id) === true
      )
        continue;
      const outline = outlines.get(box.id);
      if (!(outline ? runsInside(trace.points, outline) : crossesRect(trace.points, box, BITE)))
        continue;
      const ink = boxInk.get(box.id);
      const seen = ink ? firstSeen(trace, ink) : firstSeen(trace);
      if (seen !== undefined)
        add("line-behind-box", Math.max(seen, lineStep ?? seen), [
          line(seen),
          { kind: "box", name: box.name },
        ]);
    }
  }

  // 時間軸の部品は、囲みの枠を越えるか、枠の線の内側の縁から`PANEL_GAP`より近ければ崩れにする (#3527)
  for (const item of framed)
    if (clearance(item.rect, item.frame) < PANEL_GAP) add("panel-edge", firstSeen(item), [item.part, { kind: "panel", panel: "axis" }]);

  // ドーナツの輪の真ん中の段の名前 (#3560)。字の四角の4つの角が輪の内側の円の内に無ければ、字が弧に重なる。円は凸なので4つの角で測れば足りる
  for (const ink of inks) {
    const { ring, rect } = ink;
    if (!ring) continue;
    const fits = [rect.x, rect.x + rect.w].every((x) => [rect.y, rect.y + rect.h].every((y) => Math.hypot(x - ring.cx, y - ring.cy) <= ring.r + ROUNDING));
    if (!fits) add("title-outside-ring", firstSeen(ink), [{ kind: "text", text: ink.text }, { kind: "ring" }]);
  }

  // 1 行に 16 字入らない幅で折った字 (#4009)。描き方が字を折る所を広げ忘れると、字を折る処理が下限の幅で折った字が所からはみ出す
  for (const ink of inks) {
    const { wrap } = ink;
    if (wrap === undefined || wrap.width >= WRAP.least * wrap.size - ROUNDING) continue;
    add("text-wrapped-narrow", firstSeen(ink), [{ kind: "text", text: wrap.text }, { kind: "room", chars: Math.round((wrap.width / wrap.size) * 10) / 10 }]);
  }

  // 図の枠からはみ出す部品 (#3515)。枠の外へ触れている間より多く出た字と札と丸と絵柄と運ぶ物と線を、出た量の最も多い端で知らせる。
  // 走り出しを待つ運ぶ物は止め絵に映らず動きの途中だけ留まるので、止め絵に映らない部品は、出た後の最初の止め絵の段で知らせる
  const sideOut = (x0: number, y0: number, x1: number, y1: number): FrameSide | undefined => {
    const over: [FrameSide, number][] = [
      ["left", -x0],
      ["right", x1 - frame.w],
      ["top", -y0],
      ["bottom", y1 - frame.h],
    ];
    const [side, by] = over.reduce((a, b) => (b[1] > a[1] ? b : a));
    return by > TOUCH ? side : undefined;
  };
  const shownStep = (item: { shown: Shown[] }): number | undefined => {
    const seenAt = firstSeen(item);
    if (seenAt !== undefined) return seenAt;
    const starts = item.shown.filter(([a, b]) => b > a).map(([a]) => a);
    if (starts.length === 0 || stills.length === 0) return undefined;
    const at = stills.findIndex((t) => t >= Math.min(...starts));
    return at < 0 ? stills.length : at + 1;
  };
  for (const ink of inks) {
    const side = sideOut(ink.rect.x, ink.rect.y, ink.rect.x + ink.rect.w, ink.rect.y + ink.rect.h);
    if (side === undefined) continue;
    const part: LayoutPart =
      ink.badge === true ? { kind: "badge", step: Number(ink.text) } : (ink.part ?? { kind: "text", text: ink.text, ...(ink.box !== undefined ? { box: nameOf(ink.box) } : {}) });
    add("part-outside-frame", shownStep(ink), [part, { kind: "frame", side }]);
  }
  for (const trace of traces) {
    const xs = trace.points.map((p) => p[0]);
    const ys = trace.points.map((p) => p[1]);
    const side = sideOut(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    const step = shownStep(trace);
    if (side === undefined || step === undefined) continue;
    add("part-outside-frame", step, [
      { kind: "line", from: nameOf(trace.from), to: nameOf(trace.to), step: edgeSteps.get(trace.points) ?? step },
      { kind: "frame", side },
    ]);
  }

  // 線の名前と流れた量の札。配管の図の札は段ごとに置き直すので、同じ札と線の組が続く段で離れている時は最初の段の 1 件にする
  // 札の近くに、名指す線より近い別の線が在る時も離れた札に数える (#3552)。間が上限より狭くても、札は近い線の名前に読める。
  // 比べるのは札と同じ止め絵に見えている線で、札に乗る線 (`label-on-line` が数える) は比べない。名指す線と同じ道をもう一度引いた線は、間が同じなので近くならない。
  // 配管の図の流れた量の札は並んだ管の間に置くので比べない
  const nearer = (tag: Tag): boolean => {
    const ink = layout?.kind === "pipe" ? undefined : inks.find((i) => i.rect === tag.rect);
    if (!ink) return false;
    const own = lineGap(tag.points, tag.rect);
    return traces.some(
      (trace) => !crossesRect(trace.points, tag.rect, BITE) && firstSeen(ink, trace) !== undefined && lineGap(trace.points, tag.rect) < own,
    );
  };
  const offLine = new Set<string>();
  for (const tag of (layout === undefined ? [] : tagsOf(layout)).sort((a, b) => a.step - b.step)) {
    if (lineGap(tag.points, tag.rect) <= tag.near && !nearer(tag)) continue;
    const key = JSON.stringify([tag.text, tag.line]);
    if (offLine.has(key)) continue;
    offLine.add(key);
    add("label-off-line", tag.step + 1, [{ kind: "text", text: tag.text }, tag.line]);
  }

  // 線の名前の札が別の線に乗る (#3552)。札の地が下の線を隠しても、札が乗った線の名前に読める。
  // 札が名指す線と、同じ道を別の段でもう一度引いた線は、札が名指す線そのものなので比べない。配管の図の札は管の部品で見る (`pipe-breaks.ts`)
  if (layout !== undefined && layout.kind !== "pipe")
    for (const tag of tagsOf(layout)) {
      const ink = inks.find((i) => i.rect === tag.rect);
      if (!ink) continue;
      for (const trace of traces) {
        if (samePath(trace.points, tag.points) || !crossesRect(trace.points, tag.rect, BITE)) continue;
        const seen = firstSeen(ink, trace);
        if (seen === undefined) continue;
        add("label-on-line", seen, [
          { kind: "text", text: tag.text },
          { kind: "line", from: nameOf(trace.from), to: nameOf(trace.to), step: edgeSteps.get(trace.points) ?? seen },
        ]);
      }
    }

  // 線の名前の札が囲みと列と帯の枠線をまたぐ (#3554)。札の地が枠線を隠しても、枠線は札の両脇から出て札に刺さり、札の字と重なって読みにくい。
  // 囲みと列と帯は初めから最後まで見えているので、札が見え始める段で数える。配管の図の札は管の部品で見る (`pipe-breaks.ts`)
  if (layout !== undefined && layout.kind !== "pipe")
    for (const tag of tagsOf(layout)) {
      const ink = inks.find((i) => i.rect === tag.rect);
      if (!ink) continue;
      for (const border of borders) {
        if (!straddles(tag.rect, border.rect)) continue;
        add("label-on-frame", firstSeen(ink), [
          { kind: "text", text: tag.text },
          { kind: "border", name: border.name },
        ]);
      }
    }

  if (input.pieces) out.push(...pipeBreaks(input.pieces, stills, input.inks, input.frame, layout?.kind === "pipe" ? pipeAreas(layout as PipeLayout) : []));

  const seen = new Set<string>();
  return out
    .filter((b) => {
      const key = breakKey(b);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.step - b.step);
}

/**
 * 線のどこかで、縦か横の区間が四角の枠に沿って間 `BORDER_GAP` 未満で `LINE_ALONG` より長く走るか (#3526)。
 * `inside` が偽なら箱で、外から枠に沿う区間だけを見る (箱を横切る線は線と字の重なりが見る)。真なら囲みで、内と外の両方から枠に沿う区間を見る
 */
function runsNear(points: Point[], rect: Rect, inside: boolean): boolean {
  for (let k = 1; k < points.length; k++) {
    const [p, q] = [points[k - 1] as Point, points[k] as Point];
    for (const axis of [0, 1] as const) {
      // `axis` が 0 なら縦の区間 (x が同じ) を左右の枠と、1 なら横の区間 (y が同じ) を上下の枠と比べる
      if (p[axis] !== q[axis]) continue;
      const other = axis === 0 ? 1 : 0;
      const [lo, hi] = [Math.min(p[other], q[other]), Math.max(p[other], q[other])];
      const [start, end] = axis === 0 ? [rect.y, rect.y + rect.h] : [rect.x, rect.x + rect.w];
      if (Math.min(hi, end) - Math.max(lo, start) <= LINE_ALONG) continue;
      const at = p[axis];
      const [near, far] = axis === 0 ? [rect.x, rect.x + rect.w] : [rect.y, rect.y + rect.h];
      const gaps = inside ? [Math.abs(at - near), Math.abs(at - far)] : at < near ? [near - at] : at > far ? [at - far] : [];
      if (gaps.some((gap) => gap < BORDER_GAP - ROUNDING)) return true;
    }
  }
  return false;
}

/** 点から折れ線までの距離 */
const distanceToLine = (p: Point, points: Point[]): number =>
  Math.min(...points.slice(1).map((q, k) => distanceToSegment(p, points[k] as Point, q)));

/**
 * 始まりが触れ合う2本の線が、始まりから間 `LINE_GAP` 未満で `LINE_ALONG` より長く重なって走り、その先で分かれるか (#3547)。
 * 枝分かれの図で同じ commit から別の枝へ分かれる線は曲線で、縦か横の区間を持たないので、線に沿って 1px ずつ測る。
 * 片方の線が丸ごともう一方の上に在る時は、同じ線を別の段でもう一度引いた (枝を切る線と、その枝に最初に積んだ commit の線) ので数えない。
 * 始まりが離れた線は、同じ箱から別々の向きへ広がる線 (試す図の網) なので比べない
 */
function partAfterRun(a: Point[], b: Point[]): boolean {
  const [a0, b0] = [a[0], b[0]];
  if (!a0 || !b0 || a.length < 2 || b.length < 2 || Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) > TOUCH) return false;
  const lies = (x: Point[], y: Point[]): boolean => {
    const length = pathLength(x);
    for (let d = 0; d <= length; d += 1) if (distanceToLine(along(x, d), y) > ROUNDING) return false;
    return true;
  };
  if (lies(a, b) || lies(b, a)) return false;
  const length = pathLength(a);
  let run = 0;
  while (run <= length && distanceToLine(along(a, run), b) < LINE_GAP) run += 1;
  return run > LINE_ALONG;
}

/** 2本の線が同じ点の並びを通るか。同じ線を別の段でもう一度引くと、点の並びは別に作っても同じ道を通る */
const samePath = (a: Point[], b: Point[]): boolean => a.length === b.length && a.every((p, k) => p[0] === b[k]?.[0] && p[1] === b[k]?.[1]);

/**
 * 2本の線のどこかで、縦か横の区間どうしが間 `LINE_GAP` 未満で `LINE_ALONG` より長く並んで走るか。
 * 重なって走る (間が0の) 区間は `overlap` の時だけ数える。呼ぶ側は、2本が別々の箱へ向かう時に数えさせる (#3552)
 */
function runAlong(a: Point[], b: Point[], overlap: boolean, minimum = LINE_GAP): boolean {
  const segments = (points: Point[]): [Point, Point][] =>
    points.slice(1).map((p, k) => [points[k] as Point, p]);
  for (const [a0, a1] of segments(a))
    for (const [b0, b1] of segments(b)) {
      for (const axis of [0, 1] as const) {
        // `axis` が 0 なら縦の区間 (x が同じ)、1 なら横の区間 (y が同じ) どうしを比べる
        if (a0[axis] !== a1[axis] || b0[axis] !== b1[axis]) continue;
        const gap = Math.abs(a0[axis] - b0[axis]);
        const other = axis === 0 ? 1 : 0;
        const along =
          Math.min(Math.max(a0[other], a1[other]), Math.max(b0[other], b1[other])) -
          Math.max(Math.min(a0[other], a1[other]), Math.min(b0[other], b1[other]));
        if ((gap > 0 || overlap) && gap < minimum && along > LINE_ALONG) return true;
      }
    }
  return false;
}
