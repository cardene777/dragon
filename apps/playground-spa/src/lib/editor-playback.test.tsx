// @vitest-environment jsdom
/**
 * 編集画面の再生の操作を、図の下でなく上の帯へ置く (#4114)。
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadFor } from "@cardenelabs/dragon/light";

import { atLoad } from "../../../../packages/dragon/test/at-load";
import { FIRST_EXAMPLE, firstScreenText } from "../examples";
import { Playground } from "../Playground";
import { KIND_CHUNKS } from "../site/kinds";
import { whenReady } from "../site/later";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
globalThis.ResizeObserver ??= QuietObserver as unknown as typeof ResizeObserver;
window.matchMedia = (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  addListener: () => undefined,
  removeListener: () => undefined,
  dispatchEvent: () => false,
});

let host: HTMLDivElement | undefined;
let mounted: Root | undefined;

const EDITOR_READY = await atLoad("編集画面で使う描画の部品", () =>
  Promise.all([loadFor(firstScreenText(FIRST_EXAMPLE, "ja")), ...KIND_CHUNKS.map(whenReady)]),
);

const wait = async (ms: number): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

async function until(ready: () => boolean, what: string): Promise<void> {
  for (let i = 0; i < 100 && !ready(); i += 1) await wait(30);
  expect(ready(), `${what} が届かない`).toBe(true);
}

const stage = (): HTMLElement => {
  const found = host?.querySelector<HTMLElement>('[data-playground="stage"]');
  expect(found, "図の舞台が無い").not.toBeNull();
  return found as HTMLElement;
};

beforeEach(async () => {
  EDITOR_READY.get();
  host = document.createElement("div");
  document.body.append(host);
  mounted = createRoot(host);
  act(() =>
    mounted?.render(
      <Playground lang="ja" theme="light" palette="paper" onBeforeLang={() => undefined} />,
    ),
  );
  await until(
    () =>
      stage().querySelector('[data-playground="playback-row"] button[data-dragon="toggle"]') !==
      null,
    "最初の見本の図",
  );
});

afterEach(() => {
  act(() => mounted?.unmount());
  mounted = undefined;
  host?.remove();
  host = undefined;
  document.body.replaceChildren();
  history.replaceState(null, "", "/");
});

describe("編集画面の再生の操作 (#4114)", () => {
  it("editor-toolbar-holds-playback", () => {
    const bar = stage().querySelector<HTMLElement>(".pg-stage-bar");
    const row = stage().querySelector<HTMLElement>('[data-playground="playback-row"]');
    expect(row, "図の上の再生の行が無い").not.toBeNull();
    expect(bar?.nextElementSibling, "再生の行が上の道具の次に無い").toBe(row);
    const playback = row?.firstElementChild?.matches('[data-dragon="playback"]')
      ? row.firstElementChild
      : row?.firstElementChild?.querySelector('[data-dragon="playback"]');
    expect(playback, "再生の行の先頭に再生の操作が無い").not.toBeNull();
    const buttons = [...playback!.querySelectorAll<HTMLButtonElement>("button[data-dragon]")];
    expect(
      buttons.map((button) => button.dataset.dragon),
      "再生の釦の並び",
    ).toEqual(["toggle"]);
    const toggle = buttons[0]!;
    expect(toggle.getAttribute("aria-label")).toBe("動かす");
    act(() => toggle.click());
    expect(toggle.getAttribute("aria-label")).toBe("止める");
    act(() => toggle.click());
    expect(toggle.getAttribute("aria-label")).toBe("続ける");
    expect(
      playback?.querySelector('[data-dragon="step-no"]'),
      "再生の操作に段の番号が無い",
    ).not.toBeNull();
    expect(
      stage().querySelector(
        '[data-playground="figure"] button[data-dragon="restart"], [data-playground="figure"] button[data-dragon="prev"], [data-playground="figure"] button[data-dragon="toggle"], [data-playground="figure"] button[data-dragon="next"]',
      ),
      "図の置き場に再生の釦が残る",
    ).toBeNull();
  });

  it("editor-shows-no-progress", () => {
    for (const selector of [
      ".pg-progress",
      '[data-playground="progress"]',
      '[data-dragon="progress"]',
      '[data-dragon="segment"]',
    ]) {
      expect(stage().querySelector(selector), `編集画面に ${selector} が残る`).toBeNull();
    }
  });
});
