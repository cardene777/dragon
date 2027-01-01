// @vitest-environment jsdom
/**
 * お金の流れ図を送る枠を、キーボードで選んで矢印のキーで送れる形にする (#4142)。
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { exampleJson, type Json } from "./diagram-support";
import { draw, type Player, type PlayerOptions } from "./render-support";
import "../src/kind-use/pipe";
import "../src/kind-use/sequence";

const players: Player[] = [];

type ScrollerOptions = PlayerOptions & { fitWide?: boolean; canvas?: boolean };

afterEach(() => {
  for (const player of players.splice(0)) player.destroy();
  document.body.innerHTML = "";
});

/** 幅 `width` の置き場所に図を置き、図の枠を返す */
function place(diagram: Json, width: number, options: ScrollerOptions = {}): HTMLElement {
  const host = document.createElement("div");
  Object.defineProperty(host, "clientWidth", { value: width });
  document.body.appendChild(host);
  players.push(
    draw("mountDiagram")(host, diagram, { design: "classic", line: "ruler", ...options }),
  );
  const frame = host.querySelector<HTMLElement>(".dg-frame");
  expect(frame, "図の枠が無い").not.toBeNull();
  return frame as HTMLElement;
}

/** 枠が読み上げへ出す属性 */
const accessible = (
  frame: HTMLElement,
): { tabindex: string | null; role: string | null; label: string | null } => ({
  tabindex: frame.getAttribute("tabindex"),
  role: frame.getAttribute("role"),
  label: frame.getAttribute("aria-label"),
});

describe("配管の図を送る枠のキーボード操作 (#4142)", () => {
  it("pipe-reader-scroller-focusable", () => {
    const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(390);
    Object.defineProperty(SVGElement.prototype, "getBBox", {
      configurable: true,
      value: () => new DOMRect(0, 0, 0, 0),
    });
    try {
      for (const [file, lang] of [
        ["swap.json", "ja"],
        ["swap.en.json", "en"],
      ] as const) {
        const diagram = exampleJson(file);
        const host = document.createElement("div");
        Object.defineProperty(host, "clientWidth", { value: 390 });
        document.body.appendChild(host);
        players.push(draw("mountDiagram")(host, diagram, { lang }));
        const pane = host.querySelector<HTMLElement>("[data-detail-scroll]");
        expect(pane?.tabIndex, file).toBe(0);
        const arrow = new KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
          cancelable: true,
        });
        pane?.dispatchEvent(arrow);
        expect(arrow.defaultPrevented, file).toBe(false);
      }
    } finally {
      Reflect.deleteProperty(SVGElement.prototype, "getBBox");
      width.mockRestore();
    }
  });

  it("pipe-scroller-focusable", () => {
    for (const [file, lang] of [
      ["swap.json", "ja"],
      ["swap.en.json", "en"],
    ] as const) {
      const diagram = exampleJson(file) as { title: string } & Json;
      const frame = place(diagram, 390, { lang });
      expect(frame.dataset.dragon, `${file} を横に送る枠`).toBe("pan");
      expect(accessible(frame), `${file} をキーボードで選べる読み上げの領域`).toEqual({
        tabindex: "0",
        role: "region",
        label: expect.stringContaining(diagram.title),
      });
      const arrow = new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      });
      frame.dispatchEvent(arrow);
      expect(arrow.defaultPrevented, `${file} の枠で右の矢印のキーをブラウザへ渡さない`).toBe(
        false,
      );
    }

    const pipe = exampleJson("swap.json");
    const zoomFrame = place(pipe, 1200, { lang: "ja", fitWide: true });
    expect(zoomFrame.dataset.dragon, "収まった配管の図の拡大する枠").toBe("zoom-frame");
    expect(accessible(zoomFrame), "拡大して送れる枠をキーボードで選べる読み上げの領域").toEqual({
      tabindex: "0",
      role: "region",
      label: expect.any(String),
    });

    const canvas = place(pipe, 1200, { lang: "ja", canvas: true });
    expect(canvas.dataset.dragon, "配管の図のキャンバス式の窓").toBe("canvas");
    expect(accessible(canvas), "キャンバス式の窓に送れる枠の属性が残る").toEqual({
      tabindex: null,
      role: null,
      label: null,
    });

    const other = place(exampleJson("oauth.json"), 390, { lang: "ja" });
    expect(other.dataset.dragon, "配管でない図の枠の名").toBeUndefined();
    expect(accessible(other), "配管でない図に送れる枠の属性が付く").toEqual({
      tabindex: null,
      role: null,
      label: null,
    });
  });
});
