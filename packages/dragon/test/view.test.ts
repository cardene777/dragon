/**
 * 見せ方を字の大きさで選ぶ (#2985)。
 *
 * 置き場所を決めた後に全体を枠の幅へ収めて、一番小さい字が 10.5px 以上なら全体を止めて中だけ動かす (`fixed`)。
 * 下回るなら寄って動かし、全体図で今どこかを示す (`follow`)。書き手が原本の `view` で決めた時はそれに従う。
 */
import { describe, expect, it } from "vitest";
import { api, exampleJson, type Json, patched } from "./diagram-support";
import { draw, type Rendered } from "./render-support";
import { SMALLEST_TEXT_SIZE } from "../src/look/values";
import "../src/kind-use/architecture";
import "../src/kind-use/sequence";

const READABLE = 10.5;

/** 全体を収めた時の字が 10.5px 以上になる、一番狭い枠の幅 (整数)。 */
function narrowestReadable(rendered: Rendered): number {
  const shown = (width: number): number => Math.min(1, width / rendered.layout.width) * SMALLEST_TEXT_SIZE;
  let low = 1;
  let high = 20_000;
  expect(shown(high), "広い枠でも一番小さい字が読める大きさにならない").toBeGreaterThanOrEqual(READABLE);
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (shown(mid) >= READABLE) high = mid;
    else low = mid + 1;
  }
  return low;
}

const renderOf = (diagram: Json): Rendered => draw("renderDiagram")(diagram);

describe("字の大きさで選ぶ", () => {
  it("view-mode-fixed-when-text-readable", () => {
    const choose = draw("chooseView");
    for (const file of ["oauth.json", "ccip.json"]) {
      const rendered = renderOf(exampleJson(file));
      const width = narrowestReadable(rendered);
      const at = choose(rendered, width);
      expect(
        (width / rendered.layout.width) * SMALLEST_TEXT_SIZE,
        `${file} の ${width} の枠の一番小さい字`,
      ).toBeGreaterThanOrEqual(READABLE);
      expect(at.mode, `${file} の ${width} の枠`).toBe("fixed");
      expect(choose(rendered, width * 3).mode, `${file} の広い枠`).toBe("fixed");
    }
  });

  it("view-mode-follow-when-text-too-small", () => {
    const choose = draw("chooseView");
    for (const file of ["oauth.json", "ccip.json"]) {
      const rendered = renderOf(exampleJson(file));
      const width = narrowestReadable(rendered);
      const at = choose(rendered, width - 1);
      expect(
        ((width - 1) / rendered.layout.width) * SMALLEST_TEXT_SIZE,
        `${file} の ${width - 1} の枠の一番小さい字`,
      ).toBeLessThan(READABLE);
      expect(at.mode, `${file} の ${width - 1} の枠`).toBe("follow");
      expect(choose(rendered, 200).mode, `${file} の狭い枠`).toBe("follow");
    }
  });

  it("view-mode-honors-explicit-choice", () => {
    const choose = draw("chooseView");
    const plain = renderOf(exampleJson("ccip.json"));
    const width = narrowestReadable(plain);

    // 止めると決めた図は、字が 10.5px を下回る狭い枠でも止める
    const fixed = renderOf(patched(exampleJson("ccip.json"), ["view"], "fixed"));
    expect(fixed.view).toBe("fixed");
    expect(choose(fixed, Math.floor(width / 2)).mode).toBe("fixed");

    // 寄ると決めた図は、字が十分大きい広い枠でも寄る
    const follow = renderOf(patched(exampleJson("ccip.json"), ["view"], "follow"));
    expect(follow.view).toBe("follow");
    expect(choose(follow, width * 3).mode).toBe("follow");

    // 人は記法の最初の行の `[view: …]` で決め、JSON の `view` になる
    const parse = api("parseNotation");
    const notation = (line: string): string =>
      [line, "box a as 送る側", "box b as 受ける側", "step 送る", "  say 送る側が受ける側へ送る。", "  a -> b: 要求"].join("\n");
    for (const [line, view] of [
      ["sequence 見せ方を決めた図 [view: fixed]", "fixed"],
      ["sequence 見せ方を決めた図 [view: follow]", "follow"],
    ] as const) {
      const parsed = parse(notation(line));
      expect(parsed.ok, line).toBe(true);
      if (!parsed.ok) continue;
      expect((parsed.diagram as { view?: string }).view, line).toBe(view);
      expect(api("printNotation")(parsed.diagram), line).toContain(line);
    }
  });

  it("view-mode-pipe-always-fixed", () => {
    // 配管の図は寄って追う形にしない (#3852)。再生の部品と書き出しはこの決まりを読み、書き手が原本で寄ると決めても止める
    const choose = draw("chooseView");
    const placed = (kind: string, view?: "fixed" | "follow"): Rendered =>
      ({ layout: { kind, width: 2000, height: 700 }, ...(view === undefined ? {} : { view }) }) as unknown as Rendered;
    for (const width of [1, 390, 760, 20_000]) {
      expect(choose(placed("pipe"), width).mode, `配管の図の枠の幅 ${width} の見せ方`).toBe("fixed");
      expect(choose(placed("pipe", "follow"), width).mode, `寄ると決めた配管の図の枠の幅 ${width} の見せ方`).toBe("fixed");
    }
    // 同じ大きさのほかの種類の図は、今どおり字の大きさで選ぶ
    expect(choose(placed("architecture"), 390).mode, "同じ大きさの構成図の枠の幅 390 の見せ方").toBe("follow");
    expect(choose(placed("architecture"), 20_000).mode, "同じ大きさの構成図の枠の幅 20000 の見せ方").toBe("fixed");
  });
});
