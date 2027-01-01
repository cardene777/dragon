// @vitest-environment jsdom
/**
 * シミュレーション図の舞台 (#3593)。
 *
 * 舞台は、読み手がプルダウンで値を選んで釦を押すと、選んだ値で成り立つ行だけが段として流れ、最後に答えの一文が出るシミュレーション図。
 * 記法は `choose` と `press` と `wait` と、`group` の中の `box` と、`name` と、段の中の線と `row` と `note` の行と、`answer` の行で書く。
 * どの行にも `[when: <欄> = <値> | <値>, <欄> != <値>]` を付けられ、`{欄}` は選んだ値の字に、名札の所の `{欄}` はその値を `for` に持つ箱に、
 * `{ほか}` は選ばれなかった値に読み替わる。
 * 押した後の原本は再生の部品の `player.diagram` に持ち、段ごとの舞台の様子は描く部品が返す置き場所 (`layout.stage.states`) で確かめる。
 * `dragon check` は `src/check.ts` の `checkText` をそのまま回して確かめる。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkText } from "../src/check";
// `dragon check --layout` と同じく、崩れを数える前に描く部品を読む。この検査はシミュレーション図だけを描くので、共通の登録とシミュレーション図の登録だけを読む (#3763)
import "../src/kinds/basics";
import "../src/kind-use/try";
import { api } from "./diagram-support";
import { draw } from "./render-support";
import { mountClassicTry as mountTry, releaseTry, sessionOf, type TryPlayer } from "./try-support";

const EXAMPLES = join(process.cwd(), "packages/dragon/examples");

/** 舞台の行を全て使う記法。`printNotation` が書き戻す形のまま書く */
const STAGE_LINES = [
  "try 送金の中身は誰に見えるのか",
  "",
  "choose 仕組み: canton as Canton Network, eth as Ethereum",
  "choose 送り手: Alice, Bob, Carol",
  "choose 送り先: Bob, Carol, Alice [not: 送り手, start: Carol]",
  "press 送る [keep]",
  "wait 値を選んで「送る」を押します",
  "",
  "group 送金アプリ",
  "  box アプリ as 送金アプリ [note: 選んだ 2 人の間で送る]",
  "end",
  "group ノード",
  "  box A as Node A [over: Participant Node, note: Alice を host する, for: Alice, rows: 4]",
  "  box B as Node B [over: Participant Node, note: Bob を host する, for: Bob, rows: 4]",
  "  box C as Node C [over: Participant Node, note: Carol を host する, for: Carol, rows: 4]",
  "end",
  "group Global Synchronizer",
  "  box Sequencer [note: 順序を付けて運ぶ, rows: 4]",
  "end",
  "",
  "name Sequencer: ブロックの提案者 [when: 仕組み = eth]",
  "",
  "step 送り手のノードが送る",
  "  say {仕組み} で {送り手} が送る。",
  "  アプリ -> {送り手}: コマンド",
  "  {送り手} -> Sequencer: 暗号文 [when: 仕組み = canton]",
  "  {送り手} -> Sequencer: 送金 [when: 仕組み = eth]",
  "  row Sequencer: 暗号文 宛先 {送り手}と{送り先} [when: 仕組み = canton]",
  "  row Sequencer: {送り手}→{送り先} 100 ドル [when: 仕組み != canton]",
  "",
  "step 中身が届くノードの台帳に行が増える",
  "  Sequencer -> {送り先}: View [when: 仕組み = canton]",
  "  Sequencer -> A, B, C: 中身 [when: 仕組み = eth]",
  "  row {送り手}, {送り先}: {送り手}→{送り先} 100 ドル [when: 仕組み = canton]",
  "  row A, B, C: {送り手}→{送り先} 100 ドル [when: 仕組み = eth]",
  "  note {送り手}, {送り先}: 中身を読める [color: green, when: 仕組み = canton, 送り先 = Alice | Bob | Carol]",
  "  note {ほか}: 何も届かない [color: slate, when: 仕組み = canton]",
  "",
  "answer {送り手}→{送り先} の送金は {ほか} のノードに届きません [when: 仕組み = canton]",
  "  say {送り手} と {送り先} のノードだけが中身を読みます。",
  "answer {送り手}→{送り先} の送金は全てのノードが読めます [tone: warn, when: 仕組み = eth]",
  "  say {ほか} のノードの台帳にも残ります。",
];
const STAGE = `${STAGE_LINES.join("\n")}\n`;
/** 押すたびに積まない舞台。値を選び直すと押す前の形に戻る */
const ONCE = STAGE.replace("press 送る [keep]", "press 送る");

/** 舞台の様子のうち、箱 1 つ */
interface BoardBox {
  name: string;
  status?: string;
  color?: string;
  rows: { n: number; text: string }[];
  more: number;
}
/** 段を終えた時の舞台の様子 */
interface Board {
  boxes: Record<string, BoardBox>;
  answer?: { text: string; say?: string; tone?: string };
  waiting: boolean;
}
interface Event {
  type: string;
  [key: string]: unknown;
}
interface Session {
  steps: { title: string; body: string; events: Event[] }[];
}

const parse = (text: string) => api("parseNotation")(text, { lang: "ja" });

/** 記法を読んだ原本。読めなければ落とす */
function parsed(text: string): unknown {
  const read = parse(text);
  expect(read.ok, `舞台の記法が読めない: ${read.ok ? "" : JSON.stringify(read.errors)}`).toBe(true);
  return read.ok ? read.diagram : {};
}

afterEach(() => releaseTry());

/** 舞台を置く */
function mountStage(text: string, width = 720): { host: HTMLElement; player: TryPlayer } {
  return mountTry(parsed(text), width, { lang: "ja" });
}

/** 選ぶ欄。無ければ落とす */
function select(host: HTMLElement, field: string): HTMLSelectElement {
  const found = host.querySelector<HTMLSelectElement>(`form[data-dragon="ask"] select[data-field="${field}"]`);
  expect(found, `${field} の選ぶ欄が無い`).not.toBeNull();
  return found as HTMLSelectElement;
}

/** 欄 `field` の値を `value` に選び直す */
function pick(host: HTMLElement, field: string, value: string): void {
  const box = select(host, field);
  box.value = value;
  box.dispatchEvent(new Event("change", { bubbles: true }));
}

/** 釦 `role` (`press` か `reset`) を押す */
function click(host: HTMLElement, role: "press" | "reset"): void {
  const button = host.querySelector<HTMLButtonElement>(`button[data-dragon="${role}"]`);
  expect(button, `${role} の釦が無い`).not.toBeNull();
  button?.click();
}

/** 押した後の原本 */
const sessionNow = (player: TryPlayer): Session => sessionOf(player) as Session;

/** 段ごとの舞台の様子 */
function boards(player: TryPlayer): Board[] {
  const rendered = draw("renderDiagram")(sessionOf(player), {
    design: "classic",
    line: "ruler",
    lang: "ja",
  });
  const stage = (rendered.layout as unknown as { stage?: { states?: Board[] } }).stage;
  expect(Array.isArray(stage?.states), "舞台の置き場所が段ごとの様子 (stage.states) を持たない").toBe(true);
  return stage?.states ?? [];
}

/** 最後の段の舞台の様子 */
function lastBoard(player: TryPlayer): Board {
  const all = boards(player);
  expect(all.length, "舞台の段ごとの様子が無い").toBeGreaterThan(0);
  return all[all.length - 1] as Board;
}

/** 押して足した段の出来事 (最初の段を除く) */
const pressedEvents = (player: TryPlayer): Event[] => sessionNow(player).steps.slice(1).flatMap((step) => step.events);
const ofType = (events: Event[], type: string): Event[] => events.filter((event) => event.type === type);

describe("舞台の記法 (#3593)", () => {
  it("stage-notation-round-trip", () => {
    const diagram = parsed(STAGE) as {
      kind?: string;
      blocks?: { stage?: Record<string, unknown> };
    };
    expect(diagram.kind, "舞台の図の種類").toBe("try");
    const stage = diagram.blocks?.stage as
      | {
          picks: unknown[];
          press: unknown;
          wait: unknown;
          groups: { name: string; boxes: unknown[] }[];
          names: unknown[];
          script: { title: string; body?: string; lines: unknown[] }[];
          answers: unknown[];
        }
      | undefined;
    expect(stage, "舞台の行が原本の舞台の欄 (blocks.stage) に入らない").toBeDefined();
    if (!stage) return;
    expect(stage.picks, "choose の行").toEqual([
      { field: "仕組み", values: [{ value: "canton", as: "Canton Network" }, { value: "eth", as: "Ethereum" }] },
      { field: "送り手", values: [{ value: "Alice" }, { value: "Bob" }, { value: "Carol" }] },
      { field: "送り先", values: [{ value: "Bob" }, { value: "Carol" }, { value: "Alice" }], not: "送り手", start: "Carol" },
    ]);
    expect(stage.press, "press の行").toEqual({ text: "送る", keep: true });
    expect(stage.wait, "wait の行").toBe("値を選んで「送る」を押します");
    expect(stage.groups.map((g) => g.name), "group の行").toEqual(["送金アプリ", "ノード", "Global Synchronizer"]);
    expect(stage.groups[1]?.boxes[0], "box の行の over と note と for と rows").toEqual({
      id: "A",
      name: "Node A",
      over: "Participant Node",
      note: "Alice を host する",
      for: "Alice",
      rows: 4,
    });
    expect(stage.names, "name の行").toEqual([{ box: "Sequencer", name: "ブロックの提案者", when: [{ field: "仕組み", op: "=", values: ["eth"] }] }]);
    expect(stage.script.map((s) => s.title), "段の題").toEqual(["送り手のノードが送る", "中身が届くノードの台帳に行が増える"]);
    expect(stage.script[0]?.body, "段の本文").toBe("{仕組み} で {送り手} が送る。");
    expect(stage.script[0]?.lines[0], "線の行").toEqual({ type: "pass", from: "アプリ", to: ["{送り手}"], label: "コマンド" });
    expect(stage.script[0]?.lines[4], "!= の条件").toEqual({
      type: "ledger",
      at: ["Sequencer"],
      text: "{送り手}→{送り先} 100 ドル",
      when: [{ field: "仕組み", op: "!=", values: ["canton"] }],
    });
    expect(stage.script[1]?.lines[4], "2 つの条件と | で並べた値").toEqual({
      type: "status",
      at: ["{送り手}", "{送り先}"],
      text: "中身を読める",
      color: "green",
      when: [
        { field: "仕組み", op: "=", values: ["canton"] },
        { field: "送り先", op: "=", values: ["Alice", "Bob", "Carol"] },
      ],
    });
    expect(stage.answers, "answer の行と字下げした say").toEqual([
      { text: "{送り手}→{送り先} の送金は {ほか} のノードに届きません", say: "{送り手} と {送り先} のノードだけが中身を読みます。", when: [{ field: "仕組み", op: "=", values: ["canton"] }] },
      { text: "{送り手}→{送り先} の送金は全てのノードが読めます", say: "{ほか} のノードの台帳にも残ります。", tone: "warn", when: [{ field: "仕組み", op: "=", values: ["eth"] }] },
    ]);
    expect(api("validateDiagram")(diagram).ok, "読んだ原本が原本の形の検査を通らない").toBe(true);
    expect(api("printNotation")(diagram), "書き戻した記法が元の記法と違う").toBe(STAGE);
  });

  it("stage-when-unknown-pick-is-error", () => {
    const nameLine = STAGE_LINES.findIndex((line) => line.startsWith("name ")) + 1;
    for (const [broken, word] of [
      [STAGE.replace("[when: 仕組み = eth]", "[when: 方式 = eth]"), "方式"],
      [STAGE.replace("[when: 仕組み = eth]", "[when: 仕組み = solana]"), "solana"],
    ] as const) {
      const problems = checkText("stage.dragon", broken, "notation", "ja");
      expect(problems, `${word} を名指した舞台の誤りの数`).toHaveLength(1);
      expect(problems[0]?.severity, `${word} を名指した舞台の誤りの重さ`).toBe("error");
      expect(problems[0]?.line, `${word} を名指した舞台の誤りの行`).toBe(nameLine);
      expect(problems[0]?.message, `${word} を名指した舞台の誤りの文`).toContain(word);
    }
  });
});

describe("舞台を押して流す (#3593)", () => {
  it("stage-press-plays-only-matching-lines", () => {
    const { host, player } = mountStage(ONCE);
    pick(host, "送り手", "Alice");
    pick(host, "送り先", "Bob");
    click(host, "press");
    const session = sessionNow(player);
    expect(session.steps.map((s) => s.title), "押して足した段").toEqual(["送る", "送り手のノードが送る", "中身が届くノードの台帳に行が増える"]);
    const events = pressedEvents(player);
    expect(ofType(events, "pass").map((e) => [e.from, e.to, e.label]), "Canton Network で走る札").toEqual([
      ["アプリ", ["A"], "コマンド"],
      ["A", ["Sequencer"], "暗号文"],
      ["Sequencer", ["B"], "View"],
    ]);
    expect(ofType(events, "ledger").map((e) => [e.at, e.text]), "Canton Network で増える台帳の行").toEqual([
      [["Sequencer"], "暗号文 宛先 AliceとBob"],
      [["A", "B"], "Alice→Bob 100 ドル"],
    ]);

    pick(host, "仕組み", "eth");
    click(host, "press");
    const eth = pressedEvents(player);
    expect(ofType(eth, "pass").map((e) => e.label), "Ethereum で走る札").toEqual(["コマンド", "送金", "中身"]);
    expect(ofType(eth, "status"), "Ethereum で成り立たない note の行").toEqual([]);
    expect(ofType(eth, "ledger").map((e) => e.at), "Ethereum で増える台帳の行").toEqual([["Sequencer"], ["A", "B", "C"]]);
  });

  it("stage-placeholders-resolve", () => {
    const { host, player } = mountStage(ONCE);
    pick(host, "送り手", "Bob");
    pick(host, "送り先", "Carol");
    click(host, "press");
    const session = sessionNow(player);
    expect(session.steps[1]?.body, "段の本文の {欄} は選んだ値の見せる字").toBe("Canton Network で Bob が送る。");
    const events = pressedEvents(player);
    expect(ofType(events, "pass")[1], "名札の所の {送り手} は Bob を for に持つ箱").toEqual({ type: "pass", from: "B", to: ["Sequencer"], label: "暗号文" });
    expect(ofType(events, "status"), "名札の所の {ほか} は選ばれなかった Alice を for に持つ箱").toEqual([
      { type: "status", at: ["B", "C"], text: "中身を読める", color: "green" },
      { type: "status", at: ["A"], text: "何も届かない", color: "slate" },
    ]);
    expect(ofType(events, "ledger")[1], "字の所の {欄} は選んだ値").toEqual({ type: "ledger", at: ["B", "C"], text: "Bob→Carol 100 ドル" });
    expect(lastBoard(player).answer?.text, "答えの {ほか} は選ばれなかった値").toBe("Bob→Carol の送金は Alice のノードに届きません");
  });

  it("stage-not-keeps-picks-apart", () => {
    const { host } = mountStage(ONCE);
    expect([select(host, "送り手").value, select(host, "送り先").value], "start の値").toEqual(["Alice", "Carol"]);
    pick(host, "送り手", "Carol");
    expect(select(host, "送り先").value, "送り手と同じ値を選んだ後の送り先").toBe("Bob");
    pick(host, "送り先", "Carol");
    expect(select(host, "送り手").value, "送り先と同じ値を選んだ後の送り手").toBe("Alice");
    expect(
      [...select(host, "仕組み").options].map((o) => [o.value, o.textContent]),
      "as を持つ値の選ぶ欄の字",
    ).toEqual([
      ["canton", "Canton Network"],
      ["eth", "Ethereum"],
    ]);
  });

  it("stage-repick-resets", () => {
    const { host, player } = mountStage(ONCE);
    click(host, "press");
    const pressed = lastBoard(player);
    expect(pressed.boxes.A?.rows.length, "押した後の Node A の台帳の行").toBe(1);
    expect(pressed.boxes.B?.color, "押した後の関わらない Node B の色").toBe("slate");
    expect(pressed.boxes.A?.color, "押した後の Node A の色").toBe("green");
    expect(pressed.answer, "押した後の答え").toBeDefined();
    pick(host, "送り先", "Bob");
    expect(sessionNow(player).steps, "選び直した後の段").toHaveLength(1);
    const reset = lastBoard(player);
    expect(Object.values(reset.boxes).flatMap((box) => box.rows), "選び直した後の台帳の行").toEqual([]);
    expect(Object.values(reset.boxes).flatMap((box) => (box.color === undefined ? [] : [box.color])), "選び直した後の箱の色").toEqual([]);
    expect(reset.answer, "選び直した後の答え").toBeUndefined();
    expect(reset.waiting, "選び直した後に押す前の案内を出す").toBe(true);
  });

  it("stage-keep-accumulates-and-reset-clears", () => {
    const { host, player } = mountStage(STAGE);
    expect(host.querySelector('button[data-dragon="reset"]')?.textContent, "keep の釦の図のやり直す釦").toBe("やり直す");
    click(host, "press");
    pick(host, "送り手", "Bob");
    click(host, "press");
    const kept = lastBoard(player);
    expect(kept.boxes.Sequencer?.rows, "2 回押した後の Sequencer の台帳").toEqual([
      { n: 1, text: "暗号文 宛先 AliceとCarol" },
      { n: 2, text: "暗号文 宛先 BobとCarol" },
    ]);
    expect(kept.boxes.A?.rows.map((r) => r.n), "2 回目に関わらない Node A の台帳").toEqual([1]);
    expect(kept.boxes.A?.color, "2 回目に関わらない Node A の色").toBe("slate");
    click(host, "reset");
    expect(sessionNow(player).steps, "やり直した後の段").toHaveLength(1);
    expect(lastBoard(player).boxes.Sequencer?.rows, "やり直した後の Sequencer の台帳").toEqual([]);
    expect([select(host, "送り手").value, select(host, "送り先").value], "やり直した後の選ぶ欄").toEqual(["Alice", "Carol"]);
  });

  it("stage-rows-fold-older-lines", () => {
    const { host, player } = mountStage(STAGE);
    for (let i = 0; i < 5; i++) click(host, "press");
    const sequencer = lastBoard(player).boxes.Sequencer;
    expect(sequencer?.rows.map((r) => r.n), "rows: 4 の箱が出す行").toEqual([2, 3, 4, 5]);
    expect(sequencer?.more, "rows: 4 の箱が畳んだ行の数").toBe(1);
    const svg = draw("renderDiagram")(sessionOf(player), {
      design: "classic",
      line: "ruler",
      lang: "ja",
    }).svg;
    expect(svg, "畳んだ行の字").toContain("ほか 1 行");
  });

  it("stage-answer-shows-matching-tone", () => {
    const { host, player } = mountStage(ONCE);
    click(host, "press");
    const all = boards(player);
    expect(all.slice(0, -1).map((b) => b.answer), "最後の段より前の答え").toEqual(all.slice(0, -1).map(() => undefined));
    expect(all[all.length - 1]?.answer, "Canton Network の答え").toEqual({
      text: "Alice→Carol の送金は Bob のノードに届きません",
      say: "Alice と Carol のノードだけが中身を読みます。",
    });
    pick(host, "仕組み", "eth");
    click(host, "press");
    expect(lastBoard(player).answer, "Ethereum の答え").toEqual({
      text: "Alice→Carol の送金は全てのノードが読めます",
      say: "Bob のノードの台帳にも残ります。",
      tone: "warn",
    });
    const svg = draw("renderDiagram")(sessionOf(player), {
      design: "classic",
      line: "ruler",
      lang: "ja",
    }).svg;
    const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
    const warn = [...doc.querySelectorAll('[data-answer][data-tone="warn"]')];
    expect(warn.map((g) => g.textContent ?? ""), "黄で出す答えの欄").toEqual([expect.stringContaining("全てのノードが読めます")]);
    expect(warn[0]?.getAttribute("style") ?? "", "tone: warn の答えの色").toContain("amber");
  });
});

describe("canton-network の舞台の見本 (#3593)", () => {
  it("stage-canton-network-sample-clean", () => {
    const file = join(EXAMPLES, "canton-network.dragon");
    expect(existsSync(file), "packages/dragon/examples に canton-network.dragon が無い").toBe(true);
    if (!existsSync(file)) return;
    const text = readFileSync(file, "utf8");
    const diagram = parsed(text) as {
      blocks?: { stage?: { picks?: unknown[]; press?: { keep?: boolean } } };
    };
    expect(diagram.blocks?.stage?.picks, "見本の選ぶ欄").toHaveLength(3);
    expect(diagram.blocks?.stage?.press?.keep, "見本の送る釦は押すたびに積む").toBe(true);
    const problems = checkText("canton-network.dragon", text, "notation", "ja", { layout: (step, said) => `段 ${step}: ${said}` });
    expect(problems.map((p) => `${p.line}: ${p.message}`), "dragon check --layout の誤りと崩れ").toEqual([]);
    for (const width of [undefined, 390]) {
      const rendered = draw("renderDiagram")(diagram, {
        design: "classic",
        line: "ruler",
        lang: "ja",
        ...(width === undefined ? {} : { width }),
      }) as unknown as { overlaps?: unknown[] };
      expect(rendered.overlaps, `幅 ${width ?? "既定"} で描いた見本の字の重なり`).toEqual([]);
    }
  });
});
