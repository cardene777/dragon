// @vitest-environment jsdom
/**
 * 試す図の時間軸の部品 (`tick`、#3536)。
 *
 * `tick` の行で目盛りの数と最初の量と 1 目盛りで溜まる量を書き、`from` を書かない `press` の行で時刻を進める釦を置く。
 * 釦を押すと時刻が `take` 目盛り進み、進めた目盛りごとに `gain` だけ量が溜まる。入力の帯がチップを送ると、2 つ目の欄の値を費用として量から引き、
 * 量が費用に足りなければ `no` の名前で断って `into` の記録の列に記録を足す。最後の目盛りより先へは時刻を進められない。
 * 図は bitsumi の Canton の図解の「traffic残高が溜まって減る」で、日本語と英語の記法を `packages/dragon/examples/` に置く。
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { api } from "./diagram-support";
import { draw } from "./render-support";
import { askStrip, mountTry, pressButton, releaseTry, sendButton, sessionOf } from "./try-support";

afterEach(releaseTry);

const DIR = join(process.cwd(), "packages/dragon/examples");
const notation = (file: string): string => readFileSync(join(DIR, file), "utf8");

interface TickState {
  ticks?: Record<string, { at: number; amount: number; sent: { item: string; at: number; ok: boolean }[] }>;
  logs?: Record<string, { items: string[]; node?: string; error?: string; retry?: boolean; tick?: number }[]>;
}

/** 描き直した時間軸の部品の置き方 (#3536) のうち、検査が読む所 */
interface TickPlaced {
  values: string[];
  lines: [number, number][][];
  zero: number;
  marks: { kind: string; text: string; y1: number; y2: number }[];
}

const statesOf = (diagram: unknown): TickState[] =>
  (draw("renderDiagram")(diagram).layout as unknown as { states: TickState[] }).states;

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

describe("試す図の時間軸の部品", () => {
  it("try-tick-round-trip", () => {
    for (const [file, lang] of [
      ["canton-traffic-time.dragon", "ja"],
      ["canton-traffic-time.en.dragon", "en"],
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

  it("try-tick-author-steps-fill-spend-and-refuse", () => {
    const parsed = api("parseNotation")(notation("canton-traffic-time.dragon"), { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const states = statesOf(parsed.diagram);
    // 段ごとの後の [目盛り, 量]。0 分の 30 から、待つと 1 目盛りごとに 5 溜まり、送ると費用の分だけ減り、足りない送信は量を変えない
    expect(states.map((s) => [s.ticks?.traffic残高?.at, s.ticks?.traffic残高?.amount])).toEqual([
      [3, 45],
      [3, 10],
      [5, 20],
      [7, 0],
    ]);
    const log = states.at(-1)?.logs?.拒否の記録 ?? [];
    expect(log.map((r) => [r.node, r.error, r.retry, r.tick])).toEqual([["traffic残高", "SEQUENCER_NOT_ENOUGH_TRAFFIC_CREDIT", true, 5]]);
  });

  it("try-tick-reader-send-at-short-time-adds-one-record", () => {
    const parsed = api("parseNotation")(notation("canton-traffic-time.dragon"), { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const { host, player } = mountTry(parsed.diagram, 720, { lang: "ja" });
    const last = (): TickState | undefined => statesOf(sessionOf(player)).at(-1);
    const records = (): number => (last()?.logs?.拒否の記録 ?? []).length;
    const now = (): [number | undefined, number | undefined] => [last()?.ticks?.traffic残高?.at, last()?.ticks?.traffic残高?.amount];
    expect(now()).toEqual([3, 45]);
    expect(records()).toBe(0);
    // 量が足りる費用は通り、記録は増えない
    choose(host, { batch: "batch3", 費用: "35" });
    expect(now()).toEqual([3, 10]);
    expect(records()).toBe(0);
    // 量が足りない時刻に送ると断られ、記録が 1 件増え、量は変わらない
    choose(host, { batch: "batch3", 費用: "30" });
    expect(records()).toBe(1);
    expect(now()).toEqual([3, 10]);
    expect(last()?.logs?.拒否の記録?.[0]?.error).toBe("SEQUENCER_NOT_ENOUGH_TRAFFIC_CREDIT");
    // 待つと時刻が進んで base allocation の分だけ溜まり、同じ費用が通る
    for (let k = 0; k < 4; k++) pressButton(host, "待つ")?.click();
    expect(now()).toEqual([7, 30]);
    choose(host, { batch: "batch3", 費用: "30" });
    expect(now()).toEqual([7, 0]);
    expect(records()).toBe(1);
  });

  // 買い足す釦 (`add`、#3536)。押すと時刻を進めずに量を足し、上限で止める。add は from を書いた釦には書けない
  it("try-tick-buy-adds-without-moving-time", () => {
    const parsed = api("parseNotation")(notation("canton-traffic-time.dragon"), { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const { host, player } = mountTry(parsed.diagram, 720, { lang: "ja" });
    const last = (): TickState | undefined => statesOf(sessionOf(player)).at(-1);
    const now = (): [number | undefined, number | undefined] => [last()?.ticks?.traffic残高?.at, last()?.ticks?.traffic残高?.amount];
    expect(now()).toEqual([3, 45]);
    pressButton(host, "20買い足す")?.click();
    expect(now()).toEqual([3, 65]);
    expect(host.querySelector(".dg-say")?.textContent).toContain("traffic残高を20買い足し、65になった。");
    // 上限 (100) を超えて足さない
    for (let k = 0; k < 3; k++) pressButton(host, "20買い足す")?.click();
    expect(now()).toEqual([3, 100]);
    const layout = draw("renderDiagram")(sessionOf(player), { lang: "ja" }).layout as unknown as { ticks?: { marks: { kind: string; text: string }[] }[] };
    expect(layout.ticks?.[0]?.marks.map((m) => [m.kind, m.text])).toEqual([
      ["buy", "+20"],
      ["buy", "+20"],
      ["buy", "+15"],
    ]);
    const refused = api("parseNotation")(
      notation("canton-traffic-time.dragon").replace("press 20買い足す [into: traffic残高, add: 20]", "queue 待ち\npress 20買い足す [from: 待ち, into: 拒否の記録, take: 1, add: 20]"),
      { lang: "ja" },
    );
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.errors[0]?.message).toContain("add は from を書かない時間軸の釦にだけ書ける");
  });

  // 描き直した形 (#3536)。量の線を時点ごとに伸ばし、送って引いた所と量が足りずに断った送信を線の脇に残す
  it("try-tick-redesign-lines-and-marks", () => {
    const parsed = api("parseNotation")(notation("canton-traffic-time.dragon"), { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const tick = (draw("renderDiagram")(parsed.diagram, { lang: "ja" }).layout as unknown as { ticks?: TickPlaced[] }).ticks?.[0];
    expect(tick?.values.at(-1)).toBe("0");
    expect(tick?.marks.map((m) => [m.kind, m.text])).toEqual([
      ["spend", "−35"],
      ["refused", "費用30"],
      ["spend", "−30"],
    ]);
    // 量の線は時点ごとに点が増えるだけで、前の時点の点を書き換えない
    const lines = tick?.lines ?? [];
    for (let k = 1; k < lines.length; k++) expect(lines[k]?.slice(0, lines[k - 1]?.length)).toEqual(lines[k - 1]);
    // 断った送信の棒は 0 から費用の高さまで
    const bar = tick?.marks.find((m) => m.kind === "refused");
    expect(bar?.y2).toBe(tick?.zero);
  });

  it("try-tick-wait-stops-at-the-last-tick", () => {
    const parsed = api("parseNotation")(notation("canton-traffic-time.en.dragon"), { lang: "en" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const { host, player } = mountTry(parsed.diagram, 390, { lang: "en" });
    const at = (): number | undefined => statesOf(sessionOf(player)).at(-1)?.ticks?.traffic?.at;
    const wait = pressButton(host, "Wait");
    expect(wait).not.toBeNull();
    for (let k = 0; k < 6; k++) wait?.click();
    expect(at()).toBe(9);
    expect(wait?.disabled).toBe(true);
    expect(host.querySelector('[data-dragon="reason"]')?.textContent).toContain('"Wait" cannot be pressed');
    // 押せない釦を押しても段は増えない
    wait?.click();
    expect(at()).toBe(9);
  });

  it("try-tick-refuses-moving-past-the-last-tick-in-author-steps", () => {
    const text = notation("canton-traffic-time.dragon").replace("count: 10", "count: 4");
    const parsed = api("parseNotation")(text, { lang: "ja" });
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.errors[0]?.message).toContain("4 目盛り");
  });
});
