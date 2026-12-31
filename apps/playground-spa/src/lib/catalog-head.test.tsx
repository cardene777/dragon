// @vitest-environment jsdom
/**
 * カタログの頭に図の種類を絵つきで並べる (#3614)。
 *
 * カタログの一覧は、頁の頭の下に図の種類の段を最初に置き、部品の段 (どの図でも使える部品と、図の種類だけの部品) をその後に置く。
 * 図の種類の札は、その種類の最初の見本を描く絵の枠を持ち、押すとその種類の頁へ移る。
 * 一覧を jsdom に描き、後から読む見本が届いた後の段の並びと札の中身を読む。
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { KINDS } from "../catalog/catalog";
import { CatalogIndex } from "../catalog/CatalogIndex";
import { PARTS, wordLabel } from "../catalog/parts";
import { LATER_EXAMPLES } from "../examples";
import { PATHS } from "../site/routes";
import { atLoad } from "../../../../packages/dragon/test/at-load";
import { whenReady } from "../site/later";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** jsdom は大きさを測らないので、札の絵を縮める見張りは何も知らせない物で置き換える */
class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
globalThis.ResizeObserver ??= QuietObserver as unknown as typeof ResizeObserver;

let host: HTMLDivElement;
let unmount: (() => void) | undefined;

const CATALOG_READY = await atLoad("見本帳の全種類の札を置く", async () => {
  await whenReady(LATER_EXAMPLES);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private readonly report: IntersectionObserverCallback) {}
      observe(target: Element): void {
        this.report(
          [{ isIntersecting: true, target } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        );
      }
      disconnect(): void {}
    },
  );
  host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  act(() => root.render(<CatalogIndex lang="ja" theme="light" palette="paper" />));
});

beforeAll(() => {
  CATALOG_READY.get();
});

afterAll(() => {
  act(() => unmount?.());
  host?.remove();
  vi.unstubAllGlobals();
});

const sections = (): string[] => [...host.querySelectorAll<HTMLElement>('[data-catalog="section"]')].map((el) => el.dataset.section ?? "");
const cards = (): HTMLAnchorElement[] => [...host.querySelectorAll<HTMLAnchorElement>('[data-catalog="card"]')];

describe("カタログの頭の図の種類 (#3614)", () => {
  // 頁の頭の下の最初の段が図の種類の段
  it("catalog-kinds-come-first", () => {
    expect(sections()[0]).toBe("kinds");
  });

  // 部品の 2 つの段は図の種類の段より後に在る
  it("catalog-parts-follow-kinds", () => {
    const order = sections();
    expect(order.indexOf("parts")).toBeGreaterThan(order.indexOf("kinds"));
    expect(order.indexOf("kind-parts")).toBeGreaterThan(order.indexOf("kinds"));
  });

  it("catalog-part-labels-keep-only-the-first-occurrence", () => {
    let repeated = 0;
    for (const part of PARTS) {
      const labels = part.words.map(wordLabel);
      const unique = [...new Set(labels)];
      repeated += labels.length - unique.length;
      const codes = host.querySelectorAll(`[data-part="${part.id}"] .catalog-part-card-words code`);
      expect(
        [...codes].map((code) => code.textContent),
        part.id,
      ).toEqual(unique);
    }
    expect(repeated).toBeGreaterThan(0);
  });

  // 図の種類の札の全てが、見本を描く絵の枠を持つ
  it("catalog-kind-cards-draw-an-example", () => {
    expect(cards()).toHaveLength(KINDS.length);
    for (const card of cards()) {
      const face = card.querySelector(".figure-face");
      expect(face, `${card.href} に絵の枠が無い`).not.toBeNull();
      expect(
        face?.querySelector(".figure-face-stage > .figure-face-figure"),
        `${card.href} の絵の枠に図が無い`,
      ).not.toBeNull();
    }
  });

  // 図の種類の札は、その種類の頁へ向かう
  it("catalog-kind-cards-open-their-kind", () => {
    expect(cards().map((card) => card.getAttribute("href"))).toEqual(KINDS.map((kind) => `${PATHS.catalog}/${kind}`));
  });
});
