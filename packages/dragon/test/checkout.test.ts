// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCheckoutModel, mountCheckout, parseCheckout, type CheckoutDefinition, type CheckoutController, type CheckoutState, type CheckoutEvent } from "@cardenelabs/dragon/checkout";
import { checkText } from "../src/check";

const source = readFileSync(`${process.cwd()}/packages/dragon/examples/checkout/acp-purchase.dragon`, "utf8");
function definition(text = source): CheckoutDefinition {
  const read = parseCheckout(text);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.definition;
}
const mounted: CheckoutController[] = [];
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
});
afterEach(() => { mounted.splice(0).forEach((controller) => controller.destroy()); document.body.replaceChildren(); vi.unstubAllGlobals(); });

describe("購入操作ブロックの記法", () => {
  it("独立したブロックと参照を読み、dragon checkでも検査する", () => {
    expect(definition().blocks).toHaveLength(18);
    expect(checkText("sample.dragon", source, "notation", "ja")).toEqual([]);
    expect(checkText("sample.md", `\`\`\`dragon\n${source}\n\`\`\``, "markdown", "ja")).toEqual([]);
  });
  it.each([
    source.replace("version: 1", "version: 2"),
    source.replace("price: 18000", "price: javascript:alert(1)"),
    source.replace("rule: price * quantity + fee", "rule: globalThis.fetch()"),
    source.replace("product: shoes", "product: absent"),
    source.replace("step: 500", "step: 0"),
    source.replace("initial: express", "initial: absent"),
    source.replace("policy: once", "policy: unlimited"),
    source.replace("outcome: lost", "outcome: normal"),
    source.replace("max: 3", "max: 0"),
    source + "\nparty buyer as 重複 [role: buyer]",
  ])("不明な版、コード、壊れた参照と不正な条件を拒否する", (text) => {
    const read = parseCheckout(text);
    expect(read.ok).toBe(false);
    if (!read.ok) expect(read.errors[0]?.line).toBeGreaterThan(0);
  });
  it("定義の単価と送料と予算が実際の初期状態と購入可否を変える", () => {
    const changed = definition(source.replace("price: 18000", "price: 9000").replace("fee: 2500", "fee: 500"));
    const model = createCheckoutModel(changed);
    const state = model.initialState();
    expect(state.quote.total).toBe(9500);
    expect(state.phase).toBe("ready");
    expect(model.viewOf(state).canApprove).toBe(true);
    expect(createCheckoutModel(definition()).initialState().quote.total).toBe(20500);
  });
  it("定義の数量上限と予算の刻みを操作でも守る", () => {
    const model = createCheckoutModel(definition(source.replace("max: 3", "max: 2")));
    const state = model.initialState();
    expect(model.transition(state, { type: "TERMS", qty: 3 })).toBe(state);
    expect(model.transition(state, { type: "BUDGET", value: 20123 })).toBe(state);
  });
  it("応答不達を照会しても注文と決済を増やさず、古い応答も無視する", () => {
    const model = createCheckoutModel(definition());
    const send = (state: CheckoutState, event: CheckoutEvent) => model.transition(state, event);
    let state = send(model.initialState(), { type: "TERMS", delivery: "standard" });
    state = send(state, { type: "QUOTE_READY", session: state.session, revision: state.revision });
    state = send(state, { type: "APPROVE" });
    state = send(state, { type: "MODE", mode: "lost" });
    state = send(state, { type: "BUY" });
    state = send(state, { type: "TOKEN_READY", session: state.session, attempt: state.attempt });
    state = send(state, { type: "SETTLE", session: state.session, attempt: state.attempt });
    expect(state.phase).toBe("unknown");
    const reconciled = send(state, { type: "RECONCILE" });
    expect(reconciled.chargeCount).toBe(1);
    expect(reconciled.order).toEqual(state.order);
    const reset = send(reconciled, { type: "RESET" });
    expect(send(reset, { type: "SETTLE", session: state.session, attempt: state.attempt })).toBe(reset);
  });
});

describe("dragonによるブロックの描画", () => {
  function mount(text = source) {
    const host = document.createElement("div"); document.body.append(host);
    const controller = mountCheckout(host, text); mounted.push(controller);
    return { host, controller, root: host.shadowRoot! };
  }
  it("定義の表示名・価格・予算を描き、各部にブロックidを付ける", () => {
    const { root } = mount(source.replace("白いランニングシューズ", "商品B").replace("price: 18000", "price: 9000"));
    expect(root.querySelector('[data-dragon-block="shoes"]')?.textContent).toContain("商品B");
    expect(root.querySelector("#total")?.textContent).toContain("11,500");
    expect(root.querySelectorAll("[data-dragon-block]").length).toBeGreaterThanOrEqual(15);
    expect(root.querySelector(".event-log")).toBeNull();
  });
  it("複数の図を分離し、一方を操作・破棄しても他方へ触らない", () => {
    const first = mount();
    const second = mount(source.replace("price: 18000", "price: 9000"));
    first.controller.dispatch({ type: "BUDGET", value: 40000 });
    expect(first.controller.getState().budget).toBe(40000);
    expect(second.controller.getState().budget).toBe(20000);
    first.controller.destroy();
    expect(first.root.childElementCount).toBe(0);
    expect(second.root.querySelector("#lab")).not.toBeNull();
  });
  it("表示名のHTMLをコードとして扱わない", () => {
    const { root } = mount(source.replace("白いランニングシューズ", "<img src=x onerror=alert(1)>"));
    expect(root.querySelector(".product-info h3")?.textContent).toBe("<img src=x onerror=alert(1)>");
    expect(root.querySelector(".product-info img")).toBeNull();
  });
  it("配送名と注釈のHTMLを実行しない", () => {
    const text = source.replace("option express as 速達", "option express as <img src=x onerror=alert(1)>").replace("note: 早さを優先", "note: <svg onload=alert(1)>");
    const { root } = mount(text);
    expect(root.querySelector('.delivery-card strong')?.textContent).toBe('<img src=x onerror=alert(1)>');
    expect(root.querySelector('.delivery-card > small')?.textContent).toBe('<svg onload=alert(1)>');
    expect(root.querySelector('.delivery-card img')).toBeNull();
    expect(root.querySelector('.delivery-card [onload]')).toBeNull();
  });
  it("再マウントした後に古いcontrollerを破棄しても新しい図を消さない", () => {
    const first = mount();
    const second = mountCheckout(first.host, source.replace('price: 18000', 'price: 9000'));
    mounted.push(second);
    first.controller.destroy();
    first.controller.destroy();
    expect(first.host.shadowRoot?.querySelector('#lab')).not.toBeNull();
    expect(second.getState().quote.total).toBe(11500);
  });
});
