// @vitest-environment jsdom
/**
 * 試す図の状態の部品 (`shift`、#3536)。
 *
 * 状態は状態遷移図と同じ `box` の行で、移れる道は最初の `step` より前の線の行で書き、`shift` の行で状態の部品を置く。
 * 入力の帯がチップを送ると、2 つ目の欄の値と同じ名前の道で今の状態から移る。
 * 今の状態に置いた関門に合わないチップはその状態で止まり、移る道が無いチップは `into` の記録の列に断った記録を足す。
 * 図は bitsumi の Canton の図解の「入力のコントラクトの状態で拒否が変わる」で、日本語と英語の記法を `packages/dragon/examples/` に置く。
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { api } from "./diagram-support";
import { draw } from "./render-support";
import { askStrip, mountTry, releaseTry, sendButton, sessionOf } from "./try-support";

afterEach(releaseTry);

const DIR = join(process.cwd(), "packages/dragon/examples");
const notation = (file: string): string => readFileSync(join(DIR, file), "utf8");

interface ShiftState {
  shifts?: Record<string, string>;
  logs?: Record<string, { items: string[]; node?: string; error?: string; retry?: boolean; nomove?: true }[]>;
}

/** 描き直した状態の部品の置き方 (#3536) のうち、検査が読む所 */
interface ShiftPlaced {
  kinds: Record<string, string>;
  badges: Record<string, string[]>;
  bands: { id: string; texts: string[]; on: boolean[] }[];
  refused: { id: string; moment: number }[];
}

const statesOf = (diagram: unknown): ShiftState[] =>
  (draw("renderDiagram")(diagram).layout as unknown as { states: ShiftState[] }).states;

/** 入力の帯の選ぶ欄 (select) で値を選んで送る。欄か候補が無ければ落とす */
function choose(host: HTMLElement, values: Record<string, string>): void {
  for (const [field, value] of Object.entries(values)) {
    const select = askStrip(host)?.querySelector(`select[data-field="${field}"]`);
    const options = select instanceof HTMLSelectElement ? [...select.options].map((o) => o.value) : [];
    expect(options, `選ぶ欄 ${field} に候補 ${value} が無い`).toContain(value);
    if (!(select instanceof HTMLSelectElement)) continue;
    select.value = value;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  sendButton(host)?.click();
}

describe("試す図の状態の部品", () => {
  it("try-shift-round-trip", () => {
    for (const [file, lang] of [
      ["canton-contract-state.dragon", "ja"],
      ["canton-contract-state.en.dragon", "en"],
    ] as const) {
      const text = notation(file);
      const parsed = api("parseNotation")(text, { lang });
      expect(parsed.ok, JSON.stringify(parsed.ok ? [] : parsed.errors)).toBe(true);
      if (!parsed.ok) continue;
      // 見本の最初の説明の行は注釈で、原本に残らない
      expect(api("printNotation")(parsed.diagram)).toBe(text.replace(/^\/\/.*\n/u, ""));
      expect(api("validateDiagram")(parsed.diagram).ok).toBe(true);
    }
  });

  it("try-shift-author-steps-move-and-refuse", () => {
    const parsed = api("parseNotation")(notation("canton-contract-state.dragon"), { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const states = statesOf(parsed.diagram);
    expect(states.map((s) => s.shifts?.コントラクトX)).toEqual(["作られる途中", "作られる途中", "active", "archiveの途中", "archived", "archived"]);
    const log = states[states.length - 1]?.logs?.拒否の記録 ?? [];
    expect(log.map((r) => [r.node, r.error, r.retry])).toEqual([
      ["作られる途中", "LOCKED_CONTRACTS", true],
      ["archived", "INACTIVE_CONTRACTS", false],
    ]);
  });

  // 描き直した形 (#3536)。関門の再試行で状態の種類を決め、lock する状態の上に lock しているチップの帯を置き、関門で断った出来事を箱に印す
  it("try-shift-redesign-kinds-bands-and-refusals", () => {
    const parsed = api("parseNotation")(notation("canton-contract-state.dragon"), { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const rendered = draw("renderDiagram")(parsed.diagram, { lang: "ja" });
    const shift = (rendered.layout as unknown as { shifts?: ShiftPlaced[] }).shifts?.[0];
    expect(shift?.kinds).toEqual({ 作られる途中: "lock", active: "use", archiveの途中: "lock", archived: "dead" });
    expect(shift?.bands.map((b) => b.id)).toEqual(["作られる途中", "archiveの途中"]);
    // 帯の字は、その状態が今の状態の間は lock しているチップ (作られる途中は出したチップ T0、archiveの途中は移したチップ T1) を書く
    const creating = shift?.bands.find((b) => b.id === "作られる途中");
    const archiving = shift?.bands.find((b) => b.id === "archiveの途中");
    expect(new Set(creating?.texts.filter((_, k) => creating.on[k]))).toEqual(new Set(["T0がlock中"]));
    expect(new Set(archiving?.texts.filter((_, k) => archiving.on[k]))).toEqual(new Set(["T1がlock中"]));
    expect(new Set(archiving?.texts.filter((_, k) => !archiving.on[k]))).toEqual(new Set(["結果待ちの間lock"]));
    // 関門で断った出来事は 2 つで、断った状態の箱に × を出し、移る道の無い出来事は印さない
    expect(shift?.refused.map((r) => r.id)).toEqual(["作られる途中", "archived"]);
    expect([...rendered.svg.matchAll(/data-refused="([^"]+)"/gu)].map((m) => m[1])).toEqual(["作られる途中", "archived"]);
  });

  it("try-shift-stacked-badge-names-the-holder", () => {
    const parsed = api("parseNotation")(notation("canton-contract-state.dragon"), { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const layout = draw("renderDiagram")(parsed.diagram, { lang: "ja", width: 390 }).layout as unknown as { arrangement: string; shifts?: ShiftPlaced[] };
    expect(layout.arrangement).toBe("stack");
    const shift = layout.shifts?.[0];
    // 縦に組んだ形は帯を置かず、lock する状態が今の状態の間は箱の札に lock しているチップを書く
    expect(shift?.bands).toEqual([]);
    expect(shift?.badges.archiveの途中).toContain("T1がlock中");
    expect(shift?.badges.active).toEqual(expect.arrayContaining(["入力に使える"]));
  });

  it("try-shift-reader-send-without-path-adds-one-record", () => {
    const parsed = api("parseNotation")(notation("canton-contract-state.dragon"), { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const { host, player } = mountTry(parsed.diagram, 720, { lang: "ja" });
    const records = (): number => (statesOf(sessionOf(player)).at(-1)?.logs?.拒否の記録 ?? []).length;
    const current = (): string | undefined => statesOf(sessionOf(player)).at(-1)?.shifts?.コントラクトX;
    expect(current()).toBe("作られる途中");
    expect(records()).toBe(0);
    // 作られる途中は関門で断る (LOCKED_CONTRACTS)
    choose(host, { トランザクション: "T2", 出来事: "Xを使う" });
    expect(records()).toBe(1);
    expect(current()).toBe("作られる途中");
    // 作られる途中から「拒否される」の道は無いので、移り先の無い記録が 1 件増える
    choose(host, { トランザクション: "T0", 出来事: "拒否される" });
    expect(records()).toBe(2);
    expect(statesOf(sessionOf(player)).at(-1)?.logs?.拒否の記録?.[1]?.nomove).toBe(true);
    // 道のある出来事は移り、記録は増えない
    choose(host, { トランザクション: "T0", 出来事: "コミットされる" });
    expect(current()).toBe("active");
    expect(records()).toBe(2);
  });
});
