// @vitest-environment jsdom
/**
 * シミュレーション図の舞台の検査の場面 (#3597)。
 *
 * 検査の場面は、箱 (`inspect <箱>`) が届いた物を開け、字下げした `test` の行を書いた順に走らせ、`fail` の条件が成り立つ検査で落ちる舞台。
 * 全ての検査が通れば `ok` の字を、1 つでも落ちれば `ng` の字を応答として `to` の箱へ送る。
 * 見た目は回路と信号 (`circuit`)、書類と判 (`paper`)、立体の検査場 (`iso`) の 3 つで、書き手は `look` で決め、読み手は図の上の切替で替えられる。
 * 押した後の原本は再生の部品の `player.diagram` に持ち、段ごとの様子は描く部品が返す置き場所 (`layout.stage.states`) で確かめる。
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
const LOOKS = ["circuit", "paper", "iso"] as const;

/** 検査の場面の行を全て使う記法。`printNotation` が書き戻す形のまま書く */
const INSPECT_LINES = [
  "try どの検査が何を見つけるのか",
  "",
  "choose 問題: none as 問題が無い, conformance as 再実行すると結果が違う, consistency as 入力のコントラクトが消費済み",
  "press 検査する",
  "wait 問題を選んで「検査する」を押します",
  "",
  "box Sequencer [note: 暗号のまま運ぶ]",
  "box B as Node B [over: Participant Node, note: Bob を host する]",
  "box Mediator [note: 応答を集める]",
  "",
  "inspect B: View [from: Sequencer, to: Mediator, key: B の秘密鍵, ok: Approve, ng: Reject, look: paper]",
  "  test conformance: Daml のロジックを再実行し、View が主張する結果と同じかを見る [fail: 問題 = conformance, why: 再実行の結果が View の主張と違う]",
  "  test authorization: 各 action を要る party が認可したかを確かめる",
  "  test consistency: 入力のコントラクトが手元の ACS でまだ active かを確かめる [fail: 問題 = consistency, why: 入力のコントラクトが消費済み]",
  "end",
  "",
  "answer 全ての検査が通り、ノードは Approve を返します [when: 問題 = none]",
  "  say 受けた View で全ての検査が通ると、ノードは Approve を作ります。",
  "answer {問題} ので、ノードは Reject を返します [tone: warn, when: 問題 != none]",
  "  say どれか 1 つでも落ちると、理由を付けた Reject を作ります。",
];
const INSPECT = `${INSPECT_LINES.join("\n")}\n`;
const INSPECT_LINE = INSPECT_LINES.findIndex((line) => line.startsWith("inspect ")) + 1;

interface BoardBox {
  name: string;
  status?: string;
  color?: string;
}
interface Board {
  boxes: Record<string, BoardBox>;
  inspect?: { tests: (string | undefined)[]; verdict?: { ok: boolean; word: string } };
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
  expect(read.ok, `検査の場面の記法が読めない: ${read.ok ? "" : JSON.stringify(read.errors)}`).toBe(true);
  return read.ok ? read.diagram : {};
}

afterEach(() => releaseTry());

function mountInspect(text: string, width = 720): { host: HTMLElement; player: TryPlayer } {
  return mountTry(parsed(text), width, { lang: "ja" });
}

function select(host: HTMLElement, field: string): HTMLSelectElement {
  const found = host.querySelector<HTMLSelectElement>(`form[data-dragon="ask"] select[data-field="${field}"]`);
  expect(found, `${field} の選ぶ欄が無い`).not.toBeNull();
  return found as HTMLSelectElement;
}

function pick(host: HTMLElement, field: string, value: string): void {
  const box = select(host, field);
  box.value = value;
  box.dispatchEvent(new Event("change", { bubbles: true }));
}

function press(host: HTMLElement): void {
  const button = host.querySelector<HTMLButtonElement>('button[data-dragon="press"]');
  expect(button, "検査する釦が無い").not.toBeNull();
  button?.click();
}

/** 見た目の切替の釦 */
function lookButton(host: HTMLElement, look: string): HTMLButtonElement {
  const button = host.querySelector<HTMLButtonElement>(`button[data-dragon="look"][data-look="${look}"]`);
  expect(button, `見た目 ${look} の切替の釦が無い`).not.toBeNull();
  return button as HTMLButtonElement;
}

const sessionNow = (player: TryPlayer): Session => sessionOf(player) as Session;
const pressedEvents = (player: TryPlayer): Event[] => sessionNow(player).steps.slice(1).flatMap((step) => step.events);
const ofType = (events: Event[], type: string): Event[] => events.filter((event) => event.type === type);

function lastBoard(player: TryPlayer): Board {
  const rendered = draw("renderDiagram")(sessionOf(player), {
    design: "classic",
    line: "ruler",
    lang: "ja",
  });
  const states =
    (rendered.layout as unknown as { stage?: { states?: Board[] } }).stage?.states ?? [];
  expect(states.length, "舞台の段ごとの様子が無い").toBeGreaterThan(0);
  return states[states.length - 1] as Board;
}

/** 描いた SVG の見た目の名前 */
function drawnLook(diagram: unknown): string | null {
  const svg = draw("renderDiagram")(diagram, { design: "classic", line: "ruler", lang: "ja" }).svg;
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  return doc.querySelector("[data-look]")?.getAttribute("data-look") ?? null;
}

describe("検査の場面の記法 (#3597)", () => {
  it("inspect-notation-round-trip", () => {
    const diagram = parsed(INSPECT) as {
      kind?: string;
      blocks?: { stage?: Record<string, unknown> };
    };
    expect(diagram.kind, "検査の場面の図の種類").toBe("try");
    const stage = diagram.blocks?.stage as { boxes?: unknown[]; groups?: unknown[]; script?: unknown[]; inspect?: unknown } | undefined;
    expect(stage, "検査の場面の行が原本の舞台の欄 (blocks.stage) に入らない").toBeDefined();
    if (!stage) return;
    expect(stage.boxes, "group の外の box の行").toEqual([
      { id: "Sequencer", note: "暗号のまま運ぶ" },
      { id: "B", name: "Node B", over: "Participant Node", note: "Bob を host する" },
      { id: "Mediator", note: "応答を集める" },
    ]);
    expect(stage.groups, "検査の場面の帯").toEqual([]);
    expect(stage.script, "検査の場面の段").toEqual([]);
    expect(stage.inspect, "inspect の行と字下げした test の行").toEqual({
      at: "B",
      item: "View",
      from: "Sequencer",
      to: "Mediator",
      key: "B の秘密鍵",
      ok: "Approve",
      ng: "Reject",
      look: "paper",
      tests: [
        {
          name: "conformance",
          text: "Daml のロジックを再実行し、View が主張する結果と同じかを見る",
          fail: [{ field: "問題", op: "=", values: ["conformance"] }],
          why: "再実行の結果が View の主張と違う",
        },
        { name: "authorization", text: "各 action を要る party が認可したかを確かめる" },
        {
          name: "consistency",
          text: "入力のコントラクトが手元の ACS でまだ active かを確かめる",
          fail: [{ field: "問題", op: "=", values: ["consistency"] }],
          why: "入力のコントラクトが消費済み",
        },
      ],
    });
    expect(api("validateDiagram")(diagram).ok, "読んだ原本が原本の形の検査を通らない").toBe(true);
    expect(api("printNotation")(diagram), "書き戻した記法が元の記法と違う").toBe(INSPECT);
  });

  it("inspect-unknown-name-is-error", () => {
    for (const [broken, word] of [
      [INSPECT.replace("to: Mediator", "to: Med"), "Med"],
      [INSPECT.replace("from: Sequencer", "from: Seq"), "Seq"],
      [INSPECT.replace("inspect B:", "inspect X:"), "X"],
      [INSPECT.replace("look: paper", "look: unknown"), "unknown"],
    ] as const) {
      const problems = checkText("inspect.dragon", broken, "notation", "ja");
      expect(problems, `${word} を名指した検査の場面の誤りの数`).toHaveLength(1);
      expect(problems[0]?.severity, `${word} を名指した検査の場面の誤りの重さ`).toBe("error");
      expect(problems[0]?.line, `${word} を名指した検査の場面の誤りの行`).toBe(INSPECT_LINE);
      expect(problems[0]?.message, `${word} を名指した検査の場面の誤りの文`).toContain(word);
    }
  });
});

describe("検査の場面を押して流す (#3597)", () => {
  it("inspect-press-fails-matching-test", () => {
    const { host, player } = mountInspect(INSPECT);
    pick(host, "問題", "consistency");
    press(host);
    const probes = ofType(pressedEvents(player), "probe").map((e) => [e.n, e.ok]);
    expect(probes, "consistency の問題で走る検査").toEqual([
      [0, true],
      [1, true],
      [2, false],
    ]);
    expect(lastBoard(player).inspect?.tests, "consistency の問題で落ちた印").toEqual(["ok", "ok", "ng"]);

    pick(host, "問題", "none");
    press(host);
    expect(ofType(pressedEvents(player), "probe").map((e) => e.ok), "問題が無い時に走る検査").toEqual([true, true, true]);
    expect(lastBoard(player).inspect?.tests, "問題が無い時の印").toEqual(["ok", "ok", "ok"]);
  });

  it("inspect-reply-reaches-target", () => {
    const { host, player } = mountInspect(INSPECT);
    pick(host, "問題", "consistency");
    press(host);
    expect(ofType(pressedEvents(player), "verdict"), "落ちた時の応答").toEqual([{ type: "verdict", ok: false, word: "Reject" }]);
    const rejected = lastBoard(player);
    expect(rejected.boxes.Mediator?.status, "Reject を受けた Mediator の字").toBe("Reject を受けた");
    expect(rejected.boxes.Mediator?.color, "Reject を受けた Mediator の色").toBe("amber");
    expect(rejected.answer?.text, "落ちた時の答え").toBe("入力のコントラクトが消費済み ので、ノードは Reject を返します");

    pick(host, "問題", "none");
    press(host);
    const approved = lastBoard(player);
    expect(approved.inspect?.verdict, "通った時の応答").toEqual({ ok: true, word: "Approve" });
    expect(approved.boxes.Mediator?.status, "Approve を受けた Mediator の字").toBe("Approve を受けた");
    expect(approved.boxes.Mediator?.color, "Approve を受けた Mediator の色").toBe("green");
  });

  it("inspect-look-default-and-named", () => {
    expect(drawnLook(parsed(INSPECT.replace(", look: paper", ""))), "look を書かない検査の場面の見た目").toBe("circuit");
    for (const look of LOOKS) expect(drawnLook(parsed(INSPECT.replace("look: paper", `look: ${look}`))), `look: ${look} の見た目`).toBe(look);
  });

  it("inspect-look-switch-redraws", () => {
    const { host, player } = mountInspect(INSPECT);
    expect(lookButton(host, "paper").getAttribute("aria-pressed"), "書き手が決めた見た目の切替").toBe("true");
    pick(host, "問題", "consistency");
    press(host);
    lookButton(host, "iso").click();
    expect(sessionNow(player).steps, "切り替えた後の段").toHaveLength(1);
    expect(select(host, "問題").value, "切り替えた後の選ぶ欄").toBe("consistency");
    expect(drawnLook(sessionOf(player)), "切り替えた後の見た目").toBe("iso");
    expect(lookButton(host, "iso").getAttribute("aria-pressed"), "切り替えた見た目の切替").toBe("true");
    expect(lookButton(host, "paper").getAttribute("aria-pressed"), "前の見た目の切替").toBe("false");
    press(host);
    expect(sessionNow(player).steps.length, "切り替えた後に押した段").toBeGreaterThan(1);
    expect(drawnLook(sessionOf(player)), "切り替えた後に押した見た目").toBe("iso");
  });
});

describe("canton-checks の検査の場面の見本 (#3597)", () => {
  it("inspect-canton-sample-clean", () => {
    const file = join(EXAMPLES, "canton-checks.dragon");
    expect(existsSync(file), "packages/dragon/examples に canton-checks.dragon が無い").toBe(true);
    if (!existsSync(file)) return;
    const text = readFileSync(file, "utf8");
    const diagram = parsed(text) as {
      blocks?: { stage?: { inspect?: { tests?: unknown[]; look?: string } } };
    };
    expect(diagram.blocks?.stage?.inspect?.tests, "見本の検査").toHaveLength(5);
    expect(diagram.blocks?.stage?.inspect?.look, "見本は既定の見た目で書く").toBeUndefined();
    for (const look of LOOKS) {
      const variant = text.replace(/^(inspect .*)\]$/mu, `$1, look: ${look}]`);
      expect(variant, `look: ${look} を足した見本`).toContain(`look: ${look}]`);
      const problems = checkText("canton-checks.dragon", variant, "notation", "ja", { layout: (step, said) => `段 ${step}: ${said}` });
      expect(problems.map((p) => `${p.line}: ${p.message}`), `look: ${look} の dragon check --layout の誤りと崩れ`).toEqual([]);
    }
  });
});
