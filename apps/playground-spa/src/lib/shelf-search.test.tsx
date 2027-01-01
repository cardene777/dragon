// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { atLoad } from "../../../../packages/dragon/test/at-load";
import { Shelf } from "../editor/Shelf";
import { LATER_EXAMPLES } from "../examples";
import { whenReady } from "../site/later";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const ready = await atLoad("全ての見本を読む", () => whenReady(LATER_EXAMPLES));
const none = (): void => undefined;

it("finds every sample of a kind by its name and by the other names people know it by", () => {
  ready.get();
  const host = document.createElement("div");
  const page = createRoot(host);
  act(() => page.render(<Shelf lang="ja" base={null} active={null} open onClose={none} onNew={none} onSample={none} onPart={none} />));
  const field = host.querySelector<HTMLInputElement>('[data-playground="shelf-filter"]')!;
  const groupsFor = (query: string): string[] => {
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, query);
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    return [...host.querySelectorAll(".pg-group-title")].map((title) => title.textContent!);
  };
  const samples = (): number => host.querySelectorAll('[data-playground^="sample-"]').length;
  const all = groupsFor("").length;
  expect(all).toBe(35);
  for (const [query, kind] of [["配管図", "お金の流れ図"], ["pipe", "お金の流れ図"], ["時系列図", "シーケンス図"], ["フロー図", "フロー図"]] as const) {
    expect(groupsFor(query), query).toContain(kind);
    expect(samples(), query).toBeGreaterThan(0);
  }
  expect(groupsFor("どの図にも無い語")).toEqual([]);
  act(() => page.unmount());
});
