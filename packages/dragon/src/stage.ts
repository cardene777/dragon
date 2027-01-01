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
 *
 * 検査の場面 (#3597) の舞台は、帯と段の代わりに、帯の外の箱 (`boxes`) と検査の場面 (`inspect`) を持つ。
 * 押すと、物が届いて開く段、検査を書いた順に走らせる段、応答を返す段の 3 つを足す。`fail` の条件が成り立つ検査だけが落ちる。
 */
import type { Step } from "./schema";
import { TRY_TEXT } from "./try-text";
import { DEFAULT_LANG, type NotationLang } from "./words";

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

/** 検査の場面の見た目。回路と信号、書類と判、立体の検査場 */
export type StageLook = "circuit" | "paper" | "iso";
export const STAGE_LOOKS: readonly StageLook[] = ["circuit", "paper", "iso"];
/** `look` を書かない検査の場面の見た目 */
export const DEFAULT_LOOK: StageLook = "circuit";

/** 検査の場面の検査 1 つ (`test`)。`fail` の条件が全て成り立つ時に落ち、`why` は落ちた理由 */
export interface StageTest {
  name: string;
  text: string;
  fail?: StageCond[];
  why?: string;
}

/**
 * 検査の場面 (`inspect … end`)。箱 `at` が `from` の箱から届いた `item` を `key` で開け、`tests` を書いた順に走らせる。
 * 全て通れば `ok` の字を、1 つでも落ちれば `ng` の字を応答として `to` の箱へ返す
 */
export interface StageInspect {
  at: string;
  item: string;
  from?: string;
  to?: string;
  key?: string;
  ok?: string;
  ng?: string;
  look?: StageLook;
  tests: StageTest[];
}

/** 原本の舞台の欄 (`blocks.stage`)。検査の場面の舞台は帯と段を持たず、帯の外の箱 (`boxes`) と `inspect` を持つ */
export interface StageSpec {
  picks: StagePick[];
  press: StagePress;
  wait?: string;
  groups: StageGroup[];
  boxes?: StageBox[];
  names?: StageName[];
  inspect?: StageInspect;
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
  | { type: "answer"; text: string; say?: string; tone?: "warn" }
  | { type: "look"; look: StageLook }
  | { type: "deliver" }
  | { type: "unseal" }
  | { type: "probe"; n: number; ok: boolean }
  | { type: "verdict"; ok: boolean; word: string };

/** 検査の場面の出来事の種類。段の中で 1 つずつ順に起こす */
export const INSPECT_EVENTS: ReadonlySet<string> = new Set([
  "deliver",
  "unseal",
  "probe",
  "verdict",
]);

/** 舞台の出来事の種類 */
export const STAGE_EVENTS: ReadonlySet<string> = new Set([
  "round",
  "rename",
  "pass",
  "ledger",
  "status",
  "answer",
  "look",
  ...INSPECT_EVENTS,
]);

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
  authoredColor?: true;
  rows: BoardRow[];
  more: number;
}

/** 検査 1 つの印。走る前は持たない */
export type InspectMark = "ok" | "ng";

/** 段を終えた時の検査の場面の様子。`tests` は検査ごとの印、`verdict` は返した応答 */
export interface InspectBoard {
  arrived: boolean;
  opened: boolean;
  tests: (InspectMark | undefined)[];
  verdict?: { ok: boolean; word: string };
}

/** 段を終えた時の舞台の様子。`waiting` は 1 度も押していない間 */
export interface Board {
  boxes: Record<string, BoardBox>;
  inspect?: InspectBoard;
  answer?: { text: string; say?: string; tone?: "warn" };
  waiting: boolean;
}

/** 選ばれなかった値を名指す読み替えの名前。日本語と英語の記法の両方を読む */
export const OTHERS = ["ほか", "others"] as const;

const PLACEHOLDER = /\{([^{}]+)\}/gu;

/** 舞台の全ての箱 (帯の外の箱、帯の順、帯の中は書いた順) */
export const stageBoxes = (spec: StageSpec): StageBox[] => [
  ...(spec.boxes ?? []),
  ...spec.groups.flatMap((g) => g.boxes),
];

/** 検査が落ちるか。`fail` を書かない検査は落ちない */
export const testFails = (test: StageTest, picks: Picks): boolean =>
  test.fail !== undefined && test.fail.length > 0 && holds(test.fail, picks);

/** 段の出来事から決まる検査の場面の見た目。読み手が選んだ見た目 (`look` の出来事) か、書き手が決めた見た目 */
export function lookOf(spec: StageSpec, steps: readonly Step[]): StageLook {
  let look = spec.inspect?.look ?? DEFAULT_LOOK;
  for (const step of steps)
    for (const event of step.events)
      if (event.type === "look") look = (event as unknown as { look: StageLook }).look;
  return look;
}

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
  return (
    spec.picks.find((p) => p.field === field)?.values.find((v) => v.value === value)?.as ?? value
  );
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
    if ((OTHERS as readonly string[]).includes(key))
      return othersOf(spec, picks).join(key === "ほか" ? "、" : ", ");
    const value = picks[key];
    return value === undefined ? whole : labelOf(spec, key, value);
  });
}

/** 名札の所の読み替え。`{欄}` はその値を `for` に持つ箱、`{ほか}` は選ばれなかった値を `for` に持つ箱、それ以外は箱の名札 */
export function boxesOf(spec: StageSpec, picks: Picks, ref: string): string[] {
  const match = /^\{([^{}]+)\}$/u.exec(ref);
  if (!match) return [ref];
  const key = match[1] as string;
  const values = (OTHERS as readonly string[]).includes(key)
    ? othersOf(spec, picks)
    : picks[key] === undefined
      ? []
      : [picks[key]];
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
  (spec.names ?? [])
    .filter((n) => holds(n.when, picks))
    .map((n) => ({ type: "rename", id: n.box, name: fillText(spec, picks, n.name) }));

/** 最初の段。題は釦の字、本文は押す前の案内 (書かなければ釦の字) で、選んだ値で成り立つ名前の替えを持つ。読み手が見た目を選んだ時は `look` の出来事も持つ */
export function waitingStep(spec: StageSpec, picks: Picks, look?: StageLook): Step {
  const events: StageEvent[] = [
    ...(look === undefined ? [] : [{ type: "look" as const, look }]),
    ...renames(spec, picks),
  ];
  return { title: spec.press.text, body: spec.wait ?? spec.press.text, events };
}

/** 選んだ値で成り立つ最初の答えの出来事 */
function answerEvent(spec: StageSpec, picks: Picks): StageEvent | undefined {
  const answer = spec.answers.find((a) => holds(a.when, picks));
  if (!answer) return undefined;
  const fill = (text: string): string => fillText(spec, picks, text);
  return {
    type: "answer",
    text: fill(answer.text),
    ...(answer.say !== undefined ? { say: fill(answer.say) } : {}),
    ...(answer.tone !== undefined ? { tone: answer.tone } : {}),
  };
}

/** 検査の場面の箱の見せる名前。選んだ値で替えた名前があればそれを使う */
function inspectName(spec: StageSpec, picks: Picks, id: string): string {
  const renamed = renames(spec, picks).find((e) => e.type === "rename" && e.id === id);
  if (renamed?.type === "rename") return renamed.name;
  const box = stageBoxes(spec).find((b) => b.id === id);
  return box?.name ?? id;
}

/** 検査の場面を押した時の 3 つの段。物が届いて開く段、検査を書いた順に走らせる段、応答を返して答えを出す段 */
function inspectSteps(
  spec: StageSpec,
  inspect: StageInspect,
  picks: Picks,
  n: number,
  lang: NotationLang,
): Step[] {
  const w = TRY_TEXT[lang];
  const at = inspectName(spec, picks, inspect.at);
  const from = inspect.from === undefined ? undefined : inspectName(spec, picks, inspect.from);
  const to = inspect.to === undefined ? undefined : inspectName(spec, picks, inspect.to);
  const passed = inspect.tests.map((t) => !testFails(t, picks));
  const ok = passed.every(Boolean);
  const word = ok ? (inspect.ok ?? "OK") : (inspect.ng ?? "NG");
  const arrive = w.inspectArrive(inspect.item, from);
  const open = inspect.key === undefined ? undefined : w.inspectOpen(at, inspect.item, inspect.key);
  const run = w.inspectRun(at, inspect.item, inspect.tests.length);
  const reply = w.inspectReply(word, to);
  const answer = answerEvent(spec, picks);
  const steps: { title: string; body: string; events: StageEvent[] }[] = [
    {
      title: arrive,
      body: open === undefined ? arrive : w.inspectBoth(arrive, open),
      events: [
        { type: "round", n },
        ...renames(spec, picks),
        { type: "deliver" },
        ...(inspect.key === undefined ? [] : [{ type: "unseal" as const }]),
      ],
    },
    {
      title: run,
      body: run,
      events: passed.map((p, i) => ({ type: "probe" as const, n: i, ok: p })),
    },
    {
      title: reply,
      body: reply,
      events: [{ type: "verdict", ok, word }, ...(answer ? [answer] : [])],
    },
  ];
  return steps.map((s) => ({ title: s.title, body: s.body, events: s.events }));
}

/**
 * 釦を押した時に足す段。書き手の段ごとに、選んだ値で成り立つ行だけを読み替えて出来事にし、最初の段の頭に何回目に押したか (`round`) と名前の替えを、
 * 最後の段の終わりに成り立つ最初の答え (`answer`) を置く。読み替えた箱が無くなった行は出来事にしない
 */
export function pressSteps(
  spec: StageSpec,
  picks: Picks,
  n: number,
  lang: NotationLang = DEFAULT_LANG,
): Step[] {
  if (spec.inspect !== undefined) return inspectSteps(spec, spec.inspect, picks, n, lang);
  const fill = (text: string): string => fillText(spec, picks, text);
  const boxes = (refs: string[]): string[] =>
    unique(refs.flatMap((ref) => boxesOf(spec, picks, ref)));
  const scenes = spec.script.length > 0 ? spec.script : [{ title: spec.press.text, lines: [] }];
  const steps = scenes.map((scene, i): { title: string; body: string; events: StageEvent[] } => {
    const events: StageEvent[] = i === 0 ? [{ type: "round", n }, ...renames(spec, picks)] : [];
    for (const line of scene.lines) {
      if (!holds(line.when, picks)) continue;
      if (line.type === "pass") {
        const from = boxes([line.from])[0];
        const to = boxes(line.to).filter((id) => id !== from);
        if (from !== undefined && to.length > 0)
          events.push({ type: "pass", from, to, label: fill(line.label) });
        continue;
      }
      const at = boxes(line.at);
      if (at.length === 0) continue;
      if (line.type === "ledger") events.push({ type: "ledger", at, text: fill(line.text) });
      else
        events.push({
          type: "status",
          at,
          text: fill(line.text),
          ...(line.color !== undefined ? { color: line.color } : {}),
        });
    }
    return { title: fill(scene.title), body: fill(scene.body ?? scene.title), events };
  });
  const answer = answerEvent(spec, picks);
  const last = steps[steps.length - 1];
  if (answer && last) last.events.push(answer);
  return steps.map((s) => ({ title: s.title, body: s.body, events: s.events }));
}

/** 段の出来事のうち舞台の出来事 */
export const stageEvents = (step: Step): StageEvent[] =>
  step.events.filter((e) => STAGE_EVENTS.has(e.type)) as unknown as StageEvent[];

/**
 * 舞台の様子を出来事ごとに辿る。押した回の初め (`round`) で箱の名前と状態の字と色と答えを戻し、台帳の行は残す。
 * 様子を写す時 (`board`) は、箱ごとに新しい `cap(id)` 行を出して残りを `more` に数える。`cap` が `undefined` を返す箱は全ての行を出す
 */
export class BoardRun {
  private readonly boxes: Map<
    string,
    Pick<BoardBox, "name" | "status" | "color" | "authoredColor" | "rows">
  >;
  private readonly names: Map<string, string>;
  private n = 0;
  private answer: Board["answer"];
  private waiting = true;
  private inspect: InspectBoard | undefined;
  private readonly spec: StageSpec;
  private readonly lang: NotationLang;

  constructor(spec: StageSpec, lang: NotationLang = DEFAULT_LANG) {
    this.spec = spec;
    this.lang = lang;
    this.names = new Map(stageBoxes(spec).map((b) => [b.id, b.name ?? b.id]));
    this.boxes = new Map(stageBoxes(spec).map((b) => [b.id, { name: b.name ?? b.id, rows: [] }]));
    this.inspect = this.freshInspect();
  }

  /** 押す前の検査の場面の様子。検査の場面を持たない舞台は持たない */
  private freshInspect(): InspectBoard | undefined {
    const inspect = this.spec.inspect;
    return inspect === undefined
      ? undefined
      : { arrived: false, opened: false, tests: inspect.tests.map(() => undefined) };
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
        delete box.authoredColor;
      }
      this.inspect = this.freshInspect();
    } else if (event.type === "deliver") {
      if (this.inspect) this.inspect.arrived = true;
    } else if (event.type === "unseal") {
      if (this.inspect) this.inspect.opened = true;
    } else if (event.type === "probe") {
      if (this.inspect) this.inspect.tests[event.n] = event.ok ? "ok" : "ng";
    } else if (event.type === "verdict") {
      if (this.inspect) this.inspect.verdict = { ok: event.ok, word: event.word };
      const to = this.spec.inspect?.to;
      const box = to === undefined ? undefined : this.boxes.get(to);
      if (box) {
        box.status = TRY_TEXT[this.lang].inspectGot(event.word);
        box.color = event.ok ? "green" : "amber";
        delete box.authoredColor;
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
        if (event.color !== undefined) {
          box.color = event.color;
          box.authoredColor = true;
        } else {
          delete box.color;
          delete box.authoredColor;
        }
      }
    } else if (event.type === "answer") {
      this.answer = {
        text: event.text,
        ...(event.say !== undefined ? { say: event.say } : {}),
        ...(event.tone !== undefined ? { tone: event.tone } : {}),
      };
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
        ...(box.authoredColor ? { authoredColor: true } : {}),
        rows: rows.map((r) => ({ ...r })),
        more: box.rows.length - rows.length,
      };
    }
    const inspect =
      this.inspect === undefined
        ? undefined
        : {
            ...this.inspect,
            tests: [...this.inspect.tests],
            ...(this.inspect.verdict ? { verdict: { ...this.inspect.verdict } } : {}),
          };
    return {
      boxes: shown,
      ...(inspect ? { inspect } : {}),
      ...(this.answer ? { answer: { ...this.answer } } : {}),
      waiting: this.waiting,
    };
  }
}

/** 段ごとの、その段の出来事を全て当てた後の舞台の様子。台帳の行は `rows` を書いた箱だけ新しい `rows` 行を出し、残りを `more` に数える */
export function stageBoards(
  spec: StageSpec,
  steps: readonly Step[],
  lang: NotationLang = DEFAULT_LANG,
): Board[] {
  const run = new BoardRun(spec, lang);
  const most = new Map(stageBoxes(spec).map((b) => [b.id, b.rows]));
  return steps.map((step) => {
    for (const event of stageEvents(step)) run.apply(event);
    return run.board((id) => most.get(id));
  });
}

/** 押した後の原本の段から、次に押す回の番号 */
export function nextRound(steps: readonly Step[]): number {
  let n = 0;
  for (const step of steps)
    for (const event of stageEvents(step)) if (event.type === "round") n = Math.max(n, event.n);
  return n + 1;
}
