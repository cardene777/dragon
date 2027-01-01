/**
 * 物の集まりの図 (`stock`、#4178) の並べ方。
 *
 * 段を順に追い、物が作られ、使われ、入れ物から受け皿 (区画の見え方では使用済みの区画) へ移る様子を段ごとの居場所 (`items`) にする。
 * 入れ物の中の物は席を持ち、使われない物はどの段でも同じ席に在り、作った物は使った物が空けた席に入る (空いた席が無ければ席を足す)。
 * 見え方は 4 つ。既定 (`gate`) は左の縁に口のある入れ物と口の前の門と門の下の受け皿、`[look: zones]` は未使用と使用済みの 2 つの区画と境に架かる橋、
 * 入れ物を宣言しない図 (`frame`) は出来事を入力と作った物を中に持つ枠にし、`[shape: chain]` (`chain`) は出来事を札に、物を作った出来事から使った出来事へ入る線にする。
 * 枠の幅に狭い幅を渡した時は、部品を上から下へ積み、入れ物を下に置く。連なりの形は出来事を上から下へ並べる。
 * 描き方 (`render/stock.ts`) を読まない
 */
import { textWidth } from "../../layout/measure";
import type { Layout, Point, Rect } from "../../layout/scene";
import { wrap } from "../../layout/wrap";
import { STOCK_LOOK, STOCK_TYPE } from "../../look/stock";
import type { DiagramModel } from "../../schema";
import { diffText, type Money, moneyOf, totalText } from "../../stock/amount";
import type { StockEventDecl, StockSpec, StockStepEvent } from "../../stock/types";
import type { NotationLang } from "../../words";
import { operationLook, withOperation } from "../../blocks/box/operation";
import { stockReader } from "../../layout/stock/reader-layout";
import { chainReader } from "../../layout/stock/chain-reader";
import type { KindOptions } from "../kind-parts";

const L = STOCK_LOOK;
const T = STOCK_TYPE;

/** 図に出す字。言葉ごとに持つ */
export const STOCK_TEXT = {
  ja: { tray: "使った物 (入れ物の外)", unused: "未使用", used: "使用済み", outside: "入れ物の外" },
  en: {
    tray: "Used (outside the pool)",
    unused: "Unused",
    used: "Used",
    outside: "Outside the pool",
  },
} as const;

export type StockWords = (typeof STOCK_TEXT)[NotationLang];

/** 物の居場所。入れ物の中、受け皿、未使用の区画、使用済みの区画、出来事の枠の中、入れ物の外 */
export type StockPlace = "container" | "tray" | "unused" | "used" | "frame" | "loose";

/** 出来事の形。口に立つ門、入れ物の無い図の枠、区画の境に架かる橋、連なりの札 */
export type StockForm = "gate" | "frame" | "bridge" | "dot";

/** 出来事の置き場。`lines` と `noteLines` は折った名前と説明、`stub` は前の履歴を省いた出来事の切れ端 */
export interface StockEventSeat extends Rect {
  id: string;
  name: string;
  form: StockForm;
  lines: string[];
  noteLines: string[];
  stub?: Rect;
}

/** 物のカードの中身 */
export interface StockCard {
  id: string;
  name: string;
  amount?: string;
  lock?: string;
}

/**
 * 段 `step` の物の居場所。`state` は前から在る (`kept`)、その段で作った (`made`)、使われた (`used`)。
 * `from` はその段で動き始める所で、使った物は前の段の居場所、作った物は作った出来事の上。`event` は動かした出来事の段の中の番号。
 * `pick` は印を付ける段だけが持ち、`pickAt` は印を付けた出来事の段の中の番号
 */
export interface StockSeat extends Rect, StockCard {
  step: number;
  place: StockPlace;
  state: "kept" | "made" | "used";
  /** その段より前に使われた物 */
  spent: boolean;
  from?: Rect;
  event?: number;
  pick?: "on" | "off";
  pickAt?: number;
}

/** 連なりの形の段ごとの物の線。`from` は作った出来事、`to` は使った出来事 (使われていない線は持たない)、`label` は名前の字の左の基準点 */
export interface StockLineSeat extends StockCard {
  item: string;
  step: number;
  from: string;
  to?: string;
  points: Point[];
  label: Point;
  pick?: "on" | "off";
  pickAt?: number;
  event?: number;
}

/** 札。合計 (`sum`)、差 (`diff`)、断り (`refusal`)。`lines` は折った札の名前、`value` は合計か式か理由。`at` は出した段の出来事の番号 */
export interface StockTag extends Rect {
  kind: "sum" | "diff" | "refusal";
  step: number;
  event?: string;
  lines: string[];
  value: string;
  at?: number;
}

/** 段 `step` の出来事から物への参照の線。`state` は指す (`pointed`)、証明が条件を満たした (`unlocked`)、断られた (`refused`) */
export interface StockRef {
  step: number;
  event: string;
  item: string;
  input?: string;
  points: Point[];
  state: "pointed" | "unlocked" | "refused";
  at?: number;
  /** 段の中で状態を変えた出来事の番号 */
  change?: number;
}

/** 段 `step` の規則の印。確かめる段だけが持つ */
export interface StockMark {
  step: number;
  rule: string;
  mark: "pass" | "fail" | "skip";
  value?: string;
  at: number;
}

/** 規則の行 */
export interface StockRuleSeat extends Rect {
  id: string;
  no: number;
  name: string;
}

/** 表の行の置き場 */
export interface StockRowSeat extends Rect {
  id: string;
  name: string;
}

/** 段 `step` の表の行の値。`old` は書き換えた段の前の値、`at` は書き換えた出来事の段の中の番号 */
export interface StockRowValue {
  step: number;
  row: string;
  now: string;
  old?: string;
  pick?: boolean;
  at?: number;
}

/** 段 `step` の `set ... [by]` の線。出来事から行へ引く */
export interface StockBy {
  step: number;
  event: string;
  row: string;
  points: Point[];
  at: number;
}

/** 段 `step` の順番の帯のチップ。`no` は `line` で付けた順番、`mark` は確かめた結果 */
export interface StockChip extends Rect {
  step: number;
  event: string;
  name: string;
  no?: number;
  mark?: "pass" | "fail";
}

/** 段 `step` の出来事の枠の中の入力の札 */
export interface StockInputSeat extends Rect {
  step: number;
  id: string;
  event: string;
  item: string;
  itemName: string;
  proof?: string;
  unlocked: boolean;
  at?: number;
  unlockAt?: number;
}

/** `pick unused` の段の、開いた端の線と入れ物の中の同じ物を結ぶ点線 */
export interface StockLink {
  step: number;
  item: string;
  points: Point[];
  at?: number;
}

/** 段 `step` の入れ物か表の説明 */
export interface StockNote {
  step: number;
  target: "pool" | "table";
  text: string;
  /** その段で書き換えた出来事の番号 */
  at?: number;
}

/** 段 `step` に出来事が関わる (光らせる) か、断られている */
export interface StockLit {
  step: number;
  event: string;
  refused: boolean;
  at?: number;
}

export interface StockLayout extends Layout {
  kind: "stock";
  look: "gate" | "zones" | "chain";
  narrow: boolean;
  words: StockWords;
  container?: Rect & { mouth?: Rect; name: string; note?: string };
  tray?: Rect;
  zones?: { unused: Rect; used: Rect; name: string };
  table?: Rect & {
    rows: StockRowSeat[];
    name: string;
    key?: string;
    value?: string;
    head: Rect;
    valueX: number;
  };
  queue?: Rect & { name: string };
  events: StockEventSeat[];
  rules: StockRuleSeat[];
  items: StockSeat[];
  lines: StockLineSeat[];
  tags: StockTag[];
  refs: StockRef[];
  marks: StockMark[];
  values: StockRowValue[];
  bys: StockBy[];
  chips: StockChip[];
  inputs: StockInputSeat[];
  links: StockLink[];
  notes: StockNote[];
  lit: StockLit[];
}

/** 物の今 */
interface Life extends StockCard {
  /** 入れ物の中に作られたか宣言された物 */
  pooled: boolean;
  /** 作った段。最初の段より前から在る物は -1 */
  made: number;
  madeBy?: string;
  madeAt?: number;
  used?: number;
  usedBy?: string;
  usedAt?: number;
}

/** 段ごとの動き。並べ方を決める前に段を順に追って数える */
export interface Story {
  lives: Map<string, Life>;
  /** 段ごとの入れ物の席。席の番号から物の名札 */
  pool: (string | undefined)[][];
  /** 段ごとの受け皿の物。使った順 */
  tray: string[][];
  /** 段ごとの、印を付けた物と表の行と印を付けた出来事の番号。印を付けない段は持たない */
  picks: (Map<string, number> | undefined)[];
  sums: { step: number; name: string; value: string; at: number }[];
  diffs: { step: number; event: string; name: string; value: string; at: number }[];
  refusals: { step: number; event: string; reason: string; at: number }[];
  refs: Omit<StockRef, "points">[];
  marks: StockMark[];
  values: StockRowValue[];
  bys: { step: number; event: string; row: string; at: number }[];
  chips: { step: number; event: string; no?: number; mark?: "pass" | "fail" }[];
  inputs: Omit<StockInputSeat, keyof Rect | "itemName">[];
  notes: StockNote[];
  lit: StockLit[];
  /** 出来事が初めて現れた段 */
  first: Map<string, number>;
  /** 出来事ごとの入力が指す物と作った物 */
  given: Map<string, string[]>;
  madeBy: Map<string, string[]>;
}

/** 段の中の行が関わる出来事の名札 */
function actorOf(event: StockStepEvent): string | undefined {
  switch (event.type) {
    case "stock-input":
    case "stock-point":
    case "stock-use":
    case "stock-make":
    case "stock-check":
    case "stock-refuse":
    case "stock-diff":
      return event.event;
    case "stock-set":
      return event.by;
    default:
      return undefined;
  }
}

/** 段を順に追い、物の居場所と札と印を数える */
function tell(spec: StockSpec, steps: DiagramModel["steps"]): Story {
  const pooled = spec.pool !== undefined;
  const lives = new Map<string, Life>();
  for (const item of spec.items ?? [])
    lives.set(item.id, {
      id: item.id,
      name: item.name,
      ...(item.amount !== undefined ? { amount: item.amount } : {}),
      ...(item.lock !== undefined ? { lock: item.lock } : {}),
      pooled: pooled && item.in !== undefined,
      made: -1,
    });
  const slots: (string | undefined)[] = (spec.items ?? [])
    .filter((item) => pooled && item.in !== undefined)
    .map((item) => item.id);
  const tray: string[] = [];
  const story: Story = {
    lives,
    pool: [],
    tray: [],
    picks: [],
    sums: [],
    diffs: [],
    refusals: [],
    refs: [],
    marks: [],
    values: [],
    bys: [],
    chips: [],
    inputs: [],
    notes: [],
    lit: [],
    first: new Map(),
    given: new Map(),
    madeBy: new Map(),
  };
  const rows = new Map((spec.table?.rows ?? []).map((row) => [row.id, row.value]));
  const refs: { event: string; item: string; input?: string; state: StockRef["state"] }[] = [];
  const inputs: { id: string; event: string; item: string; proof?: string; unlocked: boolean }[] =
    [];
  const arrived: string[] = [];
  const refused = new Set<string>();
  let order: string[] | undefined;
  const results = new Map<string, "pass" | "fail">();
  const notes: Partial<Record<"pool" | "table", string>> = {};
  if (spec.pool?.note !== undefined) notes.pool = spec.pool.note;
  const seen = (event: string, s: number): void => {
    if (!story.first.has(event)) story.first.set(event, s);
    if (!arrived.includes(event)) arrived.push(event);
  };
  const moneyAll = (ids: readonly string[]): Money[] =>
    ids.flatMap((id) => {
      const money = moneyOf(lives.get(id)?.amount);
      return money ? [money] : [];
    });
  steps.forEach((step, s) => {
    let pick: Map<string, number> | undefined;
    const fresh = new Map<string, number>();
    const acting = new Map<string, number>();
    const noted = new Map<"pool" | "table", number>();
    let checking:
      | { event: string; at: number; fails: { rule: string; value?: string; stop?: true }[] }
      | undefined;
    const settle = (): void => {
      if (!checking) return;
      const { at, fails, event } = checking;
      let stopped = false;
      for (const rule of spec.rules ?? []) {
        const failed = fails.find((f) => f.rule === rule.id);
        const mark: StockMark["mark"] = stopped ? "skip" : failed ? "fail" : "pass";
        story.marks.push({
          step: s,
          rule: rule.id,
          mark,
          ...(failed?.value !== undefined && !stopped ? { value: failed.value } : {}),
          at,
        });
        if (failed?.stop) stopped = true;
      }
      results.set(event, fails.length > 0 ? "fail" : "pass");
      checking = undefined;
    };
    step.events.forEach((raw, e) => {
      const event = raw as StockStepEvent;
      const actor = actorOf(event);
      if (actor !== undefined && !acting.has(actor)) acting.set(actor, e);
      switch (event.type) {
        case "stock-input": {
          seen(event.event, s);
          inputs.push({
            id: event.id,
            event: event.event,
            item: event.item,
            ...(event.proof !== undefined ? { proof: event.proof } : {}),
            unlocked: false,
          });
          fresh.set(`input:${event.id}`, e);
          refs.push({ event: event.event, item: event.item, input: event.id, state: "pointed" });
          fresh.set(`ref:${event.event}:${event.item}`, e);
          story.given.set(event.event, [...(story.given.get(event.event) ?? []), event.item]);
          break;
        }
        case "stock-point":
          seen(event.event, s);
          for (const item of event.items) {
            if (!refs.some((r) => r.event === event.event && r.item === item))
              refs.push({ event: event.event, item, state: "pointed" });
            fresh.set(`ref:${event.event}:${item}`, e);
          }
          break;
        case "stock-unlock": {
          const input = inputs.find((i) => i.id === event.input);
          if (!input) break;
          input.unlocked = true;
          fresh.set(`unlock:${input.id}`, e);
          const ref = refs.find((r) => r.input === input.id);
          if (ref) {
            ref.state = "unlocked";
            fresh.set(`change:${ref.event}:${ref.item}`, e);
          }
          if (!acting.has(input.event)) acting.set(input.event, e);
          break;
        }
        case "stock-use":
          seen(event.event, s);
          for (const id of event.items) {
            const life = lives.get(id);
            if (!life) continue;
            life.used = s;
            life.usedBy = event.event;
            life.usedAt = e;
            const slot = slots.indexOf(id);
            if (slot >= 0) slots[slot] = undefined;
            if (pooled) tray.push(id);
            // 使った出来事の指す線は、物が門を通って外へ出るので消す
            const index = refs.findIndex(
              (r) => r.event === event.event && r.item === id && r.input === undefined,
            );
            if (index >= 0) refs.splice(index, 1);
          }
          break;
        case "stock-make": {
          seen(event.event, s);
          lives.set(event.id, {
            id: event.id,
            name: event.name,
            ...(event.amount !== undefined ? { amount: event.amount } : {}),
            ...(event.lock !== undefined ? { lock: event.lock } : {}),
            pooled,
            made: s,
            madeBy: event.event,
            madeAt: e,
          });
          story.madeBy.set(event.event, [...(story.madeBy.get(event.event) ?? []), event.id]);
          if (pooled) {
            const free = slots.indexOf(undefined);
            if (free >= 0) slots[free] = event.id;
            else slots.push(event.id);
          }
          break;
        }
        case "stock-check":
          settle();
          seen(event.event, s);
          checking = { event: event.event, at: e, fails: [] };
          break;
        case "stock-fail":
          checking?.fails.push({
            rule: event.rule,
            ...(event.value !== undefined ? { value: event.value } : {}),
            ...(event.stop ? { stop: true as const } : {}),
          });
          break;
        case "stock-refuse":
          seen(event.event, s);
          story.refusals.push({ step: s, event: event.event, reason: event.reason, at: e });
          refused.add(event.event);
          results.set(event.event, "fail");
          // 断った出来事の指す線のうち、使われた物を指す線を赤にする
          for (const ref of refs)
            if (ref.event === event.event && lives.get(ref.item)?.used !== undefined) {
              ref.state = "refused";
              fresh.set(`change:${ref.event}:${ref.item}`, e);
            }
          break;
        case "stock-line":
          for (const id of event.events) seen(id, s);
          order = [...event.events];
          break;
        case "stock-pick": {
          pick ??= new Map<string, number>();
          const picked = event.unused
            ? [...lives.values()].filter((life) => life.used === undefined).map((life) => life.id)
            : (event.items ?? []);
          for (const id of picked) if (!pick.has(id)) pick.set(id, e);
          if (event.sum !== undefined)
            story.sums.push({
              step: s,
              name: event.sum,
              value: totalText(moneyAll(picked.filter((id) => lives.has(id)))),
              at: e,
            });
          break;
        }
        case "stock-diff":
          seen(event.event, s);
          story.diffs.push({
            step: s,
            event: event.event,
            name: event.name,
            value: diffText(
              moneyAll(story.given.get(event.event) ?? []),
              moneyAll(story.madeBy.get(event.event) ?? []),
            ),
            at: e,
          });
          break;
        case "stock-set": {
          const old = rows.get(event.row) ?? "";
          rows.set(event.row, event.value);
          story.values.push({ step: s, row: event.row, now: event.value, old, at: e });
          if (event.by !== undefined) {
            seen(event.by, s);
            story.bys.push({ step: s, event: event.by, row: event.row, at: e });
          }
          break;
        }
        case "stock-note": {
          const target = event.target === spec.table?.id ? "table" : "pool";
          notes[target] = event.text;
          noted.set(target, e);
          break;
        }
      }
    });
    settle();
    story.pool.push([...slots]);
    story.tray.push([...tray]);
    story.picks.push(pick);
    for (const row of spec.table?.rows ?? []) {
      const set = story.values.find((v) => v.step === s && v.row === row.id);
      if (set) {
        if (pick?.has(row.id)) set.pick = true;
        continue;
      }
      story.values.push({
        step: s,
        row: row.id,
        now: rows.get(row.id) ?? row.value,
        ...(pick?.has(row.id) ? { pick: true } : {}),
      });
    }
    for (const ref of refs) {
      const at = fresh.get(`ref:${ref.event}:${ref.item}`);
      const change = fresh.get(`change:${ref.event}:${ref.item}`);
      story.refs.push({
        step: s,
        event: ref.event,
        item: ref.item,
        ...(ref.input !== undefined ? { input: ref.input } : {}),
        state: ref.state,
        ...(at !== undefined ? { at } : {}),
        ...(change !== undefined ? { change } : {}),
      });
    }
    for (const input of inputs) {
      const at = fresh.get(`input:${input.id}`);
      const unlockAt = fresh.get(`unlock:${input.id}`);
      story.inputs.push({
        ...input,
        step: s,
        ...(at !== undefined ? { at } : {}),
        ...(unlockAt !== undefined ? { unlockAt } : {}),
      });
    }
    const queue = order ? [...order, ...arrived.filter((id) => !order?.includes(id))] : arrived;
    queue.forEach((event, k) => {
      const mark = results.get(event);
      story.chips.push({
        step: s,
        event,
        ...(order?.includes(event) ? { no: k + 1 } : {}),
        ...(mark ? { mark } : {}),
      });
    });
    for (const target of ["pool", "table"] as const) {
      const text = notes[target];
      const at = noted.get(target);
      if (text !== undefined)
        story.notes.push({ step: s, target, text, ...(at !== undefined ? { at } : {}) });
    }
    const events = new Set([...acting.keys(), ...refused]);
    for (const event of events) {
      const at = acting.get(event);
      story.lit.push({
        step: s,
        event,
        refused: refused.has(event),
        ...(at !== undefined ? { at } : {}),
      });
    }
  });
  return story;
}

/** 物のカードの幅。名前と金額と使える条件の字が収まる幅を、全ての物で揃える */
function cardWidth(lives: Iterable<Life>): number {
  let w: number = L.card.minW;
  for (const life of lives)
    for (const [text, style] of [
      [life.name, T.card],
      [life.amount, T.amount],
      [life.lock, T.lock],
    ] as const)
      if (text !== undefined) w = Math.max(w, textWidth(text, style) + L.card.padX * 2);
  return Math.min(L.card.maxW, Math.ceil(w));
}

/** 列の数 `cols` で `count` 枚のカードを並べた格子の幅と高さ */
const gridSize = (count: number, cols: number, cardW: number): { w: number; h: number } => {
  const rows = Math.max(1, Math.ceil(count / Math.max(1, cols)));
  const used = Math.max(1, Math.min(cols, count));
  return {
    w: used * cardW + (used - 1) * L.card.gap,
    h: rows * L.card.h + (rows - 1) * L.card.gap,
  };
};

/** 格子の `i` 番目の席の四角 */
const cell = (x: number, y: number, i: number, cols: number, cardW: number): Rect => ({
  x: x + (i % cols) * (cardW + L.card.gap),
  y: y + Math.floor(i / cols) * (L.card.h + L.card.gap),
  w: cardW,
  h: L.card.h,
});

/** 四角の真ん中に置いた、カードの大きさの四角。作った物が動き始める所 */
const centered = (r: Rect, w: number): Rect => ({
  x: r.x + r.w / 2 - w / 2,
  y: r.y + r.h / 2 - L.card.h / 2,
  w,
  h: L.card.h,
});

/** 出来事の名前の行と説明の行と、門と橋の大きさ */
function eventBox(
  event: StockEventDecl,
  maxW: number,
): { lines: string[]; noteLines: string[]; w: number; h: number } {
  const room = maxW - L.gate.padX * 2;
  const lines = wrap(event.name, T.event, room);
  const noteLines = event.note === undefined ? [] : wrap(event.note, T.eventNote, room);
  const w = Math.min(
    maxW,
    Math.max(
      L.gate.minW,
      ...lines.map((line) => textWidth(line, T.event) + L.gate.padX * 2),
      ...noteLines.map((line) => textWidth(line, T.eventNote) + L.gate.padX * 2),
    ),
  );
  const h = Math.max(
    L.gate.minH,
    L.gate.padY * 2 + lines.length * L.gate.lineH + noteLines.length * (L.gate.lineH - 2),
  );
  return { lines, noteLines, w: Math.ceil(w), h };
}

/** 札の名前を折った行 */
const tagLines = (name: string): string[] => wrap(name, T.tagName, L.tag.nameW);

/** 2 行の札 (名前と値) の幅と高さ */
const tagSize = (name: string, value: string): { w: number; h: number; lines: string[] } => {
  const lines = tagLines(name);
  const w = Math.ceil(
    Math.max(...lines.map((line) => textWidth(line, T.tagName)), textWidth(value, T.tagValue)) +
      L.tag.padX * 2,
  );
  return { w, h: L.tag.h + (lines.length - 1) * L.tag.lineH, lines };
};

/** 断りの札の幅。× の印の分を足す */
const refusalWidth = (reason: string): number =>
  Math.ceil(textWidth(reason, T.refusal) + L.tag.padX * 3 + L.rule.chip / 2);

/** 規則の行の幅 */
function ruleWidth(spec: StockSpec, story: Story): number {
  let w = 0;
  for (const rule of spec.rules ?? [])
    w = Math.max(
      w,
      L.rule.chip +
        L.queue.chipGap +
        textWidth(rule.name, T.rule) +
        L.rule.chip +
        L.queue.chipGap * 2,
    );
  for (const mark of story.marks)
    if (mark.value !== undefined)
      w = Math.max(
        w,
        L.rule.chip + L.queue.chipGap + textWidth(mark.value, T.failed) + L.queue.chipGap,
      );
  return Math.ceil(Math.min(L.rule.maxW, w));
}

/** 規則ごとの行の高さ。外れた値を出す規則は 2 行 */
const ruleHeight = (story: Story, id: string): number =>
  story.marks.some((mark) => mark.rule === id && mark.value !== undefined)
    ? L.rule.failH
    : L.rule.h;

/** 表の大きさ。鍵の列の幅を持つ */
function tableSize(
  spec: StockSpec,
  story: Story,
): { w: number; h: number; keyW: number } | undefined {
  const table = spec.table;
  if (!table) return undefined;
  const keyW = Math.ceil(
    Math.max(
      textWidth(table.key ?? "", T.head),
      ...table.rows.map((row) => textWidth(row.name, T.row)),
    ) +
      L.table.padX * 2,
  );
  let valueW = textWidth(table.value ?? "", T.head) + L.table.padX * 2;
  for (const v of story.values)
    valueW = Math.max(
      valueW,
      textWidth(v.now, T.value) +
        (v.old === undefined ? 0 : textWidth(v.old, T.old) + L.table.padX) +
        L.table.padX * 2,
    );
  const notes = story.notes
    .filter((n) => n.target === "table")
    .map((n) => textWidth(n.text, T.note) + L.table.padX * 2);
  const w = Math.ceil(
    Math.max(keyW + valueW, textWidth(table.name, T.title) + L.table.padX * 2, ...notes),
  );
  return {
    w,
    h:
      L.table.head +
      L.table.cols +
      table.rows.length * L.table.row +
      (notes.length > 0 ? L.table.cols : L.table.padX / 2),
    keyW,
  };
}

/** 段ごとの物の居場所を組む。`room` は入れ物の席 `i` の四角、`trayRoom` は受け皿の `k` 番目の四角 */
function seatsOf(
  story: Story,
  stepCount: number,
  places: { pool: StockPlace; tray: StockPlace; loose: StockPlace },
  room: (i: number) => Rect,
  trayRoom: (k: number) => Rect,
  looseRoom: (id: string) => Rect,
  madeFrom: (event: string) => Rect,
  keepUsed: boolean,
): StockSeat[] {
  const seats: StockSeat[] = [];
  const last = new Map<string, Rect>();
  for (let s = 0; s < stepCount; s++) {
    const pick = story.picks[s];
    const slots = story.pool[s] ?? [];
    const tray = story.tray[s] ?? [];
    for (const life of story.lives.values()) {
      if (life.made > s) continue;
      const used = life.used !== undefined && life.used <= s;
      const slot = slots.indexOf(life.id);
      const k = tray.indexOf(life.id);
      let place: StockPlace;
      let rect: Rect;
      if (slot >= 0) {
        place = places.pool;
        rect = room(slot);
      } else if (k >= 0) {
        if (!keepUsed) continue;
        place = places.tray;
        rect = trayRoom(k);
      } else {
        place = places.loose;
        rect = looseRoom(life.id);
      }
      const state: StockSeat["state"] = used ? "used" : life.made === s ? "made" : "kept";
      const before = last.get(life.id);
      const moved =
        life.used === s && before !== undefined && (before.x !== rect.x || before.y !== rect.y);
      const from =
        life.made === s && life.madeBy !== undefined
          ? madeFrom(life.madeBy)
          : moved
            ? before
            : undefined;
      const event = life.made === s ? life.madeAt : life.used === s ? life.usedAt : undefined;
      const pickAt = pick?.get(life.id) ?? (pick ? Math.min(...pick.values()) : undefined);
      seats.push({
        id: life.id,
        name: life.name,
        ...(life.amount !== undefined ? { amount: life.amount } : {}),
        ...(life.lock !== undefined ? { lock: life.lock } : {}),
        ...rect,
        step: s,
        place,
        state,
        spent: life.used !== undefined && life.used < s,
        ...(from ? { from } : {}),
        ...(event !== undefined ? { event } : {}),
        ...(pick ? { pick: pick.has(life.id) ? ("on" as const) : ("off" as const) } : {}),
        ...(pickAt !== undefined ? { pickAt } : {}),
      });
      last.set(life.id, rect);
    }
  }
  return seats;
}

/** 四角の右の縁の真ん中と左の縁の真ん中を結ぶ折れ線 */
function elbow(from: Rect, to: Rect): Point[] {
  const right = from.x + from.w <= to.x;
  const a: Point = right ? [from.x + from.w, from.y + from.h / 2] : [from.x, from.y + from.h / 2];
  const b: Point = right ? [to.x, to.y + to.h / 2] : [to.x + to.w, to.y + to.h / 2];
  if (Math.abs(a[1] - b[1]) < 0.5) return [a, b];
  const mid = (a[0] + b[0]) / 2;
  return [a, [mid, a[1]], [mid, b[1]], b];
}

/** 上下に離れた 2 つの四角を、向かい合う縁の真ん中どうしで結ぶ折れ線。重なる時は横の折れ線 */
function vertical(from: Rect, to: Rect): Point[] {
  const down = to.y >= from.y + from.h;
  const up = to.y + to.h <= from.y;
  if (!down && !up) return elbow(from, to);
  const a: Point = [from.x + from.w / 2, down ? from.y + from.h : from.y];
  const b: Point = [to.x + to.w / 2, down ? to.y : to.y + to.h];
  if (Math.abs(a[0] - b[0]) < 0.5) return [a, b];
  const mid = (a[1] + b[1]) / 2;
  return [a, [a[0], mid], [b[0], mid], b];
}

/** 図の部品の置き場。並べ方ごとに組んで、最後に 1 つの置き場にまとめる */
interface Placed {
  /** 渡された枠の幅が広い並べ方の幅に足りず、縦に積んだか */
  narrow: boolean;
  width: number;
  height: number;
  events: StockEventSeat[];
  container?: StockLayout["container"];
  tray?: Rect;
  zones?: StockLayout["zones"];
  table?: StockLayout["table"];
  queue?: StockLayout["queue"];
  rules: StockRuleSeat[];
  items: StockSeat[];
  lines: StockLineSeat[];
  tags: StockTag[];
  links: StockLink[];
  chips: StockChip[];
  inputs: StockInputSeat[];
  /** 参照の線の引き方。出来事 (入力の札が在れば入力の札) から物の席へ */
  refLine: (event: StockEventSeat, seat: Rect, input?: Rect) => Point[];
}

/** 表と行の置き場 */
function placeTable(
  spec: StockSpec,
  size: NonNullable<ReturnType<typeof tableSize>>,
  x: number,
  y: number,
  w: number,
): StockLayout["table"] {
  const table = spec.table;
  if (!table) return undefined;
  const top = y + L.table.head + L.table.cols;
  const rows = table.rows.map((row, i): StockRowSeat => ({
    id: row.id,
    name: row.name,
    x,
    y: top + i * L.table.row,
    w,
    h: L.table.row,
  }));
  return {
    x,
    y,
    w,
    h: size.h,
    name: table.name,
    ...(table.key !== undefined ? { key: table.key } : {}),
    ...(table.value !== undefined ? { value: table.value } : {}),
    rows,
    head: { x, y: y + L.table.head, w, h: L.table.cols },
    valueX: x + size.keyW,
  };
}

/** 順番の帯のチップを段ごとに並べる。題の右から右へ、帯の幅を超えたら次の行へ */
function placeChips(
  story: Story,
  names: Map<string, string>,
  band: Rect,
  labelW: number,
): StockChip[] {
  const chips: StockChip[] = [];
  const start = band.x + L.queue.padX + labelW;
  for (const c of story.chips) {
    const prev = chips.filter((other) => other.step === c.step).at(-1);
    const text = `${c.no !== undefined ? `${c.no}. ` : ""}${names.get(c.event) ?? c.event}`;
    const w = Math.ceil(textWidth(text, T.chip) + L.queue.padX * 2 + (c.mark ? L.rule.chip : 0));
    let x = prev ? prev.x + prev.w + L.queue.chipGap : start;
    let y = prev ? prev.y : band.y + (L.queue.h - L.queue.chipH) / 2;
    if (prev && x + w > band.x + band.w - L.queue.padX) {
      x = start;
      y = prev.y + L.queue.chipH + L.queue.chipGap;
    }
    chips.push({ ...c, name: text, x, y, w, h: L.queue.chipH });
  }
  return chips;
}

/** 順番の帯の高さ。チップが 1 行に収まらない段は行を足す */
const queueHeight = (chips: readonly StockChip[], band: Rect): number =>
  Math.max(L.queue.h, ...chips.map((c) => c.y + c.h + (L.queue.h - L.queue.chipH) / 2 - band.y));

/** 札の四角を返す置き方。合計の札は `sumAt` に、差の札と断りの札は `spot` に置く */
interface TagSpots {
  sumAt(this: void, size: { w: number; h: number }, k: number): Point;
  spot(
    this: void,
    seat: StockEventSeat,
    kind: "diff" | "refusal",
    size: { w: number; h: number },
  ): Rect;
}

/** 札を置く。差の札と断りの札は出した段から後の段にも残る */
function placeTags(
  story: Story,
  events: readonly StockEventSeat[],
  stepCount: number,
  spots: TagSpots,
): StockTag[] {
  const tags: StockTag[] = [];
  const perStep = new Map<number, number>();
  for (const sum of story.sums) {
    const size = tagSize(sum.name, sum.value);
    const k = perStep.get(sum.step) ?? 0;
    perStep.set(sum.step, k + 1);
    const [x, y] = spots.sumAt(size, k);
    tags.push({
      kind: "sum",
      step: sum.step,
      lines: size.lines,
      value: sum.value,
      at: sum.at,
      x,
      y,
      w: size.w,
      h: size.h,
    });
  }
  for (const diff of story.diffs) {
    const seat = events.find((e) => e.id === diff.event);
    if (!seat) continue;
    const size = tagSize(diff.name, diff.value);
    const r = spots.spot(seat, "diff", size);
    for (let s = diff.step; s < stepCount; s++)
      tags.push({
        kind: "diff",
        step: s,
        event: diff.event,
        lines: size.lines,
        value: diff.value,
        ...(s === diff.step ? { at: diff.at } : {}),
        ...r,
      });
  }
  for (const refusal of story.refusals) {
    const seat = events.find((e) => e.id === refusal.event);
    if (!seat) continue;
    const r = spots.spot(seat, "refusal", { w: refusalWidth(refusal.reason), h: L.tag.oneH });
    for (let s = refusal.step; s < stepCount; s++)
      tags.push({
        kind: "refusal",
        step: s,
        event: refusal.event,
        lines: [refusal.reason],
        value: refusal.reason,
        ...(s === refusal.step ? { at: refusal.at } : {}),
        ...r,
      });
  }
  return tags;
}

/** 出来事の下に札を置く時に空ける高さ */
function underRoom(story: Story, event: string): number {
  let h = 0;
  const diff = story.diffs.find((d) => d.event === event);
  if (diff) h += tagSize(diff.name, diff.value).h + L.card.gap;
  if (story.refusals.some((r) => r.event === event)) h += L.tag.oneH + L.card.gap;
  return h;
}

/** 出来事の下の札の四角。差の札を先に、断りの札をその下に置き、幅は出来事より狭くしない */
const underSpot =
  (story: Story, maxW: number) =>
  (seat: StockEventSeat, kind: "diff" | "refusal", size: { w: number; h: number }): Rect => {
    const diff = story.diffs.find((d) => d.event === seat.id);
    const above = kind === "refusal" && diff ? tagSize(diff.name, diff.value).h + L.card.gap : 0;
    return {
      x: seat.x,
      y: seat.y + seat.h + L.card.gap / 2 + above,
      w: Math.min(maxW, Math.max(size.w, seat.w)),
      h: size.h,
    };
  };

/** 既定の見え方 (口に門を立てた入れ物) と区画の見え方 */
function placePool(
  spec: StockSpec,
  story: Story,
  stepCount: number,
  look: "gate" | "zones",
  width: number | undefined,
  words: StockWords,
): Placed {
  const M = L.margin;
  const cardW = cardWidth(story.lives.values());
  const declared = spec.events ?? [];
  const maxPool = Math.max(1, ...story.pool.map((slots) => slots.length));
  const maxTray = Math.max(0, ...story.tray.map((tray) => tray.length));
  const refusalW = Math.max(0, ...story.refusals.map((r) => refusalWidth(r.reason)));
  const gateMax = Math.max(
    L.gate.minW,
    ...declared.map((e) => eventBox(e, L.gate.maxW).w),
    look === "zones" ? refusalW + L.gate.padX * 2 : 0,
  );
  const inBridge = (id: string): number =>
    look === "zones" && story.refusals.some((r) => r.event === id)
      ? L.tag.oneH + L.gate.padY / 2
      : 0;
  const tSize = tableSize(spec, story);
  const ruleW = spec.rules?.length ? ruleWidth(spec, story) : 0;
  const sums = story.sums.map((sum) => tagSize(sum.name, sum.value));
  const sumW = Math.max(0, ...sums.map((size) => size.w));
  // 1 つの段に出す合計の札の数の最大。門の見え方は入れ物の下に縦に積む
  const sumRows = Math.max(
    0,
    ...story.sums.map((sum) => story.sums.filter((s) => s.step === sum.step).length),
  );
  const sumH = Math.max(L.tag.h, ...sums.map((size) => size.h));
  const names = new Map(declared.map((e) => [e.id, e.name]));
  const queueLabel = spec.queue ? Math.ceil(textWidth(spec.queue.name, T.queue) + L.queue.padX) : 0;
  const poolName = spec.pool?.name ?? "";
  const poolHeadW = Math.ceil(
    Math.max(
      textWidth(poolName, T.title) + L.pool.pad * 3,
      ...story.notes
        .filter((n) => n.target === "pool")
        .map((n) => textWidth(n.text, T.note) + L.pool.pad * 3),
    ),
  );
  // 広い並べ方の幅を先に見積もり、渡された枠の幅に収まらなければ狭い並べ方にする
  const cols = Math.min(3, maxPool);
  const cw = Math.max(poolHeadW, L.pool.pad * 2 + gridSize(maxPool, cols, cardW).w);
  // 区画の見え方の札は区画の右に置く。門の見え方の合計の札は入れ物の下に置くので、幅に足さない
  const tagsW =
    look === "zones" && (sumW || story.diffs.length > 0)
      ? L.tag.gap + Math.max(sumW, ...story.diffs.map((d) => tagSize(d.name, d.value).w))
      : 0;
  const zw = Math.max(cw, L.pool.pad * 2 + declared.length * (gateMax + L.gate.gap) - L.gate.gap);
  const wideW =
    M * 2 +
    (tSize ? tSize.w + L.table.gap : 0) +
    (ruleW ? ruleW + L.rule.toGate : 0) +
    (look === "gate" ? gateMax + L.gate.toPool + cw : zw) +
    tagsW;
  const boxes = declared.map((e) => {
    const box = eventBox(e, gateMax);
    return { event: e, ...box, h: box.h + inBridge(e.id) };
  });
  const narrow = width !== undefined && width < wideW;
  const W = narrow ? width : wideW;
  const inner = W - M * 2;
  let y: number = M;
  const queueBand: Rect | undefined = spec.queue ? { x: M, y, w: inner, h: L.queue.h } : undefined;
  const chips = queueBand ? placeChips(story, names, queueBand, queueLabel) : [];
  if (queueBand) {
    queueBand.h = queueHeight(chips, queueBand);
    y += queueBand.h + L.queue.gap;
  }
  const queue = queueBand && spec.queue ? { ...queueBand, name: spec.queue.name } : undefined;
  const events: StockEventSeat[] = [];
  const rules: StockRuleSeat[] = [];
  const seatEvent = (
    b: (typeof boxes)[number],
    x: number,
    top: number,
    w: number,
    form: StockForm,
  ): StockEventSeat => ({
    id: b.event.id,
    name: b.event.name,
    form,
    lines: b.lines,
    noteLines: b.noteLines,
    x,
    y: top,
    w,
    h: b.h,
  });
  const placeRules = (x: number, top: number, w: number): number => {
    let ry = top;
    (spec.rules ?? []).forEach((rule, i) => {
      const h = ruleHeight(story, rule.id);
      rules.push({ id: rule.id, no: i + 1, name: rule.name, x, y: ry, w, h });
      ry += h + L.rule.gap;
    });
    return ry - (spec.rules?.length ? L.rule.gap : 0);
  };
  const cardSize = narrow ? Math.min(cardW, inner - L.pool.pad * 2) : cardW;
  const narrowCols = Math.max(
    1,
    Math.floor((inner - L.pool.pad * 2 + L.card.gap) / (cardSize + L.card.gap)),
  );
  let table: StockLayout["table"];
  let container: StockLayout["container"];
  let tray: Rect | undefined;
  let zones: StockLayout["zones"];
  let room: (i: number) => Rect = () => ({ x: 0, y: 0, w: cardSize, h: L.card.h });
  let trayRoom: (k: number) => Rect = room;
  let sumAt: TagSpots["sumAt"] = () => [0, 0];
  let spot: TagSpots["spot"] = underSpot(story, inner);
  let right: number = M;
  let bottom: number = y;
  const note = story.notes.find((n) => n.target === "pool")?.text;
  if (!narrow) {
    let x = M;
    if (tSize) {
      table = placeTable(spec, tSize, x, y, tSize.w);
      x += tSize.w + L.table.gap;
    }
    const ruleX = x;
    if (ruleW) x += ruleW + L.rule.toGate;
    if (look === "gate") {
      const gateX = x;
      x += gateMax + L.gate.toPool;
      const cardsTop = y + L.pool.head;
      let gy = cardsTop;
      for (const b of boxes) {
        events.push(seatEvent(b, gateX, gy, gateMax, "gate"));
        gy += b.h + underRoom(story, b.event.id) + L.gate.gap;
      }
      const stackBottom = boxes.length > 0 ? gy - L.gate.gap : cardsTop;
      const grid = gridSize(maxPool, cols, cardW);
      const ch =
        L.pool.head +
        Math.max(grid.h, (events.at(-1)?.y ?? cardsTop) + (events.at(-1)?.h ?? 0) - cardsTop) +
        L.pool.pad;
      const first = events[0];
      const lastGate = events.at(-1);
      const mouthTop = Math.max(y + L.pool.radius, (first?.y ?? cardsTop) - L.pool.mouthPad);
      const mouthBottom = Math.min(
        y + ch - L.pool.radius,
        (lastGate ? lastGate.y + lastGate.h : cardsTop + L.card.h) + L.pool.mouthPad,
      );
      container = {
        x,
        y,
        w: cw,
        h: ch,
        name: poolName,
        ...(note !== undefined ? { note } : {}),
        mouth: {
          x: x - L.pool.mouth / 2,
          y: mouthTop,
          w: L.pool.mouth,
          h: Math.max(L.pool.mouth, mouthBottom - mouthTop),
        },
      };
      const poolX = x + L.pool.pad;
      room = (i) => cell(poolX, cardsTop, i, cols, cardW);
      if (ruleW) placeRules(ruleX, cardsTop, ruleW);
      right = x + cw;
      bottom = Math.max(
        y + ch,
        stackBottom,
        table ? table.y + table.h : 0,
        ...rules.map((r) => r.y + r.h),
      );
      if (sumW) {
        // 合計の札は入れ物のすぐ下に、物の列の左に揃えて置き、図を横に広げない
        const sx = x + L.pool.pad;
        const sy = y + ch + L.tag.gap;
        sumAt = (_size, k) => [sx, sy + k * (sumH + L.card.gap)];
        right = Math.max(right, sx + sumW);
        bottom = Math.max(bottom, sy + sumRows * (sumH + L.card.gap) - L.card.gap);
      }
      // 受け皿は門の下で、門の左の端から入れ物の右の端まで広げる
      const trayInner = Math.max(cardW, x + cw - gateX - L.tray.pad * 2);
      const trayCols = Math.max(
        1,
        Math.min(Math.max(1, maxTray), Math.floor((trayInner + L.card.gap) / (cardW + L.card.gap))),
      );
      const tg = gridSize(Math.max(1, maxTray), trayCols, cardW);
      const tw = Math.max(
        tg.w + L.tray.pad * 2,
        textWidth(words.tray, T.tray) + L.tray.pad * 2,
        x + cw - gateX,
      );
      const trayY = bottom + L.tray.gap;
      tray = {
        x: gateX,
        y: trayY,
        w: Math.ceil(tw),
        h: maxTray === 0 ? L.tray.emptyH : L.tray.top + tg.h + L.tray.pad,
      };
      trayRoom = (k) => cell(gateX + L.tray.pad, trayY + L.tray.top, k, trayCols, cardW);
      right = Math.max(right, tray.x + tray.w);
      bottom = tray.y + tray.h;
    } else {
      // 区画の見え方。未使用の区画を上に、使用済みの区画を下に置き、出来事を境に架かる橋にする
      const grid = gridSize(maxPool, cols, cardW);
      const unused: Rect = { x, y, w: zw, h: L.zones.head + grid.h + L.pool.pad };
      const bh = Math.max(L.gate.minH, ...boxes.map((b) => b.h));
      const bridgeY = unused.y + unused.h + L.zones.gap - bh / 2;
      let bx = x + L.pool.pad;
      for (const b of boxes) {
        events.push(seatEvent(b, bx, bridgeY + (bh - b.h) / 2, gateMax, "bridge"));
        bx += gateMax + L.gate.gap;
      }
      const ug = gridSize(Math.max(1, maxTray), cols, cardW);
      const usedY = unused.y + unused.h + L.zones.gap * 2;
      const usedTop = Math.max(usedY + L.pool.pad, bridgeY + bh + L.card.gap);
      const used: Rect = {
        x,
        y: usedY,
        w: zw,
        h: usedTop - usedY + (maxTray === 0 ? L.card.h : ug.h) + L.zones.head,
      };
      zones = { unused, used, name: poolName };
      room = (i) => cell(x + L.pool.pad, y + L.zones.head, i, cols, cardW);
      trayRoom = (k) => cell(x + L.pool.pad, usedTop, k, cols, cardW);
      if (ruleW)
        placeRules(ruleX, unused.y + unused.h - (spec.rules?.length ?? 0) * L.rule.h, ruleW);
      right = x + zw;
      const sx = right + L.tag.gap;
      sumAt = (_size, k) => [sx, y + L.zones.head + k * (L.tag.h + L.card.gap)];
      if (sumW || story.diffs.length > 0)
        right = sx + Math.max(sumW, ...story.diffs.map((d) => tagSize(d.name, d.value).w));
      bottom = Math.max(
        used.y + used.h,
        table ? table.y + table.h : 0,
        ...rules.map((r) => r.y + r.h),
      );
    }
  } else {
    // 狭い幅。順番の帯、表、門、規則、受け皿、入れ物、札を上から下へ積む
    if (tSize) {
      table = placeTable(spec, tSize, M, y, inner);
      y += tSize.h + L.tray.gap;
    }
    const gw = Math.min(gateMax, inner);
    const placeRow = (top: number, form: StockForm, room: number): number => {
      let gx = M;
      let rowTop = top;
      let rowH = 0;
      for (const b of boxes) {
        const w = Math.min(gw, room);
        if (gx > M && gx + w > M + room) {
          gx = M;
          rowTop += rowH + L.gate.gap;
          rowH = 0;
        }
        events.push(seatEvent(b, gx, rowTop, w, form));
        rowH = Math.max(rowH, b.h + (form === "gate" ? underRoom(story, b.event.id) : 0));
        gx += w + L.gate.gap;
      }
      return boxes.length > 0 ? rowTop + rowH : top;
    };
    if (look === "gate") {
      // 規則、門、入れ物、合計の札、受け皿の順に上から積む。広い幅と同じく受け皿は入れ物の下に在り、
      // 門から物へ引く参照の線が規則の字を横切らないよう、規則を門の上に置く
      if (ruleW) y = placeRules(M, y, Math.min(ruleW, inner)) + L.tray.gap;
      y = placeRow(y, "gate", inner) + (boxes.length > 0 ? L.tray.gap : 0);
      const grid = gridSize(maxPool, narrowCols, cardSize);
      const ch = L.pool.head + grid.h + L.pool.pad;
      const top = y;
      container = {
        x: M,
        y,
        w: inner,
        h: ch,
        name: poolName,
        ...(note !== undefined ? { note } : {}),
        mouth: {
          x: M - L.pool.mouth / 2,
          y: y + L.pool.radius,
          w: L.pool.mouth,
          h: Math.max(L.pool.mouth, Math.min(ch - L.pool.radius * 2, L.pool.head)),
        },
      };
      room = (i) => cell(M + L.pool.pad, top + L.pool.head, i, narrowCols, cardSize);
      y += ch;
      // 合計の札は物の列の左に揃え、入れ物の左の脇の参照の線と重ねない
      const sumTop = y + L.tag.gap;
      sumAt = (_size, k) => [M + L.pool.pad, sumTop + k * (sumH + L.card.gap)];
      if (sumRows > 0) y = sumTop + sumRows * (sumH + L.card.gap) - L.card.gap;
      y += L.tray.gap;
      const trayCols = Math.max(1, Math.min(Math.max(1, maxTray), narrowCols));
      const tg = gridSize(Math.max(1, maxTray), trayCols, cardSize);
      const trayY = y;
      tray = {
        x: M,
        y,
        w: inner,
        h: maxTray === 0 ? L.tray.emptyH : L.tray.top + tg.h + L.tray.pad,
      };
      trayRoom = (k) => cell(M + L.tray.pad, trayY + L.tray.top, k, trayCols, cardSize);
      y += tray.h;
    } else {
      // 狭い幅の区画の見え方。区画を上下に置き、橋を区画の境に架ける
      if (ruleW) y = placeRules(M, y, Math.min(ruleW, inner)) + L.tray.gap;
      const grid = gridSize(maxPool, narrowCols, cardSize);
      const unused: Rect = { x: M, y, w: inner, h: L.zones.head + grid.h + L.pool.pad };
      const bridgeTop = unused.y + unused.h + L.zones.gap;
      const bh0 = Math.max(L.gate.minH, ...boxes.map((b) => b.h));
      const bridgeY = bridgeTop - bh0 / 2;
      const rowEnd = placeRow(bridgeY, "bridge", inner - L.pool.pad * 2);
      for (const e of events) e.x += L.pool.pad;
      const ug = gridSize(Math.max(1, maxTray), narrowCols, cardSize);
      const usedY = bridgeTop + L.zones.gap;
      const usedTop = Math.max(usedY + L.pool.pad, rowEnd + L.card.gap);
      const used: Rect = {
        x: M,
        y: usedY,
        w: inner,
        h: usedTop - usedY + (maxTray === 0 ? L.card.h : ug.h) + L.zones.head,
      };
      zones = { unused, used, name: poolName };
      const top = unused.y;
      room = (i) => cell(M + L.pool.pad, top + L.zones.head, i, narrowCols, cardSize);
      trayRoom = (k) => cell(M + L.pool.pad, usedTop, k, narrowCols, cardSize);
      y = used.y + used.h;
    }
    let tagTop = y + L.tag.gap;
    if (look === "zones") {
      const sumTop = tagTop;
      sumAt = (_size, k) => [M, sumTop + k * (sumH + L.card.gap)];
      tagTop += sumRows * (sumH + L.card.gap);
      const diffTop = tagTop;
      spot = (seat, kind, size) =>
        kind === "refusal"
          ? inBridgeSpot(seat, size)
          : { x: M, y: diffTop, w: Math.min(inner, size.w), h: size.h };
      tagTop += Math.max(0, ...story.diffs.map((d) => tagSize(d.name, d.value).h + L.card.gap));
    }
    bottom = tagTop > y + L.tag.gap ? tagTop - L.card.gap : y;
    right = M + inner;
  }
  if (look === "zones" && !narrow) {
    const sx = (zones?.unused.x ?? 0) + (zones?.unused.w ?? 0) + L.tag.gap;
    spot = (seat, kind, size) =>
      kind === "refusal" ? inBridgeSpot(seat, size) : { x: sx, y: seat.y, w: size.w, h: size.h };
  }
  const loose = new Map<string, Rect>();
  const looseRoom = (id: string): Rect => {
    const found = loose.get(id);
    if (found) return found;
    const r = {
      x: right + L.tag.gap,
      y: M + loose.size * (L.card.h + L.card.gap),
      w: cardSize,
      h: L.card.h,
    };
    loose.set(id, r);
    return r;
  };
  const madeFrom = (event: string): Rect => {
    const seat = events.find((e) => e.id === event);
    return seat ? centered(seat, cardSize) : room(0);
  };
  const places =
    look === "gate"
      ? { pool: "container" as const, tray: "tray" as const, loose: "loose" as const }
      : { pool: "unused" as const, tray: "used" as const, loose: "loose" as const };
  const items = seatsOf(story, stepCount, places, room, trayRoom, looseRoom, madeFrom, true);
  for (const r of loose.values()) {
    right = Math.max(right, r.x + r.w);
    bottom = Math.max(bottom, r.y + r.h);
  }
  const tags = placeTags(story, events, stepCount, { sumAt, spot });
  const height = Math.max(bottom, ...tags.map((t) => t.y + t.h)) + M;
  const figureW = Math.max(right, ...tags.map((t) => t.x + t.w)) + M;
  const refLine = (event: StockEventSeat, seat: Rect): Point[] => {
    const sx = seat.x + seat.w / 2;
    const cy = event.y + event.h / 2;
    if (look === "gate" && narrow && container) {
      // 狭い幅は門の左の脇を下り、入れ物の上で左の脇の道へ寄って下り、物の行の上の隙間から上の縁へ入る。
      // 門の下の札と入れ物の題と間の物を横切らない
      const side = event.x - L.gate.gap / 2;
      const busY = container.y - L.tray.gap / 2;
      const laneX = M + L.pool.pad / 2;
      const bandY = seat.y - L.card.gap / 2;
      return [
        [event.x, cy],
        [side, cy],
        [side, busY],
        [laneX, busY],
        [laneX, bandY],
        [sx, bandY],
        [sx, seat.y],
      ];
    }
    if (seat.x >= event.x + event.w) {
      if (look === "gate" && container && seat.x > container.x + L.pool.pad + 0.5) {
        // 間に別の物が在る時は、入れ物の左の脇の道を下り、物の行の下の隙間から下の縁へ入る
        const laneX = container.x + L.pool.pad / 2;
        const bandY = seat.y + seat.h + L.card.gap / 2;
        return [
          [event.x + event.w, cy],
          [laneX, cy],
          [laneX, bandY],
          [sx, bandY],
          [sx, seat.y + seat.h],
        ];
      }
      return elbow(event, seat);
    }
    if (look === "gate" && !narrow && seat.y >= event.y + event.h) {
      // 門の下の受け皿の物へは、門の左の脇を下りて入る
      const side = event.x - L.rule.toGate / 2;
      const sy = seat.y + seat.h / 2;
      return [
        [event.x, cy],
        [side, cy],
        [side, sy],
        [seat.x, sy],
      ];
    }
    return vertical(event, seat);
  };
  return finish({
    narrow,
    width: figureW,
    height,
    events,
    ...(table ? { table } : {}),
    ...(queue ? { queue } : {}),
    ...(container ? { container } : {}),
    ...(tray ? { tray } : {}),
    ...(zones ? { zones } : {}),
    rules,
    items,
    lines: [],
    tags,
    links: [],
    chips,
    inputs: [],
    refLine,
  });
}

/** 橋の中の下の端に置く断りの札の四角 */
const inBridgeSpot = (seat: StockEventSeat, size: { w: number; h: number }): Rect => ({
  x: seat.x + L.gate.padX / 2,
  y: seat.y + seat.h - size.h - L.gate.padY / 2,
  w: seat.w - L.gate.padX,
  h: size.h,
});

/** 置き場を返す前の整え。順番の帯の幅を図の幅に合わせる */
function finish(placed: Placed): Placed {
  if (placed.queue) placed.queue.w = placed.width - L.margin * 2;
  return placed;
}

/** 入れ物を宣言しない図。出来事を入力と作った物を中に持つ枠にし、前から在る物を枠の左 (狭い幅では上) に並べる */
function placeFrame(
  spec: StockSpec,
  story: Story,
  stepCount: number,
  width: number | undefined,
): Placed {
  const M = L.margin;
  const F = L.frame;
  const cardW = cardWidth(story.lives.values());
  const declared = spec.events ?? [];
  const names = new Map(declared.map((e) => [e.id, e.name]));
  const loose = [...story.lives.values()].filter((life) => life.made < 0);
  const inputsOf = (event: string): string[] => [
    ...new Set(story.inputs.filter((i) => i.event === event).map((i) => i.id)),
  ];
  const madeOf = (event: string): string[] => story.madeBy.get(event) ?? [];
  const tSize = tableSize(spec, story);
  const frameW = (event: StockEventDecl, inputW: number, w: number): number => {
    const ins = inputsOf(event.id).length > 0;
    const made = madeOf(event.id).length > 0;
    return Math.ceil(
      Math.max(
        F.pad * 2 + (ins ? inputW : 0) + (ins && made ? F.pad + F.gap : 0) + (made ? w : 0),
        textWidth(event.name, T.event) + F.pad * 2,
        L.gate.minW * 2,
      ),
    );
  };
  const sums = story.sums.map((sum) => tagSize(sum.name, sum.value));
  const sumW = Math.max(0, ...sums.map((size) => size.w));
  const wideW =
    M * 2 +
    (tSize ? tSize.w + L.table.gap : 0) +
    (loose.length > 0 ? cardW + F.toItems : 0) +
    Math.max(0, ...declared.map((e) => frameW(e, F.inputW, cardW))) +
    (sumW ? L.tag.gap + sumW : 0);
  const narrow = width !== undefined && width < wideW;
  const W = narrow ? width : wideW;
  const inner = W - M * 2;
  let y: number = M;
  const queueBand: Rect | undefined = spec.queue ? { x: M, y, w: inner, h: L.queue.h } : undefined;
  const chips = queueBand
    ? placeChips(
        story,
        names,
        queueBand,
        Math.ceil(textWidth(spec.queue?.name ?? "", T.queue) + L.queue.padX),
      )
    : [];
  if (queueBand) {
    queueBand.h = queueHeight(chips, queueBand);
    y += queueBand.h + L.queue.gap;
  }
  let table: StockLayout["table"];
  const looseSeat = new Map<string, Rect>();
  const events: StockEventSeat[] = [];
  const inputSeat = new Map<string, Rect>();
  const madeSeat = new Map<string, Rect>();
  let x: number = M;
  let bottom: number = y;
  let right: number = M;
  const half = narrow ? Math.floor((inner - F.pad * 3) / 2) : 0;
  const w = narrow ? Math.min(cardW, half) : cardW;
  const inputW = narrow ? half : F.inputW;
  if (tSize) {
    table = placeTable(spec, tSize, M, y, narrow ? inner : tSize.w);
    if (narrow) y += tSize.h + L.tray.gap;
    else x += tSize.w + L.table.gap;
    bottom = Math.max(bottom, (table?.y ?? 0) + (table?.h ?? 0));
  }
  // 前から在る物。広い幅は左の列に、狭い幅は上の格子に置く
  const looseCols = narrow ? Math.max(1, Math.floor((inner + L.card.gap) / (w + L.card.gap))) : 1;
  loose.forEach((life, i) => looseSeat.set(life.id, cell(x, y, i, looseCols, w)));
  const looseSize = gridSize(loose.length, looseCols, w);
  if (loose.length > 0) {
    bottom = Math.max(bottom, y + looseSize.h);
    if (narrow) y += looseSize.h + F.toItems / 2;
    else x += w + F.toItems;
  }
  let fy = y;
  for (const event of declared) {
    const ins = inputsOf(event.id);
    const made = madeOf(event.id);
    const fw = narrow ? inner : frameW(event, inputW, w);
    const top = fy + F.head;
    ins.forEach((id, k) =>
      inputSeat.set(id, {
        x: x + F.pad,
        y: top + k * (F.inputH + L.card.gap),
        w: inputW,
        h: F.inputH,
      }),
    );
    const madeX = x + fw - F.pad - w;
    made.forEach((id, k) =>
      madeSeat.set(id, { x: madeX, y: top + k * (L.card.h + L.card.gap), w, h: L.card.h }),
    );
    const innerH = Math.max(
      ins.length * (F.inputH + L.card.gap) - L.card.gap,
      made.length * (L.card.h + L.card.gap) - L.card.gap,
      L.card.h,
    );
    const fh = F.head + innerH + F.pad;
    events.push({
      id: event.id,
      name: event.name,
      form: "frame",
      lines: [event.name],
      noteLines: event.note === undefined ? [] : [event.note],
      x,
      y: fy,
      w: fw,
      h: fh,
    });
    fy += fh + underRoom(story, event.id) + F.gap;
    right = Math.max(right, x + fw);
  }
  bottom = Math.max(bottom, fy - F.gap);
  right = Math.max(right, narrow ? M + inner : 0, ...[...looseSeat.values()].map((r) => r.x + r.w));
  let sumAt: TagSpots["sumAt"];
  if (narrow) {
    const tops: number[] = [];
    let top = bottom + L.tag.gap;
    for (const size of sums) {
      tops.push(top);
      top += size.h + L.card.gap;
    }
    sumAt = (_size, k) => [M, tops[k] ?? bottom];
  } else {
    const sx = right + L.tag.gap;
    sumAt = (_size, k) => [sx, y + k * (L.tag.h + L.card.gap)];
    if (sumW) right = sx + sumW;
  }
  const madeFrom = (event: string): Rect => {
    const seat = events.find((e) => e.id === event);
    return seat ? centered(seat, w) : { x: M, y: M, w, h: L.card.h };
  };
  // 作った物は出来事の枠の中に、前から在る物は左の列に在る
  const fallback: Rect = { x: M, y: M, w, h: L.card.h };
  const items = seatsOf(
    story,
    stepCount,
    { pool: "frame", tray: "loose", loose: "loose" },
    () => fallback,
    () => fallback,
    (id) => looseSeat.get(id) ?? madeSeat.get(id) ?? fallback,
    madeFrom,
    true,
  ).map((seat) => {
    const r = madeSeat.get(seat.id);
    return r ? { ...seat, ...r, place: "frame" as const } : seat;
  });
  const inputs: StockInputSeat[] = story.inputs.flatMap((input) => {
    const r = inputSeat.get(input.id);
    return r ? [{ ...input, itemName: story.lives.get(input.item)?.name ?? input.item, ...r }] : [];
  });
  const tags = placeTags(story, events, stepCount, { sumAt, spot: underSpot(story, inner) });
  const height = Math.max(bottom, ...tags.map((t) => t.y + t.h)) + M;
  return finish({
    narrow,
    width: Math.max(right, ...tags.map((t) => t.x + t.w)) + M,
    height,
    events,
    ...(table ? { table } : {}),
    ...(queueBand && spec.queue ? { queue: { ...queueBand, name: spec.queue.name } } : {}),
    rules: [],
    items,
    lines: [],
    tags,
    links: [],
    chips,
    inputs,
    refLine: (event, seat, input) => {
      const from = input ?? event;
      if (seat.x + seat.w <= from.x) return elbow(seat, from).reverse();
      if (narrow && input && seat.y + seat.h <= event.y) {
        // 狭い幅で枠の上の物へは、入力の札の右の脇を上り、枠の上の隙間を通って物の下の縁へ入る。
        // 上に積んだ入力の札を横切らないよう、下の札ほど外の道と上の隙間を通る
        const k = Math.max(0, Math.round((input.y - event.y - F.head) / (input.h + F.pad)));
        const shift = L.card.gap / 2;
        const laneX = input.x + input.w + F.pad / 2 + k * shift;
        const bandY = (seat.y + seat.h + event.y) / 2 - k * shift;
        const sx = seat.x + seat.w / 2;
        const cy = input.y + input.h / 2;
        return [
          [input.x + input.w, cy],
          [laneX, cy],
          [laneX, bandY],
          [sx, bandY],
          [sx, seat.y + seat.h],
        ];
      }
      return vertical(from, seat);
    },
  });
}

/** 連なりの形。出来事を札に、物を作った出来事から使った出来事へ入る線にする */
function placeChain(
  spec: StockSpec,
  story: Story,
  stepCount: number,
  width: number | undefined,
): Placed {
  const M = L.margin;
  const C = L.chain;
  const declared = spec.events ?? [];
  // 出来事は初めて現れた段の順に並べ、同じ段で初めて現れた出来事は同じ列に書いた順に積む
  const ordered = [...declared].sort(
    (a, b) =>
      (story.first.get(a.id) ?? stepCount) - (story.first.get(b.id) ?? stepCount) ||
      declared.indexOf(a) - declared.indexOf(b),
  );
  const gens = [...new Set(ordered.map((e) => story.first.get(e.id) ?? stepCount))].sort(
    (a, b) => a - b,
  );
  const genOf = (id: string): number => gens.indexOf(story.first.get(id) ?? stepCount);
  const lives = [...story.lives.values()];
  // 線の行。出来事の行は入る線の行の真ん中、作った物の線の行は出来事の行の前後に分ける
  const across = new Map<string, number>();
  const tracks = new Map<string, number>();
  const taken = new Map<number, number[]>();
  for (const event of ordered) {
    const g = genOf(event.id);
    const ins = lives
      .filter((life) => life.usedBy === event.id)
      .map((life) => tracks.get(life.id))
      .filter((v): v is number => v !== undefined);
    let v =
      ins.length > 0
        ? ins.reduce((a, b) => a + b, 0) / ins.length
        : Math.max(-1, ...across.values(), ...tracks.values()) + 1;
    const used = taken.get(g) ?? [];
    while (used.some((u) => Math.abs(u - v) < 0.9)) v += 1;
    used.push(v);
    taken.set(g, used);
    across.set(event.id, v);
    const outs = lives.filter((life) => life.madeBy === event.id);
    outs.forEach((life, k) => tracks.set(life.id, v + (k - (outs.length - 1) / 2)));
  }
  const vMin = Math.min(0, ...across.values(), ...tracks.values());
  const vMax = Math.max(0, ...across.values(), ...tracks.values());
  const earlier = declared.some((e) => e.earlier);
  const pooled = spec.pool !== undefined;
  const cardW = cardWidth(story.lives.values());
  const maxPool = Math.max(0, ...story.pool.map((slots) => slots.length));
  const pillW = new Map(
    declared.map((e) => [e.id, Math.ceil(textWidth(e.name, T.dot) + C.padX * 2)]),
  );
  const maxPW = Math.max(C.r * 2, ...pillW.values());
  const labelW = Math.ceil(
    Math.max(
      0,
      ...lives.flatMap((life) => [
        textWidth(life.name, T.line),
        life.amount === undefined ? 0 : textWidth(life.amount, T.line),
      ]),
    ),
  );
  // 列の間と開いた端の長さは、札と線の名前が収まる長さ (`least`) より短くしない
  const colLeast = maxPW + C.out + labelW + C.padX * 2;
  const openLeast = maxPW / 2 + C.out + labelW + C.padX * 2;
  const colWant = Math.max(C.col, colLeast);
  const openWant = Math.max(C.open, openLeast);
  const stubRoom = earlier ? C.stub + C.padX : 0;
  const rest = M * 2 + stubRoom + maxPW / 2 + (pooled ? C.out + cardW + L.pool.pad * 2 : C.padX);
  // 本文の段の幅 `fit` を超える時は、開いた端を先に、次に列の間を詰める
  const excess = Math.max(0, rest + (gens.length - 1) * colWant + openWant - L.fit);
  const open = Math.max(openLeast, openWant - excess);
  const left = excess - (openWant - open);
  const col = gens.length > 1 ? Math.max(colLeast, colWant - left / (gens.length - 1)) : colWant;
  const openU = (gens.length - 1) * col + open;
  const wideW = rest + openU;
  const narrow = width !== undefined && width < wideW;
  const W = narrow ? width : wideW;
  let y0 = M;
  const names = new Map(declared.map((e) => [e.id, e.name]));
  const queueBand: Rect | undefined = spec.queue
    ? { x: M, y: y0, w: W - M * 2, h: L.queue.h }
    : undefined;
  const chips = queueBand
    ? placeChips(
        story,
        names,
        queueBand,
        Math.ceil(textWidth(spec.queue?.name ?? "", T.queue) + L.queue.padX),
      )
    : [];
  if (queueBand) {
    queueBand.h = queueHeight(chips, queueBand);
    y0 += queueBand.h + L.queue.gap;
  }
  // 広い幅は流れを右へ、行を下へ。狭い幅は流れを下へ、行を右へ
  const span = vMax - vMin;
  // 狭い幅の右の端の行は、線の右に置く名前と金額の字を枠の中に残す
  const rightRoom = Math.max(maxPW / 2, labelW + C.padX);
  const rowGap = narrow
    ? span > 0
      ? Math.max(maxPW / 0.9 + C.padX, (W - M * 2 - maxPW / 2 - rightRoom) / span)
      : 0
    : C.row;
  const flowGap = narrow ? C.flow : col;
  const u0 = narrow ? y0 + stubRoom + C.r : M + stubRoom + maxPW / 2;
  const v0 = narrow ? M + maxPW / 2 : y0 + C.r + C.padX;
  const at = (u: number, v: number): Point =>
    narrow ? [v0 + (v - vMin) * rowGap, u] : [u, v0 + (v - vMin) * rowGap];
  const uOf = (g: number): number => u0 + g * flowGap;
  const openAt = narrow ? uOf(gens.length - 1) + C.r + C.out + C.label * 2 + C.out * 2 : u0 + openU;
  const events: StockEventSeat[] = ordered.map((event) => {
    const [cx, cy] = at(uOf(genOf(event.id)), across.get(event.id) ?? 0);
    const pw = pillW.get(event.id) ?? maxPW;
    const stub: Rect | undefined = event.earlier
      ? narrow
        ? { x: cx - 1, y: cy - C.r - C.padX / 2 - C.stub, w: 2, h: C.stub }
        : { x: cx - pw / 2 - C.padX / 2 - C.stub, y: cy - 1, w: C.stub, h: 2 }
      : undefined;
    return {
      id: event.id,
      name: event.name,
      form: "dot",
      lines: [event.name],
      noteLines: [],
      x: cx - pw / 2,
      y: cy - C.r,
      w: pw,
      h: C.r * 2,
      ...(stub ? { stub } : {}),
    };
  });
  const dot = new Map(events.map((e) => [e.id, e]));
  // 物の線。作った出来事の札から線の行へ出て、使った出来事の札へ入るか、開いた端まで伸びる
  const lean = (target: number, base: number): number =>
    base + Math.max(-0.1, Math.min(0.1, target - base));
  const exitU = (e: StockEventSeat | undefined): number =>
    e ? (narrow ? e.y + e.h : e.x + e.w) : 0;
  const entryU = (e: StockEventSeat | undefined): number => (e ? (narrow ? e.y : e.x) : 0);
  const lineOf = (life: Life, s: number): { points: Point[]; label: Point } => {
    const v = tracks.get(life.id) ?? 0;
    const from = dot.get(life.madeBy ?? "");
    const fv = across.get(life.madeBy ?? "") ?? 0;
    const start = at(exitU(from), lean(v, fv));
    const out = at(exitU(from) + C.out, v);
    const label: Point = narrow
      ? [out[0] + C.padX / 2, out[1] + C.label]
      : [out[0] + C.padX / 2, out[1] + C.label];
    const used = life.used !== undefined && life.used <= s ? life.usedBy : undefined;
    if (used !== undefined) {
      const to = dot.get(used);
      const tv = across.get(used) ?? 0;
      return {
        points: [start, out, at(entryU(to) - C.out, v), at(entryU(to), lean(v, tv))],
        label,
      };
    }
    return { points: [start, out, at(openAt, v)], label };
  };
  const lines: StockLineSeat[] = [];
  for (let s = 0; s < stepCount; s++) {
    const pick = story.picks[s];
    for (const life of lives) {
      if (life.made > s || life.madeBy === undefined) continue;
      const { points, label } = lineOf(life, s);
      const used = life.used !== undefined && life.used <= s ? life.usedBy : undefined;
      const event = life.made === s ? life.madeAt : life.used === s ? life.usedAt : undefined;
      const pickAt = pick?.get(life.id) ?? (pick ? Math.min(...pick.values()) : undefined);
      lines.push({
        item: life.id,
        id: life.id,
        name: life.name,
        ...(life.amount !== undefined ? { amount: life.amount } : {}),
        ...(life.lock !== undefined ? { lock: life.lock } : {}),
        step: s,
        from: life.madeBy,
        ...(used !== undefined ? { to: used } : {}),
        points,
        label,
        ...(pick ? { pick: pick.has(life.id) ? ("on" as const) : ("off" as const) } : {}),
        ...(pickAt !== undefined ? { pickAt } : {}),
        ...(event !== undefined ? { event } : {}),
      });
    }
  }
  // 入れ物は広い幅では開いた端の右に、狭い幅では下に置き、今使われていない物のカードを並べる
  let container: StockLayout["container"];
  const [, low] = at(0, vMax);
  let room: (i: number) => Rect = () => ({ x: 0, y: 0, w: cardW, h: L.card.h });
  let cardSize = cardW;
  if (pooled) {
    const name = spec.pool?.name ?? "";
    const headW = Math.ceil(textWidth(name, T.title) + L.pool.pad * 3);
    if (narrow) {
      const inner = W - M * 2;
      cardSize = Math.min(cardW, inner - L.pool.pad * 2);
      const cols = Math.max(
        1,
        Math.floor((inner - L.pool.pad * 2 + L.card.gap) / (cardSize + L.card.gap)),
      );
      const grid = gridSize(Math.max(1, maxPool), cols, cardSize);
      const top = openAt + C.out;
      container = { x: M, y: top, w: inner, h: L.pool.head + grid.h + L.pool.pad, name };
      const size = cardSize;
      room = (i) => cell(M + L.pool.pad, top + L.pool.head, i, cols, size);
    } else {
      const grid = gridSize(Math.max(1, maxPool), 1, cardW);
      const x = openAt + C.out;
      const top = y0;
      container = {
        x,
        y: top,
        w: Math.max(headW, cardW + L.pool.pad * 2),
        h: Math.max(L.pool.head + grid.h + L.pool.pad, low + C.label * 2 + C.padX - top),
        name,
      };
      room = (i) => cell(x + L.pool.pad, top + L.pool.head, i, 1, cardW);
    }
  }
  const items = pooled
    ? seatsOf(
        story,
        stepCount,
        { pool: "container", tray: "tray", loose: "loose" },
        room,
        room,
        () => room(0),
        (event) => centered(dot.get(event) ?? { x: 0, y: 0, w: 0, h: 0 }, cardSize),
        false,
      )
    : [];
  const links: StockLink[] = [];
  story.picks.forEach((pick, s) => {
    if (!pick || !container) return;
    for (const line of lines.filter(
      (l) => l.step === s && l.to === undefined && pick.has(l.item),
    )) {
      const seat = items.find((i) => i.step === s && i.id === line.item);
      const end = line.points.at(-1);
      if (!seat || !end) continue;
      const pickAt = pick.get(line.item);
      links.push({
        step: s,
        item: line.item,
        points: narrow
          ? [end, [seat.x + seat.w / 2, seat.y]]
          : [end, [seat.x, seat.y + seat.h / 2]],
        ...(pickAt !== undefined ? { at: pickAt } : {}),
      });
    }
  });
  const right = narrow ? W - M : container ? container.x + container.w : openAt + C.padX;
  const bottom = narrow
    ? container
      ? container.y + container.h
      : openAt + C.padX
    : Math.max(low + C.label * 2 + C.padX, container ? container.y + container.h : 0);
  let tagTop = bottom + L.tag.gap;
  const tops: number[] = [];
  for (const sum of story.sums) {
    tops.push(tagTop);
    tagTop += tagSize(sum.name, sum.value).h + L.card.gap;
  }
  const tags = placeTags(story, events, stepCount, {
    sumAt: (_size, k) => [M, tops[k] ?? bottom],
    spot: (seat, kind, size) => ({
      x: seat.x + seat.w + C.padX / 2,
      y: seat.y + seat.h + (kind === "refusal" ? 0 : C.padX / 2),
      w: size.w,
      h: size.h,
    }),
  });
  const height = Math.max(bottom, ...tags.map((t) => t.y + t.h)) + M;
  return finish({
    narrow,
    width: Math.max(right, ...tags.map((t) => t.x + t.w)) + M,
    height,
    events,
    ...(queueBand && spec.queue ? { queue: { ...queueBand, name: spec.queue.name } } : {}),
    ...(container ? { container } : {}),
    rules: [],
    items,
    lines,
    tags,
    links,
    chips,
    inputs: [],
    refLine: (event, seat) => elbow(event, seat),
  });
}

/** 物の集まりの図を並べる */
export function layoutStock(
  diagram: DiagramModel,
  lang: NotationLang,
  options: KindOptions,
): StockLayout {
  const spec: StockSpec = diagram.stock ?? {};
  const steps = diagram.steps;
  const story = tell(spec, steps);
  const words = STOCK_TEXT[lang];
  const look = spec.shape === "chain" ? "chain" : spec.look === "zones" ? "zones" : "gate";
  const placed =
    look === "chain"
      ? placeChain(spec, story, steps.length, options.width)
      : spec.pool === undefined
        ? placeFrame(spec, story, steps.length, options.width)
        : placePool(spec, story, steps.length, look, options.width, words);
  const narrow = placed.narrow;
  // 参照の線。出来事から、段ごとの物の居場所へ引く。入力の線は入力の札から引く
  const refs: StockRef[] = story.refs.flatMap((ref) => {
    const event = placed.events.find((e) => e.id === ref.event);
    const seat = placed.items.find((i) => i.step === ref.step && i.id === ref.item);
    if (!event || !seat) return [];
    const input =
      ref.input === undefined
        ? undefined
        : placed.inputs.find((i) => i.step === ref.step && i.id === ref.input);
    return [{ ...ref, points: placed.refLine(event, seat, input) }];
  });
  const bys: StockBy[] = story.bys.flatMap((by) => {
    const event = placed.events.find((e) => e.id === by.event);
    const row = placed.table?.rows.find((r) => r.id === by.row);
    if (!event || !row) return [];
    const points: Point[] =
      row.x + row.w <= event.x ? elbow(row, event).reverse() : vertical(event, row);
    return [{ ...by, points }];
  });
  const layout: StockLayout = {
    kind: "stock",
    look,
    narrow,
    words,
    width: Math.ceil(placed.width),
    height: Math.ceil(placed.height),
    regions: [],
    boxes: [],
    lifelines: [],
    edges: [],
    labels: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
    ...(placed.container ? { container: placed.container } : {}),
    ...(placed.tray ? { tray: placed.tray } : {}),
    ...(placed.zones ? { zones: placed.zones } : {}),
    ...(placed.table ? { table: placed.table } : {}),
    ...(placed.queue ? { queue: placed.queue } : {}),
    events: placed.events,
    rules: placed.rules,
    items: placed.items,
    lines: placed.lines,
    tags: placed.tags,
    refs,
    marks: story.marks,
    values: story.values,
    bys,
    chips: placed.chips,
    inputs: placed.inputs,
    links: placed.links,
    notes: story.notes,
    lit: story.lit,
  };
  const reader =
    spec.shape === "chain" && operationLook(false)
      ? chainReader(diagram, spec, story, lang)
      : operationLook(spec.shape !== undefined)
        ? stockReader(diagram, spec, story, lang)
        : undefined;
  return reader ? withOperation(layout, reader) : layout;
}
