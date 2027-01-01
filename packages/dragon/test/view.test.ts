/**
 * 見せ方を字の大きさで選ぶ (#2985)。
 *
 * 置き場所を決めた後に全体を枠の幅へ収めて、一番小さい字が 10.5px 以上なら全体を止めて中だけ動かす (`fixed`)。
 * 下回るなら寄って動かし、全体図で今どこかを示す (`follow`)。書き手が原本の `view` で決めた時はそれに従う。
 */
import { describe, expect, it } from "vitest";
import { api, exampleJson, type Json, patched } from "./diagram-support";
import { draw, type Rendered } from "./render-support";
import "../src/kind-use/architecture";
import "../src/kind-use/sequence";

/** 箱の名前の字の元の大きさ (px)。全体を止めて見せる枠では縮めないので、この大きさのまま描く */
const NATURAL_PX = 13;

/** 全体を止めて見せる、一番狭い枠の幅 (整数)。`chooseView` が返す見せ方だけで探す */
function narrowestReadable(rendered: Rendered): number {
  const choose = draw("chooseView");
  let low = 1;
  let high = 20_000;
  expect(choose(rendered, high).mode, "広い枠でも全体を止めて見せない").toBe("fixed");
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (choose(rendered, mid).mode === "fixed") high = mid;
    else low = mid + 1;
  }
  return low;
}

const renderOf = (diagram: Json): Rendered => draw("renderDiagram")(diagram, { design: "classic" });

describe("字の大きさで選ぶ", () => {
  it("view-mode-fixed-when-text-readable", () => {
    const choose = draw("chooseView");
    for (const file of ["oauth.json", "ccip.json"]) {
      const rendered = renderOf(exampleJson(file));
      const width = narrowestReadable(rendered);
      const at = choose(rendered, width);
      // 字の表の一番小さい字は 10.5px なので、図を少しでも縮めると 10.5px を割る。全体を止めるのは図の幅以上の枠だけ (#4141)
      expect(width, `${file} の全体を止める一番狭い枠`).toBe(Math.ceil(rendered.layout.width));
      expect(at.textPx, `${file} の ${width} の枠で箱の名前の字を縮めた`).toBeCloseTo(NATURAL_PX, 6);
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
      expect(width - 1, `${file} の寄って追う枠が図の幅以上`).toBeLessThan(rendered.layout.width);
      expect(at.textPx, `${file} の ${width - 1} の枠で箱の名前の字を縮めない`).toBeLessThan(NATURAL_PX);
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
    // お金の流れ図は寄って追う形にしない (#3852)。再生の部品と書き出しはこの決まりを読み、書き手が原本で寄ると決めても止める
    const choose = draw("chooseView");
    const placed = (kind: string, view?: "fixed" | "follow"): Rendered =>
      ({ layout: { kind, width: 2000, height: 700 }, ...(view === undefined ? {} : { view }) }) as unknown as Rendered;
    for (const width of [1, 390, 760, 20_000]) {
      expect(choose(placed("pipe"), width).mode, `配管の図の枠の幅 ${width} の見せ方`).toBe("fixed");
      expect(choose(placed("pipe", "follow"), width).mode, `寄ると決めた配管の図の枠の幅 ${width} の見せ方`).toBe("fixed");
    }
    // 同じ大きさのほかの種類の図は、今どおり字の大きさで選ぶ
    expect(
      choose(placed("architecture"), 390).mode,
      "同じ大きさの構成図の枠の幅 390 の見せ方",
    ).toBe("follow");
    expect(
      choose(placed("architecture"), 20_000).mode,
      "同じ大きさの構成図の枠の幅 20000 の見せ方",
    ).toBe("fixed");
  });

  it("view-mode-keeps-the-handwritten-overview-at-every-width", () => {
    const choose = draw("chooseView");
    for (const file of ["oauth.json", "ccip.json"]) {
      const rendered = draw("renderDiagram")(patched(exampleJson(file), ["view"], "follow"));
      expect(rendered.view).toBe("follow");
      for (const width of [390, Math.ceil(rendered.layout.width), 20_000]) {
        expect(choose(rendered, width).mode, `${file} の幅 ${width}`).toBe("fixed");
      }
      expect(choose(rendered, 390).textPx).toBeLessThan(choose(rendered, 20_000).textPx);
    }
  });
});
