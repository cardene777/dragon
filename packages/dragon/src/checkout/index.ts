import { parseCheckout, type CheckoutDefinition } from "./read";
import { mountCheckoutRuntime } from "./runtime.mjs";
import { createCheckoutModel as makeModel } from "./model.mjs";
import type { CheckoutController, CheckoutOptions, CheckoutModel } from "./types";
export { parseCheckout, isCheckoutNotation, type CheckoutDefinition, type CheckoutBlock, type ReadCheckout } from "./read";
export { CHECKOUT_BLOCKS, type BlockRule, type FieldRule } from "./blocks";
export type { CheckoutModel, CheckoutEvent, CheckoutState, CheckoutQuote, CheckoutView, CheckoutController, CheckoutOptions } from "./types";
export const createCheckoutModel: (definition: CheckoutDefinition) => CheckoutModel = makeModel;
const mounted = new WeakMap<HTMLElement, CheckoutController>();

/** 定義を必ず検査してから起動する。マウントごとに状態・タイマー・描画のスコープを分ける。 */
export function mountCheckout(host: HTMLElement, source: string, options: CheckoutOptions = {}): CheckoutController {
  const read = parseCheckout(source);
  if (!read.ok) throw new Error(read.errors.map((error) => `${error.line}:${error.column} ${error.message}`).join("\n"));
  mounted.get(host)?.destroy();
  const controller = mountCheckoutRuntime(host, read.definition, options);
  mounted.set(host, controller);
  return controller;
}
