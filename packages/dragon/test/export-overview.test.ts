// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import "./all-kinds";
import { captureSvg } from "../src/capture/index";
import { visibleFigure } from "../src/capture/figure";
import { planFilm } from "../src/export/film";
import { fitImageWidth } from "../src/export/index";
import { planPage } from "../src/export/page";
import { parseNotation } from "../src/parser";
import { drawExportPlayback, drawOverview, drawReaderPlayback } from "../src/render/draw";

function example(name: string) {
  const text = readFileSync(new URL("../examples/" + name + ".dragon", import.meta.url), "utf8");
  const read = parseNotation(text, { lang: "ja" });
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.diagram;
}

it("uses the page overview for image export", () => {
  for (const name of [
    "shop",
    "ccip",
    "payment",
    "order",
    "sales-column",
    "withdraw",
    "sprint",
    "library-loan",
  ]) {
    const input = example(name);
    const plan = planPage(input, { lang: "ja" }, true);
    expect(plan.overview?.svg, name).toBe(
      drawOverview(input, { lang: plan.lang, line: plan.line }).svg,
    );
    const svg = fitImageWidth(plan.overview!.svg, 1098);
    const undefinedVariables = [...svg.matchAll(/var\(\s*(--[\w-]+)\s*\)/gu)]
      .map(([, name]) => name!)
      .filter((name) => !svg.includes(name + ":"));
    expect([...new Set(undefinedVariables)], name).toEqual([]);
  }
  expect(planPage(example("reply-ways"), {}, true).overview).toBeUndefined();
  expect(planPage(example("shop"), { theme: "dark" }, true).overview?.palette).toBe(
    "hand-dark-charcoal",
  );
});

it("keeps the aspect ratio of an overview with a fractional height", () => {
  const input = '<svg width="1101.5" height="455.25" viewBox="0 0 1101.5 455.25"></svg>';
  expect(fitImageWidth(input, 1098)).toContain('width="1098" height="453.80344984"');
});

it("fits dashes on the cubic path produced by the pen", () => {
  const input =
    '<svg width="120" height="60"><path data-async-wire="" d="M1,2C20 4 50 18 110 9" style="stroke-dasharray:none;stroke-linecap:butt"/></svg>';
  const svg = fitImageWidth(input, 100);
  const dash = /stroke-dasharray:([^\s;]+)\s/u.exec(svg)?.[1];
  expect(Number(dash)).toBeCloseTo(10.8);
});

it("exports the visible shadow figure without page-only hit targets", async () => {
  const host = document.createElement("div");
  host.innerHTML =
    '<div hidden><svg data-dragon="figure" aria-label="hidden"/></div><div class="sheet"></div>';
  const root = host.querySelector(".sheet")!.attachShadow({ mode: "open" });
  root.innerHTML =
    '<svg width="100" height="60" data-dragon="figure" aria-label="shown" style="--paper-ink:#153923"><rect fill="var(--paper-ink)" width="40" height="30"/><path data-dt-wire-target d="M0 0H90"/><rect data-dt-group-target width="40" height="30"/></svg>';
  document.body.append(host);
  try {
    expect(visibleFigure(host)?.getAttribute("aria-label")).toBe("shown");
    const svg = await captureSvg(host);
    expect(svg).not.toContain("hidden");
    expect(svg).not.toContain("data-dt-wire-target");
    expect(svg).not.toContain("data-dt-group-target");
    const variables = [...svg.matchAll(/var\((--[\w-]+)\)/gu)];
    expect(variables.length).toBeGreaterThan(0);
    for (const [, name] of variables) expect(svg).toContain(name + ":#153923");
  } finally {
    host.remove();
  }
});

it("shows the page's sequence numbers in the movie only and holds the overview for one second", () => {
  const input = example("payment");
  const options = { lang: "ja" as const };
  const movie = drawExportPlayback(input, options)!;
  expect(movie.overview.svg).toContain("data-serial-number");
  expect(movie.playback.svg).toContain("data-film-number");
  expect(drawReaderPlayback(input, options)?.playback.svg).not.toContain("data-film-number");
  const plan = planFilm(movie.playback.timeline, { gif: true, mp4: true, holdOverview: true });
  expect(plan.total - plan.holdFrom!).toBeCloseTo(1);
  expect(plan.samples.at(-1)).toBe(plan.holdFrom);
  expect(plan.gifFrames.at(-1)!.source / plan.fps).toBeGreaterThanOrEqual(plan.holdFrom!);
});
