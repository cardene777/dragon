import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { parseNotation } from "./all-kinds";
import { KIND_FOLDERS } from "../src/kinds";
import { loadFor } from "../src/light-load";
import { designOf } from "../src/look/design";
import * as hand from "../src/look/hand-palette";
import { PALETTES, resolvePalette } from "../src/look/values";
import { planPage } from "../src/export/page";
import { drawDiagram, drawOverview } from "../src/render/draw";
import "./built-globals";

const palettes = ["clear", "paper", "night", "arcade", "sea"];
const themes = ["light", "dark"] as const;
const handwritten = designOf("handwritten");
const examples = {
  architecture: "shop",
  cards: "cafe-points",
  chart: "bakery-sales",
  checkout: "purchase-shoes",
  compare: "field-compare",
  cycle: "cycle-ring",
  er: "library-loan",
  flow: "login-all-paths",
  git: "hotfix",
  heat: "field-heat",
  judge: "airdrop-check",
  layers: "field-layers",
  lineup: "contract-audit",
  match: "field-match",
  matrix: "feature-scores",
  mind: "budget-app",
  nest: "field-nest",
  net: "field-net",
  pairs: "rest-graphql",
  parts: "field-parts",
  pipe: "swap-two-hops",
  plan: "field-plan",
  sankey: "day-hours",
  scale: "field-scale",
  sequence: "api",
  stat: "field-stat",
  state: "order",
  steps: "field-steps",
  stock: "coupon-double",
  sum: "field-sum",
  table: "field-table",
  time: "shop-opening",
  tree: "hd-wallet",
  try: "checkout-lanes",
  venn: "wallet-dots",
} satisfies Record<keyof typeof KIND_FOLDERS, string>;

async function diagramOf(name: string) {
  const source = readFileSync(new URL(`../examples/${name}.dragon`, import.meta.url), "utf8");
  await loadFor(source);
  const read = parseNotation(source, { lang: "ja" });
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.diagram;
}

afterEach(() => vi.restoreAllMocks());

it.each(palettes)("fills every handwritten color in both modes of %s", (id) => {
  const palette = hand.paletteFor(id, handwritten);
  for (const theme of themes)
    for (const name of Object.keys(PALETTES.handwritten!.light))
      expect(palette[theme][name], `${theme}: --${name}`).toBeTruthy();
  expect(hand.paletteFor(id, designOf("classic"))).toBe(resolvePalette(id));
});

it("keeps the original light colors and uses charcoal for a dark export", async () => {
  const palette = hand.paletteFor(undefined, handwritten);
  expect(palette.light).toBe(PALETTES.handwritten!.light);
  expect(palette.dark).toEqual(resolvePalette("hand-dark-charcoal").dark);
  const diagram = await diagramOf("shop");
  const plan = planPage(diagram, { design: "handwritten", theme: "dark", lang: "ja" });
  expect(plan.vars).toContain(`--face-blue:${palette.dark["face-blue"]}`);
});

it.each(Object.entries(examples))(
  "defines the colors used by the %s example",
  async (kind, name) => {
    const diagram = await diagramOf(name);
    expect(diagram.kind).toBe(kind);
    for (const theme of themes) {
      for (const palette of palettes) {
        const { svg } = drawOverview(diagram, {
          design: "handwritten",
          palette,
          theme,
          lang: "ja",
        });
        expect(svg).toMatch(/^<svg\b/u);
        const declared = new Set([...svg.matchAll(/(--[\w-]+)\s*:/gu)].map((match) => match[1]));
        const unresolved = [
          ...new Set([...svg.matchAll(/var\(\s*(--[\w-]+)\s*\)/gu)].map((match) => match[1])),
        ].filter((key) => !declared.has(key));
        expect(unresolved, `${name}, ${palette}, ${theme}`).toEqual([]);
      }
    }
  },
);

it.each(["shop", "field-stat", "swap-two-hops"])(
  "preserves the light default and classic drawing for %s",
  async (name) => {
    const input = await diagramOf(name);
    const settings = [
      { design: "handwritten", theme: "light" },
      { design: "handwritten", palette: "handwritten", theme: "light" },
      { design: "classic", palette: "paper", theme: "light" },
      { design: "classic", palette: "night", theme: "dark" },
    ] as const;
    const actual = settings.map((options) => drawDiagram(input, options).svg);
    vi.spyOn(hand, "paletteFor").mockImplementation((id, design) =>
      resolvePalette(id ?? design.palette),
    );
    expect(actual).toEqual(settings.map((options) => drawDiagram(input, options).svg));
  },
);
