/**
 * 舞台の検査の場面 (#3597) の置き場所。
 *
 * 検査の場面は、送る箱から届いた物を検査する箱が開け、検査を書いた順に走らせ、応答を返す箱へ送る。
 * 見た目は 3 つで、どれも同じ出来事 (`deliver`、`unseal`、`probe`、`verdict`) を別の絵で見せる。
 *
 * - 回路と信号 (`circuit`): 検査する箱を基板にし、検査を 3 つずつの列に折り返して並べたチップにする。信号が配線を走ってチップを順に灯し、読み出しの窓に今の検査を出す
 * - 書類と判 (`paper`): 届いた物を封筒から出した書類にし、検査を書類の行にする。光の帯が行を順に読み、行ごとに判を押す
 * - 立体の検査場 (`iso`): 届いた物を箱にし、検査を帯の上の門にする。箱が門を順にくぐり、最後に判を押されて返す箱の机へ運ばれる
 *
 * 置き場所は描く枠の幅に依らず、試す図の幅 (`TRY_LOOK.width`) で組む。狭い枠では原寸の図を窓から寄って追う。
 * 一番下に答えの欄を置き、答えか押す前の案内を出す。
 */
import { textWidth } from "./layout/measure";
import type { Point, Rect } from "./layout/scene";
import { TRY_LOOK } from "./look/try";
import type { DiagramModel } from "./schema";
import { BoardRun, DEFAULT_LOOK, lookOf, STAGE_EVENTS, type StageEvent, type StageInspect, type StageLook, type StageSpec, stageBoards, stageBoxes } from "./stage";
import { TRY_TEXT } from "./try-text";
import type { NotationLang } from "./words";
import { STAGE_TYPE, type StageAnswerBox, type StageLayout, type StageMoment, wrapText } from "./stage-layout";

/** 検査の場面の字の形 */
export const INSPECT_TYPE = {
  name: STAGE_TYPE.name,
  note: STAGE_TYPE.note,
  caption: STAGE_TYPE.over,
  test: STAGE_TYPE.name,
  value: STAGE_TYPE.answer,
  desc: STAGE_TYPE.note,
} as const;

/** 検査の場面の出来事 1 つの在り処。`n` は検査の番号 */
export interface InspectMoment {
  type: "deliver" | "unseal" | "probe" | "verdict";
  step: number;
  event: number;
  n?: number;
  ok?: boolean;
}

/** 箱 1 つの名前と一言 */
export interface InspectBox {
  id: string;
  name: string;
  note?: string;
  over?: string;
}

/** 回路と信号の置き場所 */
export interface CircuitGeom {
  kind: "circuit";
  source?: Rect;
  board: Rect;
  port: Point;
  chips: Rect[];
  reply: Rect;
  readout: Rect;
  target?: Rect;
  /** 配線の点。信号は `stops` の長さまで灯る */
  trace: Point[];
  /** 配線の頭からの長さ。`port` は鍵の口、`chips` は検査ごと、`reply` は応答のチップ */
  stops: { port: number; chips: number[]; reply: number; total: number };
  /** 物が現れる所と鍵の口の手前 */
  packetFrom: Point;
  packetTo: Point;
  wire?: [Point, Point];
}

/** 書類と判の置き場所 */
export interface PaperGeom {
  kind: "paper";
  envelope: Rect;
  doc: Rect;
  /** 行の上端。行の高さは `rowH` */
  rows: number[];
  rowH: number;
  /** 判を押す所の真ん中 */
  stamps: Point[];
  letter: Rect;
  tray?: Rect;
}

/** 立体の検査場の置き場所。`unit` は 1 目盛りの長さ、`origin` は目盛りの原点の位置 */
export interface IsoGeom {
  kind: "iso";
  unit: number;
  origin: Point;
  /** 門の目盛りの位置 */
  arches: number[];
  /** 帯の長さ、判の腕の位置、返す箱の机の始まり */
  belt: number;
  arm: number;
  desk: number;
  panel: Rect;
}

/** 試す図の置き場所 (`StageLayout`) の検査の場面の欄 */
export interface InspectLayout {
  look: StageLook;
  inspect: StageInspect;
  at: InspectBox;
  from?: InspectBox;
  to?: InspectBox;
  /** 最後に押した回の出来事 */
  moments: InspectMoment[];
  geom: CircuitGeom | PaperGeom | IsoGeom;
  /** 図に出す字。読み出しの窓と一覧の板と判と、応答を受けた箱の字 */
  words: InspectWords;
}

/** 検査の場面の図に出す字 */
export interface InspectWords {
  waiting: string;
  replyHead: string;
  passed: string;
  /** 検査ごとの「検査 1 / 5」の字と、落ちた時の字 */
  now: string[];
  failed: string[];
  /** 送る箱から物が届く字 */
  arrive: string;
  /** 全て通った時と落ちた時の応答の字と、それを受けた箱の字 */
  ok: string;
  ng: string;
  gotOk: string;
  gotNg: string;
  /** 落ちた検査の行に押す判の字 */
  stamp: string;
}

const M = TRY_LOOK.margin;
const INNER = TRY_LOOK.width - M * 2;

/** 回路の配線の長さを点ごとに積む */
function lengths(points: readonly Point[]): number[] {
  const out = [0];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1] as Point;
    const [bx, by] = points[i] as Point;
    out.push((out[i - 1] as number) + Math.hypot(bx - ax, by - ay));
  }
  return out;
}

/** 回路と信号。検査は 3 つずつの列に左から右、右から左と折り返して並べ、最後の列に応答のチップと読み出しの窓を置く */
function circuit(n: number, hasFrom: boolean, hasTo: boolean): { geom: CircuitGeom; bottom: number } {
  const cols = 3;
  const rows = Math.ceil(n / cols);
  const board: Rect = { x: M + 160, y: M, w: INNER - 160, h: 0 };
  const cy0 = board.y + 64;
  const rowGap = 78;
  const chipW = (board.w - 70 - 16 - (cols - 1) * 14) / cols;
  const chipH = 50;
  const chips: Rect[] = [];
  const centers: Point[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const col = r % 2 === 0 ? c : cols - 1 - c;
    const cx = board.x + 70 + col * (chipW + 14);
    const cy = cy0 + r * rowGap;
    chips.push({ x: cx, y: cy - chipH / 2, w: chipW, h: chipH });
    centers.push([cx + chipW / 2, cy]);
  }
  const port: Point = [board.x + 36, cy0];
  const finalTop = cy0 + rows * rowGap - chipH / 2;
  const reply: Rect = { x: board.x + 16, y: finalTop + 25, w: 150, h: chipH };
  const readout: Rect = { x: board.x + 182, y: finalTop, w: board.w - 182 - 16, h: 100 };
  board.h = finalTop + 100 + 16 - board.y;
  const source: Rect | undefined = hasFrom ? { x: M, y: cy0 - 27, w: 140, h: 54 } : undefined;
  const target: Rect | undefined = hasTo ? { x: reply.x, y: board.y + board.h + 34, w: 150, h: chipH } : undefined;

  // 配線。送る箱から鍵の口へ、チップの真ん中を書いた順に通り、列を替える所は基板の端で折り返し、最後は応答のチップへ下りる
  const start: Point = source ? [source.x + source.w, cy0] : [board.x + 8, cy0];
  const trace: Point[] = [start, port];
  const chipStops: number[] = [];
  const marks: number[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    if (i > 0 && i % cols === 0) {
      const edge = (r - 1) % 2 === 0 ? board.x + board.w - 8 : board.x + 54;
      const prev = centers[i - 1] as Point;
      trace.push([edge, prev[1]], [edge, (centers[i] as Point)[1]]);
    }
    trace.push(centers[i] as Point);
    marks.push(trace.length - 1);
  }
  const last = centers[n - 1] as Point;
  const channel = last[1] + chipH / 2 + (rowGap - chipH) / 2;
  const replyCenter: Point = [reply.x + reply.w / 2, reply.y + reply.h / 2];
  trace.push([last[0], channel], [replyCenter[0], channel], replyCenter);
  const lens = lengths(trace);
  for (const k of marks) chipStops.push(lens[k] as number);
  const geom: CircuitGeom = {
    kind: "circuit",
    ...(source ? { source } : {}),
    board,
    port,
    chips,
    reply,
    readout,
    ...(target ? { target } : {}),
    trace,
    stops: { port: lens[1] as number, chips: chipStops, reply: lens[lens.length - 1] as number, total: lens[lens.length - 1] as number },
    packetFrom: [start[0] + 30, cy0],
    packetTo: [port[0] - 46, cy0],
    ...(target ? { wire: [[reply.x + reply.w / 2, reply.y + reply.h], [target.x + target.w / 2, target.y]] as [Point, Point] } : {}),
  };
  return { geom, bottom: (target ?? board).y + (target ?? board).h };
}

/** 書類と判。左に封筒、真ん中に検査を行にした書類、右に応答の手紙と返す箱の受け皿を置く */
function paper(n: number, hasTo: boolean): { geom: PaperGeom; bottom: number } {
  const rowH = 60;
  const doc: Rect = { x: M + 140, y: M, w: 384, h: 0 };
  const rows = Array.from({ length: n }, (_, i) => doc.y + 60 + i * rowH);
  doc.h = Math.max(60 + n * rowH + 12, 300);
  const stamps: Point[] = rows.map((y) => [doc.x + doc.w - 40, y + rowH / 2]);
  const right = { x: doc.x + doc.w + 24, w: M + INNER - (doc.x + doc.w + 24) };
  const tray: Rect | undefined = hasTo ? { x: right.x, y: doc.y + doc.h - 100, w: right.w, h: 100 } : undefined;
  const letter: Rect = { x: right.x, y: (tray?.y ?? doc.y + doc.h) - 150, w: right.w, h: 130 };
  return { geom: { kind: "paper", envelope: { x: M, y: M + 40, w: 116, h: 76 }, doc, rows, rowH, stamps, letter, ...(tray ? { tray } : {}) }, bottom: doc.y + doc.h };
}

/** 立体の検査場の目盛りから画面の位置 */
export function isoPoint(g: Pick<IsoGeom, "unit" | "origin">, x: number, y: number, z: number): Point {
  const cx = g.unit * 0.866;
  const cy = g.unit * 0.5;
  return [g.origin[0] + (x - y) * cx, g.origin[1] + (x + y) * cy - z * g.unit];
}

/** 立体の検査場。帯の上に門を並べ、右に検査の一覧の板を置く。帯が板に掛からない大きさまで目盛りを縮める */
function iso(n: number, panelRows: number, labelW: number): { geom: IsoGeom; bottom: number } {
  const panelW = 210;
  const arches = Array.from({ length: n }, (_, i) => 1.6 * (i + 1));
  const arm = 1.6 * n + 1.2;
  const belt = 1.6 * n + 2;
  const desk = belt + 0.4;
  const avail = INNER - panelW - 24;
  // 一番左は送る箱の塔の手前の角、一番右は返す箱の机の奥の角と机の下の字
  const span = (unit: number): [number, number] => {
    const cx = unit * 0.866;
    const left = (-1.6 - 1.2) * cx;
    const right = Math.max((desk + 1.4 + 0.15) * cx, (desk + 0.7 - 0.6) * cx + labelW / 2);
    return [left, right];
  };
  let unit = 36;
  for (;;) {
    const [l, r] = span(unit);
    if (r - l <= avail || unit <= 18) break;
    unit -= 1;
  }
  const [left] = span(unit);
  const probe: Pick<IsoGeom, "unit" | "origin"> = { unit, origin: [0, 0] };
  // 一番上は送る箱の塔の名前と最初の門の札、一番下は返す箱の机の下の字
  const tops = [isoPoint(probe, -1.6, 0, 1.4)[1] - 20, isoPoint(probe, arches[0] ?? 0, 0.6, 1.55)[1] - 30];
  const top = Math.min(...tops);
  const origin: Point = [M - left + 4, M - top];
  const g: IsoGeom = { kind: "iso", unit, origin, arches, belt, arm, desk, panel: { x: M + INNER - panelW, y: M, w: panelW, h: 0 } };
  g.panel.h = 70 + panelRows * 20 + 96;
  const deskBottom = isoPoint(g, desk + 1.4, 1.35, 0)[1];
  const labels = isoPoint(g, desk + 0.7, 0.6, 0.25)[1] + 50;
  return { geom: g, bottom: Math.max(deskBottom, labels, g.panel.y + g.panel.h) };
}

/** 箱の名前と一言。`rename` で替えた名前はここでは使わず、描く時に様子から引く */
function boxOf(spec: StageSpec, id: string | undefined): InspectBox | undefined {
  if (id === undefined) return undefined;
  const box = stageBoxes(spec).find((b) => b.id === id);
  return { id, name: box?.name ?? id, ...(box?.note !== undefined ? { note: box.note } : {}), ...(box?.over !== undefined ? { over: box.over } : {}) };
}

/** 検査の場面の置き場所 */
export function layoutInspect(diagram: DiagramModel, lang: NotationLang): { width: number; height: number; stage: StageLayout } {
  const spec = diagram.try?.stage as StageSpec;
  const inspect = spec.inspect as StageInspect;
  const S = TRY_LOOK.stage;
  const look = lookOf(spec, diagram.steps) ?? DEFAULT_LOOK;
  const at = boxOf(spec, inspect.at) as InspectBox;
  const from = boxOf(spec, inspect.from);
  const to = boxOf(spec, inspect.to);

  // 段ごとの様子と、出来事ごとの様子。検査の場面の出来事は最後に押した回の分だけを動かす
  const states = stageBoards(spec, diagram.steps, lang);
  const run = new BoardRun(spec, lang);
  const moments: StageMoment[] = [{ step: -1, event: -1, board: run.board(() => undefined) }];
  let marks: InspectMoment[] = [];
  diagram.steps.forEach((step, s) => {
    step.events.forEach((event, k) => {
      if (!STAGE_EVENTS.has(event.type)) return;
      const e = event as unknown as StageEvent;
      if (e.type === "round") marks = [];
      if (e.type === "deliver" || e.type === "unseal") marks.push({ type: e.type, step: s, event: k });
      if (e.type === "probe") marks.push({ type: "probe", step: s, event: k, n: e.n, ok: e.ok });
      if (e.type === "verdict") marks.push({ type: "verdict", step: s, event: k, ok: e.ok });
      run.apply(e);
      moments.push({ step: s, event: k, board: run.board(() => undefined) });
    });
  });

  const n = inspect.tests.length;
  const w = TRY_TEXT[lang];
  const statusW = Math.max(...[to?.note ?? "", ...moments.map((mo) => (to ? (mo.board.boxes[to.id]?.status ?? "") : ""))].map((t) => textWidth(t, INSPECT_TYPE.note)));
  const placed = look === "paper" ? paper(n, to !== undefined) : look === "iso" ? iso(n, n, Math.max(statusW, textWidth(to?.name ?? "", INSPECT_TYPE.name))) : circuit(n, from !== undefined, to !== undefined);

  // 答えの欄。答えと理由と押す前の案内のうち、折り返した行が最も多い物の高さにする
  let y = placed.bottom + S.bandGap;
  const aw = INNER - S.answerPad * 2;
  const wait = spec.wait ?? spec.press.text;
  const heightOf = (a: { text: string; say?: string } | undefined): number =>
    a === undefined ? 0 : wrapText(a.text, STAGE_TYPE.answer, aw).length * S.line.answer + (a.say === undefined ? 0 : S.sayGap + wrapText(a.say, STAGE_TYPE.say, aw).length * S.line.say);
  const answerH = Math.max(heightOf({ text: wait }), ...moments.map((mo) => heightOf(mo.board.answer)), S.line.answer);
  const answer: StageAnswerBox = { rect: { x: M, y, w: INNER, h: answerH + S.answerPad * 2 }, x: M + S.answerPad, w: aw };
  y += answer.rect.h;
  const layout: InspectLayout = {
    look,
    inspect,
    at,
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    moments: marks,
    geom: placed.geom,
    words: {
      waiting: w.inspectWaiting,
      replyHead: w.inspectReplyHead,
      passed: w.inspectPassed,
      now: inspect.tests.map((_, i) => w.inspectNow(i + 1, n)),
      failed: inspect.tests.map((t) => w.inspectFailed(t.why)),
      arrive: w.inspectArrive(inspect.item, from?.name),
      ok: inspect.ok ?? "OK",
      ng: inspect.ng ?? "NG",
      gotOk: w.inspectGot(inspect.ok ?? "OK"),
      gotNg: w.inspectGot(inspect.ng ?? "NG"),
      stamp: w.inspectStamp,
    },
  };
  return { width: TRY_LOOK.width, height: y + M, stage: { states, moments, passes: [], bands: [], cards: {}, answer, wait, more: {}, inspect: layout } };
}
