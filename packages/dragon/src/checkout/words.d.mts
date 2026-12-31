import type { NotationLang } from "../words";

export function checkoutWords(lang?: NotationLang): {
  label(this: void, key: string, ...values: unknown[]): string;
};
export function checkoutQuantity(count: number, unit: string, lang: NotationLang): string;
