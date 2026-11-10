/**
 * 試す図の舞台 (#3593)。
 *
 * 舞台は、読み手がプルダウン (`choose`) で値を選び、釦 (`press`) を押すと、選んだ値で成り立つ行だけが段として流れ、最後に答えの一文が出る試す図。
 * 書き手は段を 1 本だけ書き、選んだ値で変わる行に `[when: <欄> = <値> | <値>, <欄> != <値>]` を付ける。
 * この file は描く物を持たず、原本の舞台の欄の型と、押した時に足す段を組む処理 (`pressSteps`) と、段ごとの舞台の様子を出す処理 (`stageBoards`) を持つ。
 *
 * 読み替えの決まり。
 * 字の所の `{欄}` は選んだ値の見せる字 (`as`) に、名札の所 (線の両端、`row` と `note` の箱) の `{欄}` はその値を `for` に持つ箱に読み替える。
 * `{ほか}` (英語の記法では `{others}`) は、箱の `for` に書いた値のうち、どの欄でも選ばれなかった値に読み替える。
 */
import type { DiagramEvent, Step } from "./schema";

/** 舞台の行の条件 1 つ。`=` は選んだ値が `values` のどれかの時、`!=` はどれでもない時に成り立つ */
export interface StageCond {
  field: string;
  op: "=" | "!=";
  values: string[];
}

/** 選ぶ欄の値 1 つ。`as` は選ぶ欄と読み替えた字に出す字で、書かなければ値をそのまま出す */
export interface StageValue {
  value: string;
  as?: string;
}

/** 選ぶ欄 (`choose`)。`not` に書いた欄と同じ値は選べず、同じ値を選ぶともう一方が替わる。`start` は初めに選んでおく値 */
export interface StagePick {
  field: string;
  values: StageValue[];
  not?: string;
  start?: string;
}

/** 押す釦 (`press`)。`keep` を持つ釦は押すたびに台帳を積み、「やり直す」の釦を出す */
export interface StagePress {
  text: string;
  keep?: true;
}

/** 舞台の箱。`over` は名前の上の小さな字、`note` は名前の下の一言、`for` はこの箱が受け持つ選ぶ値、`rows` は台帳に出す行の数 */
export interface StageBox {
  id: string;
  name?: string;
  over?: string;
  note?: string;
  for?: string;
  rows?: number;
}

/** 舞台の帯 (`group … end`)。箱を横に並べる */
export interface StageGroup {
  name: string;
  boxes: StageBox[];
}

/** 選んだ値で箱の名前を替える行 (`name`) */
export interface StageName {
  box: string;
  name: string;
  when?: StageCond[];
}

/** 箱の色。`note` の行の `color` に書く */
export type StageColor = "green" | "amber" | "slate" | "blue" | "violet" | "rose";

/** 段の中の行。札が線を走る行 (`pass`)、台帳に行を足す行 (`ledger`)、箱の状態の字と色を替える行 (`status`) */
export type StageLine =
  | { type: "pass"; from: string; to: string[]; label: string; when?: StageCond[] }
  | { type: "ledger"; at: string[]; text: string; when?: StageCond[] }
  | { type: "status"; at: string[]; text: string; color?: StageColor; when?: StageCond[] };

/** 書き手が書いた段 1 つ */
export interface StageScene {
  title: string;
  body?: string;
  lines: StageLine[];
}

/** 答えの一文と理由 (`answer` と字下げした `say`)。`tone: warn` の答えは黄で出す */
export interface StageAnswer {
  text: string;
  say?: string;
  tone?: "warn";
  when?: StageCond[];
}

/** 原本の舞台の欄 (`blocks.stage`) */
export interface StageSpec {
  picks: StagePick[];
  press: StagePress;
  wait?: string;
  groups: StageGroup[];
  names?: StageName[];
  script: StageScene[];
  answers: StageAnswer[];
}

/** 欄ごとに選んだ値 */
export type Picks = Record<string, string>;

/** 押した時に足す段の出来事。原本の段の出来事 (`DiagramEvent`) の舞台の分 */
export type StageEvent =
  | { type: "round"; n: number }
  | { type: "rename"; id: string; name: string }
  | { type: "pass"; from: string; to: string[]; label: string }
  | { type: "ledger"; at: string[]; text: string }
  | { type: "status"; at: string[]; text: string; color?: StageColor }
  | { type: "answer"; text: string; say?: string; tone?: "warn" };

/** 舞台の出来事の種類 */
export const STAGE_EVENTS: ReadonlySet<string> = new Set(["round", "rename", "pass", "ledger", "status", "answer"]);

/** 台帳の行 1 つ。`n` は何回目に押した時に足したか */
export interface BoardRow {
  n: number;
  text: string;
}

/** 段を終えた時の箱 1 つの様子。`rows` は台帳に出す行で、`more` は畳んだ古い行の数 */
export interface BoardBox {
  name: string;
  status?: string;
  color?: StageColor;
  rows: BoardRow[];
  more: number;
}

/** 段を終えた時の舞台の様子。`waiting` は 1 度も押していない間 */
export interface Board {
  boxes: Record<string, BoardBox>;
  answer?: { text: string; say?: string; tone?: "warn" };
  waiting: boolean;
}

/** 選ばれなかった値を名指す読み替えの名前。日本語と英語の記法の両方を読む */
export const OTHERS = ["ほか", "others"] as const;

const PLACEHOLDER = /\{([^{}]+)\}/gu;

/** 舞台の全ての箱 (帯の順、帯の中は書いた順) */
export const stageBoxes = (spec: StageSpec): StageBox[] => spec.groups.flatMap((g) => g.boxes);

/** 条件 `when` が、選んだ値 `picks` で全て成り立つか。条件を持たない行は常に成り立つ */
export function holds(when: readonly StageCond[] | undefined, picks: Picks): boolean {
  return (when ?? []).every((c) => {
    const value = picks[c.field];
    const hit = value !== undefined && c.values.includes(value);
    return c.op === "=" ? hit : !hit;
  });
}

/** 欄 `field` の値 `value` の見せる字 */
export function labelOf(spec: StageSpec, field: string, value: string): string {
  return spec.picks.find((p) => p.field === field)?.values.find((v) => v.value === value)?.as ?? value;
}

/** 箱の `for` に書いた値のうち、どの欄でも選ばれなかった値 (書いた順) */
export function othersOf(spec: StageSpec, picks: Picks): string[] {
  const chosen = new Set(Object.values(picks));
  const seen = new Set<string>();
  return stageBoxes(spec).flatMap((b) => {
    if (b.for === undefined || chosen.has(b.for) || seen.has(b.for)) return [];
    seen.add(b.for);
    return [b.for];
  });
}

/** 字の所の読み替え。知らない名前の `{…}` はそのまま残す */
export function fillText(spec: StageSpec, picks: Picks, text: string): string {
  return text.replace(PLACEHOLDER, (whole, key: string) => {
    if ((OTHERS as readonly string[]).includes(key)) return othersOf(spec, picks).join(key === "ほか" ? "、" : ", ");
    const value = picks[key];
    return value === undefined ? whole : labelOf(spec, key, value);
  });
}

/** 名札の所の読み替え。`{欄}` はその値を `for` に持つ箱、`{ほか}` は選ばれなかった値を `for` に持つ箱、それ以外は箱の名札 */
export function boxesOf(spec: StageSpec, picks: Picks, ref: string): string[] {
  const match = /^\{([^{}]+)\}$/u.exec(ref);
  if (!match) return [ref];
  const key = match[1] as string;
  const values = (OTHERS as readonly string[]).includes(key) ? othersOf(spec, picks) : picks[key] === undefined ? [] : [picks[key] as string];
  return stageBoxes(spec)
    .filter((b) => b.for !== undefined && values.includes(b.for))
    .map((b) => b.id);
}

const unique = (ids: string[]): string[] => [...new Set(ids)];

/** 初めに選んでおく値。`start` を書かない欄は最初の値で、`not` の欄と同じ値になる時は別の値に替える */
export function startPicks(spec: StageSpec): Picks {
  const picks: Picks = {};
  for (const p of spec.picks) picks[p.field] = p.start ?? p.values[0]?.value ?? "";
  return keepApart(spec, picks);
}

/**
 * `not` で離した 2 つの欄が同じ値になった時、`changed` でない方の欄を、その欄の値のうち同じでない最初の値に替える。
 * `changed` を渡さない時は `not` を書いた側の欄を替える
 */
export function keepApart(spec: StageSpec, picks: Picks, changed?: string): Picks {
  const next = { ...picks };
  for (const p of spec.picks) {
    if (p.not === undefined || next[p.field] !== next[p.not]) continue;
    const move = changed === p.field ? p.not : p.field;
    const keep = move === p.field ? p.not : p.field;
    const values = spec.picks.find((q) => q.field === move)?.values ?? [];
    const other = values.find((v) => v.value !== next[keep]);
    if (other) next[move] = other.value;
  }
  return next;
}

/** 選んだ値で成り立つ名前の替え (`rename`) */
const renames = (spec: StageSpec, picks: Picks): StageEvent[] =>
  (spec.names ?? []).filter((n) => holds(n.when, picks)).map((n) => ({ type: "rename", id: n.box, name: fillText(spec, picks, n.name) }));

/** 最初の段。題は釦の字、本文は押す前の案内 (書かなければ釦の字) で、選んだ値で成り立つ名前の替えを持つ */
export function waitingStep(spec: StageSpec, picks: Picks): Step {
  return { title: spec.press.text, body: spec.wait ?? spec.press.text, events: renames(spec, picks) as DiagramEvent[] };
}

/**
 * 釦を押した時に足す段。書き手の段ごとに、選んだ値で成り立つ行だけを読み替えて出来事にし、最初の段の頭に何回目に押したか (`round`) と名前の替えを、
 * 最後の段の終わりに成り立つ最初の答え (`answer`) を置く。読み替えた箱が無くなった行は出来事にしない
 */
export function pressSteps(spec: StageSpec, picks: Picks, n: number): Step[] {
  const fill = (text: string): string => fillText(spec, picks, text);
  const boxes = (refs: string[]): string[] => unique(refs.flatMap((ref) => boxesOf(spec, picks, ref)));
  const scenes = spec.script.length > 0 ? spec.script : [{ title: spec.press.text, lines: [] }];
  const steps = scenes.map((scene, i): { title: string; body: string; events: StageEvent[] } => {
    const events: StageEvent[] = i === 0 ? [{ type: "round", n }, ...renames(spec, picks)] : [];
    for (const line of scene.lines) {
      if (!holds(line.when, picks)) continue;
      if (line.type === "pass") {
        const from = boxes([line.from])[0];
        const to = boxes(line.to).filter((id) => id !== from);
        if (from !== undefined && to.length > 0) events.push({ type: "pass", from, to, label: fill(line.label) });
        continue;
      }
      const at = boxes(line.at);
      if (at.length === 0) continue;
      if (line.type === "ledger") events.push({ type: "ledger", at, text: fill(line.text) });
      else events.push({ type: "status", at, text: fill(line.text), ...(line.color !== undefined ? { color: line.color } : {}) });
    }
    return { title: fill(scene.title), body: fill(scene.body ?? scene.title), events };
  });
  const answer = spec.answers.find((a) => holds(a.when, picks));
  const last = steps[steps.length - 1];
  if (answer && last)
    last.events.push({
      type: "answer",
      text: fill(answer.text),
      ...(answer.say !== undefined ? { say: fill(answer.say) } : {}),
      ...(answer.tone !== undefined ? { tone: answer.tone } : {}),
    });
  return steps.map((s) => ({ title: s.title, body: s.body, events: s.events as DiagramEvent[] }));
}

/** 段の出来事のうち舞台の出来事 */
export const stageEvents = (step: Step): StageEvent[] => step.events.filter((e) => STAGE_EVENTS.has(e.type)) as unknown as StageEvent[];

/**
 * 舞台の様子を出来事ごとに辿る。押した回の初め (`round`) で箱の名前と状態の字と色と答えを戻し、台帳の行は残す。
 * 様子を写す時 (`board`) は、箱ごとに新しい `cap(id)` 行を出して残りを `more` に数える。`cap` が `undefined` を返す箱は全ての行を出す
 */
export class BoardRun {
  private readonly boxes: Map<string, { name: string; status?: string; color?: StageColor; rows: BoardRow[] }>;
  private readonly names: Map<string, string>;
  private n = 0;
  private answer: Board["answer"];
  private waiting = true;

  constructor(spec: StageSpec) {
    this.names = new Map(stageBoxes(spec).map((b) => [b.id, b.name ?? b.id]));
    this.boxes = new Map(stageBoxes(spec).map((b) => [b.id, { name: b.name ?? b.id, rows: [] }]));
  }

  apply(event: StageEvent): void {
    if (event.type === "round") {
      this.n = event.n;
      this.answer = undefined;
      this.waiting = false;
      for (const [id, box] of this.boxes) {
        box.name = this.names.get(id) ?? id;
        delete box.status;
        delete box.color;
      }
    } else if (event.type === "rename") {
      const box = this.boxes.get(event.id);
      if (box) box.name = event.name;
    } else if (event.type === "ledger") {
      for (const id of event.at) this.boxes.get(id)?.rows.push({ n: this.n, text: event.text });
    } else if (event.type === "status") {
      for (const id of event.at) {
        const box = this.boxes.get(id);
        if (!box) continue;
        box.status = event.text;
        if (event.color !== undefined) box.color = event.color;
        else delete box.color;
      }
    } else if (event.type === "answer") {
      this.answer = { text: event.text, ...(event.say !== undefined ? { say: event.say } : {}), ...(event.tone !== undefined ? { tone: event.tone } : {}) };
    }
  }

  board(cap: (id: string) => number | undefined): Board {
    const shown: Record<string, BoardBox> = {};
    for (const [id, box] of this.boxes) {
      const most = cap(id) ?? box.rows.length;
      const rows = box.rows.slice(Math.max(0, box.rows.length - most));
      shown[id] = {
        name: box.name,
        ...(box.status !== undefined ? { status: box.status } : {}),
        ...(box.color !== undefined ? { color: box.color } : {}),
        rows: rows.map((r) => ({ ...r })),
        more: box.rows.length - rows.length,
      };
    }
    return { boxes: shown, ...(this.answer ? { answer: { ...this.answer } } : {}), waiting: this.waiting };
  }
}

/** 段ごとの、その段の出来事を全て当てた後の舞台の様子。台帳の行は `rows` を書いた箱だけ新しい `rows` 行を出し、残りを `more` に数える */
export function stageBoards(spec: StageSpec, steps: readonly Step[]): Board[] {
  const run = new BoardRun(spec);
  const most = new Map(stageBoxes(spec).map((b) => [b.id, b.rows]));
  return steps.map((step) => {
    for (const event of stageEvents(step)) run.apply(event);
    return run.board((id) => most.get(id));
  });
}

/** 押した後の原本の段から、次に押す回の番号 */
export function nextRound(steps: readonly Step[]): number {
  let n = 0;
  for (const step of steps) for (const event of stageEvents(step)) if (event.type === "round") n = Math.max(n, event.n);
  return n + 1;
}
