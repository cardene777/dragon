import type { CheckoutDefinition } from "./read";
import type { CheckoutState, CheckoutEvent } from "./model.mjs";
export interface CheckoutOptions { onResize?: (height: number) => void }
export interface CheckoutController { readonly definition: CheckoutDefinition; getState(): CheckoutState; dispatch(event: CheckoutEvent): void; destroy(): void }
export function mountCheckoutRuntime(host: HTMLElement, definition: CheckoutDefinition, options?: CheckoutOptions): CheckoutController;
