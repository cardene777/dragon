/** package の版。build が入れる (`tsup.config.ts`) */
declare const __DRAGON_VERSION__: string;

/** 頁が読む dragon の入口。版の範囲 (`@0.94`) で読み、同じ範囲の直した版が届く */
export const cdnScript = (): string => {
  const range = __DRAGON_VERSION__.split(".").slice(0, 2).join(".");
  return `https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@${range}/dist/cdn/dragon.js`;
};
