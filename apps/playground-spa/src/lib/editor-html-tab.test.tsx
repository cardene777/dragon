// @vitest-environment jsdom
/**
 * 編集画面がHTMLの形を読み書きする欄 (#4113)。
 */
import * as dragon from "@cardenelabs/dragon";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { atLoad } from "../../../../packages/dragon/test/at-load";

import { FIRST_EXAMPLE, firstScreenText } from "../examples";
import { Playground } from "../Playground";
import { KIND_CHUNKS } from "../site/kinds";
import { whenReady } from "../site/later";
import { loadFor } from "@cardenelabs/dragon/light";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** jsdom は大きさを測らないので、大きさの見張りは何も知らせない物で置き換える */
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

const EDITOR_READY = await atLoad("編集画面で読む描画とHTMLの部品", () =>
  Promise.all([
    loadFor(firstScreenText(FIRST_EXAMPLE, "ja")),
    ...KIND_CHUNKS.map(whenReady),
    import("../editor/html-tab"),
  ]),
);

const wait = async (ms: number): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

/** 遅れて読むHTMLの変換器が届くまで待つ */
async function until(ready: () => boolean, what: string): Promise<void> {
  for (let i = 0; i < 100 && !ready(); i += 1) await wait(30);
  expect(ready(), `${what} が届かない`).toBe(true);
}

const area = (): HTMLTextAreaElement => {
  const found = host?.querySelector<HTMLTextAreaElement>('[data-playground="editor"]');
  expect(found, "書く欄が無い").not.toBeNull();
  return found as HTMLTextAreaElement;
};

const tab = (name: "notation" | "json" | "html"): HTMLButtonElement => {
  const found = host?.querySelector<HTMLButtonElement>(`[data-playground="tab-${name}"]`);
  expect(found, `${name} のタブが無い`).not.toBeNull();
  return found as HTMLButtonElement;
};

const notationDiagram = (): dragon.Diagram => {
  const read = dragon.parseNotation(area().value);
  expect(read.ok, "最初の見本の記法が読めない").toBe(true);
  if (!read.ok) throw new Error(read.errors.map((error) => error.message).join("\n"));
  return read.diagram;
};

/** 人が打ったのと同じく、書く欄の字を替えて入力の知らせを出す */
function type(value: string): void {
  const setValue = Object.getOwnPropertyDescriptor(
    HTMLTextAreaElement.prototype,
    "value",
  )?.set?.bind(area());
  act(() => {
    setValue?.(value);
    area().dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function openHtml(): Promise<string> {
  act(() => tab("html").click());
  await until(() => area().value.includes("<dg-"), "HTMLの形");
  return area().value;
}

function diagramText(): string {
  const stage = host?.querySelector('[data-playground="figure"]');
  const detail = stage?.querySelector(".dg-detail-view");
  const figure =
    detail?.shadowRoot?.querySelector('svg[data-dragon="figure"]') ??
    stage?.querySelector('svg[data-dragon="figure"]');
  return figure?.textContent ?? "";
}

function changedHtml(
  html: string,
  diagram: dragon.Diagram,
): {
  oldLabel: string;
  newLabel: string;
  html: string;
  oldLabelOccursOnceInStage: boolean;
} {
  const text = document.createElement("template");
  text.innerHTML = html;
  const boxNames = new Set(diagram.blocks.box?.map((box) => box.name));
  const label = [...text.content.querySelectorAll("dg-box")].find((box) => {
    const name = box.textContent;
    return (
      name !== null &&
      boxNames.has(name) &&
      diagramText().includes(name) &&
      html.split(box.outerHTML).length === 2
    );
  });
  const oldLabel = label?.textContent;
  if (!label || !oldLabel) throw new Error("最初の見本にHTMLと図の両方で出る名札が無い");
  const oldElement = label.outerHTML;
  const newLabel = "HTMLで変えた名札";
  label.textContent = newLabel;
  return {
    oldLabel,
    newLabel,
    html: html.replace(oldElement, label.outerHTML),
    oldLabelOccursOnceInStage: diagramText().split(oldLabel).length === 2,
  };
}

afterEach(() => {
  act(() => mounted?.unmount());
  mounted = undefined;
  host?.remove();
  host = undefined;
  document.body.replaceChildren();
  history.replaceState(null, "", "/");
});

describe("編集画面のHTMLタブ (#4113)", () => {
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
    await until(() => diagramText().length > 0, "最初の見本の図");
  });

  it("editor-html-tab-shows-html-form", async () => {
    const diagram = notationDiagram();
    expect(
      ["notation", "json", "html"].map((name) =>
        host?.querySelector(`[data-playground="tab-${name}"]`)?.getAttribute("data-playground"),
      ),
    ).toEqual(["tab-notation", "tab-json", "tab-html"]);
    const html = await openHtml();
    expect(tab("html").getAttribute("aria-selected"), "HTMLのタブが選ばれない").toBe("true");
    expect(html, "HTMLの書く欄が今描いている図のHTMLの形と違う").toBe(
      dragon.diagramToHtml(diagram, { page: true, lang: "ja" }),
    );
  });

  it("editor-html-tab-edits-redraw", async () => {
    const diagram = notationDiagram();
    const edit = changedHtml(await openHtml(), diagram);
    type(edit.html);
    await until(() => diagramText().includes(edit.newLabel), "HTMLで替えた題の図");
    const stage = diagramText();
    expect(stage, "HTMLで替えた題が図に無い").toContain(edit.newLabel);
    // 同じ名札が図に複数あれば、前の名札が残らないことは確かめられない。
    if (edit.oldLabelOccursOnceInStage) {
      expect(stage, "HTMLで替えた後も前の名札が図に残る").not.toContain(edit.oldLabel);
    }
  });

  it("editor-html-tab-shows-html-page", async () => {
    const diagram = notationDiagram();
    const html = await openHtml();
    expect(html.trimStart().startsWith("<!doctype html>"), "HTMLの書く欄が<!doctype html>で始まらない").toBe(true);
    expect(html.trimEnd().endsWith("</html>"), "HTMLの書く欄が</html>で終わらない").toBe(true);
    expect(html, "HTMLの書く欄に今の図の題が<title>で無い").toContain(`<title>${diagram.title}</title>`);
  });

  it("editor-html-tab-page-edit-redraws", async () => {
    const diagram = notationDiagram();
    const html = await openHtml();
    expect(
      html.trimStart().startsWith("<!doctype html>"),
      "HTMLの書く欄が頁ごとのHTMLで始まらない",
    ).toBe(true);
    const edit = changedHtml(html, diagram);
    type(edit.html);
    await until(() => diagramText().includes(edit.newLabel), "頁のHTMLで替えた題の図");
    expect(diagramText(), "頁のHTMLで替えた題が図に無い").toContain(edit.newLabel);
  });

  it("editor-html-tab-page-title-keeps-figure", async () => {
    const before = diagramText();
    const html = await openHtml();
    expect(html.trimStart().startsWith("<!doctype html>"), "HTMLの書く欄が頁ごとのHTMLで始まらない").toBe(true);
    type(html.replace(/<title>.*?<\/title>/u, "<title>替えた頁の題</title>"));
    await wait(100);
    expect(diagramText(), "頁の<title>だけを替えると図が変わる").toBe(before);
    expect(
      host?.querySelectorAll(".pg-gutter > div.is-error").length,
      "頁の<title>だけを替えると誤りの印が付く",
    ).toBe(0);
  });

  it("editor-html-tab-page-rebuilt-on-open", async () => {
    const diagram = notationDiagram();
    const html = await openHtml();
    expect(html.trimStart().startsWith("<!doctype html>"), "HTMLの書く欄が頁ごとのHTMLで始まらない").toBe(true);
    type(html.replace(/<title>.*?<\/title>/u, "<title>替えた頁の題</title>"));
    act(() => tab("notation").click());
    await until(() => area().value.includes("\n"), "HTMLから戻した記法");
    act(() => tab("html").click());
    await until(() => area().value.includes("<title>"), "作り直した頁のHTML");
    expect(area().value, "HTMLの札を開き直しても図の題へ戻らない").toContain(`<title>${diagram.title}</title>`);
  });

  it("editor-html-tab-returns-same-notation", async () => {
    const diagram = notationDiagram();
    const edit = changedHtml(await openHtml(), diagram);
    type(edit.html);
    const read = dragon.htmlToDiagram(edit.html);
    expect(read.ok, "書き替えたHTMLの形が読めない").toBe(true);
    if (!read.ok) return;
    act(() => tab("notation").click());
    await until(() => area().value.includes(edit.newLabel), "HTMLから戻した記法");
    const notation = dragon.parseNotation(area().value);
    expect(notation.ok, "HTMLから戻した記法が読めない").toBe(true);
    if (!notation.ok) return;
    expect(notation.diagram, "HTMLから戻した記法の図がHTMLの図と違う").toEqual(read.diagram);
    expect(area().value, "HTMLから戻した記法に替えた題が無い").toContain(edit.newLabel);
  });

  it("editor-html-tab-errors-by-line", async () => {
    const html = await openHtml();
    const brokenAt = html.split("\n").findIndex((line) => line.includes("<dg-box"));
    expect(brokenAt, "最初の見本のHTMLに壊す箱の行が無い").toBeGreaterThanOrEqual(0);
    const bad = html.replace("<dg-box", "<dg-unknown");
    const read = dragon.htmlToDiagram(bad);
    expect(read.ok, "壊したHTMLの形を読めてしまう").toBe(false);
    if (read.ok) return;
    const line = brokenAt + 1;
    expect(
      read.errors.some((error) => error.line === line),
      "壊したHTMLの誤りが壊した行を指さない",
    ).toBe(true);
    type(bad);
    await until(
      () =>
        [...(host?.querySelectorAll('[data-playground="notice-line"]') ?? [])].some((notice) =>
          notice.textContent?.includes(String(line)),
        ),
      "HTMLの誤りの行番号",
    );
    expect(
      host
        ?.querySelector(`[data-playground="editor-pane"] .pg-gutter > div:nth-child(${line})`)
        ?.classList.contains("is-error"),
      "HTMLの誤りの行が書く欄で印にならない",
    ).toBe(true);
  });

  it("editor-html-tab-colors", async () => {
    const html = await openHtml();
    const paint = host?.querySelector<HTMLElement>('[data-playground="paint"]');
    expect(paint, "HTMLの書く欄の色の層が無い").not.toBeNull();
    expect(
      paint?.querySelector('[data-syn="html-tag"]'),
      "HTMLの色の層に要素名が無い",
    ).not.toBeNull();
    expect(
      paint?.querySelector('[data-syn="html-attr"]'),
      "HTMLの色の層に属性名が無い",
    ).not.toBeNull();
    expect(
      paint?.querySelector('[data-syn="html-value"]'),
      "HTMLの色の層に属性値が無い",
    ).not.toBeNull();
    expect(paint?.textContent, "HTMLの色の層の字が書く欄と違う").toBe(html);
  });
});
