// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parseNotation, printJson, printNotation, readDiagram } from "../src/core";
import "../src/kind-use/architecture";
import "../src/kind-use/chart";
import "../src/kind-use/time";
import "../src/kind-use/cycle";
import "../src/kind-use/stock";
import "../src/kind-use/cards";
import "../src/kind-use/try";
import { applyScenePlacement } from "../src/layout/placement-scene";
import { toModel } from "../src/model";
import { withDesign } from "../src/look/design";
import { join } from "node:path";
import { mountDiagram } from "../src/player";
import { drawOverview, drawReaderPlayback, renderDiagram } from "../src/render/draw";
import type { TimeLayout } from "../src/kinds/time/layout";
import type { TryLayout } from "../src/kinds/try/layout";
import "./built-globals";

const read = (text: string) => {
  const parsed = parseNotation(text, { lang: "ja" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.diagram;
};
const art = { design: "handwritten", theme: "light", lang: "ja" } as const;
const example = (file: string) =>
  read(readFileSync(join(__dirname, "../examples", file + ".dragon"), "utf8"));
const arch = `architecture 注文
box a as 画面
box b as 受付
box c as 倉庫
step 頼む
  a -> b: 送る
  b -> c: 渡す`;

it("shrinks the paper after authored rows without the original height floor", () => {
  const automatic = drawOverview(read(arch), art).layout;
  const text = arch.replace("step 頼む", "row a, b, c\nstep 頼む");
  const model = toModel(read(text));
  const roomy = { ...automatic, height: automatic.height + 300 };
  const fitted = withDesign("handwritten", () => applyScenePlacement(roomy, model, true));
  expect(Math.min(...fitted.boxes.map(({ y }) => y))).toBeCloseTo(
    Math.min(...automatic.boxes.map(({ y }) => y)),
  );
  expect(fitted.height).toBeLessThan(roomy.height);
  expect(fitted.height).toBeGreaterThan(Math.max(...fitted.boxes.map(({ y, h }) => y + h)));
});

it("keeps the chart main flag in both JSON shapes and paints it like green", () => {
  const chart = (attr: string) =>
    read(`chart 販売 [shape: bar]
item a as 靴 ${attr}
item b as 靴下
step 集計
  say 販売数を集計する。
  set a: 18
  set b: 10`);
  const main = chart("[main]");
  expect(main.chart?.items[0]?.main).toBe(true);
  expect(read(printNotation(main))).toEqual(main);
  for (const opts of [{}, { formatVersion: 2 as const }]) {
    expect(readDiagram(JSON.parse(printJson(main, opts)))).toMatchObject({
      ok: true,
      diagram: main,
    });
  }
  const picture = (attr: string) => drawOverview(chart(attr), art).layout as { picture?: unknown };
  expect(picture("[main]").picture).toEqual(picture("[color: green]").picture);
  expect(picture("[main, color: rose]").picture).toEqual(picture("[color: rose]").picture);
});

it.each(["[note: 注文]", "as 注文"])(
  "places a separate paper title despite a repeated box string (%s)",
  (same) => {
    const input = read(arch.replace("as 画面", same));
    const { svg } = renderDiagram(input, { ...art, still: true, figure: true });
    expect(svg.match(/<text[^>]* font-size="[^"]+"[^>]*>注文<\/text>/gu)).toHaveLength(1);
  },
);

it("removes only hidden receipt room and preserves the playback frame", () => {
  const input = read(
    arch.replace("step 頼む", "strip 注文: 状態\nstep 頼む") + "\n  set 状態: 発送済み",
  );
  const overview = drawOverview(input, art);
  const playback = drawReaderPlayback(input, art)!;
  const height = (svg: string) => Number(/^<svg[^>]*\bheight="([^"]+)"/u.exec(svg)?.[1]);
  expect(height(overview.svg)).toBeLessThan(height(playback.overview.svg));
  expect(height(playback.playback.svg)).toBe(height(playback.overview.svg));
});

it("gives every zoom column the same room for its box notes", () => {
  const out = drawOverview(example("finality"), art);
  const { zoom } = out.layout as TimeLayout;
  expect(zoom?.columns.length).toBeGreaterThan(1);
  const heights = zoom!.columns.map(({ boxes }) => boxes.map(({ h }) => h));
  for (const column of heights) expect(column).toEqual(heights[0]);
  expect(heights[0]!.at(-1)).toBeGreaterThan(heights[0]![0]!);
  expect(out.svg).toContain(".dg-tm-bx.dg-tm-bx{fill:none}");
});

it("uses the band outline weight for the return wire", () => {
  const { svg } = drawOverview(example("farm-year"), art);
  const weight = (cls: string) =>
    new RegExp(`\\.${cls}\\{[^}]*stroke-width:([\\d.]+)`, "u").exec(svg)?.[1];
  expect(svg).toContain("data-band-return=");
  expect(weight("dg-bd-ret")).toBeDefined();
  expect(weight("dg-bd-ret")).toBe(weight("dg-bd-seg"));
});

it("draws spent chain outputs with a broken line and unused cards with a plain outline", () => {
  const chain = example("utxo-chain");
  const { svg } = drawOverview(chain, art);
  const box = (id: string) =>
    svg.match(new RegExp(`<(?:path|rect)[^>]*data-picture-box="${id}"[^>]*>`, "u"))?.[0];
  for (const id of ["o1", "o2", "o3"]) {
    expect(box(id)).toMatch(/stroke-dasharray:/u);
  }
  for (const id of ["o4", "o5"]) {
    const face = box(id);
    expect(face).toBeDefined();
    expect(face).not.toMatch(/stroke-dasharray:/u);
  }
  expect(svg).not.toContain("data-stock-strike=");
  const classic = drawOverview(chain, { ...art, design: "classic" }).svg;
  expect(classic).toContain('data-state="used"');
  expect(classic).toMatch(/<(?:path|rect) class="dg-sk-spent\b/u);
  const used = classic.match(
    /<g[^>]*data-stock-line="o1" data-state="used"[^>]*>[\s\S]*?<\/g>/u,
  )?.[0];
  expect(used).toContain('class="dg-sk-spent');
  expect(used).not.toContain('class="dg-sk-on');
  expect(classic).toMatch(/\.dg-sk-spent\{[^}]*stroke-dasharray:/u);
});

it.each(["handwritten", "classic"] as const)(
  "shows the chosen scene on mount and draws its rows again when sent (%s)",
  (design) => {
    const input = example("reply-ways");
    const overview = drawOverview(input, { ...art, design });
    const scenes = (overview.layout as TryLayout).scenes!;
    expect(scenes.life?.y2).toBe(scenes.rows.at(-1)?.bottom);
    const host = document.createElement("div");
    document.body.append(host);
    const player = mountDiagram(host, input, { ...art, design, controls: "none" });
    const rows = () =>
      (host.querySelector(".dg-detail-view")?.shadowRoot ?? host).querySelectorAll(
        "[data-scene-row]",
      );
    try {
      expect(rows()).toHaveLength(scenes.rows.length);
      const select = host.querySelector("select")!;
      select.selectedIndex = 0;
      select.dispatchEvent(new Event("change"));
      expect(rows()).toHaveLength(0);
      host.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
      expect(rows()).toHaveLength(5);
    } finally {
      player.destroy();
      host.remove();
    }
  },
);
