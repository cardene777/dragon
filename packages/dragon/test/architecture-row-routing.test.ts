import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import "./built-globals";
import { drawOverview, parseNotation } from "../src/core";
import "../src/kind-use/architecture";
import { collinearOverlap } from "../src/layout/architecture/ports";
import type { Point } from "../src/layout/scene";

const render = (lang: "ja" | "en", form: "auto" | "row") => {
  const url = new URL(`fixtures/routed-rows/${lang}-${form}.dragon`, import.meta.url);
  const parsed = parseNotation(readFileSync(url, "utf8"), { lang });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return drawOverview(parsed.diagram, { lang });
};

const paint = (svg: string) => {
  const id = /class="dg dg-([\w]+)/u.exec(svg)?.[1];
  if (!id) throw new Error("Missing diagram namespace");
  return svg.replaceAll(id, "diagram-namespace");
};

it.each(["ja", "en"] as const)("routes the same grid with or without rows (%s)", (lang) => {
  const auto = render(lang, "auto");
  const written = render(lang, "row");
  expect(paint(written.svg)).toBe(paint(auto.svg));
  const lines = written.layout.edges.map(({ points }) =>
    points.slice(1).map((end, i): [Point, Point] => [points[i]!, end]),
  );
  for (const [index, line] of lines.entries()) {
    const joins = lines
      .slice(index + 1)
      .filter((other) =>
        line.some((segment) => other.some((another) => collinearOverlap(segment, another))),
      );
    expect(joins).toEqual([]);
  }
});

it("separates return routes when rows change the automatic grid", () => {
  const input = `architecture Request and response
box a as Sender
box b as Receiver
row a
row b
step Ask
  a -> b: Request
step Reply
  b -> a: Response`;
  const parsed = parseNotation(input, { lang: "en" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const { boxes, edges } = drawOverview(parsed.diagram, { lang: "en" }).layout;
  expect(boxes[0]!.cx).toBe(boxes[1]!.cx);
  expect(boxes[0]!.cy).not.toBe(boxes[1]!.cy);
  const [ask, reply] = edges.map(({ points }) =>
    points.slice(1).map((point, i): [Point, Point] => [points[i]!, point]),
  );
  expect(ask!.some((a) => reply!.some((b) => collinearOverlap(a, b)))).toBe(false);
});
