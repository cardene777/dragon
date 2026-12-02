/**
 * 試す図の舞台 (#3593) の置き場所。
 *
 * 帯 (`group`) を上から積み、帯の中に箱を札として横に並べる。札が帯の幅に収まらない時は、収まる数ずつ次の列へ送る。
 * 札は上から、名前の上の小さな字 (`over`)、名前、一言 (`note`)、状態の字 (`note` の行の字)、台帳の行、畳んだ行の数、着いた札を置く受け皿の順に組む。
 * 状態の字と台帳の行と受け皿は、段の行が名指しうる箱にだけ置く。名札の所の `{欄}` と `{ほか}` は `for` を持つ箱のどれかを名指しうる。
 * 一番下に答えの欄を置き、答えか押す前の案内を出す。
 * 段ごとの様子 (`states`) と、様子を替える出来事ごとの様子 (`moments`) を、今の原本の段から作る。札が走る出来事 (`pass`) は様子を替えない。
 * 字は札の幅で折り返し、決めた行に収まらない字は末尾を「…」にする。
 */
import { textWidth } from "./layout/measure";
import type { Rect } from "./layout/scene";
import { TRY_LOOK } from "./look/try";
import { READABLE_PX, type TextStyle, TYPE } from "./look/values";
import type { DiagramModel } from "./schema";
import { type Board, BoardRun, STAGE_EVENTS, type StageEvent, type StageSpec, stageBoxes, stageBoards } from "./stage";
import { TRY_TEXT } from "./try-text";
import type { NotationLang } from "./words";
import type { InspectLayout } from "./inspect-layout";

/** 舞台の字の形 */
export const STAGE_TYPE = {
  band: TYPE.tryTitle,
  over: TYPE.tryCaption,
  name: TYPE.tryChip,
  note: TYPE.tryHint,
  status: TYPE.tryCaption,
  row: TYPE.tryRowKey,
  more: TYPE.tryHint,
  chip: TYPE.tryCaption,
  answer: TYPE.tryLink,
  say: TYPE.tryHint,
} as const satisfies Record<string, TextStyle>;

/** 札の 1 行の字。`y` は基準線 */
export interface StageText {
  text: string;
  x: number;
  y: number;
}

/** 札 1 つの置き場所 */
export interface StageCard {
  id: string;
  rect: Rect;
  /** 字の左端 */
  x: number;
  /** 字を置ける幅 */
  w: number;
  over: StageText[];
  /** 名前の基準線。名前は選んだ値で替わるので、出来事ごとに字を決める */
  nameY: number;
  note: StageText[];
  /** 状態の字の札の上端。状態を名指されない箱は持たない */
  statusY?: number;
  /** 状態の字の行の数 (1 か 2) と札の高さ */
  statusLines: number;
  statusH: number;
  /** 台帳の行の上端。上から古い順 */
  rowsY: number[];
  /** 台帳の 1 行の字の行の数 (1 か 2) と升の高さ */
  rowLines: number;
  rowH: number;
  /** 畳んだ行の数の字の基準線。台帳を持たない箱は持たない */
  moreY?: number;
  /** 着いた札を置く受け皿。札が着かない箱は持たない */
  tray?: Rect;
}

/** 帯 1 つの置き場所 */
export interface StageBand {
  name: string;
  label: StageText;
  rect: Rect;
}

/** 様子を替えた出来事と、その後の舞台の様子。最初の 1 つは段の前 (`step` が -1) */
export interface StageMoment {
  step: number;
  event: number;
  board: Board;
}

/** 札が走る出来事 */
export interface StagePass {
  step: number;
  event: number;
  from: string;
  to: string[];
  label: string;
}

/** 答えの欄。`x` と `w` は字の左端と字を置ける幅 */
export interface StageAnswerBox {
  rect: Rect;
  x: number;
  w: number;
}

/** 試す図の置き場所 (`TryLayout`) の舞台の欄 */
export interface StageLayout {
  /** 段ごとの、その段の出来事を全て当てた後の様子 */
  states: Board[];
  moments: StageMoment[];
  passes: StagePass[];
  bands: StageBand[];
  cards: Record<string, StageCard>;
  answer: StageAnswerBox;
  /** 押す前の案内 */
  wait: string;
  /** 畳んだ行の数ごとの字 */
  more: Record<string, string>;
  /** 検査の場面 (#3597) の置き場所。検査の場面を持つ舞台だけが持つ */
  inspect?: InspectLayout;
}

const S = TRY_LOOK.stage;

/** 字を幅 `w` で折り返す。英数字の語は分けず、和文は 1 字ずつ折る。`most` 行に収まらなければ最後の行の末尾を「…」にする */
export function wrapText(text: string, style: TextStyle, w: number, most = Number.POSITIVE_INFINITY): string[] {
  const pieces = text.match(/[\x21-\x7e]+|\s+|./gu) ?? [];
  const lines: string[] = [];
  let line = "";
  for (const piece of pieces) {
    const next = line + piece;
    if (line === "" || textWidth(next.trimEnd(), style) <= w) {
      line = line === "" ? piece.trimStart() : next;
      continue;
    }
    lines.push(line.trimEnd());
    line = piece.trimStart();
    // 1 語が幅より長い時は字ごとに折る
    while (line.length > 1 && textWidth(line, style) > w) {
      let cut = line.length - 1;
      while (cut > 1 && textWidth(line.slice(0, cut), style) > w) cut--;
      lines.push(line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  if (line.trimEnd() !== "") lines.push(line.trimEnd());
  if (lines.length <= most) return lines;
  const kept = lines.slice(0, most);
  kept[most - 1] = clip(`${kept[most - 1] ?? ""}${lines[most] ?? ""}`, style, w);
  return kept;
}

/** 字を幅 `w` に収める。収まらなければ末尾を「…」にする */
export function clip(text: string, style: TextStyle, w: number): string {
  if (textWidth(text, style) <= w) return text;
  const chars = Array.from(text);
  while (chars.length > 0 && textWidth(`${chars.join("")}…`, style) > w) chars.pop();
  return `${chars.join("").trimEnd()}…`;
}

/** 段の行の名札が名指しうる箱。`{…}` は `for` を持つ箱のどれか */
function reach(spec: StageSpec, refs: readonly string[]): Set<string> {
  const fors = stageBoxes(spec).filter((b) => b.for !== undefined).map((b) => b.id);
  return new Set(refs.flatMap((ref) => (ref.startsWith("{") ? fors : [ref])));
}

/** 試す図の舞台の置き場所。`width` は描く枠の幅で、渡すと札が読めない幅で枠の幅に組む */
export function layoutStage(diagram: DiagramModel, lang: NotationLang, width?: number): { width: number; height: number; stage: StageLayout } {
  const spec = diagram.try?.stage as StageSpec;
  const T = TRY_LOOK;
  const readable = width === undefined || (width / T.width) * TYPE.boxName.size >= READABLE_PX;
  const W = readable ? T.width : Math.max(S.least, width);
  const inner = W - T.margin * 2;
  const lines = spec.script.flatMap((s) => s.lines);
  const statusAt = reach(spec, lines.flatMap((l) => (l.type === "status" ? l.at : [])));
  const ledgerAt = reach(spec, lines.flatMap((l) => (l.type === "ledger" ? l.at : [])));
  const passTo = reach(spec, lines.flatMap((l) => (l.type === "pass" ? l.to : [])));
  /** 箱ごとに出す台帳の行の数。`rows` を書かない箱は `S.rows` 行 */
  const capOf = (id: string): number => {
    const box = stageBoxes(spec).find((b) => b.id === id);
    return box?.rows ?? (ledgerAt.has(id) ? S.rows : 0);
  };

  // 段ごとの様子と、様子を替える出来事ごとの様子
  const states = stageBoards(spec, diagram.steps);
  const run = new BoardRun(spec);
  const moments: StageMoment[] = [{ step: -1, event: -1, board: run.board(capOf) }];
  const passes: StagePass[] = [];
  diagram.steps.forEach((step, s) => {
    step.events.forEach((event, k) => {
      if (!STAGE_EVENTS.has(event.type)) return;
      const e = event as unknown as StageEvent;
      if (e.type === "pass") {
        passes.push({ step: s, event: k, from: e.from, to: e.to, label: e.label });
        return;
      }
      run.apply(e);
      moments.push({ step: s, event: k, board: run.board(capOf) });
    });
  });

  // 札を帯の幅に並べる。札の幅は `S.card` を上限にし、`S.least` より狭くなる時は列を減らす
  const bands: StageBand[] = [];
  const cards: Record<string, StageCard> = {};
  let y = T.margin;
  for (const group of spec.groups) {
    const labelY = y + STAGE_TYPE.band.size;
    bands.push({ name: group.name, label: { text: clip(group.name, STAGE_TYPE.band, inner), x: T.margin, y: labelY }, rect: { x: T.margin, y: labelY + S.labelGap, w: inner, h: 0 } });
    const band = bands[bands.length - 1] as StageBand;
    const room = inner - S.bandPad * 2;
    const columns = Math.max(1, Math.min(group.boxes.length, Math.floor((room + S.gap) / (S.cardLeast + S.gap))));
    const cardW = Math.min(S.card, (room - (columns - 1) * S.gap) / columns);
    const used = columns * cardW + (columns - 1) * S.gap;
    let rowTop = band.rect.y + S.bandPad;
    for (let first = 0; first < group.boxes.length; first += columns) {
      const row = group.boxes.slice(first, first + columns);
      const built = row.map((box, i) => {
        const x = band.rect.x + S.bandPad + (room - used) / 2 + i * (cardW + S.gap);
        const tx = x + S.pad;
        const tw = cardW - S.pad * 2;
        let cy = rowTop + S.pad;
        const over = box.over === undefined ? [] : wrapText(box.over, STAGE_TYPE.over, tw, 2).map((text) => ({ text, x: tx, y: (cy += S.line.over) - S.base.over }));
        const nameY = (cy += S.line.name) - S.base.name;
        const note = box.note === undefined ? [] : wrapText(box.note, STAGE_TYPE.note, tw, 2).map((text) => ({ text, x: tx, y: (cy += S.line.note) - S.base.note }));
        // 今の原本で出る字が札に収まらない時だけ、台帳の行と状態の字を 2 行に折り返す
        const inside = tw - S.chip.padX * 2;
        const linesOf = (texts: string[], style: TextStyle): number => Math.min(2, Math.max(1, ...texts.map((t) => wrapText(t, style, inside).length)));
        const boards = moments.map((mo) => mo.board.boxes[box.id]);
        const statusLines = linesOf(boards.flatMap((b) => (b?.status === undefined ? [] : [b.status])), STAGE_TYPE.status);
        const statusH = S.line.status + (statusLines - 1) * S.wrap.status;
        const rowLines = linesOf(boards.flatMap((b) => (b?.rows ?? []).map((r) => r.text)), STAGE_TYPE.row);
        const rowH = S.line.row + (rowLines - 1) * S.wrap.row;
        let statusY: number | undefined;
        if (statusAt.has(box.id)) {
          cy += S.sectionGap;
          statusY = cy;
          cy += statusH;
        }
        const rowsY: number[] = [];
        const cap = capOf(box.id);
        if (cap > 0) cy += S.sectionGap;
        for (let r = 0; r < cap; r++) {
          rowsY.push(cy);
          cy += rowH + S.rowGap;
        }
        let moreY: number | undefined;
        if (cap > 0) moreY = (cy += S.line.more) - S.base.more;
        let tray: Rect | undefined;
        if (passTo.has(box.id)) {
          cy += S.sectionGap;
          tray = { x: tx, y: cy, w: tw, h: S.tray };
          cy += S.tray;
        }
        const card: StageCard = { id: box.id, rect: { x, y: rowTop, w: cardW, h: cy + S.pad - rowTop }, x: tx, w: tw, over, nameY, note, rowsY, rowLines, rowH, statusLines, statusH, ...(statusY !== undefined ? { statusY } : {}), ...(moreY !== undefined ? { moreY } : {}), ...(tray ? { tray } : {}) };
        return card;
      });
      const h = Math.max(...built.map((c) => c.rect.h));
      for (const card of built) {
        // 列の札の高さを揃え、受け皿は札の下端に寄せる
        if (card.tray) card.tray.y += h - card.rect.h;
        card.rect.h = h;
        cards[card.id] = card;
      }
      rowTop += h + S.gap;
    }
    band.rect.h = rowTop - S.gap + S.bandPad - band.rect.y;
    y = band.rect.y + band.rect.h + S.bandGap;
  }

  // 答えの欄。答えと理由と押す前の案内のうち、折り返した行が最も多い物の高さにする
  const aw = inner - S.answerPad * 2;
  const wait = spec.wait ?? spec.press.text;
  const heightOf = (a: { text: string; say?: string } | undefined): number =>
    a === undefined
      ? 0
      : wrapText(a.text, STAGE_TYPE.answer, aw).length * S.line.answer + (a.say === undefined ? 0 : S.sayGap + wrapText(a.say, STAGE_TYPE.say, aw).length * S.line.say);
  const answerH = Math.max(heightOf({ text: wait }), ...moments.map((mo) => heightOf(mo.board.answer)), S.line.answer);
  const answer: StageAnswerBox = { rect: { x: T.margin, y, w: inner, h: answerH + S.answerPad * 2 }, x: T.margin + S.answerPad, w: aw };
  y += answer.rect.h;
  const more: Record<string, string> = {};
  for (const mo of moments) for (const box of Object.values(mo.board.boxes)) if (box.more > 0) more[String(box.more)] = TRY_TEXT[lang].tryMoreRows(box.more);
  return { width: W, height: y + T.margin, stage: { states, moments, passes, bands, cards, answer, wait, more } };
}
