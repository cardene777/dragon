// @vitest-environment jsdom
/**
 * 待ち行列の件数の上限 (`queue <名札> [most: <件数>]`、#3536)。
 *
 * `most` を書くと、箱はその件数分の高さで描き、読み手はその件数を超えて送れない。書かない待ち行列は今の高さと上限のまま描く。
 * 中身が数件の待ち行列が、空の時も 6 件分の高さを取って図の下へ大きな空きを作っていたので足した。
 */
import { afterEach, describe, expect, it } from "vitest";
import { api, type Parsed } from "./diagram-support";
import { mountTry, parsedTry, releaseTry, send, sendButton, tryLayout } from "./try-support";

afterEach(releaseTry);

/** 待ち行列の行 `queue` を持つ小さな試す図。`examples` を最初の段の後ろに足す */
const figure = (queue: string, examples: readonly string[] = []): string =>
  ["try most", queue, "ask name, fee [into: pool]", "choose name: a, b, c", "choose fee: 1, 2", "step start", "  say 始める。", ...examples].join("\n");

/** 図の中の待ち行列の高さと上限 */
function placed(text: string): { height: number; most: number | undefined } {
  const part = tryLayout(parsedTry(text)).parts.find((p) => p.id === "pool") as unknown as { rect: { h: number }; most?: number };
  return { height: part.rect.h, most: part.most };
}

const firstError = (parsed: Parsed): { line?: number; message?: string } | undefined => (parsed.ok ? undefined : parsed.errors[0]);

describe("待ち行列の件数の上限 (#3536)", () => {
  it("try-queue-most-sets-height-and-capacity", () => {
    const text = figure("queue pool [most: 2]");
    const plain = placed(figure("queue pool"));
    const small = placed(text);
    expect(small.most, "原本の most が置き場所の上限にならない").toBe(2);
    expect(small.height, "most を書いても箱の高さが小さくならない").toBeLessThan(plain.height);
    const parsed = api("parseNotation")(text, { lang: "ja" });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(api("printNotation")(parsed.diagram), "書き戻すと most が消える").toContain("queue pool [most: 2]");
    const { host } = mountTry(parsedTry(text));
    send(host, { name: "a", fee: "1" });
    expect(sendButton(host)?.disabled, "上限に届く前に送る釦を押せない").toBe(false);
    send(host, { name: "b", fee: "1" });
    expect(sendButton(host)?.disabled, "上限に届いても送る釦を押せる").toBe(true);
    expect(host.querySelector('[data-dragon="reason"]')?.textContent?.trim() ?? "", "送れない訳が出ない").not.toBe("");
  });

  it("try-queue-most-refuses-bad-values", () => {
    const parse = api("parseNotation");
    for (const lang of ["ja", "en"] as const)
      for (const value of ["0", "13", "1.5", "x"]) {
        const error = firstError(parse(figure(`queue pool [most: ${value}]`), { lang }));
        expect(error, `${lang} most: ${value} を断らない`).toBeDefined();
        expect(error?.line, `${lang} most: ${value} の誤りの行`).toBe(2);
        expect(error?.message, `${lang} most: ${value} の誤りが書ける値を示さない`).toContain("12");
      }
    // 原本の JSON の値も同じ上限で断り、書ける値を示す
    const parsed = parse(figure("queue pool"), { lang: "ja" });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const json = JSON.parse(JSON.stringify(parsed.diagram)) as { blocks: { part: { type: string; most?: number }[] } };
      const pool = json.blocks.part.find((part) => part.type === "queue");
      expect(pool, "図の原本に待ち行列が無い").toBeDefined();
      if (pool) pool.most = 13;
      for (const [lang, word] of [["ja", "12 以下"], ["en", "12 or less"]] as const) {
        const checked = api("validateDiagram")(json, { lang });
        expect(checked.ok ? "" : checked.errors.map((e) => e.message).join(" / "), `${lang} の JSON の most: 13 の誤りが書ける値を示さない`).toContain(word);
      }
    }
    const over = firstError(parse(figure("queue pool [most: 2]", ["  ask a, 1", "  ask b, 1", "  ask c, 1"]), { lang: "ja" }));
    expect(over?.line, "書き手の例が上限を超えても断らない").toBe(10);
  });
});
