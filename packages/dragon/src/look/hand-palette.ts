import type { Design } from "./design";
import { type Palette, resolvePalette, type Theme } from "./values";

const NAMED = ["blue", "green", "violet", "amber", "rose", "slate"] as const;
/** 手書き風が暗い画面で使う色味 */
const HAND_DARK_ID = "hand-dark-charcoal";

const channels = (hex: string): number[] => {
  const h = hex.replace("#", "");
  const full = h.length < 6 ? [...h].map((c) => c + c).join("") : h;
  return [0, 2, 4].map((at) => Number.parseInt(full.slice(at, at + 2), 16));
};

/** `from` へ `to` を `share` (0から1) だけ混ぜる */
function mix(from: string, to: string, share: number): string {
  const [a, b] = [channels(from), channels(to)];
  return `#${a.map((v, i) => Math.round(v + ((b[i] ?? v) - v) * share).toString(16).padStart(2, "0")).join("")}`;
}

function handColors(own: Record<string, string>, theme: Theme): Record<string, string> {
  const value = (name: string): string => own[name] ?? own.ink ?? "#000000";
  const { ink, surf, bg } = { ink: value("ink"), surf: value("surf"), bg: value("bg") };
  const dark = theme === "dark";
  const base = resolvePalette(HAND_DARK_ID).dark;
  // 手書き風は、色を決めない所に使う枠の1つ目を緑に置く (`paintColorOf`)
  const swapped: Record<string, string> = {
    "c-blue": value("c-green"),
    "t-blue": value("t-green"),
    "c-green": value("c-blue"),
    "t-green": value("t-blue"),
  };
  const color = (name: string): string => swapped[name] ?? value(name);
  const main = color("c-blue");
  const mainText = color("t-blue");
  const each = (prefix: string, share: number) =>
    Object.fromEntries(NAMED.map((name) => [`${prefix}${name}`, mix(surf, color(`c-${name}`), share)]));
  return {
    ...(dark ? base : {}),
    ...own,
    ...swapped,
    line: ink,
    hair: mix(surf, ink, 0.24),
    carry: ink,
    "grid-line": mix(bg, ink, 0.06),
    "group-line": color("t-amber"),
    "receipt-paper": mix(surf, main, 0.06),
    "receipt-outline": main,
    "receipt-key": mainText,
    "receipt-value": ink,
    "receipt-rule": mix(surf, main, 0.24),
    "receipt-stamp": mainText,
    "receipt-stamp-text": surf,
    "number-paper": mix(surf, main, 0.12),
    "number-ink": mainText,
    "number-outline": main,
    "hand-neutral-surface": mix(surf, ink, 0.05),
    "hand-neutral-face": surf,
    "hand-rule": mix(surf, ink, 0.24),
    "hand-guide": mix(surf, ink, 0.42),
    "quantity-neutral": mix(surf, ink, 0.16),
    ...each("face-", dark ? 0.28 : 0.2),
    "face-coin": mix(surf, value("coin"), dark ? 0.28 : 0.3),
    ...(dark
      ? {
          "box-paper": surf,
          "picture-ink": ink,
          "picture-rule": mix(surf, ink, 0.3),
          "picture-heat": mix(surf, main, 0.6),
          "picture-neutral": mix(surf, ink, 0.18),
          "control-fill": main,
          "control-rail": mix(surf, ink, 0.3),
          "detail-glow-line": mainText,
          "detail-glow-pen": mix(surf, main, 0.4),
          "quantity-value-ink": ink,
          "quantity-hatch": mix(surf, ink, 0.55),
          "quantity-overlap": mix(surf, main, 0.45),
          ...each("quantity-pigment-", 0.42),
          "quantity-pigment-coin": mix(surf, value("coin"), 0.42),
          ...Object.fromEntries(NAMED.map((name) => [`quantity-legend-${name}`, color(`c-${name}`)])),
          ...Object.fromEntries([0, 1, 2, 3].map((i) => [`quantity-nest-${i}`, mix(surf, ink, 0.05 * (i + 1))])),
          "quantity-nest-focus": mix(surf, main, 0.42),
          "quantity-circle-0": mix(surf, ink, 0.1),
          "quantity-circle-1": mix(surf, color("c-amber"), 0.2),
          "quantity-circle-2": mix(surf, color("c-green"), 0.24),
        }
      : {}),
  };
}

const filled = new Map<string, Palette>();

/**
 * 見た目が描く時の色味。手書き風だけが読む色 (箱の面、控えの紙など) を持たない色味は、その色味の値から作って足す。
 * 足さないと面の色が決まらず、箱が黒く塗られる
 */
export function paletteFor(id: string | undefined, design: Design): Palette {
  const palette = resolvePalette(id ?? design.palette);
  if (!design.surface) return palette;
  const known = filled.get(palette.id);
  if (known) return known;
  const next = palette.light["face-blue"]
    ? { ...palette, dark: palette.dark["face-blue"] ? palette.dark : resolvePalette(HAND_DARK_ID).dark }
    : { ...palette, light: handColors(palette.light, "light"), dark: handColors(palette.dark, "dark") };
  filled.set(palette.id, next);
  return next;
}
