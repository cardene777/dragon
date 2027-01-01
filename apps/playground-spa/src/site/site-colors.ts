/**
 * サイトの色の値 (#3033)。
 *
 * サイトの地と面と字と線は、図の色味の表 (`@cardenelabs/dragon` の `PALETTES`) の手書き風から引く。
 * 差し色は主役の箱と同じ緑で、釦の上の字は図の色味の表が持つ差し色の上の字 (`on-c`)。
 * `main.tsx` がこの値を html に置き、部品は `--d-*` の変数だけを読む。
 */
import { type Palette, PALETTES, resolvePalette, type Theme } from "@cardenelabs/dragon/site";

/** サイトと図の既定の色味 */
export const SITE_PALETTE = "handwritten";
/** 手書き風の図が暗い画面で使う色味 (暗い灰) */
const HAND_DARK = "hand-dark-charcoal";

/** 図の色味の選択肢。既定の色味を先頭に置く */
export const SITE_PALETTES: readonly Palette[] = Object.values(PALETTES).sort(
  (a, b) => Number(b.id === SITE_PALETTE) - Number(a.id === SITE_PALETTE),
);

/** 色味と明暗の色の値。暗い手書き風は、図と同じ暗い灰から引く */
const valuesOf = (palette: string, theme: Theme): Record<string, string> =>
  resolvePalette(palette === SITE_PALETTE && theme === "dark" ? HAND_DARK : palette)[theme];

export const SYNTAX_COLORS = {
  light: {
    kind: "#7a3f9d",
    head: "#1f6f43",
    as: "#6f6a5c",
    arrow: "#c0392b",
    key: "#9a5b00",
    value: "#1d5fa8",
    comment: "#5e686b",
    code: "#554f46",
    punct: "#6b6256",
    "json-key": "#9a5b00",
    "json-string": "#1d5fa8",
    "json-number": "#c0392b",
    "json-literal": "#c0392b",
    "json-punct": "#6b6256",
  },
  dark: {
    kind: "#dcb4f2",
    head: "#9fe0b4",
    as: "#b3bdb3",
    arrow: "#ff9d8a",
    key: "#f5cf7a",
    value: "#a9d3ff",
    comment: "#a5aea8",
    code: "#c6ccc7",
    punct: "#abb5ab",
    "json-key": "#f5cf7a",
    "json-string": "#a9d3ff",
    "json-number": "#ff9d8a",
    "json-literal": "#ff9d8a",
    "json-punct": "#abb5ab",
  },
} as const;

/** 手書き風のサイトの値。名前は `site.css` などの部品が読む `--d-*` の変数 */
function siteColors(theme: Theme): Record<string, string> {
  const values = valuesOf(SITE_PALETTE, theme);
  const v = (name: string): string => values[name] ?? "";
  return {
    "--d-bg": v("page"),
    "--d-surface": v("surf"),
    "--d-surface-2": v("bg"),
    "--d-surface-3": v("sunk"),
    "--d-border": v("hair"),
    "--d-border-strong": v("line"),
    "--d-text-primary": v("ink"),
    "--d-text-secondary": v("ink2"),
    "--d-text-muted": v("mute"),
    "--d-accent": values["t-blue"] ?? v("ink"),
    "--d-on-accent": v("on-c"),
    "--d-code-bg": v("sunk"),
    "--d-err": v("t-rose"),
    "--d-ok": v("t-green"),
    "--d-warn": v("t-amber"),
    ...Object.fromEntries(
      Object.entries(SYNTAX_COLORS[theme]).map(([role, color]) => [`--d-syn-${role}`, color]),
    ),
  };
}

/** html にサイトの値と明暗を置く。描く前に呼び、最初の 1 回だけ違う色で描かれるのを避ける */
export function paintSite(theme: Theme): void {
  const root = document.documentElement;
  root.dataset.scheme = theme;
  root.style.colorScheme = theme;
  for (const [name, value] of Object.entries(siteColors(theme)))
    root.style.setProperty(name, value);
}
